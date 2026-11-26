"use client";

import { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { PageHeader, ScorePill, Vacio, Spinner } from "@/components/admin/ui";
import { usePoll } from "@/lib/usePoll";
import type { ServicioConCausas } from "@/lib/types";

type Resumen = { total: number; promedio: number | null; resumen: { servicio: string; total: number; promedio: number; pctPositivas: number; pctNegativas: number; causaPrincipal: string }[] };

const iso = (d: Date) => new Date(d.getTime() - 5 * 3600_000).toISOString().slice(0, 10);

export default function Reportes() {
  const hoy = new Date();
  const [desde, setDesde] = useState(iso(new Date(hoy.getTime() - 29 * 86400_000)));
  const [hasta, setHasta] = useState(iso(hoy));
  const [servicio, setServicio] = useState("");
  const [rep, setRep] = useState<Resumen | null>(null);
  const [cargando, setCargando] = useState(false);
  const { data: cat } = usePoll<{ servicios: ServicioConCausas[] }>("/api/admin/causas", 0);

  const qs = new URLSearchParams({ desde, hasta, ...(servicio ? { servicio } : {}) });

  useEffect(() => {
    if (!desde || !hasta || desde > hasta) return;
    setCargando(true);
    fetch(`/api/admin/reporte?${qs}`, { cache: "no-store" }).then((r) => r.json()).then((j) => setRep(j)).finally(() => setCargando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desde, hasta, servicio]);

  const nombreServicio = cat?.servicios.find((s) => s.id === servicio)?.nombre ?? "Todos los servicios";

  return (
    <>
      <PageHeader titulo="Reportes" sub="Elige el periodo y descarga el detalle en Excel o guarda el resumen en PDF.">
        <div className="flex gap-2">
          <a href={`/api/admin/reporte?${qs}&formato=csv`} className="btn-sm bg-teal text-white hover:bg-teal-600"><Download size={16} /> Descargar Excel</a>
          <button onClick={() => window.print()} className="btn-sm bg-navy text-white hover:bg-navy-700"><Printer size={16} /> Guardar PDF</button>
        </div>
      </PageHeader>

      <div className="card no-print mb-6 grid gap-3 p-4 sm:grid-cols-3">
        <div><label className="label" htmlFor="d">Desde</label><input id="d" type="date" className="input" value={desde} max={hasta} onChange={(e) => setDesde(e.target.value)} /></div>
        <div><label className="label" htmlFor="h">Hasta</label><input id="h" type="date" className="input" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} /></div>
        <div>
          <label className="label" htmlFor="s">Servicio</label>
          <select id="s" className="input" value={servicio} onChange={(e) => setServicio(e.target.value)}>
            <option value="">Todos</option>
            {cat?.servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        </div>
      </div>

      <div className="card print-area p-6">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-extrabold">Reporte de satisfacción · EASYGO</h2>
            <p className="text-sm text-navy/60">{nombreServicio} · del {desde.split("-").reverse().join("/")} al {hasta.split("-").reverse().join("/")}</p>
          </div>
          <div className="text-right text-sm"><p className="text-navy/60">Opiniones</p><p className="text-2xl font-extrabold">{rep?.total ?? 0}</p></div>
        </div>

        {cargando && !rep ? <Spinner /> : !rep?.resumen?.length ? <div className="mt-5"><Vacio texto="No hay opiniones en este periodo." /></div> : (
          <>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="text-xs font-bold uppercase tracking-wider text-navy/50">
                  <tr><th className="py-2">Servicio</th><th className="py-2">Opiniones</th><th className="py-2">Promedio</th><th className="py-2">Positivas</th><th className="py-2">Negativas</th><th className="py-2">Causa principal</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rep.resumen.map((r) => (
                    <tr key={r.servicio}>
                      <td className="py-3 font-bold">{r.servicio}</td>
                      <td className="py-3">{r.total}</td>
                      <td className="py-3"><ScorePill valor={r.promedio} /></td>
                      <td className="py-3 font-semibold text-green-600">{r.pctPositivas}%</td>
                      <td className="py-3 font-semibold text-red-600">{r.pctNegativas}%</td>
                      <td className="py-3 text-navy/70">{r.causaPrincipal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-5 text-sm text-navy/60">Satisfacción promedio general: <b>{rep.promedio?.toFixed(1)} / 5</b>. Las opiniones son anónimas: no se guarda ningún dato personal.</p>
          </>
        )}
      </div>
    </>
  );
}
