"use client";

import { Badge, DataTable, type Column } from "@/components/ui";
import { formatNumber, formatVND } from "@/lib/format";
import { sum } from "@/lib/selectors";
import type { Ingredient } from "@/lib/types";

export function InventoryReport({ ingredients, usage }: { ingredients: Ingredient[]; usage: Map<string, number> }) {
  const columns: Column<Ingredient>[] = [
    { header: "Nguyên liệu", render: (i) => <span className="strong">{i.name}</span> },
    { header: "Tồn cuối", align: "right", render: (i) => `${formatNumber(i.stock)} ${i.unit}` },
    { header: "Đã dùng trong kỳ", align: "right", render: (i) => `${formatNumber(usage.get(i.id) ?? 0)} ${i.unit}` },
    { header: "Giá trị tồn", align: "right", render: (i) => formatVND(i.stock * i.cost) },
    { header: "Cảnh báo", render: (i) => (i.stock <= i.minStock ? <Badge tone="warn">Sắp hết</Badge> : <Badge tone="good">Đủ</Badge>) },
  ];
  return (
    <div className="card">
      <div className="card-title" style={{ padding: "16px 18px 0" }}>
        <span>Tồn kho hiện tại</span>
        <span className="strong">Tổng giá trị: {formatVND(sum(ingredients.map((i) => i.stock * i.cost)))}</span>
      </div>
      <DataTable columns={columns} rows={ingredients} rowKey={(i) => i.id} />
    </div>
  );
}
