import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { homeFor } from "@/lib/nav";
import type { Role } from "@/lib/types";

export function AccessDenied({ role }: { role: Role }) {
  return (
    <div className="card card-pad empty" style={{ maxWidth: 520, margin: "60px auto" }}>
      <ShieldAlert size={36} />
      <h2 style={{ margin: "10px 0 6px" }}>Bạn không có quyền truy cập</h2>
      <p>Chức năng này chỉ dành cho vai trò được phân quyền. Hãy liên hệ chủ quán hoặc quản lý.</p>
      <Link className="btn btn-primary" href={homeFor(role)}>
        Về trang của tôi
      </Link>
    </div>
  );
}
