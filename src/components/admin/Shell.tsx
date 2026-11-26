"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Building2, FileText, LayoutDashboard, LogOut, MessageSquare, Settings, X } from "lucide-react";
import Logo from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";
import { usePoll } from "@/lib/usePoll";
import { cx, TIPO_LABEL } from "@/lib/util";
import type { Alerta } from "@/lib/types";

const NAV = [
  { href: "/admin", label: "Inicio", icon: LayoutDashboard },
  { href: "/admin/alertas", label: "Alertas", icon: Bell },
  { href: "/admin/opiniones", label: "Opiniones", icon: MessageSquare },
  { href: "/admin/servicios", label: "Servicios y terminales", icon: Building2 },
  { href: "/admin/reportes", label: "Reportes", icon: FileText },
  { href: "/admin/configuracion", label: "Configuración", icon: Settings },
];

export default function Shell({ email, children }: { email: string; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { data } = usePoll<{ alertas: Alerta[]; abiertas: number }>("/api/admin/alertas?estado=nueva&limit=1", 3000);
  const [toast, setToast] = useState<Alerta | null>(null);
  const ultima = useRef<string | null | undefined>(undefined);

  // Aviso emergente cuando llega una alerta nueva
  useEffect(() => {
    if (!data) return;
    const id = data.alertas[0]?.id ?? null;
    if (ultima.current !== undefined && id && id !== ultima.current) {
      setToast(data.alertas[0]);
      const t = setTimeout(() => setToast(null), 9000);
      ultima.current = id;
      return () => clearTimeout(t);
    }
    ultima.current = id;
  }, [data]);

  const salir = async () => {
    await createClient().auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen lg:flex">
      <aside className="no-print bg-navy text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col">
        <div className="flex items-center justify-between px-5 py-5 lg:block">
          <Logo light size={40} />
          <button onClick={salir} className="rounded-lg p-2 text-white/70 hover:bg-white/10 lg:hidden" aria-label="Cerrar sesión"><LogOut size={20} /></button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:pb-0">
          {NAV.map(({ href, label, icon: Icon }) => {
            const activo = href === "/admin" ? path === "/admin" : path.startsWith(href);
            return (
              <Link key={href} href={href} className={cx("relative flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition", activo ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white")}>
                <Icon size={19} />
                <span className="whitespace-nowrap">{label}</span>
                {href === "/admin/alertas" && (data?.abiertas ?? 0) > 0 && (
                  <span className="ml-auto grid min-w-[22px] place-items-center rounded-full bg-red-500 px-1.5 text-xs font-bold text-white">{data!.abiertas}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="hidden border-t border-white/10 p-4 lg:block">
          <p className="truncate text-xs text-white/60">{email}</p>
          <button onClick={salir} className="mt-2 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10">
            <LogOut size={17} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="no-print flex items-center justify-end gap-2 px-5 pt-4 text-xs font-bold text-teal-600 sm:px-8">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-pulseRing rounded-full bg-teal" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-teal" />
          </span>
          EN VIVO
        </div>
        <main className="px-5 pb-12 pt-2 sm:px-8">{children}</main>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20 }} className="no-print fixed bottom-6 right-6 z-50 w-[22rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-red-200 bg-white p-4 shadow-glass">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-100 text-red-600"><Bell size={20} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-red-600">Nueva alerta · {TIPO_LABEL[toast.tipo]}</p>
                <p className="mt-0.5 text-sm text-navy/80">{toast.detalle}</p>
                {toast.causa_principal && <p className="mt-1 text-xs font-semibold text-navy/60">Causa principal: {toast.causa_principal}</p>}
                <Link href="/admin/alertas" onClick={() => setToast(null)} className="mt-2 inline-block text-sm font-bold text-teal-600 hover:underline">Ver alertas</Link>
              </div>
              <button onClick={() => setToast(null)} aria-label="Cerrar" className="text-navy/40 hover:text-navy"><X size={18} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
