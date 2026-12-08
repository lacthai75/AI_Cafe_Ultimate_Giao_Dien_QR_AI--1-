import type { Data, Invoice } from "@/lib/types";
import { addDays, toISODate } from "@/lib/format";
import { invoiceDate, sum, topProducts, profitBetween, payrollForMonth } from "@/lib/selectors";
import { PAYMENT_LABEL } from "@/lib/types";

export type DailyPoint = { date: string; actual: number | null; forecast: number | null };
export const ANALYTICS_QUICK_QUESTIONS = [
  "Doanh thu hôm nay?",
  "Doanh thu 7 ngày gần nhất?",
  "Dự báo doanh thu tuần tới?",
  "Doanh thu tháng này?",
  "Giá trị hóa đơn trung bình?",
  "Món bán chạy nhất tuần này?",
  "Món bán ít nhất tuần này?",
  "Doanh thu theo nhóm món?",
  "Quán đông khách vào giờ nào?",
  "Lợi nhuận tháng này?",
  "Chi phí lớn nhất tháng này?",
  "Công nợ phải thu hiện còn bao nhiêu?",
  "Khách hàng mua nhiều nhất?",
  "Thanh toán tiền mặt hay chuyển khoản nhiều hơn?",
  "Nguyên liệu nào sắp hết?",
  "Lợi nhuận gộp 7 ngày?",
  "Kho cần nhập thêm gì?",
  "Giá trị hàng tồn kho hiện tại?",
  "Tổng lương nhân viên tháng này?",
  "Tổng giờ công tháng này?",
  "Cách thêm khách hàng?",
];

function normalizeQuestion(question: string): string {
  return question.toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
}

function money(value: number): string {
  return `${Math.round(value).toLocaleString("vi-VN")}đ`;
}

