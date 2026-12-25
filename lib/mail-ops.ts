import { enrichMessage, isLikelySpam } from "@/lib/scoring";
import { localDigest, localReply } from "@/lib/local-ai";
import type {
  ActivityEntry,
  AutomationId,
  AutomationRule,
  DigestBrief,
  MailMessage,
  PipelineRunResult,
  PipelineStep,
  SavedDraft,
} from "@/lib/types";

export type MailAction =
  | "markRead"
  | "markUnread"
  | "star"
  | "unstar"
  | "archive"
  | "trash"
  | "spam"
  | "notSpam"
  | "snooze"
  | "unsubscribe"
  | "restore";

function nowIso() {
  return new Date().toISOString();
}

function activity(
  rule: string,
  emailsProcessed: number,
  outcome: string,
  status: ActivityEntry["status"] = "success",
): ActivityEntry {
  return {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: nowIso(),
    rule,
    emailsProcessed,
    outcome,
    status,
  };
}

export function applyMailAction(
  messages: MailMessage[],
  ids: string[],
  action: MailAction,
  snoozeHours = 24,
): MailMessage[] {
  const idSet = new Set(ids);
  return messages.map((message) => {
    if (!idSet.has(message.id)) return message;
    switch (action) {
      case "markRead":
        return { ...message, unread: false };
      case "markUnread":
        return { ...message, unread: true };
      case "star":
        return { ...message, starred: true };
      case "unstar":
        return { ...message, starred: false };
      case "archive":
        return { ...message, folder: "archive", unread: false, labels: message.labels.filter((label) => label !== "INBOX") };
      case "trash":
        return { ...message, folder: "trash", labels: [...message.labels.filter((label) => label !== "INBOX"), "TRASH"] };
      case "spam":
        return { ...message, folder: "spam", category: "spam", labels: ["SPAM"] };
      case "notSpam":
        return enrichMessage({ ...message, folder: "inbox", labels: ["INBOX"] });
      case "snooze":
        return {
          ...message,
          snoozedUntil: new Date(Date.now() + snoozeHours * 3600 * 1000).toISOString(),
          unread: false,
        };
      case "unsubscribe":
        return { ...message, unsubscribed: true, folder: "archive", unread: false };
      case "restore":
        return enrichMessage({ ...message, folder: "inbox", labels: ["INBOX"] });
      default:
        return message;
    }
  });
}

export function deleteSpam(messages: MailMessage[], ids?: string[]): MailMessage[] {
  return messages.map((message) => {
    const isTarget = message.folder === "spam" && (!ids || ids.includes(message.id));
    return isTarget ? { ...message, folder: "trash", labels: ["TRASH"] } : message;
  });
}

export function triageMessages(messages: MailMessage[]): MailMessage[] {
  return messages.map((message) => {
    if (message.folder !== "inbox") return message;
    const enriched = enrichMessage(message);
    if (enriched.category === "spam") {
      return { ...enriched, folder: "spam", labels: ["SPAM"] };
    }
    return enriched;
  });
}

export function runPriorityScan(messages: MailMessage[]): MailMessage[] {
  return messages.map((message) => (message.folder === "inbox" ? enrichMessage(message) : message));
}

export function sweepSpam(messages: MailMessage[], deleteOnSweep: boolean): { messages: MailMessage[]; moved: number; deleted: number } {
  let moved = 0;
  let deleted = 0;
  const next = messages.map((message) => {
    if (message.folder === "inbox" && isLikelySpam(message)) {
      moved += 1;
      if (deleteOnSweep) {
        deleted += 1;
        return { ...message, folder: "trash" as const, category: "spam" as const, labels: ["TRASH"] };
      }
      return { ...message, folder: "spam" as const, category: "spam" as const, labels: ["SPAM"] };
    }
    if (deleteOnSweep && message.folder === "spam") {
      deleted += 1;
      return { ...message, folder: "trash" as const, labels: ["TRASH"] };
    }
    return message;
  });
  return { messages: next, moved, deleted };
}

