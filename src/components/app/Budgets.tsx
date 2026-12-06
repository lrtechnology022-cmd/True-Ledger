"use client";
import Icon from "../Icon";
import { CatChip } from "../Brand";
import { expCats, fmt, stats, thisMonth } from "@/lib/ledger";
import { type Ctx, How, Ring } from "./ui";

export default function Budgets({ c }: { c: Ctx }) {
  const { L, set, month } = c;
  const s = stats(L, month), net = s.inc - s.exp, cats = expCats(L);
  const tl = cats.reduce((a, k) => a + (+L.bud[k] || 0), 0), ts = cats.reduce((a, k) => a + (+L.bud[k] ? Math.max(0, s.cats[k] || 0) : 0), 0), left = tl - ts;
  const cur = month === thisMonth(), dim = new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate(), dleft = cur ? dim - new Date().getDate() + 1 : 0;
  const gp = L.goal > 0 ? Math.max(0, Math.min(100, Math.round((net / L.goal) * 100))) : 0;
  const setBud = (k: string, v: string) => set((x) => ({ ...x, bud: { ...x.bud, [k]: Math.max(0, +v || 0) } }));
  return (
    <div className="page">
      <div className="hx">
        <div><div className="k">Total budget this month</div><div className="big">{fmt(tl)}</div><div className="sub">{fmt(ts)} spent · {left >= 0 ? fmt(left) + " left" : fmt(-left) + " over"}</div></div>
        <div className="sub" style={{ maxWidth: 320 }}>{tl ? (cur && dleft > 0 && left > 0 ? <>You can spend about <b>{fmt(left / dleft)}</b> a day for the next {dleft} day{dleft === 1 ? "" : "s"} and stay on budget.</> : left < 0 ? "You are over budget. Check the red categories below." : "Adjust the limits below.") : "Set a limit on any category. We warn you at 75%, 90% and 100%."}</div>
      </div>
      <How title="How budgets work" open={!tl}><ol><li>Type a monthly limit for each category you want to control.</li><li>Every expense moves the bar: green is fine, amber means careful, red means over.</li><li>Leave a category empty if you do not want a limit.</li></ol></How>
      <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))" }}>
        {cats.map((k) => {
          const lim = +L.bud[k] || 0, sp = Math.max(0, s.cats[k] || 0), p = lim ? (sp / lim) * 100 : 0;
          const st: [string, string] = !lim ? ["No limit", "#64748B"] : p >= 100 ? ["Exceeded", "#E5484D"] : p >= 90 ? ["Over 90%", "#B7791F"] : p >= 75 ? ["Careful", "#B7791F"] : ["On track", "#067A55"];
          return (
            <div className="card" key={k}>
              <div className="row sp" style={{ flexWrap: "nowrap" }}><span className="row" style={{ gap: 10, flexWrap: "nowrap" }}><CatChip cat={k} size="sm" /><b>{k}</b></span><span className="pill" style={{ "--c": st[1] } as React.CSSProperties}>{st[0]}</span></div>
              <div style={{ margin: "12px 0 6px" }}><b style={{ fontFamily: "var(--f-head)", fontSize: 22 }}>{fmt(sp)}</b> <span className="mut small">{lim ? "of " + fmt(lim) : "spent"}</span></div>
              <div className="bar"><i className={p >= 100 ? "d" : p >= 75 ? "w" : ""} style={{ width: Math.min(100, p) + "%" }} /></div>
              <div className="small mut" style={{ marginTop: 6 }}>{lim ? (p >= 100 ? "Over by " + fmt(sp - lim) : fmt(lim - sp) + " left") : "Set a limit to start tracking"}</div>
              <label>Monthly limit (₹)</label><input type="number" inputMode="decimal" defaultValue={lim || ""} placeholder="e.g. 5000" onBlur={(e) => +e.target.value !== lim && setBud(k, e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
            </div>
          );
        })}
      </div>
      <div className="card">
        <div className="row" style={{ gap: 22, alignItems: "center" }}>
          <Ring pct={gp} />
          <div className="grow" style={{ minWidth: 220 }}>
            <h2 style={{ marginBottom: 4 }}><Icon n="trend" />Savings goal</h2>
            <div className="mut small">Saved this month (income minus expenses)</div>
            <div style={{ fontFamily: "var(--f-head)", fontSize: 26, fontWeight: 700 }} className={net >= 0 ? "inc" : "exp"}>{fmt(net)}</div>
            <div className="small mut">{L.goal > 0 ? (net >= L.goal ? "Goal reached. Well done!" : fmt(L.goal - net) + " to go.") : "Set a target below."}</div>
            <label>Target to save each month (₹)</label>
            <input type="number" inputMode="decimal" defaultValue={L.goal || ""} style={{ maxWidth: 220 }} onBlur={(e) => set((x) => ({ ...x, goal: Math.max(0, +e.target.value || 0) }))} />
          </div>
        </div>
      </div>
    </div>
  );
}
