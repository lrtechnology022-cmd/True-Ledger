import { NextResponse } from "next/server";
import { handle, HttpError, planOf, rateLimit, readJson, requireUser, str } from "@/lib/auth";
import { getPay, getSite, logA, savePay } from "@/lib/admin";

/** "I have paid": the UPI reference and a screenshot, for the Super admin to verify. */
export const POST = handle(async (req: Request) => {
  const u = await requireUser(req);
  rateLimit(req, "pay", 10, 60 * 60e3);
  const b = await readJson<{ plan?: string; utr?: string; shot?: string }>(req);
  const site = await getSite(), p = site.plans.find((x) => x.id === str(b.plan, 30));
  if (!p || p.amt <= 0) throw new HttpError(400, "This plan has no price set yet.");
  if (!site.pay.upi) throw new HttpError(400, "Payments are not set up yet.");
  const utr = str(b.utr, 30).toUpperCase();
  if (!/^[A-Z0-9]{8,24}$/.test(utr)) throw new HttpError(400, "Enter the UPI transaction ID, 8 to 24 letters or numbers.");
  const shot = typeof b.shot === "string" ? b.shot : "";
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(shot) || shot.length > 260000) throw new HttpError(400, "Please upload the payment screenshot.");
  const old = await getPay(u.id);
  if (old && !(u.hist || []).some((h) => h.ref === old.t) && u.rej?.ref !== old.t) throw new HttpError(409, "Your last payment is still waiting for verification.");
  if (planOf(u) === p.id && p.per === "once") throw new HttpError(400, "You already have this plan.");
  const rec = { plan: p.id, amt: p.amt, per: p.per, utr, t: Date.now(), name: u.name, shot };
  await savePay(u.id, rec);
  await logA("paysub", `${u.name} submitted a ${p.n} payment of ₹${p.amt} (ref ${utr})`, u.name);
  return NextResponse.json({ ok: true, pay: { ...rec, shot: undefined } });
});
