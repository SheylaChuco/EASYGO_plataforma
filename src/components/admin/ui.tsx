"use client";
import Face from "@/components/Faces";
import { scoreBg, scoreColor, cx } from "@/lib/util";

export function PageHeader({ titulo, sub, children }: { titulo: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{titulo}</h1>
        {sub && <p className="mt-1 text-navy/60">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function CaritaMini({ valor, size = 30 }: { valor: number; size?: number }) {
  return <Face index={valor - 1} size={size} />;
}

export function ScorePill({ valor }: { valor: number | null }) {
  return <span className={cx("badge", scoreBg(valor))}>{valor === null ? "—" : valor.toFixed(1)}</span>;
}

export function BarraScore({ valor }: { valor: number | null }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${valor ? (valor / 5) * 100 : 0}%`, background: scoreColor(valor) }} />
    </div>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return <div className="grid place-items-center rounded-2xl border-2 border-dashed border-slate-200 px-6 py-12 text-center text-navy/50">{texto}</div>;
}

export function Spinner() {
  return <div className="grid place-items-center py-16"><div className="h-9 w-9 animate-spin rounded-full border-4 border-teal-100 border-t-teal" /></div>;
}

export function Tabs<T extends string>({ valor, opciones, onChange }: { valor: T; opciones: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="no-print inline-flex rounded-xl bg-white p-1 shadow-card">
      {opciones.map((o) => (
        <button key={o.v} onClick={() => onChange(o.v)} className={cx("rounded-lg px-4 py-1.5 text-sm font-bold transition", valor === o.v ? "bg-navy text-white shadow" : "text-navy/60 hover:text-navy")}>
          {o.l}
        </button>
      ))}
    </div>
  );
}
