"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon, { type IconName } from "../Icon";
import { Logo, LrCredit, Wordmark, setBanks } from "../Brand";
import ChatAssistant from "../site/ChatAssistant";
import { ThemeButton } from "../site/SiteHeader";
import { KEY, type Ledger, type Tx, accBal, blank, demoLedger, fmt, normalise, thisMonth } from "@/lib/ledger";
import { type Ctx, type Me, type Tab, Dialog, LockCard } from "./ui";
import { DEF_SITE, type FeatKey, type SiteConfig, planColor, planFeats, planName } from "@/lib/site";
import Family from "./Family";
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

const NAV0: [Tab, string, IconName][] = [["dash", "Dashboard", "grid"], ["tx", "Transactions", "list"], ["acc", "Accounts", "bank"], ["loan", "Loans & EMIs", "percent"], ["p2p", "P2P lending", "users"], ["bud", "Budgets & goals", "target"], ["rep", "Reports", "chart"], ["fam", "Family", "users"], ["set", "Settings", "settings"]];
/** Screens a plan can lock: the feature and the name shown on the lock card. */
const LOCK: Partial<Record<Tab, [FeatKey, string]>> = { loan: ["loans", "Loans and EMIs"], p2p: ["p2p", "P2P lending"], bud: ["budgets", "Budgets"], fam: ["family", "Family accounts"] };
const TABS: [Tab | "more", string, IconName][] = [["dash", "Home", "grid"], ["tx", "Activity", "list"], ["acc", "Accounts", "bank"], ["loan", "EMIs", "percent"], ["more", "More", "menu"]];

export type { Me };
const sid = () => { try { let v = sessionStorage.getItem("tl-sid"); if (!v) { v = Math.random().toString(36).slice(2, 14); sessionStorage.setItem("tl-sid", v); } return v; } catch { return "x" + Date.now(); } };

/** A ledger left in this browser by the earlier device-only version; it moves into the account on first login. */
function load(): Ledger | null {
  try { const s = localStorage.getItem(KEY); return s ? normalise(JSON.parse(s)) : null; } catch { return null; }
}
const hasData = (x: Ledger | null) => !!(x && (x.acc.length || x.tx.length || x.loans.length || x.p2p.length));
const putLedger = (L: Ledger, keepalive = false) =>
  fetch("/api/ledger", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(L), keepalive });

