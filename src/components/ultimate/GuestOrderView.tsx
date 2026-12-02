"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Coffee, Minus, Plus, ShoppingBag, Sparkles } from "lucide-react";
import { buildSeed } from "@/lib/seed";
import { formatVND } from "@/lib/format";
import { DATA_MODE, isValidTable, makeDemoOrder, readDemoOrders, saveDemoOrders, snapshotLines, checkQrStock, tableLabel, type QrCartLine } from "@/lib/qr";
import type { Product, Data } from "@/lib/types";

function localData(): Data {
  try {
    const raw = localStorage.getItem("cafe-manager:data:v1");
    return raw ? JSON.parse(raw) as Data : buildSeed();
  } catch { return buildSeed(); }
}
function localProducts(): Product[] { return localData().products.filter(p => p.active); }
export function GuestOrderView({ table }: { table: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<QrCartLine[]>([]);
  const [note, setNote] = useState("");
  const [activeCategory, setCategory] = useState("Tất cả");
  const [orderCode, setOrderCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const categories = ["Tất cả", ...new Set(products.map(p => p.category))];
  const total = useMemo(() => cart.reduce((sum, it) => sum + (products.find(p => p.id === it.productId)?.price ?? 0) * it.qty, 0), [cart, products]);
  useEffect(() => {
    if (!isValidTable(table)) return;
    if (DATA_MODE === "demo") { setProducts(localProducts()); return; }
    void fetch(`/api/qr/menu?table=${encodeURIComponent(table)}`, { cache: "no-store" }).then(async r => {
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Không tải được thực đơn.");
      setProducts(j.products);
    }).catch(e => setError(e instanceof Error ? e.message : "Không thể tải thực đơn."));
  }, [table]);
  function changeQty(id: string, delta: number) {
    setCart(old => {
      const qty = (old.find(i => i.productId === id)?.qty ?? 0) + delta;
      const without = old.filter(i => i.productId !== id);
      return qty > 0 ? [...without, { productId: id, qty: Math.min(qty, 20) }] : without;
    });
  }
  async function checkout() {
    if (!cart.length || busy || !isValidTable(table)) return;
    setBusy(true); setError("");
    try {
      let code: string;
      if (DATA_MODE === "demo") {
        const local = localData();
        const items = snapshotLines(local.products, cart);
        const missing = checkQrStock(local, readDemoOrders(), items);
        if (missing.length) throw new Error(`Không đủ nguyên liệu: ${missing.join(", ")}.`);
        const result = makeDemoOrder(table, items, note);
        saveDemoOrders([...readDemoOrders(), result]); code = result.code;
      } else {
        const response = await fetch("/api/qr/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ table, items: cart, note }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Không gửi được đơn.");
        code = result.order.code;
      }
      setOrderCode(code); setCart([]);
    } catch (e) { setError(e instanceof Error ? e.message : "Có lỗi khi đặt món."); }
    finally { setBusy(false); }
  }
  if (!isValidTable(table)) return <div className="u-guest"><section className="u-guest-success"><h2>Mã bàn không hợp lệ</h2><p>Vui lòng quét mã QR tại bàn để đặt món.</p></section></div>;
  if (orderCode) return <div className="u-guest"><div className="u-guest-success"><CheckCircle2 size={58} color="#1b8468"/><h1>Đặt món thành công!</h1><p>Đơn <strong>{orderCode}</strong> của {tableLabel(table)} đã được chuyển đến quầy pha chế.</p><p>Nhân viên sẽ xác nhận và phục vụ tại bàn. Thanh toán tại quầy khi nhận món.</p><button className="u-btn u-btn-dark" onClick={() => { setOrderCode(""); setNote(""); }}>Đặt thêm món</button></div></div>;
  return <div className="u-guest"><div className="u-guest-hero"><div className="u-guest-logo"><Coffee size={22}/> AURA CAFÉ <span>· SMART ORDER</span></div><span className="u-guest-pill">{tableLabel(table)}</span><h1>Một ly ngon, <em>một ngày vui.</em></h1><p>Chọn món yêu thích của bạn. Chúng mình sẽ mang đến tận bàn.</p></div><div className="u-guest-content"><div className="u-guest-sectiontitle"><span><Sparkles size={18}/> Thực đơn đặc biệt</span><small>{products.length} món</small></div><div className="u-guest-cats">{categories.map(cat => <button key={cat} type="button" className={activeCategory === cat ? "active" : ""} onClick={() => setCategory(cat)}>{cat}</button>)}</div><div className="u-guest-products">{products.filter(p => activeCategory === "Tất cả" || p.category === activeCategory).map(p => { const qty = cart.find(it => it.productId === p.id)?.qty ?? 0; return <div className="u-guest-product" key={p.id}><div className="u-guest-emoji">{p.emoji || "☕"}</div><div className="u-guest-prod-info"><strong>{p.name}</strong><span>{p.category}</span><b>{formatVND(p.price)}</b></div><div className="u-guest-qty">{qty > 0 && <><button onClick={() => changeQty(p.id, -1)} aria-label={`Giảm ${p.name}`}><Minus size={15}/></button><strong>{qty}</strong></>}<button onClick={() => changeQty(p.id, 1)} aria-label={`Thêm ${p.name}`}><Plus size={17}/></button></div></div>; })}</div><div className="u-guest-order"><h2><ShoppingBag size={19}/> Giỏ hàng của bạn</h2>{!cart.length ? <p className="u-empty-cart">Bạn chưa chọn món nào.</p> : cart.map(it => { const p = products.find(p => p.id === it.productId); return p && <div className="u-guest-cartline" key={it.productId}><span>{it.qty} × {p.name}</span><b>{formatVND(it.qty * p.price)}</b></div>; })}<label htmlFor="guest-note">Ghi chú cho quầy pha chế</label><textarea id="guest-note" maxLength={240} rows={2} placeholder="Ví dụ: ít đá, ít đường..." value={note} onChange={e => setNote(e.target.value)}/>{error && <div className="u-error" role="alert">{error}</div>}<div className="u-guest-total"><span>Tổng cộng</span><strong>{formatVND(total)}</strong></div><button className="u-btn u-btn-dark u-guest-submit" disabled={!cart.length || busy} onClick={() => void checkout()}>{busy ? "Đang gửi..." : `Gửi đơn · ${formatVND(total)}`}</button><p className="u-guest-footnote">Chỉ đặt món, chưa thanh toán trực tuyến · {DATA_MODE === "demo" ? "Demo trong cùng trình duyệt" : "Đồng bộ MySQL"}</p></div></div></div>;
}
