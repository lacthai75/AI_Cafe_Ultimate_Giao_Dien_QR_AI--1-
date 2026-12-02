"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Field, Modal, NumberInput } from "@/components/ui";
import { uid } from "@/lib/format";
import type { Ingredient, Product, RecipeLine } from "@/lib/types";

interface Props {
  initial?: Product;
  categories: string[];
  ingredients: Ingredient[];
  onSave: (p: Product) => void;
  onClose: () => void;
}

export function ProductForm({ initial, categories, ingredients, onSave, onClose }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? categories[0] ?? "Cà phê");
  const [price, setPrice] = useState(initial?.price ?? 0);
  const [emoji, setEmoji] = useState(initial?.emoji ?? "☕");
  const [active, setActive] = useState(initial?.active ?? true);
  const [recipe, setRecipe] = useState<RecipeLine[]>(initial?.recipe ?? []);

  const valid = name.trim() !== "" && price > 0;

  function updateLine(i: number, patch: Partial<RecipeLine>) {
    setRecipe((r) => r.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }

  return (
    <Modal
      title={initial ? "Sửa món" : "Thêm món mới"}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn" onClick={onClose}>Huỷ</button>
          <button
            className="btn btn-primary"
            disabled={!valid}
            onClick={() =>
              onSave({ id: initial?.id ?? uid("p"), name: name.trim(), category: category.trim() || "Khác", price, emoji, active, recipe })
            }
          >
            Lưu
          </button>
        </>
      }
    >
      <div className="form-row">
        <Field label="Tên món">
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </Field>
        <Field label="Nhóm hàng">
          <input className="input" list="categories" value={category} onChange={(e) => setCategory(e.target.value)} />
          <datalist id="categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Giá bán (đ)">
          <NumberInput value={price} onChange={setPrice} step={1000} />
        </Field>
        <Field label="Biểu tượng (emoji)">
          <input className="input" value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={4} />
        </Field>
      </div>
      <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 14 }}>
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Đang bán (bỏ chọn nếu tạm hết)
      </label>

      <div className="card-title" style={{ marginBottom: 6 }}>
        <span>Công thức (nguyên liệu cho 1 phần)</span>
        <button className="btn btn-sm" onClick={() => setRecipe((r) => [...r, { ingredientId: ingredients[0]?.id ?? "", qty: 0 }])}>
          <Plus size={14} /> Thêm nguyên liệu
        </button>
      </div>
      {recipe.length === 0 && <div className="muted">Chưa có công thức. Món này sẽ không trừ kho khi bán.</div>}
      {recipe.map((line, i) => {
        const unit = ingredients.find((x) => x.id === line.ingredientId)?.unit ?? "";
        return (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 120px 40px 40px", gap: 8, marginBottom: 8, alignItems: "center" }}>
            <select className="select" value={line.ingredientId} onChange={(e) => updateLine(i, { ingredientId: e.target.value })}>
              {ingredients.map((ing) => (
                <option key={ing.id} value={ing.id}>
                  {ing.name}
                </option>
              ))}
            </select>
            <NumberInput value={line.qty} onChange={(v) => updateLine(i, { qty: v })} step={0.001} />
            <span className="muted">{unit}</span>
            <button className="btn btn-sm btn-icon btn-danger" onClick={() => setRecipe((r) => r.filter((_, idx) => idx !== i))} aria-label="Xoá dòng">
              <Trash2 size={14} />
            </button>
          </div>
        );
      })}
    </Modal>
  );
}
