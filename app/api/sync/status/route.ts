import { rejectIfUnauthorized } from "@/lib/guard";
import { readSyncSnapshot } from "@/lib/sync-store";

export async function GET(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  const snapshot = await readSyncSnapshot();
  return Response.json(
    {
      mode: snapshot ? "synced" : "demo",
      lastSyncedAt: snapshot?.syncedAt ?? null,
      account: snapshot?.account ?? null,
      counts: snapshot?.stats ?? { inbox: 0, unread: 0, spam: 0, hot: 0 },
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
