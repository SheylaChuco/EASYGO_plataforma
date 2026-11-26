"use client";

import { useEffect, useState } from "react";
import { KeyRound, RotateCcw, Save } from "lucide-react";
import { usePoll } from "@/lib/usePoll";
import { PageHeader, Spinner } from "@/components/admin/ui";
import { createClient } from "@/lib/supabase/client";

type Fila = { clave: string; valor: number; descripcion: string };
const NOMBRES: Record<string, string> = {
  pico_negativo_votos: "Pico negativo: votos",
  pico_negativo_minutos: "Pico negativo: minutos",
  racha_muy_mala: "Racha de “Muy mal”: votos seguidos",
  caida_puntos: "Caída de satisfacción: puntos",
  caida_min_votos: "Caída de satisfacción: votos mínimos",
  recurrente_votos: "Problema recurrente: repeticiones",
  recurrente_minutos: "Problema recurrente: minutos",
  terminal_inactivo_horas: "Terminal inactivo: horas",
  votos_max_por_minuto: "Votos máximos por minuto (anti spam)",
};

export default function Configuracion() {
  const { data, cargando } = usePoll<{ config: Fila[]; defaults: Record<string, number> }>("/api/admin/config", 0);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [msgClave, setMsgClave] = useState<{ ok: boolean; t: string } | null>(null);

  useEffect(() => { if (data) setVals(Object.fromEntries(data.config.map((c) => [c.clave, String(c.valor)]))); }, [data]);

  const guardar = async () => {
    const r = await fetch("/api/admin/config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(vals) });
    const j = await r.json();
    setMsg(r.ok ? { ok: true, t: "Cambios guardados." } : { ok: false, t: j.error ?? "No se pudo guardar." });
    setTimeout(() => setMsg(null), 4000);
  };

  const cambiarClave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (clave.length < 8) return setMsgClave({ ok: false, t: "Usa al menos 8 caracteres." });
    if (clave !== clave2) return setMsgClave({ ok: false, t: "Las contraseñas no coinciden." });
    const { error } = await createClient().auth.updateUser({ password: clave });
    setMsgClave(error ? { ok: false, t: "No se pudo cambiar la contraseña." } : { ok: true, t: "Contraseña actualizada." });
    if (!error) { setClave(""); setClave2(""); }
  };

  return (
    <>
      <PageHeader titulo="Configuración" sub="Ajusta cuándo se activan las alertas y cambia tu contraseña." />
      {cargando && !data ? <Spinner /> : (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="card p-6 lg:col-span-2">
            <h2 className="text-lg font-extrabold">Umbrales de alertas</h2>
            <p className="mt-1 text-sm text-navy/60">Para la demo están bajos (se activan con pocos votos). En uso real, súbelos: por ejemplo 5 votos negativos en 30 minutos.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {data?.config.map((c) => (
                <div key={c.clave}>
                  <label className="label" htmlFor={c.clave}>{NOMBRES[c.clave] ?? c.clave}</label>
                  <input id={c.clave} type="number" min={0} className="input" value={vals[c.clave] ?? ""} onChange={(e) => setVals((p) => ({ ...p, [c.clave]: e.target.value }))} />
                  <p className="mt-1 text-xs text-navy/50">{c.descripcion}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button onClick={guardar} className="btn-primary !px-6 !py-2.5"><Save size={17} /> Guardar cambios</button>
              <button onClick={() => data && setVals(Object.fromEntries(Object.entries(data.defaults).map(([k, v]) => [k, String(v)])))} className="btn-outline !px-5 !py-2.5"><RotateCcw size={16} /> Valores de demo</button>
              {msg && <span role="status" className={`text-sm font-bold ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.t}</span>}
            </div>
          </section>

          <section className="card h-fit p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><KeyRound size={19} className="text-teal" /> Cambiar contraseña</h2>
            <form onSubmit={cambiarClave} className="mt-4 space-y-3">
              <div><label className="label" htmlFor="c1">Nueva contraseña</label><input id="c1" type="password" autoComplete="new-password" className="input" value={clave} onChange={(e) => setClave(e.target.value)} /></div>
              <div><label className="label" htmlFor="c2">Repite la contraseña</label><input id="c2" type="password" autoComplete="new-password" className="input" value={clave2} onChange={(e) => setClave2(e.target.value)} /></div>
              {msgClave && <p role="status" className={`text-sm font-bold ${msgClave.ok ? "text-green-600" : "text-red-600"}`}>{msgClave.t}</p>}
              <button type="submit" className="btn-primary w-full !py-2.5">Actualizar</button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
