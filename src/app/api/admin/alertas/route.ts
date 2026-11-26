import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/auth";
import { isUuid } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const sp = new URL(req.url).searchParams;
  const estado = sp.get("estado");
  const sid = sp.get("servicio");
  const limit = Math.min(Number(sp.get("limit") ?? 100) || 100, 300);

  let q = g.db
    .from("alertas")
    .select("*, servicio:servicios(nombre, icono), terminal:terminales(nombre)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (estado === "abiertas") q = q.neq("estado", "resuelta");
  else if (estado === "nueva" || estado === "en_atencion" || estado === "resuelta") q = q.eq("estado", estado);
  if (isUuid(sid)) q = q.eq("servicio_id", sid);

  const [{ data, error }, { count }] = await Promise.all([
    q,
    g.db.from("alertas").select("id", { count: "exact", head: true }).neq("estado", "resuelta"),
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ alertas: data ?? [], abiertas: count ?? 0 });
}

export async function PATCH(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const { id, estado, nota } = await req.json();
  if (!isUuid(id)) return NextResponse.json({ error: "Id inválido" }, { status: 400 });
  const upd: Record<string, unknown> = {};
  if (estado === "nueva" || estado === "en_atencion" || estado === "resuelta") {
    upd.estado = estado;
    if (estado === "en_atencion") upd.atendida_at = new Date().toISOString();
    if (estado === "resuelta") upd.resuelta_at = new Date().toISOString();
    if (estado === "nueva") { upd.atendida_at = null; upd.resuelta_at = null; }
  }
  if (typeof nota === "string") upd.nota = nota.slice(0, 500);
  const { error } = await g.db.from("alertas").update(upd).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
