import { randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { allowed, currentAccount } from "@/server/auth";
import { applyAction } from "@/server/operations";
import { ApiError, errorResponse } from "@/server/http";
import { hashPassword } from "@/server/password";
import type { Data } from "@/lib/types";
import { sanitizeData } from "@/server/sanitize";
export const runtime = "nodejs";
export const maxDuration = 30;

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  return new URL(origin).host === (forwardedHost || request.nextUrl.host);
}
export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request)) throw new ApiError(403, "Yêu cầu khác nguồn bị từ chối.");
    const account = await currentAccount();
    if (!account) throw new ApiError(401, "Phiên đăng nhập không hợp lệ.");
    const message = await request.json();
    const action = typeof message?.type === "string" ? message.type : "";
    const permission = action === "upsert" || action === "remove" ? `${action}_${message.key}` : action;
    if (!allowed(account.role, permission)) throw new ApiError(403, "Bạn không có quyền thực hiện thao tác này.");
    if (JSON.stringify(message).length > 100_000) throw new ApiError(413, "Dữ liệu gửi lên quá lớn.");

    // Giá trị scrypt được tính trước transaction, tránh giữ khóa lâu.
    const userInput = action === "upsert" && message.key === "users" ? message.item : null;
    const newPasswordHash = userInput?.password ? await hashPassword(userInput.password) : null;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const result = await db.$transaction(async (tx) => {
          const snapshot = await tx.appState.findUnique({ where: { id: "main" } });
          if (!snapshot) throw new ApiError(503, "Chưa nạp dữ liệu. Chạy npm run db:seed.");
          const applied = applyAction(snapshot.payload as unknown as Data, message, { id: account.id, name: account.displayName, role: account.role });
          const updated = await tx.appState.updateMany({ where: { id: "main", version: snapshot.version }, data: { payload: applied.data as unknown as Prisma.InputJsonValue, version: { increment: 1 } } });
          if (updated.count !== 1) throw new ApiError(409, "CONCURRENT_UPDATE");
          if (applied.accountChange?.type === "upsert") {
            const u = applied.accountChange.item;
            const existing = await tx.account.findUnique({ where: { id: u.id } });
            if (!existing && !newPasswordHash) throw new ApiError(400, "Tài khoản mới cần mật khẩu.");
            if (existing) {
              await tx.account.update({ where: { id: u.id }, data: { username: u.username, displayName: u.name, role: u.role, active: u.active, ...(newPasswordHash ? { passwordHash: newPasswordHash } : {}) } });
              if (newPasswordHash || !u.active) await tx.session.deleteMany({ where: { accountId: u.id } });
            } else {
              await tx.account.create({ data: { id: u.id, username: u.username, displayName: u.name, role: u.role, active: u.active, passwordHash: newPasswordHash! } });
            }
          }
          if (applied.accountChange?.type === "remove") await tx.account.delete({ where: { id: applied.accountChange.id } });
          for (const l of applied.stockLogs) {
            await tx.stockMovement.create({ data: { id: randomUUID(), ingredientId: l.ingredientId, delta: new Prisma.Decimal(l.delta), reason: l.reason, referenceId: l.referenceId, actorId: account.id } });
          }
          await tx.auditLog.create({ data: { id: randomUUID(), actorId: account.id, action: permission, targetId: applied.auditTarget } });
          return { result: applied.result ?? null, data: applied.data, version: snapshot.version + 1 };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 10000 });
        return NextResponse.json({ ...result, data: sanitizeData(result.data, account.role) });
      } catch (error) {
        const conflict = error instanceof ApiError && error.message === "CONCURRENT_UPDATE";
        const serializable = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034";
        if ((conflict || serializable) && attempt < 3) continue;
        if (conflict) throw new ApiError(409, "Đang có thay đổi đồng thời. Vui lòng thử lại.");
        throw error;
      }
    }
    throw new ApiError(409, "Xung đột ghi dữ liệu.");
  } catch (error) { return errorResponse(error); }
}
