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

Sau giai đoạn chữ (2026-12-18): hạn mức 5 giờ 42 % (+17 từ đầu), tuần 18 % (+3). Gồm cả xây quy trình SPEC-11 và phiên chính dài (~310k ngữ cảnh).

### Đánh giá giai đoạn chữ Đề 11

- Token agent giai đoạn chữ: soạn 600k + duyệt 3 vòng 897k + sửa 165k ≈ **1,66 triệu** — **không giảm** so với quy trình cũ
  (~0,7M soạn + ~0,8–1M duyệt). Gói duyệt 275k ký tự, trong đó `compare` chiếm 46 %; mỗi reviewer ~130–175k token vì đọc cả gói.
- Chất lượng: vòng 1 fail 9/80 (a 7 / b 8), ngang Đề 6–9 (8/4/10/2). Lỗi máy kiểm được (ruby số đếm, thứ trong tuần, trùng chữ) = 0
  khi tới reviewer; lỗi còn lại đều là phán đoán (trùng khung 4, logic 1, lời giải 2, lộ đáp án 1, level 1). 3 vòng như cũ.
- Theo hạn mức tuần: cả giai đoạn chữ + xây quy trình ≈ 3 %. Phiên chính dài là phần tốn hạn mức 5 giờ nhiều nhất.
