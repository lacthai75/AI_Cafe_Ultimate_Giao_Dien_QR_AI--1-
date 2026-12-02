import { ReactNode } from "react";

interface Props {
  label: string;
  children: ReactNode;
}

export function Field({ label, children }: Props) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}
