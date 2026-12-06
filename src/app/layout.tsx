import type { Metadata, Viewport } from "next";
import { Manrope, Space_Grotesk } from "next/font/google";
import "./globals.css";

const body = Manrope({ subsets: ["latin"], variable: "--f-body", display: "swap" });
const head = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--f-head", display: "swap" });

export const metadata: Metadata = {
  title: "True Ledger – Income, Expense & EMI Tracker",
  description: "Track salary, spending, bank accounts, UPI, loans, EMIs and money you lend or borrow. Private by design: your ledger is visible only to you.",
  applicationName: "True Ledger",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "True Ledger", statusBarStyle: "default" },
  openGraph: { title: "True Ledger – Every rupee in, every rupee out, every EMI due", description: "Simple, private money tracking for Indian households.", type: "website" },
};
export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F4F8FB" }, { media: "(prefers-color-scheme: dark)", color: "#0B1324" }],
};

// Applies the saved light/dark choice before first paint, so the page never flashes the wrong theme.
const themeScript = `document.documentElement.classList.add("js");try{var t=localStorage.getItem("tl-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${body.variable} ${head.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
