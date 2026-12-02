"use client";

import { ReactNode, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { DataTable, Field, Modal, NumberInput, PageHeader, SearchBox, type Column } from "@/components/ui";
import type { CollectionKey } from "@/lib/types";
import { useStore } from "@/store/AppStore";

export interface FieldDef<T> {
  key: keyof T & string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea" | "checkbox" | "password";
  options?: { value: string; label: string }[];
  required?: boolean;
  step?: number;
  wide?: boolean; // chiếm cả hàng
}

interface Props<T extends { id: string }> {
  collection: CollectionKey;
  title: string;
  description?: string;
  addLabel: string;
  entityName: string;
  rows: T[];
  columns: Column<T>[];
  fields: FieldDef<T>[];
  newItem: () => T;
  searchText?: (row: T) => string;
  extraActions?: (row: T) => ReactNode;
  headerExtra?: ReactNode;
  canDelete?: (row: T) => boolean;
}

/** Trang quản lý dạng bảng + biểu mẫu thêm/sửa/xoá dùng chung cho nhiều module. */
export function CrudView<T extends { id: string }>(props: Props<T>) {
  const { collection, rows, columns, fields, newItem, searchText, extraActions, canDelete } = props;
  const { upsert, remove } = useStore();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ item: T; isNew: boolean } | null>(null);

  const filtered = searchText ? rows.filter((r) => searchText(r).toLowerCase().includes(query.toLowerCase())) : rows;

  const allColumns: Column<T>[] = [
    ...columns,
    {
      header: "",
      align: "right",
      render: (row) => (
        <div className="row-actions">
          {extraActions?.(row)}
          <button className="btn btn-sm" onClick={() => setEditing({ item: row, isNew: false })}>
            <Pencil size={14} /> Sửa
          </button>
          {(canDelete?.(row) ?? true) && (
            <button
              className="btn btn-sm btn-icon btn-danger"
              aria-label="Xoá"
              onClick={() => window.confirm(`Xoá ${props.entityName} này?`) && remove(collection, row.id)}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={props.title}
        description={props.description}
        actions={
          <button className="btn btn-primary" onClick={() => setEditing({ item: newItem(), isNew: true })}>
            <Plus size={16} /> {props.addLabel}
          </button>
        }
      />
      {props.headerExtra}
      {searchText && (
        <div className="toolbar">
          <SearchBox value={query} onChange={setQuery} />
        </div>
      )}
      <div className="card">
        <DataTable columns={allColumns} rows={filtered} rowKey={(r) => r.id} empty={`Chưa có ${props.entityName} nào.`} />
      </div>

      {editing && (
        <CrudForm
          title={editing.isNew ? props.addLabel : `Sửa ${props.entityName}`}
          fields={fields}
          isNew={editing.isNew}
          initial={editing.item}
          onClose={() => setEditing(null)}
          onSave={(item) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            upsert(collection, item as any);
            setEditing(null);
          }}
        />
      )}
    </>
  );
}

interface FormProps<T extends { id: string }> {
  title: string;
  fields: FieldDef<T>[];
  initial: T;
  isNew?: boolean;
  onSave: (item: T) => void;
  onClose: () => void;
}

function CrudForm<T extends { id: string }>({ title, fields, initial, onSave, onClose, isNew }: FormProps<T>) {
  const [form, setForm] = useState<T>(initial);
  const set = (key: keyof T, value: unknown) => setForm((f) => ({ ...f, [key]: value }));
  const valid = fields.every((f) => !f.required || (f.type === "password" && !isNew) || String(form[f.key] ?? "").trim() !== "");

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Huỷ</button>
          <button className="btn btn-primary" disabled={!valid} onClick={() => onSave(form)}>Lưu</button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSave(form);
        }}
      >
        <div className="form-row">
          {fields.map((f) => {
            const value = form[f.key];
            let control: ReactNode;
            if (f.type === "number") {
              control = <NumberInput value={Number(value) || 0} onChange={(v) => set(f.key, v)} step={f.step ?? 1} />;
            } else if (f.type === "select") {
              control = (
                <select className="select" value={String(value ?? "")} onChange={(e) => set(f.key, e.target.value)}>
                  {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              );
            } else if (f.type === "textarea") {
              control = <textarea className="textarea" value={String(value ?? "")} onChange={(e) => set(f.key, e.target.value)} />;
            } else if (f.type === "checkbox") {
              control = (
                <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input type="checkbox" checked={Boolean(value)} onChange={(e) => set(f.key, e.target.checked)} /> Có
                </label>
              );
            } else {
              control = <input className="input" type={f.type} value={String(value ?? "")} onChange={(e) => set(f.key, e.target.value)} />;
            }
            return (
              <div key={f.key} style={f.wide || f.type === "textarea" ? { gridColumn: "1 / -1" } : undefined}>
                <Field label={f.label + (f.required ? " *" : "")}>{control}</Field>
              </div>
            );
          })}
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
