"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, AlertTriangle, MessageSquare, SmilePlus, Star, ThumbsDown } from "lucide-react";
import { usePoll } from "@/lib/usePoll";
import { PageHeader, Tabs, CaritaMini, ScorePill, BarraScore, Vacio, Spinner } from "@/components/admin/ui";
import ServiceIcon from "@/components/ServiceIcon";
import { cx, hace, scoreColor, TIPO_LABEL } from "@/lib/util";
import type { Alerta, Metricas, Rango } from "@/lib/types";

export default function Dashboard() {
  const [rango, setRango] = useState<Rango>("7");
  const { data, cargando } = usePoll<Metricas>(`/api/admin/metrics?rango=${rango}`, 4000);
  const { data: al } = usePoll<{ alertas: Alerta[]; abiertas: number }>("/api/admin/alertas?estado=abiertas&limit=3", 4000);

  // Resalta las opiniones que acaban de llegar
  const vistas = useRef<Set<string>>(new Set());
  const primera = useRef(true);
  const [nuevas, setNuevas] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!data) return;
    const ids = data.ultimas.map((u) => u.id);
    if (!primera.current) setNuevas(new Set(ids.filter((i) => !vistas.current.has(i))));
    primera.current = false;
    ids.forEach((i) => vistas.current.add(i));
  }, [data]);

  const k = data?.kpis;
  const tarjetas = [
    { t: "Satisfacción promedio", v: k?.promedio != null ? k.promedio.toFixed(1) : "—", sub: "de 5", icon: Star, color: scoreColor(k?.promedio ?? null) },
    { t: "Opiniones", v: k?.total ?? 0, sub: `${k?.hoy ?? 0} hoy`, icon: MessageSquare, color: "#019C9E" },
    { t: "Positivas", v: `${k?.pctPositivas ?? 0}%`, sub: "caritas 4 y 5", icon: SmilePlus, color: "#16A34A" },
    { t: "Negativas", v: `${k?.pctNegativas ?? 0}%`, sub: "caritas 1 y 2", icon: ThumbsDown, color: "#DC2626" },
    { t: "Alertas abiertas", v: k?.alertasAbiertas ?? 0, sub: "por atender", icon: AlertTriangle, color: (k?.alertasAbiertas ?? 0) > 0 ? "#DC2626" : "#16A34A" },
  ];

  return (
    <>
      <PageHeader titulo="Resumen" sub="Así se sienten tus estudiantes, en tiempo real.">
        <Tabs<Rango> valor={rango} onChange={setRango} opciones={[{ v: "hoy", l: "Hoy" }, { v: "7", l: "7 días" }, { v: "30", l: "30 días" }]} />
      </PageHeader>

      {cargando && !data ? <Spinner /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            {tarjetas.map((c) => (
              <div key={c.t} className="card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-navy/60">{c.t}</p>
                  <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: `${c.color}1A`, color: c.color }}><c.icon size={18} /></span>
                </div>
                <p className="mt-3 text-3xl font-extrabold" style={{ color: c.color }}>{c.v}</p>
                <p className="text-xs font-semibold text-navy/50">{c.sub}</p>
              </div>
            ))}
          </div>

          {(al?.alertas.length ?? 0) > 0 && (
            <div className="card border-red-200 bg-red-50/60 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-extrabold text-red-700"><AlertTriangle size={19} /> Alertas por atender</h2>
                <Link href="/admin/alertas" className="text-sm font-bold text-red-700 hover:underline">Ver todas</Link>
              </div>
              <ul className="mt-3 space-y-2">
                {al!.alertas.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-white px-4 py-2.5 text-sm shadow-sm">
                    <span className="badge bg-red-100 text-red-700">{TIPO_LABEL[a.tipo]}</span>
                    <span className="font-semibold">{a.detalle}</span>
                    {a.causa_principal && <span className="text-navy/60">· {a.causa_principal}</span>}
                    <span className="ml-auto text-xs text-navy/50">{hace(a.created_at)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <h2 className="font-extrabold">Tendencia de satisfacción</h2>
              <p className="text-sm text-navy/50">Promedio {rango === "hoy" ? "por hora" : "por día"} (1 a 5)</p>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.tendencia ?? []} margin={{ left: -20, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#019C9E" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#019C9E" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
                    <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: "#64748B" }} tickLine={false} axisLine={false} />
                    <Tooltip formatter={(v: number) => [v, "Promedio"]} contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0" }} />
                    <Area type="monotone" dataKey="promedio" stroke="#019C9E" strokeWidth={3} fill="url(#g)" connectNulls dot={{ r: 3, fill: "#019C9E" }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="font-extrabold">Servicios</h2>
              <p className="text-sm text-navy/50">De mejor a peor calificado</p>
              <ul className="mt-4 space-y-3.5">
                {data?.ranking.map((s) => (
                  <li key={s.id}>
                    <Link href={`/admin/servicios/${s.id}`} className="group block">
                      <div className="mb-1.5 flex items-center gap-2">
                        <ServiceIcon name={s.icono} size={16} className="text-teal" />
                        <span className="text-sm font-bold group-hover:text-teal">{s.nombre}</span>
                        <span className="ml-auto text-xs text-navy/50">{s.total} votos</span>
                        <ScorePill valor={s.promedio} />
                      </div>
                      <BarraScore valor={s.promedio} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="font-extrabold">Causas más frecuentes</h2>
              <p className="text-sm text-navy/50">Motivos de los votos negativos</p>
              {data?.causas.length ? (
                <ul className="mt-4 space-y-3">
                  {data.causas.map((c, i) => (
                    <li key={c.servicio + c.texto}>
                      <div className="mb-1 flex justify-between gap-3 text-sm">
                        <span className="font-semibold">{c.texto} <span className="font-medium text-navy/50">· {c.servicio}</span></span>
                        <span className="font-extrabold">{c.count}</span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-gradient-to-r from-teal to-teal-400 transition-all duration-700" style={{ width: `${(c.count / data.causas[0].count) * 100}%`, opacity: 1 - i * 0.12 }} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <div className="mt-4"><Vacio texto="Aún no hay votos negativos en este periodo." /></div>}
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-extrabold"><Activity size={18} className="text-teal" /> Últimas opiniones</h2>
                <Link href="/admin/opiniones" className="text-sm font-bold text-teal-600 hover:underline">Ver todas</Link>
              </div>
              {data?.ultimas.length ? (
                <ul className="mt-3 divide-y divide-slate-100">
                  {data.ultimas.map((u) => (
                    <li key={u.id} className={cx("flex items-start gap-3 py-3", nuevas.has(u.id) && "animate-slideIn rounded-xl px-2")}>
                      <CaritaMini valor={u.calificacion} size={34} />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-sm font-bold"><ServiceIcon name={u.icono} size={14} className="text-teal" /> {u.servicio}</p>
                        {u.causas.length > 0 && <p className="text-sm text-navy/70">{u.causas.join(" · ")}</p>}
                        {u.comentario && <p className="text-sm italic text-navy/60">“{u.comentario}”</p>}
                      </div>
                      <span className="shrink-0 text-xs text-navy/50">{hace(u.created_at)}</span>
                    </li>
                  ))}
                </ul>
              ) : <div className="mt-4"><Vacio texto="Todavía no hay opiniones." /></div>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
