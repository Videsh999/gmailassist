import { generateDigest } from "@/lib/ai";
import { rejectIfUnauthorized } from "@/lib/guard";
import type { MailMessage } from "@/lib/types";

export async function POST(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const body = (await request.json()) as { messages?: MailMessage[] };
  if (!body.messages) {
    return Response.json({ error: "messages are required" }, { status: 400 });
  }
  const digest = await generateDigest(body.messages);
  return Response.json(digest);
}
