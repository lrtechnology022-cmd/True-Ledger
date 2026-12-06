/* Backup files: plain JSON, or sealed with AES-256-GCM using a key derived from the user's passphrase (PBKDF2, 200 000 rounds). */
import { normalise, type Ledger } from "./ledger";

const b64 = (u: ArrayBuffer | Uint8Array) => {
  const a = u instanceof Uint8Array ? u : new Uint8Array(u);
  let s = "";
  for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function key(pw: string, salt: Uint8Array) {
  const m = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as BufferSource, iterations: 200000, hash: "SHA-256" }, m, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function makeBackup(L: Ledger, pw: string) {
  const at = new Date().toISOString();
  if (!pw) return JSON.stringify({ app: "true-ledger", v: 2, at, enc: false, data: L });
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(pw, salt), new TextEncoder().encode(JSON.stringify(L)));
  return JSON.stringify({ app: "true-ledger", v: 2, at, enc: true, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
}

export async function readBackup(text: string, pw: string): Promise<Ledger> {
  let o: { app?: string; enc?: boolean; data?: Ledger; salt: string; iv: string; ct: string };
  try { o = JSON.parse(text); } catch { throw new Error("This is not a True Ledger backup. Choose the .json file you saved."); }
  // "rupee-ledger" is the name used by the first version of the app.
  if (!o || (o.app !== "true-ledger" && o.app !== "rupee-ledger")) throw new Error("This is not a True Ledger backup.");
  let d: unknown = o.data;
  if (o.enc) {
    if (!pw) throw new Error("This backup is locked. Enter its passphrase.");
    try {
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(o.iv) as BufferSource }, await key(pw, unb64(o.salt)), unb64(o.ct) as BufferSource);
      d = JSON.parse(new TextDecoder().decode(plain));
    } catch { throw new Error("Wrong passphrase or damaged file."); }
  }
  const x = d as Ledger;
  if (!x || !Array.isArray(x.acc) || !Array.isArray(x.tx)) throw new Error("The backup is incomplete.");
  return normalise(x);
}
