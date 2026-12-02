"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { PageHeader, Tabs } from "@/components/ui";
import { addDays, toISODate, todayISO } from "@/lib/format";
import { ingredientUsage, invoicesBetween, profitBetween } from "@/lib/selectors";
import { useStore } from "@/store/AppStore";
import { DebtReport } from "./DebtReport";
import { InventoryReport } from "./InventoryReport";
import { ProfitReport } from "./ProfitReport";
import { RevenueReport } from "./RevenueReport";

type TabId = "revenue" | "inventory" | "debt" | "profit";

export function ReportsView() {
  const { data } = useStore();
  const [tab, setTab] = useState<TabId>("revenue");
  const [from, setFrom] = useState(toISODate(addDays(new Date(), -6)));
  const [to, setTo] = useState(todayISO());

  const invoices = invoicesBetween(data.invoices, from, to);

  return (
    <>
      <PageHeader
        title="Báo cáo & thống kê"
        description="Doanh thu, tồn kho, công nợ và lãi lỗ theo khoảng thời gian."
        actions={<button className="btn" onClick={() => window.print()}><Printer size={16} /> In báo cáo</button>}
      />
      <Tabs
        tabs={[
          { id: "revenue", label: "Doanh thu" },
          { id: "inventory", label: "Tồn kho" },
          { id: "debt", label: "Công nợ" },
          { id: "profit", label: "Lãi / lỗ" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab !== "debt" && (
        <div className="toolbar">
          <span className="muted">Từ</span>
          <input className="input" type="date" style={{ width: 160 }} value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} />
          <span className="muted">đến</span>
          <input className="input" type="date" style={{ width: 160 }} value={to} onChange={(e) => e.target.value && setTo(e.target.value)} />
        </div>
      )}
      {tab === "revenue" && <RevenueReport invoices={invoices} from={from} to={to} />}
      {tab === "inventory" && <InventoryReport ingredients={data.ingredients} usage={ingredientUsage(data, from, to)} />}
      {tab === "debt" && <DebtReport debts={data.debts} />}
      {tab === "profit" && <ProfitReport summary={profitBetween(data, from, to)} />}
    </>
  );
}
