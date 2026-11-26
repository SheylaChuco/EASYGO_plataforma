import type { SupabaseClient } from "@supabase/supabase-js";
import { loadConfig } from "./config";
import { inicioDiaLima, round1 } from "./util";
import type { TipoAlerta } from "./types";

type Voto = { servicio_id: string; calificacion: number; created_at: string; causas: string[] };

const MIN = 60_000;

/**
 * Motor de alertas. Se ejecuta después de cada voto y cada vez que el panel consulta métricas.
 * Reglas (umbrales editables en Configuración):
 *  - pico_negativo:  N votos negativos (1 o 2) en M minutos en un servicio
 *  - racha:          K votos "Muy mal" seguidos en un servicio
 *  - caida:          el promedio de la última hora baja X puntos frente al promedio de 24 h
 *  - recurrente:     la misma causa se repite N veces en M minutos
 *  - terminal_inactivo: un terminal que ya se conectó no reporta hace H horas
 * Una alerta abierta del mismo tipo y servicio no se duplica; tras resolverla solo cuentan votos nuevos.
 */
export async function evaluarAlertas(db: SupabaseClient) {
  const cfg = await loadConfig(db);
  const ahora = Date.now();
  const desde24h = new Date(ahora - 24 * 60 * MIN).toISOString();

  const [{ data: servicios }, { data: ops }, { data: alertas }, { data: terminales }] = await Promise.all([
    db.from("servicios").select("id, nombre"),
    db.from("opiniones").select("servicio_id, calificacion, created_at, opinion_causas(causas(texto))").gte("created_at", desde24h).order("created_at", { ascending: true }).limit(5000),
    db.from("alertas").select("id, servicio_id, terminal_id, tipo, estado, created_at, resuelta_at").order("created_at", { ascending: false }).limit(400),
    db.from("terminales").select("id, nombre, servicio_id, ultima_conexion"),
  ]);

  const votos: Voto[] = (ops ?? []).map((o: any) => ({
    servicio_id: o.servicio_id,
    calificacion: o.calificacion,
    created_at: o.created_at,
    causas: (o.opinion_causas ?? []).map((c: any) => c.causas?.texto).filter(Boolean),
  }));

  const nuevas: { servicio_id: string | null; terminal_id?: string | null; tipo: TipoAlerta; detalle: string; causa_principal: string | null }[] = [];

  /** Devuelve null si hay alerta abierta; si no, desde cuándo contar votos (después de la última resuelta) */
  const desdeSeguro = (tipo: TipoAlerta, servicioId: string | null, terminalId?: string): number | null => {
    const previas = (alertas ?? []).filter((a: any) => a.tipo === tipo && a.servicio_id === servicioId && (terminalId ? a.terminal_id === terminalId : true));
    if (previas.some((a: any) => a.estado !== "resuelta")) return null;
    const ult = previas[0];
    return ult?.resuelta_at ? new Date(ult.resuelta_at).getTime() : 0;
  };

  const topCausa = (vs: Voto[]) => {
    const m = new Map<string, number>();
    vs.forEach((v) => v.causas.forEach((c) => m.set(c, (m.get(c) ?? 0) + 1)));
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  };

  for (const s of servicios ?? []) {
    const vs = votos.filter((v) => v.servicio_id === s.id);
    if (!vs.length) continue;
    const t = (v: Voto) => new Date(v.created_at).getTime();

    // 1) Pico negativo
    let since = desdeSeguro("pico_negativo", s.id);
    if (since !== null) {
      const ventana = Math.max(ahora - cfg.pico_negativo_minutos * MIN, since);
      const neg = vs.filter((v) => v.calificacion <= 2 && t(v) > ventana);
      if (neg.length >= cfg.pico_negativo_votos) {
        const causa = topCausa(neg);
        nuevas.push({ servicio_id: s.id, tipo: "pico_negativo", causa_principal: causa, detalle: `${neg.length} votos negativos en ${cfg.pico_negativo_minutos} min en ${s.nombre}.` });
      }
    }

    // 2) Racha de "Muy mal"
    since = desdeSeguro("racha", s.id);
    if (since !== null) {
      const recientes = vs.filter((v) => t(v) > Math.max(ahora - 60 * MIN, since as number)).slice(-cfg.racha_muy_mala);
      if (recientes.length >= cfg.racha_muy_mala && recientes.every((v) => v.calificacion === 1)) {
        nuevas.push({ servicio_id: s.id, tipo: "racha", causa_principal: topCausa(recientes), detalle: `${cfg.racha_muy_mala} votos "Muy mal" seguidos en ${s.nombre}.` });
      }
    }

    // 3) Caída de satisfacción
    since = desdeSeguro("caida", s.id);
    if (since !== null) {
      const ultimaHora = vs.filter((v) => t(v) > Math.max(ahora - 60 * MIN, since as number));
      if (ultimaHora.length >= cfg.caida_min_votos) {
        const prom = (a: Voto[]) => a.reduce((x, v) => x + v.calificacion, 0) / a.length;
        const dia = prom(vs);
        const hora = prom(ultimaHora);
        if (dia - hora >= cfg.caida_puntos) {
          nuevas.push({ servicio_id: s.id, tipo: "caida", causa_principal: topCausa(ultimaHora.filter((v) => v.calificacion <= 2)), detalle: `El promedio de ${s.nombre} bajó a ${round1(hora)} en la última hora (promedio de 24 h: ${round1(dia)}).` });
        }
      }
    }

    // 4) Problema recurrente
    since = desdeSeguro("recurrente", s.id);
    if (since !== null) {
      const ventana = Math.max(ahora - cfg.recurrente_minutos * MIN, since);
      const m = new Map<string, number>();
      vs.filter((v) => t(v) > ventana).forEach((v) => v.causas.forEach((c) => m.set(c, (m.get(c) ?? 0) + 1)));
      const top = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
      if (top && top[1] >= cfg.recurrente_votos) {
        nuevas.push({ servicio_id: s.id, tipo: "recurrente", causa_principal: top[0], detalle: `"${top[0]}" se repitió ${top[1]} veces en ${s.nombre} en ${cfg.recurrente_minutos} min.` });
      }
    }
  }

  // 5) Terminal inactivo (solo terminales que ya se conectaron alguna vez)
  for (const term of terminales ?? []) {
    if (!term.ultima_conexion) continue;
    const ult = new Date(term.ultima_conexion).getTime();
    if (ahora - ult < cfg.terminal_inactivo_horas * 60 * MIN) continue;
    const previas = (alertas ?? []).filter((a: any) => a.tipo === "terminal_inactivo" && a.terminal_id === term.id);
    if (previas.some((a: any) => a.estado !== "resuelta")) continue;
    if (previas[0]?.resuelta_at && new Date(previas[0].resuelta_at).getTime() > ult) continue;
    nuevas.push({ servicio_id: term.servicio_id, terminal_id: term.id, tipo: "terminal_inactivo", causa_principal: null, detalle: `${term.nombre} no reporta hace más de ${cfg.terminal_inactivo_horas} h.` });
  }

  if (nuevas.length) await db.from("alertas").insert(nuevas);
  return nuevas.length;
}
