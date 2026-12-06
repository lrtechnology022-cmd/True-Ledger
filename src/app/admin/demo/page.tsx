import type { Metadata } from "next";
import AdminDashboard from "@/components/auth/AdminDashboard";

export const metadata: Metadata = { title: "Super admin demo · True Ledger", robots: { index: false } };

/** The demo Super admin login (admin@trueledger.demo): simulated users, nothing saved. */
export default function AdminDemo() {
  return <AdminDashboard name="Super admin (demo)" email="admin@trueledger.demo" demo />;
}
