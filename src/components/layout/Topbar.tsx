"use client";

import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { NAV_ITEMS } from "@/lib/nav";
import { ROLE_LABEL, type User } from "@/lib/types";

interface Props {
  user: User;
  onMenu: () => void;
}

export function Topbar({ user, onMenu }: Props) {
  const pathname = usePathname();
  const current = NAV_ITEMS.filter((n) => (n.href === "/" ? pathname === "/" : pathname.startsWith(n.href))).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];
  const today = new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <header className="topbar">
      <button className="btn btn-icon menu-btn" onClick={onMenu} aria-label="Mở menu">
        <Menu size={20} />
      </button>
      <div className="topbar-title">{current?.label ?? "Café Manager"}</div>
      <div className="topbar-spacer" />
      <span className="muted" style={{ fontSize: 13 }}>
        {today}
      </span>
      <div className="user-chip">
        <div className="avatar">{user.name.trim().split(" ").pop()?.[0] ?? "?"}</div>
        <div className="user-meta">
          <div className="strong">{user.name}</div>
          <small>{ROLE_LABEL[user.role]}</small>
        </div>
      </div>
    </header>
  );
}
