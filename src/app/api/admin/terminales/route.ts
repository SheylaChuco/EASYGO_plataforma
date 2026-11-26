import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/auth";
import { isUuid } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const { id, nombre, servicio_id } = await req.json();
  if (!isUuid(id)) return NextResponse.json({ error: "Id inválido" }, { status: 400 });
  const upd: Record<string, unknown> = {};
  if (typeof nombre === "string" && nombre.trim()) upd.nombre = nombre.trim().slice(0, 60);
  if (servicio_id === null || isUuid(servicio_id)) upd.servicio_id = servicio_id;
  const { error } = await g.db.from("terminales").update(upd).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const id = new URL(req.url).searchParams.get("id");
  if (!isUuid(id)) return NextResponse.json({ error: "Id inválido" }, { status: 400 });
  const { error } = await g.db.from("terminales").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
