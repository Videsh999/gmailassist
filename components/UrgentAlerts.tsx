"use client";

import { formatRelativeDate } from "@/lib/format";
import type { UrgentAlert } from "@/lib/types";

const SEVERITY_CLASS: Record<UrgentAlert["severity"], string> = {
  emergency: "border-rose-400/40 bg-rose-500/15 text-rose-100",
  urgent: "border-orange-400/40 bg-orange-500/15 text-orange-100",
  hot: "border-amber-400/40 bg-amber-500/15 text-amber-100",
  high: "border-sky-400/40 bg-sky-500/15 text-sky-100",
};

export function UrgentAlerts({ alerts }: { alerts: UrgentAlert[] }) {
  if (alerts.length === 0) {
    return (
      <section className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
        <h2 className="text-sm font-semibold">Urgent & Emergency Alerts</h2>
        <p className="mt-2 text-sm text-slate-400">No emergency, urgent, or hot mail is waiting.</p>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-rose-400/20 bg-rose-500/5 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-rose-100">Urgent & Emergency Alerts</h2>
        <span className="text-xs text-rose-200">{alerts.length} need attention</span>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {alerts.map((alert) => (
          <article key={alert.id} className="rounded-2xl border border-white/10 bg-[#0e1524] p-4">
            <div className="flex items-center justify-between gap-3">
              <span className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide ${SEVERITY_CLASS[alert.severity]}`}>
                {alert.severity}
              </span>
              <span className="text-[11px] text-slate-400">{formatRelativeDate(alert.timestamp)}</span>
            </div>
            <h3 className="mt-2 text-sm font-semibold">{alert.subject}</h3>
            <p className="mt-1 text-xs text-slate-400">{alert.fromName}</p>
            <p className="mt-2 text-sm text-slate-300">{alert.summary}</p>
            <p className="mt-2 text-xs text-teal-200">Recommended: {alert.recommendedAction}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
