import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/auth";
import { DEFAULTS } from "@/lib/config";

export const dynamic = "force-dynamic";

export async function GET() {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const { data } = await g.db.from("configuracion").select("clave, valor, descripcion").order("clave");
  return NextResponse.json({ config: data ?? [], defaults: DEFAULTS });
}

export async function PUT(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const body = (await req.json()) as Record<string, unknown>;
  const claves = Object.keys(DEFAULTS);
  for (const [clave, valor] of Object.entries(body)) {
    const n = Number(valor);
    if (!claves.includes(clave) || !Number.isFinite(n) || n < 0 || n > 100000)
      return NextResponse.json({ error: `Valor inválido en ${clave}` }, { status: 400 });
    const { error } = await g.db.from("configuracion").update({ valor: n }).eq("clave", clave);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
