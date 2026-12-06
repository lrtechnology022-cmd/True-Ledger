import { NextResponse } from "next/server";
import { checkPassword, getAdmin, getIndex, handle, hashPassword, HttpError, newId, normEmail, normMobile, pub, rateLimit, readJson, sameOrigin, saveIndex, saveUser, serial, setSession, str, type User } from "@/lib/auth";
import { logA } from "@/lib/admin";
import { checkOtp } from "@/lib/otp";

type Body = { name?: string; email?: string; mobile?: string; password?: string; acct?: string; terms?: boolean; code?: string };

export const POST = handle(async (req: Request) => {
  sameOrigin(req);
  rateLimit(req, "register", 10, 60 * 60e3);
  const b = await readJson<Body>(req);
  const name = str(b.name, 80), mobile = normMobile(b.mobile), email = str(b.email) ? normEmail(b.email) : "";
  if (name.length < 2) throw new HttpError(400, "Please enter your full name.");
  if (!mobile) throw new HttpError(400, "Enter a valid 10-digit Indian mobile number.");
  if (str(b.email) && !email) throw new HttpError(400, "That email does not look right.");
  if (!b.terms) throw new HttpError(400, "Please accept the Terms and the Privacy Policy to continue.");
  const acct = (["PERSONAL", "FAMILY", "BOTH"].includes(b.acct as string) ? b.acct : "PERSONAL") as User["acct"];
  const pw = checkPassword(b.password, 10);
  checkOtp(mobile, str(b.code, 10));
  const hash = await hashPassword(pw);
  const u = await serial(async () => {
    const [idx, admin] = await Promise.all([getIndex(), getAdmin()]);
    if (email && (idx[email] || admin?.email === email)) throw new HttpError(409, "An account with this email already exists. Please log in.");
    if (idx[mobile]) throw new HttpError(409, "An account with this mobile number already exists. Please log in.");
    const user: User = { id: newId(), name, email, mobile, hash, v: 1, joined: Date.now(), last: Date.now(), status: "active", acct, plan: "free", want: acct === "PERSONAL" ? undefined : "family" };
    await saveUser(user);
    if (email) idx[email] = user.id;
    idx[mobile] = user.id;
    await saveIndex(idx);
    return user;
  });
  await logA("signup", `New sign-up: ${u.name}`, u.name);
  return setSession(NextResponse.json({ role: "user", user: pub(u) }), "u", u.id, u.v);
});
