import { NextResponse } from "next/server";
import { handle, HttpError, readJson, requireAdmin, str } from "@/lib/auth";
import { getPaySecrets, getSite, logA, RZP_API, savePaySecrets, saveSite } from "@/lib/admin";

/** Razorpay settings. The Key Secret and webhook secret are encrypted before they are stored
    and are never sent back: the dashboard only sees whether they are set and the last 4 characters. */
export const dynamic = "force-dynamic";
const status = async () => {
  const s = await getPaySecrets(), site = await getSite();
  return { keyId: s.keyId, hasSecret: !!s.secret, last4: s.last4 || "", hasWebhook: !!s.webhook, updated: s.updated || 0, on: !!site.pay.rzpOn };
};
export const GET = handle(async (req: Request) => { await requireAdmin(req); return NextResponse.json(await status()); });

export const PUT = handle(async (req: Request) => {
  const a = await requireAdmin(req);
  const b = await readJson<{ keyId?: string; secret?: string; webhook?: string; on?: boolean; clear?: boolean }>(req);
  const site = await getSite();
  if (b.clear) {
    await savePaySecrets("", undefined, undefined, true);
    await saveSite({ ...site, pay: { ...site.pay, rzpOn: false, rzpKey: "" } });
    await logA("rzp", "Razorpay keys removed", a.name);
    return NextResponse.json(await status());
  }
  const keyId = str(b.keyId, 60), secret = str(b.secret, 100), webhook = str(b.webhook, 100);
  if (!/^rzp_(test|live)_[A-Za-z0-9]{6,}$/.test(keyId)) throw new HttpError(400, "Enter the Razorpay Key ID. It starts with rzp_live_ or rzp_test_.");
  const cur = await getPaySecrets();
  if (!secret && (!cur.secret || cur.keyId !== keyId)) throw new HttpError(400, "Enter the Razorpay Key Secret for this Key ID.");
  if (secret) {
    // Check the keys with Razorpay before saving them.
    const r = await fetch(RZP_API + "/v1/orders?count=1", { headers: { authorization: "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64") } }).catch(() => null);
    if (!r) throw new HttpError(502, "Could not reach Razorpay. Please try again.");
    if (r.status === 401) throw new HttpError(400, "Razorpay did not accept this Key ID and Key Secret. Check them in the Razorpay Dashboard → Account & Settings → API Keys.");
  }
  await savePaySecrets(keyId, secret || undefined, webhook || undefined);
  await saveSite({ ...site, pay: { ...site.pay, rzpKey: keyId, rzpOn: b.on !== false } });
  await logA("rzp", `Razorpay settings saved (${keyId.startsWith("rzp_live_") ? "live" : "test"} mode${b.on === false ? ", turned off" : ""})`, a.name);
  return NextResponse.json(await status());
});
