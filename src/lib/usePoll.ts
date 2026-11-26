"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Consulta una URL cada `ms` milisegundos (por defecto 4 s) para mantener el panel en vivo. */
export function usePoll<T>(url: string | null, ms = 4000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const alive = useRef(true);

  const recargar = useCallback(async () => {
    if (!url) return;
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (r.status === 401) { window.location.href = "/admin/login"; return; }
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Error");
      if (alive.current) { setData(j); setError(null); }
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : "Error");
    } finally {
      if (alive.current) setCargando(false);
    }
  }, [url]);

  useEffect(() => {
    alive.current = true;
    setCargando(true);
    recargar();
    if (!ms) return () => { alive.current = false; };
    const t = setInterval(() => { if (!document.hidden) recargar(); }, ms);
    return () => { alive.current = false; clearInterval(t); };
  }, [recargar, ms]);

  return { data, error, cargando, recargar };
}
