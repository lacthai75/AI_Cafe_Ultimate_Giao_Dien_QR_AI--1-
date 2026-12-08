# AURA CAFÉ ULTIMATE · UI + QR ORDERING + KITCHEN + ANALYTICS (Giai đoạn 2)

Đây là **bản nâng cấp trực tiếp** từ `AI_Cafe_Ultimate_Giai_Doan_1.zip` (Next.js 15 / React 19 / TypeScript). Giữ lại POS, thực đơn, kho, nhà cung cấp, nhân viên, công nợ, tài khoản, hóa đơn in và báo cáo hiện có. Bổ sung giao diện mới có thể mở và thao tác.

> **Lưu ý quan trọng:** Bản này chưa hoàn thành Gói 3. Chế độ DEMO dùng máy chủ Next.js để đồng bộ đơn QR trong mạng LAN; dữ liệu queue được giữ trong bộ nhớ máy chủ đến khi khởi động lại. Chế độ DATABASE có các API đơn QR dùng chung MySQL. Trạng thái được làm mới bằng polling 3,5 giây, **chưa phải WebSocket**. AI Analytics dùng thống kê baseline, **chưa phải mô hình ML hay chatbot LLM**. Thanh toán là **tiền mặt do nhân viên xác nhận**, chưa có cổng thanh toán thật.

## 1. Các màn hình mới

| URL | Đối tượng | Chức năng |
|---|---|---|
| `/` | Chủ quán/quản lý | Dashboard thiết kế mới, 4 KPI, biểu đồ 7 ngày, top món, lối tắt và cảnh báo |
| `/qr-ban` | Chủ quán/quản lý/thu ngân | Quản lý 12 bàn, QR riêng cho từng bàn, sao chép URL, chuyển sang giao diện khách |
| `/dat-mon/ban-01` ... `/dat-mon/ban-12` | Khách hàng, không cần đăng nhập | Chọn món, chọn số lượng, ghi chú, gửi đơn QR |
| `/pha-che` | Chủ quán/quản lý/thu ngân | Bảng Kanban 3 trạng thái: Đơn mới → Đang pha chế → Sẵn sàng → Đã phục vụ; hủy đơn |
| `/ai-analytics` | Chủ quán/quản lý | Dự báo baseline 7 ngày, đề xuất nhập kho, thống kê và hỏi đáp dựa trên câu hỏi cố định |

Các trang POS, thực đơn, kho, tài khoản... cũ vẫn nguyên.

## 2. Chạy ngay trên Windows — không cần MySQL

**Bản ZIP này không còn thư mục lồng nhau.** Giải nén, mở **chính thư mục vừa giải nén** trong VS Code. Kiểm tra `dir` phải thấy `package.json` và `.env.example`.

```powershell
npm install
Copy-Item .\.env.example .\.env.local
npm run db:generate
npm run dev
```

Mở `http://localhost:3000`, đăng nhập tài khoản demo **`chu` / `123456`**.

- Mặc định trong `.env.local`: `NEXT_PUBLIC_DATA_MODE=demo`.
- Vào **Bàn & đặt món QR** → chọn `Bàn 01` → mở link `http://localhost:3000/dat-mon/ban-01` trong **tab khác cùng trình duyệt** → thêm 1–2 món, gửi đơn.
- Vào **Màn hình pha chế** → chọn **Bắt đầu pha chế**, **Đã pha xong**, **Đã phục vụ & thu tiền**. Khi bấm hoàn tất, ứng dụng tạo hóa đơn demo và trừ nguyên liệu; dữ liệu hiển thị trên Dashboard.
- Vào **AI Analytics** → xem thống kê baseline và đề xuất nhập hàng.
- Nếu không cài Prisma từ npm, kiểm tra kết nối mạng và xác nhận đang ở thư mục có `package.json`. Không chấp nhận Prisma 8 RC được `npx` tự đề xuất khi chưa chạy `npm install` thành công.

### Lưu ý về QR trên điện thoại

`localhost` trên **điện thoại** không trỏ đến máy tính. Để quét và dùng bằng điện thoại khác:

1. Bật chế độ **MySQL** (phần dưới) để đơn được chia sẻ giữa các thiết bị.
2. Chạy Next trên máy chủ trong cùng mạng Wi-Fi: `npm run dev -- -H 0.0.0.0`.
3. Lấy IPv4 của máy tính bằng `ipconfig` (ví dụ `192.168.1.8`), kiểm tra firewall cho phép kết nối port 3000.
4. Trên màn **Bàn & đặt món QR**, chọn đúng giao diện Wi-Fi/LAN trong danh sách IP. Ứng dụng tự ưu tiên Wi-Fi; nếu điện thoại vẫn không truy cập được, nhập thủ công `http://192.168.1.8:3000` vào ô địa chỉ. Mã QR sẽ đổi theo địa chỉ đã chọn.
5. Máy tính và điện thoại phải cùng mạng Wi-Fi; firewall cần cho phép kết nối đến port 3000.

### Truy cập QR từ Internet

Để khách ngoài mạng quét QR được, đặt địa chỉ công khai trong `.env.local`:

```dotenv
NEXT_PUBLIC_APP_URL=https://qr-quan-cua-ban.example.com
NEXT_PUBLIC_DATA_MODE=database
```

