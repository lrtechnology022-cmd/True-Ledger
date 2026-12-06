import { NextResponse } from "next/server";
import { getIndex, handle, HttpError, normMobile, rateLimit, readJson, sameOrigin } from "@/lib/auth";
import { newOtp } from "@/lib/otp";

/** Sign-up step 2: a 6-digit code for the mobile number. No SMS service is connected yet,
    so the code is returned and shown on screen (as in the original design's demo mode). */
export const POST = handle(async (req: Request) => {
  sameOrigin(req);
  rateLimit(req, "otp", 8, 30 * 60e3);
  const b = await readJson<{ mobile?: string }>(req);
  const m = normMobile(b.mobile);
  if (!m) throw new HttpError(400, "Enter a valid 10-digit Indian mobile number.");
  if ((await getIndex())[m]) throw new HttpError(409, "An account with this mobile number already exists. Please log in.");
  return NextResponse.json({ ok: true, demoCode: newOtp(m), masked: m.slice(0, 3) + " " + m.slice(3, 5) + "*****" + m.slice(-2) });
});
