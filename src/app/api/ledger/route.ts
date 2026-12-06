import { NextResponse } from "next/server";
import { handle, HttpError, requireUser } from "@/lib/auth";
import { storage } from "@/lib/storage";

/** The signed-in user's own ledger. Nobody else, including the Super admin dashboard, can read it. */
export const dynamic = "force-dynamic";
const MAX = 4 * 1024 * 1024;

export const GET = handle(async (req: Request) => {
  const u = await requireUser(req);
  const d = await storage().getJSON<{ t: number; data: unknown }>(`ledgers/${u.id}.json`);
  return NextResponse.json(d || { t: 0, data: null }, { headers: { "cache-control": "no-store" } });
});

export const PUT = handle(async (req: Request) => {
  const u = await requireUser(req);
  const text = await req.text();
  if (text.length > MAX) throw new HttpError(413, "Your ledger is too large to save. Please contact support.");
  let data: { acc?: unknown; tx?: unknown };
  try { data = JSON.parse(text); } catch { throw new HttpError(400, "Invalid ledger."); }
  if (!data || !Array.isArray(data.acc) || !Array.isArray(data.tx)) throw new HttpError(400, "Invalid ledger.");
  const t = Date.now();
  await storage().setJSON(`ledgers/${u.id}.json`, { t, data });
  return NextResponse.json({ ok: true, t });
});
