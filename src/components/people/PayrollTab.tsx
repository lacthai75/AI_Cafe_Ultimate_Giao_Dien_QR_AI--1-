"use client";

import { useState } from "react";
import { DataTable, StatCard, type Column } from "@/components/ui";
import { formatNumber, formatVND, monthISO } from "@/lib/format";
import { payrollForMonth, sum, type PayrollRow } from "@/lib/selectors";
import { Wallet } from "lucide-react";
import { useStore } from "@/store/AppStore";

export function PayrollTab() {
  const { data } = useStore();
  const [month, setMonth] = useState(monthISO());
  const rows = payrollForMonth(data, month);

  const columns: Column<PayrollRow>[] = [
    { header: "Nhân viên", render: (r) => <span className="strong">{r.employee.name}</span> },
    { header: "Vị trí", render: (r) => r.employee.position },
    { header: "Số ngày công", align: "right", render: (r) => r.days },
    { header: "Tổng giờ", align: "right", render: (r) => formatNumber(r.hours, 1) },
    { header: "Lương / giờ", align: "right", render: (r) => formatVND(r.employee.hourlyRate) },
    { header: "Thực lĩnh", align: "right", render: (r) => <span className="strong">{formatVND(r.gross)}</span> },
  ];

  return (
    <>
      <div className="toolbar">
        <input className="input" type="month" style={{ width: 180 }} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        <button className="btn" onClick={() => window.print()}>In bảng lương</button>
      </div>
      <div className="grid grid-3" style={{ marginBottom: 16 }}>
        <StatCard label={`Tổng lương tháng ${month.slice(5)}/${month.slice(0, 4)}`} value={formatVND(sum(rows.map((r) => r.gross)))} sub={`${formatNumber(sum(rows.map((r) => r.hours)), 1)} giờ công`} icon={<Wallet size={22} />} tone="warn" />
      </div>
      <div className="card">
        <DataTable columns={columns} rows={rows} rowKey={(r) => r.employee.id} />
      </div>
    </>
  );
}
