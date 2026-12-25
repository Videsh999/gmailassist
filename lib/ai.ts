import { generateText } from "ai";
import { localDigest, localReply, localSummarize, localSupportDraft } from "@/lib/local-ai";
import type { DigestBrief, DraftResult, MailMessage, ReplyTone, SummaryResult, SupportIssue } from "@/lib/types";

export function getAiStatus(): { configured: boolean; provider: string | null } {
  if (process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN) {
    return { configured: true, provider: "Vercel AI Gateway" };
  }
  if (process.env.XAI_API_KEY) return { configured: true, provider: "xAI" };
  if (process.env.OPENAI_API_KEY) return { configured: true, provider: "OpenAI" };
  return { configured: false, provider: null };
}

async function completeWithGateway(prompt: string): Promise<string | null> {
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN && !process.env.VERCEL) {
    return null;
  }
  try {
    const result = await generateText({
      model: "google/gemini-3.5-flash",
      prompt,
    });
    return result.text?.trim() || null;
  } catch {
    return null;
  }
}

async function completeWithChatApi(
  url: string,
  apiKey: string,
  model: string,
  prompt: string,
): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "You are Gmail Assist, an executive email operator for Videsh. Be concise, specific, and ready to send.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return json.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

async function complete(prompt: string): Promise<string | null> {
  const gateway = await completeWithGateway(prompt);
  if (gateway) return gateway;
  if (process.env.XAI_API_KEY) {
    const xai = await completeWithChatApi(
      "https://api.x.ai/v1/chat/completions",
      process.env.XAI_API_KEY,
      "grok-3-mini",
      prompt,
    );
    if (xai) return xai;
  }
  if (process.env.OPENAI_API_KEY) {
    return completeWithChatApi(
      "https://api.openai.com/v1/chat/completions",
      process.env.OPENAI_API_KEY,
      "gpt-4.1-mini",
      prompt,
    );
  }
  return null;
}

function extractJson<T>(text: string): T | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]) as T;
  } catch {
    return null;
  }
}

export async function summarizeMessages(messages: MailMessage[]): Promise<SummaryResult> {
  const fallback = localSummarize(messages);
  const prompt = `Summarise these emails as JSON with keys executiveSummary (string), keyTakeaways (string[]), sentiment (positive|neutral|negative|mixed), recommendedAction (string).\n\n${messages
    .map((message) => `From: ${message.fromName} <${message.fromEmail}>\nSubject: ${message.subject}\n${message.body}`)
    .join("\n\n---\n\n")}`;
  const text = await complete(prompt);
  const parsed = text ? extractJson<Omit<SummaryResult, "source">>(text) : null;
  if (!parsed?.executiveSummary) return fallback;
  return { ...fallback, ...parsed, source: "llm" };
}

export async function generateDigest(messages: MailMessage[]): Promise<DigestBrief> {
  const fallback = localDigest(messages);
  const prompt = `Create a daily inbox digest as JSON with keys executiveSummary, importantThreads [{id,subject,fromName,note}], pendingFollowUps [{id,subject,action}], decisions [string]. Use the provided ids.\n\n${messages
    .filter((message) => message.folder === "inbox")
    .map((message) => `ID:${message.id} | ${message.fromName} | ${message.subject} | score ${message.priorityScore} | ${message.snippet}`)
    .join("\n")}`;
  const text = await complete(prompt);
  const parsed = text ? extractJson<Omit<DigestBrief, "generatedAt">>(text) : null;
  if (!parsed?.executiveSummary) return fallback;
  return { ...fallback, ...parsed, generatedAt: new Date().toISOString() };
}

export async function draftReply(message: MailMessage, tone: ReplyTone): Promise<DraftResult> {
  const fallback = localReply(message, tone);
  const prompt = `Write a ${tone} email reply as JSON with keys subject and body. Sign as Videsh.\n\nFrom: ${message.fromName}\nSubject: ${message.subject}\n${message.body}`;
  const text = await complete(prompt);
  const parsed = text ? extractJson<{ subject?: string; body?: string }>(text) : null;
  if (!parsed?.body) return fallback;
  return { subject: parsed.subject || fallback.subject, body: parsed.body, source: "llm" };
}

export async function draftSupport(input: {
  company: string;
  issue: SupportIssue;
  reference: string;
  details: string;
}): Promise<DraftResult> {
  const fallback = localSupportDraft(input);
  const prompt = `Write a sharp customer support email as JSON with keys subject and body. Company: ${input.company}. Issue: ${input.issue}. Reference: ${input.reference}. Details: ${input.details}. Sender: Videsh Thota, videshthota889@gmail.com. Include escalation points.`;
  const text = await complete(prompt);
  const parsed = text ? extractJson<{ subject?: string; body?: string }>(text) : null;
  if (!parsed?.body) return fallback;
  return { subject: parsed.subject || fallback.subject, body: parsed.body, source: "llm" };
}
