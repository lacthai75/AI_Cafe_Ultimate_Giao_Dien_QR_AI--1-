"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge, DataTable, PageHeader, SearchBox, type Column } from "@/components/ui";
import { formatVND } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useStore } from "@/store/AppStore";
import { ProductForm } from "./ProductForm";

export function MenuView() {
  const { data, upsert, remove } = useStore();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  const categories = useMemo(() => Array.from(new Set(data.products.map((p) => p.category))), [data.products]);
  const rows = data.products.filter(
    (p) => (category === "Tất cả" || p.category === category) && p.name.toLowerCase().includes(query.toLowerCase()),
  );

  function cost(p: Product): number {
    return p.recipe.reduce((s, r) => s + r.qty * (data.ingredients.find((i) => i.id === r.ingredientId)?.cost ?? 0), 0);
  }

  const columns: Column<Product>[] = [
    { header: "Món", render: (p) => <span><span style={{ marginRight: 8 }}>{p.emoji}</span><span className="strong">{p.name}</span></span> },
    { header: "Nhóm", render: (p) => p.category },
    { header: "Giá bán", align: "right", render: (p) => formatVND(p.price) },
    { header: "Giá vốn", align: "right", render: (p) => (p.recipe.length ? formatVND(cost(p)) : <span className="muted">—</span>) },
    {
      header: "Lãi gộp",
      align: "right",
      render: (p) => (p.recipe.length ? <Badge tone="good">{Math.round(((p.price - cost(p)) / p.price) * 100)}%</Badge> : <span className="muted">—</span>),
    },
    { header: "Trạng thái", render: (p) => (p.active ? <Badge tone="good">Đang bán</Badge> : <Badge tone="warn">Tạm hết</Badge>) },
    {
      header: "",
      align: "right",
      render: (p) => (
        <div className="row-actions">
          <button className="btn btn-sm" onClick={() => setEditing(p)}><Pencil size={14} /> Sửa</button>
          <button
            className="btn btn-sm btn-danger btn-icon"
            aria-label="Xoá"
            onClick={() => window.confirm(`Xoá món "${p.name}"?`) && remove("products", p.id)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Thực đơn"
        description="Quản lý nhóm hàng, món bán và công thức nguyên liệu."
        actions={<button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={16} /> Thêm món</button>}
      />
      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Tìm món..." />
        <select className="select" style={{ width: 180 }} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option>Tất cả</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable columns={columns} rows={rows} rowKey={(p) => p.id} empty="Không có món nào." />
      </div>

      {editing && (
        <ProductForm
          initial={editing === "new" ? undefined : editing}
          categories={categories}
          ingredients={data.ingredients}
          onClose={() => setEditing(null)}
          onSave={(p) => {
            upsert("products", p);
            setEditing(null);
          }}
        />
      )}
    </>
  );
}
