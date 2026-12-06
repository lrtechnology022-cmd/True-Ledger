import { NextResponse } from "next/server";
import { handle, listUsers, pub, requireAdmin } from "@/lib/auth";

/** Sign-up details only. Ledgers (transactions, balances, accounts) are never sent to the admin. */
export const dynamic = "force-dynamic";
export const GET = handle(async (req: Request) => {
  await requireAdmin(req);
  const users = (await listUsers()).map(pub).sort((a, b) => b.joined - a.joined);
  return NextResponse.json({ users }, { headers: { "cache-control": "no-store" } });
});
