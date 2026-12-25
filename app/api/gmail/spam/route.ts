import { deleteGmailSpam, listGmailMessages } from "@/lib/gmail";
import { rejectIfUnauthorized } from "@/lib/guard";
import { readSyncSnapshot, updateSyncedMessages } from "@/lib/sync-store";
import { deleteSpam } from "@/lib/mail-ops";
import { demoMessagesFromBody, getConnection } from "@/lib/request";
import type { MailMessage } from "@/lib/types";

export async function GET(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const connection = await getConnection();
  if (connection.live && connection.tokens) {
    const messages = await listGmailMessages(connection.tokens, "in:spam");
    return Response.json({ mode: "live", messages });
  }
  const snapshot = await readSyncSnapshot();
  const source = snapshot?.messages ?? demoMessagesFromBody(null);
  const messages = source.filter((message) => message.folder === "spam");
  return Response.json({ mode: snapshot ? "synced" : "demo", messages });
}

export async function DELETE(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => ({}))) as { ids?: string[]; messages?: MailMessage[] };
  const connection = await getConnection();
  if (connection.live && connection.tokens) {
    const deleted = await deleteGmailSpam(connection.tokens, body.ids);
    return Response.json({ ok: true, mode: "live", deleted });
  }
  const snapshot = await readSyncSnapshot();
  const source = snapshot?.messages ?? demoMessagesFromBody(body);
  const messages = deleteSpam(source, body.ids);
  const deleted = body.ids?.length ?? source.filter((message) => message.folder === "spam").length;
  if (snapshot) {
    await updateSyncedMessages(messages);
    return Response.json({ ok: true, mode: "synced", messages, deleted });
  }
  return Response.json({ ok: true, mode: "demo", messages, deleted });
}
