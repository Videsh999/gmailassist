"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageRow } from "@/components/MessageRow";
import { useMail } from "@/components/MailProvider";
import { urgencyClass } from "@/lib/format";
import type { Urgency } from "@/lib/types";

export default function PriorityPage() {
  const router = useRouter();
  const { messages, selectedId, setSelectedId, runAction } = useMail();
  const [urgency, setUrgency] = useState<Urgency | "all">("all");
  const [sort, setSort] = useState<"score" | "date">("score");

  const queue = useMemo(() => {
    return messages
      .filter((message) => message.folder === "inbox" && !message.snoozedUntil)
      .filter((message) => (urgency === "all" ? true : message.urgency === urgency))
      .sort((a, b) => (sort === "score" ? b.priorityScore - a.priorityScore : +new Date(b.date) - +new Date(a.date)));
  }, [messages, urgency, sort]);

  const selected = queue.find((message) => message.id === selectedId) ?? queue[0] ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Priority Agent</h1>
          <p className="text-sm text-slate-400">Urgency, VIP senders, deadlines, and Hot Mail scoring.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", "critical", "high", "medium", "low"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setUrgency(value)}
              className={`rounded-full border px-3 py-1.5 text-xs capitalize ${
                urgency === value ? "border-teal-400/40 bg-teal-400/10 text-teal-200" : "border-white/10 text-slate-300"
              }`}
            >
              {value}
            </button>
          ))}
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as "score" | "date")}
            className="rounded-full border border-white/10 bg-[#0e1524] px-3 py-1.5 text-xs"
          >
            <option value="score">Sort by score</option>
            <option value="date">Sort by date</option>
          </select>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="min-w-0 space-y-2">
          {queue.map((message) => (
            <MessageRow
              key={message.id}
              message={message}
              selected={selected?.id === message.id}
              onSelect={() => setSelectedId(message.id)}
            />
          ))}
        </div>
        <div className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-400">{selected.fromName}</div>
                  <h2 className="mt-1 text-lg font-semibold">{selected.subject}</h2>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-semibold text-teal-300">{selected.priorityScore}</div>
                  <div className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[10px] uppercase ${urgencyClass(selected.urgency)}`}>
                    {selected.urgency}
                  </div>
                </div>
              </div>
              <p className="text-sm leading-6 text-slate-300">{selected.reasoning}</p>
              {selected.deadline ? <p className="text-sm text-amber-200">Deadline: {selected.deadline}</p> : null}
              <div>
                <div className="text-xs uppercase tracking-wide text-slate-400">Action items</div>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-200">
                  {selected.actionItems.length ? selected.actionItems.map((item) => <li key={item}>{item}</li>) : <li>No explicit action extracted.</li>}
                </ul>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">{selected.body}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rounded-xl bg-teal-400 px-3 py-2 text-sm font-medium text-slate-950" onClick={() => router.push(`/summaries?id=${selected.id}`)}>
                  Summarise
                </button>
                <button type="button" className="rounded-xl border border-white/10 px-3 py-2 text-sm" onClick={() => router.push(`/compose?id=${selected.id}`)}>
                  Draft Reply
                </button>
                <button type="button" className="rounded-xl border border-white/10 px-3 py-2 text-sm" onClick={() => void runAction([selected.id], "snooze")}>
                  Snooze
                </button>
                <button type="button" className="rounded-xl border border-white/10 px-3 py-2 text-sm" onClick={() => void runAction([selected.id], "archive")}>
                  Archive
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">No messages match this filter.</p>
          )}
        </div>
      </div>
    </div>
  );
}
