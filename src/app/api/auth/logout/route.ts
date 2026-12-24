import { NextResponse } from "next/server";
import { clearSessionCookieOnResponse } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const response = NextResponse.json(
    { success: true },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
  clearSessionCookieOnResponse(response);
  return response;
}
