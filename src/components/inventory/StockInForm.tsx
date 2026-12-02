"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Field, Modal, NumberInput } from "@/components/ui";
import { formatVND, todayISO } from "@/lib/format";
import type { Ingredient, StockInLine, Supplier } from "@/lib/types";
import type { StockInDraft } from "@/store/AppStore";

interface Props {
  suppliers: Supplier[];
  ingredients: Ingredient[];
  onSave: (d: StockInDraft) => void;
  onClose: () => void;
}

export function StockInForm({ suppliers, ingredients, onSave, onClose }: Props) {
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? "");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<StockInLine[]>([
    { ingredientId: ingredients[0]?.id ?? "", qty: 1, cost: ingredients[0]?.cost ?? 0 },
  ]);
  const total = lines.reduce((s, l) => s + l.qty * l.cost, 0);
  const [paid, setPaid] = useState<number | null>(null);
  const paidValue = paid ?? total;

  function update(i: number, patch: Partial<StockInLine>) {
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }

  function pickIngredient(i: number, id: string) {
    update(i, { ingredientId: id, cost: ingredients.find((x) => x.id === id)?.cost ?? 0 });
  }

  const valid = supplierId && lines.length > 0 && lines.every((l) => l.ingredientId && l.qty > 0);

  return (
    <Modal
      title="Phiếu nhập kho"
      wide
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Huỷ</button>
          <button className="btn btn-primary" disabled={!valid} onClick={() => onSave({ supplierId, date, lines, paid: paidValue, note })}>
            Lưu phiếu nhập
          </button>
        </>
      }
    >
      <div className="form-row">
        <Field label="Nhà cung cấp">
          <select className="select" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Ngày nhập">
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>

      <div className="card-title" style={{ marginBottom: 6 }}>
        <span>Hàng nhập</span>
        <button className="btn btn-sm" onClick={() => setLines((l) => [...l, { ingredientId: ingredients[0]?.id ?? "", qty: 1, cost: ingredients[0]?.cost ?? 0 }])}>
          <Plus size={14} /> Thêm dòng
        </button>
      </div>
      {lines.map((l, i) => {
        const ing = ingredients.find((x) => x.id === l.ingredientId);
        return (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 90px 120px 100px 36px", gap: 8, marginBottom: 8, alignItems: "center" }}>
            <select className="select" value={l.ingredientId} onChange={(e) => pickIngredient(i, e.target.value)}>
              {ingredients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <NumberInput value={l.qty} onChange={(v) => update(i, { qty: v })} step={0.1} />
            <NumberInput value={l.cost} onChange={(v) => update(i, { cost: v })} step={1000} />
            <span className="strong right">{formatVND(l.qty * l.cost)}</span>
            <button className="btn btn-sm btn-icon btn-danger" aria-label="Xoá dòng" onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))}>
              <Trash2 size={14} />
            </button>
            <span className="muted" style={{ gridColumn: "1 / -1", fontSize: 12, marginTop: -4 }}>
              Số lượng ({ing?.unit ?? ""}) · Đơn giá / {ing?.unit ?? ""}
            </span>
          </div>
        );
      })}

      <div className="form-row" style={{ marginTop: 10 }}>
        <Field label="Đã thanh toán (đ)">
          <NumberInput value={paidValue} onChange={setPaid} step={1000} />
        </Field>
        <Field label="Ghi chú">
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
      <div className="list-row"><span className="strong">Tổng tiền hàng</span><span className="sum-total">{formatVND(total)}</span></div>
      {paidValue < total && <div className="muted">Còn nợ nhà cung cấp {formatVND(total - paidValue)} sẽ được ghi vào Công nợ.</div>}
    </Modal>
  );
}
