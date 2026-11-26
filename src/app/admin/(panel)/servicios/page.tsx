"use client";

import { useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2, Check, X } from "lucide-react";
import { usePoll } from "@/lib/usePoll";
import { PageHeader, Vacio, Spinner } from "@/components/admin/ui";
import ServiceIcon from "@/components/ServiceIcon";
import { cx, hace } from "@/lib/util";
import type { ServicioConCausas } from "@/lib/types";

type Term = { id: string; codigo: string; nombre: string; servicio_id: string | null; ultima_conexion: string | null };
const api = (m: string, url: string, body?: unknown) => fetch(url, { method: m, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });

export default function Servicios() {
  const { data, cargando, recargar } = usePoll<{ servicios: ServicioConCausas[]; terminales: Term[] }>("/api/admin/causas", 10000);
  const [nueva, setNueva] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState<{ id: string; texto: string } | null>(null);
  const [editTerm, setEditTerm] = useState<{ id: string; nombre: string } | null>(null);

  const agregar = async (sid: string) => {
    const t = (nueva[sid] ?? "").trim();
    if (!t) return;
    await api("POST", "/api/admin/causas", { servicio_id: sid, texto: t });
    setNueva((p) => ({ ...p, [sid]: "" }));
    recargar();
  };

  const activo = (t: Term) => t.ultima_conexion && Date.now() - new Date(t.ultima_conexion).getTime() < 3 * 60_000;

  return (
    <>
      <PageHeader titulo="Servicios y terminales" sub="Edita las causas que verá el estudiante al dar un voto negativo y revisa el estado de cada terminal." />
      {cargando && !data ? <Spinner /> : (
        <div className="space-y-10">
          <section>
            <h2 className="mb-4 text-lg font-extrabold">Servicios y causas</h2>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data?.servicios.map((s) => (
                <div key={s.id} className="card p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-teal-100 text-teal-600"><ServiceIcon name={s.icono} size={22} /></span>
                    <h3 className="text-lg font-extrabold">{s.nombre}</h3>
                  </div>
                  <ul className="mt-4 space-y-1.5">
                    {s.causas.map((c) => (
                      <li key={c.id} className="group flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-sm">
                        {edit?.id === c.id ? (
                          <>
                            <input autoFocus className="input !py-1 text-sm" value={edit.texto} onChange={(e) => setEdit({ id: c.id, texto: e.target.value })} onKeyDown={async (e) => { if (e.key === "Enter") { await api("PATCH", "/api/admin/causas", edit); setEdit(null); recargar(); } }} />
                            <button aria-label="Guardar" onClick={async () => { await api("PATCH", "/api/admin/causas", edit); setEdit(null); recargar(); }} className="text-teal"><Check size={17} /></button>
                            <button aria-label="Cancelar" onClick={() => setEdit(null)} className="text-navy/40"><X size={17} /></button>
                          </>
                        ) : (
                          <>
                            <span className="flex-1">{c.texto}</span>
                            <button aria-label="Editar" onClick={() => setEdit({ id: c.id, texto: c.texto })} className="text-navy/30 opacity-0 transition hover:text-navy group-hover:opacity-100 focus:opacity-100"><Pencil size={15} /></button>
                            <button aria-label="Quitar" onClick={async () => { if (confirm(`¿Quitar "${c.texto}"? Las opiniones anteriores se conservan.`)) { await api("DELETE", `/api/admin/causas?id=${c.id}`); recargar(); } }} className="text-navy/30 opacity-0 transition hover:text-red-600 group-hover:opacity-100 focus:opacity-100"><Trash2 size={15} /></button>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex gap-2">
                    <input className="input !py-2 text-sm" placeholder="Nueva causa…" maxLength={80} value={nueva[s.id] ?? ""} onChange={(e) => setNueva((p) => ({ ...p, [s.id]: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && agregar(s.id)} />
                    <button onClick={() => agregar(s.id)} className="btn-sm bg-teal text-white hover:bg-teal-600" aria-label="Agregar causa"><Plus size={17} /></button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-lg font-extrabold">Terminales</h2>
            {!data?.terminales.length ? <Vacio texto="Aún no hay terminales. Se registran solos cuando abres /terminal en una tablet." /> : (
              <div className="card overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-navy/50">
                    <tr><th className="px-5 py-3">Terminal</th><th className="px-3 py-3">Servicio fijo</th><th className="px-3 py-3">Estado</th><th className="px-5 py-3 text-right">Acciones</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.terminales.map((t) => (
                      <tr key={t.id}>
                        <td className="px-5 py-3 font-bold">
                          {editTerm?.id === t.id ? (
                            <input autoFocus className="input !py-1 text-sm" value={editTerm.nombre} onChange={(e) => setEditTerm({ id: t.id, nombre: e.target.value })} onBlur={async () => { await api("PATCH", "/api/admin/terminales", editTerm); setEditTerm(null); recargar(); }} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
                          ) : (
                            <button onClick={() => setEditTerm({ id: t.id, nombre: t.nombre })} className="inline-flex items-center gap-1.5 hover:text-teal">{t.nombre} <Pencil size={13} className="text-navy/30" /></button>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <select className="input !py-1.5 text-sm" value={t.servicio_id ?? ""} onChange={async (e) => { await api("PATCH", "/api/admin/terminales", { id: t.id, servicio_id: e.target.value || null }); recargar(); }}>
                            <option value="">Sin servicio fijo</option>
                            {data.servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                          </select>
                        </td>
                        <td className="px-3 py-3">
                          <span className={cx("badge", activo(t) ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500")}>
                            <span className={cx("h-1.5 w-1.5 rounded-full", activo(t) ? "bg-green-500" : "bg-slate-400")} />
                            {activo(t) ? "Activo" : t.ultima_conexion ? `Visto ${hace(t.ultima_conexion)}` : "Sin conexión"}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-2">
                            {t.servicio_id && (
                              <a target="_blank" rel="noreferrer" href={`/terminal?servicio=${data.servicios.find((s) => s.id === t.servicio_id)?.slug}&nombre=${encodeURIComponent(t.nombre)}`} className="btn-sm bg-slate-100 hover:bg-slate-200">Abrir <ExternalLink size={14} /></a>
                            )}
                            <button aria-label="Eliminar terminal" onClick={async () => { if (confirm(`¿Eliminar ${t.nombre}? Sus opiniones se conservan.`)) { await api("DELETE", `/api/admin/terminales?id=${t.id}`); recargar(); } }} className="btn-sm text-navy/40 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 text-sm text-navy/50">Para fijar un servicio en una tablet (sin elegir en pantalla), abre <code className="rounded bg-slate-200 px-1.5">/terminal?servicio=cafeteria</code>. Servicios: biblioteca, cafeteria, comedor, banos, laboratorio, secretaria, aula.</p>
          </section>
        </div>
      )}
    </>
  );
}
