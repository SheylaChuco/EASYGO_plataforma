"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Wrench } from "lucide-react";
import { usePoll } from "@/lib/usePoll";
import { PageHeader, Tabs, Vacio, Spinner } from "@/components/admin/ui";
import ServiceIcon from "@/components/ServiceIcon";
import { cx, fmtFecha, hace, TIPO_LABEL } from "@/lib/util";
import type { Alerta, EstadoAlerta } from "@/lib/types";

type Filtro = "abiertas" | "resuelta" | "todas";
const ESTILO: Record<EstadoAlerta, { l: string; c: string; icon: typeof Clock }> = {
  nueva: { l: "Nueva", c: "bg-red-100 text-red-700", icon: AlertTriangle },
  en_atencion: { l: "En atención", c: "bg-amber-100 text-amber-700", icon: Wrench },
  resuelta: { l: "Resuelta", c: "bg-green-100 text-green-700", icon: CheckCircle2 },
};

export default function Alertas() {
  const [filtro, setFiltro] = useState<Filtro>("abiertas");
  const { data, cargando, recargar } = usePoll<{ alertas: Alerta[] }>(`/api/admin/alertas?estado=${filtro === "todas" ? "" : filtro}`, 4000);
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState<string | null>(null);

  const cambiar = async (a: Alerta, estado: EstadoAlerta) => {
    setGuardando(a.id);
    await fetch("/api/admin/alertas", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: a.id, estado, nota: notas[a.id] ?? a.nota ?? "" }) });
    await recargar();
    setGuardando(null);
  };

  return (
    <>
      <PageHeader titulo="Alertas" sub="Problemas detectados a partir de las opiniones. Atiéndelos y márcalos como resueltos.">
        <Tabs<Filtro> valor={filtro} onChange={setFiltro} opciones={[{ v: "abiertas", l: "Abiertas" }, { v: "resuelta", l: "Resueltas" }, { v: "todas", l: "Todas" }]} />
      </PageHeader>

      {cargando && !data ? <Spinner /> : !data?.alertas.length ? (
        <Vacio texto={filtro === "abiertas" ? "Todo en orden: no hay alertas abiertas 🎉" : "No hay alertas para mostrar."} />
      ) : (
        <ul className="space-y-4">
          {data.alertas.map((a) => {
            const e = ESTILO[a.estado];
            return (
              <li key={a.id} className={cx("card overflow-hidden", a.estado === "nueva" && "border-red-200")}>
                <div className="flex flex-wrap items-start gap-4 p-5">
                  <span className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-xl", e.c)}><e.icon size={22} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cx("badge", e.c)}>{e.l}</span>
                      <span className="text-sm font-extrabold">{TIPO_LABEL[a.tipo]}</span>
                      {a.servicio && <span className="inline-flex items-center gap-1 text-sm font-semibold text-navy/60"><ServiceIcon name={a.servicio.icono} size={14} /> {a.servicio.nombre}</span>}
                    </div>
                    <p className="mt-1.5 font-semibold">{a.detalle}</p>
                    {a.causa_principal && <p className="mt-0.5 text-sm text-navy/70">Causa principal: <b>{a.causa_principal}</b></p>}
                    <p className="mt-1 text-xs text-navy/50">{fmtFecha(a.created_at)} · {hace(a.created_at)}{a.resuelta_at && ` · resuelta ${hace(a.resuelta_at)}`}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {a.estado === "nueva" && <button disabled={guardando === a.id} onClick={() => cambiar(a, "en_atencion")} className="btn-sm bg-amber-100 text-amber-800 hover:bg-amber-200">Atender</button>}
                    {a.estado !== "resuelta" && <button disabled={guardando === a.id} onClick={() => cambiar(a, "resuelta")} className="btn-sm bg-teal text-white hover:bg-teal-600">Marcar como resuelta</button>}
                    {a.estado === "resuelta" && <button disabled={guardando === a.id} onClick={() => cambiar(a, "nueva")} className="btn-sm bg-slate-100 text-navy hover:bg-slate-200">Reabrir</button>}
                  </div>
                </div>
                <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                  <input
                    className="input bg-white py-2 text-sm"
                    placeholder="Nota interna (qué se hizo, quién lo atiende…)"
                    value={notas[a.id] ?? a.nota ?? ""}
                    onChange={(ev) => setNotas((p) => ({ ...p, [a.id]: ev.target.value }))}
                    onBlur={() => notas[a.id] !== undefined && notas[a.id] !== (a.nota ?? "") && cambiar(a, a.estado)}
                    maxLength={500}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
