"use client";

import { useState } from "react";
import { HandCoins } from "lucide-react";
import { Badge, Field, Modal, NumberInput, StatCard, Tabs } from "@/components/ui";
import { CrudView, type FieldDef } from "@/components/common/CrudView";
import { formatDate, formatVND, todayISO, uid } from "@/lib/format";
import { sum } from "@/lib/selectors";
import type { Debt, DebtType } from "@/lib/types";
import { useStore } from "@/store/AppStore";

const fields: FieldDef<Debt>[] = [
  {
    key: "type",
    label: "Loại công nợ",
    type: "select",
    options: [
      { value: "receivable", label: "Phải thu (khách nợ quán)" },
      { value: "payable", label: "Phải trả (quán nợ nhà cung cấp)" },
    ],
  },
  { key: "party", label: "Đối tượng", type: "text", required: true },
  { key: "amount", label: "Số tiền nợ (đ)", type: "number", step: 1000, required: true },
  { key: "paid", label: "Đã thanh toán (đ)", type: "number", step: 1000 },
  { key: "due", label: "Hạn thanh toán", type: "date" },
  { key: "note", label: "Ghi chú", type: "textarea" },
];

export function DebtsView() {
  const { data, payDebt } = useStore();
  const [tab, setTab] = useState<DebtType>("receivable");
  const [paying, setPaying] = useState<Debt | null>(null);
  const [amount, setAmount] = useState(0);

  const all = data.debts;
  const rows = all.filter((d) => d.type === tab);
  const remain = (t: DebtType) => sum(all.filter((d) => d.type === t).map((d) => d.amount - d.paid));
  const today = todayISO();

  return (
    <>
      <CrudView<Debt>
        collection="debts"
        title="Công nợ"
        description="Theo dõi khoản phải thu từ khách và khoản phải trả nhà cung cấp."
        addLabel="Thêm công nợ"
        entityName="công nợ"
        rows={rows}
        fields={fields}
        newItem={() => ({ id: uid("debt"), type: tab, party: "", amount: 0, paid: 0, due: "", note: "" })}
        searchText={(d) => `${d.party} ${d.note}`}
        headerExtra={
          <>
            <div className="grid grid-3" style={{ marginBottom: 16 }}>
              <StatCard label="Phải thu còn lại" value={formatVND(remain("receivable"))} icon={<HandCoins size={22} />} tone="good" />
              <StatCard label="Phải trả còn lại" value={formatVND(remain("payable"))} icon={<HandCoins size={22} />} tone="bad" />
            </div>
            <Tabs
              tabs={[
                { id: "receivable", label: "Phải thu" },
                { id: "payable", label: "Phải trả" },
              ]}
              value={tab}
              onChange={setTab}
            />
          </>
        }
        columns={[
          { header: "Đối tượng", render: (d) => <span className="strong">{d.party}</span> },
          { header: "Số tiền nợ", align: "right", render: (d) => formatVND(d.amount) },
          { header: "Đã thanh toán", align: "right", render: (d) => formatVND(d.paid) },
          { header: "Còn lại", align: "right", render: (d) => <span className="strong">{formatVND(d.amount - d.paid)}</span> },
          { header: "Hạn", render: (d) => (d.due ? formatDate(d.due) : <span className="muted">—</span>) },
          {
            header: "Trạng thái",
            render: (d) =>
              d.paid >= d.amount ? <Badge tone="good">Đã tất toán</Badge> : d.due && d.due < today ? <Badge tone="bad">Quá hạn</Badge> : <Badge tone="warn">Chưa thanh toán</Badge>,
          },
          { header: "Ghi chú", render: (d) => <span className="muted">{d.note || "—"}</span> },
        ]}
        extraActions={(d) =>
          d.paid < d.amount ? (
            <button
              className="btn btn-sm btn-primary"
              onClick={() => {
                setPaying(d);
                setAmount(d.amount - d.paid);
              }}
            >
              {d.type === "receivable" ? "Thu tiền" : "Trả tiền"}
            </button>
          ) : null
        }
      />

      {paying && (
        <Modal
          title={`${paying.type === "receivable" ? "Thu tiền" : "Trả tiền"}: ${paying.party}`}
          onClose={() => setPaying(null)}
          footer={
            <>
              <button className="btn" onClick={() => setPaying(null)}>Huỷ</button>
              <button
                className="btn btn-primary"
                disabled={amount <= 0}
                onClick={() => {
                  payDebt(paying.id, amount);
                  setPaying(null);
                }}
              >
                Xác nhận
              </button>
            </>
          }
        >
          <div className="list-row">
            <span className="muted">Còn lại</span>
            <span className="strong">{formatVND(paying.amount - paying.paid)}</span>
          </div>
          <Field label="Số tiền thanh toán đợt này (đ)">
            <NumberInput value={amount} onChange={setAmount} step={1000} />
          </Field>
        </Modal>
      )}
    </>
  );
}
