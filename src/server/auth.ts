import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import type { Role } from "@/lib/types";

export const COOKIE_NAME = "ai_cafe_session";
const SESSION_DAYS = 7;

function sessionHash(token: string) { return createHash("sha256").update(token).digest("hex"); }
export function sessionCookieOptions() {
  return { httpOnly: true as const, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_DAYS * 86400 };
}
export async function issueSession(accountId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.session.create({ data: { id: sessionHash(token), accountId, expiresAt: new Date(Date.now() + SESSION_DAYS * 86400_000) } });
  return token;
}
export async function revokeSession(token: string | undefined) {
  if (token) await db.session.deleteMany({ where: { id: sessionHash(token) } });
}
export async function currentAccount() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({ where: { id: sessionHash(token) }, include: { account: true } });
  if (!session || session.expiresAt < new Date() || !session.account.active) return null;
  return session.account;
}
export function allowed(role: string, action: string): boolean {
  const roles: Record<string, Role[]> = {
    upsert_users: ["owner", "admin"], remove_users: ["owner", "admin"],
    upsert_products: ["owner", "admin"], remove_products: ["owner", "admin"],
    upsert_ingredients: ["owner", "admin", "storekeeper"], remove_ingredients: ["owner", "admin", "storekeeper"],
    upsert_customers: ["owner", "admin", "cashier"], remove_customers: ["owner", "admin", "cashier"],
    upsert_suppliers: ["owner", "admin", "storekeeper"], remove_suppliers: ["owner", "admin", "storekeeper"],
    upsert_expenses: ["owner", "admin"], remove_expenses: ["owner", "admin"],
    upsert_debts: ["owner", "admin"], remove_debts: ["owner", "admin"],
    upsert_employees: ["owner", "admin"], remove_employees: ["owner", "admin"],
    invoice: ["owner", "admin", "cashier"],
    stockIn: ["owner", "admin", "storekeeper"], adjustStock: ["owner", "admin", "storekeeper"],
    attendance: ["owner", "admin"], payDebt: ["owner", "admin"],
  };
  return (roles[action] ?? []).includes(role as Role);
}
