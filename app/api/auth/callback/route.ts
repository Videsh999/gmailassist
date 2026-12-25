import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE } from "@/lib/constants";
import { decryptJson, exchangeCodeForTokens, getRedirectUri, writeTokens } from "@/lib/oauth";
import { isAllowedEmail } from "@/lib/session-token";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const store = await cookies();
  const rawState = store.get(OAUTH_STATE_COOKIE)?.value;
  const expected = rawState ? decryptJson<{ nonce: string; intent: "gmail" }>(rawState) : null;

  if (!code || !state || !expected || state !== expected.nonce) {
    return NextResponse.redirect(new URL("/settings?error=oauth_state", request.url));
  }

  try {
    const tokens = await exchangeCodeForTokens(code, getRedirectUri(request.url));
    if (!isAllowedEmail(tokens.email)) {
      return NextResponse.redirect(new URL("/settings?error=oauth_denied", request.url));
    }
    await writeTokens(tokens);
    store.delete(OAUTH_STATE_COOKIE);
    return NextResponse.redirect(new URL("/settings?connected=1", request.url));
  } catch {
    return NextResponse.redirect(new URL("/settings?error=oauth_exchange", request.url));
  }
}
