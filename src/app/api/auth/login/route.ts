import { NextResponse } from "next/server";
import { getAdmin, getIndex, getUser, handle, HttpError, normEmail, normMobile, pub, rateLimit, readJson, sameOrigin, saveUser, setSession, slow, str, verifyPassword } from "@/lib/auth";

/** One login for everyone: the Super admin's email is checked first, then user accounts (email or mobile). */
export const POST = handle(async (req: Request) => {
  sameOrigin(req);
  rateLimit(req, "login", 10, 15 * 60e3);
  const b = await readJson<{ id?: string; password?: string }>(req);
  const raw = str(b.id, 120), pw = typeof b.password === "string" ? b.password : "";
  const email = normEmail(raw), mobile = normMobile(raw);
  if ((!email && !mobile) || !pw) throw new HttpError(400, "Enter your email or mobile number and your password.");

  const admin = await getAdmin();
  if (admin && email && email === admin.email) {
    if (!(await verifyPassword(pw, admin.hash))) { await slow(); throw new HttpError(401, "Wrong email, mobile number or password."); }
    return setSession(NextResponse.json({ role: "admin", name: admin.name }), "a", admin.email, admin.v);
  }
  const idx = await getIndex(), id = idx[email || mobile];
  const u = id ? await getUser(id) : null;
  if (!u || !(await verifyPassword(pw, u.hash))) { await slow(); throw new HttpError(401, "Wrong email, mobile number or password."); }
  if (u.status === "suspended") throw new HttpError(403, "This account is suspended. Please contact support.");
  const next = { ...u, last: Date.now() };
  await saveUser(next);
  return setSession(NextResponse.json({ role: "user", user: pub(next) }), "u", u.id, u.v);
});
