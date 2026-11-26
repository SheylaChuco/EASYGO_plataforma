import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/auth";
import { isUuid } from "@/lib/util";

export const dynamic = "force-dynamic";

/** Servicios con causas y terminales (pantalla Servicios y terminales) */
export async function GET() {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const [{ data: servicios }, { data: causas }, { data: terminales }] = await Promise.all([
    g.db.from("servicios").select("id, slug, nombre, icono, orden").order("orden"),
    g.db.from("causas").select("id, servicio_id, texto, orden").eq("activo", true).order("orden"),
    g.db.from("terminales").select("id, codigo, nombre, servicio_id, ultima_conexion, created_at").order("created_at", { ascending: false }),
  ]);
  return NextResponse.json({
    servicios: (servicios ?? []).map((s) => ({ ...s, causas: (causas ?? []).filter((c) => c.servicio_id === s.id) })),
    terminales: terminales ?? [],
  });
}

export async function POST(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const { servicio_id, texto } = await req.json();
  if (!isUuid(servicio_id) || typeof texto !== "string" || !texto.trim()) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  const { data: ult } = await g.db.from("causas").select("orden").eq("servicio_id", servicio_id).lt("orden", 99).order("orden", { ascending: false }).limit(1);
  const orden = (ult?.[0]?.orden ?? 0) + 1;
  const { error } = await g.db.from("causas").insert({ servicio_id, texto: texto.trim().slice(0, 80), orden });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const { id, texto } = await req.json();
  if (!isUuid(id) || typeof texto !== "string" || !texto.trim()) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  const { error } = await g.db.from("causas").update({ texto: texto.trim().slice(0, 80) }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const id = new URL(req.url).searchParams.get("id");
  if (!isUuid(id)) return NextResponse.json({ error: "Id inválido" }, { status: 400 });
  // Se desactiva para no perder el historial de opiniones que la usaron
  const { error } = await g.db.from("causas").update({ activo: false }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
