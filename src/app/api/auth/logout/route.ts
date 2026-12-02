import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, revokeSession, sessionCookieOptions } from "@/server/auth";
import { errorResponse } from "@/server/http";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    await revokeSession(request.cookies.get(COOKIE_NAME)?.value);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(COOKIE_NAME, "", { ...sessionCookieOptions(), maxAge: 0 });
    return response;
  } catch (error) { return errorResponse(error); }
}
