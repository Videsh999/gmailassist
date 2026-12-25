import { VIP_SENDERS } from "@/lib/constants";
import type { MailCategory, MailMessage, Urgency } from "@/lib/types";

const CRITICAL_PATTERNS = [
  /\burgent\b/i,
  /\basap\b/i,
  /\bimmediately\b/i,
  /\bdeadline\b/i,
  /\boverdue\b/i,
  /\blegal\b/i,
  /\baction required\b/i,
  /\bfinal notice\b/i,
  /\bexpires today\b/i,
  /\bby eod\b/i,
  /\bby end of day\b/i,
];

const HIGH_PATTERNS = [
  /\bpriority\b/i,
  /\bimportant\b/i,
  /\bfollow[- ]?up\b/i,
  /\bapproval\b/i,
  /\binvoice\b/i,
  /\bcontract\b/i,
  /\binterview\b/i,
  /\boffer\b/i,
  /\bpayment\b/i,
];

const SPAM_PATTERNS = [
  /\bviagra\b/i,
  /\bcrypto giveaway\b/i,
  /\bclaim your prize\b/i,
  /\bwire transfer\b/i,
  /\bnigerian\b/i,
  /\bcongratulations you (have )?won\b/i,
  /\bverify your account immediately\b/i,
  /\bclick here to claim\b/i,
  /\blimited time!!!/i,
  /\b100% free money\b/i,
];

const NEWSLETTER_PATTERNS = [
  /\bunsubscribe\b/i,
  /\bnewsletter\b/i,
  /\bweekly digest\b/i,
  /\bview in browser\b/i,
];

const PROMO_PATTERNS = [
  /\b\d+% off\b/i,
  /\bsale\b/i,
  /\bpromo\b/i,
  /\bdiscount\b/i,
  /\bdeal of the day\b/i,
];

const SUPPORT_PATTERNS = [
  /\brefund\b/i,
  /\border\b/i,
  /\bticket\b/i,
  /\bsupport\b/i,
  /\bbilling\b/i,
  /\bshipment\b/i,
  /\bdelivery\b/i,
];

function textOf(message: Pick<MailMessage, "subject" | "snippet" | "body" | "fromEmail" | "fromName">) {
  return `${message.subject} ${message.snippet} ${message.body} ${message.fromName} ${message.fromEmail}`;
}

export function detectCategory(
  message: Pick<MailMessage, "subject" | "snippet" | "body" | "fromEmail" | "fromName" | "folder" | "labels">,
): MailCategory {
  if (message.folder === "spam" || message.labels.includes("SPAM")) return "spam";
  const text = textOf(message);
  if (SPAM_PATTERNS.some((pattern) => pattern.test(text))) return "spam";
  if (NEWSLETTER_PATTERNS.some((pattern) => pattern.test(text))) return "newsletters";
  if (PROMO_PATTERNS.some((pattern) => pattern.test(text))) return "promotions";
  if (SUPPORT_PATTERNS.some((pattern) => pattern.test(text))) return "support";
  if (VIP_SENDERS.includes(message.fromEmail.toLowerCase()) || CRITICAL_PATTERNS.some((p) => p.test(text))) {
    return "priority";
  }
  return "work";
}

export function scoreMessage(
  message: Pick<
    MailMessage,
    "subject" | "snippet" | "body" | "fromEmail" | "fromName" | "unread" | "starred" | "folder" | "labels" | "date"
  >,
): Pick<MailMessage, "priorityScore" | "urgency" | "reasoning" | "actionItems" | "deadline" | "hot" | "vip" | "category"> {
  const text = textOf(message);
  const vip = VIP_SENDERS.includes(message.fromEmail.toLowerCase());
  const category = detectCategory(message);
  let score = 18;
  const reasons: string[] = [];
  const actionItems: string[] = [];

  if (vip) {
    score += 28;
    reasons.push("Sender is on the VIP list");
    actionItems.push(`Reply to ${message.fromName} with a clear next step`);
  }
  if (message.unread) {
    score += 8;
    reasons.push("Message is still unread");
  }
  if (message.starred) {
    score += 10;
    reasons.push("You starred this thread");
  }
  if (CRITICAL_PATTERNS.some((pattern) => pattern.test(text))) {
    score += 32;
    reasons.push("Language indicates a hard deadline or urgent request");
    actionItems.push("Respond before the stated deadline");
  } else if (HIGH_PATTERNS.some((pattern) => pattern.test(text))) {
    score += 18;
    reasons.push("Subject or body contains high-priority business signals");
  }
  if (category === "support") {
    score += 10;
    reasons.push("Looks like a customer or vendor support thread");
    actionItems.push("Confirm the issue, reference number, and desired resolution");
  }
  if (category === "spam") {
    score = Math.min(score, 12);
    reasons.push("Spam or phishing signals detected");
  }
  if (category === "newsletters" || category === "promotions") {
    score = Math.min(score, 28);
    reasons.push("Bulk or promotional mail — low operational urgency");
  }

  const deadlineMatch = text.match(
    /\b(?:by|before|due|deadline[:\s]+)\s*((?:today|tomorrow|eod|end of day)|(?:\d{1,2}\s+\w+)|(?:\w+\s+\d{1,2}))/i,
  );
  const deadline = deadlineMatch ? deadlineMatch[1] : null;
  if (deadline) {
    score += 8;
    actionItems.push(`Track the deadline: ${deadline}`);
  }

  if (/\?/.test(message.subject) || /\bplease (confirm|review|approve|send)\b/i.test(text)) {
    actionItems.push("A decision or confirmation is requested");
    score += 6;
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  let urgency: Urgency = "low";
  if (score >= 85) urgency = "critical";
  else if (score >= 68) urgency = "high";
  else if (score >= 42) urgency = "medium";

  const hot = category !== "spam" && (score >= 68 || vip || urgency === "critical");
  const reasoning =
    reasons.length > 0
      ? reasons.join(". ") + "."
      : "Routine correspondence with no strong urgency markers.";

  return {
    priorityScore: score,
    urgency,
    reasoning,
    actionItems: Array.from(new Set(actionItems)).slice(0, 4),
    deadline,
    hot,
    vip,
    category,
  };
}

export function enrichMessage(message: MailMessage): MailMessage {
  return { ...message, ...scoreMessage(message) };
}

export function isLikelySpam(message: MailMessage): boolean {
  return scoreMessage(message).category === "spam" || message.folder === "spam";
}
