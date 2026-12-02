import type { Data } from "@/lib/types";
/** Omit private collections from server responses when user role does not require them. */
export function sanitizeData(data: Data, role: string): Data {
  const safe: Data = { ...data, users: data.users.map(u => ({ ...u, password: "" })) };
  if (role === "owner" || role === "admin") return safe;
  safe.users = [];
  safe.employees = []; safe.attendance = [];
  safe.expenses = []; safe.debts = [];
  if (role === "cashier") {
    safe.ingredients = [];
    safe.suppliers = []; safe.stockIns = [];
    safe.invoices = [];
  } else if (role === "storekeeper") {
    safe.customers = []; safe.invoices = [];
  }
  return safe;
}
