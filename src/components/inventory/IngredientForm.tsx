"use client";

import { useState } from "react";
import { Field, Modal, NumberInput } from "@/components/ui";
import { uid } from "@/lib/format";
import type { Ingredient } from "@/lib/types";

interface Props {
  initial?: Ingredient;
  onSave: (i: Ingredient) => void;
  onClose: () => void;
}

export function IngredientForm({ initial, onSave, onClose }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [unit, setUnit] = useState(initial?.unit ?? "kg");
  const [stock, setStock] = useState(initial?.stock ?? 0);
  const [minStock, setMinStock] = useState(initial?.minStock ?? 0);
  const [cost, setCost] = useState(initial?.cost ?? 0);

  return (
    <Modal
      title={initial ? "Sửa nguyên liệu" : "Thêm nguyên liệu"}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Huỷ</button>
          <button
            className="btn btn-primary"
            disabled={!name.trim() || !unit.trim()}
            onClick={() => onSave({ id: initial?.id ?? uid("i"), name: name.trim(), unit: unit.trim(), stock, minStock, cost })}
          >
            Lưu
          </button>
        </>
      }
    >
      <Field label="Tên nguyên liệu / hàng hoá">
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </Field>
      <div className="form-row">
        <Field label="Đơn vị tính">
          <input className="input" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg, lít, hộp, cái..." />
        </Field>
        <Field label="Giá vốn / đơn vị (đ)">
          <NumberInput value={cost} onChange={setCost} step={1000} />
        </Field>
        <Field label="Tồn hiện tại">
          <NumberInput value={stock} onChange={setStock} step={0.1} />
        </Field>
        <Field label="Mức tồn tối thiểu (cảnh báo)">
          <NumberInput value={minStock} onChange={setMinStock} step={0.1} />
        </Field>
      </div>
    </Modal>
  );
}
