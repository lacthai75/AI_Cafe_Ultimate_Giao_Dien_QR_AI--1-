"use client";

import { useState } from "react";
import { ArrowRight, Clock3, RefreshCw, X } from "lucide-react";
import { statusLabel, tableLabel, type QrOrder, type QrStatus } from "@/lib/qr";
import { formatVND } from "@/lib/format";
import { useOrderBoard } from "./OrderBoard";

const COLUMNS: { status: QrStatus; title: string; color: string }[] = [
  { status: "pending", title: "Đơn chờ", color: "#bf7a2b" },
  { status: "preparing", title: "Đang làm", color: "#476eac" },
  { status: "ready", title: "Sẵn sàng", color: "#267c65" },
];
function OrderCard({ order, busy, onMove }: { order: QrOrder; busy: boolean; onMove: (order: QrOrder, next: QrStatus) => void }) {
  const next = order.status === "pending" ? "preparing" : order.status === "preparing" ? "ready" : "served";
  const actionLabel = next === "preparing" ? "Bắt đầu làm"
    : next === "ready" ? "Đã làm xong"
    : order.source === "pos" ? "Đã phục vụ" : "Phục vụ";
  return <article className="u-ticket"><header className="u-ticket-head"><div><h3>{tableLabel(order.table)}</h3><span className="u-small">{order.code}</span></div><span className="u-ticket-time"><Clock3 size={13}/>{new Date(order.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span></header><div className="u-ticket-items">{order.items.map(it => <div key={it.productId}><strong>{it.qty}×</strong><span>{it.name}</span></div>)}</div>{order.note && order.source !== "pos" && <p className="u-ticket-note">{order.note}</p>}<div className="u-ticket-bottom"><strong>{formatVND(order.total)}</strong><button type="button" disabled={busy} className="u-action" onClick={() => onMove(order, next)}>{busy ? "Đang lưu..." : actionLabel} <ArrowRight size={14}/></button></div><button className="u-cancel" disabled={busy} type="button" onClick={() => { if (window.confirm(`Hủy đơn ${order.code}?`)) onMove(order, "cancelled"); }}><X size={13}/> Hủy</button></article>;
}
export function KitchenView() {
  const { orders, loading, busy, error, refresh, transition } = useOrderBoard();
  const [showRecent, setShowRecent] = useState(false);
  return <div className="ultimate-page"><div className="u-heading u-kitchen-heading"><h1>Pha chế</h1><button className="u-btn u-btn-outline" onClick={() => void refresh()}><RefreshCw size={17}/> Làm mới</button></div>
  {error && <div className="u-error" role="alert">{error}</div>}
  <div className="u-kanban">{COLUMNS.map(col => { const arr = orders.filter(o => o.status === col.status).sort((a,b) => a.createdAt.localeCompare(b.createdAt)); return <section className="u-lane" key={col.status}><header><span className="u-lane-dot" style={{background:col.color}}/><h2>{col.title}</h2><span className="u-count">{arr.length}</span></header><div className="u-lane-content">{arr.length ? arr.map(o => <OrderCard key={o.id} order={o} busy={busy===o.id} onMove={transition}/>) : <div className="u-lane-empty">{loading ? "Đang tải..." : "Không có đơn"}</div>}</div></section>; })}</div>
  <div className="u-recent"><button className="u-btn u-btn-outline" onClick={() => setShowRecent(!showRecent)}>{showRecent ? "Ẩn" : "Hiện"} đơn đã xử lý ({orders.filter(o => ["served", "cancelled"].includes(o.status)).length})</button>{showRecent && <div className="u-panel u-padding">{orders.filter(o => ["served", "cancelled"].includes(o.status)).slice(-15).reverse().map(o => <div className="u-recent-row" key={o.id}><span>{o.code} · {tableLabel(o.table)}</span><span>{statusLabel[o.status]}</span><strong>{formatVND(o.total)}</strong></div>)}</div>}</div>
  </div>;
}
