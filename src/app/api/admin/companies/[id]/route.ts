import { NextResponse } from "next/server";
import { getUser, handle, HttpError, readJson, requireAdmin, serial, str } from "@/lib/auth";
import { delCompany, getCompany, getSite, logA, saveCompany, syncMembers } from "@/lib/admin";
import { planName } from "@/lib/site";

type P = { params: Promise<{ id: string }> };
type Body = { name?: string; email?: string; note?: string; add?: string; remove?: string; apply?: { plan?: string; until?: number | null; amt?: number; ref?: string } };

/** Rename, add or remove members, or apply a paid plan to the whole company. */
export const PATCH = handle(async (req: Request, { params }: P) => {
  const a = await requireAdmin(req);
  const { id } = await params;
  const b = await readJson<Body>(req), site = await getSite();
  const c = await serial(async () => {
    const c = await getCompany(id);
    if (!c) throw new HttpError(404, "Company not found.");
    const removed: string[] = [];
    if (b.name !== undefined) { const n = str(b.name, 80); if (n.length < 2) throw new HttpError(400, "Enter the company name."); c.name = n; }
    if (b.note !== undefined) c.note = str(b.note, 300) || undefined;
    if (b.add) {
      const u = await getUser(str(b.add, 40));
      if (!u) throw new HttpError(404, "User not found.");
      if (u.co && u.co.id !== c.id) { const old = await getCompany(u.co.id); if (old) { old.members = old.members.filter((m) => m !== u.id); await saveCompany(old); } }
      if (!c.members.includes(u.id)) c.members.push(u.id);
      await logA("company", `${u.name} added to ${c.name}`, a.name);
    }
    if (b.remove) { c.members = c.members.filter((m) => m !== b.remove); removed.push(b.remove); const u = await getUser(b.remove); await logA("company", `${u?.name || "User"} removed from ${c.name}`, a.name); }
    if (b.apply) {
      const p = str(b.apply.plan, 30);
      if (!site.plans.some((x) => x.id === p)) throw new HttpError(400, "Choose a plan.");
      const until = b.apply.until === null ? null : Number(b.apply.until);
      if (until !== null && !(until > Date.now())) throw new HttpError(400, "Choose an end date in the future.");
      const amt = Math.max(0, Math.round(+(b.apply.amt || 0)));
      c.plan = p; c.until = until;
      c.hist = [...c.hist, { plan: p, amt, ref: str(b.apply.ref, 40), t: Date.now(), until, by: a.name }];
      await logA("company", `${c.name}: ${planName(site, p)} plan applied${until ? " until " + new Date(until).toLocaleDateString("en-IN") : ", no end date"}${amt ? ` (₹${amt})` : ""}`, a.name);
    }
    await saveCompany(c);
    await syncMembers(c, removed);
    return c;
  });
  return NextResponse.json({ company: c });
});

export const DELETE = handle(async (req: Request, { params }: P) => {
  const a = await requireAdmin(req);
  const { id } = await params;
  await serial(async () => {
    const c = await getCompany(id);
    if (!c) throw new HttpError(404, "Company not found.");
    await syncMembers(null, c.members);
    await delCompany(id);
    await logA("company", `Company deleted: ${c.name}`, a.name);
  });
  return NextResponse.json({ ok: true });
});
