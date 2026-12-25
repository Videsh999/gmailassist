"use client";

import { useMail } from "@/components/MailProvider";
import { formatDateTime } from "@/lib/format";

export default function AutomationsPage() {
  const { automations, activity, toggleAutomation, updateAutomationConfig, runAutomations, pipelineRunning } = useMail();

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Automation Hub</h1>
          <p className="text-sm text-slate-400">Toggle workflows, tune rules, and run them on demand.</p>
        </div>
        <button
          type="button"
          disabled={pipelineRunning}
          onClick={() => void runAutomations("all")}
          className="rounded-2xl bg-teal-400 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-60"
        >
          Run All Automations
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {automations.map((rule) => (
          <div key={rule.id} className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{rule.name}</h2>
                <p className="mt-1 text-sm text-slate-400">{rule.description}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleAutomation(rule.id)}
                className={`rounded-full px-3 py-1 text-xs ${rule.enabled ? "bg-teal-400 text-slate-950" : "border border-white/10 text-slate-300"}`}
              >
                {rule.enabled ? "Enabled" : "Disabled"}
              </button>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              {Object.entries(rule.config).map(([key, value]) => (
                <label key={key} className="flex items-center justify-between gap-3">
                  <span className="text-slate-300">{key}</span>
                  {typeof value === "boolean" ? (
                    <input
                      type="checkbox"
                      checked={value}
                      onChange={(event) => updateAutomationConfig(rule.id, key, event.target.checked)}
                    />
                  ) : (
                    <input
                      value={String(value)}
                      onChange={(event) =>
                        updateAutomationConfig(
                          rule.id,
                          key,
                          typeof value === "number" ? Number(event.target.value) : event.target.value,
                        )
                      }
                      className="w-32 rounded-lg border border-white/10 bg-[#0b1220] px-2 py-1 text-right"
                    />
                  )}
                </label>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between">
              <div className="text-xs text-slate-400">
                Last run: {rule.lastRunAt ? formatDateTime(rule.lastRunAt) : "Never"}
              </div>
              <button
                type="button"
                disabled={pipelineRunning}
                onClick={() => void runAutomations(rule.id)}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm"
              >
                Run Now
              </button>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
        <h2 className="text-sm font-semibold">Activity / Run History</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="pb-2">Timestamp</th>
                <th className="pb-2">Rule</th>
                <th className="pb-2">Processed</th>
                <th className="pb-2">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {activity.map((entry) => (
                <tr key={entry.id} className="border-t border-white/8">
                  <td className="py-2 pr-3 text-slate-300">{formatDateTime(entry.timestamp)}</td>
                  <td className="py-2 pr-3">{entry.rule}</td>
                  <td className="py-2 pr-3">{entry.emailsProcessed}</td>
                  <td className="py-2 text-slate-300">{entry.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
