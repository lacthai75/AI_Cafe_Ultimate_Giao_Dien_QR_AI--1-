"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { uid } from "@/lib/format";
import { buildSeed, mergeAddedDemoCatalog } from "@/lib/seed";
import type {
  CollectionKey,
  Data,
  Invoice,
  InvoiceItem,
  PaymentMethod,
  StockIn,
  StockInLine,
  User,
} from "@/lib/types";

const DATA_KEY = "cafe-manager:data:v1";
const SESSION_KEY = "cafe-manager:session:v1";

export interface InvoiceDraft {
  items: InvoiceItem[];
  customerId?: string;
  discount: number;
  method: PaymentMethod;
  table: string;
}

export interface StockInDraft {
  supplierId: string;
  date: string;
  lines: StockInLine[];
  paid: number;
  note: string;
}

export interface Store {
  ready: boolean;
  data: Data;
  currentUser: User | null;
  login: (username: string, password: string) => boolean | Promise<boolean>;
  logout: () => void;
  upsert: <K extends CollectionKey>(key: K, item: Data[K][number]) => void;
  remove: (key: CollectionKey, id: string) => void;
  createInvoice: (draft: InvoiceDraft) => Invoice | Promise<Invoice>;
  createStockIn: (draft: StockInDraft) => StockIn | Promise<StockIn>;
  adjustStock: (ingredientId: string, actual: number) => void;
  setAttendance: (employeeId: string, date: string, hours: number) => void;
  payDebt: (debtId: string, amount: number) => void;
  resetDemo: () => void;
}

const StoreContext = createContext<Store | null>(null);

function pad(n: number) {
  return String(n).padStart(5, "0");
}

