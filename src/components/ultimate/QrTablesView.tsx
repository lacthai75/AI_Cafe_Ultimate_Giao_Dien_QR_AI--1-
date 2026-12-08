"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Coffee, Copy, ExternalLink, Printer, ScanLine } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { isUsableQrOrigin, QR_TABLES, tableLabel } from "@/lib/qr";
import { useOrderBoard } from "./OrderBoard";

type NetworkHost = { name: string; address: string; url: string };
type NetworkResponse = {
  error?: unknown;
  hosts?: unknown;
  interfaces?: unknown;
  protocol?: unknown;
  port?: unknown;
  publicUrl?: unknown;
};

const isNetworkHost = (value: unknown): value is Omit<NetworkHost, "url"> =>
  typeof value === "object" && value !== null
  && "name" in value && typeof value.name === "string"
  && "address" in value && typeof value.address === "string";

export function QrTablesView() {
  const { orders, loading, error } = useOrderBoard();
  const [selected, setSelected] = useState(QR_TABLES[0]);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const [customOrigin, setCustomOrigin] = useState("");
  const [networkHosts, setNetworkHosts] = useState<NetworkHost[]>([]);
  const [selectedNetworkUrl, setSelectedNetworkUrl] = useState("");
  const [networkError, setNetworkError] = useState("");
  const [addressReady, setAddressReady] = useState(false);

  useEffect(() => {
    let active = true;
    const initializeQrOrigin = async () => {
      const currentOrigin = window.location.origin;
      setOrigin(currentOrigin);
      const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
      if (configuredUrl && isUsableQrOrigin(configuredUrl)) {
        setCustomOrigin(configuredUrl);
        setAddressReady(true);
        return;
      }
      if (isUsableQrOrigin(currentOrigin)) {
        setAddressReady(true);
        return;
      }

      try {
        const response = await fetch("/api/qr/network", { cache: "no-store" });
        const body = await response.json() as NetworkResponse;
        if (!response.ok) {
          throw new Error(typeof body.error === "string" ? body.error : "Không xác định được địa chỉ mạng cho mã QR.");
        }
        if (typeof body.publicUrl === "string" && isUsableQrOrigin(body.publicUrl)) {
          if (active) setCustomOrigin(body.publicUrl);
          return;
        }

        const interfaces = Array.isArray(body.interfaces)
          ? body.interfaces.filter(isNetworkHost)
          : Array.isArray(body.hosts)
            ? body.hosts.filter((host): host is string => typeof host === "string").map(address => ({ name: "Mạng LAN", address }))
            : [];
        const protocol = body.protocol === "https" ? "https" : "http";
        const port = typeof body.port === "string" && body.port ? `:${body.port}` : "";
        const hosts = interfaces
          .filter(host => !host.address.startsWith("169.254."))
          .map(host => ({ ...host, url: `${protocol}://${host.address}${port}` }));
        if (!active) return;
        setNetworkHosts(hosts);
        if (hosts.length === 0) {
          setNetworkError("Không tìm thấy IP LAN phù hợp. Hãy nhập IP LAN hoặc địa chỉ website bên dưới.");
          return;
        }
        setSelectedNetworkUrl(hosts[0].url);
        setCustomOrigin(hosts[0].url);
        setNetworkError("");
      } catch (fetchError) {
        if (active) {
          setNetworkError(fetchError instanceof Error ? fetchError.message : "Không xác định được địa chỉ mạng cho mã QR.");
        }
      } finally {
        if (active) setAddressReady(true);
      }
    };
    void initializeQrOrigin();
    return () => { active = false; };
  }, []);

  useEffect(() => () => { document.body.classList.remove("printing-qr"); }, []);

  const baseUrl = customOrigin.trim().replace(/\/$/, "") || origin;
  const qrReady = addressReady && isUsableQrOrigin(baseUrl);
  const tableUrl = (table: string) => qrReady ? `${baseUrl}/dat-mon/${table}` : "";
  const url = tableUrl(selected);
  const invalidOrigin = Boolean(customOrigin && !isUsableQrOrigin(customOrigin))
    || (addressReady && !customOrigin && !isUsableQrOrigin(origin));
  const printQrCodes = () => {
    if (!qrReady) return;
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
          <button className="u-btn u-btn-outline" type="button" onClick={printQrCodes} disabled={!qrReady}>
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
          <div className={`u-qr-code${qrReady ? "" : " u-qr-unavailable"}`}>
            {qrReady
              ? <QRCodeSVG value={url} size={212} level="M" includeMargin title={`Mã đặt món ${tableLabel(selected)}`}/>
              : <span role="status">{addressReady ? "Nhập IP LAN hoặc địa chỉ website để tạo mã QR." : "Đang tìm địa chỉ mạng..."}</span>}
          </div>
          <p>Hướng camera điện thoại vào mã để mở thực đơn.</p>
          {networkHosts.length > 0 && (
            <>
              <label className="u-url-label" htmlFor="qr-network-host">Chọn IP mạng Wi-Fi/LAN</label>
              <select
                id="qr-network-host"
                className="u-origin-input"
                value={selectedNetworkUrl}
                onChange={event => {
                  setSelectedNetworkUrl(event.target.value);
                  if (event.target.value) setCustomOrigin(event.target.value);
                }}
              >
                {networkHosts.map(host => (
                  <option key={host.url} value={host.url}>{host.name} — {host.address}</option>
                ))}
                <option value="">Tùy chỉnh địa chỉ bên dưới</option>
              </select>
            </>
          )}
          <label className="u-url-label" htmlFor="qr-origin">Địa chỉ công khai hoặc IP LAN</label>
          <input
            id="qr-origin"
            className="u-origin-input"
            value={customOrigin}
            onChange={event => {
              const nextOrigin = event.target.value;
              setCustomOrigin(nextOrigin);
              setSelectedNetworkUrl(networkHosts.find(host => host.url === nextOrigin.trim().replace(/\/$/, ""))?.url ?? "");
              setNetworkError("");
            }}
            placeholder={origin || "http://192.168.1.10:3000"}
            aria-invalid={invalidOrigin}
          />
          {invalidOrigin && <p className="u-qr-input-error" role="alert">Địa chỉ không hợp lệ hoặc đang trỏ tới localhost. Hãy nhập website hoặc IP LAN mà điện thoại truy cập được.</p>}
          <div className="u-url">{url}</div>
          <button
            className="u-btn u-btn-dark"
            type="button"
            disabled={!qrReady}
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
              {qrReady && <QRCodeSVG value={tableUrl(table)} size={150} level="M" includeMargin title={`Mã đặt món ${tableLabel(table)}`}/>}
              <p>Quét để xem thực đơn</p>
            </article>
          ))}
        </div>
        <footer className="u-qr-print-footer">Cảm ơn bạn đã ghé AURA CAFÉ</footer>
      </section>
    </div>
  );
}
