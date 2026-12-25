import { ACCOUNT_EMAIL } from "@/lib/constants";
import { isGmailConfigured } from "@/lib/oauth";
import { isAuthRequired } from "@/lib/session";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const configured = isGmailConfigured();
  const authRequired = isAuthRequired();
  const error =
    params.error === "denied"
      ? "This dashboard is restricted to the authorised Google account."
      : params.error === "oauth"
        ? "Google sign-in failed. Try again."
        : params.error === "config"
          ? "Add Google OAuth keys in Vercel before signing in."
          : null;

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0e1524] p-6 shadow-2xl">
        <p className="text-xs uppercase tracking-[0.2em] text-teal-300">Gmail Assist</p>
        <h1 className="mt-2 text-2xl font-semibold">Sign in with Google</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          This command centre is private. Sign in with <span className="text-slate-200">{ACCOUNT_EMAIL}</span> to open the dashboard.
        </p>
        {error ? <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">{error}</p> : null}
        <div className="mt-6 space-y-3">
          {configured ? (
            <a
              href="/api/auth/google?intent=login"
              className="flex w-full items-center justify-center rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-950"
            >
              Continue with Google
            </a>
          ) : (
            <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
              Google login is locked until GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set in Vercel Environment Variables.
            </div>
          )}
          {!authRequired ? (
            <a href="/api/auth/local" className="flex w-full items-center justify-center rounded-2xl border border-white/10 px-4 py-3 text-sm">
              Continue in local demo
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
