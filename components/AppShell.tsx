"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bot,
  Inbox,
  LayoutDashboard,
  Mail,
  Menu,
  PenLine,
  Settings,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { ACCOUNT_EMAIL } from "@/lib/constants";
import { useMail } from "@/components/MailProvider";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/priority", label: "Priority Agent", icon: Activity },
  { href: "/summaries", label: "Summaries", icon: Sparkles },
  { href: "/compose", label: "Reply Studio", icon: PenLine },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/spam", label: "Spam & Cleanup", icon: ShieldAlert },
  { href: "/automations", label: "Automations", icon: Bot },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { status, toasts, ready } = useMail();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[260px] border-r border-white/10 bg-[#0b1220]/95 p-4 backdrop-blur lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-400/15 text-teal-300">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-wide">Gmail Assist</div>
              <div className="text-[11px] text-slate-400">Command centre</div>
            </div>
          </div>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="space-y-1">
          {NAV.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-teal-400/12 text-teal-200"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/10 bg-white/5 p-3">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">Account</div>
          <div className="mt-1 truncate text-sm">{status?.email ?? ACCOUNT_EMAIL}</div>
          <div className="mt-2 inline-flex items-center gap-2 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${status?.mode === "live" ? "bg-emerald-400" : "bg-amber-400"}`}
            />
            {status?.mode === "live" ? "Live Gmail OAuth" : "Interactive Demo Mode"}
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#070b14]/80 px-4 py-3 backdrop-blur lg:px-8">
          <button className="rounded-lg border border-white/10 p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden text-sm text-slate-400 lg:block">
            {ready ? "Mailbox synced" : "Loading mailbox…"}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-slate-300 sm:inline">{status?.email ?? ACCOUNT_EMAIL}</span>
            <span
              className={`rounded-full border px-2.5 py-1 text-xs ${
                status?.mode === "live"
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                  : "border-amber-400/30 bg-amber-400/10 text-amber-200"
              }`}
            >
              {status?.mode === "live" ? "Live" : "Demo"}
            </span>
            <form action="/api/auth/logout" method="post">
              <button type="submit" className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-slate-300">
                Sign out
              </button>
            </form>
          </div>
        </header>
        <main className="min-w-0 overflow-x-hidden px-4 py-6 lg:px-8">{children}</main>
      </div>

      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map((toast) => (
          <div key={toast.id} className="rounded-xl border border-teal-400/20 bg-[#102033] px-4 py-2 text-sm shadow-lg">
            {toast.text}
          </div>
        ))}
      </div>
    </div>
  );
}
