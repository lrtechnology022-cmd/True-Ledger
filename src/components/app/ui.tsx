"use client";
import { useEffect, useRef } from "react";
import Icon, { type IconName } from "../Icon";
import { CatChip, Chip, catColor } from "../Brand";
import { type Ledger, type Tx, accName, dateLabel, fmt, isIn, txLabel } from "@/lib/ledger";
import type { FeatKey, SiteConfig } from "@/lib/site";

export type Tab = "dash" | "tx" | "acc" | "loan" | "p2p" | "bud" | "rep" | "fam" | "set";
export interface Me { id: string; name: string; email: string; mobile: string; plan: string; own?: string; viaCo?: boolean; co?: { id: string; name: string; plan?: string; until?: number | null }; want?: string; until?: number | null; expired?: boolean; photo?: string; acct?: string }
export interface Ctx {
  L: Ledger;
  set: (f: (L: Ledger) => Ledger, msg?: string) => void;
  month: string;
  go: (t: Tab, sub?: string) => void;
  toast: (m: string) => void;
  addTx: (preset?: Partial<Tx>) => void;
  hide: boolean;
  /** Plan-based access: what the user's plan includes (set by the Super admin). */
  can: (k: FeatKey) => boolean;
  plan: string; site: SiteConfig; me: Me | null;
  setPlan: (p: string) => void;
  setMe: (m: Me) => void;
}

/** Shown in place of a feature the user's plan does not include. */
export function LockCard({ c, title }: { c: Ctx; title: string }) {
  const p = c.site.plans.find((x) => x.id === c.plan);
  return (
    <div className="card lockc">
      <div className="row" style={{ gap: 12, flexWrap: "nowrap", alignItems: "flex-start" }}>
        <span className="gi" style={{ "--c": "#B7791F", width: 44, height: 44 } as React.CSSProperties}><Icon n="lock" s={20} /></span>
        <div><h2 style={{ margin: 0 }}>{title}</h2><p className="mut" style={{ margin: "4px 0 8px" }}>This is not included in your {p?.n || "Free"} plan. Choose a plan that includes it.</p><button className="btn" onClick={() => c.go("set", "plan")}><Icon n="zap" s={16} />See plans</button></div>
      </div>
    </div>
  );
}

/** Modal built on the native <dialog>: Escape and the backdrop close it, focus is trapped by the browser. */
export function Dialog({ title, onClose, children, wide, foot }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode; wide?: boolean; foot?: React.ReactNode }) {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = r.current!;
    if (!d.open) d.showModal();
    const c = (e: Event) => { e.preventDefault(); onClose(); };
    d.addEventListener("cancel", c);
    return () => d.removeEventListener("cancel", c);
  }, [onClose]);
  return (
    <dialog ref={r} className={"dlg" + (wide ? " wide" : "")} onClick={(e) => e.target === r.current && onClose()}>
      <div className="dlg-h"><h2>{title}</h2><button className="ib" onClick={onClose} aria-label="Close"><Icon n="x" s={18} /></button></div>
      {children}
      {foot && <div className="dlg-f">{foot}</div>}
    </dialog>
  );
}

export function How({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return <details className="how" open={open}><summary><Icon n="info" s={18} />{title}</summary>{children}</details>;
}

export function Empty({ n, title, text, children }: { n: IconName; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <span className="gi" style={{ "--c": "#087F5B" } as React.CSSProperties}><Icon n={n} s={26} /></span>
      <h3 style={{ fontSize: 17, color: "var(--ink)" }}>{title}</h3>
      <p style={{ margin: "6px auto 14px", maxWidth: 380 }}>{text}</p>
      {children}
    </div>
  );
}

const TC: Record<string, [IconName, string]> = { emi: ["percent", "#B7791F"], p2p: ["users", "#8B5CF6"], transfer: ["swap", "#64748B"] };
export function TxIcon({ t }: { t: Tx }) {
  const x = TC[t.type];
  return x ? <Chip n={x[0]} c={x[1]} size="sm" /> : <CatChip cat={t.cat || ""} size="sm" />;
}

export function TxRow({ L, t, onDel, onOpen, hideDate }: { L: Ledger; t: Tx; onDel?: (id: string) => void; onOpen?: (t: Tx) => void; hideDate?: boolean }) {
  const tr = t.type === "transfer", pos = isIn(t);
  return (
    <div className="tx" style={onOpen ? { cursor: "pointer" } : undefined} onClick={onOpen ? () => onOpen(t) : undefined}>
      <TxIcon t={t} />
      <div className="grow">
        <b>{txLabel(L, t)}</b>
        <div className="mut">{hideDate ? "" : dateLabel(t.date) + " · "}{tr ? "" : accName(L, t.acc)}{t.note ? " · " + t.note : ""}{t.by ? " · by " + t.by : ""}</div>
      </div>
      <span className={"amt " + (tr ? "" : pos ? "inc" : "exp")}>{tr ? "" : pos ? "+" : "−"}{fmt(t.amt)}</span>
      {onDel && <button className="ib x" style={{ width: 32, height: 32 }} onClick={(e) => { e.stopPropagation(); onDel(t.id); }} aria-label="Delete entry"><Icon n="trash" s={15} /></button>}
    </div>
  );
}

/** Donut chart of category spending. */
export function Donut({ parts, total, label }: { parts: { k: string; v: number }[]; total: number; label: string }) {
  const R = 58, C = 2 * Math.PI * R;
  let off = 0;
  return (
    <svg viewBox="0 0 150 150" width="160" height="160" role="img" aria-label={label} className="ring" style={{ flex: "none" }}>
      <circle cx="75" cy="75" r={R} fill="none" stroke="var(--ln)" strokeWidth="18" />
      {parts.map((p) => {
        const len = total ? (p.v / total) * C : 0;
        const el = <circle key={p.k} cx="75" cy="75" r={R} fill="none" stroke={catColor(p.k)} strokeWidth="18" strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={-off} transform="rotate(-90 75 75)" strokeLinecap="butt" />;
        off += len;
        return el;
      })}
      <text x="75" y="72" textAnchor="middle" fontSize="19" fontWeight="700" fill="currentColor">{fmt(total)}</text>
      <text x="75" y="91" textAnchor="middle" fontSize="11" fill="currentColor" opacity=".6">spent</text>
    </svg>
  );
}

export function Ring({ pct, size = 110 }: { pct: number; size?: number }) {
  const R = 42, C = 2 * Math.PI * R;
  return (
    <svg width={size} height={size} viewBox="0 0 110 110" role="img" aria-label={`${pct}% reached`} className="ring">
      <circle cx="55" cy="55" r={R} fill="none" stroke="var(--ln)" strokeWidth="12" />
      <circle cx="55" cy="55" r={R} fill="none" stroke={pct >= 100 ? "#067A55" : "#0E9F8E"} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(C * Math.min(100, pct)) / 100} ${C}`} transform="rotate(-90 55 55)" />
      <text x="55" y="62" textAnchor="middle" fontSize="22" fontWeight="700" fill="currentColor">{pct}%</text>
    </svg>
  );
}

export function Money({ v, hide, className }: { v: number; hide?: boolean; className?: string }) {
  return <span className={"num " + (className || "")}>{hide ? "₹ ••••••" : fmt(v)}</span>;
}
