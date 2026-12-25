import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE } from "@/lib/constants";
import { decryptJson, exchangeCodeForProfile, exchangeCodeForTokens, getRedirectUri, writeTokens } from "@/lib/oauth";
import { createSession, isAllowedEmail, writeSession } from "@/lib/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const store = await cookies();
  const rawState = store.get(OAUTH_STATE_COOKIE)?.value;
  const expected = rawState ? decryptJson<{ nonce: string; intent: "login" | "gmail" }>(rawState) : null;

  if (!code || !state || !expected || state !== expected.nonce) {
    return NextResponse.redirect(new URL("/login?error=oauth", request.url));
  }

  try {
    const redirectUri = getRedirectUri(request.url);
    if (expected.intent === "gmail") {
      const tokens = await exchangeCodeForTokens(code, redirectUri);
      if (!isAllowedEmail(tokens.email)) {
        return NextResponse.redirect(new URL("/login?error=denied", request.url));
      }
      await writeTokens(tokens);
      store.delete(OAUTH_STATE_COOKIE);
      return NextResponse.redirect(new URL("/settings?connected=1", request.url));
    }

    const profile = await exchangeCodeForProfile(code, redirectUri);
    if (!isAllowedEmail(profile.email)) {
      return NextResponse.redirect(new URL("/login?error=denied", request.url));
    }
    await writeSession(createSession(profile));
    store.delete(OAUTH_STATE_COOKIE);
    return NextResponse.redirect(new URL("/", request.url));
  } catch {
    return NextResponse.redirect(new URL("/login?error=oauth", request.url));
  }
}
