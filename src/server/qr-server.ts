import { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { ApiError } from "@/server/http";
import type { QrOrder } from "@/lib/qr";

export const QR_STATE_ID = "qr_orders_v2";
export const ordersFromJson = (payload: unknown): QrOrder[] => Array.isArray(payload) ? payload as QrOrder[] : [];
export const isDbMode = () => process.env.NEXT_PUBLIC_DATA_MODE === "database";
export function guardDbMode() { if (!isDbMode()) throw new ApiError(409, "Chế độ demo lưu đơn QR trong trình duyệt, không dùng API."); }
export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || new URL(request.url).host;
    return new URL(origin).host === host;
  }
  catch { return false; }
}
export const qrJson = (orders: QrOrder[]): Prisma.InputJsonValue => orders as unknown as Prisma.InputJsonValue;
export function concurrent(error: unknown) {
  return (error instanceof ApiError && error.message === "QR_CONFLICT") ||
    (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code));
}
export async function qrQueue() {
  const state = await db.appState.findUnique({ where: { id: QR_STATE_ID } });
  return ordersFromJson(state?.payload);
}
