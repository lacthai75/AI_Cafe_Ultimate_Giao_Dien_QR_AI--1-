import { addDays, toISODate } from "./format";
import type {
  Attendance,
  Customer,
  Data,
  Debt,
  Employee,
  Expense,
  Ingredient,
  Invoice,
  PaymentMethod,
  Product,
  StockIn,
  Supplier,
  User,
} from "./types";

/** Bộ sinh số ngẫu nhiên cố định để dữ liệu mẫu luôn giống nhau. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const users: User[] = [
  { id: "u1", name: "Nguyễn Văn Chủ", username: "chu", password: "123456", role: "owner", active: true },
  { id: "u2", name: "Trần Thị Quản Lý", username: "quanly", password: "123456", role: "admin", active: true },
  { id: "u3", name: "Lê Thu Ngân", username: "thungan", password: "123456", role: "cashier", active: true },
  { id: "u4", name: "Phạm Thủ Kho", username: "thukho", password: "123456", role: "storekeeper", active: true },
];

const ingredients: Ingredient[] = [
  { id: "i1", name: "Cà phê Robusta rang", unit: "kg", stock: 6.2, minStock: 3, cost: 180000 },
  { id: "i2", name: "Cà phê Arabica rang", unit: "kg", stock: 2.4, minStock: 2, cost: 320000 },
  { id: "i3", name: "Sữa tươi", unit: "lít", stock: 18, minStock: 10, cost: 32000 },
  { id: "i4", name: "Sữa đặc", unit: "lon", stock: 14, minStock: 8, cost: 24000 },
  { id: "i5", name: "Đường cát", unit: "kg", stock: 9, minStock: 4, cost: 22000 },
  { id: "i6", name: "Trà đen", unit: "kg", stock: 1.8, minStock: 1, cost: 150000 },
  { id: "i7", name: "Đào ngâm", unit: "hộp", stock: 5, minStock: 6, cost: 58000 },
  { id: "i8", name: "Bột matcha", unit: "kg", stock: 0.9, minStock: 0.5, cost: 650000 },
  { id: "i9", name: "Trân châu", unit: "kg", stock: 3.5, minStock: 2, cost: 60000 },
  { id: "i10", name: "Ly nhựa 500ml", unit: "cái", stock: 240, minStock: 150, cost: 700 },
  { id: "i11", name: "Kem whipping", unit: "hộp", stock: 4, minStock: 3, cost: 95000 },
  { id: "i12", name: "Bột cacao", unit: "kg", stock: 2.5, minStock: 1, cost: 180000 },
  { id: "i13", name: "Siro caramel", unit: "lít", stock: 2, minStock: 0.5, cost: 85000 },
  { id: "i14", name: "Vải ngâm", unit: "hộp", stock: 5, minStock: 2, cost: 50000 },
  { id: "i15", name: "Chanh tươi", unit: "kg", stock: 4, minStock: 1, cost: 30000 },
  { id: "i16", name: "Mật ong", unit: "lít", stock: 1.5, minStock: 0.5, cost: 150000 },
  { id: "i17", name: "Siro dâu", unit: "lít", stock: 2, minStock: 0.5, cost: 85000 },
  { id: "i18", name: "Muối biển", unit: "kg", stock: 1, minStock: 0.2, cost: 20000 },
  { id: "i19", name: "Bơ tươi", unit: "kg", stock: 3, minStock: 1, cost: 60000 },
  { id: "i20", name: "Đường đen", unit: "kg", stock: 2, minStock: 0.5, cost: 45000 },
];

const products: Product[] = [
  { id: "p1", name: "Cà phê đen", category: "Cà phê", price: 25000, emoji: "☕", active: true, recipe: [{ ingredientId: "i1", qty: 0.02 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p2", name: "Cà phê sữa", category: "Cà phê", price: 29000, emoji: "🥛", active: true, recipe: [{ ingredientId: "i1", qty: 0.02 }, { ingredientId: "i4", qty: 0.06 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p3", name: "Bạc xỉu", category: "Cà phê", price: 32000, emoji: "🧋", active: true, recipe: [{ ingredientId: "i1", qty: 0.015 }, { ingredientId: "i3", qty: 0.1 }, { ingredientId: "i4", qty: 0.05 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p4", name: "Americano", category: "Cà phê", price: 39000, emoji: "☕", active: true, recipe: [{ ingredientId: "i2", qty: 0.018 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p5", name: "Latte", category: "Cà phê", price: 45000, emoji: "🥛", active: true, recipe: [{ ingredientId: "i2", qty: 0.018 }, { ingredientId: "i3", qty: 0.18 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p6", name: "Cappuccino", category: "Cà phê", price: 45000, emoji: "☕", active: true, recipe: [{ ingredientId: "i2", qty: 0.018 }, { ingredientId: "i3", qty: 0.15 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p7", name: "Matcha latte", category: "Trà & Matcha", price: 49000, emoji: "🍵", active: true, recipe: [{ ingredientId: "i8", qty: 0.008 }, { ingredientId: "i3", qty: 0.2 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p8", name: "Trà đào cam sả", category: "Trà & Matcha", price: 42000, emoji: "🍑", active: true, recipe: [{ ingredientId: "i6", qty: 0.01 }, { ingredientId: "i7", qty: 0.25 }, { ingredientId: "i5", qty: 0.03 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p9", name: "Trà đen đá", category: "Trà & Matcha", price: 25000, emoji: "🧊", active: true, recipe: [{ ingredientId: "i6", qty: 0.01 }, { ingredientId: "i5", qty: 0.02 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p10", name: "Trà sữa trân châu", category: "Trà & Matcha", price: 39000, emoji: "🧋", active: true, recipe: [{ ingredientId: "i6", qty: 0.01 }, { ingredientId: "i3", qty: 0.12 }, { ingredientId: "i9", qty: 0.06 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p11", name: "Bánh croissant", category: "Bánh ngọt", price: 35000, emoji: "🥐", active: true, recipe: [] },
  { id: "p12", name: "Tiramisu", category: "Bánh ngọt", price: 48000, emoji: "🍰", active: true, recipe: [{ ingredientId: "i11", qty: 0.1 }] },
  { id: "p13", name: "Nước suối", category: "Khác", price: 12000, emoji: "💧", active: true, recipe: [] },
  { id: "p14", name: "Sinh tố bơ", category: "Khác", price: 45000, emoji: "🥑", active: true, recipe: [{ ingredientId: "i19", qty: 0.18 }, { ingredientId: "i3", qty: 0.05 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p15", name: "Espresso", category: "Cà phê", price: 32000, emoji: "☕", active: true, recipe: [{ ingredientId: "i2", qty: 0.036 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p16", name: "Cà phê muối", category: "Cà phê", price: 39000, emoji: "☕", active: true, recipe: [{ ingredientId: "i1", qty: 0.02 }, { ingredientId: "i4", qty: 0.04 }, { ingredientId: "i11", qty: 0.03 }, { ingredientId: "i18", qty: 0.001 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p17", name: "Mocha", category: "Cà phê", price: 49000, emoji: "🍫", active: true, recipe: [{ ingredientId: "i2", qty: 0.018 }, { ingredientId: "i3", qty: 0.15 }, { ingredientId: "i12", qty: 0.012 }, { ingredientId: "i11", qty: 0.02 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p18", name: "Caramel macchiato", category: "Cà phê", price: 52000, emoji: "🥤", active: true, recipe: [{ ingredientId: "i2", qty: 0.018 }, { ingredientId: "i3", qty: 0.18 }, { ingredientId: "i13", qty: 0.02 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p19", name: "Trà vải", category: "Trà & Matcha", price: 42000, emoji: "🧋", active: true, recipe: [{ ingredientId: "i6", qty: 0.01 }, { ingredientId: "i14", qty: 0.2 }, { ingredientId: "i5", qty: 0.015 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p20", name: "Trà chanh mật ong", category: "Trà & Matcha", price: 39000, emoji: "🍋", active: true, recipe: [{ ingredientId: "i6", qty: 0.01 }, { ingredientId: "i15", qty: 0.03 }, { ingredientId: "i16", qty: 0.025 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p21", name: "Trà dâu", category: "Trà & Matcha", price: 42000, emoji: "🍓", active: true, recipe: [{ ingredientId: "i6", qty: 0.01 }, { ingredientId: "i17", qty: 0.025 }, { ingredientId: "i15", qty: 0.015 }, { ingredientId: "i5", qty: 0.01 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p22", name: "Matcha đá xay", category: "Trà & Matcha", price: 55000, emoji: "🍵", active: true, recipe: [{ ingredientId: "i8", qty: 0.01 }, { ingredientId: "i3", qty: 0.16 }, { ingredientId: "i11", qty: 0.03 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p23", name: "Matcha trân châu", category: "Trà & Matcha", price: 52000, emoji: "🧋", active: true, recipe: [{ ingredientId: "i8", qty: 0.008 }, { ingredientId: "i3", qty: 0.12 }, { ingredientId: "i9", qty: 0.05 }, { ingredientId: "i5", qty: 0.015 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p24", name: "Cacao sữa đá", category: "Cà phê", price: 42000, emoji: "🍫", active: true, recipe: [{ ingredientId: "i12", qty: 0.015 }, { ingredientId: "i3", qty: 0.15 }, { ingredientId: "i4", qty: 0.03 }, { ingredientId: "i10", qty: 1 }] },
  { id: "p25", name: "Sữa tươi trân châu đường đen", category: "Trà & Matcha", price: 49000, emoji: "🧋", active: true, recipe: [{ ingredientId: "i3", qty: 0.2 }, { ingredientId: "i9", qty: 0.05 }, { ingredientId: "i20", qty: 0.03 }, { ingredientId: "i10", qty: 1 }] },
];

const customers: Customer[] = [
  { id: "c1", name: "Nguyễn Minh Anh", phone: "0905123456", points: 128, note: "Hay uống bạc xỉu" },
  { id: "c2", name: "Trần Quốc Bảo", phone: "0912345678", points: 64, note: "" },
  { id: "c3", name: "Lê Hồng Nhung", phone: "0938765432", points: 215, note: "Khách quen, thích ngồi tầng 2" },
  { id: "c4", name: "Công ty ABC", phone: "02363111222", points: 0, note: "Đặt nước cho văn phòng, thanh toán cuối tháng" },
];

const suppliers: Supplier[] = [
  { id: "s1", name: "Cà phê Tây Nguyên", phone: "0901000111", address: "Buôn Ma Thuột, Đắk Lắk", note: "Giao hàng thứ Hai và thứ Năm" },
  { id: "s2", name: "Công ty Sữa Đà Nẵng", phone: "0902000222", address: "Hải Châu, Đà Nẵng", note: "" },
  { id: "s3", name: "Tạp hoá Minh Phát", phone: "0903000333", address: "Thanh Khê, Đà Nẵng", note: "Đường, ly, ống hút" },
];

function buildInvoices(): Invoice[] {
  const rand = rng(42);
  const sellable = products.filter((p) => p.active);
  const methods: PaymentMethod[] = ["cash", "cash", "cash", "transfer", "transfer", "card"];
  const cashiers = ["Lê Thu Ngân", "Trần Thị Quản Lý"];
  const result: Invoice[] = [];
  const now = new Date();
  let counter = 1;
  for (let back = 13; back >= 0; back--) {
    const day = addDays(now, -back);
    const count = 9 + Math.floor(rand() * 9);
    for (let k = 0; k < count; k++) {
      const lines = 1 + Math.floor(rand() * 3);
      const items = Array.from({ length: lines }, () => {
        const p = sellable[Math.floor(rand() * sellable.length)];
        return { productId: p.id, name: p.name, price: p.price, qty: 1 + Math.floor(rand() * 2) };
      });
      const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
      const at = new Date(day);
      at.setHours(7 + Math.floor(rand() * 14), Math.floor(rand() * 60), 0, 0);
      if (back === 0 && at > now) at.setTime(now.getTime() - Math.floor(rand() * 3600000));
      result.push({
        id: `inv_seed_${counter}`,
        code: `HD${String(counter).padStart(5, "0")}`,
        createdAt: at.toISOString(),
        items,
        subtotal,
        discount: 0,
        total: subtotal,
        method: methods[Math.floor(rand() * methods.length)],
        cashier: cashiers[Math.floor(rand() * cashiers.length)],
        table: rand() > 0.5 ? `Bàn ${1 + Math.floor(rand() * 10)}` : "Mang đi",
      });
      counter++;
    }
  }
  return result;
}

function buildStockIns(): StockIn[] {
  const now = new Date();
  return [
    {
      id: "si1",
      code: "PN00001",
      date: toISODate(addDays(now, -9)),
      supplierId: "s1",
      lines: [
        { ingredientId: "i1", qty: 10, cost: 180000 },
        { ingredientId: "i2", qty: 4, cost: 320000 },
      ],
      total: 3080000,
      paid: 3080000,
      note: "",
    },
    {
      id: "si2",
      code: "PN00002",
      date: toISODate(addDays(now, -5)),
      supplierId: "s2",
      lines: [
        { ingredientId: "i3", qty: 30, cost: 32000 },
        { ingredientId: "i4", qty: 20, cost: 24000 },
      ],
      total: 1440000,
      paid: 900000,
      note: "Còn nợ 540.000đ",
    },
    {
      id: "si3",
      code: "PN00003",
      date: toISODate(addDays(now, -2)),
      supplierId: "s3",
      lines: [
        { ingredientId: "i5", qty: 10, cost: 22000 },
        { ingredientId: "i10", qty: 300, cost: 700 },
      ],
      total: 430000,
      paid: 430000,
      note: "",
    },
  ];
}

function buildExpenses(): Expense[] {
  const now = new Date();
  return [
    { id: "e1", date: toISODate(addDays(now, -12)), category: "Thuê mặt bằng", amount: 12000000, note: "Tiền thuê tháng này" },
    { id: "e2", date: toISODate(addDays(now, -8)), category: "Điện", amount: 2350000, note: "" },
    { id: "e3", date: toISODate(addDays(now, -8)), category: "Nước", amount: 380000, note: "" },
    { id: "e4", date: toISODate(addDays(now, -6)), category: "Internet", amount: 300000, note: "" },
    { id: "e5", date: toISODate(addDays(now, -3)), category: "Marketing", amount: 1500000, note: "In tờ rơi, quảng cáo Facebook" },
    { id: "e6", date: toISODate(addDays(now, -1)), category: "Sửa chữa", amount: 450000, note: "Sửa máy xay" },
  ];
}

function buildDebts(): Debt[] {
  const now = new Date();
  return [
    { id: "d1", type: "receivable", party: "Công ty ABC", amount: 1850000, paid: 0, due: toISODate(addDays(now, 7)), note: "Nước văn phòng tuần trước" },
    { id: "d2", type: "payable", party: "Công ty Sữa Đà Nẵng", amount: 540000, paid: 0, due: toISODate(addDays(now, 4)), note: "Phiếu nhập PN00002" },
    { id: "d3", type: "receivable", party: "Trần Quốc Bảo", amount: 210000, paid: 100000, due: toISODate(addDays(now, -2)), note: "Quá hạn" },
  ];
}

const employees: Employee[] = [
  { id: "emp1", name: "Lê Thu Ngân", position: "Thu ngân", phone: "0905111222", hourlyRate: 28000, active: true },
  { id: "emp2", name: "Phạm Thủ Kho", position: "Thủ kho", phone: "0905222333", hourlyRate: 30000, active: true },
  { id: "emp3", name: "Hoàng Pha Chế", position: "Pha chế", phone: "0905333444", hourlyRate: 32000, active: true },
  { id: "emp4", name: "Đặng Phục Vụ", position: "Phục vụ", phone: "0905444555", hourlyRate: 25000, active: true },
];

function buildAttendance(): Attendance[] {
  const rand = rng(7);
  const now = new Date();
  const result: Attendance[] = [];
  for (let back = 13; back >= 0; back--) {
    const date = toISODate(addDays(now, -back));
    employees.forEach((e) => {
      if (rand() > 0.15) {
        result.push({ id: `att_${e.id}_${date}`, employeeId: e.id, date, hours: 6 + Math.floor(rand() * 3) });
      }
    });
  }
  return result;
}

export function buildSeed(): Data {
  return {
    users,
    ingredients,
    products,
    customers,
    suppliers,
    invoices: buildInvoices(),
    stockIns: buildStockIns(),
    expenses: buildExpenses(),
    debts: buildDebts(),
    employees,
    attendance: buildAttendance(),
  };
}

const addedIngredientIds = new Set(["i12", "i13", "i14", "i15", "i16", "i17", "i18", "i19", "i20"]);
const addedProductIds = new Set(["p15", "p16", "p17", "p18", "p19", "p20", "p21", "p22", "p23", "p24", "p25"]);

export function mergeAddedDemoCatalog(data: Data): Data {
  const seed = buildSeed();
  const ingredientIds = new Set(data.ingredients.map((ingredient) => ingredient.id));
  const productIds = new Set(data.products.map((product) => product.id));
  return {
    ...data,
    ingredients: [...data.ingredients, ...seed.ingredients.filter((ingredient) => addedIngredientIds.has(ingredient.id) && !ingredientIds.has(ingredient.id))],
    products: [...data.products, ...seed.products.filter((product) => addedProductIds.has(product.id) && !productIds.has(product.id))],
  };
}
