import { NextResponse } from "next/server";
import { checkPassword, current, handle, hashPassword, HttpError, readJson, sameOrigin, saveAdmin, saveUser, setSession, slow, verifyPassword } from "@/lib/auth";

/** Change your own password (user or Super admin). Signs out other devices. */
export const POST = handle(async (req: Request) => {
  sameOrigin(req);
  const s = await current();
  if (!s) throw new HttpError(401, "Please log in again.");
  const b = await readJson<{ current?: string; next?: string }>(req);
  const hash = s.k === "a" ? s.admin.hash : s.user.hash;
  if (!(await verifyPassword(String(b.current ?? ""), hash))) { await slow(); throw new HttpError(400, "Your current password is not correct."); }
  const nh = await hashPassword(checkPassword(b.next));
  const res = NextResponse.json({ ok: true });
  if (s.k === "a") { const a = { ...s.admin, hash: nh, v: s.admin.v + 1 }; await saveAdmin(a); return setSession(res, "a", a.email, a.v); }
  const u = { ...s.user, hash: nh, v: s.user.v + 1 };
  await saveUser(u);
  return setSession(res, "u", u.id, u.v);
});
