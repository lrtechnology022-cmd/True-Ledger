import { NextResponse } from "next/server";
import { checkPassword, getAdmin, getIndex, handle, hashPassword, HttpError, normEmail, rateLimit, readJson, sameOrigin, saveAdmin, serial, setSession, str } from "@/lib/auth";

/** First-time Super admin setup. Allowed only while no admin exists, and only with the setup code
    (ADMIN_SETUP_CODE, kept in Google Secret Manager) when one is configured. */
export const GET = handle(async () => NextResponse.json({ setup: !(await getAdmin()), needCode: !!process.env.ADMIN_SETUP_CODE }));

export const POST = handle(async (req: Request) => {
  sameOrigin(req);
  rateLimit(req, "setup", 8, 15 * 60e3);
  const b = await readJson<{ name?: string; email?: string; password?: string; code?: string }>(req);
  const need = process.env.ADMIN_SETUP_CODE;
  if (need && str(b.code, 200) !== need) throw new HttpError(403, "Wrong setup code.");
  const email = normEmail(b.email), name = str(b.name, 60) || "Super admin";
  if (!email) throw new HttpError(400, "Enter a valid email address.");
  const pw = checkPassword(b.password), hash = await hashPassword(pw);
  const admin = await serial(async () => {
    if (await getAdmin()) throw new HttpError(409, "The Super admin already exists. Please log in.");
    if ((await getIndex())[email]) throw new HttpError(409, "A user account already uses this email. Choose another email for the Super admin.");
    const a = { email, name, hash, v: 1 };
    await saveAdmin(a);
    return a;
  });
  return setSession(NextResponse.json({ role: "admin" }), "a", admin.email, admin.v);
});
