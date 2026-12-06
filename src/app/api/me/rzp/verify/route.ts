import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { handle, HttpError, pub, readJson, requireUser, str } from "@/lib/auth";
import { applyPaid, getOrder, getSite, logA, razorpay, saveOrder } from "@/lib/admin";
import { planName } from "@/lib/site";

/** After Razorpay Checkout: checks the payment signature with the Key Secret, then switches the plan. */
export const POST = handle(async (req: Request) => {
  const u = await requireUser(req);
  const b = await readJson<{ razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string }>(req);
  const oid = str(b.razorpay_order_id, 60), pid = str(b.razorpay_payment_id, 60), sig = str(b.razorpay_signature, 200);
  const [k, o] = await Promise.all([razorpay(), getOrder(oid)]);
  if (!k || !o || o.uid !== u.id) throw new HttpError(400, "Payment not recognised.");
  const want = Buffer.from(createHmac("sha256", k.secret).update(`${oid}|${pid}`).digest("hex")), got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) throw new HttpError(400, "The payment could not be verified. If money was taken, contact us with the payment ID " + pid + ".");
  const user = await applyPaid(u.id, { plan: o.plan, amt: o.amt, per: o.per, utr: pid, ref: o.t }, "Razorpay");
  if (o.status !== "paid") {
    await saveOrder({ ...o, status: "paid", payId: pid });
    await logA("payment", `Razorpay: ${u.name} paid ₹${o.amt} for ${planName(await getSite(), o.plan)} (${pid})`, "Razorpay");
  }
  return NextResponse.json({ ok: true, user: pub(user) });
});
