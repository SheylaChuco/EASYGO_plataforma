import type { SupabaseClient } from "@supabase/supabase-js";
import type { Metricas, Rango } from "./types";
import { inicioDiaLima, limaParts, round1 } from "./util";

const DIA = 24 * 3600 * 1000;

export function desdeRango(rango: Rango): Date {
  const hoy = inicioDiaLima();
  if (rango === "hoy") return hoy;
  return new Date(hoy.getTime() - (Number(rango) - 1) * DIA);
}

export async function calcularMetricas(db: SupabaseClient, rango: Rango, servicioId?: string | null): Promise<Metricas> {
  const desde = desdeRango(rango);
  let q = db
    .from("opiniones")
    .select("id, servicio_id, calificacion, comentario, created_at, opinion_causas(causas(texto))")
    .gte("created_at", desde.toISOString())
    .order("created_at", { ascending: false })
    .limit(8000);
  if (servicioId) q = q.eq("servicio_id", servicioId);

  const [{ data: ops }, { data: servicios }, { count: abiertas }, { count: hoyCount }] = await Promise.all([
    q,
    db.from("servicios").select("id, nombre, icono, orden").order("orden"),
    db.from("alertas").select("id", { count: "exact", head: true }).neq("estado", "resuelta"),
    db.from("opiniones").select("id", { count: "exact", head: true }).gte("created_at", inicioDiaLima().toISOString()),
  ]);

  const lista = (ops ?? []).map((o: any) => ({
    id: o.id as string,
    servicio_id: o.servicio_id as string,
    calificacion: o.calificacion as number,
    comentario: o.comentario as string | null,
    created_at: o.created_at as string,
    causas: (o.opinion_causas ?? []).map((c: any) => c.causas?.texto).filter(Boolean) as string[],
  }));
  const svc = new Map((servicios ?? []).map((s: any) => [s.id, s]));
  const total = lista.length;
  const suma = lista.reduce((a, o) => a + o.calificacion, 0);
  const pos = lista.filter((o) => o.calificacion >= 4).length;
  const neg = lista.filter((o) => o.calificacion <= 2).length;

  // Tendencia: por hora (hoy) o por día
  const buckets = new Map<string, { suma: number; n: number; orden: number }>();
  const ahora = new Date();
  if (rango === "hoy") {
    const hMax = limaParts(ahora).h;
    for (let h = 0; h <= hMax; h++) buckets.set(`${String(h).padStart(2, "0")}:00`, { suma: 0, n: 0, orden: h });
    lista.forEach((o) => {
      const k = `${String(limaParts(new Date(o.created_at)).h).padStart(2, "0")}:00`;
      const b = buckets.get(k);
      if (b) { b.suma += o.calificacion; b.n++; }
    });
  } else {
    const dias = Number(rango);
    const hoy0 = inicioDiaLima().getTime();
    for (let i = dias - 1; i >= 0; i--) {
      const p = limaParts(new Date(hoy0 - i * DIA + 12 * 3600 * 1000));
      buckets.set(`${String(p.d).padStart(2, "0")}/${String(p.m).padStart(2, "0")}`, { suma: 0, n: 0, orden: dias - i });
    }
    lista.forEach((o) => {
      const p = limaParts(new Date(o.created_at));
      const b = buckets.get(`${String(p.d).padStart(2, "0")}/${String(p.m).padStart(2, "0")}`);
      if (b) { b.suma += o.calificacion; b.n++; }
    });
  }
  const tendencia = [...buckets.entries()].map(([label, b]) => ({ label, promedio: b.n ? round1(b.suma / b.n) : null, total: b.n }));

  const ranking = (servicios ?? [])
    .filter((s: any) => !servicioId || s.id === servicioId)
    .map((s: any) => {
      const v = lista.filter((o) => o.servicio_id === s.id);
      return {
        id: s.id, nombre: s.nombre, icono: s.icono, total: v.length,
        promedio: v.length ? round1(v.reduce((a, o) => a + o.calificacion, 0) / v.length) : null,
        pctNegativas: v.length ? Math.round((v.filter((o) => o.calificacion <= 2).length / v.length) * 100) : 0,
      };
    })
    .sort((a, b) => (b.promedio ?? -1) - (a.promedio ?? -1));

  const cm = new Map<string, { texto: string; servicio: string; count: number }>();
  lista.filter((o) => o.calificacion <= 2).forEach((o) =>
    o.causas.forEach((c) => {
      const sv = (svc.get(o.servicio_id) as any)?.nombre ?? "";
      const k = `${sv}|${c}`;
      const e = cm.get(k) ?? { texto: c, servicio: sv, count: 0 };
      e.count++; cm.set(k, e);
    })
  );

  return {
    rango,
    kpis: {
      promedio: total ? round1(suma / total) : null,
      total,
      pctPositivas: total ? Math.round((pos / total) * 100) : 0,
      pctNegativas: total ? Math.round((neg / total) * 100) : 0,
      alertasAbiertas: abiertas ?? 0,
      hoy: hoyCount ?? 0,
    },
    tendencia,
    ranking,
    causas: [...cm.values()].sort((a, b) => b.count - a.count).slice(0, 5),
    ultimas: lista.slice(0, 8).map((o) => ({
      id: o.id,
      servicio: (svc.get(o.servicio_id) as any)?.nombre ?? "",
      icono: (svc.get(o.servicio_id) as any)?.icono ?? "aula",
      calificacion: o.calificacion, causas: o.causas, comentario: o.comentario, created_at: o.created_at,
    })),
  };
}
