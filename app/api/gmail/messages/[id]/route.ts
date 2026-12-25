import { createDemoState } from "@/lib/demo-data";
import { listGmailMessages } from "@/lib/gmail";
import { rejectIfUnauthorized } from "@/lib/guard";
import { getConnection } from "@/lib/request";
import { readSyncSnapshot } from "@/lib/sync-store";

export async function GET(request: Request, context: RouteContext<"/api/gmail/messages/[id]">) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const { id } = await context.params;
  const connection = await getConnection();

  if (connection.live && connection.tokens) {
    const messages = await listGmailMessages(connection.tokens, `rfc822msgid:${id} OR in:inbox OR in:spam`, 50);
    const message = messages.find((item) => item.id === id);
    if (!message) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ message });
  }

  const snapshot = await readSyncSnapshot();
  const source = snapshot?.messages ?? createDemoState().messages;
  const message = source.find((item) => item.id === id);
  if (!message) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ message });
}
