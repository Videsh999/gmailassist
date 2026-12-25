import { ACCOUNT_EMAIL } from "@/lib/constants";
import { getAiStatus } from "@/lib/ai";
import { getIdentity } from "../../../cursor/identity";
import { rejectIfUnauthorized } from "@/lib/guard";
import { getRedirectUri, isGmailConfigured, readTokens } from "@/lib/oauth";
import { readSyncSnapshot } from "@/lib/sync-store";
import type { AppStatus } from "@/lib/types";

export async function GET(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const tokens = await readTokens();
  const snapshot = await readSyncSnapshot();
  const identity = await getIdentity(request);
  const ai = getAiStatus();
  const mode = tokens?.accessToken ? "live" : snapshot ? "synced" : "demo";
  const status: AppStatus = {
    email: ACCOUNT_EMAIL,
    mode,
    gmailConfigured: isGmailConfigured(),
    gmailConnected: Boolean(tokens?.accessToken),
    aiConfigured: ai.configured,
    aiProvider: ai.provider,
    redirectUri: getRedirectUri(request.url),
    lastSyncedAt: snapshot?.syncedAt ?? null,
    viewerName: identity.verified && identity.kind === "person" ? identity.name || null : null,
  };
  return Response.json(status, { headers: { "cache-control": "private, no-store" } });
}
