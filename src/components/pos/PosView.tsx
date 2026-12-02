"use client";

import { useEffect, useState } from "react";
import { Printer, ShoppingCart } from "lucide-react";
import { Modal, PageHeader } from "@/components/ui";
import type { Invoice, InvoiceItem, PaymentMethod, Product } from "@/lib/types";
import { useStore } from "@/store/AppStore";
import { CartPanel } from "./CartPanel";
import { PaymentModal } from "./PaymentModal";
import { ProductGrid } from "./ProductGrid";
import { ReceiptPreview } from "./ReceiptPreview";

export function PosView() {
  const { data, createInvoice } = useStore();
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [discount, setDiscount] = useState(0);
  const [table, setTable] = useState("Mang đi");
  const [cartOpen, setCartOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [done, setDone] = useState<Invoice | null>(null);

  // Khi mở hoá đơn, đánh dấu <body> để CSS chỉ in phần biên lai.
  useEffect(() => {
    if (!done) return;
    document.body.classList.add("printing-receipt");
    return () => document.body.classList.remove("printing-receipt");
  }, [done]);

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const total = subtotal - Math.min(discount, subtotal);
  const count = items.reduce((s, i) => s + i.qty, 0);

  function add(p: Product) {
    setItems((prev) => {
      const found = prev.find((i) => i.productId === p.id);
      if (found) return prev.map((i) => (i.productId === p.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { productId: p.id, name: p.name, price: p.price, qty: 1 }];
    });
  }

  function changeQty(productId: string, delta: number) {
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0),
    );
  }

  function reset() {
    setItems([]);
    setCustomerId("");
    setDiscount(0);
    setTable("Mang đi");
  }

  async function confirm(method: PaymentMethod) {
    if (busy) return;
    if (!items.length) {
      setPaymentError("Giỏ hàng trống. Hãy chọn ít nhất một món.");
      return;
    }
    setBusy(true);
    setPaymentError("");
    try {
      const invoice = await createInvoice({ items, customerId: customerId || undefined, discount, method, table });
      await fetch("/api/qr/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: "pos", table, items: items.map(i => ({ productId: i.productId, qty: i.qty })), invoiceCode: invoice.code }),
      }).then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Không chuyển được đơn sang pha chế.");
      });
      setPaying(false);
      setCartOpen(false);
      setDone(invoice);
      reset();
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : "Không thể tạo đơn.");
    } finally {
      setBusy(false);
    }
  }

  const customerName = data.customers.find((c) => c.id === done?.customerId)?.name;

  return (
    <>
      <PageHeader title="Bán hàng" description="Chọn món, tạo hoá đơn, thanh toán và in biên lai." />
      <div className="pos">
        <ProductGrid products={data.products} onAdd={add} />
        <CartPanel
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          items={items}
          customers={data.customers}
          customerId={customerId}
          discount={discount}
          table={table}
          onQty={changeQty}
          onRemove={(id) => setItems((prev) => prev.filter((i) => i.productId !== id))}
          onCustomer={setCustomerId}
          onDiscount={setDiscount}
          onTable={setTable}
          onClear={reset}
          onCheckout={() => setPaying(true)}
        />
      </div>

      <button className="btn btn-primary cart-fab" onClick={() => setCartOpen(true)}>
        <ShoppingCart size={18} /> {count} món · {new Intl.NumberFormat("vi-VN").format(total)}đ
      </button>

      {paying && (
        <PaymentModal total={total} hasCustomer={Boolean(customerId)} busy={busy} error={paymentError} onClose={() => { if (!busy) setPaying(false); }} onConfirm={confirm} />
      )}

      {done && (
        <Modal
          title={done?.method === "debt" ? "Đã tạo hóa đơn ghi nợ" : "Đã ghi nhận thanh toán"}
          onClose={() => setDone(null)}
          footer={
            <>
              <button className="btn" onClick={() => setDone(null)}>
                Đóng
              </button>
              <button className="btn btn-primary" onClick={() => window.print()}>
                <Printer size={16} /> In hoá đơn
              </button>
            </>
          }
        >
          <ReceiptPreview invoice={done} customerName={customerName} />
        </Modal>
      )}
    </>
  );
}
