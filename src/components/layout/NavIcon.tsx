import {
  BarChart3,
  QrCode, ChefHat, Sparkles,
  Coffee,
  LayoutDashboard,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Truck,
  UserCog,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import type { NavItem } from "@/lib/nav";

const ICONS: Record<NavItem["icon"], LucideIcon> = {
  dashboard: LayoutDashboard,
  pos: ShoppingCart,
  menu: Coffee,
  stock: Warehouse,
  customers: Users,
  suppliers: Truck,
  expenses: Wallet,
  debts: Receipt,
  staff: UserCog,
  reports: BarChart3,
  accounts: ShieldCheck,
  qr: QrCode,
  kitchen: ChefHat,
  ai: Sparkles,
};

export function NavIcon({ name, size = 19 }: { name: NavItem["icon"]; size?: number }) {
  const Icon = ICONS[name];
  return <Icon size={size} />;
}
