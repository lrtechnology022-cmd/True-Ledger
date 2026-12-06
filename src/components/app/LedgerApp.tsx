"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon, { type IconName } from "../Icon";
import { Logo, LrCredit, Wordmark } from "../Brand";
import ChatAssistant from "../site/ChatAssistant";
import { ThemeButton } from "../site/SiteHeader";
import { KEY, type Ledger, type Tx, accBal, blank, demoLedger, fmt, normalise, thisMonth } from "@/lib/ledger";
import { readBackup } from "@/lib/backup";
import { type Ctx, type Tab, Dialog } from "./ui";
import { alerts } from "./alerts";
import Dashboard from "./Dashboard";
import Transactions from "./Transactions";
import Accounts from "./Accounts";
import Loans from "./Loans";
import P2PView from "./P2PView";
import Budgets from "./Budgets";
import Reports from "./Reports";
import Settings from "./Settings";
import AddTx from "./AddTx";

const NAV: [Tab, string, IconName][] = [["dash", "Dashboard", "grid"], ["tx", "Transactions", "list"], ["acc", "Accounts", "bank"], ["loan", "Loans & EMIs", "percent"], ["p2p", "P2P lending", "users"], ["bud", "Budgets & goals", "target"], ["rep", "Reports", "chart"], ["set", "Settings", "settings"]];
const TABS: [Tab | "more", string, IconName][] = [["dash", "Home", "grid"], ["tx", "Activity", "list"], ["acc", "Accounts", "bank"], ["loan", "EMIs", "percent"], ["more", "More", "menu"]];

function load(): Ledger | null {
  try { const s = localStorage.getItem(KEY); return s ? normalise(JSON.parse(s)) : null; } catch { return null; }
}

