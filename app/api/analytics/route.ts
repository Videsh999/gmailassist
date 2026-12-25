import { buildAnalytics } from "@/lib/analytics";
import { createDemoState } from "@/lib/demo-data";
import { listGmailMessages } from "@/lib/gmail";
import { rejectIfUnauthorized } from "@/lib/guard";
import { getConnection } from "@/lib/request";
import { readSyncSnapshot } from "@/lib/sync-store";
import type { ActivityEntry, MailMessage } from "@/lib/types";

export async function POST(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => ({}))) as {
    messages?: MailMessage[];
    activity?: ActivityEntry[];
    automatedActionsToday?: number;
  };
  const connection = await getConnection();
  let messages = body.messages;
  if ((!messages || messages.length === 0) && connection.live && connection.tokens) {
    messages = await listGmailMessages(connection.tokens, "in:inbox OR in:spam");
  }
  if (!messages || messages.length === 0) {
    const snapshot = await readSyncSnapshot();
    messages = snapshot?.messages ?? createDemoState().messages;
  }
  const analytics = buildAnalytics(
    messages,
    body.activity ?? createDemoState().activity,
    body.automatedActionsToday ?? 0,
  );
  return Response.json(analytics);
}
