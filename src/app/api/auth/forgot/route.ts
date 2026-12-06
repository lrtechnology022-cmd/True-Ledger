import { NextResponse } from "next/server";
import { getIndex, getUser, handle, normEmail, normMobile, rateLimit, readJson, sameOrigin, saveUser, str } from "@/lib/auth";
import { logA } from "@/lib/admin";

/** Forgot password: flags the account so the Super admin can set a temporary password.
    The answer is the same whether or not the account exists. */
export const POST = handle(async (req: Request) => {
  sameOrigin(req);
  rateLimit(req, "forgot", 5, 60 * 60e3);
  const b = await readJson<{ id?: string }>(req);
  const raw = str(b.id, 120), key = normEmail(raw) || normMobile(raw);
  const id = key ? (await getIndex())[key] : undefined, u = id ? await getUser(id) : null;
  if (u && u.status === "active") { await saveUser({ ...u, resetReq: Date.now() }); await logA("reset", `${u.name} asked for a password reset`, u.name); }
  return NextResponse.json({ ok: true });
});
