import { generateDigest } from "@/lib/ai";
import { listGmailMessages, modifyGmailMessages } from "@/lib/gmail";
import { rejectIfUnauthorized } from "@/lib/guard";
import { runAutomationPipeline } from "@/lib/mail-ops";
import { demoStateFromBody, getConnection } from "@/lib/request";
import { readSyncSnapshot, updateSyncedMessages } from "@/lib/sync-store";
import type { AutomationId, DemoState } from "@/lib/types";

export async function POST(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => ({}))) as Partial<DemoState> & {
    ruleId?: AutomationId | "all";
  };
  const connection = await getConnection();

  if (connection.live && connection.tokens) {
    const liveMessages = await listGmailMessages(connection.tokens, "in:inbox OR in:spam", 40);
    const result = runAutomationPipeline({
      messages: liveMessages,
      automations: body.automations ?? demoStateFromBody(body).automations,
      ruleId: body.ruleId ?? "all",
    });
    if (result.digest) {
      result.digest = await generateDigest(result.messages);
    }
    const spamIds = result.messages.filter((message) => message.folder === "spam").map((message) => message.id);
    const originalSpam = new Set(liveMessages.filter((message) => message.folder === "spam").map((message) => message.id));
    const newlySpam = spamIds.filter((id) => !originalSpam.has(id));
    if (newlySpam.length > 0) {
      await modifyGmailMessages(connection.tokens, newlySpam, "spam");
    }
    return Response.json({ mode: "live", ...result });
  }

  const snapshot = await readSyncSnapshot();
  const state = demoStateFromBody(snapshot ? { ...body, messages: snapshot.messages } : body);
  const result = runAutomationPipeline({
    messages: state.messages,
    automations: state.automations,
    ruleId: body.ruleId ?? "all",
  });
  if (result.digest) {
    result.digest = await generateDigest(result.messages);
  }
  if (snapshot) {
    await updateSyncedMessages(result.messages);
    return Response.json({ mode: "synced", ...result });
  }
  return Response.json({ mode: "demo", ...result });
}
