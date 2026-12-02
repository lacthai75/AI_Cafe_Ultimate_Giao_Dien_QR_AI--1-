"use client";

import { Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { Field, NumberInput } from "@/components/ui";
import { formatVND } from "@/lib/format";
import type { Customer, InvoiceItem } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  items: InvoiceItem[];
  customers: Customer[];
  customerId: string;
  discount: number;
  table: string;
  onQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onCustomer: (id: string) => void;
  onDiscount: (v: number) => void;
  onTable: (v: string) => void;
  onClear: () => void;
  onCheckout: () => void;
}

export function CartPanel(p: Props) {
  const subtotal = p.items.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = Math.min(p.discount, subtotal);
  const total = subtotal - discount;

  return (
    <aside className={`card cart${p.open ? " open" : ""}`}>
      <div className="card-title" style={{ padding: "16px 18px 0" }}>
        <span>
          <ShoppingCart size={16} style={{ verticalAlign: -3 }} /> Đơn hiện tại
        </span>
        <span style={{ display: "flex", gap: 6 }}>
          {p.items.length > 0 && (
            <button className="btn btn-sm btn-danger" onClick={p.onClear}>
              Xoá hết
            </button>
          )}
          <button className="btn btn-sm btn-icon cart-close" onClick={p.onClose} aria-label="Đóng giỏ">
            <X size={14} />
          </button>
        </span>
      </div>

      <div style={{ padding: "0 18px" }} className="form-row">
        <Field label="Bàn / Hình thức">
          <select className="select" value={p.table} onChange={(e) => p.onTable(e.target.value)}>
            <option value="Mang đi">Mang đi</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={`ban-${String(i + 1).padStart(2, "0")}`}>Bàn {i + 1}</option>
            ))}
          </select>
        </Field>
        <Field label="Khách hàng">
          <select className="select" value={p.customerId} onChange={(e) => p.onCustomer(e.target.value)}>
            <option value="">Khách lẻ</option>
            {p.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="cart-items">
        {p.items.length === 0 && <div className="empty">Chọn món ở bên trái để thêm vào đơn.</div>}
        {p.items.map((it) => (
          <div className="cart-line" key={it.productId}>
            <div className="cart-line-info">
              <div className="strong">{it.name}</div>
              <div className="muted">{formatVND(it.price)}</div>
            </div>
            <div className="qty">
              <button onClick={() => p.onQty(it.productId, -1)} aria-label="Giảm">
                <Minus size={13} />
              </button>
              <span className="strong" style={{ minWidth: 18, textAlign: "center" }}>{it.qty}</span>
              <button onClick={() => p.onQty(it.productId, 1)} aria-label="Tăng">
                <Plus size={13} />
              </button>
            </div>
            <div className="strong" style={{ width: 82, textAlign: "right" }}>{formatVND(it.price * it.qty)}</div>
            <button className="btn btn-sm btn-icon btn-danger" onClick={() => p.onRemove(it.productId)} aria-label="Xoá món">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      <div className="cart-sum">
        <div className="sum-row">
          <span className="muted">Tạm tính</span>
          <span>{formatVND(subtotal)}</span>
        </div>
        <div className="sum-row" style={{ alignItems: "center" }}>
          <span className="muted">Giảm giá (đ)</span>
          <div style={{ width: 130 }}>
            <NumberInput value={p.discount} onChange={p.onDiscount} step={1000} />
          </div>
        </div>
        <div className="sum-row">
          <span className="strong">Tổng cộng</span>
          <span className="sum-total">{formatVND(total)}</span>
        </div>
        <button className="btn btn-primary btn-block" disabled={p.items.length === 0} onClick={p.onCheckout}>
          Thanh toán
        </button>
      </div>
    </aside>
  );
}
