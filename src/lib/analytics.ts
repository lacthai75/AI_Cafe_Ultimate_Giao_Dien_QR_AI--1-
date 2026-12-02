import type { Data, Invoice } from "@/lib/types";
import { addDays, toISODate } from "@/lib/format";
import { invoiceDate, sum, topProducts, profitBetween, payrollForMonth } from "@/lib/selectors";

export type DailyPoint = { date: string; actual: number | null; forecast: number | null };
export const ANALYTICS_QUICK_QUESTIONS = [
  "Doanh thu hôm nay?",
  "Doanh thu 7 ngày gần nhất?",
  "Dự báo doanh thu tuần tới?",
  "Doanh thu 30 ngày gần nhất?",
  "Món bán chạy nhất tuần này?",
  "Lợi nhuận gộp 7 ngày?",
  "Kho cần nhập thêm gì?",
  "Tổng lương nhân viên tháng này?",
];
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

export function answerAnalytics(data: Data, question: string): string {
  const q = question.toLowerCase();
  const today = toISODate(new Date());
  const weekAgo = toISODate(addDays(new Date(), -6));
  const monthly = toISODate(addDays(new Date(), -29));
  const currentMonth = today.slice(0, 7);

  if (/(lợi nhuận|lai gop|lãi gộp|lai rong|lãi ròng|profit)/.test(q)) {
    const profit = profitBetween(data, weekAgo, today);
    return `Lợi nhuận gộp ước tính 7 ngày: ${profit.profit.toLocaleString("vi-VN")}đ. Doanh thu ${profit.revenue.toLocaleString("vi-VN")}đ${profit.estimatedHistoricalCogs ? "; một phần giá vốn được ước tính từ công thức hiện tại." : "."}`;
  }
  if (/(lương|luong|bảng công|bang cong|payroll)/.test(q)) {
    const monthMatch = q.match(/(20\d{2})[-/](\d{1,2})/);
    const month = monthMatch ? `${monthMatch[1]}-${monthMatch[2].padStart(2, "0")}` : currentMonth;
    const rows = payrollForMonth(data, month);
    if (!rows.length) return `Tháng ${month} chưa có nhân viên được thiết lập trong hệ thống.`;
    const nameMatch = data.employees.find(e => q.includes(e.name.toLowerCase()));
    if (nameMatch) {
      const row = rows.find(r => r.employee.id === nameMatch.id);
      if (!row) return `${nameMatch.name} chưa có dữ liệu chấm công trong tháng ${month}.`;
      return `Lương ${nameMatch.name} tháng ${month}: ${row.gross.toLocaleString("vi-VN")}đ, tương ứng ${row.hours.toLocaleString("vi-VN")} giờ công.`;
    }
    const total = sum(rows.map(r => r.gross));
    const hours = sum(rows.map(r => r.hours));
    const activeRows = rows.filter(r => r.hours > 0);
    const detail = activeRows.length
      ? ` Chi tiết: ${activeRows.slice(0, 5).map(r => `${r.employee.name} ${r.gross.toLocaleString("vi-VN")}đ`).join(", ")}.`
      : " Chưa có giờ chấm công trong tháng.";
    return `Tổng lương tháng ${month}: ${total.toLocaleString("vi-VN")}đ, tổng ${hours.toLocaleString("vi-VN")} giờ công.${detail}`;
  }
  if (/(kho|tồn|nguyên liệu|nhập hàng)/.test(q)) {
    const needs = replenishment(data).filter(i => i.buy > 0);
    if (!needs.length) return "Hiện không có nguyên liệu nào đạt ngưỡng cần nhập theo đề xuất 7 ngày.";
    return `Cần xem xét ${needs.length} nguyên liệu: ${needs.slice(0, 5).map(i => `${i.name} nhập thêm khoảng ${Math.ceil(i.buy * 100) / 100} ${i.unit}`).join("; ")}.`;
  }
  if (/(hôm nay|hom nay|today)/.test(q)) {
    const todayInvoices = data.invoices.filter(i => invoiceDate(i) === today);
    const revenue = sum(todayInvoices.map(i => i.total));
    return `Hôm nay có ${todayInvoices.length} hóa đơn, tổng doanh thu ${revenue.toLocaleString("vi-VN")}đ.`;
  }
  if (/(món|mon|bán chạy|ban chay|bán ít|ban it)/.test(q)) {
    const weekly = data.invoices.filter(i => invoiceDate(i) >= weekAgo);
    const best = topProducts(weekly, 5);
    if (!best.length) return "Chưa có hóa đơn trong 7 ngày gần nhất để xếp hạng món.";
    return `Top 5 món 7 ngày: ${best.map((p, index) => `${index + 1}. ${p.name} (${p.qty} món)`).join(", ")}.`;
  }
  if (/(30 ngày|30 ngay|tháng|thang)/.test(q)) {
    const monthlyInvoices = data.invoices.filter(i => invoiceDate(i) >= monthly);
    const revenue = sum(monthlyInvoices.map(i => i.total));
    return `Doanh thu 30 ngày gần nhất: ${revenue.toLocaleString("vi-VN")}đ từ ${monthlyInvoices.length} hóa đơn.`;
  }
  if (/(doanh thu|revenue|báo cáo|bao cao|dự báo|du bao)/.test(q)) {
    const insight = businessInsights(data);
    return `Doanh thu 7 ngày gần nhất là ${insight.revenue.toLocaleString("vi-VN")}đ từ ${insight.orders} hóa đơn. Baseline dự báo 7 ngày tới là ${insight.expected.toLocaleString("vi-VN")}đ.`;
  }
  return "Bạn có thể hỏi: doanh thu 7 ngày, món bán chạy, kho cần nhập, lợi nhuận gộp, lương nhân viên theo tháng, doanh thu hôm nay hoặc doanh thu 30 ngày.";
}
