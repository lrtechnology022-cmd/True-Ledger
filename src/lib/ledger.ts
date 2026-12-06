/* True Ledger data model and money maths. Everything runs in the browser; the ledger is kept in localStorage. */

export type AccType = "Bank" | "Cash" | "Wallet";
export type TxType = "income" | "expense" | "transfer" | "refund" | "emi" | "p2p";

export interface Account { id: string; name: string; type: AccType; last4?: string; open: number; openDate?: string }
export interface Tx {
  id: string; type: TxType; amt: number; acc: string; date: string; note?: string;
  cat?: string; to?: string; toNote?: string; by?: string;
  // EMI
  loan?: string; name?: string; int?: number; pr?: number;
  // P2P
  kind?: "open" | "pay"; dir?: "lent" | "borrowed"; p2p?: string;
}
export interface Loan { id: string; name: string; lender: string; out: number; rate: number; emi: number; due: number; acc: string }
export interface P2PPay { id: string; date: string; amt: number; acc: string; note?: string }
export interface P2P {
  id: string; dir: "lent" | "borrowed"; person: string; principal: number; rate: number;
  mode: "simple" | "compound"; date: string; due: string; fees: number; pays: P2PPay[];
}
export interface Profile { name: string; email: string; mobile: string; city?: string; state?: string }
export interface Prefs { pay: string; nt: { emi: boolean; bud: boolean; p2p: boolean; backup: boolean } }
export interface Ledger {
  v: 2; acc: Account[]; tx: Tx[]; loans: Loan[]; p2p: P2P[]; bud: Record<string, number>; goal: number;
  profile: Profile; prefs: Prefs; members: string[]; cx: { inc: string[]; exp: string[] };
  lastBackup?: string; demo?: boolean; tourDone?: boolean;
}

export const IC = ["Salary", "Business", "Freelance", "Rental", "Investment", "Refund", "Other income"];
export const EC = ["Home & Living", "Food & Grocery", "Transport & Vehicle", "Health & Personal", "Education & Family", "Shopping", "Bills & Utilities", "Business & Other"];

