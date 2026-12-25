"use client";

import { useMemo, useState } from "react";
import { MessageRow } from "@/components/MessageRow";
import { useMail } from "@/components/MailProvider";

const TABS = ["All", "Unread", "Hot Mail", "Support", "Newsletters", "Spam"] as const;

export default function InboxPage() {
  const { messages, runAction } = useMail();
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState<string[]>([]);

  const visible = useMemo(() => {
    return messages
      .filter((message) => (tab === "Spam" ? message.folder === "spam" : message.folder === "inbox"))
      .filter((message) => {
        if (tab === "Unread") return message.unread;
        if (tab === "Hot Mail") return message.hot;
        if (tab === "Support") return message.category === "support";
        if (tab === "Newsletters") return message.category === "newsletters";
        return true;
      })
      .filter((message) => {
        const haystack = `${message.fromName} ${message.subject} ${message.snippet}`.toLowerCase();
        return haystack.includes(query.toLowerCase());
      });
  }, [messages, tab, query]);

  const selected = visible.find((message) => message.id === selectedId) ?? visible[0] ?? null;

  function toggle(id: string) {
    setChecked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  const bulkIds = checked.length ? checked : selected ? [selected.id] : [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Inbox Control</h1>
        <p className="text-sm text-slate-400">Search, filter, and act on mail in bulk.</p>
      </div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search mail"
          className="w-full rounded-xl border border-white/10 bg-[#0e1524] px-3 py-2 text-sm lg:max-w-sm"
        />
        <div className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`rounded-full border px-3 py-1.5 text-xs ${tab === item ? "border-teal-400/40 bg-teal-400/10 text-teal-200" : "border-white/10 text-slate-300"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded-xl border border-white/10 px-3 py-2 text-sm" onClick={() => void runAction(bulkIds, "markRead")}>
          Mark Read
        </button>
        <button type="button" className="rounded-xl border border-white/10 px-3 py-2 text-sm" onClick={() => void runAction(bulkIds, "markUnread")}>
          Mark Unread
        </button>
        <button
          type="button"
          className="rounded-xl border border-white/10 px-3 py-2 text-sm"
          onClick={() => {
            const selectedMessages = messages.filter((message) => bulkIds.includes(message.id));
            const shouldUnstar = selectedMessages.length > 0 && selectedMessages.every((message) => message.starred);
            void runAction(bulkIds, shouldUnstar ? "unstar" : "star");
          }}
        >
          Star
        </button>
        <button type="button" className="rounded-xl border border-white/10 px-3 py-2 text-sm" onClick={() => void runAction(bulkIds, "archive")}>
          Archive
        </button>
        <button type="button" className="rounded-xl border border-white/10 px-3 py-2 text-sm" onClick={() => void runAction(bulkIds, "trash")}>
          Move to Trash
        </button>
      </div>
      <div className="grid min-w-0 gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="min-w-0 space-y-2">
          {visible.map((message) => (
            <MessageRow
              key={message.id}
              message={message}
              selected={selected?.id === message.id}
              checked={checked.includes(message.id)}
              onSelect={() => setSelectedId(message.id)}
              onToggle={() => toggle(message.id)}
            />
          ))}
        </div>
        <div className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
          {selected ? (
            <div className="space-y-3">
              <div className="text-xs text-slate-400">{selected.fromEmail}</div>
              <h2 className="text-lg font-semibold">{selected.subject}</h2>
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">{selected.body}</p>
            </div>
          ) : (
            <p className="text-sm text-slate-400">No messages in this view.</p>
          )}
        </div>
      </div>
    </div>
  );
}
