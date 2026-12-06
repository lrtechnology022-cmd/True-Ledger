import Link from "next/link";
import { headers } from "next/headers";
import QRCode from "qrcode";
import Icon, { type IconName } from "@/components/Icon";
import { GradIcon, LrCredit, Wordmark } from "@/components/Brand";
import SiteHeader from "@/components/site/SiteHeader";
import LiveDemo from "@/components/site/LiveDemo";
import Reveal from "@/components/site/Reveal";
import ChatAssistant from "@/components/site/ChatAssistant";
import { current } from "@/lib/auth";

const FEATURES: [IconName, string, string, string][] = [
  ["grid", "#087F5B", "Live dashboard", "Balance, income, expenses, upcoming EMIs and savings rate for any month, with charts that explain themselves."],
  ["bank", "#1F5FA8", "Banks, UPI and cash", "Every account in one place. UPI is recorded once, against the account that actually paid."],
  ["cash", "#067A55", "Income and expenses", "Ready categories for salary, freelance, rent, food, fuel, bills and more. Add your own."],
  ["percent", "#B7791F", "EMI and loan manager", "Each EMI splits into principal and interest, so reports never double count."],
  ["users", "#8B5CF6", "Money lent and borrowed", "Person-to-person loans with interest, fees, due dates and repayment history."],
  ["target", "#E5484D", "Budgets and goals", "Alerts at 75%, 90% and 100%, plus a monthly savings target you can watch grow."],
  ["chart", "#0E9F8E", "Monthly reports", "All accounts, bank-wise, cash or one account. Download as CSV for Excel or Sheets."],
  ["shield", "#0B1F3A", "Locked backups", "AES-256 encrypted backup files let you move to a new phone without losing anything."],
];
const PRIV: [IconName, string, string][] = [
  ["cloud", "Private to your account", "Your ledger is saved in your own account on Google Cloud, Mumbai region. Only you can open it."],
  ["lock", "End-to-end locked backups", "Backups are sealed with AES-256 and a passphrase only you know."],
  ["shield", "No PIN, password or OTP", "We never ask for them and never connect to your bank login."],
  ["key", "Not even the admin", "The Super admin manages accounts but can never see your entries, balances or loans."],
];
const WHY: [IconName, string, string, string][] = [
  ["rupee", "#087F5B", "Made for India", "Rupee formatting, UPI, EMIs and person-to-person loans are built in, not bolted on."],
  ["percent", "#B7791F", "Honest accounting", "Principal repaid is not an expense, and transfers are not spending. Your numbers stay true."],
  ["zap", "#E5484D", "Quick to start", "A free account in one minute, no bank linking. Start tracking in two minutes."],
  ["phone", "#0E9F8E", "Every screen", "Laptop, tablet or phone, with an app-like feel and dark mode."],
  ["users", "#8B5CF6", "For the whole family", "Record who spent what and see spending by family member."],
  ["bell", "#1F5FA8", "Reminders that matter", "Due EMIs, budget warnings, P2P dues and backup reminders in one bell."],
];
const PLANS = [
  { n: "Free", p: "₹0", s: "forever", d: "Everything you need to track your money today.", f: ["Unlimited accounts and entries", "EMI and loan manager", "P2P lending and budgets", "Monthly reports and CSV", "Locked backups"], cta: "Start free", live: true },
  { n: "Plus", p: "Soon", s: "", d: "For people who want deeper insight.", f: ["Everything in Free", "Recurring entries", "Advanced reports", "Yearly summaries"], pop: true },
  { n: "Premium", p: "Soon", s: "", d: "Your ledger on all your devices.", f: ["Everything in Plus", "Shared ledger with your CA", "Bill and document storage", "Priority support"] },
  { n: "Family", p: "Soon", s: "", d: "One household, many members.", f: ["Everything in Premium", "Shared household budgets", "Spending by member", "Up to 6 people"] },
];
const FAQ = [
  ["Do I need to link my bank account?", "No. True Ledger never connects to your bank and never asks for a UPI PIN, banking password or OTP. You add entries yourself, which keeps you in full control."],
  ["Where is my data stored?", "In your own True Ledger account, on Google Cloud in the Mumbai region. Log in on any phone or computer and you see the same ledger. Only you can open it: the Super admin can manage accounts but cannot see your entries. You can also download a locked backup file any time."],
  ["How are EMIs counted?", "Each EMI is split into principal and interest. Only the interest is an expense; the principal lowers your loan balance. That way nothing is counted twice."],
  ["Can my family use it?", "Yes. Add family members and choose who spent each time you add an expense. The dashboard shows spending by person."],
  ["Is it really free?", "Yes. Every feature you see today is free, including your account and sync across devices. Paid plans with extra features are planned and will be announced before launch."],
  ["How do I install it on my phone?", "Open True Ledger in Chrome or Safari, then choose Add to Home screen. It opens full-screen like an app."],
];

