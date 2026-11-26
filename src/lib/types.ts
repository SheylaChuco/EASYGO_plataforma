export type Servicio = { id: string; slug: string; nombre: string; icono: string; orden: number };
export type Causa = { id: string; servicio_id: string; texto: string; orden: number };
export type ServicioConCausas = Servicio & { causas: Causa[] };

export type TipoAlerta = "pico_negativo" | "racha" | "caida" | "recurrente" | "terminal_inactivo";
export type EstadoAlerta = "nueva" | "en_atencion" | "resuelta";

export type Alerta = {
  id: string;
  servicio_id: string | null;
  terminal_id: string | null;
  tipo: TipoAlerta;
  detalle: string;
  causa_principal: string | null;
  estado: EstadoAlerta;
  nota: string | null;
  created_at: string;
  atendida_at: string | null;
  resuelta_at: string | null;
  servicio?: { nombre: string; icono: string } | null;
  terminal?: { nombre: string } | null;
};

export type Rango = "hoy" | "7" | "30";

export type Metricas = {
  rango: Rango;
  kpis: { promedio: number | null; total: number; pctPositivas: number; pctNegativas: number; alertasAbiertas: number; hoy: number };
  tendencia: { label: string; promedio: number | null; total: number }[];
  ranking: { id: string; nombre: string; icono: string; promedio: number | null; total: number; pctNegativas: number }[];
  causas: { texto: string; servicio: string; count: number }[];
  ultimas: { id: string; servicio: string; icono: string; calificacion: number; causas: string[]; comentario: string | null; created_at: string }[];
};
