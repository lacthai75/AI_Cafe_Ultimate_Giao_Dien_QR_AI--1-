"use client";

import { useCallback, useEffect, useState } from "react";
import { DATA_MODE, readDemoOrders, saveDemoOrders, type QrOrder, type QrStatus, canTransition } from "@/lib/qr";
import { useStore } from "@/store/AppStore";

export function useOrderBoard() {
  const [orders, setOrders] = useState<QrOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const { createInvoice } = useStore();

  const refresh = useCallback(async () => {
    try {
      if (DATA_MODE === "demo") {
        setOrders(readDemoOrders());
      } else {
        const response = await fetch("/api/qr/orders", { cache: "no-store" });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Không tải được đơn QR.");
        setOrders(body.orders);
      }
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Không tải được đơn."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 3500);
    const local = () => void refresh();
    window.addEventListener("storage", local);
    window.addEventListener("ai-cafe-qr-updated", local);
    return () => { clearInterval(timer); window.removeEventListener("storage", local); window.removeEventListener("ai-cafe-qr-updated", local); };
  }, [refresh]);

  const transition = useCallback(async (order: QrOrder, next: QrStatus) => {
    if (!canTransition(order.status, next) || busy) return;
    setBusy(order.id); setError("");
    try {
      if (DATA_MODE === "database") {
        const response = await fetch("/api/qr/orders", {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: order.id, status: next }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Không cập nhật được đơn.");
      } else {
        // Đơn demo được lưu trong cùng trình duyệt. Khi phục vụ mới tạo hóa đơn thật trong demo store.
        if (next === "served") {
          await createInvoice({ items: order.items.map(i => ({ ...i })), discount: 0, method: "cash", table: order.table });
        }
        const all = readDemoOrders();
        const latest = all.find(o => o.id === order.id);
        if (!latest || latest.status !== order.status) throw new Error("Đơn vừa được thiết bị khác cập nhật. Hãy tải lại.");
        saveDemoOrders(all.map(o => o.id === order.id ? {
          ...o, status: next, updatedAt: new Date().toISOString(), ...(next === "served" ? { invoiceCode: "Đã lưu hóa đơn demo" } : {}),
        } : o));
      }
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Không thể xử lý đơn."); }
    finally { setBusy(null); }
  }, [busy, createInvoice, refresh]);

  return { orders, loading, busy, error, refresh, transition };
}
