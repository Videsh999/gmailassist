import { ACCOUNT_EMAIL } from "@/lib/constants";
import { authorizeSyncRequest } from "@/lib/sync-auth";
import { normalizeSyncPayload, writeSyncSnapshot } from "@/lib/sync-store";

export async function POST(request: Request) {
  if (!authorizeSyncRequest(request)) {
    return Response.json({ error: "Unauthorized sync request." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return Response.json({ error: "JSON payload is required." }, { status: 400 });
  }

  const snapshot = normalizeSyncPayload(body);
  if (snapshot.account.toLowerCase() !== ACCOUNT_EMAIL) {
    return Response.json({ error: "Sync is restricted to the authorised Gmail account." }, { status: 403 });
  }
  if (snapshot.messages.length === 0) {
    return Response.json({ error: "At least one message is required." }, { status: 400 });
  }

  await writeSyncSnapshot(snapshot);
  return Response.json(
    {
      ok: true,
      mode: "synced",
      account: snapshot.account,
      syncedAt: snapshot.syncedAt,
      counts: snapshot.stats,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
