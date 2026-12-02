import { randomUUID } from "node:crypto";
import type { CollectionKey, Data, Invoice, InvoiceItem, PaymentMethod, Role, StockIn, User } from "@/lib/types";
import { ApiError } from "./http";

const keys: CollectionKey[] = ["users", "ingredients", "products", "customers", "suppliers", "expenses", "debts", "employees"];
const payMethods: PaymentMethod[] = ["cash", "transfer", "card", "debt"];
const roles: Role[] = ["owner", "admin", "cashier", "storekeeper"];
const id = (prefix: string) => `${prefix}_${randomUUID()}`;
const requireObject = (x: unknown): Record<string, unknown> => {
  if (!x || typeof x !== "object" || Array.isArray(x)) throw new ApiError(400, "Dữ liệu không hợp lệ.");
  return x as Record<string, unknown>;
};
function str(x: unknown, name: string, max = 191): string {
  if (typeof x !== "string" || x.length > max) throw new ApiError(400, `${name} không hợp lệ.`);
  return x;
}
function num(x: unknown, name: string, max = 1e12): number {
  if (typeof x !== "number" || !Number.isFinite(x) || x < 0 || x > max) throw new ApiError(400, `${name} không hợp lệ.`);
  return x;
}
function positive(x: unknown, name: string, max = 1e9): number {
  const value = num(x, name, max);
  if (value === 0) throw new ApiError(400, `${name} phải lớn hơn 0.`);
  return value;
}
function integer(x: unknown, name: string, max = 1e9) {
  const n = num(x, name, max);
  if (!Number.isInteger(n)) throw new ApiError(400, `${name} phải là số nguyên.`);
  return n;
}
const roundQty = (n: number) => Math.round(n * 1000) / 1000;

export type InventoryLog = { ingredientId: string; delta: number; reason: string; referenceId: string };
export type ApplyResult = { data: Data; result?: Invoice | StockIn; stockLogs: InventoryLog[]; auditTarget?: string; accountChange?: { type: "upsert"; item: User } | { type: "remove"; id: string } };

