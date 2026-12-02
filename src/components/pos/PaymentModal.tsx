"use client";

import { useEffect, useState } from "react";
import { Banknote, CreditCard, Landmark, NotebookPen } from "lucide-react";
import { Modal, NumberInput } from "@/components/ui";
import { formatVND } from "@/lib/format";
import type { PaymentMethod } from "@/lib/types";

interface Props {
  total: number;
  hasCustomer: boolean;
  onClose: () => void;
  onConfirm: (method: PaymentMethod) => void | Promise<void>;
  busy?: boolean;
  error?: string;
}

const METHODS: { id: PaymentMethod; label: string; icon: typeof Banknote }[] = [
  { id: "cash", label: "Tiền mặt", icon: Banknote },
  { id: "transfer", label: "Chuyển khoản", icon: Landmark },
  { id: "card", label: "Thẻ", icon: CreditCard },
  { id: "debt", label: "Ghi nợ", icon: NotebookPen },
];

export function PaymentModal({ total, hasCustomer, onClose, onConfirm, busy, error }: Props) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [received, setReceived] = useState(total);
  useEffect(() => setReceived(total), [total]);
  const change = received - total;
  const debtBlocked = method === "debt" && !hasCustomer;
  const cashShort = method === "cash" && received < total;

  return (
    <Modal
      title="Thanh toán"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Quay lại
          </button>
          <button className="btn btn-primary" disabled={busy || debtBlocked || cashShort || (process.env.NEXT_PUBLIC_DATA_MODE === "database" && (method === "card" || method === "transfer"))} onClick={() => onConfirm(method)}>
            {busy ? "Đang xử lý..." : "Xác nhận thanh toán"}
          </button>
        </>
      }
    >
      <div style={{ textAlign: "center", marginBottom: 16 }}>
        <div className="muted">Khách cần trả</div>
        <div style={{ fontSize: 32, fontWeight: 800, color: "var(--brand)" }}>{formatVND(total)}</div>
      </div>

      <div className="method-grid">
        {METHODS.map((m) => (
          <button key={m.id} className={`method${method === m.id ? " active" : ""}`} onClick={() => setMethod(m.id)}>
            <m.icon size={18} /> {m.label}
          </button>
        ))}
      </div>

      {method === "cash" && (
        <div className="field">
          <label>Tiền khách đưa</label>
          <NumberInput value={received} onChange={setReceived} step={1000} />
          <div className="quick-cash">
            {[total, 50000, 100000, 200000, 500000].map((v, i) => (
              <button key={i} className="chip" onClick={() => setReceived(v)}>
                {i === 0 ? "Đủ" : formatVND(v)}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 10 }} className={cashShort ? "error" : "strong"}>
            {cashShort ? `Còn thiếu ${formatVND(-change)}` : `Tiền thừa: ${formatVND(change)}`}
          </div>
        </div>
      )}
      {process.env.NEXT_PUBLIC_DATA_MODE === "database" && (method === "card" || method === "transfer") && <div className="error">Phương thức này chưa tích hợp xác thực thanh toán thực tế. Hãy chọn Tiền mặt hoặc Ghi nợ.</div>}
      {error && <div role="alert" className="error">{error}</div>}
      {debtBlocked && <div className="error">Ghi nợ cần chọn khách hàng trong đơn hiện tại.</div>}
    </Modal>
  );
}
