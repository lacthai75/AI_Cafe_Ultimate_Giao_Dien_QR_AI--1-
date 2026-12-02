import { formatVND } from "@/lib/format";

interface Props {
  data: { label: string; value: number; highlight?: boolean }[];
}

function short(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}tr`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

export function BarChart({ data }: Props) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bars">
      {data.map((d) => (
        <div className="bar-col" key={d.label} title={`${d.label}: ${formatVND(d.value)}`}>
          <div className="bar-val">{short(d.value)}</div>
          <div className={`bar${d.highlight ? " today" : ""}`} style={{ height: `${(d.value / max) * 100}%` }} />
          <div className="bar-label">{d.label}</div>
        </div>
      ))}
    </div>
  );
}
