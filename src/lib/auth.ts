import "server-only";
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { storage } from "./storage";

/* One login for everyone. The session cookie says who is signed in: a user ("u") or the Super admin ("a").
   Storage layout (under true-ledger/ in the bucket, or .data/ locally):
     config/admin.json        Super admin email + password hash
     config/index.json        email / mobile → user id
     users/<id>.json          user account (no ledger data)
     ledgers/<id>.json        the user's private ledger                                              */

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
export const SESSION_COOKIE = "tl_session";
const SESSION_DAYS = 30;

export interface AdminCred { email: string; name: string; hash: string; v: number }
export interface PayRec { plan: string; amt: number; per: string; utr: string; t: number; ref: number; by: string }
export interface User {
  id: string; name: string; email: string; mobile: string; hash: string; v: number;
  joined: number; last?: number; status: "active" | "suspended";
  /** Account type chosen at sign-up, the confirmed plan, a requested plan and paid-plan details. */
  acct?: "PERSONAL" | "FAMILY" | "BOTH"; plan?: string; want?: string; until?: number | null;
  hist?: PayRec[]; rej?: { ref: number; utr: string; t: number; reason: string }; photo?: string; resetReq?: number;
  /** Company membership: while the company's paid plan is active, it applies to this user. */
  co?: { id: string; name: string; plan?: string; until?: number | null };
}
export type PublicUser = Omit<User, "hash" | "v"> & { plan: string; own: string; viaCo: boolean; expired: boolean };
const coActive = (u: User) => !!(u.co?.plan && u.co.plan !== "free" && (!u.co.until || u.co.until > Date.now()));
/** The plan in force: an active company plan first, then the user's own (a paid plan past its end date falls back to Free). */
export const planOf = (u: User) => (coActive(u) ? u.co!.plan! : u.plan && u.plan !== "free" && u.until && u.until < Date.now() ? "free" : u.plan || "free");
export const ownPlan = (u: User) => (u.plan && u.plan !== "free" && u.until && u.until < Date.now() ? "free" : u.plan || "free");
export const pub = ({ hash: _h, v: _v, ...u }: User): PublicUser => ({ ...u, own: u.plan || "free", plan: planOf(u as User), viaCo: coActive(u as User), expired: !!(u.plan && u.plan !== "free" && u.until && u.until < Date.now()) });
export interface Session { k: "u" | "a"; id: string; v: number; exp: number }

