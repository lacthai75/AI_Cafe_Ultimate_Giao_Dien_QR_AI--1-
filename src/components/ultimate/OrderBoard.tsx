"use client";

import { useCallback, useEffect, useState } from "react";
import { DATA_MODE, type QrOrder, type QrStatus, canTransition } from "@/lib/qr";
import { useStore } from "@/store/AppStore";
import type { PaymentMethod } from "@/lib/types";

export function useOrderBoard() {
  const [orders, setOrders] = useState<QrOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const { createInvoice } = useStore();

  const refresh = useCallback(async () => {
    try {
      if (DATA_MODE === "demo") {
        const response = await fetch("/api/qr/orders", { cache: "no-store" });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Không tải được đơn QR.");
        setOrders(body.orders);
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

  const transition = useCallback(async (order: QrOrder, next: QrStatus, paymentMethod: PaymentMethod = order.paymentMethod ?? "cash") => {
    if (!canTransition(order.status, next) || busy) return;
    setBusy(order.id); setError("");
    try {
      if (DATA_MODE === "demo") {
        if (next === "served" && order.source !== "pos") {
          await createInvoice({ items: order.items.map(i => ({ ...i })), discount: 0, method: paymentMethod, table: order.table });
        }
      }
      const response = await fetch("/api/qr/orders", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order.id, status: next, ...(next === "served" ? { paymentMethod } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Không cập nhật được đơn.");
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Không thể xử lý đơn."); }
    finally { setBusy(null); }
  }, [busy, createInvoice, refresh]);

  return { orders, loading, busy, error, refresh, transition };
}
