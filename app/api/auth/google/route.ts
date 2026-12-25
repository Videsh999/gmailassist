import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE } from "@/lib/constants";
import { rejectIfUnauthorized } from "@/lib/guard";
import { buildGoogleAuthUrl, cookieOptions, encryptJson, getRedirectUri, isGmailConfigured } from "@/lib/oauth";

export async function GET(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;

  if (!isGmailConfigured()) {
    return NextResponse.redirect(new URL("/settings?error=oauth_not_configured", request.url));
  }

  const nonce = randomBytes(16).toString("hex");
  const store = await cookies();
  store.set(OAUTH_STATE_COOKIE, encryptJson({ nonce, intent: "gmail" }), { ...cookieOptions(), maxAge: 600 });
  return NextResponse.redirect(buildGoogleAuthUrl(nonce, getRedirectUri(request.url), "gmail"));
}
