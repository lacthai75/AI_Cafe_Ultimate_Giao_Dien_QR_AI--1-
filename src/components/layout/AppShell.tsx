"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { canAccess } from "@/lib/nav";
import { useStore } from "@/store/AppStore";
import { AccessDenied } from "./AccessDenied";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const { ready, currentUser, logout } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (ready && !currentUser) router.replace("/login");
  }, [ready, currentUser, router]);

  useEffect(() => setMenuOpen(false), [pathname]);

  if (!ready || !currentUser) {
    return <div className="empty" role="status" aria-live="polite" style={{ paddingTop: 120 }}>Đang tải...</div>;
  }

  return (
    <div className="shell">
      <Sidebar
        role={currentUser.role}
        userName={currentUser.name}
        open={menuOpen}
        onNavigate={() => setMenuOpen(false)}
        onLogout={() => {
          logout();
          router.replace("/login");
        }}
      />
      <div className={`backdrop${menuOpen ? " open" : ""}`} onClick={() => setMenuOpen(false)} />
      <div className="main">
        <Topbar user={currentUser} onMenu={() => setMenuOpen(true)} />
        <main className="content">
          {canAccess(currentUser.role, pathname) ? children : <AccessDenied role={currentUser.role} />}
        </main>
      </div>
    </div>
  );
}
