import { NextResponse } from "next/server";
import { clearSession, handle, sameOrigin } from "@/lib/auth";

export const POST = handle(async (req: Request) => {
  sameOrigin(req);
  return clearSession(NextResponse.json({ ok: true }));
});
