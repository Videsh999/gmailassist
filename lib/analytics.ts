import type { ActivityEntry, AnalyticsSnapshot, MailMessage } from "@/lib/types";

const CATEGORY_NAMES: Record<string, string> = {
  priority: "Priority",
  support: "Support",
  work: "Work",
  newsletters: "Newsletters",
  promotions: "Promotions",
  spam: "Spam",
};

export function buildAnalytics(
  messages: MailMessage[],
  activity: ActivityEntry[],
  automatedActionsToday: number,
): AnalyticsSnapshot {
  const inbox = messages.filter((message) => message.folder === "inbox");
  const spam = messages.filter((message) => message.folder === "spam");
  const unread = inbox.filter((message) => message.unread).length;
  const hotMail = inbox.filter((message) => message.hot).length;

  const counts: Record<string, number> = {
    priority: 0,
    support: 0,
    work: 0,
    newsletters: 0,
    promotions: 0,
    spam: spam.length,
  };
  for (const message of inbox) {
    counts[message.category] = (counts[message.category] ?? 0) + 1;
  }

  const dailyVolume = Array.from({ length: 7 }).map((_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    const received = messages.filter((message) => message.date.slice(0, 10) === key).length;
    const automated = activity.filter((entry) => entry.timestamp.slice(0, 10) === key).reduce((sum, entry) => sum + entry.emailsProcessed, 0);
    return {
      day: date.toLocaleDateString("en-IN", { weekday: "short" }),
      received,
      automated,
    };
  });

  const today = new Date().toISOString().slice(0, 10);
  const todayActions =
    automatedActionsToday +
    activity.filter((entry) => entry.timestamp.slice(0, 10) === today).reduce((sum, entry) => sum + entry.emailsProcessed, 0);

  return {
    totalInbox: inbox.length,
    unread,
    hotMail,
    spamDetected: spam.length,
    automatedActionsToday: todayActions,
    avgResponseHours: unread > 6 ? 5.4 : unread > 2 ? 3.1 : 1.8,
    byCategory: Object.entries(counts).map(([key, value]) => ({
      name: CATEGORY_NAMES[key] ?? key,
      value,
    })),
    dailyVolume,
  };
}
