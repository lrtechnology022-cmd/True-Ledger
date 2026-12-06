import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { Storage } from "@google-cloud/storage";

/**
 * Key/value storage for JSON documents and binary files (PDF chunks, photos).
 *
 * - In production (Google Cloud Run) it uses a Google Cloud Storage bucket: set BLOB_BUCKET.
 *   Objects are stored under the "true-ledger/" folder of that bucket.
 * - Everywhere else it uses the local `.data/` folder.
 *
 * Force one or the other with STORAGE=gcs or STORAGE=fs.
 */
interface Backend {
  getJSON<T>(key: string): Promise<T | null>;
  setJSON(key: string, value: unknown): Promise<void>;
  getBytes(key: string): Promise<ArrayBuffer | null>;
  setBytes(key: string, data: ArrayBuffer): Promise<void>;
  delete(key: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
}

function isGcs(): boolean {
  const forced = process.env.STORAGE;
  if (forced === "gcs") return true;
  if (forced === "fs") return false;
  return Boolean(process.env.BLOB_BUCKET);
}

function gcsBackend(): Backend {
  const PREFIX = "true-ledger/";
  const bucketName = process.env.BLOB_BUCKET;
  if (!bucketName) throw new Error("BLOB_BUCKET is not configured.");
  const bucket = new Storage().bucket(bucketName);
  const isNotFound = (e: unknown) => (e as { code?: number }).code === 404;
  const read = async (key: string): Promise<Buffer | null> => {
    try {
      const [buf] = await bucket.file(PREFIX + key).download();
      return buf;
    } catch (e) {
      if (isNotFound(e)) return null;
      throw e;
    }
  };
  const write = async (key: string, data: Buffer, contentType: string) => {
    await bucket.file(PREFIX + key).save(data, { resumable: false, contentType });
  };
  return {
    async getJSON<T>(key: string) {
      const buf = await read(key);
      return buf ? (JSON.parse(buf.toString("utf8")) as T) : null;
    },
    async setJSON(key, value) {
      await write(key, Buffer.from(JSON.stringify(value)), "application/json");
    },
    async getBytes(key) {
      const buf = await read(key);
      return buf ? buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer : null;
    },
    async setBytes(key, data) {
      await write(key, Buffer.from(data), "application/octet-stream");
    },
    async delete(key) {
      try {
        await bucket.file(PREFIX + key).delete();
      } catch (e) {
        if (!isNotFound(e)) throw e;
      }
    },
    async list(prefix) {
      const [files] = await bucket.getFiles({ prefix: PREFIX + prefix, autoPaginate: true });
      return files.map((f) => f.name.slice(PREFIX.length));
    },
  };
}

function fsBackend(): Backend {
  const root = path.join(process.cwd(), ".data");
  const file = (key: string) => {
    const p = path.join(root, ...key.split("/"));
    if (!p.startsWith(root)) throw new Error("Bad storage key");
    return p;
  };
  const read = async (key: string) => {
    try {
      return await fs.readFile(file(key));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  };
  const write = async (key: string, data: Buffer | string) => {
    const p = file(key);
    await fs.mkdir(path.dirname(p), { recursive: true });
    const tmp = `${p}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, data);
    await fs.rename(tmp, p);
  };
  return {
    async getJSON<T>(key: string) {
      const buf = await read(key);
      return buf ? (JSON.parse(buf.toString("utf8")) as T) : null;
    },
    async setJSON(key, value) {
      await write(key, JSON.stringify(value));
    },
    async getBytes(key) {
      const buf = await read(key);
      return buf ? buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) : null;
    },
    async setBytes(key, data) {
      await write(key, Buffer.from(data));
    },
    async delete(key) {
      await fs.rm(file(key), { force: true });
    },
    async list(prefix) {
      const dir = file(prefix.replace(/\/$/, ""));
      try {
        const entries = await fs.readdir(dir, { recursive: true, withFileTypes: true });
        return entries
          .filter((e) => e.isFile() && !e.name.endsWith(".tmp"))
          .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join("/"));
      } catch {
        return [];
      }
    },
  };
}

export function storageKind(): "gcs" | "fs" {
  return isGcs() ? "gcs" : "fs";
}

let backend: Backend | null = null;
export function storage(): Backend {
  if (!backend) backend = isGcs() ? gcsBackend() : fsBackend();
  return backend;
}
