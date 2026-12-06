"use client";
import Icon, { type IconName } from "../Icon";
import { BankLogo, CatChip, Chip, catColor } from "../Brand";
import { accBal, fmt, lastMonths, monthLabel, stats } from "@/lib/ledger";
import { type Ctx, Donut, Empty, Money, TxRow } from "./ui";

export default function Dashboard({ c, onHide }: { c: Ctx; onHide: () => void }) {
  const { L, month, go, hide } = c;
  const s = stats(L, month), net = s.inc - s.exp, rate = s.inc > 0 ? Math.round((net / s.inc) * 100) : 0;
  const cats = Object.entries(s.cats).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const catTot = cats.reduce((a, [, v]) => a + v, 0);
  const months = lastMonths(6, month).map((m) => { const x = stats(L, m); return { m, inc: x.inc, exp: x.exp }; });
  const mx = Math.max(1, ...months.flatMap((m) => [m.inc, m.exp]));
  const recent = s.T.slice().sort((a, b) => b.date.localeCompare(a.date) || 0).slice(0, 6);
  const kp = (n: IconName, col: string, t: string, v: React.ReactNode, sub: string, to0?: Parameters<typeof go>[0], to = c.can("dd") ? to0 : undefined) => (
    <div className={"kp" + (to ? " clk" : "")} onClick={to ? () => go(to) : undefined} role={to ? "button" : undefined} tabIndex={to ? 0 : undefined} onKeyDown={to ? (e) => e.key === "Enter" && go(to) : undefined}>
      <span className="t"><Chip n={n} c={col} size="xs" />{t}</span><span className="v">{v}</span><span className="s">{sub}</span>
    </div>
  );

  return (
    <div className="page">
      <GettingStarted c={c} />
      <div className="hx">
        <div>
          <div className="k">Total available balance · all accounts</div>
          <div className="big"><Money v={s.bal} hide={hide} /></div>
          <div className="sub">After upcoming EMIs this month: <Money v={s.bal - s.due} hide={hide} /></div>
        </div>
        <div className="row no-print">
          <button className="btn sm glass" onClick={onHide}><Icon n={hide ? "eye" : "eyeoff"} s={16} />{hide ? "Show" : "Hide"}</button>
          <button className="btn sm glass" onClick={() => go("rep")}><Icon n="download" s={16} />Report</button>
        </div>
      </div>

      <div className="kpis">
        {kp("arrowD", "#067A55", "Income", <span className="inc">{fmt(s.inc)}</span>, monthLabel(month), "tx")}
        {kp("arrowU", "#C93A3F", "Expenses", <span className="exp">{fmt(s.exp)}</span>, "EMIs count interest only", "tx")}
        {kp("calendar", "#B7791F", "EMIs due", fmt(s.due), s.upc.length ? s.upc.length + " still to pay" : "All paid", "loan")}
        {kp("trend", "#0E9F8E", "Savings rate", rate + "%", (net >= 0 ? "Saved " : "Over by ") + fmt(Math.abs(net)), "bud")}
        {kp("users", "#8B5CF6", "Owed to me", <span className="inc">{fmt(s.P.lent)}</span>, "I owe " + fmt(s.P.bor), "p2p")}
      </div>

      <div className="g2">
        <div className="card">
          <h2><Icon n="pie" />Spending by category</h2>
          {cats.length ? (
            <div className="row" style={{ gap: 20, alignItems: "center", flexWrap: "wrap" }}>
              <Donut parts={cats.map(([k, v]) => ({ k, v }))} total={catTot} label="Spending by category" />
              <div className="legend grow" style={{ minWidth: 180 }}>
                {cats.slice(0, 7).map(([k, v]) => <div key={k}><i style={{ background: catColor(k) }} /><span>{k}</span><b>{fmt(v)}</b></div>)}
              </div>
            </div>
          ) : <Empty n="pie" title="No spending yet" text={`Nothing spent in ${monthLabel(month)}. Add an expense to see where your money goes.`}><button className="btn sm" onClick={() => c.addTx({ type: "expense" })}><Icon n="plus" s={16} />Add expense</button></Empty>}
        </div>
        <div className="card">
          <h2><Icon n="chart" />Income vs expenses</h2>
          <div className="chart-bars" role="img" aria-label="Income and expenses for the last 6 months">
            {months.map((m) => (
              <div className="m" key={m.m} title={`${monthLabel(m.m)}: income ${fmt(m.inc)}, expenses ${fmt(m.exp)}`}>
                <div className="pair"><i className="a" style={{ height: (m.inc / mx) * 100 + "%" }} /><i className="b" style={{ height: (Math.max(0, m.exp) / mx) * 100 + "%" }} /></div>
                <span style={{ fontWeight: m.m === month ? 800 : 500, color: m.m === month ? "var(--ink)" : undefined }}>{new Date(m.m + "-01T00:00").toLocaleString("en-IN", { month: "short" })}</span>
              </div>
            ))}
          </div>
          <div className="row small mut" style={{ marginTop: 10, gap: 16 }}><span className="row" style={{ gap: 6 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: "#087F5B" }} />Income</span><span className="row" style={{ gap: 6 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: "#C93A3F" }} />Expenses</span></div>
        </div>
      </div>

      <div className="g2">
        <div className="card">
          <div className="row sp"><h2><Icon n="wallet" />My banks & wallets</h2><button className="btn g sm" onClick={() => go("acc")}>Manage</button></div>
          {L.acc.length ? L.acc.map((a) => (
            <div className="tx" key={a.id}><BankLogo name={a.name} type={a.type} /><div className="grow"><b>{a.name}</b><div className="mut">{a.type}{a.last4 ? " · ••" + a.last4 : ""}</div></div><b className="amt"><Money v={accBal(L, a)} hide={hide} /></b></div>
          )) : <Empty n="bank" title="No accounts yet" text="Add your banks, wallets and cash with today's balance."><button className="btn sm" onClick={() => go("acc")}>Add an account</button></Empty>}
        </div>
        <div className="card">
          <div className="row sp"><h2><Icon n="calendar" />Upcoming EMIs</h2><button className="btn g sm" onClick={() => go("loan")}>All loans</button></div>
          {s.upc.length ? s.upc.map((l) => (
            <div className="tx" key={l.id}><BankLogo name={l.lender} type="Bank" /><div className="grow"><b>{l.name}</b><div className="mut">Due on day {l.due} · from {L.acc.find((a) => a.id === l.acc)?.name || "–"}</div></div><b className="amt">{fmt(l.emi)}</b></div>
          )) : <div className="empty" style={{ padding: 16 }}><Icon n="check" s={28} /><p style={{ margin: "6px 0 0" }}>{L.loans.length ? "All EMIs for this month are paid." : "No loans added."}</p></div>}
        </div>
      </div>

      <div className="card">
        <div className="row sp"><h2><Icon n="list" />Recent transactions</h2><button className="btn g sm" onClick={() => go("tx")}>See all</button></div>
        {recent.length ? recent.map((t) => <TxRow key={t.id} L={L} t={t} />) : <Empty n="list" title="Nothing recorded this month" text="Tap “Add” to record your first income or expense."><button className="btn sm" onClick={() => c.addTx()}><Icon n="plus" s={16} />Add transaction</button></Empty>}
      </div>

      {Object.keys(L.bud).some((k) => L.bud[k] > 0) && (
        <div className="card">
          <div className="row sp"><h2><Icon n="target" />Budgets this month</h2><button className="btn g sm" onClick={() => go("bud")}>Edit</button></div>
          <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", marginBottom: 0 }}>
            {Object.entries(L.bud).filter(([, v]) => v > 0).map(([k, lim]) => {
              const sp = Math.max(0, s.cats[k] || 0), p = (sp / lim) * 100;
              return <div key={k}><div className="row sp" style={{ flexWrap: "nowrap", marginBottom: 6 }}><span className="row" style={{ gap: 8, flexWrap: "nowrap" }}><CatChip cat={k} size="xs" /><span className="small" style={{ fontWeight: 700 }}>{k}</span></span><span className="small mut">{Math.round(p)}%</span></div><div className="bar"><i className={p >= 100 ? "d" : p >= 75 ? "w" : ""} style={{ width: Math.min(100, p) + "%" }} /></div><div className="small mut" style={{ marginTop: 4 }}>{fmt(sp)} of {fmt(lim)}</div></div>;
            })}
          </div>
        </div>
      )}
      <div className="note">Expenses count only the interest part of an EMI: the principal lowers your loan, so it is never counted twice. Transfers and ATM withdrawals are not income or expenses.</div>
    </div>
  );
}

