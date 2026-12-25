import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE } from "@/lib/constants";
import { buildGoogleAuthUrl, cookieOptions, encryptJson, getRedirectUri, isGmailConfigured } from "@/lib/oauth";
import { readSession } from "@/lib/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const intent = url.searchParams.get("intent") === "gmail" ? "gmail" : "login";

  if (!isGmailConfigured()) {
    return NextResponse.redirect(new URL("/login?error=config", request.url));
  }

  if (intent === "gmail") {
    const session = await readSession();
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  const nonce = randomBytes(16).toString("hex");
  const store = await cookies();
  store.set(OAUTH_STATE_COOKIE, encryptJson({ nonce, intent }), { ...cookieOptions(), maxAge: 600 });
  const redirectUri = getRedirectUri(request.url);
  return NextResponse.redirect(buildGoogleAuthUrl(nonce, redirectUri, intent));
}
