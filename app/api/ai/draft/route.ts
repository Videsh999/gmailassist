import { draftReply } from "@/lib/ai";
import { rejectIfUnauthorized } from "@/lib/guard";
import type { MailMessage, ReplyTone } from "@/lib/types";

export async function POST(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const body = (await request.json()) as { message?: MailMessage; tone?: ReplyTone };
  if (!body.message) {
    return Response.json({ error: "message is required" }, { status: 400 });
  }
  const draft = await draftReply(body.message, body.tone ?? "professional");
  return Response.json(draft);
}