function periodFor(question: string, today: string) {
  const currentMonth = today.slice(0, 7);
  if (/(hom nay|today)/.test(question)) return { from: today, to: today, label: "hôm nay" };
  if (/(thang nay|this month)/.test(question)) return { from: `${currentMonth}-01`, to: today, label: "từ đầu tháng" };
  if (/(30 ngay|last 30 days|thang qua)/.test(question)) return { from: toISODate(addDays(new Date(), -29)), to: today, label: "30 ngày gần nhất" };
  if (/(14 ngay|2 tuan|two weeks)/.test(question)) return { from: toISODate(addDays(new Date(), -13)), to: today, label: "14 ngày gần nhất" };
  return { from: toISODate(addDays(new Date(), -6)), to: today, label: "7 ngày gần nhất" };
}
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
  const q = normalizeQuestion(question);
  const today = toISODate(new Date());
  const currentMonth = today.slice(0, 7);

  if (/(luong|bang cong|payroll|gio cong|gio lam|cham cong)/.test(q)) {
    const monthMatch = q.match(/(20\d{2})[-/](\d{1,2})/);
    const month = monthMatch ? `${monthMatch[1]}-${monthMatch[2].padStart(2, "0")}` : currentMonth;
    const rows = payrollForMonth(data, month);
    if (!rows.length) return `Tháng ${month} chưa có nhân viên được thiết lập trong hệ thống.`;
    const normalizedNames = data.employees.map(employee => ({ employee, name: normalizeQuestion(employee.name) }));
    const nameMatch = normalizedNames.find(item => q.includes(item.name))?.employee;
    if (nameMatch) {
      const row = rows.find(item => item.employee.id === nameMatch.id);
      if (!row) return `${nameMatch.name} chưa có dữ liệu chấm công trong tháng ${month}.`;
      return `Tháng ${month}, ${nameMatch.name} có ${row.hours.toLocaleString("vi-VN")} giờ công trong ${row.days} ngày, lương ước tính ${money(row.gross)}.`;
    }
    const total = sum(rows.map(row => row.gross));
    const hours = sum(rows.map(row => row.hours));
    const activeRows = rows.filter(row => row.hours > 0).sort((a, b) => b.gross - a.gross);
    if (/(gio cong|gio lam|cham cong)/.test(q) && !q.includes("luong")) {
      return `Tháng ${month} có ${hours.toLocaleString("vi-VN")} giờ công từ ${activeRows.length} nhân viên có chấm công.`;
    }
    const detail = activeRows.length
      ? ` Nhân viên có lương cao nhất theo giờ công: ${activeRows[0].employee.name} (${money(activeRows[0].gross)}).`
      : " Chưa có giờ chấm công trong tháng.";
    return `Tổng lương tháng ${month}: ${money(total)}, tổng ${hours.toLocaleString("vi-VN")} giờ công.${detail}`;
  }

  if (/(gia tri kho|gia tri ton|hang ton|inventory value)/.test(q)) {
    const value = sum(data.ingredients.map(ingredient => ingredient.stock * ingredient.cost));
    return `Giá trị tồn kho ước tính hiện tại: ${money(value)} theo giá vốn đang lưu của ${data.ingredients.length} nguyên liệu.`;
  }

  if (/(cong no|no phai thu|no phai tra|con no|receivable|payable)/.test(q)) {
    const payable = /(phai tra|nha cung cap|payable)/.test(q);
    const type = payable ? "payable" : "receivable";
    const outstanding = data.debts
      .filter(debt => debt.type === type && debt.amount > debt.paid)
      .map(debt => ({ ...debt, remaining: debt.amount - debt.paid }))
      .sort((a, b) => b.remaining - a.remaining);
    const total = sum(outstanding.map(debt => debt.remaining));
    const label = payable ? "phải trả nhà cung cấp" : "phải thu khách hàng";
    const detail = outstanding.slice(0, 3).map(debt => `${debt.party} ${money(debt.remaining)}`).join(", ");
    return outstanding.length
      ? `Công nợ ${label} còn ${money(total)} từ ${outstanding.length} khoản${detail ? `. Khoản lớn: ${detail}.` : "."}`
      : `Hiện không có công nợ ${label} chưa thanh toán.`;
  }

  if (/(thanh toan|tien mat|chuyen khoan|\bthe\b|payment method)/.test(q)) {
    const invoices = data.invoices.filter(invoice => invoiceDate(invoice) >= toISODate(addDays(new Date(), -6)));
    if (!invoices.length) return "Chưa có hóa đơn trong 7 ngày gần nhất để so sánh phương thức thanh toán.";
    const totals = new Map<string, { count: number; amount: number }>();
    for (const invoice of invoices) {
      const current = totals.get(invoice.method) ?? { count: 0, amount: 0 };
      current.count += 1;
      current.amount += invoice.total;
      totals.set(invoice.method, current);
    }
    const details = [...totals.entries()].sort((a, b) => b[1].amount - a[1].amount);
    return `7 ngày gần nhất: ${details.map(([method, total]) => `${PAYMENT_LABEL[method as keyof typeof PAYMENT_LABEL] ?? method} ${money(total.amount)} (${total.count} hóa đơn)`).join("; ")}.`;
  }

  const period = periodFor(q, today);
  const periodInvoices = data.invoices.filter(invoice => {
    const date = invoiceDate(invoice);
    return date >= period.from && date <= period.to;
  });

  if (/(chi phi|expenses|tien dien|tien mat bang|chi tieu)/.test(q)) {
    const expenses = data.expenses.filter(expense => expense.date >= period.from && expense.date <= period.to);
    const total = sum(expenses.map(expense => expense.amount));
    const byCategory = new Map<string, number>();
    expenses.forEach(expense => byCategory.set(expense.category, (byCategory.get(expense.category) ?? 0) + expense.amount));
    const categories = [...byCategory.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const detail = categories.length ? ` Khoản lớn: ${categories.map(([category, amount]) => `${category} ${money(amount)}`).join(", ")}.` : "";
    return `${period.label[0].toLocaleUpperCase("vi") + period.label.slice(1)} có ${expenses.length} khoản chi, tổng ${money(total)}.${detail}`;
  }

  if (/(loi nhuan|lai gop|lai rong|profit)/.test(q)) {
    const profit = profitBetween(data, period.from, period.to);
    const gross = profit.revenue - profit.cogs;
    if (/(loi nhuan gop|lai gop|gross)/.test(q)) {
      return `Lợi nhuận gộp ước tính ${period.label}: ${money(gross)} (doanh thu ${money(profit.revenue)} trừ giá vốn ${money(profit.cogs)}).${profit.estimatedHistoricalCogs ? " Một phần giá vốn hóa đơn cũ được ước tính theo công thức hiện tại." : ""}`;
    }
    return `Lợi nhuận ước tính ${period.label}: ${money(profit.profit)} (doanh thu ${money(profit.revenue)} - giá vốn ${money(profit.cogs)} - chi phí ${money(profit.expenses)} - lương ${money(profit.payroll)}).${profit.estimatedHistoricalCogs ? " Một phần giá vốn hóa đơn cũ được ước tính theo công thức hiện tại." : ""}`;
  }

  if (/(nguyen lieu|sap het|duoi dinh muc|ton kho|nhap hang|kho)/.test(q)) {
    const lowStock = data.ingredients.filter(ingredient => ingredient.stock <= ingredient.minStock);
    if (/(sap het|duoi dinh muc|ton kho thap)/.test(q)) {
      return lowStock.length
        ? `${lowStock.length} nguyên liệu đang ở hoặc dưới mức tồn tối thiểu: ${lowStock.slice(0, 6).map(item => `${item.name} còn ${item.stock} ${item.unit} (mức tối thiểu ${item.minStock})`).join("; ")}.`
        : "Hiện không có nguyên liệu nào ở dưới mức tồn tối thiểu.";
    }
    const needs = replenishment(data).filter(i => i.buy > 0);
    if (!needs.length) return "Hiện không có nguyên liệu nào đạt ngưỡng cần nhập theo đề xuất 7 ngày.";
    return `Cần xem xét ${needs.length} nguyên liệu: ${needs.slice(0, 5).map(i => `${i.name} nhập thêm khoảng ${Math.ceil(i.buy * 100) / 100} ${i.unit}`).join("; ")}.`;
  }

  if (/(cach (them|tao|dang ky)|them khach hang|tao ho so khach hang|add customer)/.test(q)) {
    return "Để thêm khách hàng, mở mục Khách hàng (hoặc /khach-hang), chọn “Thêm khách hàng”, nhập Họ tên và Số điện thoại (bắt buộc). Điểm tích luỹ mặc định là 0, Ghi chú không bắt buộc. Chọn “Lưu” để hoàn tất.";
  }

  if (/(khach hang|customer|khach mua|than thiet)/.test(q)) {
    const customers = new Map<string, { name: string; orders: number; revenue: number }>();
    data.invoices.filter(invoice => invoice.customerId).forEach(invoice => {
      const customer = data.customers.find(item => item.id === invoice.customerId);
      if (!customer) return;
      const current = customers.get(customer.id) ?? { name: customer.name, orders: 0, revenue: 0 };
      current.orders += 1;
      current.revenue += invoice.total;
      customers.set(customer.id, current);
    });
    const top = [...customers.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 3);
    return top.length
      ? `Khách hàng có doanh thu cao nhất: ${top.map((customer, index) => `${index + 1}. ${customer.name} (${money(customer.revenue)}, ${customer.orders} hóa đơn)`).join("; ")}.`
      : "Chưa có hóa đơn nào được gắn với hồ sơ khách hàng.";
  }

  if (/(hoa don trung binh|gia tri hoa don|average bill|average order)/.test(q)) {
    if (!periodInvoices.length) return `Chưa có hóa đơn ${period.label} để tính giá trị trung bình.`;
    const revenue = sum(periodInvoices.map(invoice => invoice.total));
    return `Giá trị hóa đơn trung bình ${period.label}: ${money(revenue / periodInvoices.length)} từ ${periodInvoices.length} hóa đơn, tổng doanh thu ${money(revenue)}.`;
  }

  if (/(gio cao diem|dong khach|peak hours|gio nao)/.test(q)) {
    const buckets = [{ label: "06:00–10:00", start: 6, end: 10 }, { label: "10:00–14:00", start: 10, end: 14 }, { label: "14:00–18:00", start: 14, end: 18 }, { label: "18:00–22:00", start: 18, end: 22 }];
    const counts = buckets.map(bucket => ({
      ...bucket,
      count: periodInvoices.filter(invoice => {
        const hour = new Date(invoice.createdAt).getHours();
        return hour >= bucket.start && hour < bucket.end;
      }).length,
    })).sort((a, b) => b.count - a.count);
    return periodInvoices.length
      ? `Khung giờ đông nhất ${period.label}: ${counts[0].label} với ${counts[0].count}/${periodInvoices.length} hóa đơn.`
      : `Chưa có hóa đơn ${period.label} để xác định giờ cao điểm.`;
  }

  if (/(theo nhom|nhom mon|danh muc|category)/.test(q)) {
    const categories = new Map<string, { qty: number; revenue: number }>();
    const productCategories = new Map(data.products.map(product => [product.id, product.category]));
    periodInvoices.forEach(invoice => invoice.items.forEach(item => {
      const category = productCategories.get(item.productId) ?? "Khác";
      const current = categories.get(category) ?? { qty: 0, revenue: 0 };
      current.qty += item.qty;
      current.revenue += item.qty * item.price;
      categories.set(category, current);
    }));
    const ranked = [...categories.entries()].sort((a, b) => b[1].revenue - a[1].revenue);
    return ranked.length
      ? `Doanh thu theo nhóm ${period.label}: ${ranked.map(([category, values]) => `${category} ${money(values.revenue)} (${values.qty} món)`).join("; ")}.`
      : `Chưa có dữ liệu bán hàng ${period.label} để phân tích theo nhóm món.`;
  }

  if (/(mon|san pham|do uong|ban chay|ban it|ban cham|best seller)/.test(q)) {
    if (!periodInvoices.some(invoice => invoice.items.length)) return `Chưa có hóa đơn ${period.label} để xếp hạng món.`;
    const sales = new Map<string, { name: string; qty: number; revenue: number }>();
    periodInvoices.forEach(invoice => invoice.items.forEach(item => {
      const current = sales.get(item.productId) ?? { name: item.name, qty: 0, revenue: 0 };
      current.qty += item.qty;
      current.revenue += item.qty * item.price;
      sales.set(item.productId, current);
    }));
    const slow = /(ban it|ban cham|it nhat|cham nhat)/.test(q);
    const products = data.products.filter(product => product.active).map(product => sales.get(product.id) ?? { name: product.name, qty: 0, revenue: 0 });
    const ranking = products.sort((a, b) => slow ? a.qty - b.qty : b.qty - a.qty).slice(0, 5);
    return `${slow ? "Top món bán ít" : "Top món bán chạy"} ${period.label}: ${ranking.map((item, index) => `${index + 1}. ${item.name} (${item.qty} món, ${money(item.revenue)})`).join("; ")}.`;
  }

  if (/(du bao|forecast|tuan toi|next week)/.test(q)) {
    const forecast = forecastDaily(data.invoices).filter(point => point.forecast !== null);
    return `Baseline dự báo doanh thu 7 ngày tới: ${money(sum(forecast.map(point => point.forecast ?? 0)))}. Đây là ước tính theo cùng thứ tuần trước hoặc trung bình dữ liệu hiện có.`;
  }

  if (/(doanh thu|revenue|bao cao)/.test(q)) {
    const revenue = sum(periodInvoices.map(invoice => invoice.total));
    const average = periodInvoices.length ? revenue / periodInvoices.length : 0;
    return `${period.label[0].toLocaleUpperCase("vi") + period.label.slice(1)} có ${periodInvoices.length} hóa đơn, doanh thu ${money(revenue)}, trung bình ${money(average)}/hóa đơn.`;
  }

  return "Bạn có thể hỏi về doanh thu, dự báo, món bán chạy/chậm, nhóm món, giờ cao điểm, lợi nhuận, chi phí, tồn kho, công nợ, khách hàng, phương thức thanh toán hoặc lương và giờ công.";
}
