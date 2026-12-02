import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { currentAccount } from "@/server/auth";
import { errorResponse } from "@/server/http";
import type { Data } from "@/lib/types";
import { sanitizeData } from "@/server/sanitize";
export const runtime = "nodejs";
export async function GET() {
  try {
    const user = await currentAccount();
    if (!user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    const state = await db.appState.findUnique({ where: { id: "main" } });
    if (!state) return NextResponse.json({ error: "Chưa tạo dữ liệu. Hãy chạy npm run db:seed." }, { status: 503 });
    const data = state.payload as unknown as Data;
    // Tuyệt đối không gửi mật khẩu hoặc hash cho browser.
    return NextResponse.json({ data: sanitizeData(data, user.role), version: state.version });
  } catch (error) { return errorResponse(error); }
}
