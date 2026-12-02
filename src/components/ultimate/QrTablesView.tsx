"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy, ExternalLink, QrCode, ScanLine, Smartphone, Check } from "lucide-react";
import { QR_TABLES, DATA_MODE, tableLabel } from "@/lib/qr";
import { useOrderBoard } from "./OrderBoard";
import { QRCodeSVG } from "qrcode.react";

export function QrTablesView() {
  const { orders } = useOrderBoard();
  const [selected, setSelected] = useState(QR_TABLES[0]);
  const [origin, setOrigin] = useState("http://localhost:3000");
  const [copied, setCopied] = useState(false);
  const [customOrigin, setCustomOrigin] = useState("");
  useEffect(() => {
    const currentOrigin = window.location.origin;
    setOrigin(currentOrigin);
    const publicUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
    if (publicUrl && /^https?:\/\/[^/\s]+$/i.test(publicUrl)) {
      setCustomOrigin(publicUrl);
      return;
    }
    const isLocalHost = /^https?:\/\/(?:localhost|127\.0\.0\.1)(:\d+)?$/i.test(currentOrigin);
    if (!isLocalHost) return;
    void fetch("/api/qr/network", { cache: "no-store" }).then(async r => {
      const body = await r.json();
      if (!r.ok || !Array.isArray(body.hosts) || body.hosts.length === 0) return;
      if (typeof body.publicUrl === "string" && /^https?:\/\/[^/\s]+$/i.test(body.publicUrl)) {
        setCustomOrigin(body.publicUrl);
        return;
      }
      setCustomOrigin(`${body.protocol || "http"}://${body.hosts[0]}${body.port ? `:${body.port}` : ""}`);
    }).catch(() => {});
  }, []);
  const baseUrl = customOrigin.trim().replace(/\/$/, "") || origin;
  const validBase = /^https?:\/\/[^/\s]+$/i.test(baseUrl);
  const url = `${validBase ? baseUrl : origin}/dat-mon/${selected}`;
  return <div className="ultimate-page">
    <div className="u-heading"><div><span className="u-eyebrow">SMART ORDERING / QUẢN LÝ BÀN</span><h1>Đặt món bằng mã QR <span>✦</span></h1><p>Khách quét QR, chọn món trên điện thoại. Đơn mới xuất hiện tại màn hình pha chế.</p></div><Link className="u-btn u-btn-dark" href="/pha-che"><ScanLine size={17}/>Mở màn hình pha chế</Link></div>
    <div className="u-panel u-notice"><QrCode size={19}/><div><strong>Chế độ {DATA_MODE === "demo" ? "DEMO" : "MYSQL"}</strong> — {DATA_MODE === "demo" ? "Đơn QR đồng bộ qua máy chủ trong mạng LAN; dữ liệu được giữ đến khi khởi động lại máy chủ." : "Đơn hàng dùng MySQL và đồng bộ giữa các thiết bị cùng truy cập website."}</div></div>
    <div className="u-qr-layout">
      <section className="u-panel u-padding"><div className="u-panel-heading"><div><span className="u-eyebrow">SƠ ĐỒ KHÔNG GIAN</span><h2>12 bàn phục vụ</h2></div><span className="u-small">Chọn bàn để xem QR</span></div><div className="u-table-grid">{QR_TABLES.map((table, index) => { const active = orders.some(o => o.table === table && !["served", "cancelled"].includes(o.status)); return <button key={table} type="button" onClick={() => setSelected(table)} className={`u-table ${table === selected ? "selected" : ""}`}><span className="u-table-icon">{index % 4 === 0 ? "☕" : "◻"}</span><strong>{tableLabel(table)}</strong><small className={active ? "u-table-busy" : ""}>{active ? "Đang có đơn" : "Sẵn sàng"}</small></button>; })}</div></section>
      <aside className="u-panel u-qr-preview"><span className="u-eyebrow">MÃ ĐẶT MÓN CỦA BÀN</span><h2>{tableLabel(selected)}</h2><div className="u-qr-code"><QRCodeSVG value={url} size={212} level="M" includeMargin title={`Mã đặt món ${tableLabel(selected)}`}/></div><p>Hướng camera điện thoại vào mã để mở thực đơn.</p><label className="u-url-label" htmlFor="qr-origin">Địa chỉ công khai hoặc IP LAN</label><input id="qr-origin" className="u-origin-input" value={customOrigin} onChange={e => setCustomOrigin(e.target.value)} placeholder={origin} /><div className="u-url">{url}</div><button className="u-btn u-btn-dark" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { window.prompt("Sao chép đường dẫn này:", url); } }}>{copied ? <Check size={17}/> : <Copy size={17}/>} {copied ? "Đã sao chép" : "Sao chép đường dẫn"}</button><Link href={`/dat-mon/${selected}`} target="_blank" className="u-ghost-link">Xem giao diện khách hàng <ExternalLink size={15}/></Link><div className="u-tip"><Smartphone size={16}/>Khách ngoài mạng phải quét địa chỉ HTTPS công khai, không dùng localhost hay IP LAN.</div></aside>
    </div>
  </div>;
}
