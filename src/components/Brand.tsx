import Icon, { type IconName } from "./Icon";

/** True Ledger mark: a ledger book with a bookmark and a rupee coin. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="True Ledger logo" className="logo-mark">
      <defs>
        <linearGradient id="tlg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#12305A" />
          <stop offset="1" stopColor="#0B1F3A" />
        </linearGradient>
      </defs>
      <rect x=".5" y=".5" width="63" height="63" rx="15" fill="#fff" stroke="#D5DFE8" />
      <rect x="11" y="10" width="38" height="44" rx="7" fill="url(#tlg)" />
      <rect x="11" y="10" width="9" height="44" rx="4.5" fill="#081629" />
      <rect x="25" y="26" width="17" height="3.4" rx="1.7" fill="#5EDDB0" />
      <rect x="25" y="33" width="20" height="3.4" rx="1.7" fill="#fff" opacity=".9" />
      <path d="M34 10h7v14l-3.5-3-3.5 3z" fill="#F5B83D" />
      <circle cx="46" cy="45" r="12" fill="#10B981" stroke="#fff" strokeWidth="3" />
      <path d="M40.5 40.5h11M40.5 44.5h11M41.5 40.5h4a3.4 3.4 0 0 1 0 6.8h-4l7 6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ size = 40 }: { size?: number }) {
  return (
    <span className="wordmark">
      <Logo size={size} />
      <b>
        True <em>Ledger</em>
      </b>
    </span>
  );
}

/* Bank logos: known Indian banks and wallets get their colours and short name. */
const BK: [string, string, string][] = [
  ["state bank", "SBI", "#1F5FA8"], ["sbi", "SBI", "#1F5FA8"], ["hdfc", "HDFC", "#0B4F94"], ["icici", "ICICI", "#F37021"],
  ["axis", "AXIS", "#97144D"], ["kotak", "KOTAK", "#E31837"], ["pnb", "PNB", "#A6192E"], ["punjab", "PNB", "#A6192E"],
  ["baroda", "BoB", "#F26B21"], ["canara", "CAN", "#0A6EB4"], ["union", "UBI", "#D22630"], ["idfc", "IDFC", "#9D1D25"],
  ["yes bank", "YES", "#0A4D8C"], ["indusind", "IND", "#7B2D3F"], ["bank of india", "BOI", "#1B4F9C"], ["odisha gramya", "OGB", "#0E7A3E"],
  ["utkal", "UGB", "#2E7D32"], ["paytm", "Paytm", "#00B9F1"], ["phonepe", "PhPe", "#5F259F"], ["google pay", "GPay", "#4285F4"], ["gpay", "GPay", "#4285F4"],
  ["amazon", "APay", "#232F3E"],
];
export const BANKS = ["State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Mahindra Bank", "Punjab National Bank", "Bank of Baroda", "Canara Bank", "Union Bank of India", "IDFC FIRST Bank", "Yes Bank", "IndusInd Bank", "Bank of India", "Odisha Gramya Bank", "Utkal Grameen Bank", "Paytm Wallet", "PhonePe Wallet", "Amazon Pay"];

export function BankLogo({ name, type, sm }: { name: string; type?: string; sm?: boolean }) {
  const s = (name || "").toLowerCase(), b = BK.find((x) => s.includes(x[0]));
  const cls = "bl" + (sm ? " sm" : "");
  if (b) return <span className={cls} style={{ "--b": b[2] } as React.CSSProperties} title={b[1]}>{b[1]}</span>;
  const n: IconName = type === "Cash" ? "cash" : type === "Wallet" ? "wallet" : "bank";
  return <span className={cls} style={{ "--b": type === "Cash" ? "#067A55" : type === "Wallet" ? "#8B5CF6" : "#55657A" } as React.CSSProperties}><Icon n={n} s={sm ? 12 : 20} /></span>;
}

/* Category chips */
export const CI: Record<string, [IconName, string]> = {
  "Home & Living": ["home", "#087F5B"], "Food & Grocery": ["cart", "#F59E0B"], "Transport & Vehicle": ["car", "#0EA5E9"],
  "Health & Personal": ["heart", "#E5484D"], "Education & Family": ["book", "#8B5CF6"], Shopping: ["bag", "#EC4899"],
  "Bills & Utilities": ["zap", "#EAB308"], "Business & Other": ["briefcase", "#14B8A6"], Salary: ["cash", "#067A55"],
  Business: ["briefcase", "#0E9F8E"], Freelance: ["laptop", "#8B5CF6"], Rental: ["key", "#F59E0B"], Investment: ["trend", "#10B981"],
  Refund: ["undo", "#06B6D4"], "Other income": ["coin", "#64748B"],
};
export const catColor = (c: string) => (CI[c] || ["coin", "#64748B"])[1];

export function Chip({ n, c, size = "md" }: { n: IconName; c: string; size?: "xs" | "sm" | "md" }) {
  return (
    <span className={"ch " + size} style={{ "--c": c } as React.CSSProperties}>
      <Icon n={n} s={size === "xs" ? 14 : size === "sm" ? 17 : 20} />
    </span>
  );
}
export function CatChip({ cat, size }: { cat: string; size?: "xs" | "sm" | "md" }) {
  const x = CI[cat] || ["coin", "#64748B"];
  return <Chip n={x[0]} c={x[1]} size={size} />;
}

export function GradIcon({ n, c, s = 26 }: { n: IconName; c: string; s?: number }) {
  return (
    <span className="gi" style={{ "--c": c } as React.CSSProperties}>
      <Icon n={n} s={s} />
    </span>
  );
}

export function LrCredit() {
  return (
    <p className="lrc">
      Designed &amp; Developed by{" "}
      <a className="lrb" href="https://www.lrtechnology.in" target="_blank" rel="noopener noreferrer">
        L R TECHNOLOGY
      </a>
    </p>
  );
}
