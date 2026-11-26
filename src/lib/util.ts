import type { TipoAlerta } from "./types";

export const TZ = "America/Lima";
const LIMA_OFFSET_MS = -5 * 3600 * 1000; // Perú no usa horario de verano

export const TIPO_LABEL: Record<TipoAlerta, string> = {
  pico_negativo: "Pico de votos negativos",
  racha: "Racha de votos muy malos",
  caida: "Caída de satisfacción",
  recurrente: "Problema recurrente",
  terminal_inactivo: "Terminal inactivo",
};

/** Inicio del día en hora de Lima, como Date (UTC) */
export function inicioDiaLima(ref = new Date()): Date {
  const lima = new Date(ref.getTime() + LIMA_OFFSET_MS);
  lima.setUTCHours(0, 0, 0, 0);
  return new Date(lima.getTime() - LIMA_OFFSET_MS);
}

export function limaParts(d: Date) {
  const l = new Date(d.getTime() + LIMA_OFFSET_MS);
  return { y: l.getUTCFullYear(), m: l.getUTCMonth() + 1, d: l.getUTCDate(), h: l.getUTCHours() };
}

export const fmtFecha = (iso: string) =>
  new Intl.DateTimeFormat("es-PE", { timeZone: TZ, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));

export const fmtHora = (iso: string) =>
  new Intl.DateTimeFormat("es-PE", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));

export function hace(iso: string): string {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 10) return "ahora";
  if (s < 60) return `hace ${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} d`;
}

export const scoreColor = (v: number | null) =>
  v === null ? "#94A3B8" : v >= 4 ? "#16A34A" : v >= 3 ? "#EAB308" : "#DC2626";

export const scoreBg = (v: number | null) =>
  v === null ? "bg-slate-100 text-slate-500" : v >= 4 ? "bg-green-100 text-green-700" : v >= 3 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700";

export const round1 = (n: number) => Math.round(n * 10) / 10;
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const isUuid = (s: unknown): s is string =>
  typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
