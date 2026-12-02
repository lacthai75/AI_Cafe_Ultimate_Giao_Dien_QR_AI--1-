"use client";

import { Badge } from "@/components/ui";
import { CrudView, type FieldDef } from "@/components/common/CrudView";
import { uid } from "@/lib/format";
import { ROLE_LABEL, type Role, type User } from "@/lib/types";
import { useStore } from "@/store/AppStore";

const roleOptions = (Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }));

const fields: FieldDef<User>[] = [
  { key: "name", label: "Họ tên", type: "text", required: true },
  { key: "username", label: "Tên đăng nhập", type: "text", required: true },
  { key: "password", label: "Mật khẩu (để trống khi sửa để giữ mật khẩu cũ)", type: "password", required: true },
  { key: "role", label: "Vai trò", type: "select", options: roleOptions },
  { key: "active", label: "Cho phép đăng nhập", type: "checkbox" },
];

const PERMISSIONS: Record<Role, string> = {
  owner: "Toàn quyền, xem mọi báo cáo",
  admin: "Danh mục, chi phí, nhân viên, báo cáo, tài khoản",
  cashier: "Bán hàng, khách hàng",
  storekeeper: "Kho, nhà cung cấp",
};

export function AccountsView() {
  const { data, currentUser } = useStore();
  return (
    <CrudView<User>
      collection="users"
      title="Tài khoản & phân quyền"
      description="Mỗi vai trò chỉ thấy và dùng được các chức năng phù hợp với công việc."
      addLabel="Thêm tài khoản"
      entityName="tài khoản"
      rows={data.users}
      fields={fields}
      newItem={() => ({ id: uid("u"), name: "", username: "", password: "", role: "cashier", active: true })}
      searchText={(u) => `${u.name} ${u.username}`}
      canDelete={(u) => u.id !== currentUser?.id}
      columns={[
        { header: "Họ tên", render: (u) => <span className="strong">{u.name}</span> },
        { header: "Đăng nhập", render: (u) => u.username },
        { header: "Vai trò", render: (u) => <Badge tone="info">{ROLE_LABEL[u.role]}</Badge> },
        { header: "Quyền hạn", render: (u) => <span className="muted">{PERMISSIONS[u.role]}</span> },
        { header: "Trạng thái", render: (u) => (u.active ? <Badge tone="good">Hoạt động</Badge> : <Badge tone="bad">Đã khoá</Badge>) },
      ]}
    />
  );
}
