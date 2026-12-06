import { NextResponse } from "next/server";
import { current, handle, planOf, readJson, str } from "@/lib/auth";
import { ping } from "@/lib/admin";

/** A heartbeat every minute from the website and the app, for the "Online now" count. */
export const POST = handle(async (req: Request) => {
  const b = await readJson<{ sid?: string; app?: boolean }>(req);
  const sid = str(b.sid, 40).replace(/[^a-z0-9]/gi, "");
  if (!sid) return NextResponse.json({ ok: false });
  const s = await current().catch(() => null);
  if (s?.k === "a") return NextResponse.json({ ok: true });
  ping(s?.k === "u" ? { sid, uid: s.user.id, name: s.user.name, plan: planOf(s.user), app: !!b.app, t: Date.now() } : { sid, name: "Visitor", app: !!b.app, t: Date.now() });
  return NextResponse.json({ ok: true });
});
