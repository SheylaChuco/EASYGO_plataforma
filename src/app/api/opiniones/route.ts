import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadConfig } from "@/lib/config";
import { evaluarAlertas } from "@/lib/alertas";
import { isUuid } from "@/lib/util";

export const dynamic = "force-dynamic";

/** Recibe un voto del kiosko. Es anónimo: no se guarda IP, usuario ni foto. */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { servicio_id, calificacion, causas, comentario, codigo } = body ?? {};

    if (!isUuid(servicio_id) || !Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5)
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    const listaCausas: string[] = Array.isArray(causas) ? causas.filter(isUuid).slice(0, 8) : [];
    const texto = typeof comentario === "string" ? comentario.trim().slice(0, 300) : "";
    const cod = typeof codigo === "string" && codigo.length >= 6 && codigo.length <= 64 ? codigo : null;

    const db = createAdminClient();
    const cfg = await loadConfig(db);

    // Terminal (anónimo): se registra por código del equipo
    let terminal_id: string | null = null;
    if (cod) {
      const { data: t } = await db.from("terminales").select("id").eq("codigo", cod).maybeSingle();
      if (t) terminal_id = t.id;
      else {
        const { data: nuevo } = await db.from("terminales").insert({ codigo: cod, nombre: `Terminal ${cod.slice(0, 4).toUpperCase()}`, servicio_id }).select("id").single();
        terminal_id = nuevo?.id ?? null;
      }
      // Anti spam: demasiados votos por minuto desde el mismo terminal
      if (terminal_id) {
        const { count } = await db.from("opiniones").select("id", { count: "exact", head: true }).eq("terminal_id", terminal_id).gte("created_at", new Date(Date.now() - 60_000).toISOString());
        if ((count ?? 0) >= cfg.votos_max_por_minuto)
          return NextResponse.json({ error: "limite", mensaje: "¡Gracias! Dale un respiro a la pantalla 😄 y vuelve en un momento." }, { status: 429 });
      }
    }

    // Solo causas que pertenezcan a ese servicio
    let causasValidas: string[] = [];
    if (listaCausas.length && calificacion <= 2) {
      const { data } = await db.from("causas").select("id").eq("servicio_id", servicio_id).in("id", listaCausas);
      causasValidas = (data ?? []).map((c) => c.id);
    }

    const { data: op, error } = await db
      .from("opiniones")
      .insert({ servicio_id, terminal_id, calificacion, comentario: texto || null })
      .select("id")
      .single();
    if (error || !op) throw error ?? new Error("No se guardó");

    if (causasValidas.length) await db.from("opinion_causas").insert(causasValidas.map((causa_id) => ({ opinion_id: op.id, causa_id })));
    if (terminal_id) await db.from("terminales").update({ ultima_conexion: new Date().toISOString() }).eq("id", terminal_id);

    try { await evaluarAlertas(db); } catch { /* la alerta nunca debe impedir guardar el voto */ }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No pudimos guardar tu opinión" }, { status: 500 });
  }
}
