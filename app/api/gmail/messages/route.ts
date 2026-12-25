import { createDemoState } from "@/lib/demo-data";
import { listGmailMessages } from "@/lib/gmail";
import { rejectIfSignedOut } from "@/lib/guard";
import { getConnection } from "@/lib/request";

export async function GET(request: Request) {
  const denied = await rejectIfSignedOut();
  if (denied) return denied;
  const { searchParams } = new URL(request.url);
  const folder = searchParams.get("folder") ?? "all";
  const connection = await getConnection();

  if (connection.live && connection.tokens) {
    const query =
      folder === "spam"
        ? "in:spam"
        : folder === "inbox"
          ? "in:inbox"
          : "in:inbox OR in:spam";
    const messages = await listGmailMessages(connection.tokens, query);
    return Response.json({ mode: "live", messages });
  }

  const seed = createDemoState();
  const messages =
    folder === "all" ? seed.messages : seed.messages.filter((message) => message.folder === folder);
  return Response.json({
    mode: "demo",
    messages,
    automations: seed.automations,
    activity: seed.activity,
  });
}
