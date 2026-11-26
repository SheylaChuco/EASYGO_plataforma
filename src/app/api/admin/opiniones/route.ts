import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/auth";
import { isUuid } from "@/lib/util";

export const dynamic = "force-dynamic";
const PAGE = 15;

export async function GET(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const sp = new URL(req.url).searchParams;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const servicio = sp.get("servicio");
  const cal = sp.get("calificacion"); // 1..5 | neg | pos
  const desde = sp.get("desde");
  const hasta = sp.get("hasta");
  const q = (sp.get("q") ?? "").trim();
  const causa = sp.get("causa");

  let ids: string[] | null = null;
  if (isUuid(causa)) {
    const { data } = await g.db.from("opinion_causas").select("opinion_id").eq("causa_id", causa).limit(5000);
    ids = (data ?? []).map((r) => r.opinion_id);
  }

  let query = g.db
    .from("opiniones")
    .select("id, calificacion, comentario, created_at, servicio:servicios(nombre, icono), terminal:terminales(nombre), opinion_causas(causas(texto))", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);

  if (isUuid(servicio)) query = query.eq("servicio_id", servicio);
  if (cal === "neg") query = query.lte("calificacion", 2);
  else if (cal === "pos") query = query.gte("calificacion", 4);
  else if (cal && /^[1-5]$/.test(cal)) query = query.eq("calificacion", Number(cal));
  if (desde && /^\d{4}-\d{2}-\d{2}$/.test(desde)) query = query.gte("created_at", `${desde}T00:00:00-05:00`);
  if (hasta && /^\d{4}-\d{2}-\d{2}$/.test(hasta)) query = query.lte("created_at", `${hasta}T23:59:59-05:00`);
  if (q) query = query.ilike("comentario", `%${q.replace(/[%_]/g, "")}%`);
  if (ids) query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);

  const { data, count, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({
    total: count ?? 0,
    pagina: page,
    paginas: Math.max(1, Math.ceil((count ?? 0) / PAGE)),
    opiniones: (data ?? []).map((o: any) => ({
      id: o.id, calificacion: o.calificacion, comentario: o.comentario, created_at: o.created_at,
      servicio: o.servicio?.nombre ?? "", icono: o.servicio?.icono ?? "aula", terminal: o.terminal?.nombre ?? null,
      causas: (o.opinion_causas ?? []).map((c: any) => c.causas?.texto).filter(Boolean),
    })),
  });
}
