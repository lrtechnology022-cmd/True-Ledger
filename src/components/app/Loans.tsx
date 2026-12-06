"use client";
import { useState } from "react";
import Icon from "../Icon";
import { BANKS, BankLogo } from "../Brand";
import { fmt, loanMonths, payEmi, stats, thisMonth, uid } from "@/lib/ledger";
import { type Ctx, Empty, How } from "./ui";

export default function Loans({ c }: { c: Ctx }) {
  const { L, set, month } = c;
  const s = stats(L, month), td = new Date().getDate(), cur = month === thisMonth();
  const tot = L.loans.reduce((a, l) => a + l.out, 0), emiT = L.loans.filter((l) => l.out > 0).reduce((a, l) => a + l.emi, 0);
  const [f, setF] = useState({ name: "", lender: "", out: "", rate: "", emi: "", due: "", acc: "" }), [msg, setMsg] = useState("");
  const up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const add = () => {
    if (!L.acc.length) return setMsg("Add a bank account first, so you can choose where EMIs are paid from.");
    if (!f.name.trim()) return setMsg("Enter a loan name.");
    if (!(+f.out > 0)) return setMsg("Enter the amount still to repay.");
    if (!(+f.emi > 0)) return setMsg("Enter the monthly EMI.");
    const due = Math.min(28, Math.max(1, Math.round(+f.due || 5)));
    set((x) => ({ ...x, loans: [...x.loans, { id: uid(), name: f.name.trim(), lender: f.lender.trim() || "–", out: +f.out, rate: +f.rate || 0, emi: +f.emi, due, acc: f.acc || x.acc[0].id }] }), "Loan added");
    setF({ name: "", lender: "", out: "", rate: "", emi: "", due: "", acc: "" }); setMsg("");
  };
  return (
    <div className="page">
      <div className="hx">
        <div><div className="k">Total outstanding · {L.loans.length} loan{L.loans.length === 1 ? "" : "s"}</div><div className="big">{fmt(tot)}</div><div className="sub">Monthly EMIs {fmt(emiT)}</div></div>
        <div style={{ textAlign: "right" }}><div className="k">{s.upc.length ? "Still to pay this month" : "This month"}</div><div className="big" style={{ fontSize: 28 }}>{s.upc.length ? fmt(s.due) : "All paid"}</div></div>
      </div>
      <How title="How loans and EMIs work" open={!L.loans.length}><ol><li>Add each loan with the amount still to repay, yearly interest rate, EMI and due day.</li><li>Tap <b>Pay EMI</b> when you pay. It splits into principal and interest, and the balance goes down.</li><li>Only the interest counts as an expense.</li><li>The bell reminds you a week before each due date.</li></ol></How>
      <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(310px,1fr))" }}>
        {L.loans.map((l) => {
          const int = (l.out * l.rate) / 1200, pr = Math.min(l.out, Math.max(0, l.emi - int)), pd = s.paid.has(l.id), done = l.out <= 0, d = l.due - td, ml = loanMonths(l);
          const st: [string, string] = done ? ["Closed", "#64748B"] : pd ? ["Paid this month", "#067A55"] : !cur ? ["Due on day " + l.due, "#087F5B"] : d < 0 ? ["Overdue", "#E5484D"] : d <= 7 ? ["Due " + (d === 0 ? "today" : "in " + d + " day" + (d === 1 ? "" : "s")), "#B7791F"] : ["Due on day " + l.due, "#087F5B"];
          const ip = l.emi > 0 ? Math.min(100, Math.round((int / l.emi) * 100)) : 0;
          return (
            <div className="card" key={l.id} style={{ borderLeft: "4px solid " + st[1] }}>
              <div className="row" style={{ flexWrap: "nowrap", gap: 12 }}><BankLogo name={l.lender === "–" ? l.name : l.lender} type="Bank" /><div className="grow"><b style={{ fontSize: 16 }}>{l.name}</b><div className="small mut">{l.lender !== "–" ? l.lender + " · " : ""}{l.rate}% a year</div></div><span className="pill" style={{ "--c": st[1] } as React.CSSProperties}>{st[0]}</span></div>
              <div className="row sp" style={{ margin: "14px 0 6px", alignItems: "flex-end" }}><div><div className="small mut">Outstanding</div><div style={{ fontFamily: "var(--f-head)", fontSize: 26, fontWeight: 700 }}>{fmt(l.out)}</div></div><div style={{ textAlign: "right" }}><div className="small mut">Monthly EMI</div><b style={{ fontSize: 18 }}>{fmt(l.emi)}</b></div></div>
              <div className="small mut" style={{ marginBottom: 4 }}>Next EMI splits into</div>
              <div className="bar" style={{ background: "linear-gradient(90deg,#087F5B,#0E9F8E)" }}><i className="w" style={{ width: ip + "%", marginLeft: "auto" }} /></div>
              <div className="row sp small mut" style={{ marginTop: 4 }}><span>Principal {fmt(pr)}</span><span>Interest {fmt(int)}</span></div>
              <div className="pm3" style={{ marginTop: 10 }}><div><div className="k">Time left</div><b>{done ? "Done" : ml == null ? "EMI too low" : ml >= 12 ? `${Math.floor(ml / 12)}y ${ml % 12}m` : ml + " months"}</b></div><div><div className="k">Paid from</div><b>{L.acc.find((a) => a.id === l.acc)?.name || "–"}</b></div></div>
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn sm" disabled={pd || done || !cur} onClick={() => set((x) => payEmi(x, l.id), "EMI paid: " + fmt(pr + int))} title={!cur ? "Switch to this month to pay" : undefined}><Icon n="check" s={16} />{pd ? "Paid" : "Pay EMI"}</button>
                <button className="btn g sm" onClick={() => confirm(`Remove ${l.name}? Past EMI payments stay in your transactions.`) && set((x) => ({ ...x, loans: x.loans.filter((y) => y.id !== l.id) }), "Loan removed")}>Remove</button>
              </div>
            </div>
          );
        })}
      </div>
      {!L.loans.length && <div className="card"><Empty n="percent" title="No loans yet" text="Add a home, car, personal or education loan to track EMIs and interest." /></div>}
      <div className="card">
        <h2><Icon n="plus" />Add a loan</h2>
        <div className="fg2">
          <div><label>Loan name</label><input value={f.name} onChange={up("name")} placeholder="e.g. Home loan" /></div>
          <div><label>Lender</label><input value={f.lender} onChange={up("lender")} list="bnk2" placeholder="e.g. HDFC Bank" /><datalist id="bnk2">{BANKS.map((b) => <option key={b} value={b} />)}</datalist></div>
          <div><label>Amount still to repay (₹)</label><input type="number" inputMode="decimal" value={f.out} onChange={up("out")} /></div>
          <div><label>Interest rate (% a year)</label><input type="number" inputMode="decimal" value={f.rate} onChange={up("rate")} placeholder="e.g. 9.5" /></div>
          <div><label>Monthly EMI (₹)</label><input type="number" inputMode="decimal" value={f.emi} onChange={up("emi")} /></div>
          <div><label>Due day (1 to 28)</label><input type="number" min={1} max={28} inputMode="numeric" value={f.due} onChange={up("due")} placeholder="e.g. 5" /></div>
          {L.acc.length > 0 && <div><label>Paid from</label><select value={f.acc} onChange={up("acc")}>{L.acc.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>}
        </div>
        <div className="small exp" role="status" style={{ minHeight: 20, marginTop: 6 }}>{msg}</div>
        <button className="btn" onClick={add}><Icon n="plus" s={16} />Add loan</button>
      </div>
    </div>
  );
}
