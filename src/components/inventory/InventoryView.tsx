"use client";

import { useState } from "react";
import { PageHeader, Tabs } from "@/components/ui";
import { StockInTab } from "./StockInTab";
import { StockTab } from "./StockTab";

type TabId = "stock" | "in";

export function InventoryView() {
  const [tab, setTab] = useState<TabId>("stock");
  return (
    <>
      <PageHeader title="Kho & nguyên liệu" description="Theo dõi tồn kho, nhập hàng và kiểm kê." />
      <Tabs
        tabs={[
          { id: "stock", label: "Tồn kho" },
          { id: "in", label: "Nhập kho" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "stock" ? <StockTab /> : <StockInTab />}
    </>
  );
}
