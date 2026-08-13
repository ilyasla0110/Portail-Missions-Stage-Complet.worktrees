import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEYLEN = 32;
const PREFIX = "scrypt";

/** Hash moderne : scrypt$N$r$p$saltHex$keyHex */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(password, salt, KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  }).toString("hex");
  return `${PREFIX}$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${key}`;
}

function hashSha256Legacy(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

function verifyScrypt(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== PREFIX) return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = parts[4];
  const expectedHex = parts[5];
  if (!Number.isFinite(N) || !Number.isFinite(r) || !Number.isFinite(p) || !salt || !expectedHex) {
    return false;
  }
  const key = scryptSync(password, salt, KEYLEN, { N, r, p });
  const expected = Buffer.from(expectedHex, "hex");
  if (expected.length !== key.length) return false;
  return timingSafeEqual(key, expected);
}

function verifyLegacySha256(password: string, hash: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(hash)) return false;
  const computed = Buffer.from(hashSha256Legacy(password), "hex");
  const expected = Buffer.from(hash, "hex");
  if (computed.length !== expected.length) return false;
  return timingSafeEqual(computed, expected);
}

export function verifyPassword(password: string, hash: string): boolean {
  if (!hash) return false;
  if (hash.startsWith(`${PREFIX}$`)) return verifyScrypt(password, hash);
  return verifyLegacySha256(password, hash);
}

/** True si le hash stocké doit être migré vers scrypt. */
export function needsPasswordRehash(hash: string): boolean {
  return !hash.startsWith(`${PREFIX}$`);
}
