"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail } from "lucide-react";
import Logo from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password: clave });
    if (error) {
      setError("Correo o contraseña incorrectos. Inténtalo de nuevo.");
      setCargando(false);
      return;
    }
    router.replace("/admin");
    router.refresh();
  };

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-navy p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal/30 blur-3xl" />
        <Logo light size={52} />
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight">La voz de tus estudiantes,<br /><span className="text-teal-400">al instante.</span></h2>
          <p className="mt-4 max-w-md text-lg text-white/70">Métricas, alertas y opiniones en un solo panel para actuar a tiempo.</p>
        </div>
        <p className="relative text-sm text-white/50">Panel de administración · EASYGO</p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <form onSubmit={entrar} className="w-full max-w-sm">
          <div className="lg:hidden"><Logo size={44} /></div>
          <h1 className="mt-8 text-3xl font-extrabold lg:mt-0">Bienvenido/a de vuelta 👋</h1>
          <p className="mt-2 text-navy/60">Ingresa con tu cuenta de administrador.</p>

          <label className="label mt-8" htmlFor="email">Correo</label>
          <div className="relative">
            <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input pl-11" placeholder="admin@institucion.edu.pe" />
          </div>

          <label className="label mt-5" htmlFor="clave">Contraseña</label>
          <div className="relative">
            <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="clave" type="password" required autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} className="input pl-11" placeholder="••••••••" />
          </div>

          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">{error}</p>}
          <button type="submit" disabled={cargando} className="btn-primary mt-7 w-full">{cargando ? "Ingresando…" : "Ingresar"}</button>
        </form>
      </section>
    </main>
  );
}
