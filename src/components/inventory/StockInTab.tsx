"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Badge, DataTable, type Column } from "@/components/ui";
import { formatDate, formatVND } from "@/lib/format";
import type { StockIn } from "@/lib/types";
import { useStore } from "@/store/AppStore";
import { StockInForm } from "./StockInForm";

export function StockInTab() {
  const { data, createStockIn } = useStore();
  const [creating, setCreating] = useState(false);
  const rows = [...data.stockIns].sort((a, b) => (a.date < b.date ? 1 : -1));

  const columns: Column<StockIn>[] = [
    { header: "Mã phiếu", render: (s) => <span className="strong">{s.code}</span> },
    { header: "Ngày", render: (s) => formatDate(s.date) },
    { header: "Nhà cung cấp", render: (s) => data.suppliers.find((x) => x.id === s.supplierId)?.name ?? "—" },
    {
      header: "Hàng nhập",
      render: (s) => (
        <span className="muted">
          {s.lines.map((l) => `${data.ingredients.find((i) => i.id === l.ingredientId)?.name ?? "?"} ×${l.qty}`).join(", ")}
        </span>
      ),
    },
    { header: "Tổng tiền", align: "right", render: (s) => formatVND(s.total) },
    { header: "Đã trả", align: "right", render: (s) => formatVND(s.paid) },
    { header: "Trạng thái", render: (s) => (s.paid >= s.total ? <Badge tone="good">Đã thanh toán</Badge> : <Badge tone="warn">Còn nợ {formatVND(s.total - s.paid)}</Badge>) },
  ];

  return (
    <>
      <div className="toolbar">
        <button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={16} /> Tạo phiếu nhập</button>
      </div>
      <div className="card">
        <DataTable columns={columns} rows={rows} rowKey={(s) => s.id} empty="Chưa có phiếu nhập nào." />
      </div>
      {creating && (
        <StockInForm
          suppliers={data.suppliers}
          ingredients={data.ingredients}
          onClose={() => setCreating(false)}
          onSave={(d) => {
            createStockIn(d);
            setCreating(false);
          }}
        />
      )}
    </>
  );
}
