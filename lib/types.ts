export type MailCategory =
  | "priority"
  | "support"
  | "work"
  | "newsletters"
  | "promotions"
  | "spam";

export type Urgency = "critical" | "high" | "medium" | "low";

export type MailFolder = "inbox" | "spam" | "trash" | "archive" | "sent" | "drafts";

export type ReplyTone = "professional" | "direct" | "friendly" | "firm";

export type SupportIssue =
  | "Refund"
  | "Billing Dispute"
  | "Delayed Order"
  | "Account Access"
  | "Technical Support"
  | "Cancellation";

export type AutomationId =
  | "triage"
  | "priority"
  | "digest"
  | "spam"
  | "drafts";

export type ConnectionMode = "demo" | "live" | "synced";

export type AlertSeverity = "emergency" | "urgent" | "hot" | "high";

export interface UrgentAlert {
  id: string;
  severity: AlertSeverity;
  subject: string;
  fromName: string;
  fromEmail: string;
  timestamp: string;
  summary: string;
  recommendedAction: string;
}

export interface MailMessage {
  id: string;
  threadId: string;
  fromName: string;
  fromEmail: string;
  to: string;
  subject: string;
  snippet: string;
  body: string;
  date: string;
  unread: boolean;
  starred: boolean;
  folder: MailFolder;
  category: MailCategory;
  labels: string[];
  vip: boolean;
  priorityScore: number;
  urgency: Urgency;
  reasoning: string;
  actionItems: string[];
  deadline: string | null;
  hot: boolean;
  snoozedUntil: string | null;
  unsubscribed: boolean;
}

export interface AutomationRule {
  id: AutomationId;
  name: string;
  description: string;
  enabled: boolean;
  lastRunAt: string | null;
  config: Record<string, string | number | boolean>;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  rule: string;
  emailsProcessed: number;
  outcome: string;
  status: "success" | "warning" | "error";
}

export interface DigestBrief {
  generatedAt: string;
  executiveSummary: string;
  importantThreads: { id: string; subject: string; fromName: string; note: string }[];
  pendingFollowUps: { id: string; subject: string; action: string }[];
  decisions: string[];
}

export interface SummaryResult {
  executiveSummary: string;
  keyTakeaways: string[];
  sentiment: "positive" | "neutral" | "negative" | "mixed";
  recommendedAction: string;
  source: "llm" | "local";
}

export interface DraftResult {
  subject: string;
  body: string;
  source: "llm" | "local";
}

export interface PipelineStep {
  id: string;
  label: string;
  status: "pending" | "running" | "done" | "error";
  detail: string;
}

export interface PipelineRunResult {
  steps: PipelineStep[];
  messages: MailMessage[];
  digest: DigestBrief | null;
  activity: ActivityEntry[];
  automatedActions: number;
  drafts: SavedDraft[];
}

export interface AppStatus {
  email: string;
  mode: ConnectionMode;
  gmailConfigured: boolean;
  gmailConnected: boolean;
  aiConfigured: boolean;
  aiProvider: string | null;
  redirectUri: string;
  lastSyncedAt: string | null;
  viewerName: string | null;
}

export interface AnalyticsSnapshot {
  totalInbox: number;
  unread: number;
  hotMail: number;
  spamDetected: number;
  automatedActionsToday: number;
  avgResponseHours: number;
  byCategory: { name: string; value: number }[];
  dailyVolume: { day: string; received: number; automated: number }[];
}

export interface SavedDraft {
  id: string;
  subject: string;
  body: string;
  to: string;
  createdAt: string;
  kind: "reply" | "support";
}

export interface DemoState {
  messages: MailMessage[];
  automations: AutomationRule[];
  activity: ActivityEntry[];
  digest: DigestBrief | null;
  drafts: SavedDraft[];
  automatedActionsToday: number;
}