export function LegacyAppStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(() => buildSeed());
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Nạp dữ liệu đã lưu trong trình duyệt (nếu có).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (raw) setData(mergeAddedDemoCatalog(JSON.parse(raw) as Data));
      setSessionId(localStorage.getItem(SESSION_KEY));
    } catch {
      /* dùng dữ liệu mẫu */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
    } catch {
      /* bộ nhớ đầy hoặc bị chặn */
    }
  }, [data, ready]);

  const currentUser = useMemo(
    () => data.users.find((u) => u.id === sessionId && u.active) ?? null,
    [data.users, sessionId],
  );

  const login = useCallback(
    (username: string, password: string) => {
      const u = data.users.find((x) => x.username === username.trim() && x.password === password && x.active);
      if (!u) return false;
      setSessionId(u.id);
      try {
        localStorage.setItem(SESSION_KEY, u.id);
      } catch {
        /* bỏ qua */
      }
      return true;
    },
    [data.users],
  );

  const logout = useCallback(() => {
    setSessionId(null);
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* bỏ qua */
    }
  }, []);

  const upsert = useCallback(<K extends CollectionKey>(key: K, item: Data[K][number]) => {
    setData((prev) => {
      const list = prev[key] as unknown as { id: string }[];
      const exists = list.some((x) => x.id === (item as { id: string }).id);
      const next = exists
        ? list.map((x) => (x.id === (item as { id: string }).id ? item : x))
        : [...list, item];
      return { ...prev, [key]: next } as Data;
    });
  }, []);

  const remove = useCallback((key: CollectionKey, id: string) => {
    setData((prev) => {
      const list = prev[key] as unknown as { id: string }[];
      return { ...prev, [key]: list.filter((x) => x.id !== id) } as Data;
    });
  }, []);

  const createInvoice = useCallback(
    (draft: InvoiceDraft): Invoice => {
      if (!draft.items.length) throw new Error("Giỏ hàng trống.");
      const usage = new Map<string, number>();
      draft.items.forEach(it => {
        if (!Number.isInteger(it.qty) || it.qty <= 0) throw new Error("Số lượng món không hợp lệ.");
        const product = data.products.find(p => p.id === it.productId && p.active);
        if (!product) throw new Error("Món đã ngừng bán hoặc không tồn tại.");
        product.recipe.forEach(r => usage.set(r.ingredientId, (usage.get(r.ingredientId) ?? 0) + r.qty * it.qty));
      });
      const missing = [...usage].filter(([ingredientId, qty]) => (data.ingredients.find(i => i.id === ingredientId)?.stock ?? 0) + 1e-7 < qty);
      if (missing.length) throw new Error(`Không đủ nguyên liệu: ${missing.map(([id]) => data.ingredients.find(i => i.id === id)?.name ?? id).join(", ")}`);
      const snapshotItems = draft.items.map(it => {
        const p = data.products.find(p => p.id === it.productId);
        const cost = p?.recipe.reduce((total, r) => total + r.qty * (data.ingredients.find(ing => ing.id === r.ingredientId)?.cost ?? 0), 0) ?? 0;
        if (!p) throw new Error("Món không tồn tại.");
        return { productId: p.id, name: p.name, price: p.price, qty: it.qty, cost: Math.round(cost * 100) / 100 };
      });
      const subtotal = snapshotItems.reduce((s, i) => s + i.price * i.qty, 0);
      const discount = Math.min(draft.discount, subtotal);
      const total = subtotal - discount;
      const invoice: Invoice = {
        id: uid("inv"),
        code: `HD${pad(data.invoices.reduce((n, it) => Math.max(n, Number(it.code.replace(/^HD/, "")) || 0), 0) + 1)}`,
        createdAt: new Date().toISOString(),
        items: snapshotItems,
        customerId: draft.customerId,
        subtotal,
        discount,
        total,
        method: draft.method,
        cashier: currentUser?.name ?? "—",
        table: draft.table,
      };

      setData((prev) => {
        // Đã kiểm tra tồn trước khi lập hoá đơn. Demo vẫn chưa có khóa giao dịch đa máy.
        const ingredients = prev.ingredients.map((ing) =>
          usage.has(ing.id) ? { ...ing, stock: +(ing.stock - (usage.get(ing.id) ?? 0)).toFixed(3) } : ing,
        );

        const customer = prev.customers.find((c) => c.id === draft.customerId);
        const customers = customer
          ? prev.customers.map((c) => (c.id === customer.id ? { ...c, points: c.points + Math.floor(total / 10000) } : c))
          : prev.customers;

        const debts =
          draft.method === "debt" && customer
            ? [
                ...prev.debts,
                {
                  id: uid("debt"),
                  type: "receivable" as const,
                  party: customer.name,
                  amount: total,
                  paid: 0,
                  due: "",
                  note: `Hoá đơn ${invoice.code}`,
                },
              ]
            : prev.debts;

        return { ...prev, invoices: [...prev.invoices, invoice], ingredients, customers, debts };
      });
      return invoice;
    },
    [data.invoices.length, data.products, data.ingredients, currentUser],
  );

  const createStockIn = useCallback(
    (draft: StockInDraft): StockIn => {
      const total = draft.lines.reduce((s, l) => s + l.qty * l.cost, 0);
      const paid = Math.min(draft.paid, total);
      const record: StockIn = {
        id: uid("si"),
        code: `PN${pad(data.stockIns.length + 1)}`,
        date: draft.date,
        supplierId: draft.supplierId,
        lines: draft.lines,
        total,
        paid,
        note: draft.note,
      };
      setData((prev) => {
        const ingredients = prev.ingredients.map((ing) => {
          const line = draft.lines.find((l) => l.ingredientId === ing.id);
          return line ? { ...ing, stock: +(ing.stock + line.qty).toFixed(3), cost: line.cost } : ing;
        });
        const supplier = prev.suppliers.find((s) => s.id === draft.supplierId);
        const debts =
          total > paid
            ? [
                ...prev.debts,
                {
                  id: uid("debt"),
                  type: "payable" as const,
                  party: supplier?.name ?? "Nhà cung cấp",
                  amount: total - paid,
                  paid: 0,
                  due: "",
                  note: `Phiếu nhập ${record.code}`,
                },
              ]
            : prev.debts;
        return { ...prev, stockIns: [...prev.stockIns, record], ingredients, debts };
      });
      return record;
    },
    [data.stockIns.length],
  );

  const adjustStock = useCallback((ingredientId: string, actual: number) => {
    setData((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((i) => (i.id === ingredientId ? { ...i, stock: actual } : i)),
    }));
  }, []);

  const setAttendance = useCallback((employeeId: string, date: string, hours: number) => {
    setData((prev) => {
      const others = prev.attendance.filter((a) => !(a.employeeId === employeeId && a.date === date));
      if (hours <= 0) return { ...prev, attendance: others };
      return {
        ...prev,
        attendance: [...others, { id: `att_${employeeId}_${date}`, employeeId, date, hours }],
      };
    });
  }, []);

  const payDebt = useCallback((debtId: string, amount: number) => {
    setData((prev) => ({
      ...prev,
      debts: prev.debts.map((d) => (d.id === debtId ? { ...d, paid: Math.min(d.amount, d.paid + amount) } : d)),
    }));
  }, []);

  const resetDemo = useCallback(() => {
    setData(buildSeed());
    // Khi làm mới toàn bộ dữ liệu mẫu, xóa cả hàng đợi QR đã tạo trước đó.
    try { localStorage.removeItem("ai-cafe-ultimate:qr-orders:v2"); window.dispatchEvent(new Event("ai-cafe-qr-updated")); } catch { /* demo */ }
  }, []);

  const value: Store = {
    ready,
    data,
    currentUser,
    login,
    logout,
    upsert,
    remove,
    createInvoice,
    createStockIn,
    adjustStock,
    setAttendance,
    payDebt,
    resetDemo,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useLegacyStoreOptional(): Store | null {
  return useContext(StoreContext);
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore phải được dùng bên trong <AppStoreProvider>");
  return ctx;
}
