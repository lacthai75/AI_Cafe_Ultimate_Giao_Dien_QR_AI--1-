const vnd = new Intl.NumberFormat("vi-VN");

export function formatVND(n: number): string {
  return `${vnd.format(Math.round(n))}đ`;
}

export function formatNumber(n: number, digits = 2): string {
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits }).format(n);
}

/** yyyy-mm-dd theo giờ địa phương (không dùng toISOString để tránh lệch múi giờ). */
export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm} ${formatDate(toISODate(d))}`;
}

export function monthISO(d = new Date()): string {
  return toISODate(d).slice(0, 7);
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
