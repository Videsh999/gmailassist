import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { MailProvider } from "@/components/MailProvider";
import { isAuthRequired, readSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (isAuthRequired()) {
    const session = await readSession();
    if (!session) redirect("/login");
  }

  return (
    <MailProvider>
      <AppShell>{children}</AppShell>
    </MailProvider>
  );
}