export function draftVipAndSupport(messages: MailMessage[]): { drafts: SavedDraft[]; count: number } {
  const targets = messages.filter(
    (message) =>
      message.folder === "inbox" &&
      message.unread &&
      (message.hot || message.category === "support" || message.vip),
  );
  const drafts = targets.slice(0, 5).map((message) => {
    const draft = localReply(message, message.category === "support" ? "firm" : "professional");
    return {
      id: `draft_${message.id}_${Date.now()}`,
      subject: draft.subject,
      body: draft.body,
      to: message.fromEmail,
      createdAt: nowIso(),
      kind: message.category === "support" ? ("support" as const) : ("reply" as const),
    };
  });
  return { drafts, count: drafts.length };
}

export function runAutomationPipeline(input: {
  messages: MailMessage[];
  automations: AutomationRule[];
  ruleId?: AutomationId | "all";
}): PipelineRunResult {
  const enabled = new Set(
    input.automations.filter((rule) => rule.enabled).map((rule) => rule.id),
  );
  const requested = input.ruleId && input.ruleId !== "all" ? [input.ruleId] : (["triage", "priority", "digest", "spam", "drafts"] as AutomationId[]);
  const steps: PipelineStep[] = [];
  const activityLog: ActivityEntry[] = [];
  let messages = input.messages.map((message) => ({ ...message }));
  let digest: DigestBrief | null = null;
  let automatedActions = 0;
  const drafts: SavedDraft[] = [];

  const shouldRun = (id: AutomationId) => requested.includes(id) && (input.ruleId && input.ruleId !== "all" ? true : enabled.has(id));

  if (shouldRun("triage")) {
    messages = triageMessages(messages);
    const count = messages.filter((message) => message.folder === "inbox" || message.folder === "spam").length;
    automatedActions += count;
    steps.push({ id: "triage", label: "Triage & categorise", status: "done", detail: `Categorised ${count} messages.` });
    activityLog.push(activity("Auto-Triage & Categorise Incoming Mail", count, `Categorised ${count} messages.`));
  }

  if (shouldRun("priority")) {
    messages = runPriorityScan(messages);
    const hot = messages.filter((message) => message.folder === "inbox" && message.hot).length;
    automatedActions += hot;
    steps.push({ id: "priority", label: "Priority scan", status: "done", detail: `Flagged ${hot} Hot Mail threads.` });
    activityLog.push(activity("Priority Agent (Hot Mail Detection & Alerts)", hot, `Flagged ${hot} Hot Mail threads.`));
  }

  if (shouldRun("digest")) {
    digest = localDigest(messages);
    automatedActions += 1;
    steps.push({
      id: "digest",
      label: "Summary digest",
      status: "done",
      detail: digest.executiveSummary,
    });
    activityLog.push(activity("Auto-Summarise Daily Digest", digest.importantThreads.length, "Daily digest generated."));
  }

  if (shouldRun("spam")) {
    const spamRule = input.automations.find((rule) => rule.id === "spam");
    const deleteOnSweep = Boolean(spamRule?.config.deleteOnSweep);
    const result = sweepSpam(messages, deleteOnSweep);
    messages = result.messages;
    automatedActions += result.moved + result.deleted;
    const detail = deleteOnSweep
      ? `Moved ${result.moved} to spam and deleted ${result.deleted} junk messages.`
      : `Moved ${result.moved} suspected messages to Spam.`;
    steps.push({ id: "spam", label: "Spam sweep", status: "done", detail });
    activityLog.push(activity("Auto-Delete Spam & Block Clutter", result.moved + result.deleted, detail, result.moved ? "warning" : "success"));
  }

  if (shouldRun("drafts")) {
    const drafted = draftVipAndSupport(messages);
    drafts.push(...drafted.drafts);
    automatedActions += drafted.count;
    steps.push({
      id: "drafts",
      label: "Draft VIP & support replies",
      status: "done",
      detail: `Prepared ${drafted.count} reply drafts.`,
    });
    activityLog.push(activity("Auto-Draft Customer Support & VIP Replies", drafted.count, `Prepared ${drafted.count} reply drafts.`));
  }

  if (steps.length === 0) {
    steps.push({
      id: "none",
      label: "No automations enabled",
      status: "error",
      detail: "Enable at least one workflow in the Automation Hub.",
    });
  }

  return {
    steps,
    messages,
    digest,
    activity: activityLog,
    automatedActions,
    drafts,
  };
}
