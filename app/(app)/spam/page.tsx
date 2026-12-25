"use client";

import { useMemo, useState } from "react";
import { MessageRow } from "@/components/MessageRow";
import { useMail } from "@/components/MailProvider";

export default function SpamPage() {
  const { messages, deleteSpam, runAction } = useMail();
  const [tab, setTab] = useState<"spam" | "newsletters">("spam");
  const [checked, setChecked] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const spam = messages.filter((message) => message.folder === "spam");
  const newsletters = useMemo(
    () =>
      messages.filter(
        (message) =>
          message.folder === "inbox" &&
          (message.category === "newsletters" || message.category === "promotions") &&
          !message.unsubscribed,
      ),
    [messages],
  );

  const senders = useMemo(() => {
    const map = new Map<string, { fromName: string; fromEmail: string; count: number; ids: string[] }>();
    for (const message of newsletters) {
      const current = map.get(message.fromEmail) ?? {
        fromName: message.fromName,
        fromEmail: message.fromEmail,
        count: 0,
        ids: [],
      };
      current.count += 1;
      current.ids.push(message.id);
      map.set(message.fromEmail, current);
    }
    return Array.from(map.values());
  }, [newsletters]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Spam & Clutter Manager</h1>
        <p className="text-sm text-slate-400">Sweep junk, delete spam, and clean up newsletters.</p>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setTab("spam")} className={`rounded-full px-3 py-1.5 text-sm ${tab === "spam" ? "bg-teal-400 text-slate-950" : "border border-white/10"}`}>
          Spam
        </button>
        <button type="button" onClick={() => setTab("newsletters")} className={`rounded-full px-3 py-1.5 text-sm ${tab === "newsletters" ? "bg-teal-400 text-slate-950" : "border border-white/10"}`}>
          Newsletter / Unsubscribe Cleanup
        </button>
      </div>

      {tab === "spam" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-xl bg-rose-400 px-3 py-2 text-sm font-medium text-slate-950" onClick={() => setConfirmOpen(true)}>
              Delete All Spam
            </button>
            <button
              type="button"
              className="rounded-xl border border-white/10 px-3 py-2 text-sm"
              onClick={() => void deleteSpam(checked)}
              disabled={checked.length === 0}
            >
              Delete selected
            </button>
          </div>
          <div className="space-y-2">
            {spam.map((message) => (
              <MessageRow
                key={message.id}
                message={message}
                checked={checked.includes(message.id)}
                onSelect={() =>
                  setChecked((current) =>
                    current.includes(message.id) ? current.filter((id) => id !== message.id) : [...current, message.id],
                  )
                }
                onToggle={() =>
                  setChecked((current) =>
                    current.includes(message.id) ? current.filter((id) => id !== message.id) : [...current, message.id],
                  )
                }
              />
            ))}
            {spam.length === 0 ? <p className="text-sm text-slate-400">Spam folder is empty.</p> : null}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {senders.map((sender) => (
            <div key={sender.fromEmail} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#0e1524] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-medium">{sender.fromName}</div>
                <div className="text-sm text-slate-400">
                  {sender.fromEmail} · {sender.count} messages
                </div>
              </div>
              <button
                type="button"
                className="rounded-xl bg-teal-400 px-3 py-2 text-sm font-medium text-slate-950"
                onClick={() => void runAction(sender.ids, "unsubscribe")}
              >
                Unsubscribe & clean up
              </button>
            </div>
          ))}
          {senders.length === 0 ? <p className="text-sm text-slate-400">No newsletter senders left to clean up.</p> : null}
        </div>
      )}

      {confirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0e1524] p-5">
            <h2 className="text-lg font-semibold">Delete all spam?</h2>
            <p className="mt-2 text-sm text-slate-400">This moves every spam message to trash. This cannot be undone from the dashboard.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="rounded-xl border border-white/10 px-3 py-2 text-sm" onClick={() => setConfirmOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="rounded-xl bg-rose-400 px-3 py-2 text-sm font-medium text-slate-950"
                onClick={() => {
                  setConfirmOpen(false);
                  void deleteSpam();
                }}
              >
                Confirm delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
