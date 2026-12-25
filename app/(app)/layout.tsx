import { AppShell } from "@/components/AppShell";
import { MailProvider } from "@/components/MailProvider";

export const dynamic = "force-dynamic";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <MailProvider>
      <AppShell>{children}</AppShell>
    </MailProvider>
  );
}
