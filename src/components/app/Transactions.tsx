"use client";
import { useMemo, useState } from "react";
import Icon from "../Icon";
import { type Tx, accName, dateLabel, delTx, download, fmt, isIn, monthLabel, txCsv, txLabel } from "@/lib/ledger";
import { type Ctx, Dialog, Empty, TxRow } from "./ui";

const F: [string, string][] = [["all", "All"], ["income", "Income"], ["expense", "Expenses"], ["transfer", "Transfers"], ["emi", "EMIs"], ["p2p", "P2P"]];

export default function Transactions({ c }: { c: Ctx }) {
  const { L, month, set } = c;
  const [q, setQ] = useState(""), [f, setF] = useState("all"), [acc, setAcc] = useState(""), [open, setOpen] = useState<Tx | null>(null);
  const list = useMemo(() => {
    const s = q.toLowerCase();
    return L.tx.filter((t) => t.date.slice(0, 7) === month)
      .filter((t) => f === "all" || t.type === f || (f === "income" && t.type === "refund"))
      .filter((t) => !acc || t.acc === acc || t.to === acc)
      .filter((t) => !s || (txLabel(L, t) + " " + (t.note || "") + " " + accName(L, t.acc) + " " + (t.by || "")).toLowerCase().includes(s))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [L, month, q, f, acc]);
  const tin = list.filter((t) => t.type !== "transfer" && isIn(t)).reduce((a, t) => a + t.amt, 0);
  const tout = list.filter((t) => t.type !== "transfer" && !isIn(t)).reduce((a, t) => a + t.amt, 0);
  const days: Record<string, Tx[]> = {};
  list.forEach((t) => (days[t.date] = days[t.date] || []).push(t));
  const del = (id: string) => { if (confirm("Delete this entry? This cannot be undone.")) { set((x) => delTx(x, id), "Entry deleted"); setOpen(null); } };

  return (
    <div className="page">
      <div className="hx">
        <div><div className="k">{monthLabel(month)}</div><div className="big">{list.length} entr{list.length === 1 ? "y" : "ies"}</div><div className="sub">Money in {fmt(tin)} · Money out {fmt(tout)}</div></div>
        <div className="row no-print">
          <button className="btn sm glass" onClick={() => c.addTx()}><Icon n="plus" s={16} />Add</button>
          <button className="btn sm glass" disabled={!list.length} title={c.can("tx_csv") ? undefined : "Exporting transactions is not in your plan"} onClick={() => (c.can("tx_csv") ? download(`true-ledger-transactions-${month}.csv`, txCsv(L, list)) : (c.toast("Export is not in your plan. See Settings → Plan."), c.go("set", "plan")))}><Icon n={c.can("tx_csv") ? "download" : "lock"} s={16} />Export CSV</button>
        </div>
      </div>
      <div className="card">
        <div className="row" style={{ gap: 10 }}>
          <div className="grow" style={{ position: "relative", minWidth: 200 }}>
            <span style={{ position: "absolute", left: 12, top: 11, color: "var(--mut)" }}><Icon n="search" s={18} /></span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by category, note, account or person" style={{ paddingLeft: 38 }} aria-label="Search transactions" />
          </div>
          <select value={acc} onChange={(e) => setAcc(e.target.value)} style={{ width: "auto", minWidth: 160 }} aria-label="Account">
            <option value="">All accounts</option>{L.acc.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="chips" style={{ marginTop: 12 }}>{F.map(([k, l]) => <button key={k} className={f === k ? "on" : ""} onClick={() => setF(k)}>{l}</button>)}</div>
        {list.length ? Object.entries(days).map(([d, ts]) => {
          const net = ts.reduce((a, t) => a + (t.type === "transfer" ? 0 : isIn(t) ? t.amt : -t.amt), 0);
          return (
            <div key={d}>
              <div className="dayh"><span>{new Date(d + "T00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</span><span className={net >= 0 ? "inc" : "exp"}>{net >= 0 ? "+" : "−"}{fmt(Math.abs(net))}</span></div>
              {ts.map((t) => <TxRow key={t.id} L={L} t={t} hideDate onDel={del} onOpen={setOpen} />)}
            </div>
          );
        }) : <Empty n="search" title={q || f !== "all" || acc ? "No matching entries" : "Nothing recorded this month"} text={q || f !== "all" || acc ? "Try another search or filter." : "Tap Add to record income, an expense or a transfer."} />}
      </div>
      {open && (
        <Dialog title={txLabel(L, open)} onClose={() => setOpen(null)} foot={<><button className="btn danger" onClick={() => del(open.id)}><Icon n="trash" s={16} />Delete</button><button className="btn g" onClick={() => setOpen(null)}>Close</button></>}>
          <div className={"hx"} style={{ marginBottom: 10 }}><div><div className="k">{open.type.toUpperCase()}</div><div className="big">{isIn(open) ? "+" : open.type === "transfer" ? "" : "−"}{fmt(open.amt)}</div><div className="sub">{dateLabel(open.date)}</div></div></div>
          <div className="pm3">
            <div><div className="k">Account</div><b>{open.type === "transfer" ? accName(L, open.acc) + " → " + accName(L, open.to) : accName(L, open.acc)}</b></div>
            {open.cat && <div><div className="k">Category</div><b>{open.cat}</b></div>}
            {open.type === "emi" && <><div><div className="k">Principal</div><b>{fmt(open.amt - (open.int || 0))}</b></div><div><div className="k">Interest</div><b>{fmt(open.int || 0)}</b></div></>}
            {open.by && <div><div className="k">Spent by</div><b>{open.by}</b></div>}
            {open.note && <div style={{ gridColumn: "1/-1" }}><div className="k">Note</div><b>{open.note}</b></div>}
          </div>
        </Dialog>
      )}
    </div>
  );
}
