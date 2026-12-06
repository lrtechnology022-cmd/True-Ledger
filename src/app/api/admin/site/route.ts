import { NextResponse } from "next/server";
import { handle, readJson, requireAdmin } from "@/lib/auth";
import { getSite, logA, saveSite } from "@/lib/admin";
import { normSite } from "@/lib/site";

/** Publish website content, plans, bank logos and payment settings. */
export const PUT = handle(async (req: Request) => {
  const a = await requireAdmin(req);
  const c = normSite(await readJson(req)), cur = await getSite();
  // Razorpay on/off and the Key ID are changed only from the Razorpay settings.
  c.pay.rzpOn = cur.pay.rzpOn; c.pay.rzpKey = cur.pay.rzpKey;
  await saveSite(c);
  await logA("publish", "Website settings published", a.name);
  return NextResponse.json(c);
});
