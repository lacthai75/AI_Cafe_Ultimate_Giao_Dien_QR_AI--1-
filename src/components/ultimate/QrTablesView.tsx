"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Coffee, Copy, ExternalLink, Printer, ScanLine } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { QR_TABLES, tableLabel } from "@/lib/qr";
import { useOrderBoard } from "./OrderBoard";

export function QrTablesView() {
  const { orders, loading, error } = useOrderBoard();
  const [selected, setSelected] = useState(QR_TABLES[0]);
  const [origin, setOrigin] = useState("http://localhost:3000");
  const [copied, setCopied] = useState(false);
  const [customOrigin, setCustomOrigin] = useState("");
  const [networkError, setNetworkError] = useState("");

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
    void fetch("/api/qr/network", { cache: "no-store" }).then(async response => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Không xác định được địa chỉ mạng cho mã QR.");
      if (!Array.isArray(body.hosts) || body.hosts.length === 0) {
        setNetworkError("Không tìm thấy địa chỉ mạng nội bộ. Hãy nhập địa chỉ công khai hoặc IP LAN bên dưới.");
        return;
      }
      if (typeof body.publicUrl === "string" && /^https?:\/\/[^/\s]+$/i.test(body.publicUrl)) {
        setCustomOrigin(body.publicUrl);
        return;
      }
      setCustomOrigin(`${body.protocol || "http"}://${body.hosts[0]}${body.port ? `:${body.port}` : ""}`);
      setNetworkError("");
    }).catch(fetchError => {
      setNetworkError(fetchError instanceof Error ? fetchError.message : "Không xác định được địa chỉ mạng cho mã QR.");
    });
  }, []);

  useEffect(() => () => { document.body.classList.remove("printing-qr"); }, []);

  const baseUrl = customOrigin.trim().replace(/\/$/, "") || origin;
  const validBase = /^https?:\/\/[^/\s]+$/i.test(baseUrl);
  const tableUrl = (table: string) => `${validBase ? baseUrl : origin}/dat-mon/${table}`;
  const url = tableUrl(selected);
  const printQrCodes = () => {
    const clearPrintClass = () => document.body.classList.remove("printing-qr");
    document.body.classList.add("printing-qr");
    window.addEventListener("afterprint", clearPrintClass, { once: true });
    window.print();
  };

  return (
    <div className="ultimate-page qr-page">
      <div className="u-heading">
        <div>
          <span className="u-eyebrow">SMART ORDERING / QUẢN LÝ BÀN</span>
          <h1>Đặt món bằng mã QR <span>✦</span></h1>
          <p>Khách quét QR, chọn món trên điện thoại. Đơn mới xuất hiện tại màn hình pha chế.</p>
        </div>
        <div className="u-qr-actions">
          <button className="u-btn u-btn-outline" type="button" onClick={printQrCodes}>
            <Printer size={17} aria-hidden="true"/> In 12 mã QR · A4
          </button>
          <Link className="u-btn u-btn-dark" href="/pha-che"><ScanLine size={17} aria-hidden="true"/> Mở màn hình pha chế</Link>
        </div>
      </div>
      {(error || networkError) && (
        <div className="u-error" role="alert">{error || networkError}</div>
      )}
      {loading && <div className="u-qr-loading" role="status">Đang tải trạng thái bàn...</div>}
      <div className="u-qr-layout">
        <section className="u-panel u-padding">
          <div className="u-panel-heading">
            <div><span className="u-eyebrow">SƠ ĐỒ KHÔNG GIAN</span><h2>12 bàn phục vụ</h2></div>
            <span className="u-small">Chọn bàn để xem QR</span>
          </div>
          <div className="u-table-grid" aria-label="Danh sách 12 bàn">
            {QR_TABLES.map(table => {
              const active = orders.some(order => order.table === table && !["served", "cancelled"].includes(order.status));
              const isSelected = table === selected;
              return (
                <button
                  key={table}
                  type="button"
                  onClick={() => setSelected(table)}
                  className={`u-table${isSelected ? " selected" : ""}`}
                  aria-pressed={isSelected}
                >
                  <span className="u-table-icon"><Coffee size={25} strokeWidth={2} aria-hidden="true"/></span>
                  <strong>{tableLabel(table)}</strong>
                  <small className={active ? "u-table-busy" : ""}>{active ? "Đang có đơn" : "Sẵn sàng"}</small>
                </button>
              );
            })}
          </div>
        </section>
        <aside className="u-panel u-qr-preview">
          <span className="u-eyebrow">MÃ ĐẶT MÓN CỦA BÀN</span>
          <h2>{tableLabel(selected)}</h2>
          <div className="u-qr-code"><QRCodeSVG value={url} size={212} level="M" includeMargin title={`Mã đặt món ${tableLabel(selected)}`}/></div>
          <p>Hướng camera điện thoại vào mã để mở thực đơn.</p>
          <label className="u-url-label" htmlFor="qr-origin">Địa chỉ công khai hoặc IP LAN</label>
          <input
            id="qr-origin"
            className="u-origin-input"
            value={customOrigin}
            onChange={event => { setCustomOrigin(event.target.value); setNetworkError(""); }}
            placeholder={origin}
            aria-invalid={Boolean(customOrigin && !validBase)}
          />
          {customOrigin && !validBase && <p className="u-qr-input-error" role="alert">Nhập địa chỉ hợp lệ, ví dụ: https://quancafe.vn hoặc http://192.168.1.10:3000</p>}
          <div className="u-url">{url}</div>
          <button
            className="u-btn u-btn-dark"
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1800);
              } catch {
                window.prompt("Sao chép đường dẫn này:", url);
              }
            }}
          >
            {copied ? <Check size={17} aria-hidden="true"/> : <Copy size={17} aria-hidden="true"/>}
            {copied ? "Đã sao chép" : "Sao chép đường dẫn"}
          </button>
          <Link href={`/dat-mon/${selected}`} target="_blank" className="u-ghost-link">
            Xem giao diện khách hàng <ExternalLink size={15} aria-hidden="true"/>
          </Link>
        </aside>
      </div>
      <section className="u-qr-print" aria-label="Bản in mã QR cho 12 bàn">
        <header className="u-qr-print-header">
          <span>AURA CAFÉ</span>
          <h1>MÃ QR ĐẶT MÓN TẠI BÀN</h1>
        </header>
        <div className="u-qr-print-grid">
          {QR_TABLES.map(table => (
            <article className="u-qr-print-card" key={table}>
              <h2>{tableLabel(table)}</h2>
              <QRCodeSVG value={tableUrl(table)} size={150} level="M" includeMargin title={`Mã đặt món ${tableLabel(table)}`}/>
              <p>Quét để xem thực đơn</p>
            </article>
          ))}
        </div>
        <footer className="u-qr-print-footer">Cảm ơn bạn đã ghé AURA CAFÉ</footer>
      </section>
    </div>
  );
}
