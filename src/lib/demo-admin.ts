import { DEF_SITE, type SiteConfig } from "./site";

/* Sample data for the demo Super admin login (admin@trueledger.demo). Nothing here is real or saved. */
export interface AUser {
  id: string; name: string; email: string; mobile: string; joined: number; last?: number; status: "active" | "suspended";
  acct?: string; plan: string; want?: string; until?: number | null; expired?: boolean; photo?: string; resetReq?: number;
  hist?: { plan: string; amt: number; per: string; utr: string; t: number; ref: number; by: string }[];
  rej?: { ref: number; utr: string; t: number; reason: string };
  own?: string; viaCo?: boolean; co?: { id: string; name: string; plan?: string; until?: number | null };
}
export interface ACompany { id: string; name: string; email?: string; note?: string; plan: string; until: number | null; members: string[]; created: number; hist: { plan: string; amt: number; ref: string; t: number; until: number | null; by: string }[] }
export interface ARzp { keyId: string; hasSecret: boolean; last4: string; hasWebhook: boolean; on: boolean }
export interface APay { plan: string; amt: number; per: string; utr: string; t: number; name: string; shot?: string }
export interface ALog { t: number; a: string; m: string; by: string }
export interface AOnline { sid: string; uid?: string; name: string; plan?: string; app: boolean; t: number }
export interface AData { users: AUser[]; pays: Record<string, APay>; log: ALog[]; site: SiteConfig; online: AOnline[]; companies: ACompany[]; rzp: ARzp }

const NAMES = ["Aarav Mehta", "Diya Sharma", "Rohan Das", "Ananya Iyer", "Kabir Singh", "Meera Nair", "Vihaan Gupta", "Ishita Roy", "Arjun Patel", "Sneha Reddy", "Rahul Verma", "Priya Banerjee"];
const PL = ["free", "free", "free", "plus", "free", "premium", "family", "free", "plus", "free", "premium", "free"];
const hue = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const sil = (h: number) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'><rect width='80' height='80' fill='hsl(${h} 60% 84%)'/><circle cx='40' cy='32' r='15' fill='hsl(${h} 45% 36%)'/><path d='M10 80c2-21 15-29 30-29s28 8 30 29z' fill='hsl(${h} 45% 36%)'/></svg>`);
export const SHOT0 = "data:image/svg+xml;utf8," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='360' height='640'><rect width='360' height='640' fill='#F4F7FB'/><rect x='30' y='80' width='300' height='400' rx='22' fill='#fff' stroke='#E1E8F0'/><circle cx='180' cy='160' r='34' fill='#067A55'/><path d='M164 160l12 12 22-24' fill='none' stroke='#fff' stroke-width='7' stroke-linecap='round' stroke-linejoin='round'/><text x='180' y='235' font-family='Arial' font-size='20' font-weight='700' text-anchor='middle' fill='#0B1F3A'>Payment successful</text><text x='180' y='275' font-family='Arial' font-size='15' text-anchor='middle' fill='#55657A'>Sample screenshot (demo)</text></svg>");

export function demoOnline(users: AUser[]): AOnline[] {
  const now = Date.now();
  return users.filter(() => Math.random() < 0.6).map((u): AOnline => ({ sid: u.id, uid: u.id, name: u.name, plan: u.plan, app: Math.random() < 0.7, t: now }))
    .concat(Array.from({ length: 1 + Math.floor(Math.random() * 4) }, (_, i): AOnline => ({ sid: "v" + i, name: "Visitor", app: false, t: now })));
}

export function demoAdminData(): AData {
  const now = Date.now(), d = 864e5;
  const users: AUser[] = NAMES.map((n, i) => {
    const id = "d" + i;
    return {
      id, name: n, email: n.split(" ")[0].toLowerCase() + "@example.com", mobile: "+91" + String(9000000000 + ((i * 7919 + 1234567) % 900000000)),
      joined: now - i * 13 * d, last: now - i * i * 7e6, status: i === 9 ? "suspended" : "active", plan: PL[i],
      acct: i % 5 === 1 ? "FAMILY" : i % 7 === 3 ? "BOTH" : "PERSONAL", want: i % 4 === 1 ? "family" : i % 5 === 2 ? "premium" : undefined,
      photo: i % 3 === 2 ? undefined : sil(hue(id)), until: PL[i] !== "free" ? now + (10 + i) * d : null, resetReq: i === 7 ? now - 3e6 : undefined,
    };
  });
  users[0].hist = [{ plan: "plus", amt: 99, per: "month", utr: "399887766554", t: now - 3 * d, ref: now - 3 * d - 4e6, by: "Super admin" }];
  users[5].hist = [{ plan: "premium", amt: 149, per: "month", utr: "399887766001", t: now - 9 * d, ref: now - 9 * d - 4e6, by: "Super admin" }];
  users[8].hist = [{ plan: "plus", amt: 99, per: "month", utr: "399887712345", t: now - 40 * d, ref: now - 40 * d - 4e6, by: "Super admin" }];
  users[6].hist = [{ plan: "family", amt: 199, per: "month", utr: "399887799911", t: now - 70 * d, ref: now - 70 * d - 4e6, by: "Super admin" }];
  const pays: Record<string, APay> = {
    d1: { plan: "plus", amt: 99, per: "month", utr: "412345678901", t: now - 36e5, name: "Diya Sharma", shot: SHOT0 },
    d3: { plan: "family", amt: 199, per: "month", utr: "412345678999", t: now - 72e5, name: "Ananya Iyer", shot: SHOT0 },
  };
  const site: SiteConfig = { ...DEF_SITE, plans: DEF_SITE.plans.map((p) => ({ ...p, amt: ({ plus: 99, premium: 149, family: 199 } as Record<string, number>)[p.id] || 0 })), pay: { upi: "trueledger@demo", name: "True Ledger (demo)", note: "Demo only: no real payment is made." } };
  const log: ALog[] = [
    { t: now - 18e5, a: "plan", m: "Aarav Mehta: Free to Plus", by: "Super admin" },
    { t: now - 18e6, a: "approve", m: "Diya Sharma: upgrade to Family approved", by: "Super admin" },
    { t: now - d, a: "publish", m: "Website settings published", by: "Super admin" },
    { t: now - 2 * d, a: "suspend", m: "Suspended Sneha Reddy", by: "Super admin" },
  ];
  const companies: ACompany[] = [
    { id: "co1demo", name: "Mehta Traders Pvt Ltd", email: "accounts@mehtatraders.example", note: "12 staff, paid yearly", plan: "premium", until: now + 200 * d, members: ["d0", "d4", "d7"], created: now - 60 * d, hist: [{ plan: "premium", amt: 4999, ref: "INV-2026-031", t: now - 20 * d, until: now + 200 * d, by: "Super admin" }] },
    { id: "co2demo", name: "Sunrise Clinic", plan: "free", until: null, members: ["d2"], created: now - 5 * d, hist: [] },
  ];
  companies.forEach((c) => c.members.forEach((m) => { const u = users.find((x) => x.id === m); if (u) { u.own = u.plan; u.co = { id: c.id, name: c.name, plan: c.plan, until: c.until }; if (c.plan !== "free") { u.plan = c.plan; u.viaCo = true; } } }));
  users.forEach((u) => { if (!u.own) u.own = u.plan; });
  return { users, pays, log, site, online: demoOnline(users), companies, rzp: { keyId: "rzp_test_DemoKey123", hasSecret: true, last4: "x9Qa", hasWebhook: false, on: true } };
}
