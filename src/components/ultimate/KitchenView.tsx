"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ChefHat, CheckCircle2, Clock3, RefreshCw, TimerReset, UtensilsCrossed, X } from "lucide-react";
import { statusLabel, tableLabel, DATA_MODE, type QrOrder, type QrStatus } from "@/lib/qr";
import { formatVND } from "@/lib/format";
import { useOrderBoard } from "./OrderBoard";

const COLUMNS: { status: QrStatus; title: string; sub: string; color: string }[] = [
  { status: "pending", title: "Đơn mới", sub: "Cần xác nhận", color: "#bf7a2b" },
  { status: "preparing", title: "Đang pha chế", sub: "Đang thực hiện", color: "#476eac" },
  { status: "ready", title: "Sẵn sàng", sub: "Chờ phục vụ", color: "#267c65" },
];
const actionLabels: Record<string, string> = { preparing: "Bắt đầu pha chế", ready: "Đã pha xong", served: "Đã phục vụ & thu tiền" };
function OrderCard({ order, busy, onMove }: { order: QrOrder; busy: boolean; onMove: (order: QrOrder, next: QrStatus) => void }) {
  const next = order.status === "pending" ? "preparing" : order.status === "preparing" ? "ready" : "served";
  return <article className="u-ticket"><header className="u-ticket-head"><div><span className="u-small">{order.code}</span><h3>{tableLabel(order.table)}</h3></div><span className="u-ticket-time"><Clock3 size={13}/>{new Date(order.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span></header><div className="u-ticket-items">{order.items.map(it => <div key={it.productId}><strong>{it.qty}×</strong><span>{it.name}</span></div>)}</div>{order.note && <p className="u-ticket-note">Ghi chú: {order.note}</p>}<div className="u-ticket-bottom"><strong>{formatVND(order.total)}</strong><button type="button" disabled={busy} className="u-action" onClick={() => onMove(order, next)}>{busy ? "Đang lưu..." : actionLabels[next]} <ArrowRight size={14}/></button></div><button className="u-cancel" disabled={busy} type="button" onClick={() => { if (window.confirm(`Hủy đơn ${order.code}?`)) onMove(order, "cancelled"); }}><X size={13}/> Hủy đơn</button></article>;
}
export function KitchenView() {
  const { orders, loading, busy, error, refresh, transition } = useOrderBoard();
  const [showRecent, setShowRecent] = useState(false);
  const stats = useMemo(() => ({ waiting: orders.filter(o => o.status === "pending").length, preparing: orders.filter(o => o.status === "preparing").length, ready: orders.filter(o => o.status === "ready").length }), [orders]);
  return <div className="ultimate-page"><div className="u-heading"><div><span className="u-eyebrow">KITCHEN DISPLAY SYSTEM</span><h1>Trạm pha chế <span>☕</span></h1><p>Tiếp nhận đơn QR, đổi trạng thái và hoàn tất đơn phục vụ.</p></div><button className="u-btn u-btn-outline" onClick={() => void refresh()}><RefreshCw size={17}/> Làm mới</button></div>
  <div className="u-panel u-notice"><TimerReset size={19}/><div><strong>Đồng bộ 3,5 giây/lần</strong> — {DATA_MODE === "database" ? "Dữ liệu dùng chung qua MySQL (polling, chưa dùng WebSocket)." : "Đơn demo đồng bộ giữa các tab trên cùng trình duyệt."} Khi bấm “Đã phục vụ”, hệ thống tạo hóa đơn tiền mặt và trừ kho; chưa có thanh toán QR thật.</div></div>
  {error && <div className="u-error" role="alert">{error}</div>}
  <div className="u-kitchen-stats"><div><span>Đang chờ</span><strong>{stats.waiting}</strong><ChefHat/></div><div><span>Đang pha chế</span><strong>{stats.preparing}</strong><UtensilsCrossed/></div><div><span>Đã hoàn tất</span><strong>{stats.ready}</strong><CheckCircle2/></div></div>
  <div className="u-kanban">{COLUMNS.map(col => { const arr = orders.filter(o => o.status === col.status).sort((a,b) => a.createdAt.localeCompare(b.createdAt)); return <section className="u-lane" key={col.status}><header><span className="u-lane-dot" style={{background:col.color}}/><div><h2>{col.title}</h2><small>{col.sub}</small></div><span className="u-count">{arr.length}</span></header><div className="u-lane-content">{arr.length ? arr.map(o => <OrderCard key={o.id} order={o} busy={busy===o.id} onMove={transition}/>) : <div className="u-lane-empty">{loading ? "Đang tải..." : "Không có đơn"}</div>}</div></section>; })}</div>
  <div className="u-recent"><button className="u-btn u-btn-outline" onClick={() => setShowRecent(!showRecent)}>{showRecent ? "Ẩn" : "Hiện"} đơn đã xử lý ({orders.filter(o => ["served", "cancelled"].includes(o.status)).length})</button>{showRecent && <div className="u-panel u-padding">{orders.filter(o => ["served", "cancelled"].includes(o.status)).slice(-15).reverse().map(o => <div className="u-recent-row" key={o.id}><span>{o.code} · {tableLabel(o.table)}</span><span>{statusLabel[o.status]}</span><strong>{formatVND(o.total)}</strong></div>)}</div>}</div>
  </div>;
}
