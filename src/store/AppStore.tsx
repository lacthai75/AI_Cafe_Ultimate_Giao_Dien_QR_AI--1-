"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { LegacyAppStoreProvider, useLegacyStoreOptional, type Store, type InvoiceDraft, type StockInDraft } from "./LegacyStore";
import type { Data, Invoice, StockIn, User, CollectionKey } from "@/lib/types";

export type { InvoiceDraft, StockInDraft } from "./LegacyStore";

const USE_DATABASE = process.env.NEXT_PUBLIC_DATA_MODE === "database";
const DatabaseContext = createContext<Store | null>(null);
function emptyData(): Data {
  return { users: [], ingredients: [], products: [], customers: [], suppliers: [], invoices: [], stockIns: [], expenses: [], debts: [], employees: [], attendance: [] };
}
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try { response = await fetch(url, { credentials: "same-origin", cache: "no-store", ...options }); }
  catch { throw new Error("Không kết nối được máy chủ. Hãy kiểm tra npm run dev."); }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? `Lỗi ${response.status}`);
  return body as T;
}
function DatabaseAppStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(emptyData);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    const result = await request<{ data: Data }>("/api/state");
    setData(result.data);
    return result.data;
  }, []);

  useEffect(() => {
    let live = true;
    async function init() {
      try {
        const auth = await request<{ user: User }>("/api/auth/me");
        if (!live) return;
        setCurrentUser(auth.user);
        await reload();
      } catch (e) {
        if (live && e instanceof Error && e.message !== "Chưa đăng nhập.") setError(e.message);
      } finally { if (live) setReady(true); }
    }
    void init();
    return () => { live = false; };
  }, [reload]);

  // Polling ngắn hạn để dữ liệu giữa các máy tự cập nhật.
  // Realtime push sẽ được bổ sung ở giai đoạn tiếp theo.
  useEffect(() => {
    if (!currentUser) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void reload().catch(e => setError(e.message));
    }, 12000);
    return () => clearInterval(timer);
  }, [currentUser, reload]);

  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    try {
      const result = await request<{ user: User }>("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      setCurrentUser(result.user);
      await reload();
      setError("");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Đăng nhập thất bại.");
      return false;
    }
  }, [reload]);
  const logout = useCallback(() => {
    void request("/api/auth/logout", { method: "POST" }).catch(console.error);
    setCurrentUser(null);
    setData(emptyData());
  }, []);
  const action = useCallback(async <T,>(msg: Record<string, unknown>): Promise<T> => {
    try {
      const response = await request<{ data: Data; result: T }>("/api/actions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(msg) });
      setData(response.data);
      setError("");
      return response.result;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể lưu dữ liệu.");
      throw e;
    }
  }, []);
  const submit = useCallback((msg: Record<string, unknown>) => {
    void action(msg).catch(() => {}); // lỗi sẽ hiển thị trên banner
  }, [action]);
  const upsert = useCallback(<K extends CollectionKey>(key: K, item: Data[K][number]) => submit({ type: "upsert", key, item }), [submit]);
  const remove = useCallback((key: CollectionKey, id: string) => submit({ type: "remove", key, id }), [submit]);
  const createInvoice = useCallback((draft: InvoiceDraft) => action<Invoice>({ type: "invoice", draft }), [action]);
  const createStockIn = useCallback((draft: StockInDraft) => action<StockIn>({ type: "stockIn", draft }), [action]);
  const adjustStock = useCallback((ingredientId: string, actual: number) => submit({ type: "adjustStock", ingredientId, actual }), [submit]);
  const setAttendance = useCallback((employeeId: string, date: string, hours: number) => submit({ type: "attendance", employeeId, date, hours }), [submit]);
  const payDebt = useCallback((debtId: string, amount: number) => submit({ type: "payDebt", debtId, amount }), [submit]);
  const resetDemo = useCallback(() => alert("Chế độ database không tự đặt lại dữ liệu. Hãy sao lưu trước khi tạo bộ demo mới."), []);
  const value = useMemo<Store>(() => ({ ready, data, currentUser, login, logout, upsert, remove, createInvoice, createStockIn, adjustStock, setAttendance, payDebt, resetDemo }), [ready, data, currentUser, login, logout, upsert, remove, createInvoice, createStockIn, adjustStock, setAttendance, payDebt, resetDemo]);
  return <DatabaseContext.Provider value={value}>
    {error && <div role="alert" style={{ position: "fixed", bottom: 12, left: 12, right: 12, zIndex: 10000, background: "#fff4ea", border: "1px solid #edb877", color: "#713d12", padding: 12, borderRadius: 8, maxWidth: 700, margin: "auto", boxShadow: "0 8px 30px #0002" }}>
      <strong>Lỗi hệ thống:</strong> {error} <button style={{ float: "right", cursor: "pointer" }} onClick={() => setError("")}>Đóng</button>
    </div>}
    {children}
  </DatabaseContext.Provider>;
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  return USE_DATABASE ? <DatabaseAppStoreProvider>{children}</DatabaseAppStoreProvider> : <LegacyAppStoreProvider>{children}</LegacyAppStoreProvider>;
}
export function useStore(): Store {
  const db = useContext(DatabaseContext);
  const demo = useLegacyStoreOptional();
  if (db) return db;
  if (demo) return demo;
  throw new Error("useStore requires AppStoreProvider");
}
