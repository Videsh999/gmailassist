import { google } from "googleapis";
import { ACCOUNT_EMAIL } from "@/lib/constants";
import { enrichMessage } from "@/lib/scoring";
import type { MailFolder, MailMessage } from "@/lib/types";
import type { TokenBundle } from "@/lib/oauth";

function gmailClient(tokens: TokenBundle) {
  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
  auth.setCredentials({
    access_token: tokens.accessToken,
    refresh_token: tokens.refreshToken,
  });
  return google.gmail({ version: "v1", auth });
}

function header(headers: { name?: string | null; value?: string | null }[] | undefined, name: string) {
  return headers?.find((item) => item.name?.toLowerCase() === name.toLowerCase())?.value ?? "";
}

function decodeBody(data?: string | null) {
  if (!data) return "";
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
}

function extractBody(payload: {
  mimeType?: string | null;
  body?: { data?: string | null } | null;
  parts?: unknown;
} | null | undefined): string {
  if (!payload) return "";
  if (payload.body?.data && (!payload.mimeType || payload.mimeType.startsWith("text/"))) {
    return decodeBody(payload.body.data);
  }
  const parts = (payload.parts as typeof payload[] | undefined) ?? [];
  for (const part of parts) {
    const text = extractBody(part);
    if (text) return text;
  }
  return "";
}

function folderFromLabels(labels: string[]): MailFolder {
  if (labels.includes("TRASH")) return "trash";
  if (labels.includes("SPAM")) return "spam";
  if (labels.includes("SENT")) return "sent";
  if (labels.includes("DRAFT")) return "drafts";
  if (!labels.includes("INBOX")) return "archive";
  return "inbox";
}

function parseFrom(raw: string): { fromName: string; fromEmail: string } {
  const match = raw.match(/^(?:"?([^"]*)"?\s)?<?([^>]+@[^>]+)>?$/);
  if (!match) return { fromName: raw || "Unknown", fromEmail: raw || "unknown@unknown" };
  return {
    fromName: (match[1] || match[2]).trim(),
    fromEmail: match[2].trim().toLowerCase(),
  };
}

export async function listGmailMessages(tokens: TokenBundle, query: string, maxResults = 40): Promise<MailMessage[]> {
  const gmail = gmailClient(tokens);
  const list = await gmail.users.messages.list({
    userId: "me",
    q: query,
    maxResults,
  });
  const ids = list.data.messages ?? [];
  const messages = await Promise.all(
    ids.map(async (item) => {
      const full = await gmail.users.messages.get({
        userId: "me",
        id: item.id ?? "",
        format: "full",
      });
      const payload = full.data.payload;
      const headers = payload?.headers ?? [];
      const labels = full.data.labelIds ?? [];
      const from = parseFrom(header(headers, "From"));
      const body = extractBody(payload) || full.data.snippet || "";
      const message: MailMessage = {
        id: full.data.id ?? item.id ?? "",
        threadId: full.data.threadId ?? "",
        fromName: from.fromName,
        fromEmail: from.fromEmail,
        to: header(headers, "To") || tokens.email || ACCOUNT_EMAIL,
        subject: header(headers, "Subject") || "(no subject)",
        snippet: full.data.snippet ?? "",
        body,
        date: new Date(Number(full.data.internalDate ?? Date.now())).toISOString(),
        unread: labels.includes("UNREAD"),
        starred: labels.includes("STARRED"),
        folder: folderFromLabels(labels),
        category: "work",
        labels,
        vip: false,
        priorityScore: 0,
        urgency: "low",
        reasoning: "",
        actionItems: [],
        deadline: null,
        hot: false,
        snoozedUntil: null,
        unsubscribed: false,
      };
      return enrichMessage(message);
    }),
  );
  return messages.sort((a, b) => +new Date(b.date) - +new Date(a.date));
}

export async function modifyGmailMessages(
  tokens: TokenBundle,
  ids: string[],
  action: "markRead" | "markUnread" | "star" | "unstar" | "archive" | "trash" | "spam" | "notSpam",
) {
  const gmail = gmailClient(tokens);
  await Promise.all(
    ids.map(async (id) => {
      if (action === "trash") {
        await gmail.users.messages.trash({ userId: "me", id });
        return;
      }
      const addLabelIds: string[] = [];
      const removeLabelIds: string[] = [];
      if (action === "markRead") removeLabelIds.push("UNREAD");
      if (action === "markUnread") addLabelIds.push("UNREAD");
      if (action === "star") addLabelIds.push("STARRED");
      if (action === "unstar") removeLabelIds.push("STARRED");
      if (action === "archive") removeLabelIds.push("INBOX");
      if (action === "spam") {
        addLabelIds.push("SPAM");
        removeLabelIds.push("INBOX");
      }
      if (action === "notSpam") {
        removeLabelIds.push("SPAM");
        addLabelIds.push("INBOX");
      }
      await gmail.users.messages.modify({
        userId: "me",
        id,
        requestBody: { addLabelIds, removeLabelIds },
      });
    }),
  );
}

export async function deleteGmailSpam(tokens: TokenBundle, ids?: string[]) {
  const gmail = gmailClient(tokens);
  const spamIds =
    ids ??
    (
      await gmail.users.messages.list({
        userId: "me",
        q: "in:spam",
        maxResults: 100,
      })
    ).data.messages?.map((item) => item.id ?? "") ??
    [];
  await Promise.all(spamIds.filter(Boolean).map((id) => gmail.users.messages.trash({ userId: "me", id })));
  return spamIds.length;
}

function encodeMessage(raw: string) {
  return Buffer.from(raw).toString("base64url");
}

export async function createGmailDraft(
  tokens: TokenBundle,
  input: { to: string; subject: string; body: string; threadId?: string },
) {
  const gmail = gmailClient(tokens);
  const raw = [
    `To: ${input.to}`,
    `Subject: ${input.subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    input.body,
  ].join("\n");
  const draft = await gmail.users.drafts.create({
    userId: "me",
    requestBody: {
      message: {
        raw: encodeMessage(raw),
        threadId: input.threadId,
      },
    },
  });
  return draft.data.id;
}

export async function sendGmailMessage(
  tokens: TokenBundle,
  input: { to: string; subject: string; body: string; threadId?: string },
) {
  const gmail = gmailClient(tokens);
  const raw = [
    `To: ${input.to}`,
    `Subject: ${input.subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    input.body,
  ].join("\n");
  const sent = await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw: encodeMessage(raw),
      threadId: input.threadId,
    },
  });
  return sent.data.id;
}
