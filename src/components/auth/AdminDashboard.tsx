"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "../Icon";
import { LrCredit, Wordmark } from "../Brand";
import { ThemeButton } from "../site/SiteHeader";
import { Dialog } from "../app/ui";

interface U { id: string; name: string; email: string; mobile: string; joined: number; last?: number; status: "active" | "suspended" }

const d8 = (t?: number) => (t ? new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
const ago = (t?: number) => {
  if (!t) return "Never";
  const m = Math.floor((Date.now() - t) / 6e4);
  return m < 1 ? "Just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`;
};
async function api(url: string, method = "GET", body?: unknown) {
  const r = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { location.href = "/login"; throw new Error("Please log in again."); }
  if (!r.ok) throw new Error(d.error || "Something went wrong.");
  return d;
}
const tempPw = () => {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = crypto.getRandomValues(new Uint32Array(10));
  return Array.from(b, (x) => a[x % a.length]).join("");
};

export default function AdminDashboard({ name, email }: { name: string; email: string }) {
  const [users, setUsers] = useState<U[] | null>(null), [err, setErr] = useState(""), [q, setQ] = useState(""), [flt, setFlt] = useState<"all" | "active" | "suspended">("all");
  const [toast, setToast] = useState(""), [temp, setTemp] = useState<{ u: U; pw: string } | null>(null), [del, setDel] = useState<U | null>(null), [pwOpen, setPwOpen] = useState(false);

  const load = useCallback(() => api("/api/admin/users").then((d) => setUsers(d.users)).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const say = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2600); };

  const k = useMemo(() => {
    const u = users || [], now = Date.now(), m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
    const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(m0); d.setMonth(d.getMonth() - 5 + i); return d; });
    const counts = months.map((d, i) => u.filter((x) => x.joined >= +d && (i === 5 || x.joined < +months[i + 1])).length);
    return {
      total: u.length, active7: u.filter((x) => x.last && now - x.last < 7 * 864e5).length,
      newM: u.filter((x) => x.joined >= +m0).length, susp: u.filter((x) => x.status === "suspended").length,
      months: months.map((d, i) => ({ l: d.toLocaleDateString("en-IN", { month: "short" }), n: counts[i] })), max: Math.max(1, ...counts),
    };
  }, [users]);

  const list = (users || []).filter((u) => (flt === "all" || u.status === flt) && (!q || `${u.name} ${u.email} ${u.mobile}`.toLowerCase().includes(q.toLowerCase())));

  const patch = async (u: U, body: object, msg: string) => {
    try { const d = await api(`/api/admin/users/${u.id}`, "PATCH", body); setUsers((x) => x!.map((y) => (y.id === u.id ? d.user : y))); say(msg); return true; } catch (e) { say((e as Error).message); return false; }
  };
  const setTempPw = async (u: U) => { const pw = tempPw(); if (await patch(u, { password: pw }, "Temporary password set")) setTemp({ u, pw }); };
  const remove = async (u: U) => {
    try { await api(`/api/admin/users/${u.id}`, "DELETE"); setUsers((x) => x!.filter((y) => y.id !== u.id)); setDel(null); say("Account deleted"); } catch (e) { say((e as Error).message); }
  };
  const logout = async () => { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/login"; };

  return (
    <div className="adm">
      <header className="appbar adm-bar">
        <Link href="/" style={{ textDecoration: "none" }}><Wordmark size={38} /></Link>
        <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
          <span className="pill" style={{ "--c": "#8B5CF6" } as React.CSSProperties}><Icon n="shield" s={13} />Super admin</span>
          <button className="btn g sm" onClick={() => setPwOpen(true)}><Icon n="key" s={15} /><span className="hide-sm">Password</span></button>
          <ThemeButton />
          <button className="btn g sm" onClick={logout}><Icon n="logout" s={15} /><span className="hide-sm">Log out</span></button>
        </div>
      </header>
      <main className="adm-main">
        <div className="hx" style={{ marginBottom: 16 }}>
          <div>
            <div className="sub">Signed in as {name} · {email}</div>
            <div className="big" style={{ fontSize: 28 }}>User accounts</div>
            <div className="sub" style={{ marginTop: 6 }}><Icon n="lock" s={13} /> Sign-up details only. Users&apos; ledgers are private and are never shown here.</div>
          </div>
        </div>
        {err && <div className="note">{err}</div>}
        <div className="kpis">
          {([["users", "#087F5B", "Total users", k.total, "All accounts"], ["zap", "#3B82F6", "Active this week", k.active7, "Logged in within 7 days"], ["plus", "#B7791F", "New this month", k.newM, "Joined since the 1st"], ["lock", "#E5484D", "Suspended", k.susp, "Cannot log in"]] as const).map(([ic, c, t, v, s]) => (
            <div className="kp" key={t}><div className="t"><span className="ch sm" style={{ "--c": c } as React.CSSProperties}><Icon n={ic} s={15} /></span>{t}</div><div className="v">{users ? v : "…"}</div><div className="s">{s}</div></div>
          ))}
        </div>
        <div className="g2">
          <div className="card">
            <h2><Icon n="chart" />Sign-ups, last 6 months</h2>
            <div className="chart-bars" role="img" aria-label={k.months.map((m) => `${m.l}: ${m.n}`).join(", ")}>
              {k.months.map((m) => <div className="m" key={m.l}><b style={{ color: "var(--ink)" }}>{m.n}</b><div className="pair"><i className="a" style={{ height: `${(m.n / k.max) * 100}%`, width: "60%", maxWidth: 34 }} /></div>{m.l}</div>)}
            </div>
          </div>
          <div className="card">
            <h2><Icon n="shield" />How to help a user</h2>
            <ul className="adm-help">
              <li><b>Forgot password:</b> press <Icon n="key" s={14} /> to make a temporary password, then send it to them. They can change it in Settings.</li>
              <li><b>Suspend:</b> blocks login and ends their sessions. Their ledger is kept.</li>
              <li><b>Delete:</b> removes the account and its ledger for good.</li>
            </ul>
          </div>
        </div>
        <div className="card" style={{ marginTop: 16 }}>
          <div className="row sp" style={{ gap: 10, marginBottom: 10 }}>
            <h2 style={{ margin: 0 }}><Icon n="users" />Users <span className="mut" style={{ fontWeight: 600 }}>({list.length})</span></h2>
            <div className="row" style={{ gap: 8 }}>
              <div style={{ position: "relative", minWidth: 220 }}><span style={{ position: "absolute", left: 10, top: 10, color: "var(--mut)" }}><Icon n="search" s={16} /></span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, mobile" style={{ paddingLeft: 34 }} aria-label="Search users" /></div>
              <div className="seg">{(["all", "active", "suspended"] as const).map((f) => <button key={f} className={flt === f ? "on" : ""} onClick={() => setFlt(f)}>{f[0].toUpperCase() + f.slice(1)}</button>)}</div>
            </div>
          </div>
          {!users ? <p className="mut">Loading…</p> : !list.length ? <div className="empty"><Icon n="users" s={30} /><p>{users.length ? "No user matches your search." : "No users yet. They appear here when they create an account."}</p></div> : (
            <div style={{ overflowX: "auto" }}>
              <table className="t">
                <thead><tr><th>User</th><th>Mobile</th><th>Joined</th><th>Last login</th><th>Status</th><th className="r">Actions</th></tr></thead>
                <tbody>{list.map((u) => (
                  <tr key={u.id}>
                    <td><b>{u.name}</b><div className="mut small">{u.email}</div></td>
                    <td>{u.mobile || <span className="mut">—</span>}</td>
                    <td>{d8(u.joined)}</td>
                    <td>{ago(u.last)}</td>
                    <td><span className="pill" style={{ "--c": u.status === "active" ? "#087F5B" : "#E5484D" } as React.CSSProperties}>{u.status === "active" ? "Active" : "Suspended"}</span></td>
                    <td className="r"><div className="row" style={{ gap: 6, justifyContent: "flex-end", flexWrap: "nowrap" }}>
                      <button className="ib" title="Set a temporary password" aria-label={`Set a temporary password for ${u.name}`} onClick={() => setTempPw(u)}><Icon n="key" s={16} /></button>
                      <button className="btn g sm" onClick={() => patch(u, { status: u.status === "active" ? "suspended" : "active" }, u.status === "active" ? "Account suspended" : "Account reactivated")}>{u.status === "active" ? "Suspend" : "Reactivate"}</button>
                      <button className="ib" title="Delete account" aria-label={`Delete ${u.name}`} onClick={() => setDel(u)} style={{ color: "var(--exp)" }}><Icon n="trash" s={16} /></button>
                    </div></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
        <footer style={{ padding: "30px 0 10px" }}><LrCredit /></footer>
      </main>
      {temp && (
        <Dialog title="Temporary password" onClose={() => setTemp(null)}>
          <p>Send this to <b>{temp.u.name}</b> ({temp.u.mobile || temp.u.email}). It replaces their old password and signs them out everywhere.</p>
          <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}><input readOnly value={temp.pw} style={{ fontFamily: "monospace", fontSize: 18 }} onFocus={(e) => e.target.select()} /><button className="btn" onClick={() => navigator.clipboard?.writeText(temp.pw).then(() => say("Copied"))}>Copy</button></div>
          <p className="small mut">This is shown only once. Ask them to change it in Settings → Profile after logging in.</p>
        </Dialog>
      )}
      {del && (
        <Dialog title="Delete this account?" onClose={() => setDel(null)}>
          <p><b>{del.name}</b> ({del.email}) and their whole ledger will be deleted. This cannot be undone.</p>
          <div className="row" style={{ gap: 8, justifyContent: "flex-end" }}><button className="btn g" onClick={() => setDel(null)}>Cancel</button><button className="btn" style={{ background: "var(--exp)" }} onClick={() => remove(del)}><Icon n="trash" s={16} />Delete for good</button></div>
        </Dialog>
      )}
      {pwOpen && <ChangePassword onClose={() => setPwOpen(false)} done={() => { setPwOpen(false); say("Password changed"); }} />}
      {toast && <div className="toast" role="status"><Icon n="check" s={18} />{toast}</div>}
    </div>
  );
}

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
