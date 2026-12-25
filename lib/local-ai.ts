import type { DigestBrief, DraftResult, MailMessage, ReplyTone, SummaryResult, SupportIssue } from "@/lib/types";

function firstSentences(text: string, count = 2): string {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, count)
    .join(" ");
}

export function localSummarize(messages: MailMessage[]): SummaryResult {
  if (messages.length === 0) {
    return {
      executiveSummary: "No messages were selected.",
      keyTakeaways: [],
      sentiment: "neutral",
      recommendedAction: "Select a thread to summarise.",
      source: "local",
    };
  }

  const primary = messages[0];
  const unread = messages.filter((message) => message.unread).length;
  const hot = messages.filter((message) => message.hot);
  const takeaways = messages.slice(0, 5).map((message) => {
    const action = message.actionItems[0] ? ` Next: ${message.actionItems[0]}.` : "";
    return `${message.fromName}: ${message.subject}.${action}`;
  });

  const negative = messages.some((message) =>
    /delay|dispute|failed|overdue|final notice|locked/i.test(`${message.subject} ${message.body}`),
  );
  const positive = messages.some((message) => /thanks|confirmed|approved|won/i.test(message.body));

  return {
    executiveSummary:
      messages.length === 1
        ? `${primary.fromName} wrote about “${primary.subject}”. ${firstSentences(primary.body, 2)}`
        : `${messages.length} threads reviewed, ${unread} unread, ${hot.length} marked Hot Mail. Highest urgency: ${hot[0]?.subject ?? primary.subject}.`,
    keyTakeaways: takeaways,
    sentiment: negative && positive ? "mixed" : negative ? "negative" : positive ? "positive" : "neutral",
    recommendedAction: hot[0]
      ? `Handle “${hot[0].subject}” first${hot[0].deadline ? ` (deadline: ${hot[0].deadline})` : ""}.`
      : `Reply to ${primary.fromName} or archive if no action is needed.`,
    source: "local",
  };
}

export function localDigest(messages: MailMessage[]): DigestBrief {
  const inbox = messages.filter((message) => message.folder === "inbox" && !message.snoozedUntil);
  const important = inbox
    .filter((message) => message.hot || message.starred || message.urgency === "high" || message.urgency === "critical")
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 6);
  const followUps = inbox
    .filter((message) => message.unread || message.actionItems.length > 0)
    .slice(0, 6)
    .map((message) => ({
      id: message.id,
      subject: message.subject,
      action: message.actionItems[0] ?? `Review and reply to ${message.fromName}`,
    }));
  const decisions = important
    .filter((message) => /approve|sign|confirm|decision|term sheet/i.test(`${message.subject} ${message.body}`))
    .map((message) => `${message.subject} — ${message.fromName}`);

  return {
    generatedAt: new Date().toISOString(),
    executiveSummary: `Inbox brief: ${inbox.length} active threads, ${important.length} need attention, ${followUps.length} follow-ups pending. Start with ${important[0]?.subject ?? "the newest unread thread"}.`,
    importantThreads: important.map((message) => ({
      id: message.id,
      subject: message.subject,
      fromName: message.fromName,
      note: message.reasoning,
    })),
    pendingFollowUps: followUps,
    decisions: decisions.length > 0 ? decisions : ["No explicit decisions waiting — keep monitoring Hot Mail."],
  };
}

export function localReply(message: MailMessage, tone: ReplyTone): DraftResult {
  const firstName = message.fromName.split(" ")[0] || "there";
  const deadline = message.deadline ? ` I have noted the deadline (${message.deadline}) and will close this before then.` : "";
  const toneLine: Record<ReplyTone, string> = {
    professional: "Thank you for the note. I have reviewed the request and will send a clear update shortly.",
    direct: "Received. I am handling this now and will confirm once it is done.",
    friendly: "Thanks for flagging this. Happy to help get this over the line.",
    firm: "I need this resolved without further delay. Please confirm ownership and the next checkpoint.",
  };
  const nextStep =
    message.category === "support"
      ? "Please share the ticket number, current status, and expected resolution time."
      : "I will follow up with the requested details and a concrete next step.";

  return {
    subject: message.subject.toLowerCase().startsWith("re:") ? message.subject : `Re: ${message.subject}`,
    body: `Hi ${firstName},\n\n${toneLine[tone]}${deadline}\n\n${nextStep}\n\nRegards,\nVidesh`,
    source: "local",
  };
}

export function localSupportDraft(input: {
  company: string;
  issue: SupportIssue;
  reference: string;
  details: string;
}): DraftResult {
  const subject = `${input.issue} request${input.reference ? ` — ${input.reference}` : ""} | ${input.company}`;
  const body = `Hello ${input.company} Support Team,

I am writing about a ${input.issue.toLowerCase()} on my account.

Reference / order details: ${input.reference || "Not available"}
Issue summary: ${input.details}

Please confirm:
1. That this request is logged with a ticket number
2. The expected resolution timeline
3. Any documents you need from me

If this cannot be resolved at the first-line level, please escalate to a supervisor and reply with the escalation owner.

Regards,
Videsh Thota
videshthota889@gmail.com`;

  return { subject, body, source: "local" };
}
