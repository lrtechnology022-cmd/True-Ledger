"use client";
import { useState } from "react";
import Icon, { type IconName } from "../Icon";
import { BankLogo, CatChip } from "../Brand";
import { dateLabel, download, fmt, monthLabel, repData, reportCsv, txLabel } from "@/lib/ledger";
import { type Ctx, Empty, LockCard } from "./ui";

type Scope = "all" | "bank" | "cash" | "one";
const OPTS: [Scope, string, string, IconName][] = [["all", "All accounts", "Every account in one report", "grid"], ["bank", "Bank-wise", "Bank accounts only", "bank"], ["cash", "Cash report", "Cash accounts only", "cash"], ["one", "One account", "Choose a single account", "wallet"]];

export default function Reports({ c }: { c: Ctx }) {
  const { L } = c;
  const full = c.can("rep_view"), bankOK = c.can("rep_bank"), dlOK = c.can("rep_dl");
  const [m, setM] = useState(c.month), [scope0, setScope] = useState<Scope>("all"), scope: Scope = bankOK ? scope0 : "all", [one, setOne] = useState(L.acc[0]?.id || "");
  const ids = scope === "bank" ? L.acc.filter((a) => a.type === "Bank") : scope === "cash" ? L.acc.filter((a) => a.type === "Cash") : scope === "one" ? L.acc.filter((a) => a.id === one) : L.acc;
  const data = repData(L, m, ids), tot = (k: "open" | "inn" | "out" | "close") => data.reduce((s, d) => s + d[k], 0), net = tot("inn") - tot("out");
  const cats: Record<string, number> = {};
  data.forEach((d) => d.rows.forEach((r) => { if (r.t.type === "expense") cats[r.t.cat || "Other"] = (cats[r.t.cat || "Other"] || 0) + r.t.amt; }));
  const cl = Object.entries(cats).sort((a, b) => b[1] - a[1]), cmax = cl[0]?.[1] || 1;
  const ent = data.flatMap((d) => d.rows.map((r) => ({ ...r, a: d.a }))).sort((a, b) => b.t.date.localeCompare(a.t.date));
  return (
    <div className="page">
      <div className="hx">
        <div><div className="k">Report for</div><div className="big">{monthLabel(m)}</div><div className="sub">{data.length} account{data.length === 1 ? "" : "s"} · {ent.length} entr{ent.length === 1 ? "y" : "ies"}</div></div>
        <div style={{ textAlign: "right" }}><div className="k">Closing balance</div><div className="big" style={{ fontSize: 28 }}>{fmt(tot("close"))}</div></div>
      </div>
      <div className="card">
        <div className="row" style={{ alignItems: "flex-end", gap: 16 }}>
          <div><label style={{ marginTop: 0 }}>Month</label><input type="month" value={m} onChange={(e) => e.target.value && setM(e.target.value)} style={{ width: 200 }} /></div>
          {scope === "one" && L.acc.length > 0 && <div><label style={{ marginTop: 0 }}>Account</label><select value={one} onChange={(e) => setOne(e.target.value)} style={{ minWidth: 220 }}>{L.acc.map((a) => <option key={a.id} value={a.id}>{a.name}{a.last4 ? " ••" + a.last4 : ""}</option>)}</select></div>}
          <button className="btn" style={{ marginLeft: "auto" }} disabled={!data.length || !dlOK} title={dlOK ? undefined : "Downloading reports is not in your plan"} onClick={() => { if (!dlOK) return; download(`true-ledger-report-${m}-${scope}.csv`, reportCsv(L, m, OPTS.find((o) => o[0] === scope)![1], data)); c.toast("Report downloaded"); }}><Icon n={dlOK ? "download" : "lock"} s={16} />Download CSV</button>
        </div>
        <label>What to include</label>
        <div className="cg" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))" }}>{OPTS.map(([k, l, d, n]) => { const ok = k === "all" || bankOK; return <button key={k} className={"cc" + (scope === k ? " on" : "")} disabled={!ok} onClick={() => setScope(k)} style={{ padding: 14, opacity: ok ? 1 : 0.55 }}><Icon n={ok ? n : "lock"} s={22} /><b style={{ fontSize: 13.5 }}>{l}</b><span className="mut">{ok ? d : "Not in your plan"}</span></button>; })}</div>
      </div>
      {data.length ? (
        <>
          <div className="kpis" style={{ marginTop: 14 }}>
            <div className="kp"><span className="t">Opening balance</span><span className="v">{fmt(tot("open"))}</span></div>
            <div className="kp"><span className="t">Money in</span><span className="v inc">{fmt(tot("inn"))}</span></div>
            <div className="kp"><span className="t">Money out</span><span className="v exp">{fmt(tot("out"))}</span></div>
            <div className="kp"><span className="t">Net for the month</span><span className={"v " + (net >= 0 ? "inc" : "exp")}>{net >= 0 ? "+" : "−"}{fmt(Math.abs(net))}</span></div>
          </div>
          {!full ? <LockCard c={c} title="Full monthly report" /> : <>
          <div className="card"><h2><Icon n="wallet" />By account</h2><div className="tbw"><table className="t"><thead><tr><th>Account</th><th className="r">Opening</th><th className="r">Money in</th><th className="r">Money out</th><th className="r">Closing</th></tr></thead><tbody>
            {data.map((d) => <tr key={d.a.id}><td><span className="row" style={{ gap: 8, flexWrap: "nowrap" }}><BankLogo name={d.a.name} type={d.a.type} sm />{d.a.name}</span></td><td className="r">{fmt(d.open)}</td><td className="r inc">{fmt(d.inn)}</td><td className="r exp">{fmt(d.out)}</td><td className="r"><b>{fmt(d.close)}</b></td></tr>)}
            <tr><td><b>Total</b></td><td className="r"><b>{fmt(tot("open"))}</b></td><td className="r inc"><b>{fmt(tot("inn"))}</b></td><td className="r exp"><b>{fmt(tot("out"))}</b></td><td className="r"><b>{fmt(tot("close"))}</b></td></tr>
          </tbody></table></div></div>
          {cl.length > 0 && <div className="card"><h2><Icon n="pie" />Where the money went</h2>{cl.map(([k, v]) => <div key={k} style={{ margin: "10px 0" }}><div className="row sp" style={{ flexWrap: "nowrap" }}><span className="row" style={{ gap: 8, flexWrap: "nowrap" }}><CatChip cat={k} size="xs" />{k}</span><b>{fmt(v)}</b></div><div className="bar" style={{ marginTop: 5 }}><i style={{ width: (v / cmax) * 100 + "%" }} /></div></div>)}</div>}
          <div className="card"><h2><Icon n="list" />Entries{ent.length > 50 ? " (latest 50)" : ""}</h2>{ent.length ? ent.slice(0, 50).map((r) => <div className="tx" key={r.a.id + r.t.id}><div className="grow"><b>{txLabel(L, r.t)}</b><div className="mut">{dateLabel(r.t.date)} · {r.a.name}{r.t.note ? " · " + r.t.note : ""}</div></div><span className={"amt " + (r.v >= 0 ? "inc" : "exp")}>{r.v >= 0 ? "+" : "−"}{fmt(Math.abs(r.v))}</span></div>) : <div className="mut">No entries in this month.</div>}
            <p className="small mut">Transfers between your own accounts show as money out of one account and money in to another.</p></div>
          </>}
          {!dlOK && <LockCard c={c} title="Download reports" />}
        </>
      ) : <div className="card" style={{ marginTop: 14 }}><Empty n="chart" title="Nothing to report" text={L.acc.length ? "No accounts match this choice." : "Add an account first, then your reports appear here."} /></div>}
    </div>
  );
}
