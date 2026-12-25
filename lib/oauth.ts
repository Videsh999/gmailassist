import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { GMAIL_SCOPES, OAUTH_STATE_COOKIE, TOKEN_COOKIE } from "@/lib/constants";

export interface TokenBundle {
  accessToken: string;
  refreshToken?: string;
  expiry: number;
  email: string;
}

function secretKey(): Buffer {
  const secret =
    process.env.NEXTAUTH_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.GOOGLE_CLIENT_SECRET ||
    "gmail-assist-dev-secret";
  return createHash("sha256").update(secret).digest();
}

export function encryptJson(value: unknown): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function decryptJson<T>(payload: string): T | null {
  try {
    const buffer = Buffer.from(payload, "base64url");
    const iv = buffer.subarray(0, 12);
    const tag = buffer.subarray(12, 28);
    const data = buffer.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", secretKey(), iv);
    decipher.setAuthTag(tag);
    const decoded = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
    return JSON.parse(decoded) as T;
  } catch {
    return null;
  }
}

export function isGmailConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function getRedirectUri(requestUrl?: string): string {
  if (process.env.GOOGLE_REDIRECT_URI) return process.env.GOOGLE_REDIRECT_URI;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}/api/auth/callback`;
  if (requestUrl) {
    const url = new URL(requestUrl);
    return `${url.origin}/api/auth/callback`;
  }
  return "http://localhost:3000/api/auth/callback";
}

export function buildGoogleAuthUrl(state: string, redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: GMAIL_SCOPES.join(" "),
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeCodeForTokens(code: string, redirectUri: string): Promise<TokenBundle> {
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!tokenRes.ok) {
    throw new Error("Failed to exchange Google OAuth code");
  }
  const tokenJson = (await tokenRes.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };
  const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  const profile = (await profileRes.json()) as { email?: string };
  return {
    accessToken: tokenJson.access_token,
    refreshToken: tokenJson.refresh_token,
    expiry: Date.now() + tokenJson.expires_in * 1000,
    email: profile.email ?? "",
  };
}

async function refreshAccessToken(tokens: TokenBundle): Promise<TokenBundle> {
  if (!tokens.refreshToken) return tokens;
  const body = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    refresh_token: tokens.refreshToken,
    grant_type: "refresh_token",
  });
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) return tokens;
  const json = (await res.json()) as { access_token: string; expires_in: number };
  return {
    ...tokens,
    accessToken: json.access_token,
    expiry: Date.now() + json.expires_in * 1000,
  };
}

export async function readTokens(): Promise<TokenBundle | null> {
  const store = await cookies();
  const raw = store.get(TOKEN_COOKIE)?.value;
  if (!raw) return null;
  const tokens = decryptJson<TokenBundle>(raw);
  if (!tokens) return null;
  if (tokens.expiry > Date.now() + 60_000) return tokens;
  const refreshed = await refreshAccessToken(tokens);
  store.set(TOKEN_COOKIE, encryptJson(refreshed), cookieOptions());
  return refreshed;
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}

export async function writeTokens(tokens: TokenBundle) {
  const store = await cookies();
  store.set(TOKEN_COOKIE, encryptJson(tokens), cookieOptions());
}

export async function clearTokens() {
  const store = await cookies();
  store.delete(TOKEN_COOKIE);
  store.delete(OAUTH_STATE_COOKIE);
}
