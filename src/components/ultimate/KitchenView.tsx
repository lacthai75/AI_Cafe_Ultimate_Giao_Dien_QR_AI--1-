"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Clock3, RefreshCw, X } from "lucide-react";
import { statusLabel, tableLabel, type QrOrder, type QrStatus } from "@/lib/qr";
import { formatVND } from "@/lib/format";
import { useOrderBoard } from "./OrderBoard";

const COLUMNS: { status: QrStatus; title: string; color: string }[] = [
  { status: "pending", title: "Đơn chờ", color: "#b46f32" },
  { status: "preparing", title: "Đang làm", color: "#98704c" },
  { status: "ready", title: "Sẵn sàng", color: "#4b7757" },
];

function waitLabel(createdAt: string, now: number) {
  const createdTime = new Date(createdAt).getTime();
  if (!Number.isFinite(createdTime)) return "Không rõ thời gian";
  const minutes = Math.max(0, Math.floor((now - createdTime) / 60_000));
  if (minutes === 0) return "Vừa nhận";
  if (minutes < 60) return `Đã chờ ${minutes} phút`;
  return `Đã chờ ${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
}

function OrderCard({
  order,
  busy,
  now,
  onMove,
}: {
  order: QrOrder;
  busy: boolean;
  now: number;
  onMove: (order: QrOrder, next: QrStatus) => void;
}) {
  const next = order.status === "pending" ? "preparing" : order.status === "preparing" ? "ready" : "served";
  const actionLabel = next === "preparing" ? "Bắt đầu làm"
    : next === "ready" ? "Đã làm xong"
    : order.source === "pos" ? "Đã phục vụ" : "Phục vụ";
  const createdTime = new Date(order.createdAt).getTime();
  const isNew = order.status === "pending" && Number.isFinite(createdTime) && now >= createdTime && now - createdTime < 120_000;
  const waiting = waitLabel(order.createdAt, now);

  return (
    <article className={`u-ticket${isNew ? " u-ticket-new" : ""}`} aria-label={`${tableLabel(order.table)}, ${waiting}`}>
      <header className="u-ticket-head">
        <div>
          <h3>{tableLabel(order.table)}</h3>
          <span className="u-small">{order.code}</span>
        </div>
        <div className="u-ticket-time">
          {isNew && <span className="u-ticket-new-label">Mới</span>}
          <span><Clock3 size={15} aria-hidden="true"/>{new Date(order.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span>
          <strong>{waiting}</strong>
        </div>
      </header>
      <div className="u-ticket-items">
        {order.items.map(item => (
          <div key={item.productId}><strong>{item.qty}×</strong><span>{item.name}</span></div>
        ))}
      </div>
      {order.note && order.source !== "pos" && <p className="u-ticket-note">{order.note}</p>}
      <div className="u-ticket-bottom">
        <div className="u-ticket-payment">
          <strong>{formatVND(order.total)}</strong>
          {order.source !== "pos" && (
            <span>{order.paymentStatus === "paid" ? "Đã thanh toán" : `Thanh toán: ${order.paymentMethod === "transfer" ? "Chuyển khoản" : order.paymentMethod === "card" ? "Thẻ" : "Tiền mặt"}`}</span>
          )}
        </div>
        <button type="button" disabled={busy} className="u-action" onClick={() => onMove(order, next)}>
          {busy ? "Đang lưu..." : actionLabel} <ArrowRight size={17} aria-hidden="true"/>
        </button>
      </div>
      <button
        className="u-cancel"
        disabled={busy}
        type="button"
        onClick={() => { if (window.confirm(`Hủy đơn ${order.code}?`)) onMove(order, "cancelled"); }}
      >
        <X size={15} aria-hidden="true"/> Hủy đơn
      </button>
    </article>
  );
}

export function KitchenView() {
  const { orders, loading, busy, error, refresh, transition } = useOrderBoard();
  const [showRecent, setShowRecent] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="ultimate-page">
      <div className="u-heading u-kitchen-heading">
        <div>
          <span className="u-eyebrow">AURA CAFÉ / QUẦY PHA CHẾ</span>
          <h1>Pha chế</h1>
          <p>Đơn mới được đưa lên đầu danh sách. Theo dõi thời gian chờ để phục vụ kịp lúc.</p>
        </div>
        <button className="u-btn u-btn-outline" type="button" onClick={() => void refresh()}>
          <RefreshCw size={17} aria-hidden="true"/> Làm mới
        </button>
      </div>
      {error && <div className="u-error" role="alert">{error}</div>}
      {loading && orders.length === 0 && <div className="u-kitchen-loading" role="status">Đang tải đơn hàng...</div>}
      <div className="u-kanban">
        {COLUMNS.map(column => {
          const columnOrders = orders
            .filter(order => order.status === column.status)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          return (
            <section className="u-lane" key={column.status} aria-labelledby={`lane-${column.status}`}>
              <header>
                <span className="u-lane-dot" style={{ background: column.color }}/>
                <h2 id={`lane-${column.status}`}>{column.title}</h2>
                <span className="u-count" aria-label={`${columnOrders.length} đơn`}>{columnOrders.length}</span>
              </header>
              <div className="u-lane-content">
                {columnOrders.length ? columnOrders.map(order => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    busy={busy === order.id}
                    now={now}
                    onMove={transition}
                  />
                )) : !loading && <div className="u-lane-empty">Không có đơn trong mục này.</div>}
              </div>
            </section>
          );
        })}
      </div>
      <div className="u-recent">
        <button className="u-btn u-btn-outline" type="button" onClick={() => setShowRecent(!showRecent)} aria-expanded={showRecent}>
          {showRecent ? "Ẩn" : "Hiện"} đơn đã xử lý ({orders.filter(order => ["served", "cancelled"].includes(order.status)).length})
        </button>
        {showRecent && (
          <div className="u-panel u-padding">
            {orders.filter(order => ["served", "cancelled"].includes(order.status)).slice(-15).reverse().map(order => (
              <div className="u-recent-row" key={order.id}>
                <span>{order.code} · {tableLabel(order.table)}</span>
                <span>{statusLabel[order.status]}</span>
                <strong>{formatVND(order.total)}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
