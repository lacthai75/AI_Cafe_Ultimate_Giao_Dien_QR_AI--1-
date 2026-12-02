"use client";

import { useState } from "react";
import { ClipboardCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge, DataTable, SearchBox, type Column } from "@/components/ui";
import { addDays, formatNumber, formatVND, toISODate } from "@/lib/format";
import { ingredientUsage } from "@/lib/selectors";
import type { Ingredient } from "@/lib/types";
import { useStore } from "@/store/AppStore";
import { IngredientForm } from "./IngredientForm";
import { StockCountModal } from "./StockCountModal";

export function StockTab() {
  const { data, upsert, remove, adjustStock } = useStore();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Ingredient | "new" | null>(null);
  const [counting, setCounting] = useState<Ingredient | null>(null);

  const now = new Date();
  const usage = ingredientUsage(data, toISODate(addDays(now, -6)), toISODate(now));
  const rows = data.ingredients.filter((i) => i.name.toLowerCase().includes(query.toLowerCase()));

  const columns: Column<Ingredient>[] = [
    { header: "Nguyên liệu", render: (i) => <span className="strong">{i.name}</span> },
    { header: "Tồn kho", align: "right", render: (i) => `${formatNumber(i.stock)} ${i.unit}` },
    { header: "Tối thiểu", align: "right", render: (i) => `${formatNumber(i.minStock)} ${i.unit}` },
    { header: "Đã dùng 7 ngày", align: "right", render: (i) => `${formatNumber(usage.get(i.id) ?? 0)} ${i.unit}` },
    { header: "Giá vốn", align: "right", render: (i) => formatVND(i.cost) },
    { header: "Giá trị tồn", align: "right", render: (i) => formatVND(i.cost * i.stock) },
    {
      header: "Trạng thái",
      render: (i) =>
        i.stock <= 0 ? <Badge tone="bad">Hết hàng</Badge> : i.stock <= i.minStock ? <Badge tone="warn">Sắp hết</Badge> : <Badge tone="good">Đủ</Badge>,
    },
    {
      header: "",
      align: "right",
      render: (i) => (
        <div className="row-actions">
          <button className="btn btn-sm" onClick={() => setCounting(i)}><ClipboardCheck size={14} /> Kiểm kê</button>
          <button className="btn btn-sm btn-icon" aria-label="Sửa" onClick={() => setEditing(i)}><Pencil size={14} /></button>
          <button
            className="btn btn-sm btn-icon btn-danger"
            aria-label="Xoá"
            onClick={() => window.confirm(`Xoá "${i.name}"?`) && remove("ingredients", i.id)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="Tìm nguyên liệu..." />
        <button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={16} /> Thêm nguyên liệu</button>
      </div>
      <div className="card">
        <DataTable columns={columns} rows={rows} rowKey={(i) => i.id} />
      </div>
      {editing && (
        <IngredientForm
          initial={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSave={(i) => {
            upsert("ingredients", i);
            setEditing(null);
          }}
        />
      )}
      {counting && (
        <StockCountModal
          ingredient={counting}
          onClose={() => setCounting(null)}
          onSave={(actual) => {
            adjustStock(counting.id, actual);
            setCounting(null);
          }}
        />
      )}
    </>
  );
}
