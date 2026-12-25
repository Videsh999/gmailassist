import { modifyGmailMessages } from "@/lib/gmail";
import { rejectIfUnauthorized } from "@/lib/guard";
import { readSyncSnapshot, updateSyncedMessages } from "@/lib/sync-store";
import { applyMailAction, type MailAction } from "@/lib/mail-ops";
import { demoMessagesFromBody, getConnection } from "@/lib/request";
import type { MailMessage } from "@/lib/types";

const LIVE_ACTIONS = new Set(["markRead", "markUnread", "star", "unstar", "archive", "trash", "spam", "notSpam"]);

export async function POST(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const body = (await request.json()) as {
    ids?: string[];
    action?: MailAction;
    messages?: MailMessage[];
    snoozeHours?: number;
  };
  const ids = body.ids ?? [];
  const action = body.action;
  if (!action || ids.length === 0) {
    return Response.json({ error: "ids and action are required" }, { status: 400 });
  }

  const connection = await getConnection();
  if (connection.live && connection.tokens && LIVE_ACTIONS.has(action)) {
    await modifyGmailMessages(
      connection.tokens,
      ids,
      action as "markRead" | "markUnread" | "star" | "unstar" | "archive" | "trash" | "spam" | "notSpam",
    );
    return Response.json({ ok: true, mode: "live" });
  }

  const snapshot = await readSyncSnapshot();
  const source = snapshot?.messages ?? demoMessagesFromBody(body);
  const messages = applyMailAction(source, ids, action, body.snoozeHours);
  if (snapshot) {
    await updateSyncedMessages(messages);
    return Response.json({ ok: true, mode: "synced", messages });
  }
  return Response.json({ ok: true, mode: "demo", messages });
}