export default function LedgerApp() {
  const [phase, setPhase] = useState<"loading" | "welcome" | "app">("loading");
  const [L, setL] = useState<Ledger>(blank);
  const [tab, setTab] = useState<Tab>("dash"), [sub, setSub] = useState("profile"), [month, setMonth] = useState(thisMonth());
  const [side, setSide] = useState(false), [hide, setHide] = useState(false), [toastMsg, setToast] = useState("");
  const [add, setAdd] = useState<null | Partial<Tx>>(null), [bell, setBell] = useState(false);
  const tt = useRef(0);

  useEffect(() => {
    const demo = new URLSearchParams(location.search).get("demo") === "1";
    try { setHide(localStorage.getItem("tl-hide") === "1"); } catch {}
    if (demo) { setL(demoLedger()); setPhase("app"); return; }
    const saved = load();
    if (saved && localStorage.getItem("tl-open") === "1") { setL(saved); setPhase("app"); }
    else setPhase("welcome");
  }, []);

  // Save every change of a real ledger (never the demo).
  useEffect(() => {
    if (phase !== "app" || L.demo) return;
    try { localStorage.setItem(KEY, JSON.stringify(L)); } catch {}
  }, [L, phase]);

  const toast = useCallback((m: string) => { setToast(m); clearTimeout(tt.current); tt.current = window.setTimeout(() => setToast(""), 2600); }, []);
  const set = useCallback((f: (x: Ledger) => Ledger, msg?: string) => { setL((x) => f(x)); if (msg) toast(msg); }, [toast]);
  const go = useCallback((t: Tab, s?: string) => { setTab(t); if (s) setSub(s); setSide(false); window.scrollTo({ top: 0 }); }, []);
  const addTx = useCallback((p?: Partial<Tx>) => { if (!L.acc.length) { toast("Add an account first"); go("acc"); return; } setAdd(p || {}); }, [L.acc.length, toast, go]);

  const enter = (x: Ledger) => { setL(x); setTab("dash"); setMonth(thisMonth()); setPhase("app"); if (!x.demo) try { localStorage.setItem("tl-open", "1"); } catch {} window.scrollTo({ top: 0 }); };
  const reset = () => {
    try { localStorage.removeItem("tl-open"); } catch {}
    if (L.demo && location.search) history.replaceState(null, "", "/app");
    setPhase("welcome");
  };

  if (phase === "loading") return <div className="welcome"><div className="aurora" /><Wordmark size={56} /></div>;
  if (phase === "welcome") return <Welcome onStart={enter} />;

  const c: Ctx = { L, set, month, go, toast, addTx, hide };
  const al = alerts(L), bal = L.acc.reduce((s, a) => s + accBal(L, a), 0);
  const nm = L.profile.name.trim(), first = nm.split(/\s+/)[0], h = new Date().getHours();
  const title = NAV.find((n) => n[0] === tab)![1];

  return (
    <div className={"shell has-tabbar" + (side ? " mo" : "")}>
      <div className="scrim" onClick={() => setSide(false)} />
      <aside className="side" aria-label="Main menu">
        <div className="row sp" style={{ flexWrap: "nowrap" }}><Link href="/" style={{ textDecoration: "none" }}><Wordmark size={40} /></Link><button className="ib menu-btn" style={{ background: "rgba(255,255,255,.1)", color: "#fff", borderColor: "rgba(255,255,255,.2)" }} onClick={() => setSide(false)} aria-label="Close menu"><Icon n="x" s={18} /></button></div>
        <button className="pc" onClick={() => go("set", "profile")}><span className="av">{(nm || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span><span className="grow"><b>{nm || "Add your name"}</b><div className="mt">{L.demo ? "Demo · sample data" : L.profile.email || "Private ledger"}</div></span></button>
        <nav>{NAV.map(([k, l, n]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => go(k)} aria-current={tab === k ? "page" : undefined}><Icon n={n} />{l}</button>)}</nav>
        <div className="sbal">Available balance<b>{hide ? "₹ ••••••" : fmt(bal)}</b></div>
        <button className="out" onClick={reset}><Icon n="logout" s={18} />{L.demo ? "Exit demo" : "Lock & exit"}</button>
      </aside>
      <div className="main">
        <header className="appbar">
          <div className="row" style={{ flexWrap: "nowrap", gap: 12, minWidth: 0 }}>
            <button className="ib menu-btn" onClick={() => setSide(true)} aria-label="Open menu"><Icon n="menu" /></button>
            <div style={{ minWidth: 0 }}><h1>{title}</h1><div className="hi">{h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}{first ? ", " + first : ""} · every rupee in, out and due</div></div>
          </div>
          <div className="tools row" style={{ flexWrap: "nowrap", gap: 8 }}>
            <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Month" />
            <button className="ib" onClick={() => setBell(true)} aria-label={`Notifications (${al.length})`}><Icon n="bell" />{al.length > 0 && <span className="bdg">{al.length > 9 ? "9+" : al.length}</span>}</button>
            <ThemeButton />
          </div>
        </header>
        {L.demo && <div className="demo-bar"><span>👀 Demo with sample data. Nothing you do here is saved.</span><button className="btn sm" onClick={() => { history.replaceState(null, "", "/app"); const s = load(); enter(s || blank()); }}>Start my own ledger</button></div>}
        <main>
          {tab === "dash" && <Dashboard c={c} onHide={() => { const v = !hide; setHide(v); try { localStorage.setItem("tl-hide", v ? "1" : "0"); } catch {} }} />}
          {tab === "tx" && <Transactions c={c} />}
          {tab === "acc" && <Accounts c={c} />}
          {tab === "loan" && <Loans c={c} />}
          {tab === "p2p" && <P2PView c={c} />}
          {tab === "bud" && <Budgets key={month + (L.demo ? "d" : "")} c={c} />}
          {tab === "rep" && <Reports key={month} c={c} />}
          {tab === "set" && <Settings c={c} sub={sub} setSub={setSub} onReset={reset} onRestore={(x) => { enter({ ...x, demo: false }); toast("Backup restored"); }} />}
        </main>
        <footer style={{ padding: "30px 0 10px" }}><LrCredit /></footer>
      </div>
      <nav className="tabbar" aria-label="Quick">
        {TABS.map(([k, l, n]) => <button key={k} className={(k === "more" ? ["p2p", "bud", "rep", "set"].includes(tab) : tab === k) ? "on" : ""} onClick={() => (k === "more" ? setSide(true) : go(k))}><Icon n={n} s={22} />{l}</button>)}
      </nav>
      <button className="btn fab" onClick={() => addTx()} aria-label="Add transaction"><Icon n="plus" s={22} /><span className="fl">Add transaction</span></button>
      {add && <AddTx L={L} preset={add} close={() => setAdd(null)} onSave={(t) => { set((x) => ({ ...x, tx: [...x.tx, t] }), "Saved"); setAdd(null); }} />}
      {bell && (
        <Dialog title={<span className="row" style={{ gap: 8 }}><Icon n="bell" />Notifications</span>} onClose={() => setBell(false)}>
          {al.length ? al.map((a, i) => (
            <div className="tx" key={i}><span className="ch sm" style={{ "--c": a.c } as React.CSSProperties}><Icon n={a.ic} s={17} /></span><div className="grow"><b>{a.t}</b><div className="mut">{a.s}</div></div><button className="btn g sm" onClick={() => { setBell(false); go(a.go, a.sub); }}>Open</button></div>
          )) : <div className="empty"><Icon n="check" s={30} /><p>You are all caught up.</p></div>}
          <p className="small mut">Choose which reminders appear in Settings → Preferences.</p>
        </Dialog>
      )}
      <ChatAssistant />
      {toastMsg && <div className="toast" role="status"><Icon n="check" s={18} />{toastMsg}</div>}
    </div>
  );
}

function Welcome({ onStart }: { onStart: (L: Ledger) => void }) {
  const [saved, setSaved] = useState<Ledger | null>(null), [rest, setRest] = useState(false), [file, setFile] = useState<File | null>(null), [pw, setPw] = useState(""), [msg, setMsg] = useState("");
  useEffect(() => setSaved(load()), []);
  const restore = async () => {
    if (!file) return setMsg("Choose your backup file.");
    try { const d = await readBackup(await file.text(), pw); onStart({ ...d, demo: false }); } catch (e) { setMsg((e as Error).message); }
  };
  const has = !!(saved && (saved.acc.length || saved.tx.length));
  return (
    <div className="welcome">
      <div className="aurora" />
      <div className="box">
        <div className="l">
          <Link href="/" style={{ textDecoration: "none", color: "#fff" }}><span className="wordmark"><Logo size={44} /><b style={{ color: "#fff" }}>True Ledger</b></span></Link>
          <h1>Every rupee in, every rupee out, every EMI due.</h1>
          <ul>{["Income, expenses and transfers across every account", "Loans and EMIs split into principal and interest", "Who owes you, and whom you owe", "Private: your data stays on this device"].map((x) => <li key={x}><span><Icon n="check" s={14} /></span>{x}</li>)}</ul>
        </div>
        <div className="r">
          <h2>{has ? "Welcome back" : "Welcome to True Ledger"}</h2>
          <p className="mut" style={{ margin: 0 }}>No sign-up and no bank login. Choose how you want to begin.</p>
          <button className="opt" onClick={() => onStart(saved || blank())}><span className="gi" style={{ "--c": "#087F5B", width: 46, height: 46 } as React.CSSProperties}><Icon n={has ? "wallet" : "zap"} s={22} /></span><span><b>{has ? "Continue my ledger" : "Start my ledger"}</b><span className="mut">{has ? `${saved!.acc.length} accounts · ${saved!.tx.length} entries on this device` : "Begin with an empty, private ledger"}</span></span><Icon n="chevR" className="go" /></button>
          <button className="opt" onClick={() => onStart(demoLedger())}><span className="gi" style={{ "--c": "#B7791F", width: 46, height: 46 } as React.CSSProperties}><Icon n="play" s={20} /></span><span><b>Explore with sample data</b><span className="mut">Try every feature. Nothing is saved.</span></span><Icon n="chevR" className="go" /></button>
          <button className="opt" onClick={() => setRest(!rest)}><span className="gi" style={{ "--c": "#8B5CF6", width: 46, height: 46 } as React.CSSProperties}><Icon n="upload" s={20} /></span><span><b>Restore a backup</b><span className="mut">Moving from another phone or browser</span></span><Icon n="chevR" className="go" /></button>
          {rest && (
            <div style={{ marginTop: 10 }}>
              <input type="file" accept=".json,application/json" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              <label>Passphrase (if you set one)</label><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} />
              <div className="small exp" role="status" style={{ minHeight: 18, margin: "6px 0" }}>{msg}</div>
              <button className="btn" onClick={restore}><Icon n="check" s={16} />Restore and open</button>
              {has && <p className="small mut">Restoring replaces the ledger on this device.</p>}
            </div>
          )}
          <p className="small mut" style={{ marginTop: 16 }}><Icon n="lock" s={14} /> True Ledger never asks for your UPI PIN, banking password or OTP.</p>
        </div>
      </div>
    </div>
  );
}
