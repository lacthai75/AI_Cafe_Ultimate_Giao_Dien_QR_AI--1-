import { formatDateTime, formatVND } from "@/lib/format";
import { PAYMENT_LABEL, type Invoice } from "@/lib/types";

interface Props {
  invoice: Invoice;
  customerName?: string;
  shopName?: string;
}

/** Hoá đơn khổ 80mm. Khi bấm in, chỉ phần .receipt-print được in ra. */
export function ReceiptPreview({ invoice, customerName, shopName = "CAFÉ MANAGER" }: Props) {
  return (
    <div className="receipt receipt-print">
      <h3>{shopName}</h3>
      <div className="rc-center">Hoá đơn bán lẻ</div>
      <hr />
      <div>Số: {invoice.code}</div>
      <div>Ngày: {formatDateTime(invoice.createdAt)}</div>
      <div>Thu ngân: {invoice.cashier}</div>
      <div>{invoice.table}</div>
      {customerName && <div>Khách: {customerName}</div>}
      <hr />
      {invoice.items.map((it) => (
        <div key={it.productId} style={{ marginBottom: 4 }}>
          <div>{it.name}</div>
          <div className="rc-row">
            <span>
              {it.qty} x {formatVND(it.price)}
            </span>
            <span>{formatVND(it.qty * it.price)}</span>
          </div>
        </div>
      ))}
      <hr />
      <div className="rc-row">
        <span>Tạm tính</span>
        <span>{formatVND(invoice.subtotal)}</span>
      </div>
      {invoice.discount > 0 && (
        <div className="rc-row">
          <span>Giảm giá</span>
          <span>-{formatVND(invoice.discount)}</span>
        </div>
      )}
      <div className="rc-row" style={{ fontWeight: 700, fontSize: 15 }}>
        <span>TỔNG</span>
        <span>{formatVND(invoice.total)}</span>
      </div>
      <div className="rc-row">
        <span>Thanh toán</span>
        <span>{PAYMENT_LABEL[invoice.method]}</span>
      </div>
      <hr />
      <div className="rc-center">Cảm ơn quý khách. Hẹn gặp lại!</div>
    </div>
  );
}
