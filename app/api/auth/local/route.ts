import { NextResponse } from "next/server";
import { ACCOUNT_EMAIL, ACCOUNT_NAME } from "@/lib/constants";
import { createSession, isAuthRequired, writeSession } from "@/lib/session";

export async function GET(request: Request) {
  if (isAuthRequired()) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  await writeSession(createSession({ email: ACCOUNT_EMAIL, name: ACCOUNT_NAME }));
  return NextResponse.redirect(new URL("/", request.url));
}
