import { NextResponse } from "next/server";
import { getUser, handle, HttpError, pub, readJson, requireUser, saveUser, str } from "@/lib/auth";
import { getPay, getSite } from "@/lib/admin";

/** The signed-in user's plan, any payment waiting for approval, and their payment history. */
export const dynamic = "force-dynamic";
export const GET = handle(async (req: Request) => {
  const u = await requireUser(req);
  const p = await getPay(u.id);
  return NextResponse.json({ user: pub(u), pending: p && !(u.hist || []).some((h) => h.ref === p.t) && u.rej?.ref !== p.t ? { ...p, shot: undefined } : null });
});
/** Ask for a plan with no price set; the Super admin approves it. */
export const POST = handle(async (req: Request) => {
  const u = await requireUser(req);
  const { want } = await readJson<{ want?: string }>(req);
  const site = await getSite(), id = str(want, 30);
  if (!site.plans.some((p) => p.id === id)) throw new HttpError(400, "Choose a plan.");
  const fresh = (await getUser(u.id))!;
  await saveUser({ ...fresh, want: id });
  return NextResponse.json({ ok: true });
});
