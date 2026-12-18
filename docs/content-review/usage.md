# Token theo bộ đề (SPEC-11 AC-11-10)

Token agent lấy từ thông báo hoàn tất của từng agent (`subagent_tokens`, gồm cả phần đọc lại ngữ cảnh đã cache). % hạn mức đọc từ thẻ usage
(gói Max, bước 1 %). Phiên chính không có số token riêng, chỉ ước qua %.

Mốc so sánh (Đề 10, quy trình cũ, ước tính): ~1,5 triệu token agent/bộ (3 người soạn ~240k mỗi người, 2 reviewer × 2 loại × 3 vòng,
giai đoạn hình 7 vòng), vòng 1 chữ fail 7 / 6 câu.

## Đề 11 (quy trình SPEC-11)

Trước khi bắt đầu (2026-12-18): hạn mức 5 giờ 25 %, tuần 15 %.

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Cổng spec SPEC-11 (một lần cho quy trình) | 2 | 137 714 | lần 1 unclear, lần 2 pass |
| Cổng code+test SPEC-11 lần 1 (một lần cho quy trình) | 1 | 113 681 | AC-11-6 fail, AC-11-8 unclear, thiếu test |
| Cổng code+test SPEC-11 lần 2 | 1 | 79 914 | pass |
| Soạn phần 3 (30 câu chữ) | 1 | 153 322 | check sạch |
| Soạn phần 1 (25 câu có hình + prompt p2) | 1 | 220 362 | check sạch; đổi mã tình huống d11-q11 |
| Soạn phần 2 (25 câu, 5 có hình) | 1 | 225 868 | check sạch |

Mốc giữa (sau xây quy trình + soạn 80 câu, trước duyệt): hạn mức 5 giờ 36 % (+11), tuần 17 % (+2).

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Duyệt vòng 1 (80 mục: 50 chữ + 30 prepass), 2 reviewer × 2 nửa | 4 | 595 627 | a fail 7, b fail 8; hợp: 9 câu |
| Sửa 9 câu fail vòng 1 | 1 | 103 999 | check sạch |
| Duyệt vòng 2 (9 câu) | 2 | 177 144 | a fail 1 (q76), b pass 9 |
| Sửa q76 (vòng 2) | 1 | 61 130 | |
| Duyệt vòng 3 (1 câu) | 2 | 124 008 | pass |
