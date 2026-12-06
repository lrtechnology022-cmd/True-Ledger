import "server-only";
import { storage } from "./storage";
import { getUser, ownPlan, saveUser, serial, type User } from "./auth";
import { open, seal } from "./secure";
import { DEF_SITE, normSite, type SiteConfig } from "./site";

/* Website settings, the admin activity log, pending payments and who is online. */
const db = () => storage();

export async function getSite(): Promise<SiteConfig> {
  try { return normSite((await db().getJSON("config/site.json")) || DEF_SITE); } catch { return DEF_SITE; }
}
export const saveSite = (c: SiteConfig) => db().setJSON("config/site.json", c);

export interface LogEntry { t: number; a: string; m: string; by: string }
export const getLog = async () => (await db().getJSON<LogEntry[]>("config/log.json")) || [];
export async function logA(a: string, m: string, by = "Super admin") {
  try { const L = await getLog(); L.unshift({ t: Date.now(), a, m, by }); await db().setJSON("config/log.json", L.slice(0, 300)); } catch (e) { console.error(e); }
}

/** A payment a user submitted, waiting for the Super admin to check it. */
export interface PayReq { plan: string; amt: number; per: string; utr: string; t: number; name: string; shot: string }
export const getPay = (id: string) => db().getJSON<PayReq>(`pay/${id}.json`);
export const savePay = (id: string, p: PayReq) => db().setJSON(`pay/${id}.json`, p);
export const delPay = (id: string) => db().delete(`pay/${id}.json`);
export async function listPays(): Promise<Record<string, PayReq>> {
  const keys = (await db().list("pay/")).filter((k) => k.endsWith(".json"));
  const out: Record<string, PayReq> = {};
  await Promise.all(keys.map(async (k) => { const p = await db().getJSON<PayReq>(k); if (p) out[k.split("/").pop()!.replace(/\.json$/, "")] = p; }));
  return out;
}

/** Who is on the website or in the app right now (kept in memory: the service runs as one instance). */
export interface Seen { sid: string; uid?: string; name: string; plan?: string; app: boolean; t: number }
const seen = ((globalThis as unknown as { __tlSeen?: Map<string, Seen> }).__tlSeen ??= new Map<string, Seen>());
export function ping(x: Seen) {
  seen.set(x.uid || x.sid, x);
  if (seen.size > 3000) for (const [k, v] of seen) if (Date.now() - v.t > 3e5) seen.delete(k);
}
export const online = () => [...seen.values()].filter((x) => Date.now() - x.t < 150e3);

/* ---------- Razorpay keys: the Key ID is public, the secrets are stored sealed (AES-256-GCM) ---------- */

interface Sealed { keyId: string; secret?: string; webhook?: string; last4?: string; updated?: number }
export const getPaySecrets = async () => (await db().getJSON<Sealed>("config/pay-secrets.json")) || { keyId: "" };
export async function savePaySecrets(keyId: string, secret?: string, webhook?: string, clear = false) {
  const cur = await getPaySecrets();
  const next: Sealed = clear ? { keyId: "" } : { ...cur, keyId, updated: Date.now() };
  if (!clear && secret) { next.secret = await seal(secret); next.last4 = secret.slice(-4); }
  if (!clear && webhook) next.webhook = await seal(webhook);
  await db().setJSON("config/pay-secrets.json", next);
  return next;
}
/** Decrypted Razorpay keys, or null when not set up. Only ever used on the server. */
export async function razorpay() {
  const s = await getPaySecrets();
  if (!s.keyId || !s.secret) return null;
  try { return { keyId: s.keyId, secret: await open(s.secret), webhook: s.webhook ? await open(s.webhook) : "" }; } catch (e) { console.error("Razorpay secret could not be decrypted", e); return null; }
}

/** Razorpay orders we created, so a payment can only switch the plan it was created for. */
export interface RzpOrder { id: string; uid: string; plan: string; amt: number; per: string; t: number; status: "created" | "paid"; payId?: string }
export const getOrder = (id: string) => (/^order_[A-Za-z0-9]+$/.test(id) ? db().getJSON<RzpOrder>(`rzp/${id}.json`) : Promise.resolve(null));
export const saveOrder = (o: RzpOrder) => db().setJSON(`rzp/${o.id}.json`, o);

/** Switch a user to a paid plan after a verified payment: a month or a year from today (or from the current end date when renewing). */
export function applyPaid(uid: string, r: { plan: string; amt: number; per: string; utr: string; ref: number }, by: string) {
  return serial(async () => {
    const u = await getUser(uid);
    if (!u) throw new Error("User not found");
    if ((u.hist || []).some((h) => h.ref === r.ref || h.utr === r.utr)) return u;
    const now = Date.now(), old = u.until || 0, from = ownPlan(u) === r.plan && old > now ? old : now;
    const next: User = { ...u, plan: r.plan, until: r.per === "month" ? from + 30 * 864e5 : r.per === "year" ? from + 365 * 864e5 : null, want: u.want === r.plan ? undefined : u.want,
      hist: [...(u.hist || []), { plan: r.plan, amt: r.amt, per: r.per, utr: r.utr, t: now, ref: r.ref, by }] };
    await saveUser(next);
    return next;
  });
}

/* ---------- companies: a paid plan applied to every member ---------- */
export interface CoPay { plan: string; amt: number; ref: string; t: number; until: number | null; by: string }
export interface Company { id: string; name: string; email?: string; note?: string; plan: string; until: number | null; members: string[]; created: number; hist: CoPay[] }
export const getCompany = (id: string) => (/^[a-z0-9]{6,32}$/.test(id) ? db().getJSON<Company>(`companies/${id}.json`) : Promise.resolve(null));
export const saveCompany = (c: Company) => db().setJSON(`companies/${c.id}.json`, c);
export const delCompany = (id: string) => db().delete(`companies/${id}.json`);
export async function listCompanies(): Promise<Company[]> {
  const keys = (await db().list("companies/")).filter((k) => k.endsWith(".json"));
  return (await Promise.all(keys.map((k) => db().getJSON<Company>(k)))).filter((c): c is Company => !!c).sort((a, b) => b.created - a.created);
}
/** Writes the company's name and plan onto each member (and clears it from users no longer in it). */
export async function syncMembers(c: Company | null, removed: string[] = []) {
  for (const id of removed) { const u = await getUser(id); if (u && u.co && (!c || u.co.id === c.id)) await saveUser({ ...u, co: undefined }); }
  if (!c) return;
  for (const id of c.members) { const u = await getUser(id); if (u) await saveUser({ ...u, co: { id: c.id, name: c.name, plan: c.plan, until: c.until } }); }
}

/** Razorpay API base (overridable only for local testing). */
export const RZP_API = process.env.RAZORPAY_API || "https://api.razorpay.com";
