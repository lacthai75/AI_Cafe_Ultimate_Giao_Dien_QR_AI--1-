import { ReactNode } from "react";

interface Props {
  label: string;
  value: string;
  sub?: string;
  icon: ReactNode;
  tone?: "default" | "good" | "warn" | "bad";
}

export function StatCard({ label, value, sub, icon, tone = "default" }: Props) {
  return (
    <div className="card stat">
      <div className={`stat-icon ${tone === "default" ? "" : tone}`}>{icon}</div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  );
}
