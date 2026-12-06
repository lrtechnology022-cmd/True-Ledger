import { NextResponse } from "next/server";
import { current, getAdmin, handle, pub } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const GET = handle(async () => {
  const s = await current();
  const setup = !(await getAdmin());
  if (!s) return NextResponse.json({ role: null, setup });
  if (s.k === "a") return NextResponse.json({ role: "admin", admin: { name: s.admin.name, email: s.admin.email }, setup });
  return NextResponse.json({ role: "user", user: pub(s.user), setup });
});
