import { draftSupport } from "@/lib/ai";
import type { SupportIssue } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    company?: string;
    issue?: SupportIssue;
    reference?: string;
    details?: string;
  };
  if (!body.company || !body.issue || !body.details) {
    return Response.json({ error: "company, issue, and details are required" }, { status: 400 });
  }
  const draft = await draftSupport({
    company: body.company,
    issue: body.issue,
    reference: body.reference ?? "",
    details: body.details,
  });
  return Response.json(draft);
}
