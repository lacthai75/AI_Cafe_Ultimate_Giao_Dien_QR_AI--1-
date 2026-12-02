interface Props {
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
  step?: number;
  min?: number;
}

/** Ô nhập số (tiền, số lượng). Trả về 0 khi để trống. */
export function NumberInput({ value, onChange, placeholder, step = 1, min = 0 }: Props) {
  return (
    <input
      className="input"
      type="number"
      inputMode="decimal"
      min={min}
      step={step}
      value={Number.isFinite(value) ? value : ""}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
    />
  );
}