Sau đó triển khai ứng dụng bằng HTTPS và MySQL, hoặc mở qua dịch vụ tunnel có HTTPS. Restart Next.js sau khi thay đổi `.env.local`. `NEXT_PUBLIC_APP_URL` phải trỏ đến website đang chạy; địa chỉ LAN hoặc `localhost` không truy cập được từ thiết bị ngoài mạng.

## 3. Chạy cùng MySQL 8 (cần cài & kiểm thử trên máy bạn)

Tạo database rỗng và account riêng trong MySQL:

```sql
CREATE DATABASE ai_cafe_ultimate CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'cafe_user'@'localhost' IDENTIFIED BY 'CHANGE_ME_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON ai_cafe_ultimate.* TO 'cafe_user'@'localhost';
```

Sửa `.env.local`:

```dotenv
NEXT_PUBLIC_DATA_MODE=database
DATABASE_URL="mysql://cafe_user:CHANGE_ME_STRONG_PASSWORD@127.0.0.1:3306/ai_cafe_ultimate"
```

> Với ký tự đặc biệt trong mật khẩu (`@`, `#`, `%`, `/`), phải URL-encode chúng trong `DATABASE_URL`.

```powershell
npm install
npm run db:generate
npm run db:sync
$env:ALLOW_DEMO_SEED="yes"
npm run db:seed
Remove-Item Env:ALLOW_DEMO_SEED
npm run dev
```

**Chỉ seed trên database mới, rỗng.** Không lặp `db:seed` trên dữ liệu quán thật. Kiểm tra `http://localhost:3000/api/health` phải trả JSON chứa `"database":"connected"` (khi kết nối thành công).

Database mode dùng lại bảng `AppState` của Giai đoạn 1. Queue QR nằm trong bản ghi `id = qr_orders_v2`, cập nhật theo version (CAS). Khi nhân viên đánh dấu `served`, server tạo invoice tiền mặt bằng `applyAction` và trừ nguyên liệu **cùng transaction** với việc cập nhật trạng thái QR. Dữ liệu ở `/pha-che` được polling mỗi 3,5 giây. Đây là giải pháp trung gian, chưa chuẩn hóa bảng quan hệ đơn hàng.

Các endpoint:
- `GET /api/qr/menu?table=ban-01`: công khai tên, giá, loại món; không gửi công thức/kho/khách hàng.
- `POST /api/qr/orders`: nhận `productId`, `qty`, `note`, `table`; server tự lấy giá, giới hạn request, kiểm tra tồn kho.
- `GET /api/qr/orders`: danh sách đơn cho nhân viên đã xác thực.
- `PATCH /api/qr/orders`: nhân viên đổi trạng thái, khi phục vụ ghi hóa đơn tiền mặt.

**Để triển khai trên Internet còn cần:** QR token ký/luân chuyển, rate-limit phân tán, chống bot, payment gateway được xác minh và E2E trên database thật. Chưa coi bản này là production.

## 4. Kiểm thử

```powershell
npm run typecheck
npm run test
npm run build
```

Kết quả môi trường tạo ZIP:
- **16/16 bài unit test nghiệp vụ/QR/analytics đạt**.
- TypeScript không báo lỗi khi kiểm tra **với khai báo kiểu tạm thời cho Prisma và qrcode.react**; đó không phải kiểm thử với các thư viện cài thật.
- **Chưa chạy được build đầy đủ/UI E2E/MySQL integration** do môi trường không truy cập npm registry để tải Prisma, qrcode.react và Next SWC. Bạn cần chạy lại trên Windows sau `npm install` thành công.

## 5. Giới hạn demo

- Demo vẫn lưu `cafe-manager:data:v1` và `ai-cafe-ultimate:qr-orders:v2` trong localStorage: chỉ đồng bộ các tab cùng trình duyệt, không an toàn cho nhiều máy.
- Khi phục vụ, nhân viên xác nhận đã nhận tiền mặt; chưa có thanh toán ngân hàng thật, voucher, đổi món, hoàn tiền.
- Giá cuối cùng ở chế độ MySQL được tính lại theo giá server khi xuất hóa đơn. Nếu giá đổi trong thời gian đơn chờ, phải đối soát với khách trước khi phục vụ.
- Dự báo hiện lấy doanh thu **cùng thứ của tuần trước** (fallback trung bình). Bộ seed chỉ tạo khoảng 14 ngày lịch sử. **Chưa phải mô hình AI/ML được huấn luyện.**
- Đề xuất nhập nguyên liệu dựa vào công thức hiện tại và hóa đơn lịch sử; chưa tự tạo phiếu mua hàng.
- Chế độ database Giai đoạn 1 vẫn lưu trạng thái nghiệp vụ trong JSON MySQL, chưa đạt mô hình kế toán hoặc đơn hàng chuẩn hóa.
- Không đẩy `.env.local` lên GitHub hoặc triển khai tài khoản demo công khai.

## 6. Tiếp tục phát triển

QR token ký, bảng `orders` và `order_items` riêng, realtime WebSocket/SSE, thanh toán có xác minh webhook, dự báo ML cần dữ liệu đủ dài và backtest, chatbot với API phân quyền, đa chi nhánh, E2E và HTTPS.
npm run build
npm start