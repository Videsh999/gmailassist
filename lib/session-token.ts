import { ACCOUNT_EMAIL } from "@/lib/constants";
import { decryptJson } from "@/lib/secure-json";

export interface AppSession {
  email: string;
  name: string;
  picture?: string;
  exp: number;
}

export function allowedEmails(): string[] {
  const extra = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set([ACCOUNT_EMAIL.toLowerCase(), ...extra]));
}

export function isAllowedEmail(email: string): boolean {
  return allowedEmails().includes(email.trim().toLowerCase());
}

export function isAuthRequired(): boolean {
  if (process.env.VERCEL) return true;
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function createSession(input: { email: string; name: string; picture?: string }): AppSession {
  return {
    email: input.email.toLowerCase(),
    name: input.name,
    picture: input.picture,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14,
  };
}

export function readSessionFromValue(value?: string | null): AppSession | null {
  if (!value) return null;
  const session = decryptJson<AppSession>(value);
  if (!session?.email || session.exp < Date.now()) return null;
  if (!isAllowedEmail(session.email)) return null;
  return session;
}
