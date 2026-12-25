import { ACCOUNT_EMAIL } from "@/lib/constants";
import { sql } from "@/lib/db";
import { enrichMessage } from "@/lib/scoring";
import type { DigestBrief, MailMessage, UrgentAlert } from "@/lib/types";

export interface SyncSnapshot {
  account: string;
  syncedAt: string;
  messages: MailMessage[];
  digest: DigestBrief | null;
  alerts: UrgentAlert[];
  stats: {
    inbox: number;
    unread: number;
    spam: number;
    hot: number;
  };
}

const ROW_ID = "primary";

function asMessages(value: unknown): MailMessage[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item, index) => {
      const message: MailMessage = {
        id: String(item.id ?? `sync_${index}`),
        threadId: String(item.threadId ?? item.id ?? `thread_${index}`),
        fromName: String(item.fromName ?? item.from ?? "Unknown"),
        fromEmail: String(item.fromEmail ?? "unknown@example.com").toLowerCase(),
        to: String(item.to ?? ACCOUNT_EMAIL),
        subject: String(item.subject ?? "(no subject)"),
        snippet: String(item.snippet ?? item.summary ?? ""),
        body: String(item.body ?? item.snippet ?? ""),
        date: String(item.date ?? item.timestamp ?? new Date().toISOString()),
        unread: Boolean(item.unread ?? true),
        starred: Boolean(item.starred ?? false),
        folder: (item.folder as MailMessage["folder"]) ?? (item.spam ? "spam" : "inbox"),
        category: (item.category as MailMessage["category"]) ?? "work",
        labels: Array.isArray(item.labels) ? item.labels.map(String) : [],
        vip: Boolean(item.vip ?? false),
        priorityScore: Number(item.priorityScore ?? 0),
        urgency: (item.urgency as MailMessage["urgency"]) ?? "low",
        reasoning: String(item.reasoning ?? item.summary ?? ""),
        actionItems: Array.isArray(item.actionItems) ? item.actionItems.map(String) : [],
        deadline: item.deadline ? String(item.deadline) : null,
        hot: Boolean(item.hot ?? item.emergency ?? false),
        snoozedUntil: item.snoozedUntil ? String(item.snoozedUntil) : null,
        unsubscribed: Boolean(item.unsubscribed ?? false),
      };
      return message.priorityScore > 0 ? message : enrichMessage(message);
    });
}

export function normalizeSyncPayload(body: Record<string, unknown>): SyncSnapshot {
  const inbox = asMessages(body.inbox ?? body.messages);
  const spam = asMessages(body.spam).map((message) => ({
    ...message,
    folder: "spam" as const,
    category: "spam" as const,
  }));
  const messages = [...inbox, ...spam];
  const digest = (body.digest as DigestBrief | undefined) ?? null;
  const alerts = Array.isArray(body.alerts) ? (body.alerts as UrgentAlert[]) : [];
  const syncedAt = String(body.syncedAt ?? body.timestamp ?? new Date().toISOString());
  return {
    account: String(body.account ?? ACCOUNT_EMAIL),
    syncedAt,
    messages,
    digest,
    alerts,
    stats: {
      inbox: messages.filter((message) => message.folder === "inbox").length,
      unread: messages.filter((message) => message.folder === "inbox" && message.unread).length,
      spam: messages.filter((message) => message.folder === "spam").length,
      hot: messages.filter((message) => message.folder === "inbox" && message.hot).length,
    },
  };
}

export async function readSyncSnapshot(): Promise<SyncSnapshot | null> {
  const rows = await sql<{ payload: SyncSnapshot | string }>(
    "select payload from mailbox_sync where id = $1",
    [ROW_ID],
  );
  if (!rows[0]) return null;
  const payload = typeof rows[0].payload === "string" ? (JSON.parse(rows[0].payload) as SyncSnapshot) : rows[0].payload;
  return payload?.messages ? payload : null;
}

export async function writeSyncSnapshot(snapshot: SyncSnapshot): Promise<void> {
  await sql(
    `insert into mailbox_sync (id, account, payload, synced_at, updated_at)
     values ($1, $2, $3::jsonb, $4, now())
     on conflict (id) do update set
       account = excluded.account,
       payload = excluded.payload,
       synced_at = excluded.synced_at,
       updated_at = now()`,
    [ROW_ID, snapshot.account, JSON.stringify(snapshot), snapshot.syncedAt],
  );
}

export async function updateSyncedMessages(messages: MailMessage[]): Promise<SyncSnapshot | null> {
  const current = await readSyncSnapshot();
  if (!current) return null;
  const next: SyncSnapshot = {
    ...current,
    messages,
    stats: {
      inbox: messages.filter((message) => message.folder === "inbox").length,
      unread: messages.filter((message) => message.folder === "inbox" && message.unread).length,
      spam: messages.filter((message) => message.folder === "spam").length,
      hot: messages.filter((message) => message.folder === "inbox" && message.hot).length,
    },
  };
  await writeSyncSnapshot(next);
  return next;
}
