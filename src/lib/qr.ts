import type { Data, PaymentMethod, Product } from "@/lib/types";

export type QrStatus = "pending" | "preparing" | "ready" | "served" | "cancelled";
export type QrLine = { productId: string; name: string; price: number; qty: number };
export type QrOrder = {
  id: string; code: string; table: string; createdAt: string; updatedAt: string;
  status: QrStatus; items: QrLine[]; total: number; note: string; invoiceCode?: string;
  source?: "qr" | "pos"; paymentMethod?: PaymentMethod; paymentStatus?: "unpaid" | "paid";
};
export type QrCartLine = { productId: string; qty: number };
export const QR_KEY = "ai-cafe-ultimate:qr-orders:v2";
export const QR_TABLES = Array.from({ length: 12 }, (_, i) => `ban-${String(i + 1).padStart(2, "0")}`);
export const isValidTable = (value: string): boolean => QR_TABLES.includes(value);
export const tableLabel = (value: string): string => isValidTable(value) ? `Bàn ${value.slice(-2)}` : value;
export function isUsableQrOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    const isLoopback = hostname === "localhost" || hostname.endsWith(".localhost")
      || hostname === "::1" || hostname === "[::1]" || /^127(?:\.\d{1,3}){3}$/.test(hostname);
    return (url.protocol === "http:" || url.protocol === "https:")
      && !isLoopback
      && !url.username
      && !url.password
      && url.pathname === "/"
      && !url.search
      && !url.hash;
  } catch {
    return false;
  }
}
export const DATA_MODE = process.env.NEXT_PUBLIC_DATA_MODE === "database" ? "database" : "demo";
export const transitions: Partial<Record<QrStatus, QrStatus[]>> = {
  pending: ["preparing", "cancelled"], preparing: ["ready", "cancelled"], ready: ["served", "cancelled"],
};
export const canTransition = (current: QrStatus, next: QrStatus) => transitions[current]?.includes(next) ?? false;
export const statusLabel: Record<QrStatus, string> = {
  pending: "Chờ xác nhận", preparing: "Đang pha chế", ready: "Sẵn sàng", served: "Đã phục vụ", cancelled: "Đã hủy",
};
/** Kiểm tra số lượng theo công thức; tính cả đơn QR đang chờ.
 * Đây là kiểm tra trước đặt món, không thay cho transaction khi tạo hóa đơn.
 */
export function checkQrStock(data: Pick<Data, "ingredients" | "products">, openOrders: QrOrder[], next: QrLine[]): string[] {
  const needs = new Map<string, number>();
  const allLines = [...openOrders.filter(o => !["served", "cancelled"].includes(o.status)).flatMap(o => o.items), ...next];
  for (const line of allLines) {
    const p = data.products.find(p => p.id === line.productId);
    for (const r of p?.recipe ?? []) needs.set(r.ingredientId, (needs.get(r.ingredientId) ?? 0) + r.qty * line.qty);
  }
  return [...needs].filter(([id,qty]) => (data.ingredients.find(i => i.id === id)?.stock ?? 0) + 1e-7 < qty)
    .map(([id]) => data.ingredients.find(i => i.id === id)?.name ?? id);
}

export function snapshotLines(products: Product[], items: QrCartLine[]): QrLine[] {
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) throw new Error("Giỏ hàng không hợp lệ.");
  const seen = new Set<string>();
  return items.map((item) => {
    if (!item || typeof item !== "object") throw new Error("Món không hợp lệ.");
    const { productId, qty } = item;
    if (typeof productId !== "string" || seen.has(productId) || !Number.isInteger(qty) || qty < 1 || qty > 20) throw new Error("Số lượng món không hợp lệ.");
    seen.add(productId);
    const product = products.find((p) => p.id === productId && p.active);
    if (!product) throw new Error("Một món trong đơn đã ngừng bán.");
    return { productId: product.id, name: product.name, price: product.price, qty };
  });
}
export function readDemoOrders(): QrOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(QR_KEY) || "[]");
    return Array.isArray(parsed) ? parsed as QrOrder[] : [];
  } catch { return []; }
}
/** Không làm mất đơn chưa phục vụ khi bộ nhớ lịch sử đầy. */
export function limitOrders(orders: QrOrder[], max = 300): QrOrder[] {
  const active = orders.filter(o => o.status !== "served" && o.status !== "cancelled");
  if (active.length > max) throw new Error("Đang có quá nhiều đơn chưa xử lý. Hãy phục vụ hoặc hủy đơn trước.");
  const finished = orders.filter(o => o.status === "served" || o.status === "cancelled").slice(-(max - active.length));
  return [...active, ...finished].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
export function saveDemoOrders(orders: QrOrder[]): void {
  localStorage.setItem(QR_KEY, JSON.stringify(limitOrders(orders)));
  window.dispatchEvent(new Event("ai-cafe-qr-updated"));
}
export function makeDemoOrder(table: string, items: QrLine[], note: string, paymentMethod: PaymentMethod = "cash"): QrOrder {
  const timestamp = new Date().toISOString();
  const uuid = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return {
    id: uuid, code: `QR-${uuid.slice(0, 8).toUpperCase()}`, table, createdAt: timestamp, updatedAt: timestamp,
    status: "pending", items, total: items.reduce((sum, it) => sum + it.price * it.qty, 0), note: note.slice(0, 240), source: "qr",
    paymentMethod, paymentStatus: "unpaid",
  };
}

export function makePosOrder(table: string, items: QrLine[], invoiceCode: string): QrOrder {
  const timestamp = new Date().toISOString();
  const uuid = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return {
    id: uuid, code: `POS-${invoiceCode}`, table, createdAt: timestamp, updatedAt: timestamp,
    status: "pending", items, total: items.reduce((sum, it) => sum + it.price * it.qty, 0),
    note: "Đơn bán trực tiếp tại quầy", invoiceCode, source: "pos",
  };
}
