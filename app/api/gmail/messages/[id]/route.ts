import { createDemoState } from "@/lib/demo-data";
import { listGmailMessages } from "@/lib/gmail";
import { getConnection } from "@/lib/request";

export async function GET(_request: Request, context: RouteContext<"/api/gmail/messages/[id]">) {
  const { id } = await context.params;
  const connection = await getConnection();

  if (connection.live && connection.tokens) {
    const messages = await listGmailMessages(connection.tokens, `rfc822msgid:${id} OR in:inbox OR in:spam`, 50);
    const message = messages.find((item) => item.id === id);
    if (!message) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ message });
  }

  const message = createDemoState().messages.find((item) => item.id === id);
  if (!message) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ message });
}