function GettingStarted({ c }: { c: Ctx }) {
  const { L, go } = c;
  if (L.demo || L.tourDone) return null;
  const it: [string, boolean, () => void, string][] = [
    ["Add your bank accounts and cash", L.acc.length > 0, () => go("acc"), "Add accounts"],
    ["Record your first transaction", L.tx.length > 0, () => c.addTx(), "Add"],
    ["Add loans and EMIs (if any)", L.loans.length > 0, () => go("loan"), "Add loans"],
    ["Set monthly budgets", Object.values(L.bud).some((v) => v > 0), () => go("bud"), "Set budgets"],
    ["Save a locked backup", !!L.lastBackup, () => go("set", "data"), "Back up"],
  ];
  const n = it.filter((x) => x[1]).length;
  if (n === it.length) return null;
  return (
    <div className="card" style={{ marginBottom: 16, borderColor: "color-mix(in srgb, var(--pri) 35%, var(--ln))" }}>
      <div className="row sp"><h2 style={{ margin: 0 }}><Icon n="sparkle" />Get started</h2><span className="row" style={{ gap: 8 }}><span className="pill" style={{ "--c": "#087F5B" } as React.CSSProperties}>{n} of {it.length} done</span><button className="btn g sm" onClick={() => c.set((x) => ({ ...x, tourDone: true }))}>Hide</button></span></div>
      <p className="mut small" style={{ margin: "6px 0 10px" }}>This is your own private ledger. It starts empty: add what you have and the dashboard fills in.</p>
      <div className="bar" style={{ marginBottom: 6 }}><i style={{ width: (n / it.length) * 100 + "%" }} /></div>
      {it.map(([l, d, f, b], i) => (
        <div key={l} className={"stp" + (d ? " ok" : "")}><span className="n">{d ? <Icon n="check" s={16} /> : i + 1}</span><b className="grow">{l}</b>{!d && <button className="btn sm" onClick={f}>{b}</button>}</div>
      ))}
    </div>
  );
}
