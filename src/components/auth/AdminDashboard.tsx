"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon, { P, type IconName } from "../Icon";
import { LrCredit, Wordmark } from "../Brand";
import { ThemeButton } from "../site/SiteHeader";
import { Dialog } from "../app/ui";
import { DEF_SITE, FEATS, PER_L, PLAN_ICONS, type Card, type FeatKey, type Per, type SiteConfig, planColor, planName, priceTxt } from "@/lib/site";
import { type ACompany, type AData, type ALog, type APay, type ARzp, type AUser, demoAdminData, demoOnline } from "@/lib/demo-admin";

type Tab = "ov" | "users" | "co" | "site" | "plans" | "banks" | "pay" | "act";
const TABS: [Tab, string, IconName][] = [["ov", "Overview", "chart"], ["users", "Users", "users"], ["co", "Companies", "briefcase"], ["site", "Website", "grid"], ["plans", "Plans", "star"], ["banks", "Bank logos", "bank"], ["pay", "Payments", "cash"], ["act", "Activity", "list"]];
const FC = ["#087F5B", "#0E9F8E", "#8B5CF6", "#B7791F", "#E5484D", "#1F5FA8", "#14B8A6", "#EC4899"];
const ICONS = Object.keys(P) as IconName[];

/* ---------- small helpers ---------- */
const R = (v: number) => "₹" + Math.round(v).toLocaleString("en-IN");
const dFmt = (t?: number | null) => (t ? new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
const fullDate = (t?: number) => (t ? new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const ago = (t?: number) => {
  if (!t) return "Never";
  const m = Math.floor((Date.now() - t) / 6e4);
  if (m < 2) return "Just now"; if (m < 60) return m + " min ago";
  const h = Math.floor(m / 60); if (h < 24) return h + " h ago";
  const d = Math.floor(h / 24); return d + " day" + (d === 1 ? "" : "s") + " ago";
};
const hue = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const ini = (s: string) => (s.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("") || "?").toUpperCase();
const fmtPh = (p: string) => (/^\+91\d{10}$/.test(p) ? p.slice(0, 3) + " " + p.slice(3, 8) + " " + p.slice(8) : p);
const maskPh = (p: string) => (p ? p.slice(0, 3) + " " + p.slice(3, 5) + "*****" + p.slice(-2) : "");
const css = (o: Record<string, string | number>) => o as React.CSSProperties;
const lastMonths = (n: number) => { const now = new Date(); return Array.from({ length: n }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - (n - 1) + i, 1); return { y: d.getFullYear(), m: d.getMonth(), l: d.toLocaleString("en-IN", { month: "short" }) }; }); };
const inMonth = (t: number, x: { y: number; m: number }) => { const d = new Date(t); return d.getFullYear() === x.y && d.getMonth() === x.m; };
const tempPw = () => { const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; return Array.from(crypto.getRandomValues(new Uint32Array(10)), (x) => a[x % a.length]).join(""); };

function Av({ u, z = 40 }: { u: { id?: string; name: string; photo?: string }; z?: number }) {
  if (u.photo) return <img className="avt" alt="" src={u.photo} style={{ width: z, height: z }} />;
  return <span className="avt" style={{ width: z, height: z, fontSize: Math.round(z * 0.36), background: `hsl(${hue(u.id || u.name)} 55% 42%)` }}>{ini(u.name)}</span>;
}
const Badge = ({ c, children }: { c: string; children: React.ReactNode }) => <span className="pill" style={css({ "--c": c })}>{children}</span>;
const Kp = ({ ic, c, l, v, s }: { ic: IconName; c: string; l: string; v: React.ReactNode; s: string }) => (
  <div className="kp"><div className="t"><span className="ch sm" style={css({ "--c": c })}><Icon n={ic} s={15} /></span>{l}</div><div className="v">{v}</div><div className="s">{s}</div></div>
);
function Donut({ parts, total }: { parts: { n: number; c: string }[]; total: number }) {
  const r = 54, C = 2 * Math.PI * r; let off = 0;
  return (
    <svg viewBox="0 0 140 140" width="150" height="150" role="img" aria-label="Users by plan" style={{ flex: "none" }}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="var(--ln)" strokeWidth="18" />
      {parts.map((p, i) => { const len = total ? (p.n / total) * C : 0, el = <circle key={i} cx="70" cy="70" r={r} fill="none" stroke={p.c} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />; off += len; return el; })}
      <text x="70" y="68" textAnchor="middle" fontSize="26" fontWeight="800" fill="currentColor">{total}</text>
      <text x="70" y="86" textAnchor="middle" fontSize="11" fill="currentColor" opacity=".6">users</text>
    </svg>
  );
}
function Bars({ data, money }: { data: { l: string; v: number }[]; money?: boolean }) {
  const mx = Math.max(1, ...data.map((d) => d.v));
  return <div className="rb">{data.map((d) => <div key={d.l}><span>{d.v ? (money ? R(d.v) : d.v) : money ? "" : 0}</span><i style={{ height: Math.max(3, Math.round((d.v / mx) * 90)) }} /><span>{d.l}</span></div>)}</div>;
}

async function api(url: string, method = "GET", body?: unknown) {
  const r = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { location.href = "/login"; throw new Error("Please log in again."); }
  if (!r.ok) throw new Error(d.error || "Something went wrong.");
  return d;
}

/* ---------- payments: waiting, approved and rejected rows ---------- */
interface PRow { u: string; s: "wait" | "ok" | "rej"; plan: string; amt: number; per: string; utr: string; sub: number; at?: number; by?: string; why?: string; until?: number | null; shot?: string; from?: string }
function payRows(D: AData): PRow[] {
  const rows: PRow[] = [], U = new Map(D.users.map((u) => [u.id, u]));
  Object.entries(D.pays).forEach(([id, r]) => {
    const u = U.get(id); if (!u) return;
    if ((u.hist || []).some((h) => h.ref === r.t)) return;
    if (u.rej?.ref === r.t) rows.push({ u: id, s: "rej", plan: r.plan, amt: r.amt, per: r.per, utr: r.utr, sub: r.t, at: u.rej.t, why: u.rej.reason, shot: r.shot });
    else rows.push({ u: id, s: "wait", plan: r.plan, amt: r.amt, per: r.per, utr: r.utr, sub: r.t, shot: r.shot, from: u.plan });
  });
  D.companies.forEach((c) => c.hist.forEach((h) => { if (h.amt > 0) rows.push({ u: "co:" + c.id, s: "ok", plan: h.plan, amt: h.amt, per: "company", utr: h.ref || "—", sub: h.t, at: h.t, by: h.by, until: h.until }); }));
  D.users.forEach((u) => (u.hist || []).forEach((h) => { const pr = D.pays[u.id]; rows.push({ u: u.id, s: "ok", plan: h.plan, amt: h.amt, per: h.per, utr: h.utr, sub: h.ref, at: h.t, by: h.by, until: u.hist![u.hist!.length - 1] === h ? u.until : undefined, shot: pr && pr.t === h.ref ? pr.shot : undefined }); }));
  return rows;
}

