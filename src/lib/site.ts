/* Website and plan settings the Super admin edits in the control centre. Shared by server and browser. */

export type FeatKey = "rep_view" | "rep_dl" | "rep_bank" | "tx_csv" | "dd" | "budgets" | "loans" | "p2p" | "share_bk" | "family";
export const FEATS: { k: FeatKey; l: string; d: string }[] = [
  { k: "rep_view", l: "Full monthly report", d: "Account table, spending by category and every entry" },
  { k: "rep_dl", l: "Download reports", d: "Save the monthly report as a file" },
  { k: "rep_bank", l: "Bank-wise and cash reports", d: "A report for each bank, for cash, or for one account" },
  { k: "tx_csv", l: "Export transactions", d: "Download the transaction list as CSV" },
  { k: "dd", l: "Click-through details", d: "Tap any figure on the dashboard to see what is behind it" },
  { k: "budgets", l: "Budgets", d: "Monthly limits for each category" },
  { k: "loans", l: "Loans and EMIs", d: "Track loans and pay EMIs" },
  { k: "p2p", l: "P2P lending", d: "Money lent and borrowed" },
  { k: "share_bk", l: "Send backup to email or Drive", d: "Share the locked backup file" },
  { k: "family", l: "Family accounts", d: "One login for the family, with spending by member name" },
];
const BASEF: FeatKey[] = ["dd", "budgets", "loans", "p2p"], PLUSF: FeatKey[] = [...BASEF, "rep_view", "rep_dl", "rep_bank", "tx_csv"];

export type Per = "month" | "year" | "once";
export interface Plan { id: string; n: string; amt: number; per: Per; d: string; f: string[]; ft: FeatKey[]; pop?: boolean }
export interface Card { i: string; t: string; p: string }
export interface BankDef { k: string; s: string; c: string }
export interface SiteConfig {
  announce: string; hero: { t: string; s: string };
  features: Card[]; why: Card[]; privacy: Card[];
  plans: Plan[]; banks: BankDef[];
  /** Manual UPI details, plus Razorpay: rzpOn and the public Key ID. The key secret is never part of this (it is stored encrypted elsewhere). */
  pay: { upi: string; name: string; note: string; rzpOn?: boolean; rzpKey?: string };
}

export const HERO_T = "Every rupee in, every rupee out, every EMI due.";
export const DEF_SITE: SiteConfig = {
  announce: "",
  hero: { t: HERO_T, s: "Track salary, spending, bank accounts, UPI, loans and money you lend or borrow, all on one beautiful screen. No bank passwords, no guesswork." },
  features: [
    { i: "grid", t: "Your whole money picture, live", p: "Balance across every account, this month's income and spending, upcoming EMIs and your savings rate. Tap any number to see what is behind it." },
    { i: "bank", t: "Banks, UPI and cash", p: "Every account in one place. UPI is recorded once, against the account that actually paid." },
    { i: "cash", t: "Income and expenses", p: "Ready categories for salary, freelance, rent, food, fuel, bills and more. Add your own." },
    { i: "percent", t: "EMI and loan manager", p: "Each EMI splits into principal and interest, so reports never double count." },
    { i: "users", t: "Money lent and borrowed", p: "Person-to-person loans with interest, fees, due dates and repayment history." },
    { i: "target", t: "Budgets and goals", p: "Alerts at 75%, 90% and 100%, plus a monthly savings target you can watch grow." },
    { i: "chart", t: "Monthly reports", p: "All accounts, bank-wise, cash or one account. Download as CSV for Excel or Sheets." },
    { i: "shield", t: "Locked backups", p: "AES-256 encrypted backup files let you move to a new phone without losing anything." },
  ],
  why: [
    { i: "rupee", t: "Made for India", p: "Rupee formatting, UPI, EMIs and person-to-person loans are built in, not bolted on." },
    { i: "percent", t: "Honest accounting", p: "Principal repaid is not an expense, and transfers are not spending. Your numbers stay true." },
    { i: "zap", t: "Quick to start", p: "A free account in one minute, no bank linking. Start tracking in two minutes." },
    { i: "phone", t: "Every screen", p: "Laptop, tablet or phone, with an app-like feel and dark mode." },
    { i: "users", t: "For the whole family", p: "Record who spent what and see spending by family member." },
    { i: "bell", t: "Reminders that matter", p: "Due EMIs, budget warnings, P2P dues and backup reminders in one bell." },
  ],
  privacy: [
    { i: "cloud", t: "Private to your account", p: "Your ledger is saved in your own account on Google Cloud, Mumbai region. Only you can open it." },
    { i: "lock", t: "End-to-end locked backups", p: "Backups are sealed with AES-256 and a passphrase only you know." },
    { i: "shield", t: "No PIN, password or OTP", p: "We never ask for them and never connect to your bank login." },
    { i: "key", t: "Not even the admin", p: "The Super admin manages accounts but can never see your entries, balances or loans." },
  ],
  plans: [
    { id: "free", n: "Free", amt: 0, per: "month", d: "Accounts, income, expenses, categories and EMI tracking.", f: ["Accounts and categories", "Income and expenses", "EMI tracking"], ft: [...BASEF] },
    { id: "plus", n: "Plus", amt: 0, per: "month", d: "Advanced reports, budgets, recurring rules and exports.", f: ["Advanced reports", "Exports"], ft: [...PLUSF], pop: true },
    { id: "premium", n: "Premium", amt: 0, per: "month", d: "Enhanced analytics, backup sharing and document storage.", f: ["Enhanced analytics", "Document storage"], ft: [...PLUSF, "share_bk"] },
    { id: "family", n: "Family", amt: 0, per: "month", d: "Shared household budgets and controlled shared expenses.", f: ["One login for all family members", "Spending by member name", "Shared household budgets"], ft: [...PLUSF, "share_bk", "family"] },
  ],
  banks: [
    ["state bank", "SBI", "#1F5FA8"], ["sbi", "SBI", "#1F5FA8"], ["hdfc", "HDFC", "#0B4F94"], ["icici", "ICICI", "#F37021"],
    ["axis", "AXIS", "#97144D"], ["kotak", "KOTAK", "#E31837"], ["pnb", "PNB", "#A6192E"], ["punjab", "PNB", "#A6192E"],
    ["baroda", "BoB", "#F26B21"], ["canara", "CAN", "#0A6EB4"], ["union", "UBI", "#D22630"], ["idfc", "IDFC", "#9D1D25"],
    ["yes bank", "YES", "#0A4D8C"], ["indusind", "IND", "#7B2D3F"], ["bank of india", "BOI", "#1B4F9C"], ["odisha gramya", "OGB", "#0E7A3E"],
    ["utkal", "UGB", "#2E7D32"], ["paytm", "Paytm", "#00B9F1"], ["phonepe", "PhPe", "#5F259F"], ["google pay", "GPay", "#4285F4"], ["gpay", "GPay", "#4285F4"],
    ["amazon", "APay", "#232F3E"],
  ].map(([k, s, c]) => ({ k, s, c })),
  pay: { upi: "", name: "", note: "" },
};

