import { NextResponse } from "next/server";
import { checkPassword, getIndex, getUser, handle, hashPassword, HttpError, ownPlan as planOf, pub, readJson, requireAdmin, saveIndex, saveUser, serial, str } from "@/lib/auth";
import { delPay, getCompany, getSite, logA, saveCompany } from "@/lib/admin";
import { planName } from "@/lib/site";
import { storage } from "@/lib/storage";

type P = { params: Promise<{ id: string }> };

/** Change a user's plan, approve a plan request, suspend / reactivate, or set a temporary password. */
export const PATCH = handle(async (req: Request, { params }: P) => {
  const a = await requireAdmin(req);
  const { id } = await params;
  const b = await readJson<{ status?: string; password?: string; plan?: string; approve?: boolean }>(req);
  const site = await getSite();
  const out = await serial(async () => {
    const u = await getUser(id);
    if (!u) throw new HttpError(404, "User not found.");
    const next = { ...u }, was = planOf(u);
    if (b.approve && u.want) { next.plan = u.want; next.until = null; next.want = undefined; await logA("approve", `${u.name}: upgrade to ${planName(site, u.want)} approved`, a.name); }
    if (b.plan !== undefined) {
      const p = str(b.plan, 30);
      if (!site.plans.some((x) => x.id === p)) throw new HttpError(400, "Unknown plan.");
      next.plan = p; next.until = null; if (next.want === p) next.want = undefined;
      await logA("plan", `${u.name}: ${planName(site, was)} to ${planName(site, p)}`, a.name);
    }
    if (b.status === "active" || b.status === "suspended") {
      next.status = b.status; next.v = u.v + 1;
      await logA(b.status === "suspended" ? "suspend" : "reactivate", `${b.status === "suspended" ? "Suspended" : "Reactivated"} ${u.name}`, a.name);
    }
    if (b.password !== undefined) {
      next.hash = await hashPassword(checkPassword(b.password)); next.v = u.v + 1; next.resetReq = undefined;
      await logA("password", `Temporary password set for ${u.name}`, a.name);
    }
    await saveUser(next);
    return next;
  });
  return NextResponse.json({ user: pub(out) });
});

/** Deletes the user's account, their ledger and any payment waiting. */
export const DELETE = handle(async (req: Request, { params }: P) => {
  const a = await requireAdmin(req);
  const { id } = await params;
  const u = await getUser(id);
  if (!u) throw new HttpError(404, "User not found.");
  await serial(async () => {
    const idx = await getIndex();
    for (const k of Object.keys(idx)) if (idx[k] === id) delete idx[k];
    await saveIndex(idx);
    await storage().delete(`ledgers/${id}.json`);
    await delPay(id);
    if (u.co) { const c = await getCompany(u.co.id); if (c) await saveCompany({ ...c, members: c.members.filter((m) => m !== id) }); }
    await storage().delete(`users/${id}.json`);
  });
  await logA("delete", `Deleted user ${u.name}`, a.name);
  return NextResponse.json({ ok: true });
});
