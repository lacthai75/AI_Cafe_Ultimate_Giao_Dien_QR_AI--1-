import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { currentAccount } from "@/server/auth";
import { ApiError, errorResponse } from "@/server/http";
import { applyAction } from "@/server/operations";
import { guardDbMode, isSameOrigin, QR_STATE_ID, qrQueue, ordersFromJson, qrJson, concurrent } from "@/server/qr-server";
import { isValidTable, makeDemoOrder, makePosOrder, snapshotLines, type QrOrder, type QrStatus, canTransition, limitOrders, checkQrStock } from "@/lib/qr";
import type { Data } from "@/lib/types";
export const runtime = "nodejs";
export const maxDuration = 30;
const demoState = globalThis as typeof globalThis & { __auraQrDemoOrders?: QrOrder[] };
const demoOrders = () => {
  if (!demoState.__auraQrDemoOrders) demoState.__auraQrDemoOrders = [];
  return demoState.__auraQrDemoOrders;
};

// Hạn chế cơ bản cho demo 1 tiến trình. Production cần Redis/edge rate limit + QR token ký.
const requests = new Map<string, { count: number; until: number }>();
function rateLimit(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  if (requests.size > 5000) requests.clear();
  const slot = requests.get(ip);
  if (!slot || slot.until < now) { requests.set(ip, { count: 1, until: now + 60_000 }); return; }
  if (++slot.count > 12) throw new ApiError(429, "Bạn đặt món quá nhanh. Hãy thử lại sau 1 phút.");
}
async function assertStaff() {
  const user = await currentAccount();
  if (!user) throw new ApiError(401, "Vui lòng đăng nhập để xem đơn QR.");
  if (!["owner", "admin", "cashier"].includes(user.role)) throw new ApiError(403, "Bạn không có quyền xử lý đơn QR.");
  return user;
}
export async function GET() {
  try {
    if (process.env.NEXT_PUBLIC_DATA_MODE !== "database") return NextResponse.json({ orders: demoOrders() });
    guardDbMode();
    await assertStaff();
    return NextResponse.json({ orders: await qrQueue() });
  }
  catch (error) { return errorResponse(error); }
}
export async function POST(request: NextRequest) {
  try {
    if (process.env.NEXT_PUBLIC_DATA_MODE === "database" && !isSameOrigin(request)) throw new ApiError(403, "Yêu cầu khác nguồn bị từ chối.");
    rateLimit(request);
    const body = await request.json();
    if (body?.source === "pos") {
      if (process.env.NEXT_PUBLIC_DATA_MODE === "database") {
        const user = await currentAccount();
        if (!user) throw new ApiError(401, "Vui lòng đăng nhập để chuyển đơn sang pha chế.");
        if (!["owner", "admin", "cashier"].includes(user.role)) throw new ApiError(403, "Bạn không có quyền chuyển đơn.");
      }
      if (!Array.isArray(body.items) || body.items.length > 30) throw new ApiError(400, "Giỏ hàng không hợp lệ.");
      if (typeof body.table !== "string" || body.table.length > 80) throw new ApiError(400, "Bàn không hợp lệ.");
      if (typeof body.invoiceCode !== "string" || body.invoiceCode.length > 64) throw new ApiError(400, "Mã hóa đơn không hợp lệ.");
      if (process.env.NEXT_PUBLIC_DATA_MODE !== "database") {
        const data = (await import("@/lib/seed")).buildSeed();
        const items = snapshotLines(data.products, body.items);
        const previous = demoOrders();
        demoState.__auraQrDemoOrders = limitOrders([...previous, makePosOrder(body.table, items, body.invoiceCode)]);
        return NextResponse.json({ order: demoState.__auraQrDemoOrders.at(-1) }, { status: 201 });
      }
      const main = await db.appState.findUnique({ where: { id: "main" } });
      if (!main) throw new ApiError(503, "Chưa có dữ liệu thực đơn.");
      const items = snapshotLines((main.payload as unknown as Data).products, body.items);
      const state = await db.appState.findUnique({ where: { id: QR_STATE_ID } });
      const previous = ordersFromJson(state?.payload);
      const order = makePosOrder(body.table, items, body.invoiceCode);
      const payload = qrJson(limitOrders([...previous, order]));
      if (state) {
        await db.appState.update({ where: { id: QR_STATE_ID }, data: { payload, version: { increment: 1 } } });
      } else {
        await db.appState.create({ data: { id: QR_STATE_ID, payload } });
      }
      return NextResponse.json({ order }, { status: 201 });
    }
    if (!isValidTable(body?.table)) throw new ApiError(400, "Mã bàn không hợp lệ.");
    if (!Array.isArray(body.items) || body.items.length > 30) throw new ApiError(400, "Giỏ hàng không hợp lệ.");
    if (typeof body.note !== "string" || body.note.length > 240) throw new ApiError(400, "Ghi chú quá dài.");
    if (body.paymentMethod !== undefined && !["cash", "transfer", "card"].includes(body.paymentMethod)) throw new ApiError(400, "Phương thức thanh toán không hợp lệ.");
    const paymentMethod = body.paymentMethod ?? "cash";
    const cart = body.items.map((it: Record<string, unknown>) => ({ productId: it?.productId, qty: it?.qty }));
    if (process.env.NEXT_PUBLIC_DATA_MODE !== "database") {
      const data = (await import("@/lib/seed")).buildSeed();
      const items = snapshotLines(data.products, cart);
      const previous = demoOrders();
      const missing = checkQrStock(data, previous, items);
      if (missing.length) throw new ApiError(409, `Không đủ nguyên liệu: ${missing.join(", ")}.`);
      const order = makeDemoOrder(body.table, items, body.note, paymentMethod);
      demoState.__auraQrDemoOrders = limitOrders([...previous, order]);
      return NextResponse.json({ order }, { status: 201 });
    }
    guardDbMode();
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const order = await db.$transaction(async tx => {
          const main = await tx.appState.findUnique({ where: { id: "main" } });
          if (!main) throw new ApiError(503, "Chưa có dữ liệu thực đơn.");
          const products = (main.payload as unknown as Data).products;
          const items = snapshotLines(products, cart);
          const state = await tx.appState.findUnique({ where: { id: QR_STATE_ID } });
          const previous = ordersFromJson(state?.payload);
          const missing = checkQrStock(main.payload as unknown as Data, previous, items);
          if (missing.length) throw new ApiError(409, `Không đủ nguyên liệu: ${missing.join(", ")}.`);
          const order = makeDemoOrder(body.table, items, body.note, paymentMethod);
          const payload = qrJson(limitOrders([...previous, order]));
          if (state) {
            const changed = await tx.appState.updateMany({ where: { id: QR_STATE_ID, version: state.version }, data: { payload, version: { increment: 1 } } });
            if (changed.count !== 1) throw new ApiError(409, "QR_CONFLICT");
          } else await tx.appState.create({ data: { id: QR_STATE_ID, payload } });
          return order;
        }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 10000 });
        return NextResponse.json({ order }, { status: 201 });
      } catch (error) { if (concurrent(error) && attempt < 4) continue; throw error; }
    }
    throw new ApiError(409, "Hệ thống bận, vui lòng thử lại.");
  } catch (error) { return errorResponse(error); }
}
export async function PATCH(request: NextRequest) {
  try {
    if (process.env.NEXT_PUBLIC_DATA_MODE === "database" && !isSameOrigin(request)) throw new ApiError(403, "Yêu cầu khác nguồn bị từ chối.");
    if (process.env.NEXT_PUBLIC_DATA_MODE !== "database") {
      const body = await request.json();
      if (typeof body.id !== "string" || !["preparing", "ready", "served", "cancelled"].includes(body.status)) throw new ApiError(400, "Trạng thái không hợp lệ.");
      if (body.paymentMethod !== undefined && !["cash", "transfer", "card"].includes(body.paymentMethod)) throw new ApiError(400, "Phương thức thanh toán không hợp lệ.");
      const orders = demoOrders();
      const order = orders.find(o => o.id === body.id);
      if (!order) throw new ApiError(404, "Không tìm thấy đơn.");
      if (!canTransition(order.status, body.status)) throw new ApiError(409, "Đơn đã thay đổi trạng thái, hãy tải lại.");
      const paymentMethod = body.paymentMethod ?? order.paymentMethod ?? "cash";
      const updated = {
        ...order,
        status: body.status as QrStatus,
        updatedAt: new Date().toISOString(),
        ...(body.status === "served" ? { invoiceCode: "Đã lưu hóa đơn demo", paymentMethod, paymentStatus: "paid" as const } : { paymentMethod }),
      };
      demoState.__auraQrDemoOrders = orders.map(o => o.id === body.id ? updated : o);
      return NextResponse.json({ order: updated });
    }
    guardDbMode();
    const user = await assertStaff();
    const body = await request.json();
    if (typeof body.id !== "string" || body.id.length > 64 || !["preparing", "ready", "served", "cancelled"].includes(body.status)) throw new ApiError(400, "Trạng thái không hợp lệ.");
    if (body.paymentMethod !== undefined && !["cash", "transfer", "card"].includes(body.paymentMethod)) throw new ApiError(400, "Phương thức thanh toán không hợp lệ.");
    const paymentMethod = body.paymentMethod ?? "cash";
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const updated = await db.$transaction(async tx => {
          const queue = await tx.appState.findUnique({ where: { id: QR_STATE_ID } });
          if (!queue) throw new ApiError(404, "Không tìm thấy đơn QR.");
          const orders = ordersFromJson(queue.payload);
          const order = orders.find(o => o.id === body.id);
          if (!order) throw new ApiError(404, "Không tìm thấy đơn.");
          if (!canTransition(order.status, body.status)) throw new ApiError(409, "Đơn đã thay đổi trạng thái, hãy tải lại.");
          let invoiceCode: string | undefined;
          if (body.status === "served" && order.source !== "pos") {
            const main = await tx.appState.findUnique({ where: { id: "main" } });
            if (!main) throw new ApiError(503, "Chưa có dữ liệu hệ thống.");
            const applied = applyAction(main.payload as unknown as Data, {
              type: "invoice", draft: { items: order.items.map(i => ({ productId: i.productId, qty: i.qty })), discount: 0, method: "cash", table: order.table },
            }, { id: user.id, name: user.displayName, role: user.role });
            const res = await tx.appState.updateMany({ where: { id: "main", version: main.version }, data: { payload: applied.data as unknown as Prisma.InputJsonValue, version: { increment: 1 } } });
            if (res.count !== 1) throw new ApiError(409, "QR_CONFLICT");
            invoiceCode = applied.result && "code" in applied.result ? applied.result.code : undefined;
            for (const movement of applied.stockLogs) await tx.stockMovement.create({ data: { id: randomUUID(), ingredientId: movement.ingredientId, delta: new Prisma.Decimal(movement.delta), reason: movement.reason, referenceId: movement.referenceId, actorId: user.id } });
          }
          const nextOrder = {
            ...order,
            status: body.status as QrStatus,
            updatedAt: new Date().toISOString(),
            paymentMethod,
            ...(body.status === "served" ? { paymentStatus: "paid" as const } : {}),
            ...(invoiceCode ? { invoiceCode } : {}),
          };
          const updatedOrders = orders.map(o => o.id === body.id ? nextOrder : o);
          const res = await tx.appState.updateMany({ where: { id: QR_STATE_ID, version: queue.version }, data: { payload: qrJson(updatedOrders), version: { increment: 1 } } });
          if (res.count !== 1) throw new ApiError(409, "QR_CONFLICT");
          await tx.auditLog.create({ data: { id: randomUUID(), actorId: user.id, action: `QR_${body.status}`, targetId: order.id } });
          return nextOrder;
        }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 10000 });
        return NextResponse.json({ order: updated });
      } catch (error) { if (concurrent(error) && attempt < 4) continue; throw error; }
    }
    throw new ApiError(409, "Hệ thống bận, hãy thử lại.");
  } catch (error) { return errorResponse(error); }
}
