import { createGmailDraft } from "@/lib/gmail";
import { rejectIfUnauthorized } from "@/lib/guard";
import { getConnection } from "@/lib/request";

export async function POST(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const body = (await request.json()) as {
    to?: string;
    subject?: string;
    body?: string;
    threadId?: string;
  };
  if (!body.to || !body.subject || !body.body) {
    return Response.json({ error: "to, subject, and body are required" }, { status: 400 });
  }
  const connection = await getConnection();
  if (connection.live && connection.tokens) {
    const id = await createGmailDraft(connection.tokens, {
      to: body.to,
      subject: body.subject,
      body: body.body,
      threadId: body.threadId,
    });
    return Response.json({ ok: true, mode: "live", id });
  }
  return Response.json({
    ok: true,
    mode: "demo",
    id: `demo_draft_${Date.now()}`,
  });
}
