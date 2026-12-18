# Hình cần tạo lại (2026-12-18, sau vòng 7)

Còn 1 khoá: **d9-guide-door-hold** (câu d9-q03, Đề 9).

- Lý do trượt: cửa trông như đang đóng; tay mời chỉ sai hướng; chỗ khách bước tới trông giống cửa thang máy, không thấy bàn ghế trong phòng.
- Prompt `p2` đã được viết lại thành góc nhìn ngang từ trong phòng: cửa gỗ mở rộng, bàn ghế ở nửa phải.
- Cách tạo: flux-2-dev. Đề 9 dùng tối đa 2 ảnh flux-2-dev, và ảnh này thay cho ảnh flux trước của cùng khoá nên vẫn trong giới hạn. Hôm nay đã hết hạn mức Workers AI.

Sau 7h sáng giờ VN, chạy lệnh:

    node scripts/gen-art.mjs scene d9-guide-door-hold --model @cf/black-forest-labs/flux-2-dev --steps 16

Sau đó pick ảnh và cho 2 reviewer duyệt. Nếu đạt thì Đề 9 đủ 30/30 và được phát hành.
