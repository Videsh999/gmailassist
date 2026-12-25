import { NextResponse } from "next/server";
import { clearTokens } from "@/lib/oauth";
import { rejectIfSignedOut } from "@/lib/guard";

export async function POST(request: Request) {
  const denied = await rejectIfSignedOut();
  if (denied) return denied;
  await clearTokens();
  return NextResponse.redirect(new URL("/settings", request.url), 303);
}