/* =================================================================== */
export default function AdminDashboard({ name, email, demo = false }: { name: string; email: string; demo?: boolean }) {
  const [D, setD] = useState<AData | null>(null), [err, setErr] = useState("");
  const [tab, setTab] = useState<Tab>("ov"), [draft, setDraft] = useState<SiteConfig | null>(null), [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState(""), [dlg, setDlg] = useState<React.ReactNode>(null), [pwOpen, setPwOpen] = useState(false);
  const tt = useRef(0);
  const say = useCallback((m: string) => { setToast(m); clearTimeout(tt.current); tt.current = window.setTimeout(() => setToast(""), 2800); }, []);

  const load = useCallback(async () => {
    try {
      const d: AData = demo ? demoAdminData() : await api("/api/admin/data");
      setD(d); setDraft((x) => x || structuredClone(d.site)); setErr("");
    } catch (e) { setErr((e as Error).message); }
  }, [demo]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = new URLSearchParams(location.search).get("tab"); if (t && TABS.some((x) => x[0] === t)) setTab(t as Tab); }, []);
  // Live: refresh who is online (and, for real data, new sign-ups and payments).
  useEffect(() => {
    const t = setInterval(async () => {
      if (demo) { setD((d) => (d ? { ...d, online: demoOnline(d.users) } : d)); return; }
      try { const d: AData = await api("/api/admin/data"); setD(d); } catch {}
    }, demo ? 3500 : 30000);
    return () => clearInterval(t);
  }, [demo]);

  /* ----- actions (demo: change the sample data only) ----- */
  const addLog = (a: string, m: string) => setD((d) => d && { ...d, log: [{ t: Date.now(), a, m, by: name } as ALog, ...d.log] });
  const patchUser = async (id: string, body: Record<string, unknown>, msg: string) => {
    try {
      if (demo) {
        setD((d) => {
          if (!d) return d;
          const users = d.users.map((u) => {
            if (u.id !== id) return u;
            const x = { ...u };
            if (body.approve && u.want) { x.plan = u.want; x.want = undefined; x.until = null; }
            if (typeof body.plan === "string") { x.own = body.plan; if (!x.viaCo) x.plan = body.plan; x.until = null; if (x.want === body.plan) x.want = undefined; }
            if (body.status === "active" || body.status === "suspended") x.status = body.status;
            if (body.password) x.resetReq = undefined;
            return x;
          });
          return { ...d, users };
        });
        addLog(body.status === "suspended" ? "suspend" : body.status ? "reactivate" : body.approve ? "approve" : body.plan ? "plan" : "password", msg);
      } else {
        const r = await api(`/api/admin/users/${id}`, "PATCH", body);
        setD((d) => d && { ...d, users: d.users.map((u) => (u.id === id ? r.user : u)) });
        api("/api/admin/data").then(setD).catch(() => {});
      }
      say(msg); return true;
    } catch (e) { say((e as Error).message); return false; }
  };
  const delUser = async (u: AUser) => {
    try {
      if (!demo) await api(`/api/admin/users/${u.id}`, "DELETE"); else addLog("delete", "Deleted user " + u.name);
      setD((d) => { if (!d) return d; const pays = { ...d.pays }; delete pays[u.id]; return { ...d, users: d.users.filter((x) => x.id !== u.id), pays }; });
      setDlg(null); say("Account deleted");
    } catch (e) { say((e as Error).message); }
  };
  const payAction = async (id: string, action: "approve" | "reject") => {
    try {
      if (demo) {
        setD((d) => {
          if (!d) return d;
          const r = d.pays[id], now = Date.now();
          const users = d.users.map((u) => {
            if (u.id !== id) return u;
            if (action === "approve") return { ...u, plan: r.plan, want: undefined, until: now + (r.per === "year" ? 365 : 30) * 864e5, hist: [...(u.hist || []), { plan: r.plan, amt: r.amt, per: r.per, utr: r.utr, t: now, ref: r.t, by: name }] };
            return { ...u, rej: { ref: r.t, utr: r.utr, t: now, reason: "Payment could not be verified" } };
          });
          return { ...d, users, log: [{ t: now, a: "payment", m: `${action === "approve" ? "Approved" : "Rejected"} payment ref ${r.utr}`, by: name }, ...d.log] };
        });
      } else { await api(`/api/admin/payments/${id}`, "POST", { action }); await load(); }
      setDlg(null); say(action === "approve" ? "Payment approved. The plan is switched." : "Payment rejected");
    } catch (e) { say((e as Error).message); }
  };
  /** Companies: create (id null), change (PATCH) or delete. Demo mode changes the sample data only. */
  const coAction = async (id: string | null, body: Record<string, unknown> | "delete", msg: string) => {
    try {
      if (demo) {
        setD((d) => {
          if (!d) return d;
          let companies = d.companies.map((c) => ({ ...c, members: [...c.members], hist: [...c.hist] }));
          if (id === null) companies.unshift({ id: "co" + Date.now().toString(36), name: String((body as Record<string, unknown>).name || "Company"), email: String((body as Record<string, unknown>).email || ""), plan: "free", until: null, members: [], created: Date.now(), hist: [] });
          else if (body === "delete") companies = companies.filter((c) => c.id !== id);
          else {
            const c = companies.find((x) => x.id === id)!, b = body as { add?: string; remove?: string; apply?: { plan: string; until: number | null; amt: number; ref: string } };
            if (b.add) { companies.forEach((x) => { x.members = x.members.filter((m) => m !== b.add); }); c.members.push(b.add); }
            if (b.remove) c.members = c.members.filter((m) => m !== b.remove);
            if (b.apply) { c.plan = b.apply.plan; c.until = b.apply.until; c.hist.push({ ...b.apply, t: Date.now(), by: name }); }
          }
          const users = d.users.map((u) => {
            const c = companies.find((x) => x.members.includes(u.id)), own = u.own || u.plan;
            const active = !!c && c.plan !== "free" && (!c.until || c.until > Date.now());
            return { ...u, own, co: c ? { id: c.id, name: c.name, plan: c.plan, until: c.until } : undefined, viaCo: active, plan: active ? c!.plan : own };
          });
          return { ...d, companies, users, log: [{ t: Date.now(), a: "company", m: msg, by: name }, ...d.log] };
        });
      } else {
        if (id === null) await api("/api/admin/companies", "POST", body);
        else if (body === "delete") await api(`/api/admin/companies/${id}`, "DELETE");
        else await api(`/api/admin/companies/${id}`, "PATCH", body);
        await load();
      }
      say(msg); return true;
    } catch (e) { say((e as Error).message); return false; }
  };
  const saveRzp = async (body: Record<string, unknown>) => {
    try {
      if (demo) { setD((d) => d && { ...d, rzp: body.clear ? { keyId: "", hasSecret: false, last4: "", hasWebhook: false, on: false } : { ...d.rzp, keyId: String(body.keyId), on: body.on !== false, hasSecret: d.rzp.hasSecret || !!body.secret, last4: body.secret ? String(body.secret).slice(-4) : d.rzp.last4, hasWebhook: d.rzp.hasWebhook || !!body.webhook } }); say("Demo: keys are not saved."); return true; }
      const r: ARzp = await api("/api/admin/pay-secrets", "PUT", body);
      setD((d) => d && { ...d, rzp: r, site: { ...d.site, pay: { ...d.site.pay, rzpOn: r.on, rzpKey: r.keyId } } });
      say(body.clear ? "Razorpay keys removed" : "Razorpay settings saved. The secret is stored encrypted."); return true;
    } catch (e) { say((e as Error).message); return false; }
  };
  const publish = async () => {
    if (!draft) return;
    try {
      const site: SiteConfig = demo ? draft : await api("/api/admin/site", "PUT", draft);
      setD((d) => d && { ...d, site }); setDraft(structuredClone(site)); setDirty(false);
      if (demo) addLog("publish", "Website settings published");
      say(demo ? "Demo: changes are not published to the real website." : "Published. Everyone sees it now.");
    } catch (e) { say((e as Error).message); }
  };
  const edit = (f: (s: SiteConfig) => void) => setDraft((x) => { if (!x) return x; const y = structuredClone(x); f(y); setDirty(true); return y; });
  const logout = async () => { if (!demo) await fetch("/api/auth/logout", { method: "POST" }); location.href = "/login"; };

  const pubBar = (
    <div className="card row" style={{ gap: 10 }}>
      <button className="btn" onClick={publish} disabled={!dirty}><Icon n="check" s={16} />Publish changes</button>
      <button className="btn g" onClick={() => { const base = demo ? demoAdminData().site : DEF_SITE; setDraft(structuredClone({ ...base, pay: draft?.pay || base.pay })); setDirty(true); }}>Reset to defaults</button>
      {dirty && <button className="btn g" onClick={() => { setDraft(structuredClone(D!.site)); setDirty(false); }}>Discard</button>}
      <span className="mut small">{dirty ? "You have unpublished changes." : "Changes reach the website and every user right after you publish."}</span>
    </div>
  );

  return (
    <div className="adm">
      <header className="appbar adm-bar">
        <Link href="/" style={{ textDecoration: "none" }}><Wordmark size={38} /></Link>
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <Badge c="#8B5CF6"><Icon n="shield" s={13} />Super admin{demo ? " (demo)" : ""}</Badge>
          {!demo && <button className="btn g sm" onClick={() => setPwOpen(true)}><Icon n="key" s={15} /><span className="hide-sm">Password</span></button>}
          <ThemeButton />
          <button className="btn g sm" onClick={logout}><Icon n="logout" s={15} /><span className="hide-sm">{demo ? "Exit demo" : "Log out"}</span></button>
        </div>
      </header>
      <main className="adm-main">
        {demo && <div className="demo-bar" style={{ marginBottom: 14 }}><span>👀 Demo Super admin with simulated users. Nothing is saved or published.</span><Link className="btn sm" href="/login">Real login</Link></div>}
        <div className="hx adh">
          <div>
            <div className="adk"><Icon n="shield" s={15} /> SUPER ADMIN · {name}{email ? " · " + email : ""}</div>
            <div className="big" style={{ fontSize: 30 }}>Control centre</div>
            <div className="sub">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
          </div>
          <span className="lvd"><i />LIVE</span>
        </div>
        <nav className="pnav" aria-label="Control centre">{TABS.map(([k, l, n]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)} aria-current={tab === k ? "page" : undefined}><Icon n={n} s={16} /><span>{l}</span>{k === "pay" && D && payRows(D).some((r) => r.s === "wait") && <i className="dotb" />}{k === "users" && D && D.users.some((u) => (u.want && u.want !== u.plan) || u.resetReq) && <i className="dotb" />}</button>)}</nav>
        {err && <div className="note">{err}</div>}
        {!D || !draft ? <p className="mut">Loading…</p> : <>
          {tab === "ov" && <Overview D={D} go={setTab} />}
          {tab === "users" && <Users D={D} patch={patchUser} askDel={(u) => setDlg(<Dialog title="Delete this account?" onClose={() => setDlg(null)}><p><b>{u.name}</b> ({u.email || u.mobile}) and their whole ledger will be deleted. This cannot be undone.</p><div className="row" style={{ gap: 8, justifyContent: "flex-end" }}><button className="btn g" onClick={() => setDlg(null)}>Cancel</button><button className="btn danger" onClick={() => delUser(u)}><Icon n="trash" s={16} />Delete for good</button></div></Dialog>)}
            tempPw={async (u) => { const pw = tempPw(); if (await patchUser(u.id, { password: pw }, "Temporary password set")) setDlg(<Dialog title="Temporary password" onClose={() => setDlg(null)}><p>Send this to <b>{u.name}</b> ({u.mobile ? fmtPh(u.mobile) : u.email}). It replaces their old password and signs them out everywhere.</p><div className="row" style={{ gap: 8, flexWrap: "nowrap" }}><input readOnly value={pw} style={{ fontFamily: "monospace", fontSize: 18 }} onFocus={(e) => e.target.select()} /><button className="btn" onClick={() => navigator.clipboard?.writeText(pw).then(() => say("Copied"))}>Copy</button>{u.mobile && <a className="btn g" target="_blank" rel="noopener" href={`https://wa.me/${u.mobile.replace("+", "")}?text=${encodeURIComponent(`Hi ${u.name.split(" ")[0]}, your temporary True Ledger password is ${pw}. Please log in and change it in Settings.`)}`}>WhatsApp</a>}</div><p className="small mut">Shown only once{demo ? " (demo: not saved)" : ""}. Ask them to change it in Settings after logging in.</p></Dialog>); }} />}
          {tab === "co" && <Companies D={D} act={coAction} />}
          {tab === "site" && <>{pubBar}<Website d={draft} edit={edit} /></>}
          {tab === "plans" && <>{pubBar}<Plans d={draft} edit={edit} goPay={() => setTab("pay")} /></>}
          {tab === "banks" && <>{pubBar}<Banks d={draft} edit={edit} /></>}
          {tab === "pay" && <Payments D={D} act={payAction} show={(r, u) => setDlg(<Dialog title="Payment screenshot" onClose={() => setDlg(null)}><p className="mut">{u.name} · {planName(D.site, r.plan)} · {R(r.amt)} · ref {r.utr}</p><img src={r.shot} alt="Payment screenshot" style={{ width: "100%", maxHeight: "62vh", objectFit: "contain", borderRadius: 12, border: "1px solid var(--ln)", background: "#fff" }} />{r.s === "wait" && <div className="row" style={{ gap: 8, justifyContent: "flex-end", marginTop: 10 }}><button className="btn g" onClick={() => payAction(r.u, "reject")}>Reject</button><button className="btn" onClick={() => payAction(r.u, "approve")}>Approve</button></div>}</Dialog>)}
            settings={<><RzpSettings r={D.rzp} save={saveRzp} /><details className="card" open={!draft.pay.upi && !D.rzp.on} style={{ marginTop: 12 }}><summary style={{ cursor: "pointer", fontWeight: 800, fontSize: 16 }}>Payment settings: UPI ID and note for users</summary><div style={{ marginTop: 12 }}>{pubBar}<PaySettings d={draft} edit={edit} /></div></details></>} />}
          {tab === "act" && <Activity log={D.log} />}
        </>}
        <footer style={{ padding: "30px 0 10px" }}><LrCredit /></footer>
      </main>
      {dlg}
      {pwOpen && <ChangePassword onClose={() => setPwOpen(false)} done={() => { setPwOpen(false); say("Password changed"); }} />}
      {toast && <div className="toast" role="status"><Icon n="check" s={18} />{toast}</div>}
    </div>
  );
}

