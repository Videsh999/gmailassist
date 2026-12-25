import type { MailMessage, UrgentAlert } from "@/lib/types";

const EMERGENCY_PATTERNS = [
  /\bemergency\b/i,
  /\burgent\b/i,
  /\basap\b/i,
  /\bfinal notice\b/i,
  /\baction required\b/i,
  /\bexpires today\b/i,
  /\bby eod\b/i,
];

export function severityFor(message: MailMessage): UrgentAlert["severity"] | null {
  if (message.folder !== "inbox") return null;
  const text = `${message.subject} ${message.snippet} ${message.body}`;
  if (message.urgency === "critical" && EMERGENCY_PATTERNS.some((pattern) => pattern.test(text))) {
    return /\bemergency\b/i.test(text) ? "emergency" : "urgent";
  }
  if (message.urgency === "critical") return "urgent";
  if (message.hot) return "hot";
  if (message.urgency === "high") return "high";
  return null;
}

export function buildAlerts(messages: MailMessage[], provided?: UrgentAlert[]): UrgentAlert[] {
  if (provided?.length) {
    return provided.slice(0, 8);
  }
  return messages
    .map((message) => {
      const severity = severityFor(message);
      if (!severity) return null;
      return {
        id: message.id,
        severity,
        subject: message.subject,
        fromName: message.fromName,
        fromEmail: message.fromEmail,
        timestamp: message.date,
        summary: message.snippet || message.reasoning,
        recommendedAction: message.actionItems[0] ?? `Review and reply to ${message.fromName}`,
      } satisfies UrgentAlert;
    })
    .filter((alert): alert is UrgentAlert => Boolean(alert))
    .sort((a, b) => {
      const rank = { emergency: 0, urgent: 1, hot: 2, high: 3 };
      return rank[a.severity] - rank[b.severity] || +new Date(b.timestamp) - +new Date(a.timestamp);
    })
    .slice(0, 8);
}