export const KEY = "true-ledger-v2";
export const uid = () => Math.random().toString(36).slice(2, 10);
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const thisMonth = () => today().slice(0, 7);
export const fmt = (n: number) => (n < 0 ? "−" : "") + "₹" + Math.round(Math.abs(n)).toLocaleString("en-IN");
export const fmt2 = (n: number) => "₹" + (Math.round(n * 100) / 100).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const monthLabel = (m: string) => new Date(m + "-01T00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" });
export const dateLabel = (d: string) => new Date(d + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export const blank = (): Ledger => ({
  v: 2, acc: [], tx: [], loans: [], p2p: [], bud: {}, goal: 0,
  profile: { name: "", email: "", mobile: "" },
  prefs: { pay: "UPI", nt: { emi: true, bud: true, p2p: true, backup: true } },
  members: [], cx: { inc: [], exp: [] },
});

/** Fill in fields an older or partial ledger may be missing. */
export function normalise(x: Partial<Ledger> | null | undefined): Ledger {
  const b = blank();
  if (!x || typeof x !== "object") return b;
  return {
    ...b, ...x, v: 2,
    acc: Array.isArray(x.acc) ? x.acc : [], tx: Array.isArray(x.tx) ? x.tx : [],
    loans: Array.isArray(x.loans) ? x.loans : [], p2p: Array.isArray(x.p2p) ? x.p2p.map((l) => ({ ...l, pays: l.pays || [] })) : [],
    bud: x.bud || {}, profile: { ...b.profile, ...(x.profile || {}) },
    prefs: { ...b.prefs, ...(x.prefs || {}), nt: { ...b.prefs.nt, ...((x.prefs && x.prefs.nt) || {}) } },
    members: Array.isArray(x.members) ? x.members : [], cx: { inc: x.cx?.inc || [], exp: x.cx?.exp || [] },
  };
}

export const incCats = (L: Ledger) => [...IC, ...L.cx.inc.filter((c) => !IC.includes(c))];
export const expCats = (L: Ledger) => [...EC, ...L.cx.exp.filter((c) => !EC.includes(c))];
export const accName = (L: Ledger, id?: string) => (id === "other" ? "Other" : L.acc.find((a) => a.id === id)?.name || "–");

/** Positive when money comes in to the account, negative when it leaves. */
export function effect(t: Tx, id: string): number {
  if ((t.type === "income" || t.type === "refund") && t.acc === id) return t.amt;
  if ((t.type === "expense" || t.type === "emi") && t.acc === id) return -t.amt;
  if (t.type === "transfer") return (t.acc === id ? -t.amt : 0) + (t.to === id ? t.amt : 0);
  if (t.type === "p2p" && t.acc === id) return (t.dir === "lent") === (t.kind === "pay") ? t.amt : -t.amt;
  return 0;
}
export const accBal = (L: Ledger, a: Account) => L.tx.reduce((b, t) => b + effect(t, a.id), +a.open || 0);
export const isIn = (t: Tx) => t.type === "income" || t.type === "refund" || (t.type === "p2p" && (t.dir === "lent") === (t.kind === "pay"));

export function txLabel(L: Ledger, t: Tx): string {
  if (t.type === "transfer") return `Transfer: ${accName(L, t.acc)} → ${accName(L, t.to)}${t.to === "other" && t.toNote ? " (" + t.toNote + ")" : ""}`;
  if (t.type === "emi") return "EMI · " + (t.name || "Loan");
  if (t.type === "p2p") {
    const n = t.name || "";
    return t.kind === "open" ? (t.dir === "lent" ? "Lent to " : "Borrowed from ") + n : (t.dir === "lent" ? "Collection from " : "Repayment to ") + n;
  }
  return t.cat || t.type;
}

/* ---------- P2P interest: payments clear fees, then interest, then principal ---------- */
const DAY = 864e5;
export function p2pCalc(l: P2P, asOf?: string) {
  let p = l.principal, i = 0, f = l.fees || 0, c = 0, last = new Date(l.date + "T00:00");
  const end = new Date((asOf || today()) + "T00:00");
  const acr = (to: Date) => {
    const d = Math.round((+to - +last) / DAY);
    if (d > 0) { if (l.rate > 0) i += ((l.mode === "compound" ? p + i : p) * l.rate / 36500) * d; last = to; }
  };
  l.pays.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach((y) => {
    const to = new Date(y.date + "T00:00");
    if (to > end) return;
    acr(to);
    let a = y.amt;
    const fe = Math.min(f, a); f -= fe; a -= fe;
    const ii = Math.min(i, a); i -= ii; a -= ii;
    const pp = Math.min(p, a); p -= pp; a -= pp;
    c += a;
  });
  acr(end);
  return { p, i, f, c, t: Math.max(0, p + i + f - c) };
}
export function p2pTot(L: Ledger) {
  const r = { lent: 0, lentI: 0, bor: 0, borI: 0 };
  L.p2p.forEach((l) => { const c = p2pCalc(l); if (l.dir === "lent") { r.lent += c.t; r.lentI += c.i; } else { r.bor += c.t; r.borI += c.i; } });
  return r;
}

/* ---------- Monthly figures ---------- */
export function stats(L: Ledger, month: string) {
  const T = L.tx.filter((t) => t.date.slice(0, 7) === month);
  let inc = 0, exp = 0, out = 0, emiPaid = 0;
  const cats: Record<string, number> = {};
  T.forEach((t) => {
    if (t.type === "income") inc += t.amt;
    if (t.type === "refund") { exp -= t.amt; if (t.cat) cats[t.cat] = (cats[t.cat] || 0) - t.amt; }
    if (t.type === "expense") { exp += t.amt; out += t.amt; cats[t.cat || "Other"] = (cats[t.cat || "Other"] || 0) + t.amt; }
    if (t.type === "emi") { exp += t.int || 0; out += t.amt; emiPaid += t.amt; }
    if (t.type === "p2p" && t.kind === "pay") { if (t.dir === "lent") inc += t.int || 0; else { exp += t.int || 0; out += t.amt; } }
  });
  const paid = new Set(T.filter((t) => t.type === "emi").map((t) => t.loan));
  const upc = L.loans.filter((l) => !paid.has(l.id) && l.out > 0);
  const bal = L.acc.reduce((s, a) => s + accBal(L, a), 0);
  return { inc, exp, out, emiPaid, cats, upc, paid, bal, P: p2pTot(L), due: upc.reduce((s, l) => s + l.emi, 0), T };
}

export function lastMonths(n: number, from = thisMonth()) {
  const [y, m] = from.split("-").map(Number), r: string[] = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(y, m - 1 - i, 1); r.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); }
  return r;
}

/** Months left on a loan at its current EMI, or null when the EMI does not cover the interest. */
export function loanMonths(l: Loan): number | null {
  const r = l.rate / 1200, o = +l.out;
  if (o <= 0) return 0;
  if (r <= 0) return Math.ceil(o / l.emi);
  if (l.emi <= o * r) return null;
  return Math.ceil(-Math.log(1 - (o * r) / l.emi) / Math.log(1 + r));
}

