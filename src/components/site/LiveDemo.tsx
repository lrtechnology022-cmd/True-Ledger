"use client";
import { useEffect, useRef, useState } from "react";
import Icon, { type IconName } from "../Icon";
import { BankLogo } from "../Brand";

/* Simulated dashboard on the home page: sample transactions arrive every few seconds. */
type Ev = [string, IconName, 1 | -1, number, number];
const EV: Ev[] = [
  ["Freelance payment", "laptop", 1, 3500, 9000], ["Salary credited", "cash", 1, 28000, 32000], ["Rent received", "key", 1, 6000, 9000],
  ["Refund received", "undo", 1, 300, 1500], ["Swiggy order", "cart", -1, 250, 700], ["Groceries (UPI)", "cart", -1, 900, 3200],
  ["Fuel", "car", -1, 800, 2200], ["Electricity bill", "zap", -1, 700, 2200], ["Pharmacy", "heart", -1, 200, 900], ["Online shopping", "bag", -1, 700, 3500],
];
const R = (v: number) => "₹" + Math.round(Math.abs(v)).toLocaleString("en-IN");
const rnd = (a: number, b: number) => Math.round((a + Math.random() * (b - a)) / 10) * 10;
interface Acc { n: string; t: string; v: number }
interface Item { k: number; e: Ev; amt: number; acc: string }

export default function LiveDemo() {
  const [acc, setAcc] = useState<Acc[]>([{ n: "SBI", t: "Bank", v: 24300 }, { n: "HDFC", t: "Bank", v: 15250 }, { n: "Cash", t: "Cash", v: 3300 }]);
  const [inc, setInc] = useState(35000), [ex, setEx] = useState(12650);
  const [feed, setFeed] = useState<Item[]>([{ k: 1, e: EV[1], amt: 30000, acc: "SBI" }, { k: 2, e: EV[4], amt: 490, acc: "HDFC" }, { k: 3, e: EV[6], amt: 1200, acc: "Cash" }]);
  const [hist, setHist] = useState<number[]>(() => Array.from({ length: 24 }, (_, i) => 42850 - (23 - i) * 180 + Math.sin(i) * 600));
  const [shown, setShown] = useState(42850);
  const [last, setLast] = useState<Item | null>(null);
  const accRef = useRef(acc);
  const target = useRef(42850), seq = useRef(4), box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setInterval(() => {
      if (document.hidden) return;
      const r = box.current?.getBoundingClientRect();
      if (r && (r.bottom < 0 || r.top > innerHeight)) return;
      const A = accRef.current;
      const tot = A.reduce((s, a) => s + a.v, 0);
      const pool = tot > 70000 ? EV.filter((e) => e[2] < 0) : tot < 22000 ? EV.filter((e) => e[2] > 0) : EV;
      let e = pool[Math.floor(Math.random() * pool.length)];
      if (e[1] === "cash" && Math.random() < 0.7) e = EV[0];
      const amt = rnd(e[3], e[4]);
      const ok = e[2] > 0 ? A.filter((a) => a.t === "Bank") : A.filter((a) => a.v > amt + 500 && (a.t !== "Cash" || amt < 900));
      const list = ok.length ? ok : A, pick = list[Math.floor(Math.random() * list.length)];
      const next = A.map((a) => (a === pick ? { ...a, v: a.v + e[2] * amt } : a));
      const it = { k: seq.current++, e, amt, acc: pick.n }, nt = next.reduce((s, a) => s + a.v, 0);
      accRef.current = next;
      target.current = nt;
      setAcc(next);
      setFeed((f) => [it, ...f].slice(0, 3));
      setLast(it);
      if (e[2] > 0) setInc((v) => v + amt); else setEx((v) => v + amt);
      setHist((h) => [...h.slice(1), nt]);
    }, rm ? 6000 : 3400);
    return () => clearInterval(id);
  }, []);

  // Count the balance up or down smoothly to its new value.
  useEffect(() => {
    let raf = 0;
    const step = () => {
      setShown((s) => {
        const d = target.current - s;
        if (Math.abs(d) < 2) return target.current;
        raf = requestAnimationFrame(step);
        return s + d * 0.12;
      });
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [hist]);

  const lo = Math.min(...hist), hi = Math.max(...hist);
  const d = "M" + hist.map((v, i) => (i * 300 / 23).toFixed(1) + " " + (54 - ((v - lo) / (hi - lo || 1)) * 48).toFixed(1)).join("L");
  const ago = ["just now", "a moment ago", "a minute ago"];

  return (
    <div className="live" ref={box} role="img" aria-label="Live demo of the True Ledger dashboard with sample data">
      <div className="h"><span>Available balance</span><span className="lvd"><i />LIVE · DEMO DATA</span></div>
      <div className="n num">{R(shown)}</div>
      <div className="dl">{last ? <b className={last.e[2] > 0 ? "u" : "d"}>{last.e[2] > 0 ? "▲ +" : "▼ −"}{R(last.amt)} · {last.e[0]}</b> : <b className="u">▲ ₹2,150 today</b>}</div>
      <svg viewBox="0 0 300 60" preserveAspectRatio="none" style={{ width: "100%", height: 56, display: "block" }} aria-hidden="true">
        <path d={d + "L300 60L0 60Z"} fill="rgba(255,255,255,.14)" />
        <path d={d} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="sp3"><div>Income<b>{R(inc)}</b></div><div>Expenses<b>{R(ex)}</b></div><div>EMIs due<b>₹4,200</b></div></div>
      <div className="sp3">{acc.map((a) => <div key={a.n} className="row" style={{ gap: 8, flexWrap: "nowrap" }}><BankLogo name={a.n === "SBI" ? "sbi" : a.n === "HDFC" ? "hdfc" : ""} type={a.t} sm /><span>{a.n}<b>{R(a.v)}</b></span></div>)}</div>
      <div className="feed">
        {feed.map((f, i) => (
          <div className="lvr" key={f.k}>
            <span className="ii"><Icon n={f.e[1]} s={16} /></span>
            <div className="grow"><b>{f.e[0]}</b><small>{f.e[2] > 0 ? "Received in" : "Paid from"} {f.acc} · {ago[i]}</small></div>
            <b className={"a " + (f.e[2] > 0 ? "u" : "d")}>{f.e[2] > 0 ? "+" : "−"}{R(f.amt)}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
