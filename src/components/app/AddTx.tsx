"use client";
import { useState } from "react";
import Icon, { type IconName } from "../Icon";
import { CatChip } from "../Brand";
import { type Ledger, type Tx, type TxType, expCats, incCats, today, uid } from "@/lib/ledger";
import { Dialog } from "./ui";

const TT: [TxType, string, IconName][] = [["expense", "Expense", "arrowU"], ["income", "Income", "arrowD"], ["transfer", "Transfer", "swap"], ["refund", "Refund", "undo"]];

export default function AddTx({ L, preset, onSave, close }: { L: Ledger; preset?: Partial<Tx>; onSave: (t: Tx) => void; close: () => void }) {
  const [ty, setTy] = useState<TxType>(preset?.type && TT.some((x) => x[0] === preset.type) ? preset.type : "expense");
  const cats = ty === "income" ? incCats(L) : expCats(L);
  const [cat, setCat] = useState(""), [amt, setAmt] = useState(""), [acc, setAcc] = useState(L.acc[0]?.id || ""), [to, setTo] = useState(L.acc[1]?.id || "other");
  const [toNote, setToNote] = useState(""), [date, setDate] = useState(today()), [note, setNote] = useState(""), [by, setBy] = useState(""), [msg, setMsg] = useState("");
  const cur = cats.includes(cat) ? cat : cats[0];
  const save = () => {
    const a = Math.round(+amt * 100) / 100;
    if (!(a > 0)) return setMsg("Enter an amount greater than zero.");
    if (!acc) return setMsg("Add an account first.");
    const t: Tx = { id: uid(), type: ty, amt: a, acc, date: date || today(), note: note.trim() };
    if (ty === "transfer") { if (to === acc) return setMsg("Choose two different accounts."); t.to = to; if (to === "other" && toNote.trim()) t.toNote = toNote.trim(); }
    else t.cat = cur;
    if (ty === "expense" && by) t.by = by;
    onSave(t);
  };
  return (
    <Dialog title="Add transaction" onClose={close} foot={<><button className="btn g" onClick={close}>Cancel</button><button className="btn" onClick={save}><Icon n="check" s={16} />Save</button></>}>
      <div className="seg">{TT.map(([k, l, n]) => <button key={k} className={ty === k ? "on" : ""} onClick={() => { setTy(k); setMsg(""); }}><Icon n={n} s={16} />{l}</button>)}</div>
      <label>Amount (₹)</label>
      <input className="amt-in" type="number" inputMode="decimal" min="0" step="0.01" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="0" autoFocus onKeyDown={(e) => e.key === "Enter" && save()} />
      {ty === "transfer" ? (
        <div className="fg2">
          <div><label>From account</label><select value={acc} onChange={(e) => setAcc(e.target.value)}>{L.acc.map((a) => <option key={a.id} value={a.id}>{a.name}{a.last4 ? " ••" + a.last4 : ""}</option>)}</select></div>
          <div><label>To (use Cash for ATM withdrawals)</label><select value={to} onChange={(e) => setTo(e.target.value)}>{L.acc.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}<option value="other">Someone or somewhere else</option></select></div>
          {to === "other" && <div style={{ gridColumn: "1/-1" }}><label>Who or where? (optional)</label><input value={toNote} onChange={(e) => setToNote(e.target.value)} maxLength={60} placeholder="e.g. Rent to landlord" /></div>}
        </div>
      ) : (
        <>
          <label>Category</label>
          <div className="cg">{cats.map((k) => <button type="button" key={k} className={"cc" + (cur === k ? " on" : "")} onClick={() => setCat(k)}><CatChip cat={k} size="sm" /><span>{k}</span></button>)}</div>
          <label>{ty === "income" || ty === "refund" ? "Received in" : `Paid from (${L.prefs.pay === "UPI" ? "the bank behind your UPI" : "funding account"})`}</label>
          <select value={acc} onChange={(e) => setAcc(e.target.value)}>{L.acc.map((a) => <option key={a.id} value={a.id}>{a.name}{a.last4 ? " ••" + a.last4 : ""}</option>)}</select>
        </>
      )}
      <div className="fg2">
        <div><label>Date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        {ty === "expense" && L.members.length > 0 && <div><label>Spent by</label><select value={by} onChange={(e) => setBy(e.target.value)}><option value="">Not set</option>{L.members.map((m) => <option key={m}>{m}</option>)}</select></div>}
      </div>
      <label>Note (optional)</label><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} placeholder={ty === "expense" ? "e.g. Groceries (UPI)" : ""} />
      <div className="small exp" role="status" style={{ minHeight: 18, marginTop: 8 }}>{msg}</div>
    </Dialog>
  );
}