const GP = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 2.5l10.5 9.5-10.5 9.5z" fill="#00C3FF" /><path d="M3.5 2.5l13 7-2.5 2.5z" fill="#00E676" /><path d="M16.5 9.5l4 2.5-4 2.5-2.5-2.5z" fill="#FFC400" /><path d="M3.5 21.5l10.5-9.5 2.5 2.5z" fill="#FF3D57" /></svg>;
const AP = <svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.15-2.8.85-3.5.85s-1.8-.83-3-.8c-1.55.02-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.35 1.2-.05 1.6-.75 3-.75s1.8.75 3 .72c1.25-.02 2.05-1.15 2.8-2.25.9-1.3 1.25-2.5 1.28-2.6-.03-.01-2.5-.95-2.5-3.8zM14.1 5.7c.65-.8 1.1-1.9.95-3-.95.04-2.1.64-2.8 1.45-.6.7-1.15 1.85-1 2.9 1.05.08 2.15-.55 2.85-1.35z" /></svg>;
const Store = ({ g }: { g?: boolean }) => (
  <span className="sb" aria-label={g ? "Google Play, coming soon" : "App Store, coming soon"}>{g ? GP : AP}<span><small>COMING SOON ON</small><b>{g ? "Google Play" : "App Store"}</b></span></span>
);

