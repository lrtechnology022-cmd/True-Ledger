"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import { Logo } from "../Brand";

/* True Ledger Assistant: rule-based help that runs in the browser (no AI service, no running cost).
   It answers from the app's own features and FAQ. Call-back requests open WhatsApp with the details filled in. */

const WA = "919439498790", TEL = "+919439498790", MAIL = "info@lrtechnology.in";
const waLink = (t: string) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;

type Act = (() => void) | { href: string; w?: boolean };
type Chip = [string, Act];
interface Msg { id: number; from: "b" | "u"; body: React.ReactNode; chips?: Chip[] }

const TOPICS: { k: RegExp; t: string; a: React.ReactNode }[] = [
  { k: /(login|log in|sign in|signin|sign up|signup|register|forgot|reset|admin|my account)/, t: "Log in and account", a: <>Everyone uses the same <b>Log in</b> button at the top of the page: users and the Super admin. Log in with your email or mobile number and password. New here? Choose <b>Create account</b>, it is free. Forgot your password? Message us on WhatsApp and we will set a temporary one for you.</> },
  { k: /\b(start|begin|first|setup|set up|use|how (do|to)|guide|tutorial)\b/, t: "Getting started", a: <>Getting started takes about two minutes:<ul><li>Press <b>Get started free</b> and create your account (or <b>Log in</b>).</li><li>Add your banks, wallets and cash with today&apos;s balance.</li><li>Tap <b>+ Add</b> each time you earn or spend.</li><li>Add loans, EMIs and money lent or borrowed when you need them.</li></ul></> },
  { k: /\b(privacy|private|safe|secure|security|data|password|pin|otp|hack)\b/, t: "Privacy and safety", a: <>Your ledger is saved <b>privately in your own account</b> on Google Cloud (Mumbai region), so you can log in on any device. Only you can open it, not even the Super admin. True Ledger never asks for your UPI PIN, banking password or OTP, and never connects to your bank login.</> },
  { k: /\b(backup|back up|restore|new phone|transfer data|export|move)\b/, t: "Backup and new phone", a: <>Go to <b>Settings → Data &amp; backup</b>. Set a passphrase and save the backup file (it is locked with AES-256). On the new phone open True Ledger, choose <b>Restore a backup</b> and pick the file. Without the passphrase nobody can open it, not even us.</> },
  { k: /\b(emi|loan|loans|interest|principal)\b/, t: "Loans and EMIs", a: <>Add each loan once with the amount outstanding, interest rate, EMI and due day. Tap <b>Pay EMI</b> each month: True Ledger splits it into principal and interest, lowers the balance, and counts only the interest as an expense. You also see how many months are left.</> },
  { k: /\b(lend|lent|borrow|borrowed|friend|p2p|owe|owes)\b/, t: "Money lent and borrowed", a: <>Use <b>P2P lending</b> to track money you gave to or took from friends and family, with optional interest (simple or compound), fees and due dates. Record each repayment and see who owes whom.</> },
  { k: /\b(budget|budgets|limit|overspend|saving|savings|goal)\b/, t: "Budgets and goals", a: <>Set a monthly limit for any category. The bar turns amber at 75% and red at 100%, and the bell warns you. Add a monthly savings goal to see how much you have kept.</> },
  { k: /\b(report|reports|csv|excel|statement|download)\b/, t: "Reports", a: <>Open <b>Reports</b>, pick a month and choose all accounts, banks only, cash only or one account. Check the numbers, then download a CSV that opens in Excel or Google Sheets.</> },
  { k: /\b(upi|gpay|phonepe|paytm|bank|account|accounts|cash|wallet)\b/, t: "Banks, UPI and cash", a: <>Add every bank, wallet and your cash. UPI is a way to pay, not a separate account: when you pay by UPI, pick the bank account the money left. Transfers and ATM withdrawals move money between accounts and are not counted as spending.</> },
  { k: /\b(family|member|members|wife|husband|kids)\b/, t: "Family spending", a: <>Add family members in <b>Settings → Preferences</b>. When you add an expense, choose who spent it, and the dashboard shows spending by person.</> },
  { k: /\b(price|prices|pricing|plan|plans|free|cost|paid|premium|plus)\b/, t: "Plans and price", a: <>True Ledger is <b>free</b> to use today. Plus, Premium and Family plans (advanced reports, shared household budgets and more) are planned, and prices will be announced before launch.</> },
  { k: /\b(android|iphone|ios|play store|app store|install|mobile app|apk)\b/, t: "Mobile app", a: <>The web app works on any phone, tablet or laptop. On your phone, open it in Chrome or Safari and choose <b>Add to Home screen</b> to use it like an app. Store apps are on the way.</> },
  { k: /\b(demo|sample|try)\b/, t: "Try the demo", a: <>Open the app and choose <b>Explore with sample data</b>. You can try everything, and nothing is saved until you start your own ledger.</> },
];

