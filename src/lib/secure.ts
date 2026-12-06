import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { serverSecret } from "./auth";

/* AES-256-GCM for secrets kept in storage (the Razorpay key secret and webhook secret).
   The key comes from SETTINGS_KEY when set, otherwise from the server's session secret. */
const key = async () => createHash("sha256").update("true-ledger/settings|" + (process.env.SETTINGS_KEY || (await serverSecret()))).digest();

export async function seal(plain: string) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", await key(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), enc.toString("base64url")].join(".");
}
export async function open(sealed: string) {
  const [v, iv, tag, enc] = sealed.split(".");
  if (v !== "v1" || !iv || !tag || !enc) throw new Error("Bad sealed value");
  const d = createDecipheriv("aes-256-gcm", await key(), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(enc, "base64url")), d.final()]).toString("utf8");
}