/* ---------- Overview ---------- */
function Overview({ D, go }: { D: AData; go: (t: Tab) => void }) {
  const S = D.site, U = D.users, tot = U.length, wk = Date.now() - 7 * 864e5, mo = lastMonths(6);
  const cnt: Record<string, number> = {}; U.forEach((u) => { cnt[u.plan] = (cnt[u.plan] || 0) + 1; });
  const rows = payRows(D), revM = rows.filter((r) => r.s === "ok" && r.at && inMonth(r.at, mo[5])).reduce((s, r) => s + r.amt, 0);
  const pend = U.filter((u) => u.want && u.want !== u.plan).length, paid = tot - (cnt.free || 0);
  const all = new Set(D.online.map((p) => p.uid || p.sid)), inApp = D.online.filter((p) => p.app).length;
  const parts = S.plans.map((p) => ({ n: cnt[p.id] || 0, c: planColor(S, p.id), name: p.n }));
  const ft = (k: string) => U.find((u) => u.id === k);
  return <>
    <div className="kpis">
      <Kp ic="users" c="#087F5B" l="Online now" v={all.size} s="people on the site or app" />
      <Kp ic="phone" c="#0E9F8E" l="Inside the app" v={inApp} s="using the app right now" />
      <Kp ic="star" c="#8B5CF6" l="Registered users" v={tot} s={U.filter((u) => inMonth(u.joined, mo[5])).length + " new this month"} />
      <Kp ic="zap" c="#067A55" l="Active in 7 days" v={U.filter((u) => u.last && u.last > wk).length} s={"of " + tot + " users"} />
      <Kp ic="calendar" c="#B7791F" l="Plan requests" v={pend} s={pend ? "waiting for your approval" : "nothing waiting"} />
      <Kp ic="users" c="#E5484D" l="Family accounts" v={cnt.family || 0} s="on the Family plan" />
      <Kp ic="trend" c="#0E9F8E" l="Paid plan share" v={(tot ? Math.round((paid / tot) * 100) : 0) + "%"} s={`${paid} of ${tot} on paid plans`} />
      <Kp ic="cash" c="#067A55" l="Revenue this month" v={R(revM)} s="approved payments" />
    </div>
    <div className="g2">
      <div className="card"><h2><Icon n="pie" />Users by plan</h2><div className="row" style={{ gap: 18, flexWrap: "nowrap" }}><Donut parts={parts} total={tot} /><div style={{ flex: 1 }}>{parts.map((p) => <div className="leg" key={p.name}><i style={{ background: p.c }} /><span>{p.name}</span><b>{p.n}</b></div>)}</div></div></div>
      <div className="card"><h2><Icon n="chart" />New sign-ups, last 6 months</h2><Bars data={mo.map((m) => ({ l: m.l, v: U.filter((u) => inMonth(u.joined, m)).length }))} /></div>
    </div>
    <div className="g2">
      <div className="card"><h2><Icon n="zap" />Who is online</h2>{D.online.length ? D.online.slice(0, 12).map((p) => <div className="tx" key={p.sid}><Av u={{ id: p.uid || p.sid, name: p.name, photo: p.uid ? ft(p.uid)?.photo : undefined }} z={34} /><div className="grow"><b>{p.name}</b><div className="mut">{p.app ? "In the app" : "On the website"}</div></div>{p.plan && <Badge c={planColor(S, p.plan)}>{planName(S, p.plan)}</Badge>}</div>) : <p className="mut">Nobody right now.</p>}</div>
      <div className="card"><h2><Icon n="star" />Newest sign-ups</h2>{U.length ? U.slice().sort((a, b) => b.joined - a.joined).slice(0, 5).map((u) => <div className="tx" key={u.id}><Av u={u} z={34} /><div className="grow"><b>{u.name}</b><div className="mut">{dFmt(u.joined)}</div></div><Badge c={planColor(S, u.plan)}>{planName(S, u.plan)}</Badge></div>) : <p className="mut">No sign-ups yet.</p>}</div>
    </div>
    <div className="g2">
      <div className="card"><h2><Icon n="grid" />Website status</h2>
        {([["Announcement bar", <Badge key="a" c={S.announce ? "#067A55" : "#64748B"}>{S.announce ? "Showing" : "Hidden"}</Badge>], ["Plans", <b key="p">{S.plans.length}</b>], ["Feature cards", <b key="f">{S.features.length}</b>], ["Why Choose Us cards", <b key="w">{S.why.length}</b>], ["Bank logos", <b key="b">{S.banks.length}</b>], ["UPI payments", <Badge key="u" c={S.pay.upi ? "#067A55" : "#E5484D"}>{S.pay.upi ? "Set up" : "Not set up"}</Badge>], ["Razorpay", <Badge key="r" c={D.rzp.on && D.rzp.hasSecret ? "#067A55" : "#64748B"}>{D.rzp.on && D.rzp.hasSecret ? (D.rzp.keyId.startsWith("rzp_live_") ? "Live" : "Test mode") : "Off"}</Badge>], ["Companies", <b key="c">{D.companies.length}</b>]] as [string, React.ReactNode][]).map(([l, v]) => <div className="tx" key={l}><span className="grow">{l}</span>{v}</div>)}
      </div>
      <div className="card"><h2><Icon n="zap" />Quick actions</h2>
        <div className="row" style={{ gap: 8 }}><button className="btn" onClick={() => go("users")}>Review users{pend ? ` (${pend})` : ""}</button><button className="btn g" onClick={() => go("pay")}>Payments{rows.some((r) => r.s === "wait") ? ` (${rows.filter((r) => r.s === "wait").length})` : ""}</button><button className="btn g" onClick={() => go("site")}>Edit website</button><button className="btn g" onClick={() => go("plans")}>Manage plans</button><button className="btn g" onClick={() => go("banks")}>Bank logos</button></div>
        <p className="mut small" style={{ marginTop: 12 }}><Icon n="lock" s={13} /> Privacy by design: this dashboard cannot open any user&apos;s transactions, balances or accounts. You see sign-up details, plans, online counts and reports only.</p>
      </div>
    </div>
  </>;
}

