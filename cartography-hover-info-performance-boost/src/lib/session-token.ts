/**
 * Cookie de session signé (HMAC-SHA256) — utilisable Edge (middleware) et Node.
 * Format : `{username}|{role}|{exp}.{sigHex}`
 */

export const SESSION_COOKIE = "ms_user";

const encoder = new TextEncoder();

function getSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET manquant ou trop court (min. 16 caractères) en production.",
    );
  }
  // Dev uniquement — ne jamais réutiliser DATABASE_URL comme secret
  return "dev-only-session-secret-change-me";
}

async function hmacHex(message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export type SessionPayload = {
  username: string;
  role: string;
  exp: number;
};

export async function createSessionToken(
  username: string,
  role: string,
  maxAgeSec = 60 * 60 * 24,
): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + maxAgeSec;
  const u = username.toLowerCase().trim();
  const payload = `${u}|${role}|${exp}`;
  const sig = await hmacHex(payload);
  return `${payload}.${sig}`;
}

export async function parseSessionToken(
  value: string | undefined | null,
): Promise<SessionPayload | null> {
  if (!value || !value.includes(".")) return null;
  const lastDot = value.lastIndexOf(".");
  const payload = value.slice(0, lastDot);
  const sig = value.slice(lastDot + 1);
  if (!payload || !sig || !payload.includes("|")) return null;

  const expected = await hmacHex(payload);
  if (!timingSafeEqualHex(sig, expected)) return null;

  const parts = payload.split("|");
  if (parts.length !== 3) return null;
  const [username, role, expStr] = parts;
  const exp = Number(expStr);
  if (!username || !role || !Number.isFinite(exp)) return null;
  if (exp < Math.floor(Date.now() / 1000)) return null;

  return { username, role, exp };
}
