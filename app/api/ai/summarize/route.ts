import { summarizeMessages } from "@/lib/ai";
import type { MailMessage } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json()) as { messages?: MailMessage[] };
  if (!body.messages?.length) {
    return Response.json({ error: "messages are required" }, { status: 400 });
  }
  const summary = await summarizeMessages(body.messages);
  return Response.json(summary);
}
