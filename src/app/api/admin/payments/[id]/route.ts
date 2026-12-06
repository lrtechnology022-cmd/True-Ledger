import { NextResponse } from "next/server";
import { getUser, handle, HttpError, ownPlan, readJson, requireAdmin, saveUser, serial, str } from "@/lib/auth";
import { getPay, getSite, logA } from "@/lib/admin";
import { planName } from "@/lib/site";

/** Approve (the plan switches, valid for a month or a year) or reject a submitted payment. */
export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const a = await requireAdmin(req);
  const { id } = await params;
  const b = await readJson<{ action?: string; reason?: string }>(req);
  const site = await getSite();
  const user = await serial(async () => {
    const [u, r] = await Promise.all([getUser(id), getPay(id)]);
    if (!u || !r) throw new HttpError(404, "Payment not found.");
    if ((u.hist || []).some((h) => h.ref === r.t) || u.rej?.ref === r.t) throw new HttpError(409, "This payment was already handled.");
    const next = { ...u };
    if (b.action === "approve") {
      const now = Date.now(), old = u.until || 0, from = ownPlan(u) === r.plan && old > now ? old : now;
      next.until = r.per === "month" ? from + 30 * 864e5 : r.per === "year" ? from + 365 * 864e5 : null;
      next.plan = r.plan; if (next.want === r.plan) next.want = undefined;
      next.hist = [...(u.hist || []), { plan: r.plan, amt: r.amt, per: r.per, utr: r.utr, t: now, ref: r.t, by: a.name }];
      await logA("payment", `Approved ${planName(site, r.plan)} payment of ₹${r.amt} for ${u.name} (ref ${r.utr})`, a.name);
    } else if (b.action === "reject") {
      next.rej = { ref: r.t, utr: r.utr, t: Date.now(), reason: str(b.reason, 200) || "Payment could not be verified" };
      await logA("payment", `Rejected payment ref ${r.utr} from ${u.name}`, a.name);
    } else throw new HttpError(400, "Choose approve or reject.");
    await saveUser(next);
    return next;
  });
  return NextResponse.json({ ok: true, until: user.until });
});
