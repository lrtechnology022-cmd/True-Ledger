"use client";
import { useState } from "react";
import Icon from "../Icon";
import { BANKS, BankLogo } from "../Brand";
import { type AccType, accBal, fmt, today, uid } from "@/lib/ledger";
import { type Ctx, Empty, How, Money } from "./ui";

export default function Accounts({ c }: { c: Ctx }) {
  const { L, set, hide } = c;
  const [type, setType] = useState<AccType>("Bank"), [name, setName] = useState(""), [l4, setL4] = useState(""), [bal, setBal] = useState(""), [msg, setMsg] = useState("");
  const tot = L.acc.reduce((s, a) => s + accBal(L, a), 0);
  const add = () => {
    const n = name.trim(), d = l4.replace(/\D/g, "");
    if (!n) return setMsg("Enter the bank, wallet or cash name.");
    if (d && d.length !== 4) return setMsg("Enter exactly 4 digits, or leave it empty.");
    if (bal !== "" && !isFinite(+bal)) return setMsg("Enter the balance as a number.");
    if (L.acc.some((a) => a.name.toLowerCase() === n.toLowerCase() && (a.last4 || "") === d)) return setMsg("You already have this account.");
    set((x) => ({ ...x, acc: [...x.acc, { id: uid(), name: n.slice(0, 60), type, last4: type === "Bank" ? d : "", open: Math.round((+bal || 0) * 100) / 100, openDate: today() }] }), "Account added");
    setName(""); setL4(""); setBal(""); setMsg("");
  };
  const remove = (id: string) => {
    if (L.tx.some((t) => t.acc === id || t.to === id) || L.loans.some((l) => l.acc === id)) return c.toast("This account has entries, so it cannot be removed");
    if (confirm("Remove this account?")) set((x) => ({ ...x, acc: x.acc.filter((a) => a.id !== id) }), "Account removed");
  };
  return (
    <div className="page">
      <div className="hx">
        <div><div className="k">Total available across {L.acc.length} account{L.acc.length === 1 ? "" : "s"}</div><div className="big"><Money v={tot} hide={hide} /></div></div>
        <div className="sub" style={{ maxWidth: 320 }}>UPI is a way to pay, not an account. When you pay by UPI, pick the bank the money left.</div>
      </div>
      <div className="cards">
        {L.acc.map((a) => {
          const b = accBal(L, a);
          return (
            <div className="card" key={a.id}>
              <div className="row" style={{ flexWrap: "nowrap", gap: 12 }}>
                <span className="bl-wrap"><BankLogo name={a.name} type={a.type} /></span>
                <div className="grow"><b style={{ fontSize: 16, overflowWrap: "anywhere" }}>{a.name}</b><div className="row" style={{ gap: 6, marginTop: 4 }}><span className="pill" style={{ "--c": a.type === "Bank" ? "#087F5B" : a.type === "Cash" ? "#067A55" : "#8B5CF6" } as React.CSSProperties}>{a.type}</span>{a.last4 && <span className="l4">•••• {a.last4}</span>}</div></div>
                <button className="ib" style={{ width: 34, height: 34 }} onClick={() => remove(a.id)} aria-label={"Remove " + a.name}><Icon n="trash" s={15} /></button>
              </div>
              <div style={{ marginTop: 14 }}><div className="small mut">Current balance</div><div style={{ fontFamily: "var(--f-head)", fontSize: 26, fontWeight: 700 }} className={b < 0 ? "exp" : ""}><Money v={b} hide={hide} /></div><div className="small mut">Opening balance {fmt(a.open)}</div></div>
            </div>
          );
        })}
      </div>
      {!L.acc.length && <div className="card"><Empty n="bank" title="Add your first account" text="Banks, wallets and your cash are the base of everything. Add each with today's balance." /></div>}
      <div className="card">
        <h2><Icon n="plus" />Add an account</h2>
        <How title="How to add an account" open={!L.acc.length}><ol><li>Choose Bank, Cash or Wallet.</li><li>Type the name. Pick it from the list to get its logo.</li><li>For a bank, add only the <b>last 4 digits</b> of the account number.</li><li>Enter today&apos;s balance. It is your starting point, not income.</li></ol></How>
        <div className="row" style={{ gap: 18, alignItems: "flex-start" }}>
          <span style={{ marginTop: 30 }}><BankLogo name={name} type={type} /></span>
          <div className="grow" style={{ minWidth: 240 }}>
            <div className="fg2">
              <div><label>Account type</label><select value={type} onChange={(e) => setType(e.target.value as AccType)}><option>Bank</option><option>Cash</option><option>Wallet</option></select></div>
              <div><label>Name</label><input value={name} onChange={(e) => setName(e.target.value)} list="bnk" placeholder={type === "Cash" ? "e.g. Cash wallet" : "e.g. Axis Bank"} autoComplete="off" /><datalist id="bnk">{BANKS.map((b) => <option key={b} value={b} />)}</datalist></div>
              {type === "Bank" && <div><label>Last 4 digits (optional)</label><input value={l4} onChange={(e) => setL4(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" placeholder="e.g. 1234" autoComplete="off" /></div>}
              <div><label>Balance today (₹)</label><input type="number" inputMode="decimal" value={bal} onChange={(e) => setBal(e.target.value)} placeholder="0" /></div>
            </div>
            <div className="small exp" role="status" style={{ minHeight: 20, marginTop: 6 }}>{msg}</div>
            <button className="btn" onClick={add}><Icon n="plus" s={16} />Add account</button>
            <p className="small mut">Never enter a full account number, PIN, password or OTP here.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
