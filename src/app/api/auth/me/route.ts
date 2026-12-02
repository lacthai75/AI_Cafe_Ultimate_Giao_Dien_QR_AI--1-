import { NextResponse } from "next/server";
import { currentAccount } from "@/server/auth";
import { errorResponse } from "@/server/http";
export const runtime = "nodejs";
export async function GET() {
  try {
    const user = await currentAccount();
    return user ? NextResponse.json({ user: { id: user.id, name: user.displayName, username: user.username, role: user.role, active: user.active, password: "" } }) : NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  } catch (error) { return errorResponse(error); }
}
