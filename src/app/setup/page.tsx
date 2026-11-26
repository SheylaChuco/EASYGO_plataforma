import Logo from "@/components/Logo";

export default function Setup() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
      <Logo />
      <h1 className="mt-8 text-2xl font-extrabold">Falta conectar la base de datos</h1>
      <p className="mt-3 text-navy/70">Crea el archivo <code className="rounded bg-slate-200 px-1.5">.env.local</code> a partir de <code className="rounded bg-slate-200 px-1.5">.env.example</code> y pega las llaves de tu proyecto de Supabase. Luego reinicia con <code className="rounded bg-slate-200 px-1.5">npm run dev</code>. Los pasos completos están en el README.</p>
    </main>
  );
}
