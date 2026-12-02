import { ReactNode } from "react";

interface Props {
  tone?: "default" | "good" | "warn" | "bad" | "info";
  children: ReactNode;
}

export function Badge({ tone = "default", children }: Props) {
  return <span className={`badge${tone === "default" ? "" : ` badge-${tone}`}`}>{children}</span>;
}
