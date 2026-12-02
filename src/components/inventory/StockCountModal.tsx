"use client";

import { useState } from "react";
import { Modal, NumberInput } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import type { Ingredient } from "@/lib/types";

interface Props {
  ingredient: Ingredient;
  onSave: (actual: number) => void;
  onClose: () => void;
}

/** Kiểm kê: nhập số thực tế để đối chiếu với tồn trên hệ thống. */
export function StockCountModal({ ingredient, onSave, onClose }: Props) {
  const [actual, setActual] = useState(ingredient.stock);
  const diff = actual - ingredient.stock;

  return (
    <Modal
      title={`Kiểm kê: ${ingredient.name}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Huỷ</button>
          <button className="btn btn-primary" onClick={() => onSave(actual)}>Cập nhật tồn kho</button>
        </>
      }
    >
      <div className="list-row">
        <span className="muted">Tồn trên hệ thống</span>
        <span className="strong">{formatNumber(ingredient.stock)} {ingredient.unit}</span>
      </div>
      <div className="field" style={{ marginTop: 12 }}>
        <label>Số lượng thực tế đếm được ({ingredient.unit})</label>
        <NumberInput value={actual} onChange={setActual} step={0.1} />
      </div>
      <div className={diff < 0 ? "error" : "strong"}>
        Chênh lệch: {diff > 0 ? "+" : ""}{formatNumber(diff)} {ingredient.unit} {diff < 0 ? "(hao hụt)" : diff > 0 ? "(thừa)" : "(khớp)"}
      </div>
    </Modal>
  );
}
