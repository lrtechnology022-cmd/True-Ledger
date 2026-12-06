import { NextResponse } from "next/server";
import { checkPassword, getAdmin, getIndex, handle, hashPassword, HttpError, newId, normEmail, normMobile, pub, rateLimit, readJson, sameOrigin, saveIndex, saveUser, serial, setSession, str, type User } from "@/lib/auth";

export const POST = handle(async (req: Request) => {
  sameOrigin(req);
  rateLimit(req, "register", 6, 60 * 60e3);
  const b = await readJson<{ name?: string; email?: string; mobile?: string; password?: string }>(req);
  const name = str(b.name, 60), email = normEmail(b.email), mobile = str(b.mobile) ? normMobile(b.mobile) : "";
  if (name.length < 2) throw new HttpError(400, "Please enter your full name.");
  if (!email) throw new HttpError(400, "Enter a valid email address.");
  if (str(b.mobile) && !mobile) throw new HttpError(400, "Enter a valid 10-digit Indian mobile number, or leave it empty.");
  const pw = checkPassword(b.password);
  const hash = await hashPassword(pw);
  const u = await serial(async () => {
    const [idx, admin] = await Promise.all([getIndex(), getAdmin()]);
    if (idx[email] || admin?.email === email) throw new HttpError(409, "An account with this email already exists. Please log in.");
    if (mobile && idx[mobile]) throw new HttpError(409, "An account with this mobile number already exists. Please log in.");
    const user: User = { id: newId(), name, email, mobile, hash, v: 1, joined: Date.now(), last: Date.now(), status: "active" };
    await saveUser(user);
    idx[email] = user.id;
    if (mobile) idx[mobile] = user.id;
    await saveIndex(idx);
    return user;
  });
  return setSession(NextResponse.json({ role: "user", user: pub(u) }), "u", u.id, u.v);
});
