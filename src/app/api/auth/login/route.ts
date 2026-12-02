import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { COOKIE_NAME, issueSession, sessionCookieOptions } from "@/server/auth";
import { verifyPassword } from "@/server/password";
import { errorResponse } from "@/server/http";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== request.nextUrl.host) return NextResponse.json({ error: "Nguồn yêu cầu không hợp lệ." }, { status: 403 });
    const body = await request.json();
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!username || !password || username.length > 64 || password.length > 128) return NextResponse.json({ error: "Tên đăng nhập hoặc mật khẩu không hợp lệ." }, { status: 400 });
    const account = await db.account.findUnique({ where: { username } });
    if (!account?.active || !(await verifyPassword(password, account.passwordHash))) {
      return NextResponse.json({ error: "Sai tên đăng nhập hoặc mật khẩu." }, { status: 401 });
    }
    const token = await issueSession(account.id);
    const response = NextResponse.json({ user: { id: account.id, username: account.username, name: account.displayName, role: account.role, active: account.active, password: "" } });
    response.cookies.set(COOKIE_NAME, token, sessionCookieOptions());
    return response;
  } catch (error) { return errorResponse(error); }
}
