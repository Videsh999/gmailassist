import { NextResponse } from "next/server";
import { clearTokens } from "@/lib/oauth";
import { clearSession } from "@/lib/session";

export async function POST(request: Request) {
  await clearTokens();
  await clearSession();
  return NextResponse.redirect(new URL("/login", request.url), 303);
}
