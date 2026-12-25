import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE } from "@/lib/constants";
import { buildGoogleAuthUrl, cookieOptions, getRedirectUri, isGmailConfigured } from "@/lib/oauth";

export async function GET(request: Request) {
  if (!isGmailConfigured()) {
    return NextResponse.redirect(new URL("/settings?error=oauth_not_configured", request.url));
  }
  const state = randomBytes(16).toString("hex");
  const store = await cookies();
  store.set(OAUTH_STATE_COOKIE, state, { ...cookieOptions(), maxAge: 600 });
  const redirectUri = getRedirectUri(request.url);
  return NextResponse.redirect(buildGoogleAuthUrl(state, redirectUri));
}
