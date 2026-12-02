# ROADMAP — AURA CAFÉ ULTIMATE

Giai đoạn 2 đã thực hiện: Dashboard mới, QR/đặt món demo cùng trình duyệt, API queue MySQL chưa kiểm chứng thực tế, màn pha chế polling 3,5 giây và Analytics baseline (không phải AI/ML).

Giai đoạn tiếp: QR token ký + xác thực khách, schema orders chuẩn hóa, realtime push, thanh toán có webhook, huấn luyện AI có backtest, chatbot tool-based có phân quyền, kiểm thử E2E, nhiều chi nhánh, HTTPS.

---

# AI Café Ultimate — Lộ trình từ ZIP gốc

## Hoàn thành trong bản Giai đoạn 0–1

- Giữ toàn bộ 12 trang và giao diện của bản gốc.
- Chế độ **demo** (mặc định) vẫn chạy bằng localStorage, không cần MySQL; chỉ dùng để minh họa.
- Chế độ **database** sử dụng MySQL + Prisma, có AppState JSON versioned để chuyển dần từ AppStore cũ, cơ chế server-side login, cookie HttpOnly, phân quyền API, tài khoản lưu mật khẩu đã hash bằng scrypt và session token chỉ lưu dạng SHA256.
- API mutation dùng optimistic concurrency với `version` để ngăn ghi đè dữ liệu khi nhiều máy cùng cập nhật. Tồn kho được kiểm tra trên server trước khi bán, có nhật ký biến động kho. Giá hàng lấy từ server, không tin giá client.
- Giữ màn POS, nhập kho, báo cáo; sửa báo cáo lãi/lỗ từ cách trừ **toàn bộ nhập hàng** thành trừ **giá vốn món đã bán** (COGS), có cảnh báo hóa đơn cũ chỉ ước tính.
- Chưa cho phép xác nhận thanh toán thẻ/chuyển khoản trong chế độ DB vì chưa có gateway xác thực.
- Hướng dẫn setup Windows và chạy seed một lần, không đè dữ liệu.

## Giai đoạn 2 — Chuẩn hóa relational database

- Tách `AppState` thành các bảng thực: `Branch`, `Product`, `Ingredient`, `Recipe`, `StockBalance`, `StockMovement`, `Customer`, `Order`, `OrderItem`, `Payment`, `Supplier`, `StockReceipt`, `Expense`, `Employee`, `Attendance`, `Debt`, `AuditLog`.
- Thiết kế migrate **idempotent**, đối chiếu số lượng và giá trị trước/sau migrate. Không xóa `AppState` cho đến khi đã xác nhận đối chiếu.
- API theo resource `/api/orders`, `/api/stock`, `/api/products` thay dần `/api/actions`; khóa tồn theo chi nhánh, unique code với database, snapshot giá vốn.
- Kiểm tra đồng thời nhiều user, thao tác thay đổi mật khẩu và chi tiết audit log.

## Giai đoạn 3 — QR / bếp / realtime

- `CafeTable`, QR token khó đoán/đổi được; menu công khai; tạo đơn chờ xác nhận; bảo vệ chống spam.
- Màn hình KDS; trạng thái theo event; realtime (Ably/Socket.IO) thay polling 12 giây.
- Quy tắc giữ/trừ nguyên liệu ở bước nhất quán trong chu kỳ đơn hàng, hoàn kho khi huỷ.

## Giai đoạn 4 — Thanh toán / loyalty

- Tích hợp payOS có xác minh chữ ký webhook, idempotency, đối soát số tiền và mã đơn. Demo dùng Payment Simulator, không coi QR tĩnh là đã thanh toán.
- Voucher, tích điểm sau giao dịch thành công, hoàn điểm khi hoàn tiền.

## Giai đoạn 5 — AI có kiểm chứng

- Doanh thu theo ngày/giờ, baseline theo thứ trong tuần, backtest theo thời gian; MAE / WAPE; phân biệt dữ liệu demo và thật.
- Dự báo nhu cầu nhập từ lịch sử đơn, công thức nguyên liệu, lead time.
- Trợ lý hỏi đáp chỉ gọi bộ công cụ báo cáo đã phân quyền; không cho AI ghi dữ liệu hoặc chạy SQL tự do.

## Giai đoạn 6 — Đa chi nhánh và hoàn thiện đồ án

- Dữ liệu có `branchId`, quản lý nhân sự theo chi nhánh, dashboard tổng hợp, nhật ký bảo mật.
- Test API, E2E nhiều thiết bị, backup MySQL, CI/CD, tài liệu ERD + Sequence + Use Case + kịch bản demo.

## Hạn chế thực tế của bản 0–1

- Database **có thật** nhưng vẫn sử dụng một bản ghi JSON cho các bảng nghiệp vụ cũ. Chưa thể gọi đây là schema quan hệ hoàn thiện và không phù hợp cho khối lượng nhiều đơn lớn; đó là bước chuyển an toàn, tạm thời.
- Polling 12 giây không phải real-time push.
- Tài khoản demo `123456` chỉ dành cho môi trường thử nghiệm nội bộ; phải đổi trước khi triển khai Internet.
- Không có AI, QR, gateway, đa chi nhánh hoặc sao lưu tự động trong bản ZIP này.
