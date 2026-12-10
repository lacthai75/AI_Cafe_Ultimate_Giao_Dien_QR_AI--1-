"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Coffee, Minus, Plus, Search, ShoppingBag, Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { formatVND } from "@/lib/format";
import { DATA_MODE, isValidTable, tableLabel, type QrCartLine } from "@/lib/qr";
import type { PaymentMethod, Product } from "@/lib/types";

function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLocaleLowerCase("vi");
}

export function GuestOrderView({ table }: { table: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<QrCartLine[]>([]);
  const [note, setNote] = useState("");
  const [activeCategory, setCategory] = useState("Tất cả");
  const [query, setQuery] = useState("");
  const [orderCode, setOrderCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const checkoutInFlight = useRef(false);
  const categories = useMemo(() => ["Tất cả", ...new Set(products.map(product => product.category))], [products]);
  const visibleProducts = useMemo(() => {
    const searchTerm = normalizeSearch(query.trim());
    return products.filter(product =>
      (activeCategory === "Tất cả" || product.category === activeCategory)
      && normalizeSearch(product.name).includes(searchTerm),
    );
  }, [activeCategory, products, query]);
  const total = useMemo(
    () => cart.reduce((sum, item) => sum + (products.find(product => product.id === item.productId)?.price ?? 0) * item.qty, 0),
    [cart, products],
  );
  const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => {
    if (!isValidTable(table)) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setLoadError("");
    void fetch(`/api/qr/menu?table=${encodeURIComponent(table)}`, { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Không tải được thực đơn.");
        if (!Array.isArray(result.products)) throw new Error("Dữ liệu thực đơn không hợp lệ.");
        if (active) setProducts(result.products);
      })
      .catch(error => {
        if (active) setLoadError(error instanceof Error ? error.message : "Không thể tải thực đơn.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [retryCount, table]);

  function changeQty(id: string, delta: number) {
    setCart(current => {
      const qty = (current.find(item => item.productId === id)?.qty ?? 0) + delta;
      const without = current.filter(item => item.productId !== id);
      return qty > 0 ? [...without, { productId: id, qty: Math.min(qty, 20) }] : without;
    });
  }

  async function checkout() {
    if (!cart.length || busy || checkoutInFlight.current || !isValidTable(table)) return;
    checkoutInFlight.current = true;
    setBusy(true);
    setCheckoutError("");
    try {
      const response = await fetch("/api/qr/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table, items: cart, note, paymentMethod }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Không gửi được đơn.");
      setOrderCode(result.order.code);
      setCart([]);
      setReviewOpen(false);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Có lỗi khi đặt món.");
    } finally {
      checkoutInFlight.current = false;
      setBusy(false);
    }
  }

  if (!isValidTable(table)) {
    return <div className="u-guest"><section className="u-guest-success"><h2>Mã bàn không hợp lệ</h2><p>Vui lòng quét mã QR tại bàn để đặt món.</p></section></div>;
  }

  if (orderCode) {
    return (
      <div className="u-guest">
        <div className="u-guest-success">
          <CheckCircle2 size={58} aria-hidden="true"/>
          <h1>Đặt món thành công!</h1>
          <p>Đơn <strong>{orderCode}</strong> của {tableLabel(table)} đã được chuyển đến quầy pha chế.</p>
          <p>Nhân viên sẽ xác nhận và phục vụ tại bàn. Phương thức thanh toán: <strong>{paymentMethod === "cash" ? "Tiền mặt" : paymentMethod === "transfer" ? "Chuyển khoản" : "Thẻ"}</strong>.</p>
          <button className="u-btn u-btn-dark" onClick={() => { setOrderCode(""); setNote(""); }}>Đặt thêm món</button>
        </div>
      </div>
    );
  }

  return (
    <div className="u-guest">
      <div className="u-guest-hero">
        <div className="u-guest-logo"><Coffee size={22} aria-hidden="true"/> AURA CAFÉ <span>· SMART ORDER</span></div>
        <span className="u-guest-pill">{tableLabel(table)}</span>
        <h1>Một ly ngon, <em>một ngày vui.</em></h1>
        <p>Chọn món yêu thích của bạn. Chúng mình sẽ mang đến tận bàn.</p>
      </div>
      <main className="u-guest-content">
        <div className="u-guest-sectiontitle">
          <span><Sparkles size={18} aria-hidden="true"/> Thực đơn đặc biệt</span>
          <small>{loading ? "Đang tải món..." : `${products.length} món`}</small>
        </div>
        <div className="u-guest-search">
          <Search size={18} aria-hidden="true"/>
          <label className="u-sr-only" htmlFor="guest-search">Tìm món trong thực đơn</label>
          <input
            id="guest-search"
            type="search"
            placeholder="Tìm món bạn yêu thích..."
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </div>
        <div className="u-guest-cats" aria-label="Lọc món theo loại">
          {categories.map(category => (
            <button
              key={category}
              type="button"
              className={activeCategory === category ? "active" : ""}
              aria-pressed={activeCategory === category}
              onClick={() => setCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
        {loadError ? (
          <div className="u-guest-state u-error" role="alert">
            <p>{loadError}</p>
            <button className="u-btn u-btn-outline" onClick={() => setRetryCount(count => count + 1)}>Thử tải lại</button>
          </div>
        ) : loading ? (
          <div className="u-guest-state" role="status" aria-live="polite">Đang tải thực đơn...</div>
        ) : products.length === 0 ? (
          <div className="u-guest-state">Thực đơn hiện chưa có món.</div>
        ) : visibleProducts.length === 0 ? (
          <div className="u-guest-state">Không tìm thấy món phù hợp. Hãy thử từ khóa khác.</div>
        ) : (
          <div className="u-guest-products">
            {visibleProducts.map(product => {
              const qty = cart.find(item => item.productId === product.id)?.qty ?? 0;
              return (
                <article className="u-guest-product" key={product.id}>
                  <div className="u-guest-emoji" aria-hidden="true">{product.emoji || "☕"}</div>
                  <div className="u-guest-prod-info">
                    <strong>{product.name}</strong>
                    <span>{product.category}</span>
                    <b>{formatVND(product.price)}</b>
                  </div>
                  <div className="u-guest-qty">
                    {qty > 0 && (
                      <>
                        <button type="button" onClick={() => changeQty(product.id, -1)} aria-label={`Giảm ${product.name}`}><Minus size={16}/></button>
                        <strong aria-live="polite">{qty}</strong>
                      </>
                    )}
                    <button type="button" onClick={() => changeQty(product.id, 1)} aria-label={`Thêm ${product.name}`}><Plus size={18}/></button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <div className="u-guest-cartbar">
        <div className="u-guest-cartbar-summary" aria-live="polite">
          <span>{itemCount} món trong giỏ</span>
          <strong>{formatVND(total)}</strong>
        </div>
        <button
          className="u-btn u-btn-dark"
          type="button"
          disabled={!cart.length || loading || Boolean(loadError) || busy}
          onClick={() => { setCheckoutError(""); setReviewOpen(true); }}
        >
          <ShoppingBag size={18} aria-hidden="true"/> Xem giỏ hàng
        </button>
      </div>

      {reviewOpen && (
        <Modal title="Xem lại đơn hàng" onClose={() => { if (!busy) setReviewOpen(false); }}>
          <div className="u-guest-review">
            {cart.map(item => {
              const product = products.find(candidate => candidate.id === item.productId);
              if (!product) return null;
              return (
                <div className="u-guest-cartline" key={item.productId}>
                  <span>{item.qty} × {product.name}</span>
                  <b>{formatVND(item.qty * product.price)}</b>
                  <div className="u-guest-review-qty">
                    <button type="button" onClick={() => changeQty(product.id, -1)} aria-label={`Giảm ${product.name}`}><Minus size={15}/></button>
                    <button type="button" onClick={() => changeQty(product.id, 1)} aria-label={`Thêm ${product.name}`}><Plus size={15}/></button>
                  </div>
                </div>
              );
            })}
            <label htmlFor="guest-note">Ghi chú cho quầy pha chế</label>
            <textarea
              id="guest-note"
              maxLength={240}
              rows={3}
              placeholder="Ví dụ: ít đá, ít đường..."
              value={note}
              onChange={event => setNote(event.target.value)}
            />
            {checkoutError && <div className="u-error" role="alert">{checkoutError}</div>}
            <div className="u-guest-total"><span>Tổng cộng</span><strong>{formatVND(total)}</strong></div>
            <div className="u-guest-payment">
              <span>Phương thức thanh toán</span>
              <div className="u-guest-payment-options" role="radiogroup" aria-label="Phương thức thanh toán">
                {([
                  { id: "cash", label: "Tiền mặt" },
                  { id: "transfer", label: "Chuyển khoản" },
                  { id: "card", label: "Thẻ" },
                ] as { id: PaymentMethod; label: string }[]).map(method => (
                  <button
                    key={method.id}
                    type="button"
                    role="radio"
                    aria-checked={paymentMethod === method.id}
                    className={paymentMethod === method.id ? "active" : ""}
                    onClick={() => setPaymentMethod(method.id)}
                  >
                    {method.label}
                  </button>
                ))}
              </div>
              {DATA_MODE === "database" && paymentMethod !== "cash" && (
                <small>Phương thức này cần nhân viên đối chiếu khi nhận thanh toán. Hệ thống chưa tích hợp xác thực trực tuyến.</small>
              )}
            </div>
            <p className="u-guest-footnote">
              Thanh toán được ghi nhận khi nhân viên xác nhận hoàn thành đơn · {DATA_MODE === "demo" ? "Demo trong cùng trình duyệt" : "Đồng bộ MySQL"}
            </p>
          </div>
          <div className="u-guest-review-footer">
            <button className="u-btn u-btn-outline" type="button" disabled={busy} onClick={() => setReviewOpen(false)}>Tiếp tục chọn món</button>
            <button className="u-btn u-btn-dark" type="button" disabled={!cart.length || busy} aria-busy={busy} onClick={() => void checkout()}>
              {busy ? "Đang gửi đơn..." : "Xác nhận gửi đơn"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
