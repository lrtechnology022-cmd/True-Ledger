"use client";
import { useState } from "react";
import Icon from "../Icon";
import { fmt } from "@/lib/ledger";
import { type Ctx, TxRow } from "./ui";

const FC = ["#087F5B", "#0E9F8E", "#8B5CF6", "#B7791F", "#E5484D", "#1F5FA8", "#14B8A6", "#EC4899"];
const ini = (s: string) => s.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** Family plan: one login for the family, with spending by member name. */
export default function Family({ c }: { c: Ctx }) {
  const { L, set, month } = c, [nm, setNm] = useState("");
  const M = L.members.length ? L.members : [L.profile.name || c.me?.name || "Me"];
  const T = L.tx.filter((t) => t.type === "expense" && t.date.startsWith(month));
  const by: Record<string, { a: number; n: number }> = {}, na = { a: 0, n: 0 };
  M.forEach((m) => { by[m] = { a: 0, n: 0 }; });
  let tot = 0;
  T.forEach((t) => { tot += t.amt; const b = t.by ? by[t.by] : undefined; if (b) { b.a += t.amt; b.n++; } else { na.a += t.amt; na.n++; } });
  const rows: [string, { a: number; n: number }][] = [...M.map((m) => [m, by[m]] as [string, { a: number; n: number }]), ...(na.n ? [["Not assigned", na] as [string, { a: number; n: number }]] : [])];
  const recent = T.filter((t) => t.by).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const add = () => { const v = nm.trim(); if (v && !L.members.includes(v)) set((x) => ({ ...x, members: [...(x.members.length ? x.members : M), v] }), "Member added"); setNm(""); };
  return (
    <div className="page">
      <div className="hx"><div><div className="k">Family spending this month</div><div className="big">{fmt(tot)}</div><div className="sub">{M.length} member{M.length > 1 ? "s" : ""} on one login</div></div></div>
      <div className="g2">
        <div className="card"><h2><Icon n="users" />Spent by name</h2>
          {rows.map(([m, b], i) => (
            <div key={m} style={{ margin: "12px 0" }}>
              <div className="row sp" style={{ flexWrap: "nowrap" }}><span className="row" style={{ gap: 10, flexWrap: "nowrap" }}><span className="avt" style={{ width: 36, height: 36, fontSize: 12, background: FC[i % 8], borderRadius: 12 }}>{ini(m)}</span><b>{m}</b><span className="mut small">{b.n} spend{b.n === 1 ? "" : "s"}</span></span><b>{fmt(b.a)}</b></div>
              <div className="bar" style={{ marginTop: 6 }}><i style={{ width: (tot ? (b.a / tot) * 100 : 0) + "%" }} /></div>
              <div className="mut small">{tot ? Math.round((b.a / tot) * 100) : 0}% of family spending</div>
            </div>
          ))}
        </div>
        <div className="card"><h2><Icon n="users" />Family members</h2>
          {M.map((m) => <div className="tx" key={m}><b className="grow">{m}</b>{L.members.length > 1 && <button className="btn g sm" onClick={() => set((x) => ({ ...x, members: x.members.filter((y) => y !== m) }), "Member removed")}>Remove</button>}</div>)}
          <label>Add a member</label>
          <div className="row" style={{ flexWrap: "nowrap" }}><input value={nm} onChange={(e) => setNm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} maxLength={24} placeholder="Name, e.g. Priya" /><button className="btn" onClick={add}>Add</button></div>
          <p className="mut small">Everyone shares this login. Choose who spent each time you add an expense.</p>
        </div>
      </div>
      <div className="card"><h2><Icon n="list" />Recent family spends</h2>{recent.length ? recent.map((t) => <TxRow key={t.id} L={L} t={t} />) : <p className="mut">No expenses with a member name this month. Pick &quot;Spent by&quot; when you add an expense.</p>}</div>
    </div>
  );
}
