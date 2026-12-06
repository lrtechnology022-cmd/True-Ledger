"use client";
import Link from "next/link";
import { useState } from "react";
import Icon from "../Icon";
import { Logo } from "../Brand";
import { ThemeButton } from "../site/SiteHeader";

type Mode = "login" | "signup" | "otp" | "forgot" | "forgot-done" | "setup";
const WA = "https://wa.me/919439498790?text=" + encodeURIComponent("Hi, I forgot my True Ledger password. Please help me reset it.");
const LK: React.CSSProperties = { background: "none", border: 0, color: "var(--pri)", font: "inherit", fontWeight: 700, cursor: "pointer", textDecoration: "underline", padding: 0 };

/** Demo logins from the original design. They open the demo with sample data; nothing is saved. */
export const DCRED = [
  { r: "user", e: "demo.user@trueledger.demo", p: "User@123", l: "Normal user", go: "/app?demo=user" },
  { r: "family", e: "demo.family@trueledger.demo", p: "Family@123", l: "Family user", go: "/app?demo=family" },
  { r: "admin", e: "admin@trueledger.demo", p: "Admin@123", l: "Super admin", go: "/admin/demo" },
];

async function post(url: string, body: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Something went wrong. Please try again.");
  return d;
}

export default function LoginForm({ setup, needCode, start }: { setup: boolean; needCode: boolean; start: "login" | "signup" | "setup" }) {
  const [mode, setMode] = useState<Mode>(start);
  const [f, setF] = useState({ id: "", name: "", email: "", mobile: "", password: "", confirm: "", code: "", setupCode: "", acct: "PERSONAL", terms: false, privacy: false });
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [otp, setOtp] = useState<{ demoCode: string; masked: string } | null>(null);
  const up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  const sw = (m: Mode) => { setMode(m); setMsg(""); };
  const run = async (fn: () => Promise<void>) => { setBusy(true); setMsg(""); try { await fn(); } catch (err) { setMsg((err as Error).message); } setBusy(false); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (mode === "login") {
        const dc = DCRED.find((c) => c.e === f.id.trim().toLowerCase() && c.p === f.password);
        if (dc) { location.href = dc.go; return; }
        const d = await post("/api/auth/login", { id: f.id, password: f.password });
        location.href = d.role === "admin" ? "/admin" : "/app";
      } else if (mode === "signup") {
        if (f.name.trim().length < 2) throw new Error("Please enter your full name.");
        if (f.password.length < 10 || new Set(f.password).size < 5) throw new Error("Use 10 or more characters that are not easy to guess.");
        if (f.password !== f.confirm) throw new Error("The passwords do not match.");
        if (!f.terms || !f.privacy) throw new Error("Please accept the Terms and the Privacy Policy to continue.");
        setOtp(await post("/api/auth/otp", { mobile: f.mobile }));
        setF((x) => ({ ...x, code: "" })); setMode("otp");
      } else if (mode === "otp") {
        await post("/api/auth/register", { name: f.name, email: f.email, mobile: f.mobile, password: f.password, acct: f.acct, terms: f.terms && f.privacy, code: f.code.trim() });
        location.href = "/app";
      } else if (mode === "forgot") {
        if (!f.id.trim()) throw new Error("Enter your registered email or mobile number.");
        await post("/api/auth/forgot", { id: f.id }); setMode("forgot-done");
      } else if (mode === "setup") {
        if (f.password !== f.confirm) throw new Error("The passwords do not match.");
        const d = await post("/api/auth/setup", { name: f.name, email: f.email, password: f.password, code: f.setupCode });
        location.href = d.role === "admin" ? "/admin" : "/app";
      }
    });
  };
  const resend = () => run(async () => { setOtp(await post("/api/auth/otp", { mobile: f.mobile })); });

  const side = mode === "setup"
    ? { h: "Set up the Super admin.", li: ["Done once, the first time the site runs", "The Super admin manages users, plans and the website", "Users' ledgers stay private, even from the admin"] }
    : mode === "signup" || mode === "otp"
      ? { h: "Create your free account.", li: ["It takes about two minutes", "Start on Free, upgrade any time", "Your ledger is saved privately in your account", "Never asks for your UPI PIN, bank password or OTP"] }
      : { h: "Welcome back", li: ["Track income, expenses and EMIs in one place", "Know who owes you and whom you owe", "Your money details stay private to you"] };
  const pw = (id: string, k: "password" | "confirm", ac: string, ph?: string) => (
    <div style={{ position: "relative" }}>
      <input id={id} type={show ? "text" : "password"} value={f[k]} onChange={up(k)} autoComplete={ac} placeholder={ph} required style={{ paddingRight: 70 }} />
      {k === "password" && <button type="button" className="btn g sm" onClick={() => setShow(!show)} aria-label="Show or hide password" style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)" }}>{show ? "Hide" : "Show"}</button>}
    </div>
  );

  return (
    <div className="welcome">
      <div className="aurora" />
      <div style={{ position: "absolute", top: 16, right: 16, zIndex: 2 }}><ThemeButton /></div>
      <div className="box">
        <div className="l">
          <Link href="/" style={{ textDecoration: "none", color: "#fff" }}><span className="wordmark"><Logo size={44} /><b style={{ color: "#fff" }}>True Ledger</b></span></Link>
          <h1>{side.h}</h1>
          <p style={{ margin: 0, opacity: 0.9 }}>Every rupee in, every rupee out, every EMI due.</p>
          <ul>{side.li.map((x) => <li key={x}><span><Icon n="check" s={14} /></span>{x}</li>)}</ul>
        </div>
        <form className="r" onSubmit={submit} noValidate={mode === "signup"}>
          {mode === "login" && <>
            <h2>Log in</h2>
            <p className="mut" style={{ margin: "0 0 6px" }}>One login for everyone: users, family members and the Super admin. New here? <button type="button" style={LK} onClick={() => sw("signup")}>Create an account</button></p>
            <label htmlFor="id">Email or mobile number</label>
            <input id="id" value={f.id} onChange={up("id")} autoComplete="username" placeholder="you@example.com" required autoFocus />
            <label htmlFor="pw">Password</label>
            {pw("pw", "password", "current-password", "Your password")}
            <div style={{ margin: "6px 0 0" }}><button type="button" style={LK} onClick={() => sw("forgot")}>Forgot password?</button></div>
          </>}

          {mode === "signup" && <>
            <h2>Create your account</h2>
            <p className="mut" style={{ margin: "0 0 4px" }}>It takes about two minutes. We ask about your finances later, step by step.</p>
            <label htmlFor="name">Full name</label><input id="name" value={f.name} onChange={up("name")} autoComplete="name" maxLength={80} required autoFocus />
            <label htmlFor="mobile">Mobile number</label>
            <div className="row" style={{ flexWrap: "nowrap", gap: 8 }}><span className="btn g" style={{ pointerEvents: "none" }}>+91</span><input id="mobile" type="tel" inputMode="numeric" value={f.mobile} onChange={up("mobile")} autoComplete="tel-national" maxLength={14} placeholder="10-digit number" required /></div>
            <label htmlFor="email">Email <span className="mut">(optional for now)</span></label><input id="email" type="email" value={f.email} onChange={up("email")} autoComplete="email" />
            <label htmlFor="pw">Password (10 or more characters)</label>{pw("pw", "password", "new-password")}
            <label htmlFor="pw2">Confirm password</label>{pw("pw2", "confirm", "new-password")}
            <label htmlFor="acct">How do you want to manage your finances?</label>
            <select id="acct" value={f.acct} onChange={up("acct")}><option value="PERSONAL">Personal account</option><option value="FAMILY">Family account</option><option value="BOTH">Personal + Family account</option><option disabled>Business account (coming later)</option></select>
            <label className="chk"><input type="checkbox" checked={f.terms} onChange={up("terms")} />I accept the Terms &amp; Conditions</label>
            <label className="chk" style={{ marginTop: 0 }}><input type="checkbox" checked={f.privacy} onChange={up("privacy")} />I accept the Privacy Policy</label>
            {f.acct !== "PERSONAL" && <p className="small mut" style={{ margin: "2px 0 0" }}>You start on Free. The Family plan is requested for you and switches on when the Super admin confirms it.</p>}
          </>}

          {mode === "otp" && otp && <>
            <h2>Verify your mobile number</h2>
            <p className="mut" style={{ margin: "0 0 6px" }}>Enter the 6-digit code for {otp.masked}. It expires in 5 minutes.</p>
            <div className="note"><b>Demo mode:</b> no SMS service is connected yet, so no text message is sent. Your code is <b style={{ fontSize: 18, letterSpacing: ".2em" }}>{otp.demoCode}</b></div>
            <label htmlFor="otc">Verification code</label>
            <input id="otc" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={f.code} onChange={up("code")} style={{ fontSize: 26, letterSpacing: ".4em", textAlign: "center" }} required autoFocus />
            <div className="row sp" style={{ marginTop: 6 }}><button type="button" style={LK} onClick={() => sw("signup")}>Change number</button><button type="button" style={LK} onClick={resend} disabled={busy}>Resend code</button></div>
          </>}

          {(mode === "forgot" || mode === "forgot-done") && <>
            <h2>Forgot password</h2>
            {mode === "forgot" ? <>
              <p className="mut" style={{ margin: "0 0 6px" }}>Enter your registered email or mobile number. The Super admin sets a temporary password for you and sends it to you.</p>
              <label htmlFor="fid">Email or mobile number</label><input id="fid" value={f.id} onChange={up("id")} autoComplete="username" required autoFocus />
            </> : <div className="note">If an account exists for that email or mobile number, your request has reached the Super admin. You will get a temporary password soon. For faster help, <a href={WA} target="_blank" rel="noopener">message us on WhatsApp</a>.</div>}
          </>}

          {mode === "setup" && <>
            <h2>Set up Super admin</h2>
            <p className="mut" style={{ margin: "0 0 6px" }}>Choose the email and password you will use to log in as Super admin. Only works while no Super admin exists.</p>
            <label htmlFor="name">Your name</label><input id="name" value={f.name} onChange={up("name")} autoComplete="name" autoFocus />
            <label htmlFor="email">Admin email</label><input id="email" type="email" value={f.email} onChange={up("email")} autoComplete="username" required />
            <label htmlFor="pw">Password (8 or more characters)</label>{pw("pw", "password", "new-password")}
            <label htmlFor="pw2">Confirm password</label>{pw("pw2", "confirm", "new-password")}
            {needCode && <><label htmlFor="code">Setup code</label><input id="code" value={f.setupCode} onChange={up("setupCode")} autoComplete="off" required /></>}
          </>}

          <div className="small exp" role="alert" style={{ minHeight: 20, margin: "8px 0 4px" }}>{msg}</div>
          {mode !== "forgot-done" && (
            <button className="btn" type="submit" disabled={busy} style={{ width: "100%", justifyContent: "center" }}>
              {busy ? "Please wait…" : { login: "Log in", signup: "Continue", otp: "Verify and create account", forgot: "Send request", setup: "Save and log in" }[mode]}
            </button>
          )}
          {mode !== "login" && <button type="button" className="btn g" onClick={() => sw("login")} style={{ width: "100%", justifyContent: "center", marginTop: 8 }}>{mode === "forgot-done" ? "Go to login" : "Back to log in"}</button>}
          {mode === "signup" && <p className="small mut" style={{ marginTop: 10 }}>Already registered? <button type="button" style={LK} onClick={() => sw("login")}>Log in</button></p>}

          {mode === "login" && <>
            <div className="dv">or try a demo</div>
            <div className="dmo">{DCRED.map((c) => <button type="button" key={c.r} className="btn g sm" title={`${c.e} · ${c.p}`} onClick={() => { setF({ ...f, id: c.e, password: c.p }); setMsg(""); }}>{c.l}</button>)}</div>
            <p className="small mut" style={{ margin: "6px 0 0" }}>Demo logins use sample data. Nothing is saved or shared.</p>
            {setup && <p className="small mut" style={{ marginTop: 10 }}><button type="button" style={LK} onClick={() => sw("setup")}>Website owner: set up the Super admin password</button></p>}
            <p className="small mut" style={{ marginTop: 6 }}><Link href="/">Back to home</Link></p>
          </>}
        </form>
      </div>
    </div>
  );
}
