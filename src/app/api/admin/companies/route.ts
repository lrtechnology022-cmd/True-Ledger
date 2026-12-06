import { NextResponse } from "next/server";
import { handle, HttpError, newId, normEmail, readJson, requireAdmin, str } from "@/lib/auth";
import { logA, saveCompany, type Company } from "@/lib/admin";

/** Create a company. Add members and apply a paid plan from the Companies tab. */
export const POST = handle(async (req: Request) => {
  const a = await requireAdmin(req);
  const b = await readJson<{ name?: string; email?: string; note?: string }>(req);
  const name = str(b.name, 80);
  if (name.length < 2) throw new HttpError(400, "Enter the company name.");
  const c: Company = { id: newId(), name, email: normEmail(b.email) || undefined, note: str(b.note, 300) || undefined, plan: "free", until: null, members: [], created: Date.now(), hist: [] };
  await saveCompany(c);
  await logA("company", `Company created: ${name}`, a.name);
  return NextResponse.json({ company: c });
});
