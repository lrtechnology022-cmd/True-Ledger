import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { current } from "@/lib/auth";
import AdminDashboard from "@/components/auth/AdminDashboard";

export const metadata: Metadata = { title: "Super admin · True Ledger", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const s = await current();
  if (!s) redirect("/login");
  if (s.k !== "a") redirect("/app");
  return <AdminDashboard name={s.admin.name} email={s.admin.email} />;
}
