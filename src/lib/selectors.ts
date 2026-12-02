import { addDays, toISODate } from "./format";
import type { Data, Employee, Ingredient, Invoice } from "./types";

export function invoiceDate(inv: Invoice): string {
  return toISODate(new Date(inv.createdAt));
}

export function invoicesBetween(invoices: Invoice[], from: string, to: string): Invoice[] {
  return invoices.filter((i) => {
    const d = invoiceDate(i);
    return d >= from && d <= to;
  });
}

export function sum(nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0);
}

/** Doanh thu theo từng ngày trong `days` ngày gần nhất (gồm hôm nay). */
export function revenueByDay(invoices: Invoice[], days: number): { date: string; value: number }[] {
  const now = new Date();
  const map = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) map.set(toISODate(addDays(now, -i)), 0);
  invoices.forEach((inv) => {
    const d = invoiceDate(inv);
    if (map.has(d)) map.set(d, (map.get(d) ?? 0) + inv.total);
  });
  return Array.from(map, ([date, value]) => ({ date, value }));
}

export function topProducts(invoices: Invoice[], limit = 5): { name: string; qty: number; revenue: number }[] {
  const map = new Map<string, { name: string; qty: number; revenue: number }>();
  invoices.forEach((inv) =>
    inv.items.forEach((it) => {
      const cur = map.get(it.productId) ?? { name: it.name, qty: 0, revenue: 0 };
      cur.qty += it.qty;
      cur.revenue += it.qty * it.price;
      map.set(it.productId, cur);
    }),
  );
  return Array.from(map.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}

export function lowStock(ingredients: Ingredient[]): Ingredient[] {
  return ingredients.filter((i) => i.stock <= i.minStock);
}

/** Lượng nguyên liệu đã dùng (theo công thức) trong khoảng ngày. */
export function ingredientUsage(data: Data, from: string, to: string): Map<string, number> {
  const usage = new Map<string, number>();
  const productMap = new Map(data.products.map((p) => [p.id, p]));
  invoicesBetween(data.invoices, from, to).forEach((inv) =>
    inv.items.forEach((it) => {
      productMap.get(it.productId)?.recipe.forEach((r) => {
        usage.set(r.ingredientId, (usage.get(r.ingredientId) ?? 0) + r.qty * it.qty);
      });
    }),
  );
  return usage;
}

export interface PayrollRow {
  employee: Employee;
  hours: number;
  days: number;
  gross: number;
}

export function payrollForMonth(data: Data, month: string): PayrollRow[] {
  return data.employees.map((employee) => {
    const rows = data.attendance.filter((a) => a.employeeId === employee.id && a.date.startsWith(month));
    const hours = sum(rows.map((r) => r.hours));
    return { employee, hours, days: rows.length, gross: hours * employee.hourlyRate };
  });
}

export interface ProfitSummary {
  revenue: number;
  purchases: number; // tiền nhập kho, chỉ tham khảo dòng tiền; KHÔNG trừ khỏi lãi gộp
  cogs: number; // giá vốn hàng bán theo đơn, ưu tiên snapshot lúc bán
  expenses: number;
  payroll: number;
  profit: number;
  estimatedHistoricalCogs: boolean;
}

export function profitBetween(data: Data, from: string, to: string): ProfitSummary {
  const orders = invoicesBetween(data.invoices, from, to);
  const revenue = sum(orders.map(i => i.total));
  const purchases = sum(data.stockIns.filter(s => s.date >= from && s.date <= to).map(s => s.total));
  let estimatedHistoricalCogs = false;
  const cogs = sum(orders.flatMap(invoice => invoice.items.map(item => {
    if (item.cost !== undefined) return item.cost * item.qty;
    // Với hóa đơn cũ không có snapshot giá vốn, chỉ có thể ước tính từ công thức hiện tại.
    estimatedHistoricalCogs = true;
    const product = data.products.find(p => p.id === item.productId);
    return (product?.recipe.reduce((cost, r) => cost + r.qty * (data.ingredients.find(i => i.id === r.ingredientId)?.cost ?? 0), 0) ?? 0) * item.qty;
  })));
  const expenses = sum(data.expenses.filter(e => e.date >= from && e.date <= to).map(e => e.amount));
  const payroll = sum(data.attendance.filter(a => a.date >= from && a.date <= to)
    .map(a => a.hours * (data.employees.find(e => e.id === a.employeeId)?.hourlyRate ?? 0)));
  return { revenue, purchases, cogs, expenses, payroll, profit: revenue - cogs - expenses - payroll, estimatedHistoricalCogs };
}
