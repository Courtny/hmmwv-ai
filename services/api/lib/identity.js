import { createHmac, createHash, randomUUID } from "node:crypto";

/** Stable on every instance, so a missing secret never splits one browser into many people. */
const FALLBACK_KEY = "hmmwv-presence-fallback-key";
export const signingKey = () => process.env.PRESENCE_SECRET || FALLBACK_KEY;

const sign = (uuid) => createHmac("sha256", signingKey()).update(uuid).digest("hex").slice(0, 32);

/** The visitor id from a valid `presence` cookie, or null. */
export function readId(cookieHeader) {
  const raw = (cookieHeader || "").split(/;\s*/).find((c) => c.startsWith("presence="));
  if (!raw) return null;
  const [uuid, mac] = decodeURIComponent(raw.slice(9)).split(".");
  if (!/^[0-9a-f-]{36}$/.test(uuid || "") || mac !== sign(uuid)) return null;
  return uuid;
}

export const newId = () => randomUUID();

export function cookieFor(uuid) {
  const secure = process.env.VERCEL || process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `presence=${uuid}.${sign(uuid)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${secure}`;
}

/** What the log keeps instead of the raw id. */
export const hashId = (uuid) => createHash("sha256").update(`${signingKey()}:${uuid}`).digest("hex").slice(0, 16);
