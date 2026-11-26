"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Maximize2, MessageSquarePlus, RotateCcw } from "lucide-react";
import Face, { FACE_LABELS } from "./Faces";
import Logo from "./Logo";
import ServiceIcon from "./ServiceIcon";
import type { ServicioConCausas } from "@/lib/types";

type Paso = "bienvenida" | "servicio" | "calificar" | "causas" | "gracias";

const IDLE_MS = 30_000;
const GRACIAS_SEG = 5;

function codigoTerminal(): string {
  try {
    let c = localStorage.getItem("easygo_terminal");
    if (!c) {
      c = crypto.randomUUID();
      localStorage.setItem("easygo_terminal", c);
    }
    return c;
  } catch {
    return `volatil-${Math.random().toString(36).slice(2, 12)}`;
  }
}

export default function Kiosk() {
  const [servicios, setServicios] = useState<ServicioConCausas[] | null>(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [paso, setPaso] = useState<Paso>("bienvenida");
  const [servicio, setServicio] = useState<ServicioConCausas | null>(null);
  const [calificacion, setCalificacion] = useState<number | null>(null);
  const [causas, setCausas] = useState<string[]>([]);
  const [comentario, setComentario] = useState("");
  const [verComentario, setVerComentario] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [negativo, setNegativo] = useState(false);
  const [seg, setSeg] = useState(GRACIAS_SEG);
  const fijo = useRef<string | null>(null); // servicio fijo por URL (?servicio=cafeteria)
  const nombreTerm = useRef<string | undefined>(undefined);
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reiniciar = useCallback(() => {
    setPaso("bienvenida");
    setServicio(null);
    setCalificacion(null);
    setCausas([]);
    setComentario("");
    setVerComentario(false);
    setErrorEnvio(null);
    setEnviando(false);
  }, []);

  // Carga de servicios + parámetros de la URL
  const cargar = useCallback(async () => {
    setErrorCarga(false);
    try {
      const r = await fetch("/api/servicios", { cache: "no-store" });
      if (!r.ok) throw new Error();
      const j = await r.json();
      setServicios(j.servicios);
    } catch {
      setErrorCarga(true);
    }
  }, []);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    fijo.current = sp.get("servicio");
    nombreTerm.current = sp.get("nombre") ?? undefined;
    cargar();
  }, [cargar]);

  // Aviso de conexión cada minuto
  useEffect(() => {
    const ping = () =>
      fetch("/api/ping", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ codigo: codigoTerminal(), nombre: nombreTerm.current, servicio_slug: fijo.current }) }).catch(() => {});
    ping();
    const t = setInterval(ping, 60_000);
    return () => clearInterval(t);
  }, []);

  // Reinicio por inactividad (no aplica en bienvenida ni en gracias)
  useEffect(() => {
    if (idle.current) clearTimeout(idle.current);
    if (paso === "bienvenida" || paso === "gracias") return;
    const arm = () => {
      if (idle.current) clearTimeout(idle.current);
      idle.current = setTimeout(reiniciar, IDLE_MS);
    };
    arm();
    window.addEventListener("pointerdown", arm);
    window.addEventListener("keydown", arm);
    return () => {
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
      if (idle.current) clearTimeout(idle.current);
    };
  }, [paso, reiniciar, calificacion, verComentario]);

  // Cuenta regresiva de la pantalla final
  useEffect(() => {
    if (paso !== "gracias") return;
    setSeg(GRACIAS_SEG);
    const t = setInterval(() => setSeg((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [paso]);
  useEffect(() => {
    if (paso === "gracias" && seg <= 0) reiniciar();
  }, [seg, paso, reiniciar]);

  const empezar = () => {
    const f = fijo.current && servicios?.find((s) => s.slug === fijo.current);
    if (f) {
      setServicio(f);
      setPaso("calificar");
    } else setPaso("servicio");
  };

  const enviar = async (cal: number, cs: string[], com: string) => {
    if (!servicio) return;
    setEnviando(true);
    setErrorEnvio(null);
    try {
      const r = await fetch("/api/opiniones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ servicio_id: servicio.id, calificacion: cal, causas: cs, comentario: com, codigo: codigoTerminal() }),
      });
      if (r.status === 429) {
        const j = await r.json();
        setErrorEnvio(j.mensaje ?? "¡Gracias! Dale un respiro a la pantalla 😄 y vuelve en un momento.");
        setEnviando(false);
        return;
      }
      if (!r.ok) throw new Error();
      setNegativo(cal <= 2);
      setPaso("gracias");
    } catch {
      setErrorEnvio("Ups, no pudimos enviar tu opinión. Inténtalo otra vez.");
    }
    setEnviando(false);
  };

  const calificar = (i: number) => {
    const cal = i + 1;
    setCalificacion(cal);
    if (cal <= 2) setPaso("causas");
    else enviar(cal, [], "");
  };

  const atras = () => {
    setErrorEnvio(null);
    if (paso === "causas") {
      setCausas([]);
      setCalificacion(null);
      setPaso("calificar");
    } else if (paso === "calificar") {
      if (fijo.current) reiniciar();
      else setPaso("servicio");
    } else if (paso === "servicio") setPaso("bienvenida");
  };

  const pantallaCompleta = () => {
    const el = document.documentElement;
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  };

  const variantes = { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -24 } };

  return (
    <div className="kiosk relative flex min-h-screen select-none flex-col overflow-hidden bg-gradient-to-br from-white via-teal-50 to-navy-50">
      <div className="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-teal/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[32rem] w-[32rem] rounded-full bg-navy/10 blur-3xl" />

      <header className="relative z-10 flex items-center justify-between px-8 py-6">
        <Logo size={46} />
        <div className="flex items-center gap-3">
          {paso !== "bienvenida" && paso !== "gracias" && (
            <button onClick={reiniciar} aria-label="Volver al inicio" className="grid h-12 w-12 place-items-center rounded-full bg-white/80 text-navy shadow-card transition active:scale-95">
              <RotateCcw size={20} />
            </button>
          )}
          <button onClick={pantallaCompleta} aria-label="Pantalla completa" className="grid h-12 w-12 place-items-center rounded-full bg-white/80 text-navy/60 shadow-card transition active:scale-95">
            <Maximize2 size={20} />
          </button>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 pb-10">
        <AnimatePresence mode="wait">
          {errorCarga && (
            <motion.div key="err" {...variantes} className="text-center">
              <p className="text-2xl font-extrabold">Ups, no pudimos cargar la pantalla</p>
              <button onClick={cargar} className="btn-primary mt-6 text-lg">Intentar de nuevo</button>
            </motion.div>
          )}

          {!errorCarga && paso === "bienvenida" && (
            <motion.div key="b" {...variantes} className="max-w-3xl text-center">
              <motion.div animate={{ rotate: [0, 14, -8, 14, 0] }} transition={{ repeat: Infinity, duration: 2.4, repeatDelay: 2 }} className="mb-4 inline-block text-7xl">👋</motion.div>
              <h1 className="text-5xl font-extrabold leading-tight sm:text-6xl">¡Hola! Cuéntanos cómo te fue</h1>
              <p className="mt-4 text-2xl font-semibold text-teal-600">Tu opinión, al instante.</p>
              <button onClick={empezar} disabled={!servicios} className="btn-primary relative mt-12 px-14 py-6 text-2xl">
                <span className="absolute inset-0 -z-10 animate-pulseRing rounded-full bg-teal/40" />
                {servicios ? "Empezar" : "Cargando…"}
              </button>
            </motion.div>
          )}

          {!errorCarga && paso === "servicio" && servicios && (
            <motion.div key="s" {...variantes} className="w-full max-w-5xl text-center">
              <h2 className="text-4xl font-extrabold sm:text-5xl">¿Qué servicio usaste?</h2>
              <div className="mt-10 flex flex-wrap justify-center gap-4 sm:gap-5">
                {servicios.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => { setServicio(s); setPaso("calificar"); }}
                    className="card flex w-[calc(50%-0.5rem)] flex-col items-center gap-3 px-4 py-7 transition active:scale-95 active:bg-teal-50 sm:w-[calc(25%-1rem)] sm:py-9"
                  >
                    <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-teal to-teal-400 text-white shadow-glow sm:h-20 sm:w-20">
                      <ServiceIcon name={s.icono} size={36} strokeWidth={2} />
                    </span>
                    <span className="text-xl font-extrabold sm:text-2xl">{s.nombre}</span>
                  </button>
                ))}
              </div>
              <BotonAtras onClick={atras} />
            </motion.div>
          )}

          {!errorCarga && paso === "calificar" && servicio && (
            <motion.div key="c" {...variantes} className="w-full max-w-4xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-teal-100 px-5 py-2 text-lg font-bold text-teal-600">
                <ServiceIcon name={servicio.icono} size={22} /> {servicio.nombre}
              </span>
              <h2 className="mt-6 text-4xl font-extrabold leading-tight sm:text-5xl">¿Cómo fue tu experiencia en {servicio.nombre.toLowerCase()}?</h2>
              <div className="mt-12 flex items-end justify-center gap-3 sm:gap-7">
                {[0, 1, 2, 3, 4].map((i) => (
                  <motion.button
                    key={i}
                    onClick={() => calificar(i)}
                    disabled={enviando}
                    whileTap={{ scale: 0.88 }}
                    aria-label={FACE_LABELS[i]}
                    className="flex flex-col items-center gap-3 rounded-3xl p-2 disabled:opacity-60"
                  >
                    <Face index={i} size={112} className="drop-shadow-lg" />
                    <span className="text-lg font-bold text-navy/80 sm:text-xl">{FACE_LABELS[i]}</span>
                  </motion.button>
                ))}
              </div>
              {errorEnvio && <MensajeError texto={errorEnvio} />}
              <BotonAtras onClick={atras} />
            </motion.div>
          )}

          {!errorCarga && paso === "causas" && servicio && (
            <motion.div key="k" {...variantes} className="w-full max-w-4xl text-center">
              <Face index={(calificacion ?? 1) - 1} size={72} className="mx-auto" />
              <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">Lamentamos que no haya sido la mejor 😕 ¿Qué pasó?</h2>
              <p className="mt-2 text-lg text-navy/60">Puedes elegir una o varias.</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {servicio.causas.map((c) => {
                  const on = causas.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      onClick={() => setCausas((p) => (on ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                      aria-pressed={on}
                      className={`flex items-center gap-2 rounded-full border-2 px-6 py-4 text-lg font-bold transition active:scale-95 ${
                        on ? "border-teal bg-teal text-white shadow-glow" : "border-slate-200 bg-white text-navy"
                      }`}
                    >
                      {on && <Check size={20} strokeWidth={3} />} {c.texto}
                    </button>
                  );
                })}
              </div>

              {verComentario ? (
                <textarea
                  autoFocus
                  value={comentario}
                  onChange={(e) => setComentario(e.target.value.slice(0, 300))}
                  placeholder="Cuéntanos un poco más (opcional)"
                  rows={3}
                  className="input mx-auto mt-6 max-w-2xl text-lg"
                />
              ) : (
                <button onClick={() => setVerComentario(true)} className="mx-auto mt-6 flex items-center gap-2 text-lg font-semibold text-teal-600 underline-offset-4 hover:underline">
                  <MessageSquarePlus size={20} /> Escribir algo más
                </button>
              )}

              {errorEnvio && <MensajeError texto={errorEnvio} />}
              <div className="mt-8 flex items-center justify-center gap-4">
                <button onClick={atras} className="btn-outline px-8 py-4 text-lg"><ArrowLeft size={20} /> Atrás</button>
                <button onClick={() => enviar(calificacion ?? 1, causas, comentario)} disabled={enviando} className="btn-primary px-12 py-4 text-xl">
                  {enviando ? "Enviando…" : "Enviar"}
                </button>
              </div>
            </motion.div>
          )}

          {!errorCarga && paso === "gracias" && (
            <motion.div key="g" {...variantes} className="max-w-2xl text-center">
              <div className="relative mx-auto grid h-36 w-36 place-items-center">
                <svg className="absolute inset-0 -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="54" fill="none" stroke="#D9F4F4" strokeWidth="8" />
                  <circle cx="60" cy="60" r="54" fill="none" stroke="#019C9E" strokeWidth="8" strokeLinecap="round" strokeDasharray={339} strokeDashoffset={339 * (1 - Math.max(seg, 0) / GRACIAS_SEG)} style={{ transition: "stroke-dashoffset 1s linear" }} />
                </svg>
                <span className="grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-teal to-teal-400 text-white shadow-glow"><Check size={52} strokeWidth={3} /></span>
              </div>
              <h2 className="mt-8 text-5xl font-extrabold">{negativo ? "Gracias por contarnos" : "¡Gracias! 💙"}</h2>
              <p className="mt-4 text-2xl text-navy/70">
                {negativo ? "Ya avisamos al equipo para que lo revise." : "Tu opinión fue registrada."}
              </p>
              <button onClick={reiniciar} className="btn-outline mt-10 px-8 py-4 text-lg">Listo</button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function BotonAtras({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="btn-outline mx-auto mt-10 px-8 py-4 text-lg">
      <ArrowLeft size={20} /> Atrás
    </button>
  );
}

function MensajeError({ texto }: { texto: string }) {
  return <p role="alert" className="mx-auto mt-6 max-w-xl rounded-2xl bg-amber-50 px-5 py-3 text-lg font-semibold text-amber-800">{texto}</p>;
}
