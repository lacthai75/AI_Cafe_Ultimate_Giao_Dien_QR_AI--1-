import { NextResponse } from "next/server";
import { db } from "@/server/db";
export const runtime = "nodejs";
export async function GET() {
  if (process.env.NEXT_PUBLIC_DATA_MODE !== "database") return NextResponse.json({ mode: "demo", database: "not-used" });
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ mode: "database", database: "connected" });
  } catch {
    return NextResponse.json({ mode: "database", database: "unavailable", hint: "Kiểm tra DATABASE_URL, MySQL và migrations." }, { status: 503 });
  }
}
