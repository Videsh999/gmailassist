import { ACCOUNT_EMAIL } from "@/lib/constants";
import { getAiStatus } from "@/lib/ai";
import { getRedirectUri, isGmailConfigured, readTokens } from "@/lib/oauth";
import type { AppStatus } from "@/lib/types";

export async function GET(request: Request) {
  const tokens = await readTokens();
  const ai = getAiStatus();
  const status: AppStatus = {
    email: tokens?.email || ACCOUNT_EMAIL,
    mode: tokens?.accessToken ? "live" : "demo",
    gmailConfigured: isGmailConfigured(),
    gmailConnected: Boolean(tokens?.accessToken),
    aiConfigured: ai.configured,
    aiProvider: ai.provider,
    redirectUri: getRedirectUri(request.url),
  };
  return Response.json(status);
}
