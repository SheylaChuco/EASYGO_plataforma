"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowLeft } from "lucide-react";
import { usePoll } from "@/lib/usePoll";
import { PageHeader, Tabs, ScorePill, CaritaMini, Vacio, Spinner } from "@/components/admin/ui";
import { cx, fmtFecha, hace, TIPO_LABEL } from "@/lib/util";
import type { Alerta, Metricas, Rango } from "@/lib/types";

export default function DetalleServicio() {
  const { id } = useParams<{ id: string }>();
  const [rango, setRango] = useState<Rango>("30");
  const { data, cargando } = usePoll<Metricas>(`/api/admin/metrics?rango=${rango}&servicio=${id}`, 5000);
  const { data: al } = usePoll<{ alertas: Alerta[] }>(`/api/admin/alertas?servicio=${id}&limit=8`, 8000);
  const { data: cat } = usePoll<{ terminales: { id: string; nombre: string; servicio_id: string | null; ultima_conexion: string | null }[] }>("/api/admin/causas", 15000);

  const s = data?.ranking[0];
  const terms = cat?.terminales.filter((t) => t.servicio_id === id) ?? [];

  return (
    <>
      <Link href="/admin" className="no-print mb-3 inline-flex items-center gap-1.5 text-sm font-bold text-teal-600 hover:underline"><ArrowLeft size={16} /> Volver al resumen</Link>
      <PageHeader titulo={s?.nombre ?? "Servicio"} sub="Detalle del servicio">
        <Tabs<Rango> valor={rango} onChange={setRango} opciones={[{ v: "hoy", l: "Hoy" }, { v: "7", l: "7 días" }, { v: "30", l: "30 días" }]} />
      </PageHeader>

      {cargando && !data ? <Spinner /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="card p-5"><p className="text-sm font-semibold text-navy/60">Promedio</p><p className="mt-2"><ScorePill valor={data?.kpis.promedio ?? null} /></p></div>
            <div className="card p-5"><p className="text-sm font-semibold text-navy/60">Opiniones</p><p className="mt-1 text-3xl font-extrabold">{data?.kpis.total ?? 0}</p></div>
            <div className="card p-5"><p className="text-sm font-semibold text-navy/60">Positivas</p><p className="mt-1 text-3xl font-extrabold text-green-600">{data?.kpis.pctPositivas ?? 0}%</p></div>
            <div className="card p-5"><p className="text-sm font-semibold text-navy/60">Negativas</p><p className="mt-1 text-3xl font-extrabold text-red-600">{data?.kpis.pctNegativas ?? 0}%</p></div>
          </div>

          <div className="card p-5">
            <h2 className="font-extrabold">Tendencia</h2>
            <div className="mt-4 h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.tendencia ?? []} margin={{ left: -20, right: 8, top: 8 }}>
                  <defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#019C9E" stopOpacity={0.35} /><stop offset="100%" stopColor="#019C9E" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
                  <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v: number) => [v, "Promedio"]} contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0" }} />
                  <Area type="monotone" dataKey="promedio" stroke="#019C9E" strokeWidth={3} fill="url(#g2)" connectNulls dot={{ r: 3, fill: "#019C9E" }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="font-extrabold">Causas más frecuentes</h2>
              {data?.causas.length ? (
                <ul className="mt-4 space-y-3">
                  {data.causas.map((c) => (
                    <li key={c.texto}>
                      <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{c.texto}</span><span className="font-extrabold">{c.count}</span></div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-teal to-teal-400" style={{ width: `${(c.count / data.causas[0].count) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
              ) : <div className="mt-4"><Vacio texto="Sin votos negativos en este periodo." /></div>}
            </div>

            <div className="card p-5">
              <h2 className="font-extrabold">Últimas opiniones</h2>
              {data?.ultimas.length ? (
                <ul className="mt-3 divide-y divide-slate-100">
                  {data.ultimas.map((u) => (
                    <li key={u.id} className="flex items-start gap-3 py-2.5">
                      <CaritaMini valor={u.calificacion} size={30} />
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="text-navy/70">{u.causas.length ? u.causas.join(" · ") : "Sin causas"}</p>
                        {u.comentario && <p className="italic text-navy/60">“{u.comentario}”</p>}
                      </div>
                      <span className="shrink-0 text-xs text-navy/50">{hace(u.created_at)}</span>
                    </li>
                  ))}
                </ul>
              ) : <div className="mt-4"><Vacio texto="Todavía no hay opiniones." /></div>}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="font-extrabold">Historial de alertas</h2>
              {al?.alertas.length ? (
                <ul className="mt-3 space-y-2">
                  {al.alertas.map((a) => (
                    <li key={a.id} className="rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
                      <div className="flex items-center gap-2">
                        <span className={cx("badge", a.estado === "resuelta" ? "bg-green-100 text-green-700" : a.estado === "nueva" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700")}>{a.estado === "en_atencion" ? "En atención" : a.estado === "nueva" ? "Nueva" : "Resuelta"}</span>
                        <b>{TIPO_LABEL[a.tipo]}</b>
                        <span className="ml-auto text-xs text-navy/50">{fmtFecha(a.created_at)}</span>
                      </div>
                      <p className="mt-1 text-navy/70">{a.detalle}</p>
                    </li>
                  ))}
                </ul>
              ) : <div className="mt-4"><Vacio texto="Este servicio no ha tenido alertas." /></div>}
            </div>
            <div className="card p-5">
              <h2 className="font-extrabold">Terminales asignados</h2>
              {terms.length ? (
                <ul className="mt-3 space-y-2">
                  {terms.map((t) => {
                    const on = t.ultima_conexion && Date.now() - new Date(t.ultima_conexion).getTime() < 3 * 60_000;
                    return (
                      <li key={t.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
                        <b>{t.nombre}</b>
                        <span className={cx("badge", on ? "bg-green-100 text-green-700" : "bg-slate-200 text-slate-600")}>{on ? "Activo" : t.ultima_conexion ? `Visto ${hace(t.ultima_conexion)}` : "Sin conexión"}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : <div className="mt-4"><Vacio texto="No hay terminales con este servicio fijo." /></div>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
