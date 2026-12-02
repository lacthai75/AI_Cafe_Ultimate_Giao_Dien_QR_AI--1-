import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { ApiError, errorResponse } from "@/server/http";
import { isValidTable } from "@/lib/qr";
import type { Data } from "@/lib/types";
import { buildSeed } from "@/lib/seed";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  try {
    const table = request.nextUrl.searchParams.get("table") || "";
    if (!isValidTable(table)) throw new ApiError(404, "Bàn không tồn tại.");
    if (process.env.NEXT_PUBLIC_DATA_MODE !== "database") {
      const { products } = buildSeed();
      return NextResponse.json({ products: products.filter(p => p.active).map(({ id, name, category, price, emoji }) => ({ id, name, category, price, emoji, active: true })) });
    }
    const main = await db.appState.findUnique({ where: { id: "main" } });
    if (!main) throw new ApiError(503, "Chưa khởi tạo dữ liệu hệ thống.");
    const { products } = main.payload as unknown as Data;
    // Chỉ công khai các thuộc tính phục vụ menu; không rò rỉ công thức, tồn kho hay dữ liệu nội bộ.
    return NextResponse.json({ products: products.filter(p => p.active).map(({ id, name, category, price, emoji }) => ({ id, name, category, price, emoji, active: true })) });
  } catch (e) { return errorResponse(e); }
}