/* ---------- Users ---------- */
function Users({ D, patch, askDel, tempPw }: { D: AData; patch: (id: string, b: Record<string, unknown>, m: string) => Promise<boolean>; askDel: (u: AUser) => void; tempPw: (u: AUser) => void }) {
  const S = D.site, [q, setQ] = useState(""), [pf, setPf] = useState("all"), on = new Set(D.online.map((p) => p.uid).filter(Boolean));
  const req = D.users.filter((u) => u.want && u.want !== u.plan), rst = D.users.filter((u) => u.resetReq);
  const list = D.users.filter((u) => (pf === "all" || u.plan === pf || (pf === "suspended" && u.status === "suspended")) && (!q || [u.name, u.email, u.mobile].some((x) => (x || "").toLowerCase().includes(q.toLowerCase()))));
  const exportCsv = () => {
    const qq = (v: string) => { let s = String(v ?? ""); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const rows = [["Name", "Email", "Mobile (masked)", "Account type", "Plan", "Status", "Joined", "Last active"], ...D.users.map((u) => [u.name, u.email, maskPh(u.mobile), u.acct || "PERSONAL", planName(S, u.plan), u.status, new Date(u.joined).toISOString().slice(0, 10), u.last ? new Date(u.last).toISOString().slice(0, 10) : ""])];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.map(qq).join(",")).join("\r\n")], { type: "text/csv" })); a.download = `true-ledger-users-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  };
  return <>
    {req.length > 0 && <div className="card" style={{ borderColor: "#B7791F" }}><h2><Icon n="calendar" />Plan requests ({req.length})</h2>{req.map((u) => <div className="tx" key={u.id}><Av u={u} /><div className="grow"><b>{u.name}</b><div className="mut">{planName(S, u.plan)} to {planName(S, u.want!)}</div></div><button className="btn sm" onClick={() => patch(u.id, { approve: true }, `${u.name}: upgrade to ${planName(S, u.want!)} approved`)}>Approve</button></div>)}</div>}
    {rst.length > 0 && <div className="card" style={{ borderColor: "#E5484D" }}><h2><Icon n="key" />Password reset requests ({rst.length})</h2>{rst.map((u) => <div className="tx" key={u.id}><Av u={u} /><div className="grow"><b>{u.name}</b><div className="mut">{u.mobile ? fmtPh(u.mobile) : u.email} · asked {ago(u.resetReq)}</div></div><button className="btn sm" onClick={() => tempPw(u)}>Set temporary password</button></div>)}</div>}
    <div className="kpis">
      <Kp ic="users" c="#087F5B" l="Total users" v={D.users.length} s="registered" />
      <Kp ic="zap" c="#067A55" l="Online now" v={on.size} s="using the app" />
      <Kp ic="star" c="#B7791F" l="Paid plans" v={D.users.filter((u) => u.plan !== "free").length} s="Plus, Premium or Family" />
      <Kp ic="lock" c="#E5484D" l="Suspended" v={D.users.filter((u) => u.status === "suspended").length} s="cannot log in" />
    </div>
    <div className="card"><div className="row sp" style={{ gap: 10 }}>
      <div className="row" style={{ gap: 8, flex: 1 }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, email or mobile" style={{ maxWidth: 320 }} aria-label="Search users" /><select value={pf} onChange={(e) => setPf(e.target.value)} style={{ maxWidth: 180 }} aria-label="Filter"><option value="all">All plans</option>{S.plans.map((p) => <option key={p.id} value={p.id}>{p.n}</option>)}<option value="suspended">Suspended</option></select></div>
      <span className="row" style={{ gap: 8 }}><span className="mut small">{list.length} of {D.users.length} users</span><button className="btn g sm" onClick={exportCsv}><Icon n="download" s={15} />Export CSV</button></span>
    </div></div>
    {list.length ? <div className="ug">{list.map((u) => {
      const sp = u.status === "suspended", ol = on.has(u.id);
      return (
        <div className="card uc" key={u.id}>
          <div className="row" style={{ flexWrap: "nowrap", gap: 12 }}><Av u={u} z={56} /><div style={{ minWidth: 0, flex: 1 }}><div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>{ol && <i className="od" title="Online now" />}<b style={{ fontSize: 16, overflowWrap: "anywhere" }}>{u.name}</b></div><div className="row" style={{ gap: 6, marginTop: 4 }}><Badge c={planColor(S, u.plan)}>{planName(S, u.plan)}</Badge>{sp && <Badge c="#E5484D">Suspended</Badge>}{u.acct && u.acct !== "PERSONAL" && <Badge c="#8B5CF6">{u.acct === "BOTH" ? "Personal + Family" : "Family"}</Badge>}{u.expired && <Badge c="#B7791F">Expired</Badge>}{u.co && <Badge c="#1F5FA8"><Icon n="briefcase" s={12} />{u.co.name}</Badge>}</div></div></div>
          <div style={{ display: "grid", gap: 8 }}>
            {u.email ? <a className="ucl" href={"mailto:" + u.email}><Icon n="mail" s={16} /><span>{u.email}</span></a> : <span className="ucl no"><Icon n="mail" s={16} /><span>No email</span></span>}
            {u.mobile ? <a className="ucl" href={"tel:" + u.mobile}><Icon n="phone" s={16} /><span>{fmtPh(u.mobile)}</span></a> : <span className="ucl no"><Icon n="phone" s={16} /><span>No mobile number added</span></span>}
            <div className="ucl"><Icon n="calendar" s={16} /><span>Joined {dFmt(u.joined)} · {ol ? "Online now" : "Last seen " + ago(u.last)}{u.viaCo ? ` · ${planName(S, u.plan)} from ${u.co?.name}${u.co?.until ? " until " + dFmt(u.co.until) : ""}` : u.until && u.plan !== "free" ? ` · Paid until ${dFmt(u.until)}` : ""}</span></div>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
            <select value={u.own || u.plan} title={u.viaCo ? "Own plan. The company plan applies while it is active." : undefined} onChange={(e) => patch(u.id, { plan: e.target.value }, `${u.name}: ${planName(S, u.own || u.plan)} to ${planName(S, e.target.value)}`)} style={{ flex: 1, minWidth: 0 }} aria-label={"Plan for " + u.name}>{S.plans.map((p) => <option key={p.id} value={p.id}>{p.n}</option>)}</select>
            <button className="ib" title="Set a temporary password" aria-label={"Set a temporary password for " + u.name} onClick={() => tempPw(u)}><Icon n="key" s={16} /></button>
            {sp ? <button className="btn sm" onClick={() => patch(u.id, { status: "active" }, "Reactivated " + u.name)}>Reactivate</button> : <button className="btn g sm" onClick={() => patch(u.id, { status: "suspended" }, "Suspended " + u.name)}>Suspend</button>}
            <button className="ib" title="Delete account" aria-label={"Delete " + u.name} onClick={() => askDel(u)} style={{ color: "var(--exp)" }}><Icon n="trash" s={16} /></button>
          </div>
        </div>
      );
    })}</div> : <div className="card empty"><Icon n="users" s={30} /><p>{D.users.length ? "No users match." : "No one has signed up yet."}</p></div>}
  </>;
}

/* ---------- Website ---------- */
type Sec = "home" | "features" | "why" | "privacy";
function Website({ d, edit }: { d: SiteConfig; edit: (f: (s: SiteConfig) => void) => void }) {
  const [sw, setSw] = useState<Sec>("home");
  const M: [Sec, string, IconName, string][] = [["home", "Home page", "home", "The first thing visitors see: announcement bar, headline and text."], ["features", "Features", "grid", "Cards under Built for how India pays."], ["why", "Why Choose Us", "star", "Cards in the Why True Ledger section."], ["privacy", "Private by design", "shield", "Cards in the Private by design section."]];
  const m = M.find((x) => x[0] === sw)!;
  return <>
    <div className="swn">{M.map(([k, l, ic]) => <button key={k} className={sw === k ? "on" : ""} onClick={() => setSw(k)}><Icon n={ic} s={18} /><span>{l}</span>{k !== "home" && <small>{d[k].length}</small>}</button>)}</div>
    {sw === "home" ? <>
      <div className="card"><h2><Icon n="home" />{m[1]}</h2><p className="mut small" style={{ marginTop: -6 }}>{m[3]}</p>
        <label>Announcement bar</label><input value={d.announce} onChange={(e) => edit((s) => { s.announce = e.target.value; })} placeholder="e.g. New plans are live" maxLength={200} /><div className="mut small">Leave empty to hide the bar.</div>
        <label>Headline</label><input value={d.hero.t} onChange={(e) => edit((s) => { s.hero.t = e.target.value; })} maxLength={120} />
        <label>Text under the headline</label><textarea rows={3} value={d.hero.s} onChange={(e) => edit((s) => { s.hero.s = e.target.value; })} maxLength={400} />
      </div>
      <div className="card prev"><div className="small" style={{ opacity: 0.75 }}>Preview. Updates after you press Publish changes.</div>{d.announce && <div className="annb" style={{ margin: "10px 0" }}>{d.announce}</div>}<h2 style={{ color: "#fff", fontSize: 24, margin: "10px 0 6px" }}>{d.hero.t}</h2><p style={{ margin: 0, opacity: 0.88 }}>{d.hero.s}</p></div>
    </> : <CardsEd list={d[sw]} title={m[1]} desc={m[3]} ic={m[2]} edit={(f) => edit((s) => { f(s[sw]); })} />}
  </>;
}
function CardsEd({ list, title, desc, ic, edit }: { list: Card[]; title: string; desc: string; ic: IconName; edit: (f: (l: Card[]) => void) => void }) {
  return <>
    <div className="card"><div className="row sp"><div><h2 style={{ margin: 0 }}><Icon n={ic} />{title}</h2><p className="mut small" style={{ margin: "4px 0 0" }}>{desc}</p></div><button className="btn sm" onClick={() => edit((l) => { l.push({ i: "star", t: "New card", p: "Describe it here." }); })}><Icon n="plus" s={16} />Add card</button></div></div>
    <div className="edg">{list.map((x, i) => (
      <div className="card" key={i} style={{ margin: 0 }}>
        <div className="row" style={{ flexWrap: "nowrap", gap: 12, alignItems: "flex-end" }}><span className="gi" style={css({ "--c": FC[i % 8], width: 44, height: 44, flex: "none" })}><Icon n={(ICONS.includes(x.i as IconName) ? x.i : "star") as IconName} s={22} /></span><div style={{ flex: 1, minWidth: 0 }}><label style={{ marginTop: 0 }}>Icon</label><select value={x.i} onChange={(e) => edit((l) => { l[i].i = e.target.value; })}>{ICONS.map((n) => <option key={n}>{n}</option>)}</select></div></div>
        <label>Title</label><input value={x.t} onChange={(e) => edit((l) => { l[i].t = e.target.value; })} maxLength={80} />
        <label>Text</label><textarea rows={3} value={x.p} onChange={(e) => edit((l) => { l[i].p = e.target.value; })} maxLength={400} />
        <div className="row sp" style={{ marginTop: 8 }}><span className="row" style={{ gap: 4 }}><button className="ib" disabled={!i} onClick={() => edit((l) => { [l[i - 1], l[i]] = [l[i], l[i - 1]]; })} aria-label="Move earlier"><Icon n="chevL" s={16} /></button><button className="ib" disabled={i === list.length - 1} onClick={() => edit((l) => { [l[i + 1], l[i]] = [l[i], l[i + 1]]; })} aria-label="Move later"><Icon n="chevR" s={16} /></button></span><button className="btn g sm" onClick={() => edit((l) => { l.splice(i, 1); })}>Delete</button></div>
      </div>
    ))}</div>
    {!list.length && <p className="mut">No cards yet. Add the first one.</p>}
  </>;
}

/* ---------- Plans ---------- */
function Plans({ d, edit, goPay }: { d: SiteConfig; edit: (f: (s: SiteConfig) => void) => void; goPay: () => void }) {
  const paid = d.plans.filter((p) => p.amt > 0), top = Math.max(0, ...d.plans.map((p) => p.amt));
  return <>
    <div className="kpis"><Kp ic="star" c="#087F5B" l="Plans" v={d.plans.length} s="shown on the website" /><Kp ic="cash" c="#067A55" l="Paid plans" v={paid.length} s={paid.length ? "users pay by UPI" : "set a price to start earning"} /><Kp ic="trend" c="#B7791F" l="Highest price" v={R(top)} s="per billing period" /></div>
    <div className="card"><div className="row sp"><div><h2 style={{ margin: 0 }}><Icon n="star" />Plans and pricing</h2><p className="mut small" style={{ margin: "4px 0 0" }}>Set the price, what each plan includes and how it looks. A plan with price 0 can be requested and you approve it. Press Publish changes when you are done.</p></div><button className="btn g sm" onClick={goPay}>Payment settings</button></div></div>
    <div className="edg">{d.plans.map((p, i) => (
      <div className="card" key={p.id} style={{ margin: 0, borderTop: `4px solid ${FC[i % 8]}` }}>
        <div className="row" style={{ flexWrap: "nowrap", gap: 12, alignItems: "flex-end" }}><span className="gi" style={css({ "--c": FC[i % 8], width: 44, height: 44, flex: "none" })}><Icon n={PLAN_ICONS[i % 4]} s={22} /></span><div style={{ flex: 1, minWidth: 0 }}><label style={{ marginTop: 0 }}>Plan name</label><input value={p.n} onChange={(e) => edit((s) => { s.plans[i].n = e.target.value; })} maxLength={40} /></div></div>
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <div style={{ flex: 1, minWidth: 0 }}><label>Price in ₹ (0 = free / on request)</label><input type="number" min={0} inputMode="decimal" value={p.amt || ""} placeholder="e.g. 99" disabled={p.id === "free"} onChange={(e) => edit((s) => { s.plans[i].amt = Math.max(0, Math.round(+e.target.value || 0)); })} /></div>
          <div style={{ flex: 1, minWidth: 0 }}><label>Billed</label><select value={p.per} onChange={(e) => edit((s) => { s.plans[i].per = e.target.value as Per; })}>{(Object.keys(PER_L) as Per[]).map((k) => <option key={k} value={k}>{k === "once" ? "one time" : "per " + k}</option>)}</select></div>
        </div>
        <label>Short description</label><input value={p.d} onChange={(e) => edit((s) => { s.plans[i].d = e.target.value; })} maxLength={200} />
        <label>What this plan includes</label>
        <div style={{ display: "grid", gap: 6 }}>{FEATS.map((f) => <label key={f.k} className="ftc" title={f.d}><input type="checkbox" checked={p.ft.includes(f.k)} onChange={(e) => edit((s) => { const ft = s.plans[i].ft; s.plans[i].ft = e.target.checked ? [...ft, f.k] : ft.filter((k: FeatKey) => k !== f.k); })} />{f.l}</label>)}</div>
        <label>Extra points shown on the website (one per line)</label>
        <textarea rows={3} value={p.f.join("\n")} onChange={(e) => edit((s) => { s.plans[i].f = e.target.value.split("\n"); })} />
        <div className="row sp" style={{ marginTop: 12 }}><label className="chk" style={{ margin: 0 }}><input type="checkbox" checked={!!p.pop} onChange={(e) => edit((s) => { s.plans[i].pop = e.target.checked; })} />Mark as most popular</label>{p.id !== "free" && <button className="btn g sm" onClick={() => edit((s) => { s.plans.splice(i, 1); })}>Delete plan</button>}</div>
        <div className="mut small" style={{ marginTop: 6 }}>Shows as: <b>{priceTxt(p) || "Price on request"}</b></div>
      </div>
    ))}</div>
    {d.plans.length < 8 && <button className="btn g" onClick={() => edit((s) => { s.plans.push({ id: "p" + Date.now().toString(36), n: "New plan", amt: 0, per: "month", d: "", f: [], ft: ["dd", "budgets", "loans", "p2p"] }); })}><Icon n="plus" s={16} />Add a plan</button>}
  </>;
}

/* ---------- Bank logos ---------- */
const SW = ["#1F5FA8", "#0B4F94", "#F37021", "#97144D", "#E31837", "#A6192E", "#00B9F1", "#5F259F", "#067A55", "#55657A"];
function Banks({ d, edit }: { d: SiteConfig; edit: (f: (s: SiteConfig) => void) => void }) {
  const [q, setQ] = useState(""), B = d.banks;
  return <>
    <div className="card"><div className="row sp"><div><h2 style={{ margin: 0 }}><Icon n="bank" />Bank logos</h2><p className="mut small" style={{ margin: "4px 0 0" }}>{B.length} banks. A bank name that contains the match text shows this logo for users, accounts, loans and transactions.</p></div><div className="row" style={{ gap: 8 }}><input value={q} onChange={(e) => setQ(e.target.value.toLowerCase())} placeholder="Search banks" style={{ maxWidth: 200 }} /><button className="btn sm" onClick={() => edit((s) => { s.banks.unshift({ k: "new bank", s: "BNK", c: "#55657A" }); })}><Icon n="plus" s={16} />Add bank</button></div></div></div>
    <div className="edg">{B.map((b, i) => (!q || (b.k + " " + b.s).toLowerCase().includes(q)) && (
      <div className="card" key={i} style={{ margin: 0 }}>
        <div className="row" style={{ flexWrap: "nowrap", gap: 14 }}><span className="bl" style={css({ "--b": b.c, width: 64, height: 64, borderRadius: 18, fontSize: 16 })}>{b.s}</span><div style={{ minWidth: 0 }}><b style={{ overflowWrap: "anywhere", textTransform: "capitalize" }}>{b.k || "New bank"}</b><div className="mut">Savings ···· 1234</div></div></div>
        <label>Match text</label><input value={b.k} onChange={(e) => edit((s) => { s.banks[i].k = e.target.value.toLowerCase(); })} placeholder="e.g. hdfc" />
        <div className="row" style={{ gap: 10, flexWrap: "nowrap", alignItems: "flex-end" }}><div style={{ flex: 1, minWidth: 0 }}><label>Short name</label><input value={b.s} maxLength={6} onChange={(e) => edit((s) => { s.banks[i].s = e.target.value; })} placeholder="HDFC" /></div><div><label>Colour</label><input type="color" value={b.c} onChange={(e) => edit((s) => { s.banks[i].c = e.target.value; })} style={{ height: 40, width: 60, padding: 2 }} /></div></div>
        <div className="swc">{SW.map((h) => <button type="button" key={h} className="swb" style={{ background: h }} aria-label={"Colour " + h} onClick={() => edit((s) => { s.banks[i].c = h; })} />)}</div>
        <div style={{ textAlign: "right" }}><button className="btn g sm" onClick={() => edit((s) => { s.banks.splice(i, 1); })}>Delete</button></div>
      </div>
    ))}</div>
  </>;
}

/* ---------- Payments ---------- */
function PaySettings({ d, edit }: { d: SiteConfig; edit: (f: (s: SiteConfig) => void) => void }) {
  return <div className="card"><h2><Icon n="cash" />Payment settings</h2><p className="mut small" style={{ marginTop: -6 }}>Users pay the plan amount to this UPI ID, then send the transaction ID and a screenshot. You check it in your bank or UPI app, then approve it. Set each plan&apos;s amount in the Plans tab.</p>
    <label>UPI ID</label><input value={d.pay.upi} onChange={(e) => edit((s) => { s.pay.upi = e.target.value.trim(); })} placeholder="e.g. yourshop@okhdfcbank" />
    <label>Payee name shown in the UPI app</label><input value={d.pay.name} onChange={(e) => edit((s) => { s.pay.name = e.target.value; })} placeholder="e.g. L R Technology Services" />
    <label>Note shown to users (optional)</label><input value={d.pay.note} onChange={(e) => edit((s) => { s.pay.note = e.target.value; })} placeholder="e.g. Keep the payment screenshot until your plan is active" />
  </div>;
}
function Payments({ D, act, show, settings }: { D: AData; act: (id: string, a: "approve" | "reject") => void; show: (r: PRow, u: AUser) => void; settings: React.ReactNode }) {
  const [pf, setPf] = useState<"wait" | "ok" | "rej" | "all">("wait"), [q, setQ] = useState("");
  const rows = useMemo(() => payRows(D), [D]), U = new Map(D.users.map((u) => [u.id, u]));
  const ok = rows.filter((r) => r.s === "ok"), wt = rows.filter((r) => r.s === "wait"), rj = rows.filter((r) => r.s === "rej"), sum = (a: PRow[]) => a.reduce((s, x) => s + (+x.amt || 0), 0);
  const mo = lastMonths(6), tot = sum(ok), by: Record<string, number> = {}; ok.forEach((r) => { by[r.plan] = (by[r.plan] || 0) + r.amt; });
  const used: Record<string, number> = {}; rows.forEach((r) => { used[r.utr] = (used[r.utr] || 0) + 1; });
  const list = rows.filter((r) => (pf === "all" || r.s === pf) && (!q || [U.get(r.u)?.name, U.get(r.u)?.email, U.get(r.u)?.mobile, r.utr, planName(D.site, r.plan)].some((x) => (x || "").toLowerCase().includes(q.toLowerCase())))).sort((a, b) => (b.at || b.sub) - (a.at || a.sub));
  const ST = { wait: ["Waiting for verification", "#B7791F"], ok: ["Approved", "#067A55"], rej: ["Rejected", "#E5484D"] } as const;
  return <>
    <div className="kpis">
      <Kp ic="calendar" c="#B7791F" l="Waiting" v={wt.length} s={wt.length ? R(sum(wt)) + " to check" : "nothing waiting"} />
      <Kp ic="cash" c="#067A55" l="This month" v={R(sum(ok.filter((r) => r.at && inMonth(r.at, mo[5]))))} s="revenue" />
      <Kp ic="trend" c="#087F5B" l="Total revenue" v={R(tot)} s={ok.length + " approved payments"} />
      <Kp ic="check" c="#0E9F8E" l="Average" v={ok.length ? R(tot / ok.length) : "₹0"} s="per approved payment" />
      <Kp ic="x" c="#E5484D" l="Rejected" v={rj.length} s="could not be verified" />
    </div>
    <div className="g2">
      <div className="card"><h2><Icon n="chart" />Revenue, last 6 months</h2><Bars money data={mo.map((m) => ({ l: m.l, v: sum(ok.filter((r) => r.at && inMonth(r.at, m))) }))} /></div>
      <div className="card"><h2><Icon n="pie" />Revenue by plan</h2>{Object.keys(by).length ? Object.entries(by).sort((a, b) => b[1] - a[1]).map(([p, v]) => <div key={p} style={{ margin: "10px 0" }}><div className="row sp"><Badge c={planColor(D.site, p)}>{planName(D.site, p)}</Badge><b>{R(v)}</b></div><div className="bar" style={{ marginTop: 6 }}><i style={{ width: Math.round((v / (tot || 1)) * 100) + "%" }} /></div></div>) : <p className="mut">No approved payments yet.</p>}</div>
    </div>
    <div className="card"><div className="row sp" style={{ gap: 10 }}><div className="swn" style={{ margin: 0 }}>{([["wait", "Waiting", wt.length], ["ok", "Approved", ok.length], ["rej", "Rejected", rj.length], ["all", "All", rows.length]] as const).map(([k, l, n]) => <button key={k} className={pf === k ? "on" : ""} onClick={() => setPf(k)}>{l}<small>{n}</small></button>)}</div><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, mobile or reference" style={{ maxWidth: 320 }} /></div></div>
    {list.length ? list.map((r, i) => {
      const co = r.u.startsWith("co:") ? D.companies.find((c) => "co:" + c.id === r.u) : undefined;
      const u = U.get(r.u) || ({ id: r.u, name: co ? co.name + " (company)" : "User", email: co?.email || "", mobile: "" } as AUser), st = ST[r.s];
      return (
        <div className="card" key={r.u + r.sub + i} style={{ borderLeft: `4px solid ${st[1]}` }}>
          <div className="row" style={{ gap: 14, flexWrap: "nowrap", alignItems: "flex-start" }}>
            <Av u={u} z={52} />
            <div style={{ flex: 1, minWidth: 0 }}><div className="row sp" style={{ gap: 8 }}><b style={{ fontSize: 16 }}>{u.name}</b><span className="row" style={{ gap: 6 }}>{r.by === "Razorpay" && <Badge c="#1F5FA8">Razorpay</Badge>}{co && <Badge c="#8B5CF6">Company plan</Badge>}<Badge c={st[1]}>{st[0]}</Badge></span></div>
              <div style={{ display: "grid", gap: 6, marginTop: 6 }}>{u.email && <a className="ucl" href={"mailto:" + u.email}><Icon n="mail" s={16} /><span>{u.email}</span></a>}{u.mobile && <a className="ucl" href={"tel:" + u.mobile}><Icon n="phone" s={16} /><span>{fmtPh(u.mobile)}</span></a>}</div></div>
            {r.shot && <img src={r.shot} alt="Payment screenshot. Tap to enlarge." title="Tap to enlarge" onClick={() => show(r, u)} style={{ width: 64, height: 88, objectFit: "cover", borderRadius: 10, border: "1px solid var(--ln)", cursor: "zoom-in", flex: "none" }} />}
          </div>
          <div className="pmeta">
            <div><small>Plan</small>{r.s === "wait" ? <>{planName(D.site, r.from || "free")} → <b>{planName(D.site, r.plan)}</b></> : <b>{planName(D.site, r.plan)}</b>}</div>
            <div><small>Amount</small><b>{R(r.amt)}</b> <span className="mut">{r.per === "company" ? "company plan" : r.per === "once" ? "one time" : "per " + r.per}</span></div>
            <div><small>{r.by === "Razorpay" ? "Razorpay payment ID" : co ? "Invoice / reference" : "UPI reference"}</small><b>{r.utr}</b>{used[r.utr] > 1 && <> <Badge c="#E5484D">Used before</Badge></>}</div>
            <div><small>Submitted</small>{fullDate(r.sub)}<div className="mut">{ago(r.sub)}</div></div>
            {r.s === "ok" && <><div><small>Approved on</small>{fullDate(r.at)}<div className="mut">by {r.by || "Super admin"}</div></div><div><small>Plan valid until</small>{r.until ? dFmt(r.until) : r.per === "once" ? "No expiry" : "—"}</div></>}
            {r.s === "rej" && <><div><small>Rejected on</small>{fullDate(r.at)}</div><div><small>Reason</small>{r.why || "Not given"}</div></>}
          </div>
          {r.s === "wait" && <div className="row" style={{ gap: 8, marginTop: 12 }}><button className="btn" onClick={() => act(r.u, "approve")}><Icon n="check" s={16} />Approve</button><button className="btn g" onClick={() => act(r.u, "reject")}>Reject</button><span className="mut small">Check the amount and reference in your bank or UPI app first.</span></div>}
        </div>
      );
    }) : <div className="card"><p className="mut" style={{ margin: 0 }}>{pf === "wait" ? "No payments are waiting. New payments appear here with the screenshot and an Approve button." : "Nothing to show."}</p></div>}
    {settings}
  </>;
}

/* ---------- Activity ---------- */
const LIC: Record<string, [IconName, string]> = { plan: ["star", "#087F5B"], approve: ["check", "#067A55"], delete: ["x", "#E5484D"], suspend: ["lock", "#E5484D"], reactivate: ["check", "#067A55"], publish: ["grid", "#0E9F8E"], payment: ["cash", "#067A55"], paysub: ["cash", "#B7791F"], signup: ["users", "#8B5CF6"], reset: ["key", "#B7791F"], password: ["key", "#1F5FA8"] };
function Activity({ log }: { log: ALog[] }) {
  return <div className="card"><h2><Icon n="list" />Admin activity</h2>{log.length ? log.slice(0, 100).map((x, i) => { const [ic, c] = LIC[x.a] || ["list", "#64748B"]; return <div className="tx" key={i}><span className="ch sm" style={css({ "--c": c })}><Icon n={ic} s={16} /></span><div className="grow"><b>{x.m}</b><div className="mut">{x.by} · {ago(x.t)}</div></div></div>; }) : <p className="mut">No admin actions yet. Sign-ups, plan changes, approvals, payments, suspensions, deletions and website publishes appear here.</p>}</div>;
}

/* ---------- change password (Super admin and users) ---------- */
export function ChangePassword({ onClose, done }: { onClose: () => void; done: () => void }) {
  const [cur, setCur] = useState(""), [nx, setNx] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg("");
    try { await api("/api/auth/password", "POST", { current: cur, next: nx }); done(); } catch (er) { setMsg((er as Error).message); setBusy(false); }
  };
  return (
    <Dialog title="Change password" onClose={onClose}>
      <form onSubmit={go}>
        <label htmlFor="cpw">Current password</label><input id="cpw" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" required />
        <label htmlFor="npw">New password (8 or more characters)</label><input id="npw" type="password" value={nx} onChange={(e) => setNx(e.target.value)} autoComplete="new-password" minLength={8} required />
        <div className="small exp" role="alert" style={{ minHeight: 18, margin: "8px 0" }}>{msg}</div>
        <button className="btn" disabled={busy}><Icon n="check" s={16} />{busy ? "Saving…" : "Change password"}</button>
        <p className="small mut">Other devices are signed out.</p>
      </form>
    </Dialog>
  );
}
export type { APay };

/* ---------- Companies: a paid plan for every member ---------- */
const VALID: [string, string][] = [["1", "1 month"], ["3", "3 months"], ["6", "6 months"], ["12", "1 year"], ["date", "Until a date"], ["none", "No end date"]];
function Companies({ D, act }: { D: AData; act: (id: string | null, b: Record<string, unknown> | "delete", m: string) => Promise<boolean> }) {
  const S = D.site, [nf, setNf] = useState({ name: "", email: "", note: "" }), [q, setQ] = useState("");
  const active = (c: ACompany) => c.plan !== "free" && (!c.until || c.until > Date.now());
  const list = D.companies.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()));
  return <>
    <div className="kpis">
      <Kp ic="briefcase" c="#1F5FA8" l="Companies" v={D.companies.length} s="business accounts" />
      <Kp ic="users" c="#087F5B" l="Members covered" v={D.companies.filter(active).reduce((s, c) => s + c.members.length, 0)} s="users on a company plan" />
      <Kp ic="star" c="#8B5CF6" l="Paid company plans" v={D.companies.filter(active).length} s="active right now" />
      <Kp ic="cash" c="#067A55" l="Company revenue" v={R(D.companies.reduce((s, c) => s + c.hist.reduce((a, h) => a + h.amt, 0), 0))} s="recorded payments" />
    </div>
    <div className="card"><h2><Icon n="plus" />Add a company</h2>
      <p className="mut small" style={{ marginTop: -6 }}>Group users under a company, then apply a paid plan to all of them at once. While the company plan is active it replaces each member&apos;s own plan; when it ends they go back to their own plan.</p>
      <div className="row" style={{ gap: 8, alignItems: "flex-end" }}>
        <div style={{ flex: "2 1 220px" }}><label>Company name</label><input value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} placeholder="e.g. Mehta Traders Pvt Ltd" maxLength={80} /></div>
        <div style={{ flex: "2 1 200px" }}><label>Billing email (optional)</label><input type="email" value={nf.email} onChange={(e) => setNf({ ...nf, email: e.target.value })} /></div>
        <div style={{ flex: "2 1 200px" }}><label>Note (optional)</label><input value={nf.note} onChange={(e) => setNf({ ...nf, note: e.target.value })} placeholder="e.g. GSTIN, contact person" maxLength={300} /></div>
        <button className="btn" onClick={async () => { if (nf.name.trim().length < 2) return; if (await act(null, nf, "Company created: " + nf.name.trim())) setNf({ name: "", email: "", note: "" }); }}><Icon n="plus" s={16} />Add company</button>
      </div>
    </div>
    {D.companies.length > 3 && <div className="card"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search companies" style={{ maxWidth: 320 }} /></div>}
    {list.length ? <div className="edg">{list.map((c) => <CompanyCard key={c.id} c={c} D={D} act={act} on={active(c)} />)}</div>
      : <div className="card empty"><Icon n="briefcase" s={30} /><p>{D.companies.length ? "No company matches." : "No companies yet. Add one above."}</p></div>}
    <p className="mut small"><Icon n="lock" s={13} /> {S.plans.length} plans available. Company members keep their own private ledgers: the company and the Super admin cannot open them.</p>
  </>;
}
function CompanyCard({ c, D, act, on }: { c: ACompany; D: AData; act: (id: string | null, b: Record<string, unknown> | "delete", m: string) => Promise<boolean>; on: boolean }) {
  const S = D.site, [add, setAdd] = useState(""), [ap, setAp] = useState({ plan: c.plan === "free" ? S.plans.find((p) => p.id !== "free")?.id || "free" : c.plan, valid: "12", date: "", amt: "", ref: "" }), [del, setDel] = useState(false);
  const mem = c.members.map((id) => D.users.find((u) => u.id === id)).filter((u): u is AUser => !!u);
  const others = D.users.filter((u) => !c.members.includes(u.id));
  const apply = () => {
    let until: number | null = null;
    if (ap.valid === "date") { if (!ap.date) return; until = new Date(ap.date + "T23:59:59").getTime(); }
    else if (ap.valid !== "none") { const d = new Date(); d.setMonth(d.getMonth() + +ap.valid); until = d.getTime(); }
    act(c.id, { apply: { plan: ap.plan, until, amt: Math.max(0, Math.round(+ap.amt || 0)), ref: ap.ref.trim() } }, `${c.name}: ${planName(S, ap.plan)} plan applied`);
  };
  return (
    <div className="card" style={{ margin: 0, borderTop: `4px solid ${on ? planColor(S, c.plan) : "#94a3b8"}` }}>
      <div className="row" style={{ gap: 12, flexWrap: "nowrap" }}>
        <span className="gi" style={css({ "--c": "#1F5FA8", width: 46, height: 46 })}><Icon n="briefcase" s={22} /></span>
        <div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 16, overflowWrap: "anywhere" }}>{c.name}</b>
          <div className="row" style={{ gap: 6, marginTop: 4 }}><Badge c={on ? planColor(S, c.plan) : "#64748B"}>{on ? planName(S, c.plan) : c.plan !== "free" ? planName(S, c.plan) + " · ended" : "No paid plan"}</Badge>{on && <span className="mut small">{c.until ? "until " + dFmt(c.until) : "no end date"}</span>}</div>
        </div>
      </div>
      {(c.email || c.note) && <div style={{ display: "grid", gap: 6, marginTop: 10 }}>{c.email && <a className="ucl" href={"mailto:" + c.email}><Icon n="mail" s={16} /><span>{c.email}</span></a>}{c.note && <div className="ucl no"><Icon n="list" s={16} /><span>{c.note}</span></div>}</div>}
      <label>Members ({mem.length})</label>
      {mem.length ? mem.map((u) => <div className="tx" key={u.id} style={{ padding: "6px 0" }}><Av u={u} z={30} /><div className="grow"><b style={{ fontSize: 14 }}>{u.name}</b><div className="mut small">{u.email || fmtPh(u.mobile)}</div></div><button className="ib" aria-label={"Remove " + u.name} title="Remove from company" onClick={() => act(c.id, { remove: u.id }, `${u.name} removed from ${c.name}`)}><Icon n="x" s={15} /></button></div>) : <p className="mut small" style={{ margin: 0 }}>No members yet.</p>}
      <div className="row" style={{ gap: 8, flexWrap: "nowrap", marginTop: 8 }}>
        <select value={add} onChange={(e) => setAdd(e.target.value)} style={{ flex: 1, minWidth: 0 }} aria-label="Add a member"><option value="">Add a user…</option>{others.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.email || fmtPh(u.mobile)}{u.co ? ` (in ${u.co.name})` : ""}</option>)}</select>
        <button className="btn sm" disabled={!add} onClick={async () => { const u = D.users.find((x) => x.id === add); if (await act(c.id, { add }, `${u?.name} added to ${c.name}`)) setAdd(""); }}>Add</button>
      </div>
      <div className="coap">
        <b><Icon n="star" s={15} /> Apply a paid plan</b>
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <div style={{ flex: 1, minWidth: 0 }}><label>Plan</label><select value={ap.plan} onChange={(e) => setAp({ ...ap, plan: e.target.value })}>{S.plans.map((p) => <option key={p.id} value={p.id}>{p.n}{p.amt ? ` (${priceTxt(p)})` : ""}</option>)}</select></div>
          <div style={{ flex: 1, minWidth: 0 }}><label>Valid for</label><select value={ap.valid} onChange={(e) => setAp({ ...ap, valid: e.target.value })}>{VALID.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        </div>
        {ap.valid === "date" && <><label>End date</label><input type="date" value={ap.date} min={new Date(Date.now() + 864e5).toISOString().slice(0, 10)} onChange={(e) => setAp({ ...ap, date: e.target.value })} /></>}
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <div style={{ flex: 1, minWidth: 0 }}><label>Amount received ₹</label><input type="number" min={0} inputMode="decimal" value={ap.amt} onChange={(e) => setAp({ ...ap, amt: e.target.value })} placeholder="0 if free" /></div>
          <div style={{ flex: 1, minWidth: 0 }}><label>Invoice / reference</label><input value={ap.ref} onChange={(e) => setAp({ ...ap, ref: e.target.value })} maxLength={40} placeholder="e.g. INV-2026-031" /></div>
        </div>
        <button className="btn block" style={{ marginTop: 10 }} onClick={apply}><Icon n="check" s={16} />Apply to {mem.length} member{mem.length === 1 ? "" : "s"}</button>
        {on && <button className="btn g sm block" style={{ marginTop: 6 }} onClick={() => act(c.id, { apply: { plan: "free", until: null, amt: 0, ref: "" } }, `${c.name}: company plan ended`)}>End the company plan now</button>}
      </div>
      {c.hist.length > 0 && <details style={{ marginTop: 10 }}><summary className="small" style={{ cursor: "pointer", fontWeight: 700 }}>Plan history ({c.hist.length})</summary>{c.hist.slice().reverse().map((h, i) => <div className="tx" key={i}><div className="grow"><b style={{ fontSize: 13.5 }}>{planName(S, h.plan)}{h.amt ? " · " + R(h.amt) : ""}</b><div className="mut small">{dFmt(h.t)}{h.until ? " → " + dFmt(h.until) : ""}{h.ref ? " · " + h.ref : ""} · {h.by}</div></div></div>)}</details>}
      <div style={{ textAlign: "right", marginTop: 10 }}>{del ? <span className="row" style={{ gap: 6, justifyContent: "flex-end" }}><span className="small">Delete {c.name}? Members keep their accounts.</span><button className="btn g sm" onClick={() => setDel(false)}>Cancel</button><button className="btn danger sm" onClick={() => act(c.id, "delete", "Company deleted: " + c.name)}>Delete</button></span> : <button className="btn g sm" onClick={() => setDel(true)}>Delete company</button>}</div>
    </div>
  );
}

/* ---------- Razorpay: Key ID, encrypted Key Secret and webhook secret ---------- */
function RzpSettings({ r, save }: { r: ARzp; save: (b: Record<string, unknown>) => Promise<boolean> }) {
  const [f, setF] = useState({ keyId: r.keyId, secret: "", webhook: "", on: r.on || !r.keyId }), [busy, setBusy] = useState(false), [rm, setRm] = useState(false);
  const hook = typeof location !== "undefined" ? location.origin + "/api/rzp/webhook" : "/api/rzp/webhook";
  const go = async (b: Record<string, unknown>) => { setBusy(true); if (await save(b)) setF((x) => ({ ...x, secret: "", webhook: "" })); setBusy(false); setRm(false); };
  return (
    <div className="card" style={{ marginTop: 12, borderColor: r.on ? "#1F5FA8" : undefined }}>
      <div className="row sp"><h2 style={{ margin: 0 }}><Icon n="shield" />Razorpay online payments</h2><Badge c={r.on && r.hasSecret ? "#067A55" : "#64748B"}>{r.on && r.hasSecret ? (r.keyId.startsWith("rzp_live_") ? "Live" : "Test mode") : "Off"}</Badge></div>
      <p className="mut small">Users pay by card, UPI, net banking or wallet through Razorpay Checkout. The payment is verified on the server with your Key Secret and the plan switches automatically, with no screenshot to check. Get the keys in the Razorpay Dashboard → Account &amp; Settings → API Keys.</p>
      <label>Key ID</label><input value={f.keyId} onChange={(e) => setF({ ...f, keyId: e.target.value.trim() })} placeholder="rzp_live_XXXXXXXXXXXXXX" autoComplete="off" spellCheck={false} />
      <label>Key Secret</label><input type="password" value={f.secret} onChange={(e) => setF({ ...f, secret: e.target.value.trim() })} placeholder={r.hasSecret ? `Saved and encrypted (ends in ${r.last4}). Leave empty to keep it.` : "Paste the Key Secret"} autoComplete="new-password" spellCheck={false} />
      <div className="mut small"><Icon n="lock" s={12} /> Encrypted with AES-256-GCM before it is stored. It is never shown again or sent to any browser.</div>
      <label>Webhook secret (recommended)</label><input type="password" value={f.webhook} onChange={(e) => setF({ ...f, webhook: e.target.value.trim() })} placeholder={r.hasWebhook ? "Saved and encrypted. Leave empty to keep it." : "The secret you choose when adding the webhook"} autoComplete="new-password" spellCheck={false} />
      <div className="mut small">In Razorpay → Webhooks, add <b style={{ userSelect: "all" }}>{hook}</b> with the events <b>payment.captured</b> and <b>order.paid</b>. Then a plan switches even if the user closes the page right after paying.</div>
      <label className="chk"><input type="checkbox" checked={f.on} onChange={(e) => setF({ ...f, on: e.target.checked })} />Show &quot;Pay online&quot; to users</label>
      <div className="row" style={{ gap: 8, marginTop: 6 }}>
        <button className="btn" disabled={busy || !f.keyId} onClick={() => go({ keyId: f.keyId, secret: f.secret, webhook: f.webhook, on: f.on })}><Icon n="check" s={16} />{busy ? "Checking with Razorpay…" : "Save Razorpay settings"}</button>
        {r.keyId && (rm ? <><button className="btn danger sm" onClick={() => go({ clear: true })}>Yes, remove keys</button><button className="btn g sm" onClick={() => setRm(false)}>Cancel</button></> : <button className="btn g sm" onClick={() => setRm(true)}>Remove keys</button>)}
      </div>
      <p className="mut small" style={{ marginBottom: 0 }}>Saving checks the keys with Razorpay first. Use rzp_test_ keys to try it without real money. Each plan&apos;s price is set in the Plans tab.</p>
    </div>
  );
}
