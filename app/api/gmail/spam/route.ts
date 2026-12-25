import { deleteGmailSpam, listGmailMessages } from "@/lib/gmail";
import { rejectIfSignedOut } from "@/lib/guard";
import { deleteSpam } from "@/lib/mail-ops";
import { demoMessagesFromBody, getConnection } from "@/lib/request";
import type { MailMessage } from "@/lib/types";

export async function GET() {
  const denied = await rejectIfSignedOut();
  if (denied) return denied;
  const connection = await getConnection();
  if (connection.live && connection.tokens) {
    const messages = await listGmailMessages(connection.tokens, "in:spam");
    return Response.json({ mode: "live", messages });
  }
  const messages = demoMessagesFromBody(null).filter((message) => message.folder === "spam");
  return Response.json({ mode: "demo", messages });
}

export async function DELETE(request: Request) {
  const denied = await rejectIfSignedOut();
  if (denied) return denied;
  const body = (await request.json().catch(() => ({}))) as { ids?: string[]; messages?: MailMessage[] };
  const connection = await getConnection();
  if (connection.live && connection.tokens) {
    const deleted = await deleteGmailSpam(connection.tokens, body.ids);
    return Response.json({ ok: true, mode: "live", deleted });
  }
  const messages = deleteSpam(demoMessagesFromBody(body), body.ids);
  const deleted = (body.ids?.length ?? demoMessagesFromBody(body).filter((message) => message.folder === "spam").length);
  return Response.json({ ok: true, mode: "demo", messages, deleted });
}
