# TOEIC Part 7 Mini Test (Questions 147–175)

Trang web kiểm tra trực tuyến gồm 29 câu hỏi TOEIC Part 7 (147–175), tự động chấm điểm và trang Admin xem kết quả (passcode: bảo mật xác thực qua máy chủ).

## 1. Điền nội dung đề thi
Mở file `data.js` và thay thế các đoạn văn bản mẫu trong `window.TEST_PASSAGES` bằng nội dung bài đọc, câu hỏi và 4 lựa chọn `(A) (B) (C) (D)` tương ứng. Bảng đáp án chuẩn (`window.ANSWER_KEY`) đã được điền sẵn cho đủ 29 câu (147–175).

## 2. Đồng bộ kết quả tập trung qua Google Sheets (Tùy chọn nhưng khuyên dùng)
Vì GitHub Pages chỉ host web tĩnh, để giáo viên xem được kết quả của học viên nộp từ các máy khác nhau:
1. Tạo một Google Sheet mới.
2. Vào **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Dán toàn bộ nội dung file `google-apps-script/Code.gs` vào trình soạn thảo và lưu lại.
4. Chọn **Triển khai (Deploy) → Tệp triển khai mới (New deployment) → Ứng dụng web (Web app)**:
   - Thực thi với tư cách: **Tôi (Me)**
   - Ai có quyền truy cập: **Bất kỳ ai (Anyone)**
5. Copy **URL ứng dụng web** và dán vào `APPS_SCRIPT_URL` trong `config.js` (hoặc dán trực tiếp trong tab **Admin → Cấu hình đồng bộ Google Sheets**).
