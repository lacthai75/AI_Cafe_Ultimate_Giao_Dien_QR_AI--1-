"use client";

import { formatVND } from "@/lib/format";
import type { ProfitSummary } from "@/lib/selectors";

export function ProfitReport({ summary }: { summary: ProfitSummary }) {
  const rows: { label: string; value: number; sign: "+" | "-" }[] = [
    { label: "Doanh thu bán hàng", value: summary.revenue, sign: "+" },
    { label: "Giá vốn món đã bán (COGS)", value: summary.cogs, sign: "-" },
    { label: "Chi phí vận hành", value: summary.expenses, sign: "-" },
    { label: "Chi phí lương nhân viên", value: summary.payroll, sign: "-" },
  ];
  const margin = summary.revenue ? Math.round((summary.profit / summary.revenue) * 100) : 0;

  return (
    <div className="card card-pad" style={{ maxWidth: 640 }}>
      <div className="card-title">Báo cáo lãi / lỗ</div>
      {rows.map((r) => (
        <div className="list-row" key={r.label}>
          <span>{r.label}</span>
          <span className="strong" style={{ color: r.sign === "+" ? "var(--good)" : "var(--bad)" }}>
            {r.sign}{formatVND(r.value)}
          </span>
        </div>
      ))}
      <div className="list-row" style={{ borderTop: "2px solid var(--line)", marginTop: 6, paddingTop: 14 }}>
        <span className="strong" style={{ fontSize: 17 }}>{summary.profit >= 0 ? "Lãi" : "Lỗ"}</span>
        <span className="sum-total" style={{ color: summary.profit >= 0 ? "var(--good)" : "var(--bad)" }}>
          {formatVND(summary.profit)}
        </span>
      </div>
      <div className="muted">Biên lợi nhuận: {margin}% trên doanh thu</div>
      <div className="muted" style={{ marginTop: 10, fontSize: 13 }}>
        Tổng tiền nhập nguyên liệu trong kỳ: {formatVND(summary.purchases)} (chỉ tham khảo, không trừ trùng vào lợi nhuận).
        {summary.estimatedHistoricalCogs && <p>Giá vốn của hóa đơn cũ được ước tính từ công thức và giá nguyên liệu hiện tại; chưa phải giá vốn lịch sử chính xác.</p>}
        <p>Chưa tính thuế, khấu hao, thất thoát và các khoản lương chưa ghi nhận.</p>
      </div>
    </div>
  );
}
