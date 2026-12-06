import { NextResponse } from "next/server";
import { handle, HttpError, rateLimit, readJson, requireUser, str } from "@/lib/auth";
import { getSite, razorpay, RZP_API, saveOrder } from "@/lib/admin";

/** Creates a Razorpay order for a plan. The amount always comes from the plan settings, never from the browser. */
export const POST = handle(async (req: Request) => {
  const u = await requireUser(req);
  rateLimit(req, "rzp-order", 20, 60 * 60e3);
  const { plan } = await readJson<{ plan?: string }>(req);
  const site = await getSite(), p = site.plans.find((x) => x.id === str(plan, 30)), k = await razorpay();
  if (!site.pay.rzpOn || !k) throw new HttpError(400, "Online payment is not set up yet.");
  if (!p || p.amt <= 0) throw new HttpError(400, "This plan has no price set yet.");
  const r = await fetch(RZP_API + "/v1/orders", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Basic " + Buffer.from(`${k.keyId}:${k.secret}`).toString("base64") },
    body: JSON.stringify({ amount: Math.round(p.amt * 100), currency: "INR", receipt: `tl_${u.id.slice(0, 10)}_${Date.now().toString(36)}`, notes: { uid: u.id, plan: p.id } }),
  });
  const o = await r.json().catch(() => ({}));
  if (!r.ok || !o.id) { console.error("Razorpay order failed", r.status, o?.error); throw new HttpError(502, "Could not start the payment. Please try again."); }
  await saveOrder({ id: o.id, uid: u.id, plan: p.id, amt: p.amt, per: p.per, t: Date.now(), status: "created" });
  return NextResponse.json({ orderId: o.id, keyId: k.keyId, amount: o.amount, currency: "INR", plan: p.n, name: u.name, email: u.email, contact: u.mobile });
});
