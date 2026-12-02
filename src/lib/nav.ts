import type { Role } from "./types";

export interface NavItem {
  href: string;
  label: string;
  icon:
    | "dashboard"
    | "pos"
    | "menu"
    | "stock"
    | "customers"
    | "suppliers"
    | "expenses"
    | "debts"
    | "staff"
    | "reports"
    | "accounts"
    | "qr"
    | "kitchen"
    | "ai";
  roles: Role[];
}

const ALL: Role[] = ["owner", "admin", "cashier", "storekeeper"];

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Tổng quan", icon: "dashboard", roles: ["owner", "admin"] },
  { href: "/qr-ban", label: "Bàn & đặt món QR", icon: "qr", roles: ["owner", "admin", "cashier"] },
  { href: "/pha-che", label: "Màn hình pha chế", icon: "kitchen", roles: ["owner", "admin", "cashier"] },
  { href: "/ai-analytics", label: "AI Analytics", icon: "ai", roles: ["owner", "admin"] },
  { href: "/ban-hang", label: "Bán hàng", icon: "pos", roles: ["owner", "admin", "cashier"] },
  { href: "/thuc-don", label: "Thực đơn", icon: "menu", roles: ["owner", "admin"] },
  { href: "/kho", label: "Kho & nguyên liệu", icon: "stock", roles: ["owner", "admin", "storekeeper"] },
  { href: "/khach-hang", label: "Khách hàng", icon: "customers", roles: ["owner", "admin", "cashier"] },
  { href: "/nha-cung-cap", label: "Nhà cung cấp", icon: "suppliers", roles: ["owner", "admin", "storekeeper"] },
  { href: "/chi-phi", label: "Chi phí", icon: "expenses", roles: ["owner", "admin"] },
  { href: "/cong-no", label: "Công nợ", icon: "debts", roles: ["owner", "admin"] },
  { href: "/nhan-vien", label: "Nhân viên & lương", icon: "staff", roles: ["owner", "admin"] },
  { href: "/bao-cao", label: "Báo cáo", icon: "reports", roles: ["owner", "admin"] },
  { href: "/tai-khoan", label: "Tài khoản & phân quyền", icon: "accounts", roles: ["owner", "admin"] },
];

export function canAccess(role: Role, pathname: string): boolean {
  const item = NAV_ITEMS.filter((n) => (n.href === "/" ? pathname === "/" : pathname.startsWith(n.href))).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];
  return item ? item.roles.includes(role) : ALL.includes(role);
}

export function homeFor(role: Role): string {
  return NAV_ITEMS.find((n) => n.roles.includes(role))?.href ?? "/";
}
