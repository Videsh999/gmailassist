"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMail } from "@/components/MailProvider";
import { SUPPORT_ISSUES } from "@/lib/constants";
import type { DraftResult, ReplyTone, SupportIssue } from "@/lib/types";

function ComposeInner() {
  const params = useSearchParams();
  const { messages, saveDraft, notify, status } = useMail();
  const inbox = messages.filter((message) => message.folder === "inbox");
  const [mode, setMode] = useState<"reply" | "support">(params.get("id") ? "reply" : "reply");
  const [selectedId, setSelectedId] = useState(params.get("id") ?? inbox[0]?.id ?? "");
  const [tone, setTone] = useState<ReplyTone>("professional");
  const [company, setCompany] = useState("Amazon");
  const [issue, setIssue] = useState<SupportIssue>("Delayed Order");
  const [reference, setReference] = useState("402-1188291");
  const [details, setDetails] = useState("The USB-C dock order is delayed and I need a confirmed delivery date or a refund.");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [source, setSource] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const selected = useMemo(() => inbox.find((message) => message.id === selectedId) ?? inbox[0], [inbox, selectedId]);

  async function generateReply() {
    if (!selected) return;
    setBusy(true);
    const res = await fetch("/api/ai/draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: selected, tone }),
    });
    const draft = (await res.json()) as DraftResult;
    setTo(selected.fromEmail);
    setSubject(draft.subject);
    setBody(draft.body);
    setSource(draft.source);
    setBusy(false);
  }

  async function generateSupport() {
    setBusy(true);
    const res = await fetch("/api/ai/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ company, issue, reference, details }),
    });
    const draft = (await res.json()) as DraftResult;
    setTo(`support@${company.toLowerCase().replace(/\s+/g, "")}.com`);
    setSubject(draft.subject);
    setBody(draft.body);
    setSource(draft.source);
    setBusy(false);
  }

  async function copyDraft() {
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    notify("Draft copied");
  }

  async function saveAsDraft() {
    const res = await fetch("/api/gmail/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, subject, body, threadId: selected?.threadId }),
    });
    if (!res.ok) {
      notify("Could not save draft");
      return;
    }
    saveDraft({
      id: `local_${Date.now()}`,
      subject,
      body,
      to,
      createdAt: new Date().toISOString(),
      kind: mode,
    });
    notify(status?.mode === "live" ? "Saved as Gmail draft" : "Draft saved in demo workspace");
  }

  async function sendDraft() {
    const res = await fetch("/api/gmail/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, subject, body, threadId: selected?.threadId }),
    });
    if (!res.ok) {
      notify("Send failed");
      return;
    }
    notify(status?.mode === "live" ? "Email sent" : "Demo send recorded — connect Gmail to deliver for real");
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">AI Reply & Customer Support Drafter</h1>
        <p className="text-sm text-slate-400">Generate, edit, copy, save, or send a ready-to-go email.</p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setMode("reply")} className={`rounded-full px-3 py-1.5 text-sm ${mode === "reply" ? "bg-teal-400 text-slate-950" : "border border-white/10"}`}>
          Reply to Thread
        </button>
        <button type="button" onClick={() => setMode("support")} className={`rounded-full px-3 py-1.5 text-sm ${mode === "support" ? "bg-teal-400 text-slate-950" : "border border-white/10"}`}>
          Customer Support Composer
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
          {mode === "reply" ? (
            <div className="space-y-3">
              <label className="block text-sm">
                Thread
                <select value={selected?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2">
                  {inbox.map((message) => (
                    <option key={message.id} value={message.id}>
                      {message.fromName} — {message.subject}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Tone
                <select value={tone} onChange={(event) => setTone(event.target.value as ReplyTone)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2">
                  <option value="professional">Professional</option>
                  <option value="direct">Direct</option>
                  <option value="friendly">Friendly</option>
                  <option value="firm">Firm Escalation</option>
                </select>
              </label>
              <button type="button" onClick={() => void generateReply()} className="rounded-xl bg-teal-400 px-3 py-2 text-sm font-medium text-slate-950">
                {busy ? "Drafting…" : "Generate reply"}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block text-sm">
                Company
                <input value={company} onChange={(event) => setCompany(event.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2" />
              </label>
              <label className="block text-sm">
                Issue type
                <select value={issue} onChange={(event) => setIssue(event.target.value as SupportIssue)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2">
                  {SUPPORT_ISSUES.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                Order / reference
                <input value={reference} onChange={(event) => setReference(event.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2" />
              </label>
              <label className="block text-sm">
                Details
                <textarea value={details} onChange={(event) => setDetails(event.target.value)} rows={5} className="mt-1 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2" />
              </label>
              <button type="button" onClick={() => void generateSupport()} className="rounded-xl bg-teal-400 px-3 py-2 text-sm font-medium text-slate-950">
                {busy ? "Drafting…" : "Generate support email"}
              </button>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
          <div className="mb-3 text-sm font-semibold">Draft workspace {source ? `· ${source}` : ""}</div>
          <input value={to} onChange={(event) => setTo(event.target.value)} placeholder="To" className="mb-2 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2 text-sm" />
          <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" className="mb-2 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2 text-sm" />
          <textarea value={body} onChange={(event) => setBody(event.target.value)} rows={14} placeholder="Draft body" className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2 text-sm" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copyDraft()} className="rounded-xl border border-white/10 px-3 py-2 text-sm">
              Copy
            </button>
            <button type="button" onClick={() => void saveAsDraft()} className="rounded-xl border border-white/10 px-3 py-2 text-sm">
              Save as Gmail Draft
            </button>
            <button type="button" onClick={() => void sendDraft()} className="rounded-xl bg-teal-400 px-3 py-2 text-sm font-medium text-slate-950">
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ComposePage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-400">Loading composer…</p>}>
      <ComposeInner />
    </Suspense>
  );
}
