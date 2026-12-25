import { createDefaultAutomations } from "@/lib/demo-data";
import { rejectIfUnauthorized } from "@/lib/guard";
import type { AutomationRule } from "@/lib/types";

export async function GET(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  return Response.json({ automations: createDefaultAutomations() });
}

export async function POST(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const body = (await request.json()) as { automations?: AutomationRule[] };
  return Response.json({ automations: body.automations ?? createDefaultAutomations() });
}