/* ---------- helpers ---------- */
export const PER_L: Record<Per, string> = { month: "month", year: "year", once: "one time" };
export const priceTxt = (p: Plan) => (p.amt > 0 ? `₹${p.amt.toLocaleString("en-IN")} / ${PER_L[p.per]}` : p.id === "free" ? "Free" : "");
export const planName = (s: SiteConfig, id: string) => (s.plans.find((p) => p.id === id) || s.plans[0] || { n: "Free" }).n;
export const planFeats = (s: SiteConfig, id: string): FeatKey[] => (s.plans.find((p) => p.id === id) || s.plans[0])?.ft || [];
export const PLAN_COLORS = ["#64748B", "#087F5B", "#8B5CF6", "#B7791F", "#0E9F8E", "#E5484D", "#1F5FA8", "#14B8A6"];
export const planColor = (s: SiteConfig, id: string) => PLAN_COLORS[Math.max(0, s.plans.findIndex((p) => p.id === id)) % PLAN_COLORS.length];
export const PLAN_ICONS = ["zap", "chart", "star", "users"] as const;

/* ---------- validation: what the server accepts when the Super admin publishes ---------- */
const s = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const keys = new Set(FEATS.map((f) => f.k));
const cards = (v: unknown, d: Card[]) => (Array.isArray(v) ? v.slice(0, 24).map((x) => ({ i: s(x?.i, 30) || "star", t: s(x?.t, 80), p: s(x?.p, 400) })) : d);
export function normSite(x: unknown): SiteConfig {
  const o = (x && typeof x === "object" ? x : {}) as Partial<SiteConfig>, D = DEF_SITE;
  const plans = Array.isArray(o.plans) && o.plans.length
    ? o.plans.slice(0, 8).map((p, i) => ({
        id: s(p?.id, 30).replace(/[^a-z0-9_-]/gi, "") || "p" + i, n: s(p?.n, 40) || "Plan", amt: Math.max(0, Math.min(1e6, Math.round(+p?.amt || 0))),
        per: (["month", "year", "once"].includes(p?.per as string) ? p.per : "month") as Per, d: s(p?.d, 200),
        f: Array.isArray(p?.f) ? p.f.map((y) => s(y, 80)).filter(Boolean).slice(0, 10) : [],
        ft: Array.isArray(p?.ft) ? (p.ft.filter((k) => keys.has(k)) as FeatKey[]) : [], pop: !!p?.pop,
      }))
    : D.plans;
  if (!plans.some((p) => p.id === "free")) plans.unshift({ ...D.plans[0] });
  return {
    announce: s(o.announce, 200),
    hero: { t: s(o.hero?.t, 120) || D.hero.t, s: s(o.hero?.s, 400) || D.hero.s },
    features: cards(o.features, D.features), why: cards(o.why, D.why), privacy: cards(o.privacy, D.privacy), plans,
    banks: Array.isArray(o.banks) ? o.banks.slice(0, 80).map((b) => ({ k: s(b?.k, 40).toLowerCase(), s: s(b?.s, 6), c: /^#[0-9a-f]{6}$/i.test(b?.c) ? b.c : "#55657A" })).filter((b) => b.k) : D.banks,
    pay: { upi: s(o.pay?.upi, 80), name: s(o.pay?.name, 80), note: s(o.pay?.note, 200), rzpOn: !!o.pay?.rzpOn && /^rzp_(test|live)_[A-Za-z0-9]+$/.test(s(o.pay?.rzpKey, 60)), rzpKey: /^rzp_(test|live)_[A-Za-z0-9]+$/.test(s(o.pay?.rzpKey, 60)) ? s(o.pay?.rzpKey, 60) : "" },
  };
}
