import { createClient } from "@supabase/supabase-js";

/** Cliente con llave de servicio. SOLO para código de servidor (rutas /api). */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Faltan las variables de entorno de Supabase (.env.local)");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
