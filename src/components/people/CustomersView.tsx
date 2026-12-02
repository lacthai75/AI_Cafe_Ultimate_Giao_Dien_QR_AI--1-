"use client";

import { Badge } from "@/components/ui";
import { CrudView, type FieldDef } from "@/components/common/CrudView";
import { formatVND, uid } from "@/lib/format";
import { sum } from "@/lib/selectors";
import type { Customer } from "@/lib/types";
import { useStore } from "@/store/AppStore";

const fields: FieldDef<Customer>[] = [
  { key: "name", label: "Họ tên", type: "text", required: true },
  { key: "phone", label: "Số điện thoại", type: "text", required: true },
  { key: "points", label: "Điểm tích luỹ", type: "number" },
  { key: "note", label: "Ghi chú", type: "textarea" },
];

export function CustomersView() {
  const { data } = useStore();
  const spent = (id: string) => sum(data.invoices.filter((i) => i.customerId === id).map((i) => i.total));

  return (
    <CrudView<Customer>
      collection="customers"
      title="Khách hàng"
      description="Lưu thông tin khách quen, điểm tích luỹ (10.000đ = 1 điểm) và gắn vào hoá đơn."
      addLabel="Thêm khách hàng"
      entityName="khách hàng"
      rows={data.customers}
      fields={fields}
      newItem={() => ({ id: uid("c"), name: "", phone: "", points: 0, note: "" })}
      searchText={(c) => `${c.name} ${c.phone}`}
      columns={[
        { header: "Khách hàng", render: (c) => <span className="strong">{c.name}</span> },
        { header: "Điện thoại", render: (c) => c.phone },
        { header: "Điểm", align: "right", render: (c) => <Badge tone="info">{c.points} điểm</Badge> },
        { header: "Đã chi tiêu", align: "right", render: (c) => formatVND(spent(c.id)) },
        { header: "Ghi chú", render: (c) => <span className="muted">{c.note || "—"}</span> },
      ]}
    />
  );
}
