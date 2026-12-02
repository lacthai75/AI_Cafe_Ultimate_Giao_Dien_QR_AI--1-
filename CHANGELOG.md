# CHANGELOG

## v2.0.0-visual-demo — Giai đoạn 2

- Dashboard mới: hero, 4 KPI, doanh thu, lợi nhuận, top món, cảnh báo và lối tắt.
- Trang 12 bàn với QR thực sự tạo bằng `qrcode.react`, sao chép URL và chỉnh host LAN.
- Giao diện đặt món cho khách: thực đơn, số lượng, ghi chú, gửi đơn QR.
- Màn hình pha chế Kanban: chờ → đang pha → sẵn sàng → phục vụ, có hủy đơn.
- Chế độ Demo: đơn QR lưu localStorage, cập nhật giữa tab trình duyệt.
- Chế độ Database: API QR lưu MySQL qua AppState, có kiểm tra quyền, giá lấy từ server, giới hạn số lần gọi đơn và kiểm tra tồn kho kể cả đơn QR đang chờ.
- Khi phục vụ, backend tạo hóa đơn tiền mặt và cập nhật kho cùng transaction MySQL.
- Trang AI Analytics: dự báo baseline 7 ngày, gợi ý nhập nguyên liệu, hỏi đáp câu hỏi cố định. **Chưa phải mô hình AI học máy/LLM.**
- 9 unit test mới; tất cả **16/16 bài test đạt**.
- Giữ lại các nghiệp vụ cũ của Giai đoạn 1.

**Chưa làm:** WebSocket realtime, thanh toán online, AI học máy, chatbot LLM, QR token ký cho production, DB quan hệ đơn hàng riêng. Chưa chạy build thật / E2E / MySQL integration trong môi trường đóng gói vì thiếu kết nối npm registry.

## Giai đoạn 1

Bổ sung cấu hình MySQL/Prisma, backend API, session/role và kiểm tra nghiệp vụ POS/kho. Xem bản Giai đoạn 1 nếu cần lịch sử chi tiết.
