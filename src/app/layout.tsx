import type { Metadata, Viewport } from "next";
import { ReactNode } from "react";
import { AppStoreProvider } from "@/store/AppStore";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aura Café Ultimate — Quản lý quán thông minh",
  description: "Quản lý quán cà phê: POS, QR Ordering, pha chế và phân tích kinh doanh.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <AppStoreProvider>{children}</AppStoreProvider>
      </body>
    </html>
  );
}
