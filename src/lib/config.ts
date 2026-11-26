import type { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULTS = {
  pico_negativo_votos: 2,
  pico_negativo_minutos: 10,
  racha_muy_mala: 3,
  caida_puntos: 1,
  caida_min_votos: 5,
  recurrente_votos: 5,
  recurrente_minutos: 60,
  terminal_inactivo_horas: 2,
  votos_max_por_minuto: 5,
};
export type Config = typeof DEFAULTS;

export async function loadConfig(db: SupabaseClient): Promise<Config> {
  const { data } = await db.from("configuracion").select("clave, valor");
  const cfg: Record<string, number> = { ...DEFAULTS };
  (data ?? []).forEach((r: { clave: string; valor: number }) => {
    cfg[r.clave] = Number(r.valor);
  });
  return cfg as Config;
}
