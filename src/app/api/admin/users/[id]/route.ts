import { NextResponse } from "next/server";
import { checkPassword, getIndex, getUser, handle, hashPassword, HttpError, pub, readJson, requireAdmin, saveIndex, saveUser, serial } from "@/lib/auth";
import { storage } from "@/lib/storage";

type P = { params: Promise<{ id: string }> };

/** Suspend / reactivate a user, or set a temporary password when they forget theirs. */
export const PATCH = handle(async (req: Request, { params }: P) => {
  await requireAdmin(req);
  const { id } = await params;
  const u = await getUser(id);
  if (!u) throw new HttpError(404, "User not found.");
  const b = await readJson<{ status?: string; password?: string }>(req);
  const next = { ...u };
  if (b.status === "active" || b.status === "suspended") { next.status = b.status; next.v = u.v + 1; }
  if (b.password !== undefined) { next.hash = await hashPassword(checkPassword(b.password)); next.v = u.v + 1; }
  await saveUser(next);
  return NextResponse.json({ user: pub(next) });
});

/** Deletes the user's account and their ledger. */
export const DELETE = handle(async (req: Request, { params }: P) => {
  await requireAdmin(req);
  const { id } = await params;
  const u = await getUser(id);
  if (!u) throw new HttpError(404, "User not found.");
  await serial(async () => {
    const idx = await getIndex();
    for (const k of Object.keys(idx)) if (idx[k] === id) delete idx[k];
    await saveIndex(idx);
    await storage().delete(`ledgers/${id}.json`);
    await storage().delete(`users/${id}.json`);
  });
  return NextResponse.json({ ok: true });
});