const STOP = new Set("the and for you your are can how what which who does with have has want need about from this that please tell give more any get some is it to of in on a an do we us me my".split(" "));

export default function ChatAssistant() {
  const [open, setOpen] = useState(false), [tip, setTip] = useState(false), [dot, setDot] = useState(true);
  const [log, setLog] = useState<Msg[]>([]), [typing, setTyping] = useState(false), [text, setText] = useState("");
  const seq = useRef(0), queue = useRef(Promise.resolve()), logRef = useRef<HTMLDivElement>(null), inp = useRef<HTMLInputElement>(null), started = useRef(false);
  const lead = useRef<null | { step: "name" | "phone" | "msg"; name?: string; phone?: string }>(null);

  useEffect(() => {
    if (sessionStorage.getItem("tlc-seen")) { setDot(false); return; }
    const a = setTimeout(() => setTip(true), 5000), b = setTimeout(() => setTip(false), 18000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [log, typing]);
  useEffect(() => { document.body.classList.toggle("chat-open", open); }, [open]);

  const say = useCallback((body: React.ReactNode, chips?: Chip[]) => {
    queue.current = queue.current.then(() => new Promise<void>((res) => {
      setTyping(true);
      setTimeout(() => {
        setTyping(false);
        setLog((l) => [...l.map((m) => ({ ...m, chips: undefined })), { id: ++seq.current, from: "b", body, chips }]);
        res();
      }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 120 : 650);
    }));
  }, []);
  const user = (t: string) => setLog((l) => [...l.map((m) => ({ ...m, chips: undefined })), { id: ++seq.current, from: "u", body: t }]);

  const menuChip: Chip = ["Main menu", () => menu()];
  const talkChip: Chip = ["Talk to our team", () => talk()];
  function menu(t?: string) {
    say(t || "What would you like to know?", [
      ["Getting started", () => topic(0)], ["Is my data safe?", () => topic(1)], ["Backup and new phone", () => topic(2)],
      ["Loans and EMIs", () => topic(3)], ["Money lent and borrowed", () => topic(4)], ["Plans and price", () => topic(9)],
      ["Open the app", { href: "/app" }], talkChip,
    ]);
  }
  function topic(i: number) { say(TOPICS[i].a, [["Open the app", { href: "/app" }], talkChip, menuChip]); }
  function talk() {
    say(<>True Ledger is made by <b>L R Technology</b>. We are happy to help.<br />📞 <a href={`tel:${TEL}`}>+91 94394 98790</a><br />✉️ <a href={`mailto:${MAIL}`}>{MAIL}</a><br />Or leave your number and we will call you back.</>,
      [["Request a call back", () => startLead()], ["Chat on WhatsApp", { href: waLink("Hello L R Technology, I have a question about True Ledger."), w: true }], ["Call us", { href: `tel:${TEL}` }], menuChip]);
  }
  function startLead() { lead.current = { step: "name" }; say(<>Sure! May I have <b>your name</b>?</>, [["Cancel", () => { lead.current = null; menu(); }]]); }
  function leadStep(t: string) {
    const s = lead.current!;
    if (s.step === "name") {
      if (t.length < 2) return say("Please type your full name.");
      s.name = t; s.step = "phone";
      return say(<>Thank you, {t.split(" ")[0]}! What is your <b>10-digit mobile number</b>?</>);
    }
    if (s.step === "phone") {
      const d = t.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
      if (!/^[6-9]\d{9}$/.test(d)) return say("Please enter a valid 10-digit mobile number.");
      s.phone = d; s.step = "msg";
      return say("What would you like help with? (Type it, or tap Skip.)", [["Skip", () => leadStep("")]]);
    }
    lead.current = null;
    const msg = `Hello L R Technology, please call me back about True Ledger.\nName: ${s.name}\nMobile: ${s.phone}${t ? "\nQuestion: " + t : ""}`;
    say(<>Almost done! Tap <b>Send on WhatsApp</b> to send your request to our team. We will call you on <b>{s.phone}</b>.</>,
      [["Send on WhatsApp", { href: waLink(msg), w: true }], menuChip]);
  }

  function answer(q: string) {
    const t = q.toLowerCase();
    if (lead.current) return leadStep(q.trim());
    if (/^(hi+|hello+|hey+|namaste|namaskar|good (morning|afternoon|evening))\b/.test(t)) return menu("Hello! 😊 How can I help you today?");
    if (/\b(thank|thanks|thx|dhanyavad|dhanyabad)\b/.test(t)) return say("You're welcome! 😊 Anything else?", [menuChip, talkChip]);
    if (/\b(call ?back|callback|call me|contact me)\b/.test(t)) return startLead();
    if (/\b(contact|phone|whatsapp|email|talk|speak|person|support|help desk|team)\b/.test(t)) return talk();
    const i = TOPICS.findIndex((x) => x.k.test(t));
    if (i >= 0) return topic(i);
    const w = t.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((x) => x.length > 2 && !STOP.has(x));
    const j = TOPICS.findIndex((x) => w.some((y) => x.t.toLowerCase().includes(y)));
    if (j >= 0) return topic(j);
    say("Sorry, I didn't quite get that. 🤔 Pick a topic below, or our team can answer you directly.", [["Getting started", () => topic(0)], ["Request a call back", () => startLead()], menuChip]);
  }

  const show = () => {
    setOpen(true); setTip(false); setDot(false);
    sessionStorage.setItem("tlc-seen", "1");
    if (!started.current) {
      started.current = true;
      const h = new Date().getHours();
      say(<>{h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}! 👋 I am the <b>True Ledger Assistant</b>. I can explain how to track income, expenses, EMIs and loans, and how your data stays private.</>);
      menu("How can I help you today?");
    }
    setTimeout(() => inp.current?.focus({ preventScroll: true }), 60);
  };
  const run = (c: Chip) => { if (typeof c[1] === "function") { user(c[0]); c[1](); } };

  return (
    <>
      <div className="fstack">
        <button className="cb" onClick={() => (open ? setOpen(false) : show())} aria-label="Chat with the True Ledger assistant" aria-expanded={open}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="7" width="16" height="12" rx="4" /><path d="M12 7V4M9 12h.01M15 12h.01M9.5 15.5h5M2 12v3M22 12v3" /><circle cx="12" cy="3.5" r=".8" /></svg>
          {dot && <span className="dot" />}
          {tip && <span className="tip"><b>👋 Hi! Need help?</b><br />Chat with the True Ledger Assistant.</span>}
        </button>
        <a className="wa" href={waLink("Hello L R Technology, I have a question about True Ledger.")} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp us">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg>
        </a>
      </div>
      {open && (
        <div className="chat" role="dialog" aria-label="True Ledger chat assistant" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="hd"><span className="avb"><Logo size={34} /></span><div><b>True Ledger Assistant</b><small>Online · replies instantly</small></div><button className="x" onClick={() => setOpen(false)} aria-label="Close chat"><Icon n="x" s={18} /></button></div>
          <div className="log" ref={logRef} aria-live="polite">
            {log.map((m) => (
              <div key={m.id} style={{ display: "contents" }}>
                <div className={"m " + m.from}>{m.body}</div>
                {m.chips && <div className="cps">{m.chips.map((c) => typeof c[1] === "function"
                  ? <button key={c[0]} type="button" onClick={() => run(c)}>{c[0]}</button>
                  : <a key={c[0]} className={c[1].w ? "w" : ""} href={c[1].href} {...(/^https?:|^tel:|^mailto:/.test(c[1].href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{c[0]}</a>)}</div>}
              </div>
            ))}
            {typing && <div className="typing"><i /><i /><i /></div>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); const q = text.trim(); if (!q) return; setText(""); user(q); answer(q); }}>
            <input ref={inp} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Type your question…" aria-label="Your message" />
            <button type="submit" aria-label="Send"><Icon n="arrowU" s={19} /></button>
          </form>
          <div className="ftn">Automatic assistant · for a person, choose “Talk to our team”</div>
        </div>
      )}
    </>
  );
}
