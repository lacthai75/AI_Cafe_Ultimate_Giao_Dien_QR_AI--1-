import { NextResponse } from "next/server";
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function errorResponse(error: unknown) {
  if (error instanceof ApiError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error("API error:", error);
  return NextResponse.json({ error: "Lỗi máy chủ. Kiểm tra MySQL và cấu hình database." }, { status: 500 });
}