/* ---------- Reports ---------- */
export function repData(L: Ledger, m: string, ids: Account[]) {
  const start = m + "-01";
  return ids.map((a) => {
    let open = +a.open || 0, inn = 0, out = 0;
    const rows: { t: Tx; v: number }[] = [];
    L.tx.forEach((t) => {
      const v = effect(t, a.id);
      if (!v) return;
      if (t.date < start) open += v;
      else if (t.date.slice(0, 7) === m) { if (v > 0) inn += v; else out -= v; rows.push({ t, v }); }
    });
    rows.sort((x, y) => x.t.date.localeCompare(y.t.date));
    return { a, open, inn, out, close: open + inn - out, rows };
  });
}

const q = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};
const row = (a: unknown[]) => a.map(q).join(",");
const f2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2);

export function reportCsv(L: Ledger, m: string, scope: string, data: ReturnType<typeof repData>) {
  const out: string[] = [row(["True Ledger monthly report"]), row(["Month", monthLabel(m)]), row(["Report", scope]), row(["Prepared for", L.profile.name]), row(["Generated", today()]), row([]),
    row(["Account", "Type", "Opening balance", "Money in", "Money out", "Closing balance"])];
  const tot = { o: 0, i: 0, u: 0, c: 0 };
  data.forEach((d) => { tot.o += d.open; tot.i += d.inn; tot.u += d.out; tot.c += d.close; out.push(row([d.a.name + (d.a.last4 ? " ••" + d.a.last4 : ""), d.a.type, f2(d.open), f2(d.inn), f2(d.out), f2(d.close)])); });
  out.push(row(["Total", "", f2(tot.o), f2(tot.i), f2(tot.u), f2(tot.c)]));
  data.forEach((d) => {
    out.push(row([]), row([d.a.name + " – transactions"]), row(["Date", "Type", "Description", "Money in", "Money out", "Note", "Spent by"]));
    d.rows.forEach(({ t, v }) => out.push(row([t.date, t.type, txLabel(L, t), v > 0 ? f2(v) : "", v < 0 ? f2(-v) : "", t.note || "", t.by || ""])));
  });
  return "﻿" + out.join("\r\n");
}

export function txCsv(L: Ledger, list: Tx[]) {
  return "﻿" + [row(["Date", "Type", "Description", "Account", "Amount", "Note", "Spent by"]), ...list.map((t) => row([t.date, t.type, txLabel(L, t), accName(L, t.acc), f2(t.amt), t.note || "", t.by || ""]))].join("\r\n");
}

export function download(name: string, text: string, type = "text/csv") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- Actions ---------- */
export function payEmi(L: Ledger, id: string): Ledger {
  const l = L.loans.find((x) => x.id === id);
  if (!l || l.out <= 0) return L;
  const int = Math.round(l.out * l.rate / 1200 * 100) / 100, pr = Math.min(l.out, Math.max(0, l.emi - int));
  return {
    ...L,
    tx: [...L.tx, { id: uid(), type: "emi", amt: pr + int, int, pr, loan: l.id, name: l.name, acc: l.acc, date: today(), note: "EMI payment" }],
    loans: L.loans.map((x) => (x.id === id ? { ...x, out: Math.max(0, Math.round((x.out - pr) * 100) / 100) } : x)),
  };
}

export function addP2P(L: Ledger, r: Omit<P2P, "id" | "pays"> & { acc: string; note?: string }): Ledger {
  const l: P2P = { id: uid(), dir: r.dir, person: r.person, principal: r.principal, rate: r.rate, mode: r.mode, date: r.date, due: r.due, fees: r.fees, pays: [] };
  return { ...L, p2p: [...L.p2p, l], tx: [...L.tx, { id: l.id, type: "p2p", kind: "open", dir: r.dir, amt: r.principal, int: 0, p2p: l.id, name: r.person, acc: r.acc, date: r.date, note: r.note || "" }] };
}

export function p2pPay(L: Ledger, id: string, amt: number, date: string, acc: string, note: string): Ledger {
  const l = L.p2p.find((x) => x.id === id);
  if (!l) return L;
  const c = p2pCalc(l, date);
  amt = Math.min(amt, Math.round(c.t * 100) / 100);
  if (!(amt > 0)) return L;
  const fe = Math.min(c.f, amt), ii = Math.min(c.i, amt - fe), pid = uid();
  return {
    ...L,
    p2p: L.p2p.map((x) => (x.id === id ? { ...x, pays: [...x.pays, { id: pid, date, amt, acc, note }] } : x)),
    tx: [...L.tx, { id: pid, type: "p2p", kind: "pay", dir: l.dir, amt, int: fe + ii, pr: amt - fe - ii, p2p: l.id, name: l.person, acc, date, note }],
  };
}

