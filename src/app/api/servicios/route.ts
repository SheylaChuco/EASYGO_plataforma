import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/** Servicios con sus causas, para el kiosko */
export async function GET() {
  try {
    const db = createAdminClient();
    const [{ data: servicios, error }, { data: causas }] = await Promise.all([
      db.from("servicios").select("id, slug, nombre, icono, orden").eq("activo", true).order("orden"),
      db.from("causas").select("id, servicio_id, texto, orden").eq("activo", true).order("orden"),
    ]);
    if (error) throw error;
    return NextResponse.json({
      servicios: (servicios ?? []).map((s) => ({ ...s, causas: (causas ?? []).filter((c) => c.servicio_id === s.id) })),
    });
  } catch {
    return NextResponse.json({ error: "No pudimos cargar los servicios" }, { status: 500 });
  }
}
