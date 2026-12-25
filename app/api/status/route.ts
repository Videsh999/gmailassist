import { ACCOUNT_EMAIL } from "@/lib/constants";
import { getAiStatus } from "@/lib/ai";
import { rejectIfSignedOut } from "@/lib/guard";
import { getRedirectUri, isGmailConfigured, readTokens } from "@/lib/oauth";
import { readSession } from "@/lib/session";
import type { AppStatus } from "@/lib/types";

export async function GET(request: Request) {
  const denied = await rejectIfSignedOut();
  if (denied) return denied;
  const tokens = await readTokens();
  const session = await readSession();
  const ai = getAiStatus();
  const status: AppStatus = {
    email: session?.email || tokens?.email || ACCOUNT_EMAIL,
    mode: tokens?.accessToken ? "live" : "demo",
    gmailConfigured: isGmailConfigured(),
    gmailConnected: Boolean(tokens?.accessToken),
    aiConfigured: ai.configured,
    aiProvider: ai.provider,
    redirectUri: getRedirectUri(request.url),
  };
  return Response.json(status);
}
