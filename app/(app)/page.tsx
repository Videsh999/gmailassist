"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Play } from "lucide-react";
import { useMail } from "@/components/MailProvider";
import { UrgentAlerts } from "@/components/UrgentAlerts";
import { buildAlerts } from "@/lib/alerts";
import { buildAnalytics } from "@/lib/analytics";
import { ACCOUNT_EMAIL } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";

const PIE_COLORS = ["#fb7185", "#38bdf8", "#5eead4", "#a78bfa", "#fbbf24", "#94a3b8"];

export default function OverviewPage() {
  const { status, messages, activity, automatedActionsToday, runAutomations, pipelineRunning, pipelineSteps, ready } =
    useMail();

  const analytics = useMemo(
    () => buildAnalytics(messages, activity, automatedActionsToday),
    [messages, activity, automatedActionsToday],
  );
  const alerts = useMemo(() => buildAlerts(messages), [messages]);
  const modeLabel =
    status?.mode === "synced"
      ? `Live Synced — ${status.email}${status.lastSyncedAt ? ` · ${formatDateTime(status.lastSyncedAt)}` : ""}`
      : status?.mode === "live"
        ? "Live Gmail OAuth"
        : "Interactive Demo Mode";

  const kpis = [
    { label: "Total Inbox", value: analytics.totalInbox },
    { label: "Unread", value: analytics.unread },
    { label: "Priority / Hot Mail", value: analytics.hotMail },
    { label: "Spam Detected", value: analytics.spamDetected },
    { label: "Automated Actions Today", value: analytics.automatedActionsToday },
    { label: "Avg Response Time", value: `${analytics.avgResponseHours}h` },
  ];

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-white/4 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-teal-300">Command overview</p>
          <h1 className="mt-2 text-2xl font-semibold">Gmail Assist for Videsh</h1>
          <p className="mt-1 text-sm text-slate-400">
            {modeLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void runAutomations("all")}
          disabled={pipelineRunning || !ready}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-400 px-4 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60"
        >
          <Play className="h-4 w-4" />
          {pipelineRunning ? "Running pipeline…" : "Run All Automations"}
        </button>
      </section>

      <UrgentAlerts alerts={alerts} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-white/10 bg-[#0e1524] p-4">
            <div className="text-xs text-slate-400">{kpi.label}</div>
            <div className="mt-2 text-2xl font-semibold">{kpi.value}</div>
          </div>
        ))}
      </section>

      {pipelineSteps.length > 0 ? (
        <section className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
          <h2 className="text-sm font-semibold">Pipeline run log</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            {pipelineSteps.map((step) => (
              <div key={step.id} className="rounded-2xl border border-white/10 bg-white/4 p-3">
                <div className="text-xs uppercase tracking-wide text-slate-400">{step.status}</div>
                <div className="mt-1 text-sm font-medium">{step.label}</div>
                <div className="mt-1 text-xs text-slate-400">{step.detail}</div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
          <h2 className="text-sm font-semibold">Emails by category</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={analytics.byCategory} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95}>
                  {analytics.byCategory.map((entry, index) => (
                    <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-300">
            {analytics.byCategory.map((entry, index) => (
              <span key={entry.name} className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[index % PIE_COLORS.length] }} />
                {entry.name} ({entry.value})
              </span>
            ))}
          </div>
        </div>
        <div className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
          <h2 className="text-sm font-semibold">Daily volume & automation savings</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.dailyVolume}>
                <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="day" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip />
                <Bar dataKey="received" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="automated" fill="#5eead4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
