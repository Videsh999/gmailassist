import { createDefaultAutomations } from "@/lib/demo-data";
import type { AutomationRule } from "@/lib/types";

export async function GET() {
  return Response.json({ automations: createDefaultAutomations() });
}

export async function POST(request: Request) {
  const body = (await request.json()) as { automations?: AutomationRule[] };
  return Response.json({ automations: body.automations ?? createDefaultAutomations() });
}
