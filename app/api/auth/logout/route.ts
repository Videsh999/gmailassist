import { NextResponse } from "next/server";
import { clearTokens } from "@/lib/oauth";

export async function POST(request: Request) {
  await clearTokens();
  return NextResponse.redirect(new URL("/settings", request.url), 303);
}
