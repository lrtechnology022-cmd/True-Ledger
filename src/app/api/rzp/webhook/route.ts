import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { applyPaid, getOrder, logA, razorpay, saveOrder } from "@/lib/admin";
import { getUser as _g } from "@/lib/auth";

/** Razorpay webhook (payment.captured / order.paid): switches the plan even if the browser closed
    before the app could confirm the payment. Set the URL and secret in the Razorpay Dashboard. */
export async function POST(req: Request) {
  const raw = await req.text(), k = await razorpay();
  if (!k?.webhook) return NextResponse.json({ ok: false }, { status: 400 });
  const want = Buffer.from(createHmac("sha256", k.webhook).update(raw).digest("hex")), got = Buffer.from(req.headers.get("x-razorpay-signature") || "");
  if (want.length !== got.length || !timingSafeEqual(want, got)) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const e = JSON.parse(raw), pay = e?.payload?.payment?.entity, oid = pay?.order_id || e?.payload?.order?.entity?.id;
    if ((e.event === "payment.captured" || e.event === "order.paid") && oid && pay?.id) {
      const o = await getOrder(oid);
      if (o && o.status !== "paid" && pay.amount === Math.round(o.amt * 100)) {
        await applyPaid(o.uid, { plan: o.plan, amt: o.amt, per: o.per, utr: pay.id, ref: o.t }, "Razorpay");
        await saveOrder({ ...o, status: "paid", payId: pay.id });
        const u = await _g(o.uid);
        await logA("payment", `Razorpay webhook: ${u?.name || "user"} paid ₹${o.amt} (${pay.id})`, "Razorpay");
      }
    }
  } catch (err) { console.error(err); }
  return NextResponse.json({ ok: true });
}
