import { createDemoState } from "@/lib/demo-data";
import { isGmailConfigured, readTokens } from "@/lib/oauth";
import type { DemoState, MailMessage } from "@/lib/types";

export async function getConnection() {
  const tokens = await readTokens();
  const live = Boolean(tokens?.accessToken);
  return {
    live,
    tokens,
    gmailConfigured: isGmailConfigured(),
  };
}

export function demoMessagesFromBody(body: { messages?: MailMessage[] } | null): MailMessage[] {
  if (body?.messages && Array.isArray(body.messages) && body.messages.length > 0) {
    return body.messages;
  }
  return createDemoState().messages;
}

export function demoStateFromBody(body: Partial<DemoState> | null): DemoState {
  const seed = createDemoState();
  return {
    messages: body?.messages?.length ? body.messages : seed.messages,
    automations: body?.automations?.length ? body.automations : seed.automations,
    activity: body?.activity ?? seed.activity,
    digest: body?.digest ?? null,
    drafts: body?.drafts ?? [],
    automatedActionsToday: body?.automatedActionsToday ?? 0,
  };
}
