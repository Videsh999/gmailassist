import { cookies } from "next/headers";
import { ACCOUNT_EMAIL, SESSION_COOKIE } from "@/lib/constants";
import { cookieOptions, encryptJson } from "@/lib/oauth";
import { isAuthRequired, readSessionFromValue, type AppSession } from "@/lib/session-token";

export type { AppSession };
export { createSession, isAllowedEmail, isAuthRequired, readSessionFromValue } from "@/lib/session-token";

export async function readSession(): Promise<AppSession | null> {
  const store = await cookies();
  return readSessionFromValue(store.get(SESSION_COOKIE)?.value);
}

export async function writeSession(session: AppSession) {
  const store = await cookies();
  store.set(SESSION_COOKIE, encryptJson(session), cookieOptions());
}

export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function requireSession(): Promise<AppSession | null> {
  if (!isAuthRequired()) {
    return {
      email: ACCOUNT_EMAIL,
      name: "Videsh",
      exp: Date.now() + 60_000,
    };
  }
  return readSession();
}
