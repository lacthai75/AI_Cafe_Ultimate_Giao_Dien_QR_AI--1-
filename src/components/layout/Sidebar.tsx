"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coffee, LogOut } from "lucide-react";
import { NAV_ITEMS } from "@/lib/nav";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { NavIcon } from "./NavIcon";

interface Props {
  role: Role;
  userName: string;
  open: boolean;
  onNavigate: () => void;
  onLogout: () => void;
}

export function Sidebar({ role, userName, open, onNavigate, onLogout }: Props) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((n) => n.roles.includes(role));

  return (
    <aside className={`sidebar${open ? " open" : ""}`}>
      <div className="brand">
        <span className="brand-mark">
          <Coffee size={20} />
        </span>
        <span>AURA <span style={{ color: "#cda17b" }}>CAFÉ</span><small style={{ display: "block", fontSize: 10, fontWeight: 500, letterSpacing: "0.22em", color: "#bca99a" }}>ULTIMATE EDITION</small></span>
      </div>
      <nav className="nav">
        {items.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} className={`nav-link${active ? " active" : ""}`} onClick={onNavigate}>
              <NavIcon name={item.icon} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="sidebar-foot">
        <div style={{ marginBottom: 8 }}>
          <div style={{ color: "#fff", fontWeight: 600 }}>{userName}</div>
          <div style={{ color: "#a99a8b" }}>{ROLE_LABEL[role]}</div>
        </div>
        <button className="nav-link" style={{ width: "100%", background: "none", border: "none" }} onClick={onLogout}>
          <LogOut size={18} /> Đăng xuất
        </button>
      </div>
    </aside>
  );
}
