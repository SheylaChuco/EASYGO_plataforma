"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { usePoll } from "@/lib/usePoll";
import { PageHeader, CaritaMini, Vacio, Spinner } from "@/components/admin/ui";
import ServiceIcon from "@/components/ServiceIcon";
import { fmtFecha } from "@/lib/util";
import type { ServicioConCausas } from "@/lib/types";

type Op = { id: string; calificacion: number; comentario: string | null; created_at: string; servicio: string; icono: string; terminal: string | null; causas: string[] };
const ETIQ = ["", "Muy mal", "Mal", "Regular", "Bien", "Muy bien"];

export default function Opiniones() {
  const [f, setF] = useState({ servicio: "", calificacion: "", causa: "", desde: "", hasta: "", q: "" });
  const [qInput, setQInput] = useState("");
  const [page, setPage] = useState(1);
  const { data: cat } = usePoll<{ servicios: ServicioConCausas[] }>("/api/admin/causas", 0);

  useEffect(() => { const t = setTimeout(() => { setF((p) => ({ ...p, q: qInput })); setPage(1); }, 400); return () => clearTimeout(t); }, [qInput]);

  const params = new URLSearchParams({ page: String(page), ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) });
  const { data, cargando } = usePoll<{ total: number; pagina: number; paginas: number; opiniones: Op[] }>(`/api/admin/opiniones?${params}`, 5000);
  const causasDelServicio = cat?.servicios.find((s) => s.id === f.servicio)?.causas ?? [];
  const set = (k: string, v: string) => { setF((p) => ({ ...p, [k]: v, ...(k === "servicio" ? { causa: "" } : {}) })); setPage(1); };

  return (
    <>
      <PageHeader titulo="Opiniones" sub={data ? `${data.total.toLocaleString("es-PE")} opiniones con estos filtros` : undefined} />

      <div className="card mb-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <select className="input" value={f.servicio} onChange={(e) => set("servicio", e.target.value)} aria-label="Servicio">
          <option value="">Todos los servicios</option>
          {cat?.servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </select>
        <select className="input" value={f.calificacion} onChange={(e) => set("calificacion", e.target.value)} aria-label="Calificación">
          <option value="">Todas las caritas</option>
          <option value="neg">Negativas (1 y 2)</option>
          <option value="pos">Positivas (4 y 5)</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{ETIQ[n]}</option>)}
        </select>
        <select className="input" value={f.causa} onChange={(e) => set("causa", e.target.value)} disabled={!f.servicio} aria-label="Causa">
          <option value="">{f.servicio ? "Todas las causas" : "Causa (elige servicio)"}</option>
          {causasDelServicio.map((c) => <option key={c.id} value={c.id}>{c.texto}</option>)}
        </select>
        <input type="date" className="input" value={f.desde} onChange={(e) => set("desde", e.target.value)} aria-label="Desde" />
        <input type="date" className="input" value={f.hasta} onChange={(e) => set("hasta", e.target.value)} aria-label="Hasta" />
        <div className="relative">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Buscar en comentarios" value={qInput} onChange={(e) => setQInput(e.target.value)} />
        </div>
      </div>

      {cargando && !data ? <Spinner /> : !data?.opiniones.length ? <Vacio texto="No hay opiniones con estos filtros." /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-navy/50">
                <tr><th className="px-5 py-3">Fecha</th><th className="px-3 py-3">Servicio</th><th className="px-3 py-3">Valoración</th><th className="px-3 py-3">Causas</th><th className="px-5 py-3">Comentario</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.opiniones.map((o) => (
                  <tr key={o.id} className="hover:bg-teal-50/40">
                    <td className="whitespace-nowrap px-5 py-3 text-navy/70">{fmtFecha(o.created_at)}</td>
                    <td className="px-3 py-3"><span className="inline-flex items-center gap-1.5 font-bold"><ServiceIcon name={o.icono} size={15} className="text-teal" /> {o.servicio}</span></td>
                    <td className="px-3 py-3"><span className="inline-flex items-center gap-2"><CaritaMini valor={o.calificacion} size={26} /> <span className="font-semibold">{ETIQ[o.calificacion]}</span></span></td>
                    <td className="px-3 py-3">{o.causas.length ? <div className="flex flex-wrap gap-1.5">{o.causas.map((c) => <span key={c} className="badge bg-slate-100 text-navy/80">{c}</span>)}</div> : <span className="text-navy/30">—</span>}</td>
                    <td className="max-w-xs px-5 py-3 text-navy/70">{o.comentario ?? <span className="text-navy/30">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
            <span className="text-sm text-navy/60">Página {data.pagina} de {data.paginas}</span>
            <div className="flex gap-2">
              <button className="btn-sm bg-slate-100 hover:bg-slate-200" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={16} /> Anterior</button>
              <button className="btn-sm bg-slate-100 hover:bg-slate-200" disabled={page >= data.paginas} onClick={() => setPage((p) => p + 1)}>Siguiente <ChevronRight size={16} /></button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
