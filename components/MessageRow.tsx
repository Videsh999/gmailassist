"use client";

import { Star } from "lucide-react";
import { formatRelativeDate, urgencyClass } from "@/lib/format";
import type { MailMessage } from "@/lib/types";

export function MessageRow({
  message,
  selected,
  checked,
  onSelect,
  onToggle,
}: {
  message: MailMessage;
  selected?: boolean;
  checked?: boolean;
  onSelect: () => void;
  onToggle?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full min-w-0 items-start gap-3 overflow-hidden rounded-2xl border px-3 py-3 text-left transition ${
        selected ? "border-teal-400/40 bg-teal-400/8" : "border-white/8 bg-white/3 hover:bg-white/6"
      }`}
    >
      {onToggle ? (
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => {
            event.stopPropagation();
            onToggle();
          }}
          onClick={(event) => event.stopPropagation()}
          className="mt-1"
        />
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <div className={`truncate text-sm ${message.unread ? "font-semibold text-white" : "text-slate-200"}`}>
            {message.fromName}
          </div>
          <div className="shrink-0 text-[11px] text-slate-400">{formatRelativeDate(message.date)}</div>
        </div>
        <div className="mt-0.5 truncate text-sm text-slate-100">{message.subject}</div>
        <div className="mt-1 line-clamp-1 text-xs text-slate-400">{message.snippet}</div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {message.hot ? (
            <span className="rounded-full border border-rose-400/30 bg-rose-400/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-rose-200">
              Hot Mail
            </span>
          ) : null}
          <span className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide ${urgencyClass(message.urgency)}`}>
            {message.urgency}
          </span>
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-300">
            {message.category}
          </span>
          {message.starred ? <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" /> : null}
        </div>
      </div>
    </button>
  );
}
