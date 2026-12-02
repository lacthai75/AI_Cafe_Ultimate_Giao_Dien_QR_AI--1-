import type { Data, Invoice } from "@/lib/types";
import { addDays, toISODate } from "@/lib/format";
import { invoiceDate, sum, topProducts } from "@/lib/selectors";

export type DailyPoint = { date: string; actual: number | null; forecast: number | null };
/** Baseline 7 ngày: cùng thứ tuần trước (nếu có), sau đó dùng trung bình toàn bộ ngày có dữ liệu.
 * Không phải AI/ML đã huấn luyện; cần nhiều dữ liệu thực để đánh giá độ tin cậy.
 */
export function forecastDaily(invoices: Invoice[], reference = new Date(), forecastDays = 7): DailyPoint[] {
  const daily = new Map<string, number>();
  invoices.forEach(i => daily.set(invoiceDate(i), (daily.get(invoiceDate(i)) ?? 0) + i.total));
  const values = [...daily.values()];
  const avg = values.length ? sum(values) / values.length : 0;
  const points: DailyPoint[] = [];
  for (let back = 13; back >= 0; back--) {
    const date = toISODate(addDays(reference, -back));
    points.push({ date, actual: daily.get(date) ?? 0, forecast: null });
  }
  for (let after = 1; after <= forecastDays; after++) {
    const date = toISODate(addDays(reference, after));
    const previousSameWeekday = toISODate(addDays(reference, after - 7));
    const predicted = daily.get(previousSameWeekday) ?? avg;
    points.push({ date, actual: null, forecast: Math.max(0, Math.round(predicted)) });
  }
  return points;
}
export function replenishment(data: Data, lookaheadDays = 7) {
  const baseline = data.invoices;
  const first = baseline.length ? Math.min(...baseline.map(i => Date.parse(i.createdAt))) : Date.now();
  const days = Math.max(1, (Date.now() - first) / 86_400_000 + 1);
  const units = new Map<string, number>();
  const recipes = new Map(data.products.map(p => [p.id, p.recipe]));
  for (const inv of baseline) for (const line of inv.items) for (const r of recipes.get(line.productId) ?? []) {
    units.set(r.ingredientId, (units.get(r.ingredientId) ?? 0) + r.qty * line.qty);
  }
  return data.ingredients.map(i => {
    const dailyUsage = (units.get(i.id) ?? 0) / days;
    const needed = dailyUsage * lookaheadDays + i.minStock;
    return { id: i.id, name: i.name, unit: i.unit, stock: i.stock, minStock: i.minStock, usage: dailyUsage, needed, buy: Math.max(0, needed - i.stock) };
  }).sort((a, b) => b.buy - a.buy);
}
export function businessInsights(data: Data) {
  const weekAgo = toISODate(addDays(new Date(), -6));
  const weekly = data.invoices.filter(i => invoiceDate(i) >= weekAgo);
  const best = topProducts(weekly, 1)[0];
  const revenue = sum(weekly.map(i => i.total));
  const forecast = forecastDaily(data.invoices).filter(p => p.forecast !== null);
  const expected = sum(forecast.map(p => p.forecast || 0));
  const needs = replenishment(data).filter(i => i.buy > 0);
  return { best, revenue, expected, orders: weekly.length, needs, sampleDays: new Set(data.invoices.map(invoiceDate)).size };
}
