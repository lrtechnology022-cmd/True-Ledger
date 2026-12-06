import type { IconName } from "../Icon";
import { type Ledger, expCats, fmt, p2pCalc, stats, thisMonth, today } from "@/lib/ledger";
import type { Tab } from "./ui";

export interface Alert { ic: IconName; c: string; t: string; s: string; go: Tab; sub?: string }

/** Reminders shown in the bell: due EMIs, budget warnings, P2P dues and backup age. */
export function alerts(L: Ledger): Alert[] {
  const nt = L.prefs.nt, out: Alert[] = [], st = stats(L, thisMonth()), td = new Date().getDate();
  if (!L.acc.length) out.push({ ic: "bank", c: "#087F5B", t: "Add your first account", s: "Banks, wallets and cash are the base of everything.", go: "acc" });
  if (nt.emi) st.upc.forEach((l) => {
    const d = l.due - td;
    if (d < 0) out.push({ ic: "percent", c: "#E5484D", t: `${l.name} EMI is overdue`, s: `${fmt(l.emi)} was due on day ${l.due}`, go: "loan" });
    else if (d <= 7) out.push({ ic: "calendar", c: "#B7791F", t: `${l.name} EMI ${d === 0 ? "is due today" : `is due in ${d} day${d === 1 ? "" : "s"}`}`, s: `${fmt(l.emi)} on day ${l.due}`, go: "loan" });
  });
  if (nt.bud) expCats(L).forEach((c) => {
    const lim = +L.bud[c] || 0, sp = Math.max(0, st.cats[c] || 0);
    if (lim && sp / lim >= 0.75) out.push({ ic: "target", c: sp >= lim ? "#E5484D" : "#B7791F", t: c + (sp >= lim ? " budget exceeded" : ` budget ${Math.round((sp / lim) * 100)}% used`), s: `${fmt(sp)} of ${fmt(lim)} this month`, go: "bud" });
  });
  if (nt.p2p) L.p2p.forEach((l) => {
    const c = p2pCalc(l);
    if (c.t <= 0.5 || !l.due) return;
    const dd = Math.round((+new Date(l.due) - +new Date(today())) / 864e5);
    if (dd < 0) out.push({ ic: "users", c: "#E5484D", t: l.dir === "lent" ? `${l.person} has not paid you back` : `Repayment to ${l.person} is overdue`, s: `${fmt(c.t)} was due on ${l.due}`, go: "p2p" });
    else if (dd <= 7) out.push({ ic: "users", c: "#B7791F", t: `${l.dir === "lent" ? "Collect from" : "Repay"} ${l.person} in ${dd} day${dd === 1 ? "" : "s"}`, s: `${fmt(c.t)} due on ${l.due}`, go: "p2p" });
  });
  const bd = L.lastBackup ? Math.floor((Date.now() - +new Date(L.lastBackup)) / 864e5) : null;
  if (nt.backup && !L.demo && L.acc.length && (bd === null || bd > 30)) out.push({ ic: "shield", c: "#087F5B", t: bd === null ? "Save your first backup" : `Your backup is ${bd} days old`, s: "A locked backup protects you if you lose your phone.", go: "set", sub: "data" });
  return out;
}
