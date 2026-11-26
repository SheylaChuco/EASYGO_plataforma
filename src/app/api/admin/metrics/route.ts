import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/auth";
import { calcularMetricas } from "@/lib/metrics";
import { evaluarAlertas } from "@/lib/alertas";
import { isUuid } from "@/lib/util";
import type { Rango } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const g = await adminGuard();
  if ("error" in g) return g.error;
  const sp = new URL(req.url).searchParams;
  const r = sp.get("rango");
  const rango: Rango = r === "hoy" || r === "30" ? r : "7";
  const sid = sp.get("servicio");
  try { await evaluarAlertas(g.db); } catch { /* no bloquea el panel */ }
  const data = await calcularMetricas(g.db, rango, isUuid(sid) ? sid : null);
  return NextResponse.json(data);
}
