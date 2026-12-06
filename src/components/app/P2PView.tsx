"use client";
import { useState } from "react";
import Icon from "../Icon";
import { type P2P, accName, addP2P, dateLabel, delTx, fmt, p2pCalc, p2pPay, p2pTot, today } from "@/lib/ledger";
import { type Ctx, Dialog, Empty, How } from "./ui";

const ini = (s: string) => s.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";
const hue = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

export default function P2PView({ c }: { c: Ctx }) {
  const { L, set } = c;
  const [pf, setPf] = useState<"all" | "lent" | "borrowed">("all"), [dlg, setDlg] = useState<null | { m: "lent" | "borrowed" } | { m: "pay"; l: P2P }>(null);
  const P = p2pTot(L), net = P.lent - P.bor, per: Record<string, number> = {};
  L.p2p.forEach((l) => (per[l.person] = (per[l.person] || 0) + (l.dir === "lent" ? 1 : -1) * p2pCalc(l).t));
  const list = L.p2p.filter((l) => pf === "all" || l.dir === pf).sort((a, b) => +(p2pCalc(b).t > 0.5) - +(p2pCalc(a).t > 0.5));
  const open = (m: "lent" | "borrowed") => (L.acc.length ? setDlg({ m }) : (c.toast("Add an account first"), c.go("acc")));

  return (
    <div className="page">
      <div className="kpis">
        <div className="kp" style={{ borderLeft: "4px solid var(--inc)" }}><span className="t">To receive · money I lent</span><span className="v inc">{fmt(P.lent)}</span><span className="s">includes {fmt(P.lentI)} interest</span></div>
        <div className="kp" style={{ borderLeft: "4px solid var(--exp)" }}><span className="t">To pay · money I borrowed</span><span className="v exp">{fmt(P.bor)}</span><span className="s">includes {fmt(P.borI)} interest</span></div>
        <div className="kp" style={{ borderLeft: "4px solid var(--pri)" }}><span className="t">Net position</span><span className="v">{net >= 0 ? "+" : "−"}{fmt(Math.abs(net))}</span><span className="s">{net >= 0 ? "others owe you overall" : "you owe others overall"}</span></div>
      </div>
      <div className="row" style={{ marginBottom: 14 }}><button className="btn" onClick={() => open("lent")}><Icon n="arrowU" s={16} />Lend money</button><button className="btn g" onClick={() => open("borrowed")}><Icon n="arrowD" s={16} />Borrow money</button></div>
      <How title="How P2P lending works" open={!L.p2p.length}><ol><li><b>Lend money</b> when you give someone money. They owe you.</li><li><b>Borrow money</b> when someone gives you money. You owe them.</li><li>Record each repayment. Payments clear fees first, then interest, then principal.</li><li>Principal is not income or expense. Interest received is income; interest paid is an expense.</li></ol></How>
      <div className="seg" style={{ marginBottom: 14 }}>{([["all", "All"], ["lent", "I lent"], ["borrowed", "I borrowed"]] as const).map(([k, n]) => <button key={k} className={pf === k ? "on" : ""} onClick={() => setPf(k)}>{n} ({k === "all" ? L.p2p.length : L.p2p.filter((l) => l.dir === k).length})</button>)}</div>
      <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))" }}>
        {list.map((l) => {
          const cc = p2pCalc(l), lent = l.dir === "lent", col = lent ? "#067A55" : "#C93A3F", done = cc.t <= 0.5, od = !!l.due && l.due < today() && !done;
          const pct = l.principal > 0 ? Math.max(0, Math.min(100, Math.round((1 - cc.p / l.principal) * 100))) : 0;
          return (
            <div className="card" key={l.id} style={{ borderLeft: "4px solid " + col }}>
              <div className="row" style={{ flexWrap: "nowrap", gap: 12 }}>
                <span className="av" style={{ background: `hsl(${hue(l.person)} 55% 42%)`, color: "#fff" }}>{ini(l.person)}</span>
                <div className="grow"><b style={{ fontSize: 16 }}>{l.person}</b><div className="row" style={{ gap: 6, marginTop: 4 }}><span className="pill" style={{ "--c": col } as React.CSSProperties}>{lent ? "I lent" : "I borrowed"}</span>{od ? <span className="pill" style={{ "--c": "#E5484D" } as React.CSSProperties}>Overdue</span> : done ? <span className="pill">Settled</span> : null}</div></div>
                <div style={{ textAlign: "right" }}><b style={{ color: col, fontSize: 20, fontFamily: "var(--f-head)" }}>{fmt(cc.t)}</b><div className="small mut">{lent ? "they owe me" : "I owe them"}</div></div>
              </div>
              <div style={{ margin: "12px 0 8px" }}><div className="row sp small mut"><span>Principal {lent ? "collected" : "repaid"}</span><b>{pct}%</b></div><div className="bar" style={{ marginTop: 4 }}><i style={{ width: pct + "%" }} /></div></div>
              <div className="small mut" style={{ marginBottom: 8 }}>Since {dateLabel(l.date)}{l.due ? " · due " + dateLabel(l.due) : ""} · {l.rate ? `${l.rate}% a year, ${l.mode}` : "no interest"}</div>
              <div className="pm3">{([["Principal", l.principal], ["Left", cc.p], ["Interest", cc.i], ["Fees", cc.f]] as const).map(([k, v]) => <div key={k}><div className="k">{k}</div><b>{fmt(v)}</b></div>)}</div>
              {l.pays.length > 0 && <details className="how" style={{ margin: "12px 0 0" }}><summary>{l.pays.length} payment{l.pays.length === 1 ? "" : "s"}</summary>{l.pays.slice().sort((a, b) => b.date.localeCompare(a.date)).map((y) => <div className="tx" key={y.id}><span className="grow small">{dateLabel(y.date)} · {fmt(y.amt)} · {accName(L, y.acc)}</span><button className="ib" style={{ width: 30, height: 30 }} aria-label="Delete payment" onClick={() => confirm("Delete this payment?") && set((x) => delTx(x, y.id), "Payment deleted")}><Icon n="trash" s={14} /></button></div>)}</details>}
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn sm" disabled={done} onClick={() => setDlg({ m: "pay", l })}><Icon n="cash" s={16} />{lent ? "Record collection" : "Record repayment"}</button>
                <button className="btn g sm" onClick={() => confirm(`Delete the record for ${l.person} and all its entries?`) && set((x) => delTx(x, l.id), "Record deleted")}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
      {!list.length && <div className="card"><Empty n="users" title="No records here" text="Track money you gave to or took from friends and family." /></div>}
      {Object.keys(per).length > 0 && <div className="card"><h2><Icon n="users" />Net by person</h2>{Object.entries(per).map(([n, v]) => <div className="tx" key={n}><span className="av" style={{ width: 34, height: 34, fontSize: 12, background: `hsl(${hue(n)} 55% 42%)`, color: "#fff" }}>{ini(n)}</span><b className="grow">{n}</b><b className={v >= 0 ? "inc" : "exp"}>{Math.abs(v) < 0.5 ? "Settled" : (v >= 0 ? "Owes me " : "I owe ") + fmt(Math.abs(v))}</b></div>)}</div>}
      {dlg && <P2PDialog c={c} d={dlg} close={() => setDlg(null)} />}
    </div>
  );
}

function P2PDialog({ c, d, close }: { c: Ctx; d: { m: "lent" | "borrowed" } | { m: "pay"; l: P2P }; close: () => void }) {
  const { L, set } = c;
  const [v, setV] = useState({ person: "", amt: "", acc: L.acc[0]?.id || "", rate: "0", mode: "simple", fees: "0", date: today(), due: "", note: "" }), [msg, setMsg] = useState("");
  const up = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });
  const pay = d.m === "pay", lent = pay ? d.l.dir === "lent" : d.m === "lent", cc = pay ? p2pCalc(d.l) : null;
  const save = () => {
    const a = +v.amt;
    if (!(a > 0)) return setMsg("Enter the amount.");
    if (pay) { set((x) => p2pPay(x, d.l.id, a, v.date || today(), v.acc, v.note), lent ? "Collection recorded" : "Repayment recorded"); return close(); }
    if (!v.person.trim()) return setMsg("Enter the person's name.");
    set((x) => addP2P(x, { dir: d.m as "lent" | "borrowed", person: v.person.trim().slice(0, 40), principal: a, rate: +v.rate || 0, mode: v.mode as "simple" | "compound", date: v.date || today(), due: v.due, fees: +v.fees || 0, acc: v.acc, note: v.note }), "Record added");
    close();
  };
  return (
    <Dialog title={pay ? (lent ? "Collection from " : "Repayment to ") + d.l.person : lent ? "Lend money" : "Borrow money"} onClose={close} foot={<><button className="btn g" onClick={close}>Cancel</button><button className="btn" onClick={save}>Save</button></>}>
      {cc && <div className="note">Outstanding today: <b>{fmt(cc.t)}</b> (principal {fmt(cc.p)}, interest {fmt(cc.i)}, fees {fmt(cc.f)})</div>}
      {!pay && <><label>{lent ? "Borrower" : "Lender"} name</label><input value={v.person} onChange={up("person")} maxLength={40} placeholder="e.g. Ravi (friend)" /></>}
      <label>{pay ? "Amount (₹)" : "Principal (₹)"}</label><input className="amt-in" type="number" inputMode="decimal" value={v.amt} onChange={up("amt")} placeholder="0" />
      <label>{lent === pay ? "Received in" : "Paid from"}</label><select value={v.acc} onChange={up("acc")}>{L.acc.map((a) => <option key={a.id} value={a.id}>{a.name}{a.last4 ? " ••" + a.last4 : ""}</option>)}</select>
      {!pay && <div className="fg2"><div><label>Interest (% a year)</label><input type="number" inputMode="decimal" value={v.rate} onChange={up("rate")} /></div><div><label>Method</label><select value={v.mode} onChange={up("mode")}><option value="simple">Simple</option><option value="compound">Compound</option></select></div><div><label>Fees (₹)</label><input type="number" value={v.fees} onChange={up("fees")} /></div><div><label>Due date (optional)</label><input type="date" value={v.due} onChange={up("due")} /></div></div>}
      <div className="fg2"><div><label>{pay ? "Date" : "Start date"}</label><input type="date" value={v.date} onChange={up("date")} /></div><div><label>Note (optional)</label><input value={v.note} onChange={up("note")} maxLength={80} /></div></div>
      <div className="small exp" role="status" style={{ minHeight: 18, marginTop: 6 }}>{msg}</div>
    </Dialog>
  );
}
