"use client";

import { ACCOUNT_EMAIL } from "@/lib/constants";
import { useMail } from "@/components/MailProvider";
import { formatDateTime } from "@/lib/format";

export default function SettingsPage() {
  const { status, resetDemo, refresh } = useMail();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-slate-400">
          Private dashboard for {ACCOUNT_EMAIL}. Live mail arrives through runtime sync. Google OAuth is optional.
        </p>
      </div>

      <section className="rounded-3xl border border-white/10 bg-[#0e1524] p-5">
        <h2 className="text-sm font-semibold">Connection status</h2>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-400">Account</dt>
            <dd>{status?.email ?? ACCOUNT_EMAIL}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Mode</dt>
            <dd>
              {status?.mode === "synced"
                ? "Live Synced"
                : status?.mode === "live"
                  ? "Live Gmail"
                  : "Interactive Demo Mode"}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Last sync</dt>
            <dd>{status?.lastSyncedAt ? formatDateTime(status.lastSyncedAt) : "No live sync yet"}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Optional Google OAuth</dt>
            <dd>{status?.gmailConfigured ? "Configured" : "Not configured"}</dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          {status?.gmailConfigured ? (
            <a href="/api/auth/google?intent=gmail" className="rounded-xl bg-teal-400 px-3 py-2 text-sm font-medium text-slate-950">
              Connect Gmail
            </a>
          ) : (
            <a href="#oauth-setup" className="rounded-xl border border-white/10 px-3 py-2 text-sm">
              Optional Gmail connect
            </a>
          )}
          {status?.gmailConnected ? (
            <form action="/api/auth/disconnect" method="post">
              <button type="submit" className="rounded-xl border border-white/10 px-3 py-2 text-sm">
                Disconnect Gmail
              </button>
            </form>
          ) : null}
          <button type="button" onClick={() => void refresh()} className="rounded-xl border border-white/10 px-3 py-2 text-sm">
            Refresh status
          </button>
          {status?.mode === "demo" ? (
            <button type="button" onClick={() => void resetDemo()} className="rounded-xl border border-white/10 px-3 py-2 text-sm">
              Reset demo mailbox
            </button>
          ) : null}
        </div>
      </section>

      <section id="oauth-setup" className="rounded-3xl border border-white/10 bg-[#0e1524] p-5 text-sm leading-6 text-slate-300">
        <h2 className="text-sm font-semibold text-white">Optional Google OAuth</h2>
        <p className="mt-2">
          The dashboard opens without Google Cloud OAuth. Add these only if you later want direct browser-side Gmail send or delete.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>
            <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code>
          </li>
          <li>
            Authorised redirect URI — <code>{status?.redirectUri ?? "https://your-app.example/api/auth/callback"}</code>
          </li>
        </ul>
      </section>
    </div>
  );
}
