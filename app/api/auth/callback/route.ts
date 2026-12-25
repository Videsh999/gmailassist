import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE } from "@/lib/constants";
import { exchangeCodeForTokens, getRedirectUri, writeTokens } from "@/lib/oauth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const store = await cookies();
  const expected = store.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !expected || state !== expected) {
    return NextResponse.redirect(new URL("/settings?error=oauth_state", request.url));
  }

  try {
    const tokens = await exchangeCodeForTokens(code, getRedirectUri(request.url));
    await writeTokens(tokens);
    store.delete(OAUTH_STATE_COOKIE);
    return NextResponse.redirect(new URL("/settings?connected=1", request.url));
  } catch {
    return NextResponse.redirect(new URL("/settings?error=oauth_exchange", request.url));
  }
}
