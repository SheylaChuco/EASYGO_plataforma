import { NextResponse } from "next/server";
import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";

/** Verifica que quien llama a /api/admin/* tenga sesión. Devuelve el cliente de servicio. */
export async function adminGuard() {
  try {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return { error: NextResponse.json({ error: "No autorizado" }, { status: 401 }) } as const;
    return { db: createAdminClient(), user: data.user } as const;
  } catch (e) {
    return { error: NextResponse.json({ error: "Configuración incompleta del servidor" }, { status: 500 }) } as const;
  }
}
