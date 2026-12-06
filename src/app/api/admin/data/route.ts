import { NextResponse } from "next/server";
import { handle, listUsers, pub, requireAdmin } from "@/lib/auth";
import { getLog, getPaySecrets, getSite, listCompanies, listPays, online } from "@/lib/admin";

/** Everything the control centre shows. Sign-up details, plans and payments only: never a ledger. */
export const dynamic = "force-dynamic";
export const GET = handle(async (req: Request) => {
  await requireAdmin(req);
  const [users, pays, log, site, companies, ps] = await Promise.all([listUsers(), listPays(), getLog(), getSite(), listCompanies(), getPaySecrets()]);
  const rzp = { keyId: ps.keyId, hasSecret: !!ps.secret, last4: ps.last4 || "", hasWebhook: !!ps.webhook, on: !!site.pay.rzpOn };
  return NextResponse.json({ users: users.map(pub).sort((a, b) => b.joined - a.joined), pays, log, site, online: online(), companies, rzp }, { headers: { "cache-control": "no-store" } });
});
