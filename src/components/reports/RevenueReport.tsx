"use client";

import { BarChart, DataTable, type Column } from "@/components/ui";
import { formatDateTime, formatVND, formatDate } from "@/lib/format";
import { invoiceDate, sum, topProducts } from "@/lib/selectors";
import { PAYMENT_LABEL, type Invoice } from "@/lib/types";

interface Props {
  invoices: Invoice[];
  from: string;
  to: string;
}

export function RevenueReport({ invoices, from, to }: Props) {
  const days: { date: string; value: number; count: number }[] = [];
  const map = new Map<string, { value: number; count: number }>();
  invoices.forEach((i) => {
    const d = invoiceDate(i);
    const cur = map.get(d) ?? { value: 0, count: 0 };
    cur.value += i.total;
    cur.count += 1;
    map.set(d, cur);
  });
  for (let d = new Date(from + "T00:00:00"); ; d.setDate(d.getDate() + 1)) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (iso > to) break;
    days.push({ date: iso, value: map.get(iso)?.value ?? 0, count: map.get(iso)?.count ?? 0 });
  }

  const byMethod = (Object.keys(PAYMENT_LABEL) as (keyof typeof PAYMENT_LABEL)[]).map((m) => ({
    method: m,
    total: sum(invoices.filter((i) => i.method === m).map((i) => i.total)),
  }));
  const grand = sum(invoices.map((i) => i.total));

  const columns: Column<Invoice>[] = [
    { header: "Mã", render: (i) => <span className="strong">{i.code}</span> },
    { header: "Thời gian", render: (i) => formatDateTime(i.createdAt) },
    { header: "Bàn", render: (i) => i.table },
    { header: "Thu ngân", render: (i) => i.cashier },
    { header: "Thanh toán", render: (i) => PAYMENT_LABEL[i.method] },
    { header: "Tổng tiền", align: "right", render: (i) => formatVND(i.total) },
  ];

  return (
    <>
      <div className="grid grid-main" style={{ marginBottom: 16 }}>
        <div className="card card-pad">
          <div className="card-title">
            <span>Doanh thu theo ngày</span>
            <span className="strong">{formatVND(grand)}</span>
          </div>
          {days.length <= 31 ? (
            <BarChart data={days.map((d) => ({ label: d.date.slice(8), value: d.value }))} />
          ) : (
            <div className="muted">Khoảng thời gian quá dài để vẽ biểu đồ, hãy chọn tối đa 31 ngày.</div>
          )}
        </div>
        <div className="grid">
          <div className="card card-pad">
            <div className="card-title">Theo hình thức thanh toán</div>
            {byMethod.map((m) => (
              <div className="list-row" key={m.method}>
                <span>{PAYMENT_LABEL[m.method]}</span>
                <span className="strong">{formatVND(m.total)}</span>
              </div>
            ))}
          </div>
          <div className="card card-pad">
            <div className="card-title">Món bán chạy</div>
            {topProducts(invoices, 5).map((p) => (
              <div className="list-row" key={p.name}>
                <span>{p.name}</span>
                <span className="muted">{p.qty} ly · {formatVND(p.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-title" style={{ padding: "16px 18px 0" }}>Hoá đơn ({invoices.length}) · {formatDate(from)} – {formatDate(to)}</div>
        <DataTable columns={columns} rows={[...invoices].reverse().slice(0, 100)} rowKey={(i) => i.id} empty="Không có hoá đơn trong kỳ." />
      </div>
    </>
  );
}
