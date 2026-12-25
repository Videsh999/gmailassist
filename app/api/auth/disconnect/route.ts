import { NextResponse } from "next/server";
import { clearTokens } from "@/lib/oauth";
import { rejectIfUnauthorized } from "@/lib/guard";

export async function POST(request: Request) {
  const denied = await rejectIfUnauthorized(request);
  if (denied) return denied;
  await clearTokens();
  return NextResponse.redirect(new URL("/settings", request.url), 303);
}
