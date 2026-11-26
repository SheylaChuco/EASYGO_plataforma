import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/** El kiosko avisa cada minuto que sigue encendido */
export async function POST(req: Request) {
  try {
    const { codigo, nombre, servicio_slug } = await req.json();
    if (typeof codigo !== "string" || codigo.length < 6 || codigo.length > 64) return NextResponse.json({ error: "Código inválido" }, { status: 400 });
    const db = createAdminClient();
    let servicio_id: string | null = null;
    if (typeof servicio_slug === "string" && servicio_slug) {
      const { data } = await db.from("servicios").select("id").eq("slug", servicio_slug).maybeSingle();
      servicio_id = data?.id ?? null;
    }
    const { data: existe } = await db.from("terminales").select("id").eq("codigo", codigo).maybeSingle();
    if (existe) {
      await db.from("terminales").update({ ultima_conexion: new Date().toISOString() }).eq("id", existe.id);
    } else {
      const nom = typeof nombre === "string" && nombre.trim() ? nombre.trim().slice(0, 60) : `Terminal ${codigo.slice(0, 4).toUpperCase()}`;
      await db.from("terminales").insert({ codigo, nombre: nom, servicio_id, ultima_conexion: new Date().toISOString() });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