export default async function Home() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const appUrl = `${proto}://${host}/app`;
  const s = await current().catch(() => null), role = s ? (s.k === "a" ? "admin" : "user") : null;
  const qr = await QRCode.toString(appUrl, { type: "svg", margin: 0, color: { dark: "#0B1F3A", light: "#ffffff" } });

  return (
    <div className="site">
      <div className="aurora" /><div className="grid-bg" />
      <SiteHeader role={role} />
      <main>
        <section className="wrap hero">
          <div>
            <span className="eyebrow"><b>NEW</b>Free, private money tracking for India</span>
            <h1>Every rupee in, every rupee out, <span className="gr">every EMI due.</span></h1>
            <p className="lead">Track salary, spending, bank accounts, UPI, loans and money you lend or borrow, all on one beautiful screen. No bank passwords, no guesswork.</p>
            <div className="row" style={{ gap: 12 }}>
              <Link className="btn lg" href="/app"><Icon n="zap" s={18} />Start tracking free</Link>
              <Link className="btn g lg" href="/app?demo=1"><Icon n="play" s={16} />Try the live demo</Link>
            </div>
            <div className="trust">
              <span><Icon n="lock" s={17} />No bank login</span><span><Icon n="cloud" s={17} />Private account, any device</span><span><Icon n="check" s={17} />Free to start</span>
            </div>
          </div>
          <div className="hero-r">
            <LiveDemo />
            <div className="float-chip fc1"><GradIcon n="percent" c="#B7791F" s={18} /><div><span className="mut">Car loan EMI</span><b>Paid ₹12,500</b></div></div>
            <div className="float-chip fc2"><GradIcon n="target" c="#087F5B" s={18} /><div><span className="mut">Food budget</span><b>62% used</b></div></div>
          </div>
        </section>

        <div className="wrap stats reveal">
          <div><b>10+</b><span>money tools in one app</span></div>
          <div><b>₹0</b><span>to start, no card needed</span></div>
          <div><b>AES-256</b><span>locked backups</span></div>
          <div><b>0</b><span>bank passwords asked</span></div>
        </div>

        <section id="features" className="wrap sec">
          <div className="sec-h reveal"><span className="kick">Features</span><h2>Built for how India pays</h2><p>Everything you earn, spend, owe and are owed, on one screen.</p></div>
          <div className="bento">
            <div className="card hl wide reveal">
              <GradIcon n="grid" c="#ffffff" />
              <h3>Your whole money picture, live</h3>
              <p>Balance across every account, this month&apos;s income and spending, upcoming EMIs and your savings rate. Tap any number to see what is behind it.</p>
              <div className="mini-bars" aria-hidden="true">{[38, 62, 45, 80, 52, 90, 66, 74, 58, 96, 70, 84].map((v, i) => <i key={i} style={{ height: v + "%" }} />)}</div>
            </div>
            {FEATURES.slice(1, 3).map(([n, c, t, p]) => <div key={t} className="card reveal"><GradIcon n={n} c={c} /><h3>{t}</h3><p>{p}</p></div>)}
            {FEATURES.slice(3).map(([n, c, t, p], i) => <div key={t} className={"card reveal" + (i === 4 ? " full" : "")}><GradIcon n={n} c={c} /><h3>{t}</h3><p>{p}</p></div>)}
          </div>
        </section>

        <section id="how" className="wrap sec">
          <div className="sec-h reveal"><span className="kick">How it works</span><h2>Start in three steps</h2><p>No forms, no bank linking. You are tracking in two minutes.</p></div>
          <div className="steps">
            {([["bank", "#1F5FA8", "Add your accounts", "Banks, cash and wallets with today's balance and the last 4 digits."], ["plus", "#087F5B", "Record what happens", "Income, expenses, transfers, EMIs and loans to or from friends."], ["trend", "#B7791F", "Stay on top", "Watch budgets, dues and savings on the dashboard, and download reports."]] as [IconName, string, string, string][]).map(([n, c, t, p], i) => (
              <div key={t} className="card reveal"><span className="nn">0{i + 1}</span><GradIcon n={n} c={c} /><h3>{t}</h3><p>{p}</p></div>
            ))}
          </div>
        </section>

        <section id="privacy" className="wrap sec">
          <div className="dark-band reveal">
            <div className="sec-h"><span className="kick">Private by design</span><h2 style={{ color: "#fff" }}>Your money details stay yours</h2><p>Security comes first, at every step.</p></div>
            <div className="priv">{PRIV.map(([n, t, p]) => <div key={t}><GradIcon n={n} c="#0E9F8E" /><h3>{t}</h3><p>{p}</p></div>)}</div>
          </div>
        </section>

        <section id="why" className="wrap sec">
          <div className="sec-h reveal"><span className="kick">Why True Ledger</span><h2>Clear numbers. Honest accounting.</h2><p>Your data in your hands.</p></div>
          <div className="why">{WHY.map(([n, c, t, p]) => <div key={t} className="card reveal"><GradIcon n={n} c={c} s={22} /><div><h3>{t}</h3><p>{p}</p></div></div>)}</div>
        </section>

        <section id="plans" className="wrap sec">
          <div className="sec-h reveal"><span className="kick">Plans</span><h2>Free today. More on the way.</h2><p>Every feature you see is free. Paid plans will be announced before launch.</p></div>
          <div className="plans">
            {PLANS.map((p, i) => (
              <div key={p.n} className={"card plan reveal" + (p.pop ? " pop" : "")}>
                {p.pop && <span className="tag">MOST POPULAR</span>}
                <GradIcon n={(["zap", "chart", "star", "users"] as IconName[])[i]} c={["#087F5B", "#0E9F8E", "#8B5CF6", "#B7791F"][i]} s={22} />
                <h3>{p.n}</h3>
                <div className="price">{p.p} {p.s && <small>{p.s}</small>}</div>
                <p className="mut" style={{ margin: 0 }}>{p.d}</p>
                <ul>{p.f.map((f) => <li key={f}><Icon n="check" s={16} />{f}</li>)}</ul>
                {p.live ? <Link className="btn block" href="/app">{p.cta}</Link> : <span className="btn g block" aria-disabled="true" style={{ cursor: "default" }}>Coming soon</span>}
              </div>
            ))}
          </div>
        </section>

        <section id="download" className="wrap sec">
          <div className="sec-h reveal"><span className="kick">On your phone</span><h2>Take True Ledger everywhere</h2><p>Scan the code with your phone camera to open the app, then choose “Add to Home screen”.</p></div>
          <div className="dl-grid">
            <div className="card ph reveal">
              <div className="phone" aria-hidden="true"><div className="scr"><span>Available balance</span><b className="big">₹42,850</b><div className="r"><span>Income</span><b>₹35,000</b></div><div className="r"><span>Expenses</span><b>₹12,650</b></div><div className="r"><span>EMIs due</span><b>₹4,200</b></div><div className="r"><span>Ravi owes me</span><b>₹7,180</b></div></div></div>
            </div>
            <div className="card reveal"><div className="qr" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="QR code to open True Ledger" /><b>Scan to open on your phone</b><span className="mut small">{appUrl.replace(/^https?:\/\//, "")}</span></div>
            <div className="card reveal"><GradIcon n="phone" c="#0E9F8E" /><b>Store apps coming soon</b><div className="stores" style={{ justifyContent: "center", marginTop: 0 }}><Store g /><Store /></div><span className="mut small">Until then, the web app works on any phone.</span></div>
          </div>
        </section>

        <section id="faq" className="wrap sec">
          <div className="sec-h reveal"><span className="kick">FAQ</span><h2>Questions, answered</h2></div>
          <div className="faq reveal">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>

        <section className="wrap sec">
          <div className="cta reveal">
            <h2>Know where every rupee goes.</h2>
            <p>Start your private ledger in two minutes. Free account, no bank login.</p>
            <div className="row" style={{ justifyContent: "center", gap: 12 }}>
              <Link className="btn gold lg" href="/app"><Icon n="zap" s={18} />Start tracking free</Link>
              <Link className="btn lg glass" href="/app?demo=1" style={{ background: "rgba(255,255,255,.16)", border: "1px solid rgba(255,255,255,.35)", boxShadow: "none" }}>Try the demo</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="ft">
        <div className="wrap">
          <div className="cols">
            <div><Wordmark size={48} /><p style={{ margin: "14px 0 0", maxWidth: 340 }}>Every rupee in, every rupee out, every EMI due. Simple, private money tracking for Indian households.</p></div>
            <div><h4>Explore</h4><a className="fl" href="#features">Features</a><a className="fl" href="#how">How it works</a><a className="fl" href="#privacy">Privacy</a><a className="fl" href="#plans">Plans</a><a className="fl" href="#faq">FAQ</a></div>
            <div><h4>Get started</h4><Link className="fl" href="/login">Log in</Link><Link className="fl" href="/login?mode=signup">Create account</Link><Link className="fl" href="/app">Open the app</Link><Link className="fl" href="/app?demo=1">Try the demo</Link><a className="fl" href="#download">On your phone</a></div>
            <div><h4>Stay safe</h4><p style={{ margin: 0 }}>True Ledger never asks for your UPI PIN, banking password or OTP. Your ledger is private to your account.</p></div>
          </div>
          <div className="bot"><span>© {new Date().getFullYear()} L R Technology Services Pvt. Ltd. All rights reserved.</span><LrCredit /></div>
        </div>
      </footer>
      <Reveal />
      {!role && <ChatAssistant />}
    </div>
  );
}
