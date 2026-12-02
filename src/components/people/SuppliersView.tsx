"use client";

import { CrudView, type FieldDef } from "@/components/common/CrudView";
import { uid } from "@/lib/format";
import type { Supplier } from "@/lib/types";
import { useStore } from "@/store/AppStore";

const fields: FieldDef<Supplier>[] = [
  { key: "name", label: "Tên nhà cung cấp", type: "text", required: true },
  { key: "phone", label: "Số điện thoại", type: "text" },
  { key: "address", label: "Địa chỉ", type: "text", wide: true },
  { key: "note", label: "Ghi chú", type: "textarea" },
];

export function SuppliersView() {
  const { data } = useStore();
  return (
    <CrudView<Supplier>
      collection="suppliers"
      title="Nhà cung cấp"
      description="Danh sách nhà cung cấp để liên kết với phiếu nhập kho."
      addLabel="Thêm nhà cung cấp"
      entityName="nhà cung cấp"
      rows={data.suppliers}
      fields={fields}
      newItem={() => ({ id: uid("s"), name: "", phone: "", address: "", note: "" })}
      searchText={(s) => `${s.name} ${s.phone} ${s.address}`}
      columns={[
        { header: "Nhà cung cấp", render: (s) => <span className="strong">{s.name}</span> },
        { header: "Điện thoại", render: (s) => s.phone || "—" },
        { header: "Địa chỉ", render: (s) => s.address || "—" },
        { header: "Số phiếu nhập", align: "right", render: (s) => data.stockIns.filter((x) => x.supplierId === s.id).length },
        { header: "Ghi chú", render: (s) => <span className="muted">{s.note || "—"}</span> },
      ]}
    />
  );
}