/* ---------- passwords ---------- */
export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await scrypt(pw, salt, 64)).toString("hex")}`;
}
export async function verifyPassword(pw: string, stored: string) {
  const [s, h] = stored.split(":");
  if (!s || !h) return false;
  const expected = Buffer.from(h, "hex");
  return timingSafeEqual(expected, await scrypt(pw, Buffer.from(s, "hex"), expected.length));
}
export function checkPassword(pw: unknown, min = 8): string {
  const p = typeof pw === "string" ? pw : "";
  if (p.length < min || p.length > 100) throw new HttpError(400, `Use a password of ${min} or more characters.`);
  if (new Set(p).size < (min >= 10 ? 5 : 4)) throw new HttpError(400, "That password is too easy to guess.");
  return p;
}

/* ---------- identifiers ---------- */
export const normEmail = (v: unknown) => {
  const s = str(v, 120).toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s) ? s : "";
};
/** Indian mobile in +91XXXXXXXXXX form, or "" when it is not one. */
export const normMobile = (v: unknown) => {
  let s = str(v, 20).replace(/[\s\-().]/g, "");
  if (s.startsWith("+91")) s = s.slice(3);
  else if (/^91\d{10}$/.test(s)) s = s.slice(2);
  s = s.replace(/^0+/, "");
  return /^[6-9]\d{9}$/.test(s) ? "+91" + s : "";
};

/* ---------- data ---------- */
const db = () => storage();
export const getAdmin = () => db().getJSON<AdminCred>("config/admin.json");
export const saveAdmin = (c: AdminCred) => db().setJSON("config/admin.json", c);
export const getUser = (id: string) => (/^[a-z0-9]{6,32}$/.test(id) ? db().getJSON<User>(`users/${id}.json`) : Promise.resolve(null));
export const saveUser = (u: User) => db().setJSON(`users/${u.id}.json`, u);
export async function listUsers(): Promise<User[]> {
  const keys = await db().list("users/");
  const all = await Promise.all(keys.filter((k) => k.endsWith(".json")).map((k) => db().getJSON<User>(k)));
  return all.filter((u): u is User => !!u);
}

type Index = Record<string, string>;
export const getIndex = async () => (await db().getJSON<Index>("config/index.json")) || {};
export const saveIndex = (i: Index) => db().setJSON("config/index.json", i);

/** Writes that touch the shared index run one at a time (the service runs as a single instance). */
let chain: Promise<unknown> = Promise.resolve();
export function serial<T>(fn: () => Promise<T>): Promise<T> {
  const r = chain.then(fn, fn);
  chain = r.catch(() => {});
  return r;
}
export const newId = () => randomBytes(9).toString("hex");

/* ---------- sessions ---------- */
let secretPromise: Promise<string> | null = null;
function getSecret() {
  if (process.env.AUTH_SECRET) return Promise.resolve(process.env.AUTH_SECRET);
  secretPromise ??= (async () => {
    const key = "config/auth-secret.json";
    const saved = await db().getJSON<{ secret: string }>(key);
    if (saved?.secret) return saved.secret;
    const secret = randomBytes(32).toString("hex");
    await db().setJSON(key, { secret });
    return secret;
  })().catch((e) => { secretPromise = null; throw e; });
  return secretPromise;
}
/** Server secret, also the base for encrypting stored payment keys. */
export const serverSecret = () => getSecret();
const sign = async (d: string) => createHmac("sha256", await getSecret()).update(d).digest("base64url");

export async function setSession(res: NextResponse, k: "u" | "a", id: string, v: number) {
  const data = Buffer.from(JSON.stringify({ k, id, v, exp: Date.now() + SESSION_DAYS * 864e5 } satisfies Session)).toString("base64url");
  res.cookies.set(SESSION_COOKIE, `${data}.${await sign(data)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 86400 });
  return res;
}
export function clearSession(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}

/** The signed-in admin or user, or null. A password change or suspension ends old sessions. */
export async function current(): Promise<{ k: "a"; admin: AdminCred } | { k: "u"; user: User } | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const a = Buffer.from(await sign(data)), b = Buffer.from(sig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  let p: Session;
  try { p = JSON.parse(Buffer.from(data, "base64url").toString()); } catch { return null; }
  if (p.exp < Date.now()) return null;
  if (p.k === "a") {
    const c = await getAdmin();
    return c && c.email === p.id && c.v === p.v ? { k: "a", admin: c } : null;
  }
  const u = await getUser(p.id);
  return u && u.v === p.v && u.status === "active" ? { k: "u", user: u } : null;
}

/* ---------- route helpers ---------- */
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (new URL(origin).host !== host) throw new HttpError(403, "Cross-site request blocked.");
}
export async function requireUser(req: Request) {
  if (req.method !== "GET") sameOrigin(req);
  const s = await current();
  if (!s || s.k !== "u") throw new HttpError(401, "Please log in again.");
  return s.user;
}
export async function requireAdmin(req: Request) {
  if (req.method !== "GET") sameOrigin(req);
  const s = await current();
  if (!s || s.k !== "a") throw new HttpError(401, "Please log in again.");
  return s.admin;
}
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try { return await fn(...args); } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: "Something went wrong on the server. Please try again." }, { status: 500 });
    }
  };
}
export async function readJson<T>(req: Request): Promise<T> {
  try { return (await req.json()) as T; } catch { throw new HttpError(400, "Invalid request."); }
}
/** Small per-IP limiter for login and sign-up (single Cloud Run instance). */
const hits = ((globalThis as unknown as { __tlHits?: Map<string, number[]> }).__tlHits ??= new Map<string, number[]>());
export function rateLimit(req: Request, bucket: string, max: number, windowMs: number) {
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const key = bucket + ":" + ip, now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) throw new HttpError(429, "Too many attempts. Please wait a few minutes and try again.");
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
}
export const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const slow = () => new Promise((r) => setTimeout(r, 700));
