import type { Metadata } from "next";
import LedgerApp from "@/components/app/LedgerApp";

export const metadata: Metadata = { title: "True Ledger – My ledger", robots: { index: false } };

export default function AppPage() {
  return <LedgerApp />;
}
