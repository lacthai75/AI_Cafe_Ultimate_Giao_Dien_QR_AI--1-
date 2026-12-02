"use client";

import { Badge, DataTable, type Column } from "@/components/ui";
import { formatDate, formatVND, todayISO } from "@/lib/format";
import type { Debt } from "@/lib/types";

export function DebtReport({ debts }: { debts: Debt[] }) {
  const open = debts.filter((d) => d.paid < d.amount);
  const today = todayISO();
  const columns: Column<Debt>[] = [
    { header: "Loại", render: (d) => (d.type === "receivable" ? <Badge tone="good">Phải thu</Badge> : <Badge tone="bad">Phải trả</Badge>) },
    { header: "Đối tượng", render: (d) => <span className="strong">{d.party}</span> },
    { header: "Còn lại", align: "right", render: (d) => formatVND(d.amount - d.paid) },
    { header: "Hạn", render: (d) => (d.due ? formatDate(d.due) : "—") },
    { header: "Tình trạng", render: (d) => (d.due && d.due < today ? <Badge tone="bad">Quá hạn</Badge> : <Badge tone="warn">Đang nợ</Badge>) },
  ];
  return (
    <div className="card">
      <DataTable columns={columns} rows={open} rowKey={(d) => d.id} empty="Không có công nợ tồn đọng." />
    </div>
  );
}
