"use client";
import { useState } from "react";
import Icon, { type IconName } from "../Icon";
import { type Ledger, IC, EC, blank, download, today } from "@/lib/ledger";
import { makeBackup, readBackup } from "@/lib/backup";
import { type Ctx } from "./ui";
import { ChangePassword } from "../auth/AdminDashboard";
import PlanTab, { readImage } from "./Plan";
import { planName } from "@/lib/site";

const TABS: [string, string, IconName][] = [["profile", "Profile", "user"], ["plan", "Plan", "star"], ["prefs", "Preferences", "settings"], ["data", "Data & backup", "shield"], ["privacy", "Privacy", "lock"]];

export default function Settings({ c, sub, setSub, onRestore, onReset }: { c: Ctx; sub: string; setSub: (s: string) => void; onRestore: (L: Ledger) => void; onReset: () => void }) {
  const { L, set } = c, p = L.profile;
  const tab = TABS.some((t) => t[0] === sub) ? sub : "profile";
  const prof = (k: keyof typeof p) => (e: React.FocusEvent<HTMLInputElement>) => {
    const v = e.target.value.trim();
    if (v === (p[k] || "")) return;
    set((x) => ({ ...x, profile: { ...x.profile, [k]: v } }), "Saved");
    // Name and mobile also update the account the Super admin sees.
    if ((k === "name" || k === "mobile") && c.me && !L.demo && v) fetch("/api/me/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ [k]: v }) }).then(async (r) => { const d = await r.json(); if (r.ok) c.setMe({ ...c.me!, ...d.user }); else c.toast(d.error || "Could not update your account"); }).catch(() => {});
  };
  const photo = async (file?: File | null) => {
    try {
      const ph = file ? await readImage(file, 200, 60000) : "";
      if (!L.demo && c.me) { const r = await fetch("/api/me/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ photo: ph }) }); const d = await r.json(); if (!r.ok) throw new Error(d.error); c.setMe({ ...c.me, ...d.user }); }
      else if (c.me) c.setMe({ ...c.me, photo: ph || undefined });
      c.toast(ph ? "Photo saved" : "Photo removed");
    } catch (e) { c.toast((e as Error).message || "Could not use that image"); }
  };
  const [pwOpen, setPwOpen] = useState(false);
  const nm = p.name || "Your name", ini = nm.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="page">
      <div className="hx" style={{ alignItems: "center" }}>
        <div className="row" style={{ gap: 14, flexWrap: "nowrap" }}><span className="av" style={{ width: 58, height: 58, fontSize: 20, background: "rgba(255,255,255,.22)", color: "#fff", overflow: "hidden" }}>{c.me?.photo ? <img alt="" src={c.me.photo} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : ini}</span><div><div className="big" style={{ fontSize: 26 }}>{nm}</div><div className="sub">{p.email || p.mobile || "Private ledger"}</div></div></div>
        <span className="row" style={{ gap: 6 }}>{L.demo && <span className="pill" style={{ "--c": "#fff", background: "rgba(255,255,255,.2)" } as React.CSSProperties}>Demo</span>}<button className="pill" style={{ "--c": "#fff", background: "rgba(255,255,255,.2)", border: 0, cursor: "pointer" } as React.CSSProperties} onClick={() => setSub("plan")}><Icon n="star" s={13} />{planName(c.site, c.plan)} plan</button></span>
      </div>
      <div className="seg" style={{ marginBottom: 14 }}>{TABS.map(([k, l, n]) => <button key={k} className={tab === k ? "on" : ""} onClick={() => setSub(k)}><Icon n={n} s={16} />{l}</button>)}</div>

      {tab === "plan" && <PlanTab c={c} />}
      {tab === "profile" && c.me && (
        <div className="card"><div className="row" style={{ gap: 16, flexWrap: "nowrap" }}>
          <span className="av" style={{ width: 72, height: 72, fontSize: 24, overflow: "hidden", flex: "none" }}>{c.me.photo ? <img alt="" src={c.me.photo} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : ini}</span>
          <div style={{ flex: 1, minWidth: 0 }}><h2 style={{ margin: "0 0 4px" }}><Icon n="user" />Profile photo</h2><div className="mut small">Shown on your profile and to the Super admin. Use a clear photo of your face.</div>
            <div className="row" style={{ marginTop: 8, gap: 8 }}><label className="btn sm" style={{ margin: 0, cursor: "pointer", color: "#fff" }}>{c.me.photo ? "Change photo" : "Upload photo"}<input type="file" accept="image/*" hidden onChange={(e) => photo(e.target.files?.[0])} /></label>{c.me.photo && <button className="btn g sm" onClick={() => photo(null)}>Remove</button>}</div></div>
        </div></div>
      )}
      {tab === "profile" && (
        <div className="card" key={"pr" + L.demo}>
          <h2><Icon n="user" />Personal details</h2>
          <p className="mut small" style={{ marginTop: -6 }}>Used on your reports. Saved privately in your account.</p>
          <div className="fg2">
            <div><label>Full name</label><input defaultValue={p.name} maxLength={60} onBlur={prof("name")} autoComplete="name" /></div>
            <div><label>Email</label><input type="email" defaultValue={p.email} onBlur={prof("email")} autoComplete="email" /></div>
            <div><label>Mobile</label><input type="tel" defaultValue={p.mobile} onBlur={prof("mobile")} autoComplete="tel" /></div>
            <div><label>City</label><input defaultValue={p.city} onBlur={prof("city")} /></div>
            <div><label>State</label><input defaultValue={p.state} onBlur={prof("state")} /></div>
          </div>
          {!L.demo && <div className="row" style={{ marginTop: 16, gap: 8 }}><button className="btn g" onClick={() => setPwOpen(true)}><Icon n="key" s={16} />Change password</button><button className="btn g" onClick={onReset}><Icon n="logout" s={16} />Log out</button></div>}
          {pwOpen && <ChangePassword onClose={() => setPwOpen(false)} done={() => { setPwOpen(false); c.toast("Password changed"); }} />}
        </div>
      )}
      {tab === "prefs" && <Prefs c={c} />}
      {tab === "data" && <Data c={c} onRestore={onRestore} onReset={onReset} />}
      {tab === "privacy" && (
        <>
          <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
            {([["cloud", "Private to your account", "Your ledger is saved in your account on Google Cloud (Mumbai region). Only you can open it, not even the Super admin."], ["lock", "Locked backups", "Backups are sealed with AES-256 and your passphrase."], ["shield", "No PIN, password or OTP", "True Ledger never asks for them. Never share them with anyone."]] as [IconName, string, string][]).map(([n, t, d]) => <div className="card" key={t}><span className="gi" style={{ "--c": "#087F5B", width: 44, height: 44 } as React.CSSProperties}><Icon n={n} s={22} /></span><h3 style={{ fontSize: 16, margin: "12px 0 4px" }}>{t}</h3><p className="mut small" style={{ margin: 0 }}>{d}</p></div>)}
          </div>
          <div className="note">Log in on any phone or computer to see the same ledger. A locked backup file from <b>Data &amp; backup</b> is still a good idea for your own records.</div>
        </>
      )}
    </div>
  );
}

function Prefs({ c }: { c: Ctx }) {
  const { L, set } = c, nt = L.prefs.nt;
  const [mem, setMem] = useState(""), [cat, setCat] = useState(""), [ck, setCk] = useState<"exp" | "inc">("exp");
  return (
    <>
      <div className="card">
        <h2><Icon n="settings" />Defaults</h2>
        <label>Default payment method</label>
        <select value={L.prefs.pay} onChange={(e) => set((x) => ({ ...x, prefs: { ...x.prefs, pay: e.target.value } }), "Saved")} style={{ maxWidth: 260 }}>{["UPI", "Cash", "Card", "Bank transfer"].map((o) => <option key={o}>{o}</option>)}</select>
        <h2 style={{ marginTop: 18 }}><Icon n="bell" />Reminders in the bell</h2>
        {([["emi", "EMI due dates"], ["bud", "Budget warnings"], ["p2p", "P2P due dates"], ["backup", "Backup reminders"]] as const).map(([k, l]) => <label className="chk" key={k}><input type="checkbox" checked={nt[k]} onChange={(e) => set((x) => ({ ...x, prefs: { ...x.prefs, nt: { ...x.prefs.nt, [k]: e.target.checked } } }))} />{l}</label>)}
      </div>
      {c.can("family") && (
      <div className="card">
        <h2><Icon n="users" />Family members</h2>
        <p className="mut small" style={{ marginTop: -6 }}>Add the people who share this ledger. When you add an expense you can choose who spent it.</p>
        <div className="chips" style={{ marginBottom: 10 }}>{L.members.map((m) => <button key={m} className="on" onClick={() => set((x) => ({ ...x, members: x.members.filter((y) => y !== m) }))} aria-label={"Remove " + m}>{m} ✕</button>)}{!L.members.length && <span className="mut small">No members yet.</span>}</div>
        <div className="row"><input value={mem} onChange={(e) => setMem(e.target.value)} maxLength={24} placeholder="Name, e.g. Priya" style={{ maxWidth: 260 }} /><button className="btn" onClick={() => { const v = mem.trim(); if (v && !L.members.includes(v)) set((x) => ({ ...x, members: [...x.members, v] }), "Member added"); setMem(""); }}>Add</button></div>
      </div>
      )}
      <div className="card">
        <h2><Icon n="grid" />My categories</h2>
        <div className="chips" style={{ marginBottom: 10 }}>{[...L.cx.exp.map((x) => ["exp", x]), ...L.cx.inc.map((x) => ["inc", x])].map(([k, x]) => <button key={k + x} className="on" onClick={() => set((y) => ({ ...y, cx: { ...y.cx, [k]: y.cx[k as "exp" | "inc"].filter((z) => z !== x) } }))}>{x} ✕</button>)}{!L.cx.exp.length && !L.cx.inc.length && <span className="mut small">You have not added your own categories.</span>}</div>
        <div className="row"><select value={ck} onChange={(e) => setCk(e.target.value as "exp" | "inc")} style={{ width: "auto" }}><option value="exp">Expense</option><option value="inc">Income</option></select><input value={cat} onChange={(e) => setCat(e.target.value)} maxLength={30} placeholder="e.g. Pets" style={{ maxWidth: 240 }} /><button className="btn" onClick={() => { const v = cat.trim(), all = [...IC, ...EC, ...L.cx.exp, ...L.cx.inc].map((x) => x.toLowerCase()); if (v && !all.includes(v.toLowerCase())) set((x) => ({ ...x, cx: { ...x.cx, [ck]: [...x.cx[ck], v] } }), "Category added"); setCat(""); }}>Add</button></div>
      </div>
    </>
  );
}

function Data({ c, onRestore, onReset }: { c: Ctx; onRestore: (L: Ledger) => void; onReset: () => void }) {
  const { L, set } = c;
  const [pw, setPw] = useState(""), [bm, setBm] = useState(""), [rpw, setRpw] = useState(""), [rm, setRm] = useState(""), [found, setFound] = useState<Ledger | null>(null), [file, setFile] = useState<File | null>(null), [clr, setClr] = useState("");
  const days = L.lastBackup ? Math.floor((Date.now() - +new Date(L.lastBackup)) / 864e5) : null;
  const backup = async () => {
    if (pw && pw.length < 8) return setBm("Use 8 or more characters, or leave it empty for an unlocked file.");
    try {
      const txt = await makeBackup(L, pw);
      download(`true-ledger-backup-${today()}.json`, txt, "application/json");
      if (!L.demo) set((x) => ({ ...x, lastBackup: today() }));
      setBm(pw ? "Locked backup saved. Keep the file and your passphrase safe." : "Backup saved. Tip: add a passphrase to lock it.");
    } catch { setBm("Could not create the backup."); }
  };
  const check = async () => {
    if (!file) return setRm("Choose your backup file first.");
    try { const d = await readBackup(await file.text(), rpw); setFound(d); setRm(`Backup found: ${d.acc.length} accounts and ${d.tx.length} entries. Press Restore to replace the ledger in your account.`); }
    catch (e) { setFound(null); setRm((e as Error).message); }
  };
  return (
    <>
      <div className="card">
        <div className="row sp"><h2 style={{ margin: 0 }}><Icon n="download" />Save a backup</h2><span className="pill" style={{ "--c": days === null ? "#E5484D" : days > 30 ? "#B7791F" : "#067A55" } as React.CSSProperties}>{days === null ? "No backup yet" : days <= 0 ? "Backed up today" : `Last backup ${days} day${days === 1 ? "" : "s"} ago`}</span></div>
        <p className="mut small">A backup file lets you move to a new phone or recover if this one is lost. Email it to yourself or keep it in Google Drive.</p>
        <label>Passphrase (recommended, 8+ characters)</label><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" style={{ maxWidth: 360 }} />
        <div className="row" style={{ marginTop: 12 }}><button className="btn" onClick={backup}><Icon n="download" s={16} />Download backup</button></div>
        <div className="small mut" role="status" style={{ marginTop: 8 }}>{bm}</div>
        <div className="note">If you forget the passphrase, nobody can open the backup, not even us.</div>
      </div>
      <div className="card">
        <h2><Icon n="upload" />Restore a backup</h2>
        <p className="mut small" style={{ marginTop: -6 }}>Restoring replaces the ledger in your account.</p>
        <input type="file" accept=".json,application/json" onChange={(e) => { setFile(e.target.files?.[0] || null); setFound(null); setRm(""); }} />
        <label>Passphrase (if you set one)</label><input type="password" value={rpw} onChange={(e) => setRpw(e.target.value)} autoComplete="off" style={{ maxWidth: 360 }} />
        <div className="row" style={{ marginTop: 12 }}><button className="btn g" onClick={check}><Icon n="search" s={16} />Check backup</button>{found && <button className="btn" onClick={() => onRestore(found)}><Icon n="check" s={16} />Restore</button>}</div>
        <div className="small mut" role="status" style={{ marginTop: 8 }}>{rm}</div>
      </div>
      {!L.demo && (
        <div className="card" style={{ borderColor: "#E5484D" }}>
          <h2 style={{ color: "#E5484D" }}><Icon n="trash" />Clear all data</h2>
          <p className="mut small" style={{ marginTop: -6 }}>Removes every account, entry, loan, P2P record and budget from your account. This cannot be undone, so back up first.</p>
          <div className="row"><input value={clr} onChange={(e) => setClr(e.target.value)} placeholder="Type CLEAR to confirm" style={{ maxWidth: 240 }} /><button className="btn danger" disabled={clr.trim() !== "CLEAR"} onClick={() => { set(() => ({ ...blank(), profile: L.profile, prefs: L.prefs }), "All data cleared"); setClr(""); }}>Clear everything</button></div>
        </div>
      )}
      <div className="card"><h2><Icon n="logout" />{L.demo ? "Leave the demo" : "Log out"}</h2><p className="mut small" style={{ marginTop: -6 }}>{L.demo ? "Nothing from the demo is saved." : "Your ledger stays saved in your account. Log in again on any device."}</p><button className="btn g" onClick={onReset}>{L.demo ? "Exit demo" : "Log out"}</button></div>
    </>
  );
}