/** Pure business operation. Runs inside a database compare-and-swap transaction. */
export function applyAction(previous: Data, message: unknown, actor: { id: string; name: string; role: string }): ApplyResult {
  const msg = requireObject(message);
  const type = str(msg.type, "Loại thao tác", 32);
  const data: Data = JSON.parse(JSON.stringify(previous));
  const base: ApplyResult = { data, stockLogs: [] };

  if (type === "upsert") {
    const key = str(msg.key, "Danh mục", 32) as CollectionKey;
    if (!keys.includes(key)) throw new ApiError(400, "Danh mục không hợp lệ.");
    const item = requireObject(msg.item);
    const itemId = str(item.id, "Mã", 100);
    if (!itemId) throw new ApiError(400, "Thiếu mã dữ liệu.");
    // Chỉ nhận các trường đã biết, tránh đưa thuộc tính tùy ý vào state.
    const validate: Record<CollectionKey, () => void> = {
      users: () => {
        str(item.name, "Tên người dùng"); str(item.username, "Tên đăng nhập", 64);
        if (!roles.includes(item.role as Role) || typeof item.active !== "boolean") throw new ApiError(400, "Vai trò hoặc trạng thái không hợp lệ.");
        if (typeof item.password !== "string" || item.password.length > 128) throw new ApiError(400, "Mật khẩu không hợp lệ.");
        if (actor.role !== "owner") {
          const existing = data.users.find(x => x.id === itemId);
          if (item.role === "owner" || existing?.role === "owner" || (existing && existing.role !== item.role && actor.role !== "owner")) throw new ApiError(403, "Chỉ chủ quán được cấp quyền này.");
        }
        if (itemId === actor.id && !item.active) throw new ApiError(400, "Không thể vô hiệu hóa tài khoản đang sử dụng.");
        if (data.users.some(u => u.username === item.username && u.id !== itemId)) throw new ApiError(409, "Tên đăng nhập đã tồn tại.");
      },
      ingredients: () => { str(item.name, "Tên nguyên liệu"); str(item.unit, "Đơn vị", 30); num(item.stock, "Số tồn", 1e9); num(item.minStock, "Tồn tối thiểu", 1e9); integer(item.cost, "Giá vốn");
        if (roundQty(item.stock as number) !== item.stock || roundQty(item.minStock as number) !== item.minStock) throw new ApiError(400, "Số lượng kho chỉ hỗ trợ 3 chữ số thập phân."); },
      products: () => {
        str(item.name, "Tên món"); str(item.category, "Nhóm món"); str(item.emoji, "Biểu tượng", 16); integer(item.price, "Giá bán");
        if (typeof item.active !== "boolean" || !Array.isArray(item.recipe)) throw new ApiError(400, "Món hoặc công thức không hợp lệ.");
        for (const line of item.recipe) { const v = requireObject(line); if (!data.ingredients.some(i => i.id === v.ingredientId)) throw new ApiError(400, "Công thức tham chiếu nguyên liệu không tồn tại."); positive(v.qty, "Số lượng nguyên liệu"); if (roundQty(v.qty as number) !== v.qty) throw new ApiError(400, "Công thức chỉ hỗ trợ 3 chữ số thập phân."); }
      },
      customers: () => { str(item.name, "Tên khách"); str(item.phone, "Số điện thoại", 24); str(item.note, "Ghi chú", 1000); integer(item.points, "Điểm thưởng"); },
      suppliers: () => { str(item.name, "Nhà cung cấp"); str(item.phone, "Số điện thoại", 24); str(item.address, "Địa chỉ", 300); str(item.note, "Ghi chú", 1000); },
      expenses: () => { str(item.date, "Ngày", 12); str(item.category, "Loại chi phí", 100); integer(item.amount, "Chi phí"); str(item.note, "Ghi chú", 1000); },
      debts: () => { if (item.type !== "receivable" && item.type !== "payable") throw new ApiError(400, "Loại công nợ không hợp lệ."); str(item.party, "Đối tượng"); integer(item.amount, "Số nợ"); integer(item.paid, "Số đã trả"); if ((item.paid as number) > (item.amount as number)) throw new ApiError(400, "Số trả lớn hơn số nợ."); str(item.due, "Hạn", 20); str(item.note, "Ghi chú", 1000); },
      employees: () => { str(item.name, "Tên nhân viên"); str(item.position, "Vị trí"); str(item.phone, "Số điện thoại", 24); integer(item.hourlyRate, "Lương/giờ"); if (typeof item.active !== "boolean") throw new ApiError(400, "Trạng thái không hợp lệ."); },
    };
    validate[key]();
    if (key === "users") {
      const u = item as unknown as User;
      const existing = data.users.find(x => x.id === itemId);
      if (!existing && !u.password) throw new ApiError(400, "Tài khoản mới phải có mật khẩu.");
      base.accountChange = { type: "upsert", item: { ...u } };
      item.password = ""; // không lưu mật khẩu trong snapshot
    }
    // Danh sách chỉ chứa kiểu dữ liệu của key; runtime validation ở trên.
    const list = data[key] as unknown as { id: string }[];
    const at = list.findIndex(x => x.id === itemId);
    if (at >= 0) list[at] = item as { id: string };
    else list.push(item as { id: string });
    base.auditTarget = itemId;
    return base;
  }

  if (type === "remove") {
    const key = str(msg.key, "Danh mục", 32) as CollectionKey;
    if (!keys.includes(key)) throw new ApiError(400, "Danh mục không hợp lệ.");
    const itemId = str(msg.id, "Mã", 100);
    if (key === "users" && (itemId === actor.id || data.users.find(u => u.id === itemId)?.role === "owner")) throw new ApiError(403, "Không thể xoá chủ quán hoặc tài khoản đang sử dụng.");
    const references: Partial<Record<CollectionKey, boolean>> = {
      products: data.invoices.some(i => i.items.some(p => p.productId === itemId)),
      ingredients: data.products.some(p => p.recipe.some(r => r.ingredientId === itemId)) || data.stockIns.some(s => s.lines.some(l => l.ingredientId === itemId)),
      customers: data.invoices.some(i => i.customerId === itemId),
      suppliers: data.stockIns.some(s => s.supplierId === itemId),
      employees: data.attendance.some(a => a.employeeId === itemId),
    };
    if (references[key]) throw new ApiError(409, "Đang có dữ liệu liên quan. Hãy ngừng sử dụng thay vì xoá.");
    const list = data[key] as unknown as { id: string }[];
    (data as unknown as Record<string, unknown>)[key] = list.filter(x => x.id !== itemId);
    if (key === "users") base.accountChange = { type: "remove", id: itemId };
    base.auditTarget = itemId;
    return base;
  }

  if (type === "invoice") {
    const draft = requireObject(msg.draft);
    if (!Array.isArray(draft.items) || draft.items.length < 1 || draft.items.length > 60) throw new ApiError(400, "Giỏ hàng không hợp lệ.");
    const method = draft.method as PaymentMethod;
    if (!payMethods.includes(method)) throw new ApiError(400, "Phương thức thanh toán không hợp lệ.");
    if (method === "transfer" || method === "card") throw new ApiError(422, "Thanh toán thẻ/chuyển khoản đang chờ tích hợp xác minh; hãy dùng tiền mặt hoặc ghi nợ.");
    const combined = new Map<string, number>();
    for (const line of draft.items) {
      const raw = requireObject(line); const productId = str(raw.productId, "Mã món", 100); const qty = integer(raw.qty, "Số lượng", 100);
      if (!qty) throw new ApiError(400, "Số lượng phải lớn hơn 0.");
      combined.set(productId, (combined.get(productId) ?? 0) + qty);
    }
    const items: InvoiceItem[] = [];
    const usage = new Map<string, number>();
    for (const [productId, qty] of combined) {
      const p = data.products.find(x => x.id === productId);
      if (!p || !p.active) throw new ApiError(409, "Món không tồn tại hoặc đã ngừng bán.");
      const cost = p.recipe.reduce((sum, r) => sum + r.qty * (data.ingredients.find(i => i.id === r.ingredientId)?.cost ?? 0), 0);
      items.push({ productId, name: p.name, price: p.price, qty, cost: Math.round(cost * 100) / 100 });
      for (const r of p.recipe) usage.set(r.ingredientId, (usage.get(r.ingredientId) ?? 0) + r.qty * qty);
    }
    const missing: string[] = [];
    for (const [ingId, qty] of usage) {
      const ing = data.ingredients.find(i => i.id === ingId);
      if (!ing || ing.stock + 1e-8 < roundQty(qty)) missing.push(ing?.name ?? ingId);
    }
    if (missing.length) throw new ApiError(409, `Không đủ tồn kho: ${missing.join(", ")}.`);
    const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0);
    const discount = integer(draft.discount, "Giảm giá", subtotal);
    const customerId = draft.customerId ? str(draft.customerId, "Mã khách", 100) : undefined;
    const customer = customerId ? data.customers.find(c => c.id === customerId) : undefined;
    if (customerId && !customer) throw new ApiError(400, "Khách hàng không hợp lệ.");
    if (method === "debt" && !customer) throw new ApiError(400, "Ghi nợ cần chọn khách hàng.");
    const invoice: Invoice = {
      id: id("inv"), code: `HD${String(data.invoices.reduce((n, it) => Math.max(n, Number(it.code.replace(/^HD/, "")) || 0), 0) + 1).padStart(5, "0")}`,
      createdAt: new Date().toISOString(), items, customerId, subtotal, discount, total: subtotal - discount,
      method, cashier: actor.name, table: str(draft.table ?? "Mang đi", "Bàn", 80),
    };
    data.invoices.push(invoice);
    for (const [ingId, qty] of usage) {
      const ing = data.ingredients.find(i => i.id === ingId)!;
      const amount = roundQty(qty);
      ing.stock = roundQty(ing.stock - amount);
      base.stockLogs.push({ ingredientId: ingId, delta: -amount, reason: "SALE", referenceId: invoice.id });
    }
    if (customer && method === "cash") customer.points += Math.floor(invoice.total / 10000);
    if (customer && method === "debt") data.debts.push({ id: id("debt"), type: "receivable", party: customer.name, amount: invoice.total, paid: 0, due: "", note: `Hóa đơn ${invoice.code}` });
    base.result = invoice;
    base.auditTarget = invoice.id;
    return base;
  }

  if (type === "stockIn") {
    const d = requireObject(msg.draft);
    const supplierId = str(d.supplierId, "Nhà cung cấp", 100);
    if (!data.suppliers.some(s => s.id === supplierId)) throw new ApiError(400, "Nhà cung cấp không tồn tại.");
    if (!Array.isArray(d.lines) || !d.lines.length || d.lines.length > 100) throw new ApiError(400, "Phiếu nhập không có nguyên liệu hợp lệ.");
    const lines: StockIn["lines"] = [];
    for (const l of d.lines) { const line = requireObject(l); const ingredientId = str(line.ingredientId, "Mã nguyên liệu", 100); if (!data.ingredients.some(i => i.id === ingredientId)) throw new ApiError(400, "Nguyên liệu không tồn tại."); lines.push({ ingredientId, qty: positive(line.qty, "Số lượng"), cost: integer(line.cost, "Giá mua") }); }
    const total = Math.round(lines.reduce((s, l) => s + l.qty * l.cost, 0));
    const paid = integer(d.paid, "Số tiền trả", total);
    const stockIn: StockIn = { id: id("si"), code: `PN${String(data.stockIns.length + 1).padStart(5, "0")}`, date: str(d.date, "Ngày", 20), supplierId, lines, total, paid, note: str(d.note, "Ghi chú", 1000) };
    data.stockIns.push(stockIn);
    for (const l of lines) {
      const ing = data.ingredients.find(i => i.id === l.ingredientId)!;
      ing.stock = roundQty(ing.stock + l.qty); ing.cost = l.cost;
      base.stockLogs.push({ ingredientId: ing.id, delta: roundQty(l.qty), reason: "STOCK_IN", referenceId: stockIn.id });
    }
    if (total > paid) data.debts.push({ id: id("debt"), type: "payable", party: data.suppliers.find(s => s.id === supplierId)!.name, amount: total - paid, paid: 0, due: "", note: `Phiếu nhập ${stockIn.code}` });
    base.result = stockIn;
    base.auditTarget = stockIn.id;
    return base;
  }

  if (type === "adjustStock") {
    const ing = data.ingredients.find(i => i.id === msg.ingredientId);
    if (!ing) throw new ApiError(404, "Không tìm thấy nguyên liệu.");
    const actual = num(msg.actual, "Số tồn thực tế", 1e9);
    if (roundQty(actual) !== actual) throw new ApiError(400, "Tồn kho chỉ hỗ trợ tối đa 3 chữ số thập phân.");
    const delta = roundQty(actual - ing.stock); ing.stock = actual;
    if (delta) base.stockLogs.push({ ingredientId: ing.id, delta, reason: "STOCK_COUNT", referenceId: id("count") });
    base.auditTarget = ing.id; return base;
  }
  if (type === "attendance") {
    const employeeId = str(msg.employeeId, "Nhân viên", 100); const date = str(msg.date, "Ngày", 20); const hours = num(msg.hours, "Số giờ", 24);
    if (!data.employees.some(e => e.id === employeeId)) throw new ApiError(404, "Nhân viên không tồn tại.");
    data.attendance = data.attendance.filter(a => !(a.employeeId === employeeId && a.date === date));
    if (hours) data.attendance.push({ id: `att_${employeeId}_${date}`, employeeId, date, hours });
    base.auditTarget = employeeId; return base;
  }
  if (type === "payDebt") {
    const debt = data.debts.find(d => d.id === msg.debtId);
    if (!debt) throw new ApiError(404, "Khoản nợ không tồn tại.");
    const amount = integer(msg.amount, "Thanh toán");
    if (!amount || debt.paid + amount > debt.amount) throw new ApiError(400, "Số tiền trả vượt quá công nợ.");
    debt.paid += amount; base.auditTarget = debt.id; return base;
  }
  throw new ApiError(400, "Thao tác không được hỗ trợ.");
}
