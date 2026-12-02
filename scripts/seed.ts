import { PrismaClient, Prisma } from "@prisma/client";
import { buildSeed } from "../src/lib/seed";
import { hashPassword } from "../src/server/password";
const db = new PrismaClient();
async function main() {
  if (process.env.ALLOW_DEMO_SEED !== "yes") {
    throw new Error("Cần đặt ALLOW_DEMO_SEED=yes để nạp bộ dữ liệu demo. Không tự nạp vào cơ sở dữ liệu đang sử dụng thật.");
  }
  const count = await db.appState.count();
  if (count > 0) throw new Error("Database đã có dữ liệu; seed dừng để tránh ghi đè.");
  const demo = buildSeed();
  await db.$transaction(async (tx) => {
    for (const u of demo.users) {
      await tx.account.create({ data: { id: u.id, username: u.username, displayName: u.name, role: u.role, active: u.active, passwordHash: await hashPassword(u.password) } });
    }
    await tx.appState.create({ data: { id: "main", payload: { ...demo, users: demo.users.map(({ password: _p, ...u }) => ({ ...u, password: "" })) } as unknown as Prisma.InputJsonValue } });
  });
  console.log("Đã tạo dữ liệu demo trong MySQL. Tài khoản: chu / 123456 (CHỈ MÔI TRƯỜNG DEMO).");
}
main().finally(() => db.$disconnect()).catch(err => { console.error(err); process.exitCode=1; });
