"use client";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import Icon from "../Icon";
import { FEATS, PLAN_ICONS, type Plan, planName, priceTxt } from "@/lib/site";
import { type Ctx, Dialog } from "./ui";

interface PayRec { plan: string; amt: number; per: string; utr: string; t: number; ref?: number; by?: string }
interface Info { hist: PayRec[]; pending: PayRec | null; rej?: { ref: number; utr: string; t: number; reason: string }; want?: string; until?: number | null; expired?: boolean }
const FC = ["#087F5B", "#0E9F8E", "#8B5CF6", "#B7791F"];
const dFmt = (t: number) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const R = (v: number) => "₹" + v.toLocaleString("en-IN");
/** Demo prices when the Super admin has not set any (demo logins only). */
declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, f: (r: { error?: { description?: string } }) => void) => void } } }
/** Loads Razorpay Checkout once. */
function loadRzp(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = () => res(); s.onerror = () => rej(new Error("Could not load Razorpay. Check your internet and try again.")); document.head.appendChild(s); });
}
const demoAmt = (p: Plan) => p.amt || ({ plus: 99, premium: 149, family: 199 } as Record<string, number>)[p.id] || 0;

/** Shrinks a payment screenshot to a small JPEG before it is sent. */
export function readImage(f: File, max = 1000, limit = 170000): Promise<string> {
  return new Promise((res, rej) => {
    if (!/^image\//.test(f.type)) return rej(new Error("Please choose an image file."));
    if (f.size > 15e6) return rej(new Error("That image is too large. Choose one under 15 MB."));
    const u = URL.createObjectURL(f), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("Could not read that image. Try another one.")); };
    im.onload = () => {
      URL.revokeObjectURL(u);
      let w = max, q = 0.72, out = "";
      for (let i = 0; i < 7; i++) {
        const k = Math.min(1, w / Math.max(im.width, im.height)), cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
        const g = cv.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
        out = cv.toDataURL("image/jpeg", q); if (out.length < limit) break; w = Math.round(w * 0.8); q = Math.max(0.5, q - 0.06);
      }
      if (out.length >= limit * 1.4) rej(new Error("Image is too detailed. Crop it and try again.")); else res(out);
    };
    im.src = u;
  });
}

