"use client";

import { useMemo, useState } from "react";
import { SearchBox } from "@/components/ui";
import { formatVND } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ProductArtwork } from "./ProductArtwork";

interface Props {
  products: Product[];
  onAdd: (p: Product) => void;
}

export function ProductGrid({ products, onAdd }: Props) {
  const [category, setCategory] = useState("Tất cả");
  const [query, setQuery] = useState("");
  const categories = useMemo(() => ["Tất cả", ...Array.from(new Set(products.map((p) => p.category)))], [products]);
  const visible = products.filter(
    (p) => (category === "Tất cả" || p.category === category) && p.name.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div>
      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Tìm món..." />
      </div>
      <div className="chip-row">
        {categories.map((c) => (
          <button key={c} className={`chip${category === c ? " active" : ""}`} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="product-grid">
        {visible.map((p) => (
          <button key={p.id} className={`product-card${p.active ? "" : " off"}`} disabled={!p.active} onClick={() => onAdd(p)}>
            <ProductArtwork product={p} />
            <span className="product-name">{p.name}</span>
            <span className="product-price">{p.active ? formatVND(p.price) : "Tạm hết"}</span>
          </button>
        ))}
      </div>
      {visible.length === 0 && <div className="empty">Không tìm thấy món nào.</div>}
    </div>
  );
}
