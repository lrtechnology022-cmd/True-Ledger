import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { current, getAdmin } from "@/lib/auth";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in · True Ledger", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const s = await current();
  if (s) redirect(s.k === "a" ? "/admin" : "/app");
  const { mode } = await searchParams;
  const setup = !(await getAdmin());
  return <LoginForm setup={setup} needCode={!!process.env.ADMIN_SETUP_CODE} start={mode === "signup" ? "signup" : mode === "setup" && setup ? "setup" : "login"} />;
}