/** Deletes a transaction, a P2P payment, or a whole P2P record with its entries. */
export function delTx(L: Ledger, id: string): Ledger {
  return {
    ...L,
    tx: L.tx.filter((x) => x.id !== id && x.p2p !== id),
    p2p: L.p2p.filter((l) => l.id !== id).map((l) => ({ ...l, pays: l.pays.filter((y) => y.id !== id) })),
  };
}

/* ---------- Demo data (sample family, three months of history) ---------- */
export function demoLedger(): Ledger {
  const L = blank();
  L.demo = true;
  L.profile = { name: "Sharma Family", email: "demo@trueledger.in", mobile: "", city: "Bhubaneswar", state: "Odisha" };
  L.members = ["Rohit", "Sunita", "Aarav"];
  L.acc = [
    { id: "a1", name: "State Bank of India", type: "Bank", last4: "4821", open: 25000 },
    { id: "a2", name: "HDFC Bank", type: "Bank", last4: "7390", open: 12000 },
    { id: "a3", name: "Cash wallet", type: "Cash", open: 3000 },
    { id: "a4", name: "PhonePe Wallet", type: "Wallet", open: 800 },
  ];
  L.loans = [
    { id: "l1", name: "Car loan", lender: "HDFC Bank", out: 420000, rate: 9.5, emi: 12500, due: 5, acc: "a1" },
    { id: "l2", name: "Personal loan", lender: "State Bank of India", out: 60000, rate: 12, emi: 4200, due: 10, acc: "a2" },
  ];
  L.bud = { "Food & Grocery": 9000, "Transport & Vehicle": 4000, Shopping: 4000, "Home & Living": 19000, "Bills & Utilities": 3500 };
  L.goal = 15000;
  const now = new Date(), dd = now.getDate();
  const R: [TxType, string, number, string, number, string][] = [
    ["income", "Salary", 62000, "a1", 1, "Monthly salary"], ["expense", "Home & Living", 18000, "a1", 3, "House rent"],
    ["expense", "Food & Grocery", 3240, "a1", 5, "Monthly groceries (UPI)"], ["expense", "Transport & Vehicle", 1800, "a2", 7, "Petrol"],
    ["expense", "Health & Personal", 650, "a3", 9, "Pharmacy"], ["expense", "Shopping", 2899, "a2", 11, "Online shopping"],
    ["expense", "Food & Grocery", 480, "a4", 13, "Swiggy order"], ["expense", "Education & Family", 4500, "a1", 15, "School fees"],
    ["income", "Freelance", 8500, "a2", 17, "Design project"], ["expense", "Bills & Utilities", 1350, "a1", 19, "Electricity bill"],
    ["expense", "Transport & Vehicle", 420, "a3", 21, "Metro card"], ["expense", "Food & Grocery", 1560, "a1", 23, "Weekly groceries"],
  ];
  for (let back = 2; back >= 0; back--) {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1), ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const f = back ? 1 + back * 0.07 : 1;
    R.forEach((r, i) => {
      const day = back ? r[4] : Math.min(r[4], dd);
      if (!back && r[4] > dd && r[1] !== "Salary") return;
      const amt = r[1] === "Salary" || r[1] === "Home & Living" ? r[2] : Math.round(r[2] / f / 10) * 10;
      L.tx.push({ id: uid(), type: r[0], cat: r[1], amt, acc: r[3], date: `${ym}-${String(day).padStart(2, "0")}`, note: r[5], ...(r[0] === "expense" ? { by: L.members[i % 3] } : {}) });
    });
    if (back) {
      L.tx.push({ id: uid(), type: "transfer", amt: 4000, acc: "a1", to: "a3", date: `${ym}-02`, note: "ATM withdrawal" });
    }
  }
  const m = thisMonth();
  let X = addP2P(L, { dir: "lent", person: "Ravi (friend)", principal: 10000, rate: 12, mode: "simple", date: lastMonths(2)[0] + "-10", due: m + "-28", fees: 0, acc: "a2", note: "Short-term loan" });
  X = addP2P(X, { dir: "borrowed", person: "Meena (aunt)", principal: 20000, rate: 0, mode: "simple", date: lastMonths(3)[0] + "-01", due: "", fees: 0, acc: "a1", note: "Family loan" });
  X = p2pPay(X, X.p2p[0].id, 3000, m + "-0" + Math.min(9, Math.max(1, dd)), "a2", "Part payment");
  if (dd >= 5) X = payEmi(X, "l1");
  return X;
}
