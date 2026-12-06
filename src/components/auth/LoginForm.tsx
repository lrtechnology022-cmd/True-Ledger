"use client";
import Link from "next/link";
import { useState } from "react";
import Icon from "../Icon";
import { Logo } from "../Brand";
import { ThemeButton } from "../site/SiteHeader";

type Mode = "login" | "signup" | "setup";
const WA = "https://wa.me/919439498790?text=" + encodeURIComponent("Hi, I forgot my True Ledger password. Please help me reset it.");

async function post(url: string, body: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Something went wrong. Please try again.");
  return d as { role: "user" | "admin" };
}

export default function LoginForm({ setup, needCode, start }: { setup: boolean; needCode: boolean; start: Mode }) {
  const [mode, setMode] = useState<Mode>(start);
  const [f, setF] = useState({ id: "", name: "", email: "", mobile: "", password: "", code: "" });
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const d = mode === "login" ? await post("/api/auth/login", { id: f.id, password: f.password })
        : mode === "signup" ? await post("/api/auth/register", { name: f.name, email: f.email, mobile: f.mobile, password: f.password })
        : await post("/api/auth/setup", { name: f.name, email: f.email, password: f.password, code: f.code });
      location.href = d.role === "admin" ? "/admin" : "/app";
    } catch (err) { setMsg((err as Error).message); setBusy(false); }
  };
  const sw = (m: Mode) => { setMode(m); setMsg(""); };

  return (
    <div className="welcome">
      <div className="aurora" />
      <div style={{ position: "absolute", top: 16, right: 16, zIndex: 2 }}><ThemeButton /></div>
      <div className="box">
        <div className="l">
          <Link href="/" style={{ textDecoration: "none", color: "#fff" }}><span className="wordmark"><Logo size={44} /><b style={{ color: "#fff" }}>True Ledger</b></span></Link>
          <h1>{mode === "setup" ? "Set up the Super admin." : "One login for everyone."}</h1>
          <ul>{(mode === "setup"
            ? ["Done once, the first time the site runs", "The Super admin manages user accounts", "Users' ledgers stay private, even from the admin"]
            : ["Users and the Super admin use this same login", "Your ledger is saved in your account, on every device", "Kept in Google Cloud, Mumbai region", "Never asks for your UPI PIN, bank password or OTP"]
          ).map((x) => <li key={x}><span><Icon n="check" s={14} /></span>{x}</li>)}</ul>
        </div>
        <form className="r" onSubmit={submit}>
          {mode !== "setup" && (
            <div className="seg" role="tablist" style={{ marginBottom: 14 }}>
              <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "on" : ""} onClick={() => sw("login")}><Icon n="lock" s={16} />Log in</button>
              <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "on" : ""} onClick={() => sw("signup")}><Icon n="user" s={16} />Create account</button>
            </div>
          )}
          <h2>{mode === "login" ? "Welcome back" : mode === "signup" ? "Create your free account" : "Create the Super admin"}</h2>
          <p className="mut" style={{ margin: "0 0 8px" }}>{mode === "login" ? "Users and the Super admin log in here with an email or mobile number." : mode === "signup" ? "It takes a minute. No bank login needed." : "Only works while no Super admin exists."}</p>

          {mode === "login" && <>
            <label htmlFor="id">Email or mobile number</label>
            <input id="id" value={f.id} onChange={up("id")} autoComplete="username" inputMode="email" required autoFocus />
          </>}
          {mode !== "login" && <>
            <label htmlFor="name">Full name</label>
            <input id="name" value={f.name} onChange={up("name")} autoComplete="name" required={mode === "signup"} autoFocus />
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={f.email} onChange={up("email")} autoComplete="email" required />
          </>}
          {mode === "signup" && <>
            <label htmlFor="mobile">Mobile number <span className="mut">(optional, lets you log in with it)</span></label>
            <input id="mobile" type="tel" value={f.mobile} onChange={up("mobile")} autoComplete="tel" placeholder="98765 43210" />
          </>}
          <label htmlFor="pw">Password</label>
          <div style={{ position: "relative" }}>
            <input id="pw" type={show ? "text" : "password"} value={f.password} onChange={up("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? undefined : 8} required style={{ paddingRight: 70 }} />
            <button type="button" className="btn g sm" onClick={() => setShow(!show)} style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)" }}>{show ? "Hide" : "Show"}</button>
          </div>
          {mode !== "login" && <p className="small mut" style={{ margin: "4px 0 0" }}>At least 8 characters.</p>}
          {mode === "setup" && needCode && <>
            <label htmlFor="code">Setup code</label>
            <input id="code" value={f.code} onChange={up("code")} autoComplete="off" required />
            <p className="small mut" style={{ margin: "4px 0 0" }}>Kept in Google Secret Manager as true-ledger-admin-setup-code.</p>
          </>}

          <div className="small exp" role="alert" style={{ minHeight: 20, margin: "8px 0" }}>{msg}</div>
          <button className="btn" type="submit" disabled={busy} style={{ width: "100%", justifyContent: "center" }}>
            <Icon n={mode === "login" ? "lock" : "check"} s={17} />{busy ? "Please wait…" : mode === "login" ? "Log in" : mode === "signup" ? "Create account" : "Create Super admin"}
          </button>

          {mode === "login" && <p className="small mut" style={{ marginTop: 14 }}>Forgot your password? <a href={WA} target="_blank" rel="noopener">Message us on WhatsApp</a> and we will set a temporary one.</p>}
          {mode === "setup" && <p className="small" style={{ marginTop: 14 }}><button type="button" className="btn g sm" onClick={() => sw("login")}>Back to log in</button></p>}
          {mode !== "setup" && setup && <p className="small mut" style={{ marginTop: 6 }}>First time running this site? <button type="button" className="lnk" onClick={() => sw("setup")}>Set up the Super admin</button></p>}
          <p className="small mut" style={{ marginTop: 6 }}>Just looking? <Link href="/app?demo=1">Explore the demo</Link> · <Link href="/">Home</Link></p>
        </form>
      </div>
    </div>
  );
}
