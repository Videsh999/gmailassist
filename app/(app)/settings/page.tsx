"use client";

import { ACCOUNT_EMAIL } from "@/lib/constants";
import { useMail } from "@/components/MailProvider";

export default function SettingsPage() {
  const { status, resetDemo, refresh } = useMail();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Settings / Connect Gmail</h1>
        <p className="text-sm text-slate-400">Live Gmail OAuth or Interactive Demo Mode for {ACCOUNT_EMAIL}.</p>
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
            <dd>{status?.mode === "live" ? "Live Gmail" : "Interactive Demo Mode"}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Google OAuth configured</dt>
            <dd>{status?.gmailConfigured ? "Yes" : "No"}</dd>
          </div>
          <div>
            <dt className="text-slate-400">AI provider</dt>
            <dd>{status?.aiConfigured ? status.aiProvider : "Local fallback (no key set)"}</dd>
          </div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          {status?.gmailConfigured ? (
            <a href="/api/auth/google?intent=gmail" className="rounded-xl bg-teal-400 px-3 py-2 text-sm font-medium text-slate-950">
              Connect Gmail
            </a>
          ) : (
            <a href="#oauth-setup" className="rounded-xl border border-white/10 px-3 py-2 text-sm">
              Connect Gmail (add OAuth keys first)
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
          {status?.mode !== "live" ? (
            <button type="button" onClick={() => void resetDemo()} className="rounded-xl border border-white/10 px-3 py-2 text-sm">
              Reset demo mailbox
            </button>
          ) : null}
        </div>
      </section>

      <section id="oauth-setup" className="rounded-3xl border border-white/10 bg-[#0e1524] p-5 text-sm leading-6 text-slate-300">
        <h2 className="text-sm font-semibold text-white">Vercel environment variables</h2>
        <p className="mt-2">
          Add these in the Vercel project settings. The dashboard stays locked until Google login is configured, then only the authorised Gmail account can sign in.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>
            <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> from a Google Cloud OAuth client
          </li>
          <li>
            Authorised redirect URI — <code>{status?.redirectUri ?? "https://your-app.vercel.app/api/auth/callback"}</code>. Add every preview and production URL you use.
          </li>
          <li>
            <code>NEXTAUTH_SECRET</code> or <code>AUTH_SECRET</code> to encrypt the Gmail token cookie
          </li>
          <li>
            Optional AI keys: <code>OPENAI_API_KEY</code>, <code>XAI_API_KEY</code>, or <code>AI_GATEWAY_API_KEY</code>
          </li>
        </ul>
        <p className="mt-3">
          In Google Cloud Console, enable the Gmail API and add the redirect URI above. Authorised JavaScript origins should include your Vercel domain.
        </p>
      </section>
    </div>
  );
}
