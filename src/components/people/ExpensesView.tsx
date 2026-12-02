"use client";

import { Banknote } from "lucide-react";
import { Badge, StatCard } from "@/components/ui";
import { CrudView, type FieldDef } from "@/components/common/CrudView";
import { formatDate, formatVND, monthISO, todayISO, uid } from "@/lib/format";
import { sum } from "@/lib/selectors";
import type { Expense } from "@/lib/types";
import { useStore } from "@/store/AppStore";

const CATEGORIES = ["Thuê mặt bằng", "Điện", "Nước", "Internet", "Marketing", "Sửa chữa", "Vệ sinh", "Khác"];

const fields: FieldDef<Expense>[] = [
  { key: "date", label: "Ngày chi", type: "date", required: true },
  { key: "category", label: "Loại chi phí", type: "select", options: CATEGORIES.map((c) => ({ value: c, label: c })) },
  { key: "amount", label: "Số tiền (đ)", type: "number", step: 1000, required: true },
  { key: "note", label: "Ghi chú", type: "textarea" },
];

export function ExpensesView() {
  const { data } = useStore();
  const month = monthISO();
  const monthRows = data.expenses.filter((e) => e.date.startsWith(month));
  const rows = [...data.expenses].sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <CrudView<Expense>
      collection="expenses"
      title="Chi phí vận hành"
      description="Ghi nhận các khoản chi (điện, nước, thuê mặt bằng...) để đưa vào báo cáo lãi lỗ."
      addLabel="Thêm khoản chi"
      entityName="khoản chi"
      rows={rows}
      fields={fields}
      newItem={() => ({ id: uid("e"), date: todayISO(), category: CATEGORIES[0], amount: 0, note: "" })}
      searchText={(e) => `${e.category} ${e.note}`}
      headerExtra={
        <div className="grid grid-3" style={{ marginBottom: 16 }}>
          <StatCard label="Chi phí tháng này" value={formatVND(sum(monthRows.map((e) => e.amount)))} sub={`${monthRows.length} khoản`} icon={<Banknote size={22} />} tone="warn" />
        </div>
      }
      columns={[
        { header: "Ngày", render: (e) => formatDate(e.date) },
        { header: "Loại", render: (e) => <Badge>{e.category}</Badge> },
        { header: "Số tiền", align: "right", render: (e) => <span className="strong">{formatVND(e.amount)}</span> },
        { header: "Ghi chú", render: (e) => <span className="muted">{e.note || "—"}</span> },
      ]}
    />
  );
}
