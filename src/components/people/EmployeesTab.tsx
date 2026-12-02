"use client";

import { Badge } from "@/components/ui";
import { CrudView, type FieldDef } from "@/components/common/CrudView";
import { formatVND, uid } from "@/lib/format";
import type { Employee } from "@/lib/types";
import { useStore } from "@/store/AppStore";

const fields: FieldDef<Employee>[] = [
  { key: "name", label: "Họ tên", type: "text", required: true },
  { key: "position", label: "Vị trí", type: "text", required: true },
  { key: "phone", label: "Số điện thoại", type: "text" },
  { key: "hourlyRate", label: "Lương theo giờ (đ)", type: "number", step: 1000 },
  { key: "active", label: "Đang làm việc", type: "checkbox" },
];

export function EmployeesTab() {
  const { data } = useStore();
  return (
    <CrudView<Employee>
      collection="employees"
      title="Hồ sơ nhân viên"
      addLabel="Thêm nhân viên"
      entityName="nhân viên"
      rows={data.employees}
      fields={fields}
      newItem={() => ({ id: uid("emp"), name: "", position: "", phone: "", hourlyRate: 25000, active: true })}
      searchText={(e) => `${e.name} ${e.position}`}
      columns={[
        { header: "Nhân viên", render: (e) => <span className="strong">{e.name}</span> },
        { header: "Vị trí", render: (e) => e.position },
        { header: "Điện thoại", render: (e) => e.phone || "—" },
        { header: "Lương / giờ", align: "right", render: (e) => formatVND(e.hourlyRate) },
        { header: "Trạng thái", render: (e) => (e.active ? <Badge tone="good">Đang làm</Badge> : <Badge>Đã nghỉ</Badge>) },
      ]}
    />
  );
}
