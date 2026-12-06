import "server-only";
import { randomInt } from "node:crypto";
import { HttpError } from "./auth";

/** Sign-up mobile codes, kept in memory for 5 minutes (single instance). */
const codes = ((globalThis as unknown as { __tlOtp?: Map<string, { c: string; exp: number; tries: number }> }).__tlOtp ??= new Map());
export function newOtp(mobile: string) {
  const c = String(randomInt(0, 1e6)).padStart(6, "0");
  codes.set(mobile, { c, exp: Date.now() + 5 * 60e3, tries: 0 });
  if (codes.size > 2000) for (const [k, v] of codes) if (v.exp < Date.now()) codes.delete(k);
  return c;
}
export function checkOtp(mobile: string, code: string) {
  const o = codes.get(mobile);
  if (!o || o.exp < Date.now()) throw new HttpError(400, "This code has expired. Request a new one.");
  if (o.tries >= 5) throw new HttpError(400, "Too many wrong attempts. Request a new code.");
  if (o.c !== code) { o.tries++; throw new HttpError(400, `That code is not correct. ${5 - o.tries} attempt${5 - o.tries === 1 ? "" : "s"} left.`); }
  codes.delete(mobile);
}
