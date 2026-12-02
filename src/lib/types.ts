export type Role = "owner" | "admin" | "cashier" | "storekeeper";

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Chủ quán",
  admin: "Quản lý",
  cashier: "Thu ngân",
  storekeeper: "Thủ kho",
};

export interface User {
  id: string;
  name: string;
  username: string;
  password: string;
  role: Role;
  active: boolean;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  stock: number;
  minStock: number;
  cost: number; // giá vốn / đơn vị
}

export interface RecipeLine {
  ingredientId: string;
  qty: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  emoji: string;
  active: boolean; // false = tạm hết
  recipe: RecipeLine[];
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  points: number;
  note: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  address: string;
  note: string;
}

export type PaymentMethod = "cash" | "transfer" | "card" | "debt";

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cash: "Tiền mặt",
  transfer: "Chuyển khoản",
  card: "Thẻ",
  debt: "Ghi nợ",
};

export interface InvoiceItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
  cost?: number; // Giá vốn tại thời điểm bán, không thay đổi khi đổi công thức.
}

export interface Invoice {
  id: string;
  code: string;
  createdAt: string; // ISO
  items: InvoiceItem[];
  customerId?: string;
  subtotal: number;
  discount: number;
  total: number;
  method: PaymentMethod;
  cashier: string;
  table: string;
}

export interface StockInLine {
  ingredientId: string;
  qty: number;
  cost: number;
}

export interface StockIn {
  id: string;
  code: string;
  date: string; // yyyy-mm-dd
  supplierId: string;
  lines: StockInLine[];
  total: number;
  paid: number;
  note: string;
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  amount: number;
  note: string;
}

export type DebtType = "receivable" | "payable";

export interface Debt {
  id: string;
  type: DebtType;
  party: string;
  amount: number;
  paid: number;
  due: string;
  note: string;
}

export interface Employee {
  id: string;
  name: string;
  position: string;
  phone: string;
  hourlyRate: number;
  active: boolean;
}

export interface Attendance {
  id: string;
  employeeId: string;
  date: string;
  hours: number;
}

export interface Data {
  users: User[];
  ingredients: Ingredient[];
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  invoices: Invoice[];
  stockIns: StockIn[];
  expenses: Expense[];
  debts: Debt[];
  employees: Employee[];
  attendance: Attendance[];
}

/** Các bộ sưu tập có thể thêm/sửa/xoá theo kiểu CRUD chung. */
export type CollectionKey =
  | "users"
  | "ingredients"
  | "products"
  | "customers"
  | "suppliers"
  | "expenses"
  | "debts"
  | "employees";
