import { requireSession } from "@/lib/session";

export async function rejectIfSignedOut() {
  const session = await requireSession();
  if (!session) {
    return Response.json({ error: "Sign in with Google to continue." }, { status: 401 });
  }
  return null;
}