export default function PlanTab({ c }: { c: Ctx }) {
  const { site, plan, me } = c, demo = !!c.L.demo;
  const [info, setInfo] = useState<Info>({ hist: [], pending: null }), [msg, setMsg] = useState(""), [pay, setPay] = useState<Plan | null>(null), [done, setDone] = useState<PayRec | null>(null);
  const load = useCallback(async () => {
    if (demo || !me) return;
    try {
      const r = await fetch("/api/me/plan", { cache: "no-store" }), d = await r.json();
      if (r.ok) { setInfo({ hist: d.user.hist || [], pending: d.pending, rej: d.user.rej, want: d.user.want, until: d.user.until, expired: d.user.expired }); c.setMe({ ...me, ...d.user }); }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, me?.id]);
  useEffect(() => { load(); }, [load]);

  const amtOf = (p: Plan) => (demo ? demoAmt(p) : p.amt);
  const ci = site.plans.findIndex((p) => p.id === plan), pend = info.pending;
  const request = async (id: string) => {
    if (demo) { c.setPlan(id); c.toast("Demo: previewing " + planName(site, id)); return; }
    try {
      const r = await fetch("/api/me/plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ want: id }) });
      if (!r.ok) throw new Error((await r.json()).error);
      setInfo((x) => ({ ...x, want: id })); setMsg(`Requested: ${planName(site, id)}. Your Super admin will confirm it.`);
    } catch (e) { setMsg((e as Error).message || "Could not send the request. Please try again."); }
  };
  const online = !!site.pay.rzpOn, manual = !!site.pay.upi || demo;
  const [busy, setBusy] = useState("");
  const payOnline = async (p: Plan) => {
    if (demo) { c.setPlan(p.id); c.toast("Demo: Razorpay Checkout opens here in the real app. Previewing " + p.n + "."); return; }
    setBusy(p.id); setMsg("");
    try {
      const r = await fetch("/api/me/rzp/order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan: p.id }) });
      const o = await r.json(); if (!r.ok) throw new Error(o.error);
      await loadRzp();
      const rz = new window.Razorpay!({
        key: o.keyId, amount: o.amount, currency: o.currency, order_id: o.orderId, name: "True Ledger", description: o.plan + " plan",
        prefill: { name: o.name, email: o.email, contact: o.contact }, theme: { color: "#087F5B" },
        modal: { ondismiss: () => setBusy("") },
        handler: async (resp: Record<string, string>) => {
          try {
            const v = await fetch("/api/me/rzp/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resp) });
            const d = await v.json(); if (!v.ok) throw new Error(d.error);
            c.setMe({ ...me!, ...d.user }); setMsg(""); c.toast("Payment successful. You are on " + p.n + " now."); await load();
          } catch (e) { setMsg((e as Error).message); }
          setBusy("");
        },
      });
      rz.on("payment.failed", (e) => { setMsg(e.error?.description || "The payment failed. No money was taken; please try again."); });
      rz.open();
    } catch (e) { setMsg((e as Error).message || "Could not start the payment."); setBusy(""); }
  };
  const rejNote = info.rej && (!pend || pend.t === info.rej.ref) && !info.hist.some((h) => h.ref === info.rej!.ref);

  return (
    <>
      <div className="card">
        <h2><Icon n="star" />Your plan: {planName(site, plan)}</h2>
        <p className="mut" style={{ marginTop: -6 }}>{demo ? "This is a demo, so you can preview any plan." : online ? "Pick a plan and pay online with card, UPI, net banking or wallet. Your plan switches as soon as the payment goes through." : "Pick a plan and pay the amount shown. Your plan switches after the Super admin verifies the payment."}</p>
        {info.until && plan !== "free" && !info.expired && <p className="small" style={{ margin: 0 }}><Icon n="calendar" s={14} /> Valid until <b>{dFmt(info.until)}</b></p>}
        {me?.viaCo && me.co && <p className="small" style={{ margin: "6px 0 0" }}><Icon n="briefcase" s={14} /> Your {planName(site, plan)} plan is provided by <b>{me.co.name}</b>{me.co.until ? <> until <b>{dFmt(me.co.until)}</b></> : null}. After that you return to your own plan ({planName(site, me.own || "free")}).</p>}
        {msg && <div className="small exp" role="status" style={{ marginTop: 6 }}>{msg}</div>}
      </div>
      {info.expired && <div className="note warn">Your paid plan expired on {dFmt(info.until!)}. You are on Free until you renew.</div>}
      {pend && <div className="note">Payment of {R(pend.amt)} for {planName(site, pend.plan)} (ref {pend.utr}) is waiting for the Super admin to verify it. Your plan switches once it is approved.</div>}
      {rejNote && <div className="note warn">Your last payment (ref {info.rej!.utr}) could not be verified: {info.rej!.reason}. Please check the transaction ID and try again.</div>}
      <div className="plg">{site.plans.map((p, i) => {
        const isCur = p.id === plan, amt = amtOf(p), up = i > ci, ft = FEATS.filter((f) => p.ft.includes(f.k));
        let btn: React.ReactNode;
        const payBtns = (label: string, primary: boolean) => <>
          {online && <button className={"btn block" + (primary ? "" : " g")} disabled={!!busy} onClick={() => payOnline(p)}><Icon n="zap" s={15} />{busy === p.id ? "Opening Razorpay…" : `${label} · ${R(amt)}`}</button>}
          {manual && <button className={"btn block" + (online || !primary ? " g" : "") + (online ? " sm" : "")} style={online ? { marginTop: 6 } : undefined} onClick={() => setPay(p)}>{online ? "Or pay by UPI and upload screenshot" : `${label} · ${R(amt)}`}</button>}
          {!online && !manual && <button className="btn g block" disabled>Payments not set up yet</button>}
        </>;
        if (isCur) btn = <><button className="btn g block" disabled>Current plan</button>{amt > 0 && info.until && !demo && !me?.viaCo && <div style={{ marginTop: 6 }}>{payBtns("Renew", false)}</div>}</>;
        else if (pend && !demo) btn = <button className="btn g block" disabled>Payment pending</button>;
        else if (amt > 0) btn = <>{payBtns(up ? "Upgrade" : "Switch", up)}{demo && <button className="btn g sm block" style={{ marginTop: 6 }} onClick={() => request(p.id)}>Preview features</button>}</>;
        else if (p.id === "free") btn = <button className="btn g block" onClick={() => request(p.id)}>{demo ? "Preview this plan" : info.want === p.id ? "Requested" : "Switch to Free"}</button>;
        else btn = <button className={"btn block" + (up ? "" : " g")} disabled={!demo && info.want === p.id} onClick={() => request(p.id)}>{demo ? "Preview this plan" : info.want === p.id ? "Requested" : "Request " + p.n}</button>;
        return (
          <div key={p.id} className={"card plan" + (p.pop ? " pop" : "") + (isCur ? " cur" : "")}>
            {p.pop && <span className="tag">MOST POPULAR</span>}
            <span className="gi" style={{ "--c": FC[i % 4], width: 46, height: 46 } as React.CSSProperties}><Icon n={PLAN_ICONS[i % 4]} s={22} /></span>
            <h3>{p.n} {isCur && <span className="pill" style={{ "--c": "#067A55" } as React.CSSProperties}>Your plan</span>}</h3>
            <div className="price">{amt > 0 ? priceTxt({ ...p, amt }) : priceTxt(p) || <span className="mut" style={{ fontSize: 15 }}>Price on request</span>}</div>
            <p className="mut small" style={{ margin: 0 }}>{p.d}</p>
            <ul>{(ft.length ? ft.map((f) => f.l) : ["Core features"]).concat(p.f.filter(Boolean)).map((x) => <li key={x}><Icon n="check" s={15} />{x}</li>)}</ul>
            <div style={{ marginTop: "auto" }}>{btn}</div>
          </div>
        );
      })}</div>
      <div className="card" id="payh"><h2><Icon n="cash" />Payment history</h2>
        {(() => {
          const L = [...info.hist.map((x) => ({ ...x, s: "ok" as const })), ...(pend ? [{ ...pend, s: "wait" as const }] : []), ...(done && demo ? [{ ...done, s: "wait" as const }] : [])].sort((a, b) => b.t - a.t);
          const ST = { ok: ["Approved", "#067A55", "check"], wait: ["Waiting for verification", "#B7791F", "calendar"] } as const;
          return L.length ? L.map((x, i) => <div className="tx" key={i}><span className="ch sm" style={{ "--c": ST[x.s][1] } as React.CSSProperties}><Icon n={ST[x.s][2]} s={16} /></span><div className="grow"><b>{planName(site, x.plan)} · {R(x.amt)}</b><div className="mut">{dFmt(x.t)} · ref {x.utr}</div></div><span className="pill" style={{ "--c": ST[x.s][1] } as React.CSSProperties}>{ST[x.s][0]}</span></div>)
            : <p className="mut">No payments yet. When you upgrade, your payments and their status appear here.</p>;
        })()}
      </div>
      <div className="card"><h2><Icon n="check" />What your plan includes</h2>
        {FEATS.map((f) => <div className="tx" key={f.k}><div className="grow"><b>{f.l}</b><div className="mut">{f.d}</div></div><span className="pill" style={{ "--c": c.can(f.k) ? "#067A55" : "#64748B" } as React.CSSProperties}>{c.can(f.k) ? "Included" : "Not included"}</span></div>)}
      </div>
      {pay && <PayDialog c={c} p={pay} amt={amtOf(pay)} close={() => setPay(null)} done={(r) => { setPay(null); setDone(r); if (!demo) setInfo((x) => ({ ...x, pending: r })); }} />}
      {done && (
        <Dialog title="Thank you for your payment" onClose={() => setDone(null)}>
          <div style={{ textAlign: "center" }}><span className="gi" style={{ "--c": "#067A55" } as React.CSSProperties}><Icon n="check" s={26} /></span><p className="mut">We have received your payment details and screenshot. Your plan switches as soon as the Super admin verifies the payment.</p></div>
          {([["Plan", planName(site, done.plan)], ["Amount", R(done.amt)], ["Transaction ID", done.utr]] as const).map(([k, v]) => <div className="tx" key={k}><span className="mut grow">{k}</span><b>{v}</b></div>)}
          <div className="tx"><span className="mut grow">Status</span><span className="pill" style={{ "--c": "#B7791F" } as React.CSSProperties}>Waiting for verification</span></div>
          {demo && <p className="small mut">Demo: nothing is paid or sent. Log in as the demo Super admin to see the Payments screen.</p>}
          <div className="row" style={{ justifyContent: "flex-end", marginTop: 10 }}><button className="btn" onClick={() => setDone(null)}>Done</button></div>
        </Dialog>
      )}
    </>
  );
}

function PayDialog({ c, p, amt, close, done }: { c: Ctx; p: Plan; amt: number; close: () => void; done: (r: PayRec) => void }) {
  const demo = !!c.L.demo, pay = demo && !c.site.pay.upi ? { upi: "trueledger@demo", name: "True Ledger (demo)", note: "Demo only: no real payment is made." } : c.site.pay;
  const link = `upi://pay?pa=${encodeURIComponent(pay.upi)}&pn=${encodeURIComponent(pay.name || "True Ledger")}&am=${amt}&cu=INR&tn=${encodeURIComponent("True Ledger " + p.n)}`;
  const [qr, setQr] = useState(""), [utr, setUtr] = useState(""), [file, setFile] = useState<File | null>(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [cp, setCp] = useState(false);
  useEffect(() => { if (pay.upi) QRCode.toString(link, { type: "svg", margin: 0 }).then(setQr).catch(() => {}); }, [link, pay.upi]);
  if (!pay.upi) return <Dialog title="Payments are not set up yet" onClose={close}><p className="mut">Your Super admin has not added a payment method yet. Please ask them to finish setting it up.</p></Dialog>;
  const submit = async () => {
    const u = utr.trim().toUpperCase();
    if (!/^[A-Z0-9]{8,24}$/.test(u)) return setMsg("Enter the UPI transaction ID, 8 to 24 letters or numbers.");
    if (!file) return setMsg("Please upload the payment screenshot.");
    setBusy(true); setMsg("Preparing screenshot…");
    try {
      const shot = await readImage(file);
      const rec = { plan: p.id, amt, per: p.per, utr: u, t: Date.now() };
      if (!demo) {
        const r = await fetch("/api/me/pay", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan: p.id, utr: u, shot }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || "Could not submit. Please try again.");
      }
      done(rec);
    } catch (e) { setMsg((e as Error).message); setBusy(false); }
  };
  return (
    <Dialog title={"Upgrade to " + p.n} onClose={close}>
      <div className="hx" style={{ margin: "0 0 12px" }}><div><div className="k">Amount to pay</div><div className="big">{R(amt)}</div><div className="sub">{priceTxt({ ...p, amt })}</div></div></div>
      <div className="row" style={{ gap: 16, alignItems: "center" }}>
        <div className="qr" style={{ width: 150, padding: 10, background: "#fff", borderRadius: 14 }} dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="UPI QR code" />
        <div style={{ flex: 1, minWidth: 200 }}>
          <p style={{ margin: "0 0 6px" }}><b>1. Pay with any UPI app</b></p>
          <p className="mut small" style={{ margin: "0 0 8px" }}>Scan the code, or pay to <b>{pay.upi}</b>{pay.name ? ` (${pay.name})` : ""}. Pay exactly {R(amt)}.</p>
          <div className="row" style={{ gap: 6 }}><button className="btn sm" onClick={() => navigator.clipboard?.writeText(pay.upi).then(() => setCp(true))}>{cp ? "Copied" : "Copy UPI ID"}</button><a className="btn g sm" href={link}>Open UPI app</a></div>
        </div>
      </div>
      <p style={{ margin: "14px 0 4px" }}><b>2. Enter the UPI transaction ID</b></p>
      <input value={utr} onChange={(e) => setUtr(e.target.value)} maxLength={24} placeholder="UPI reference (UTR), 8 to 24 characters" autoComplete="off" />
      {pay.note && <div className="mut small">{pay.note}</div>}
      <p style={{ margin: "14px 0 4px" }}><b>3. Upload the payment screenshot</b></p>
      <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <div className="mut small">{file ? <>Selected: <b>{file.name}</b></> : "Required. A clear screenshot of the successful payment, showing the amount and transaction ID."}</div>
      <div className="small exp" role="alert" style={{ minHeight: 18, margin: "8px 0" }}>{msg}</div>
      <div className="row" style={{ gap: 8, justifyContent: "flex-end" }}><button className="btn g" onClick={close}>Cancel</button><button className="btn" disabled={busy} onClick={submit}><Icon n="check" s={16} />I have paid, submit</button></div>
      <p className="mut small">Your plan switches after the Super admin verifies the payment.</p>
    </Dialog>
  );
}
