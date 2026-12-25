"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MessageRow } from "@/components/MessageRow";
import { useMail } from "@/components/MailProvider";
import type { DigestBrief, SummaryResult } from "@/lib/types";
import { Suspense } from "react";

function SummariesInner() {
  const params = useSearchParams();
  const { messages, digest, setDigest, notify } = useMail();
  const inbox = messages.filter((message) => message.folder === "inbox");
  const initialId = params.get("id");
  const [selectedId, setSelectedId] = useState(initialId ?? inbox[0]?.id ?? "");
  const [summary, setSummary] = useState<SummaryResult | null>(null);
  const [loading, setLoading] = useState(false);

  const selected = useMemo(() => inbox.find((message) => message.id === selectedId) ?? inbox[0], [inbox, selectedId]);

  async function summariseThread() {
    if (!selected) return;
    setLoading(true);
    const res = await fetch("/api/ai/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [selected] }),
    });
    setSummary((await res.json()) as SummaryResult);
    setLoading(false);
  }

  async function summariseInbox() {
    setLoading(true);
    const res = await fetch("/api/ai/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: inbox.slice(0, 8) }),
    });
    setSummary((await res.json()) as SummaryResult);
    setLoading(false);
  }

  async function generateDigest() {
    setLoading(true);
    const res = await fetch("/api/ai/digest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });
    const next = (await res.json()) as DigestBrief;
    setDigest(next);
    setLoading(false);
    notify("Daily digest generated");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">AI Summariser & Inbox Reviews</h1>
          <p className="text-sm text-slate-400">Thread summaries, sentiment, and a daily decision brief.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void summariseThread()} className="rounded-xl bg-teal-400 px-3 py-2 text-sm font-medium text-slate-950">
            Summarise thread
          </button>
          <button type="button" onClick={() => void summariseInbox()} className="rounded-xl border border-white/10 px-3 py-2 text-sm">
            Summarise inbox
          </button>
          <button type="button" onClick={() => void generateDigest()} className="rounded-xl border border-white/10 px-3 py-2 text-sm">
            Generate daily digest
          </button>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="min-w-0 space-y-2">
          {inbox.map((message) => (
            <MessageRow
              key={message.id}
              message={message}
              selected={selected?.id === message.id}
              onSelect={() => setSelectedId(message.id)}
            />
          ))}
        </div>
        <div className="space-y-4">
          <div className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
            <h2 className="text-sm font-semibold">Summary</h2>
            {loading ? <p className="mt-3 text-sm text-slate-400">Working…</p> : null}
            {summary ? (
              <div className="mt-3 space-y-3 text-sm text-slate-200">
                <p>{summary.executiveSummary}</p>
                <p className="text-slate-400">Sentiment: {summary.sentiment} · Source: {summary.source}</p>
                <ul className="list-disc space-y-1 pl-5">
                  {summary.keyTakeaways.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p className="text-teal-200">Next action: {summary.recommendedAction}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-400">Select a thread and generate a summary.</p>
            )}
          </div>
          <div className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
            <h2 className="text-sm font-semibold">Daily digest</h2>
            {digest ? (
              <div className="mt-3 space-y-3 text-sm text-slate-200">
                <p>{digest.executiveSummary}</p>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-400">Important threads</div>
                  <ul className="mt-2 space-y-2">
                    {digest.importantThreads.map((thread) => (
                      <li key={thread.id}>
                        <span className="font-medium">{thread.subject}</span> — {thread.note}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-400">Pending follow-ups</div>
                  <ul className="mt-2 list-disc pl-5">
                    {digest.pendingFollowUps.map((item) => (
                      <li key={item.id}>
                        {item.subject}: {item.action}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-slate-400">Decisions</div>
                  <ul className="mt-2 list-disc pl-5">
                    {digest.decisions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-400">Generate a digest to group important threads and decisions.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SummariesPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-400">Loading summaries…</p>}>
      <SummariesInner />
    </Suspense>
  );
}
