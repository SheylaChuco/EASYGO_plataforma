import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/auth";
import { isUuid, fmtFecha } from "@/lib/util";

export const dynamic = "force-dynamic";
const ETIQ = ["", "Muy mal", "Mal", "Regular", "Bien", "Muy bien"];

const dia = (s: string | null, fin = false) =>
  s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T${fin ? "23:59:59" : "00:00:00"}-05:00` : null;

/** Resumen por servicio (JSON) o detalle de opiniones (CSV que abre Excel) */
export async function GET(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const sp = new URL(req.url).searchParams;
  const desde = dia(sp.get("desde"));
  const hasta = dia(sp.get("hasta"), true);
  const sid = sp.get("servicio");
  const formato = sp.get("formato");
  if (!desde || !hasta) return NextResponse.json({ error: "Indica el periodo" }, { status: 400 });

  let q = g.db
    .from("opiniones")
    .select("id, servicio_id, calificacion, comentario, created_at, servicio:servicios(nombre), terminal:terminales(nombre), opinion_causas(causas(texto))")
    .gte("created_at", desde).lte("created_at", hasta)
    .order("created_at", { ascending: false }).limit(20000);
  if (isUuid(sid)) q = q.eq("servicio_id", sid);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const ops = (data ?? []).map((o: any) => ({
    ...o, causas: (o.opinion_causas ?? []).map((c: any) => c.causas?.texto).filter(Boolean) as string[],
  }));

  if (formato === "csv") {
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const filas = [["Fecha", "Servicio", "Terminal", "Calificación", "Valoración", "Causas", "Comentario"].map(esc).join(";")];
    ops.forEach((o: any) =>
      filas.push([fmtFecha(o.created_at), o.servicio?.nombre, o.terminal?.nombre ?? "", o.calificacion, ETIQ[o.calificacion], o.causas.join(" | "), o.comentario ?? ""].map(esc).join(";"))
    );
    return new NextResponse("﻿" + filas.join("\r\n"), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="easygo-opiniones-${sp.get("desde")}_${sp.get("hasta")}.csv"` },
    });
  }

  const porServicio = new Map<string, any>();
  ops.forEach((o: any) => {
    const nombre = o.servicio?.nombre ?? "—";
    const e = porServicio.get(nombre) ?? { servicio: nombre, total: 0, suma: 0, pos: 0, neg: 0, causas: new Map<string, number>() };
    e.total++; e.suma += o.calificacion;
    if (o.calificacion >= 4) e.pos++;
    if (o.calificacion <= 2) { e.neg++; o.causas.forEach((c: string) => e.causas.set(c, (e.causas.get(c) ?? 0) + 1)); }
    porServicio.set(nombre, e);
  });
  const resumen = [...porServicio.values()].map((e) => ({
    servicio: e.servicio, total: e.total,
    promedio: Math.round((e.suma / e.total) * 10) / 10,
    pctPositivas: Math.round((e.pos / e.total) * 100),
    pctNegativas: Math.round((e.neg / e.total) * 100),
    causaPrincipal: [...e.causas.entries()].sort((a: any, b: any) => b[1] - a[1])[0]?.[0] ?? "—",
  })).sort((a, b) => b.promedio - a.promedio);

  const total = ops.length;
  return NextResponse.json({
    total,
    promedio: total ? Math.round((ops.reduce((a: number, o: any) => a + o.calificacion, 0) / total) * 10) / 10 : null,
    resumen,
  });
}
