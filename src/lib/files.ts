import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Files on the server's disk (a Docker volume in production). `logos` is public; `proofs` is served
 * only through short-lived signed links handed to the merchant who owns the folder.
 */
export const BUCKETS = ["logos", "proofs"] as const;
export type Bucket = (typeof BUCKETS)[number];

const root = () => process.env.STORAGE_DIR ?? path.join(process.cwd(), ".data", "uploads");

function safePath(bucket: Bucket, p: string) {
  if (!/^[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,120}$/.test(p) || p.includes("..")) throw new Error("bad path");
  return path.join(root(), bucket, p);
}

/** The browser's declared type is not trusted: the bytes must really be a PNG, JPEG or WEBP. */
function isImage(buf: Buffer) {
  const png = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const jpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const webp = buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP";
  return png || jpg || webp;
}

export async function saveFile(bucket: Bucket, p: string, file: File) {
  const full = safePath(bucket, p);
  const buf = Buffer.from(await file.arrayBuffer());
  if (!isImage(buf)) throw new Error("not an image");
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buf);
}

export async function readStored(bucket: Bucket, p: string) {
  return readFile(safePath(bucket, p));
}

/** Site-relative, so stored links survive a domain change (qrpay.mohameddesign.com → qrpay.tech). */
export const publicUrl = (bucket: Bucket, p: string) => `/files/${bucket}/${p}`;

const sign = (bucket: string, p: string, exp: number) =>
  createHmac("sha256", process.env.SESSION_SECRET ?? "").update(`${bucket}/${p}:${exp}`).digest("base64url");

export function signedUrl(bucket: Bucket, p: string, seconds: number) {
  const exp = Math.floor(Date.now() / 1000) + seconds;
  return `${publicUrl(bucket, p)}?exp=${exp}&sig=${sign(bucket, p, exp)}`;
}

export function checkSignature(bucket: string, p: string, exp: string | null, sig: string | null) {
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const a = Buffer.from(sign(bucket, p, Number(exp)));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
