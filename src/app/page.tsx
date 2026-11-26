import Link from "next/link";
import { Tablet, LayoutDashboard } from "lucide-react";
import Logo from "@/components/Logo";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-white via-teal-50 to-navy-50 px-6">
      <Logo size={64} />
      <p className="mt-3 text-lg font-semibold text-teal-600">Tu opinión, al instante.</p>
      <div className="mt-12 grid w-full max-w-2xl gap-5 sm:grid-cols-2">
        <Link href="/terminal" className="card group p-8 transition hover:-translate-y-1 hover:shadow-glass">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-teal-100 text-teal-600"><Tablet size={28} /></span>
          <h2 className="mt-5 text-xl font-extrabold">Terminal del estudiante</h2>
          <p className="mt-1 text-sm text-navy/60">La pantalla donde se da la opinión. Ábrela en la tablet.</p>
        </Link>
        <Link href="/admin" className="card group p-8 transition hover:-translate-y-1 hover:shadow-glass">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-navy-50 text-navy"><LayoutDashboard size={28} /></span>
          <h2 className="mt-5 text-xl font-extrabold">Panel de administración</h2>
          <p className="mt-1 text-sm text-navy/60">Métricas, alertas y opiniones de la institución.</p>
        </Link>
      </div>
    </main>
  );
}