export default function LedgerApp() {
  const [phase, setPhase] = useState<"loading" | "welcome" | "app">("loading");
  const [L, setL] = useState<Ledger>(blank);
  const [tab, setTab] = useState<Tab>("dash"), [sub, setSub] = useState("profile"), [month, setMonth] = useState(thisMonth());
  const [side, setSide] = useState(false), [hide, setHide] = useState(false), [toastMsg, setToast] = useState("");
  const [add, setAdd] = useState<null | Partial<Tx>>(null), [bell, setBell] = useState(false);
  const [site, setSite] = useState<SiteConfig>(DEF_SITE), [demoPlan, setDemoPlan] = useState("free");
  const [me, setMe] = useState<Me | null>(null), [sync, setSync] = useState<"saved" | "saving" | "error">("saved");
  const tt = useRef(0), last = useRef(""), pend = useRef<Ledger | null>(null);

  useEffect(() => {
    const dq = new URLSearchParams(location.search).get("demo"), demo = !!dq && ["1", "user", "family"].includes(dq);
    try { setHide(localStorage.getItem("tl-hide") === "1"); } catch {}
    { const q = new URLSearchParams(location.search), t = q.get("tab") as Tab | null; if (t && NAV0.some((n) => n[0] === t)) { setTab(t); const sb = q.get("sub"); if (sb) setSub(sb); } }
    fetch("/api/site", { cache: "no-store" }).then((r) => r.json()).then((x: SiteConfig) => { if (x?.plans) { setSite(x); setBanks(x.banks); } }).catch(() => {});
    (async () => {
      let role: string | null = null, user: Me | null = null;
      try { const r = await fetch("/api/auth/me", { cache: "no-store" }); const d = await r.json(); role = d.role; user = d.user || null; } catch {}
      if (role === "admin" && !demo) { location.replace("/admin"); return; }
      if (role === "user" && user) setMe(user);
      if (demo) {
        const x = demoLedger();
        if (dq === "family") { setDemoPlan("family"); x.profile = { ...x.profile, name: "Sharma Family", email: "demo.family@trueledger.demo" }; }
        else { setDemoPlan("free"); x.members = []; x.tx = x.tx.map(({ by: _b, ...t }) => t); x.profile = { ...x.profile, name: "Demo User", email: "demo.user@trueledger.demo" }; }
        setL(x); setPhase("app"); return;
      }
      if (role !== "user" || !user) { setPhase("welcome"); return; }
      try {
        const r = await fetch("/api/ledger", { cache: "no-store" });
        if (!r.ok) throw new Error();
        const d = await r.json();
        let x: Ledger;
        if (d.data) { x = normalise(d.data); last.current = JSON.stringify(x); }
        else {
          const local = load();
          x = hasData(local) ? { ...local!, demo: false } : blank();
          x.profile = { ...x.profile, name: x.profile.name || user.name, email: x.profile.email || user.email, mobile: x.profile.mobile || user.mobile };
          if ((await putLedger(x)).ok) {
            last.current = JSON.stringify(x);
            if (hasData(local)) { try { localStorage.removeItem(KEY); localStorage.removeItem("tl-open"); } catch {} setTimeout(() => toast("The ledger on this device was moved into your account"), 400); }
          }
        }
        setL(x); setPhase("app");
      } catch { setSync("error"); setPhase("welcome"); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save every change of a real ledger to the account (never the demo), a moment after typing stops.
  useEffect(() => {
    if (phase !== "app" || L.demo || !me) return;
    const j = JSON.stringify(L);
    if (j === last.current) return;
    pend.current = L; setSync("saving");
    const t = window.setTimeout(async () => {
      try {
        const r = await putLedger(L);
        if (r.status === 401) { location.href = "/login"; return; }
        if (!r.ok) throw new Error();
        last.current = j; pend.current = null; setSync("saved");
      } catch { setSync("error"); }
    }, 900);
    return () => clearTimeout(t);
  }, [L, phase, me]);

  // "Online now" for the Super admin: a heartbeat every minute while the app is open.
  useEffect(() => {
    if (phase !== "app") return;
    const s = sid(), f = () => { if (document.visibilityState === "visible") fetch("/api/presence", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sid: s, app: true }) }).catch(() => {}); };
    f(); const t = setInterval(f, 60e3);
    return () => clearInterval(t);
  }, [phase]);

  // Don't lose the last change when the tab closes.
  useEffect(() => {
    const f = () => { if (pend.current) putLedger(pend.current, true).catch(() => {}); };
    addEventListener("pagehide", f);
    return () => removeEventListener("pagehide", f);
  }, []);

  const toast = useCallback((m: string) => { setToast(m); clearTimeout(tt.current); tt.current = window.setTimeout(() => setToast(""), 2600); }, []);
  const set = useCallback((f: (x: Ledger) => Ledger, msg?: string) => { setL((x) => f(x)); if (msg) toast(msg); }, [toast]);
  const go = useCallback((t: Tab, s?: string) => { setTab(t); if (s) setSub(s); setSide(false); window.scrollTo({ top: 0 }); }, []);
  const addTx = useCallback((p?: Partial<Tx>) => { if (!L.acc.length) { toast("Add an account first"); go("acc"); return; } setAdd(p || {}); }, [L.acc.length, toast, go]);

  const enter = (x: Ledger) => { setL(x); setTab("dash"); setMonth(thisMonth()); setPhase("app"); window.scrollTo({ top: 0 }); };
  const logout = async () => {
    if (pend.current) await putLedger(pend.current).catch(() => {});
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    location.href = "/login";
  };
  const reset = () => {
    if (!L.demo) return logout();
    location.href = me ? "/app" : "/";
  };

  if (phase === "loading") return <div className="welcome"><div className="aurora" /><Wordmark size={56} /></div>;
  if (phase === "welcome") return <Welcome onDemo={() => enter(demoLedger())} failed={sync === "error"} />;

  const plan = L.demo ? demoPlan : me?.plan || "free", feats = planFeats(site, plan);
  const can = (k: FeatKey) => feats.includes(k);
  const c: Ctx = { L, set, month, go, toast, addTx, hide, can, plan, site, me, setPlan: setDemoPlan, setMe: (m) => setMe(m) };
  const NAV = NAV0.filter(([k]) => k !== "fam" || can("family"));
  const lock = LOCK[tab], locked = !!lock && !can(lock[0]);
  const top = site.plans[site.plans.length - 1];
  const al = alerts(L), bal = L.acc.reduce((s, a) => s + accBal(L, a), 0);
  const nm = (L.profile.name || (L.demo ? "" : me?.name) || "").trim(), first = nm.split(/\s+/)[0], h = new Date().getHours();
  const title = (NAV0.find((n) => n[0] === tab) || NAV0[0])[1];

  return (
    <div className={"shell has-tabbar" + (side ? " mo" : "")}>
      <div className="scrim" onClick={() => setSide(false)} />
      <aside className="side" aria-label="Main menu">
        <div className="row sp" style={{ flexWrap: "nowrap" }}><Link href="/" style={{ textDecoration: "none" }}><Wordmark size={40} /></Link><button className="ib menu-btn" style={{ background: "rgba(255,255,255,.1)", color: "#fff", borderColor: "rgba(255,255,255,.2)" }} onClick={() => setSide(false)} aria-label="Close menu"><Icon n="x" s={18} /></button></div>
        <button className="pc" onClick={() => go("set", "profile")}><span className="av" style={{ overflow: "hidden" }}>{me?.photo && !L.demo ? <img alt="" src={me.photo} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : (nm || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span><span className="grow"><b>{nm || me?.name || "Add your name"}</b><div className="mt">{L.demo ? "Demo · sample data" : me?.email || me?.mobile || "Private ledger"}</div></span></button>
        <nav>{NAV.map(([k, l, n]) => { const lk = (LOCK[k] && !can(LOCK[k]![0])) || (k === "rep" && !can("rep_view")); return <button key={k} className={tab === k ? "on" : ""} onClick={() => go(k)} aria-current={tab === k ? "page" : undefined}><Icon n={n} />{l}{lk && <span style={{ marginLeft: "auto", opacity: 0.7 }}><Icon n="lock" s={13} /></span>}</button>; })}</nav>
        <div className="splan"><span className="pill" style={{ "--c": planColor(site, plan) } as React.CSSProperties}><Icon n="star" s={12} />{planName(site, plan)} plan</span>{top && plan !== top.id && <button className="btn upg" onClick={() => go("set", "plan")}><Icon n="zap" s={16} />Upgrade plan</button>}</div>
        <div className="sbal">Available balance<b>{hide ? "₹ ••••••" : fmt(bal)}</b></div>
        <button className="out" onClick={reset}><Icon n="logout" s={18} />{L.demo ? "Exit demo" : "Log out"}</button>
      </aside>
      <div className="main">
        <header className="appbar">
          <div className="row" style={{ flexWrap: "nowrap", gap: 12, minWidth: 0 }}>
            <button className="ib menu-btn" onClick={() => setSide(true)} aria-label="Open menu"><Icon n="menu" /></button>
            <div style={{ minWidth: 0 }}><h1>{title}</h1><div className="hi">{h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}{first ? ", " + first : ""} · every rupee in, out and due</div></div>
          </div>
          <div className="tools row" style={{ flexWrap: "nowrap", gap: 8 }}>
            {me && !L.demo && <span className={"sync " + sync} title={sync === "saved" ? "Saved to your account" : sync === "saving" ? "Saving…" : "Not saved yet. Check your internet; it will retry on the next change."}><Icon n={sync === "error" ? "x" : "check"} s={13} /><span className="hide-sm">{sync === "saved" ? "Saved" : sync === "saving" ? "Saving…" : "Not saved"}</span></span>}
            <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Month" />
            <button className="ib" onClick={() => setBell(true)} aria-label={`Notifications (${al.length})`}><Icon n="bell" />{al.length > 0 && <span className="bdg">{al.length > 9 ? "9+" : al.length}</span>}</button>
            <ThemeButton />
          </div>
        </header>
        {L.demo && <div className="demo-bar"><span>👀 Demo with sample data. Nothing you do here is saved.</span><a className="btn sm" href={me ? "/app" : "/login?mode=signup"}>{me ? "Back to my ledger" : "Create my free account"}</a></div>}
        <main>
          {tab === "dash" && <Dashboard c={c} onHide={() => { const v = !hide; setHide(v); try { localStorage.setItem("tl-hide", v ? "1" : "0"); } catch {} }} />}
          {tab === "tx" && <Transactions c={c} />}
          {tab === "acc" && <Accounts c={c} />}
          {locked && <div className="page"><LockCard c={c} title={lock![1]} /></div>}
          {tab === "loan" && !locked && <Loans c={c} />}
          {tab === "p2p" && !locked && <P2PView c={c} />}
          {tab === "bud" && !locked && <Budgets key={month + (L.demo ? "d" : "")} c={c} />}
          {tab === "fam" && !locked && <Family c={c} />}
          {tab === "rep" && <Reports key={month} c={c} />}
          {tab === "set" && <Settings c={c} sub={sub} setSub={setSub} onReset={reset} onRestore={(x) => { enter({ ...x, demo: false }); toast("Backup restored"); }} />}
        </main>
        <footer style={{ padding: "30px 0 10px" }}><LrCredit /></footer>
      </div>
      <nav className="tabbar" aria-label="Quick">
        {TABS.map(([k, l, n]) => <button key={k} className={(k === "more" ? ["p2p", "bud", "rep", "fam", "set"].includes(tab) : tab === k) ? "on" : ""} onClick={() => (k === "more" ? setSide(true) : go(k))}><Icon n={n} s={22} />{l}</button>)}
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
      {!me && <ChatAssistant />}
      {toastMsg && <div className="toast" role="status"><Icon n="check" s={18} />{toastMsg}</div>}
    </div>
  );
}

function Welcome({ onDemo, failed }: { onDemo: () => void; failed: boolean }) {
  const [saved, setSaved] = useState<Ledger | null>(null);
  useEffect(() => setSaved(load()), []);
  const has = hasData(saved);
  return (
    <div className="welcome">
      <div className="aurora" />
      <div className="box">
        <div className="l">
          <Link href="/" style={{ textDecoration: "none", color: "#fff" }}><span className="wordmark"><Logo size={44} /><b style={{ color: "#fff" }}>True Ledger</b></span></Link>
          <h1>Every rupee in, every rupee out, every EMI due.</h1>
          <ul>{["Income, expenses and transfers across every account", "Loans and EMIs split into principal and interest", "Who owes you, and whom you owe", "Saved privately in your account, on every device"].map((x) => <li key={x}><span><Icon n="check" s={14} /></span>{x}</li>)}</ul>
        </div>
        <div className="r">
          <h2>Welcome to True Ledger</h2>
          <p className="mut" style={{ margin: 0 }}>{failed ? "We could not open your ledger. Check your internet and try again." : "Log in to open your ledger, or try it first with sample data."}</p>
          <a className="opt" href={failed ? "/app" : "/login"} style={{ textDecoration: "none", color: "inherit" }}><span className="gi" style={{ "--c": "#087F5B", width: 46, height: 46 } as React.CSSProperties}><Icon n="lock" s={22} /></span><span><b>{failed ? "Try again" : "Log in or create account"}</b><span className="mut">One login for users and the Super admin</span></span><Icon n="chevR" className="go" /></a>
          <button className="opt" onClick={onDemo}><span className="gi" style={{ "--c": "#B7791F", width: 46, height: 46 } as React.CSSProperties}><Icon n="play" s={20} /></span><span><b>Explore with sample data</b><span className="mut">Try every feature. Nothing is saved.</span></span><Icon n="chevR" className="go" /></button>
          {has && <div className="note">We found a ledger saved in this browser ({saved!.acc.length} accounts · {saved!.tx.length} entries). Log in or create an account and it moves into your account automatically.</div>}
          <p className="small mut" style={{ marginTop: 16 }}><Icon n="lock" s={14} /> True Ledger never asks for your UPI PIN, banking password or OTP.</p>
        </div>
      </div>
      <ChatAssistant />
    </div>
  );
}
