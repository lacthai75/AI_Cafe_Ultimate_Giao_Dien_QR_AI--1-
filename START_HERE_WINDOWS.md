# BẮT ĐẦU NHANH — AURA CAFÉ ULTIMATE GIAO DIỆN MỚI

## 1. Mở đúng thư mục, tránh lỗi ENOENT

**ZIP này đặt `package.json` ngay tại gốc**, không còn một thư mục `ai-cafe-ultimate` lồng bên trong như bản cũ.

- Giải nén `AI_Cafe_Ultimate_Giao_Dien_QR_AI.zip` vào thư mục riêng.
- VS Code → File → Open Folder → chọn thư mục vừa giải nén.
- Mở Terminal PowerShell, chạy `dir -Force` phải thấy `package.json` và `.env.example`.
- Nếu chưa thấy `package.json` thì bạn đang ở sai thư mục; dùng `cd` vào thư mục chứa nó rồi mới chạy npm.

## 2. Chạy bản demo trước, không cần MySQL

Chạy từng lệnh, theo thứ tự:

```powershell
npm install
Copy-Item .\.env.example .\.env.local
npm run db:generate
npm run dev
```

Nếu `.env.local` đã có từ trước, không cần ghi đè; đảm bảo `NEXT_PUBLIC_DATA_MODE=demo`.

Mở `http://localhost:3000`, đăng nhập **chu / 123456** (chỉ demo).

## 3. Thử các mục mới

- **Tổng quan:** Dashboard mới.
- **Bàn & đặt món QR:** chọn bàn, xem QR và mở giao diện khách.
- **Màn hình pha chế:** xử lý đơn, đánh dấu phục vụ/thu tiền mặt để tạo hóa đơn demo.
- **AI Analytics:** thống kê, dự báo baseline và đề xuất nhập hàng (**chưa phải AI/ML**).

Kịch bản đơn giản, không cần điện thoại:

1. Tab 1: vào `/qr-ban` → chọn Bàn 01 → mở trang khách.
2. Tab 2 **trong cùng trình duyệt**: chọn 2 cà phê sữa → Gửi đơn.
3. Tab 1: vào `/pha-che` → khoảng 3,5 giây đơn xuất hiện → bắt đầu pha chế → pha xong → phục vụ/thu tiền mặt.
4. Vào `/` để xem Dashboard và `/ai-analytics` để xem thống kê.

**Chế độ demo lưu localStorage.** Muốn quét QR bằng điện thoại khác cần MySQL và cấu hình mạng LAN như hướng dẫn trong README.

## 4. Gặp lỗi

- `ENOENT package.json`: đang mở sai thư mục. Chạy `dir -Force`.
- `Need to install prisma@8...`: trả lời `n`. Chạy `npm install` thành công tại thư mục có package.json, sau đó mới `npm run db:generate`.
- `EAI_AGAIN registry.npmjs.org`: vấn đề mạng, DNS hoặc proxy.
- `P1000 / P1001 / P1003`: sai mật khẩu / không kết nối được / chưa tạo MySQL (chỉ chế độ database).
- Không thấy đơn pha chế: tab đặt món và tab pha chế phải cùng trình duyệt trong chế độ demo.

Tất cả chi tiết khác có trong README.md. Không đưa file `.env.local` lên GitHub.
