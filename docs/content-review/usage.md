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

## Đề 12 (SPEC-11 v3: gói gọn + khung đã dùng + phiên ngắn theo `set-pipe next`)

Trước khi bắt đầu (2026-12-18 12:00 VN): hạn mức 5 giờ 46 %, tuần 18 %. Phiên điều phối mới, chỉ chạy `next` và giao agent.

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn phần 1 (25 câu có hình) | 1 | 214 910 | check sạch; gói 69,7k ký tự |
| Soạn phần 2 (25 câu, 5 có hình) | 1 | 228 188 | check sạch; gói 76,1k ký tự |
| Soạn phần 3 (30 câu chữ) | 1 | 224 485 | check sạch; gói 86,0k ký tự |
| Duyệt vòng 1 (80 mục: 50 chữ + 30 prepass, gói 239k ký tự), 1 reviewer/cả gói | 2 | 453 137 | a 208 842 (fail 3), b 244 295 (fail 6); hợp: 7 câu |
| Sửa 7 câu fail vòng 1 | 1 | 127 588 | check sạch; q17 đổi khoá cảnh `d12-chair-paint-split` |
| Duyệt vòng 2 (7 câu) | 2 | 170 357 | a 83 718 (fail q38: vẫn giống d1-q38), b 86 639 (pass 7) |
| Sửa q38 (vòng 2) | 1 | 96 608 | viết lại hẳn; mã tình huống → `inventory-shipping-halt` |
| Duyệt vòng 3 (1 câu) | 2 | 123 648 | a 60 927 (fail: furigana 棚卸 たなお), b 62 721 (pass) |
| Sửa q38 (vòng 3) | 1 | 57 707 | たなおろ ở 4 chỗ |
| Duyệt vòng 4 (1 câu) | 2 | 116 547 | a 58 063, b 58 484: pass |

Sau giai đoạn chữ (2026-12-18 12:30 VN): hạn mức 5 giờ 60 % (+14), tuần 20 % (+2). Ngữ cảnh phiên điều phối cuối giai đoạn ~126k
(Đề 11: ~310k).

Vòng 1 fail 7/80: trùng khung 6 (q17 ~ d9-q24, q35 ~ d9-q39, q37 ~ d5-q24, q38 ~ d1-q38, q51 ~ d9-q52/d5-q09, q71 ~ d4-q74), lời giải sai
nhân vật 1 (q26). 4 vòng duyệt (vòng 3–4 chỉ còn q38: bản viết lại lần 1 vẫn trùng khung, lần 2 sai furigana).

### Đánh giá giai đoạn chữ Đề 12 so với Đề 11 (AC-11-10)

| Tiêu chí | Đề 11 | Đề 12 | Thay đổi |
|---|---|---|---|
| Tổng token agent giai đoạn chữ | ~1,66M (soạn 600k + duyệt 897k + sửa 165k) | **1,81M** (soạn 668k + duyệt 864k + sửa 282k) | +9 % |
| Hạn mức 5 giờ / tuần | +17 % / +3 % (gồm cả xây SPEC-11) | +14 % / +2 % (chỉ bộ đề) | giảm, nhưng Đề 11 lẫn phần xây quy trình |
| Fail vòng 1 | 9/80 | 7/80 | −2 |
| Trùng khung (vòng 1) | 4 | 6 | +2 |

- **Token không giảm.** Duyệt vòng 1 giảm thật (595k/4 agent → 453k/2 agent, −24 %; gói 275k → 239k ký tự), nhưng bị bù bởi:
  soạn +11 % (gói người soạn thêm mục "Khung đã dùng", 70–86k ký tự), thêm 1 vòng duyệt, và sửa +71 %. Mỗi vòng duyệt 1 câu vẫn tốn
  ~58–63k/reviewer (sàn cố định: brief + gói + tra đề cũ), nên vòng 3–4 cho đúng 1 câu tốn 240k — tức 13 % cả giai đoạn.
- **Hạn mức tốt hơn chút.** Phiên điều phối ngắn (~126k ngữ cảnh so với ~310k) giúp +14 % hạn mức 5 giờ cho cả bộ. Đề 11 là +17 %
  nhưng gồm cả xây SPEC-11, nên không tách được phần tiết kiệm thật. Theo tuần thì ~2 %/bộ.
- **Chất lượng vòng 1 tốt hơn nhẹ (7 so với 9), nhưng trùng khung tăng (6 so với 4).** Danh mục "Khung đã dùng" chưa chặn được:
  cả 6 câu trùng với đề cũ (d1, d4, d5, d9), đều là loại khung người soạn tự chọn trong mã tình huống còn mở. Người soạn có ghi chú tránh
  khung cạn (q05, q60, q66 đều đạt). Chưa kiểm xem 6 khung bị trùng có nằm trong danh mục không — cần xem trước khi sửa AC-11-14.
- **Gợi ý tiếp:** (1) sinh "Khung đã dùng" từ điểm kiểm của cả 11 đề (không chỉ rút 60), hoặc cho máy kiểm so `similar` khung với
  câu mới trước khi tới reviewer; (2) câu sửa ở vòng ≥ 3 chỉ cần 1 reviewer chuyên điểm đã fail + 1 duyệt nhanh, hoặc gộp vào vòng hình,
  để bỏ sàn ~120k/vòng; (3) thêm vào máy kiểm phép so ruby của một từ với cách đọc đã dùng ở các đề khác (棚卸 たなお khác 16 chỗ たなおろ).

## Đề 13 (SPEC-11 v5: người soạn khai `nearest` + agent kiểm trùng khung trước vòng 1)

Trước khi bắt đầu (2026-12-18 ~14:10 VN): hạn mức 5 giờ 2 %, tuần 21 %. Phiên điều phối mới, chỉ chạy `next` và giao agent.

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn phần 1 (25 câu có hình) | 1 | 268 087 | check sạch; `nearest` đủ 25 |
| Soạn phần 2 (25 câu, 5 có hình) | 1 | 277 345 | check sạch, 1 cảnh báo `nearest`; đề xuất đổi mã q43 → `working-hours-policy` (điều phối đã đổi) |
| Soạn phần 3 (30 câu chữ) | 1 | 223 791 | check sạch; `nearest` đủ 30 |
| **Kiểm trùng khung** (`frames`: 80 câu mới, 1 024 câu cũ) | 1 | **194 436** | nghi 16 câu (q09, q11, q16, q17, q21, q22, q24, q27, q31, q37, q43, q45, q46, q48, q75, q78) |
| Sửa 16 câu nghi trùng khung | 1 | 163 098 | viết lại cả 16, không giữ câu nào |
| Duyệt vòng 1 (80 mục: 50 chữ + 30 prepass, gói 271k ký tự), 1 reviewer/cả gói | 2 | 529 878 | a 255 757 (fail 4), b 274 121 (fail 2); hợp: 6 câu |
| Sửa 6 câu fail vòng 1 | 1 | 96 286 | check sạch |
| Duyệt vòng 2 (6 câu) | 2 | 184 801 | a 91 683 (fail q21), b 93 118 (fail q21, q24) |
| Sửa q21, q24 (vòng 2) | 1 | 94 121 | q21 viết lại hẳn (cảnh mới `d13-store-visit-catalog`); q24 đổi câu hỏi |
| Duyệt vòng 3 (2 câu) | 2 | 133 283 | a 64 896, b 68 387: pass |

Sau giai đoạn chữ (2026-12-18 ~14:55 VN): hạn mức 5 giờ 21 % (+19), tuần 23 % (+2). Ngữ cảnh phiên điều phối cuối giai đoạn ~130k.

Vòng 1 fail 6/80: **trùng khung bộ cũ 3** (q13 ~ d8-q11, q21 ~ d11-q24, q58 ~ d11-q06), lặp điểm kiểm trong bộ 1 (q24 ~ q17, không tính
là trùng câu cũ), sai ngữ pháp が/に 1 (q26), sai furigana 閉/留 1 (q29). 3 vòng duyệt (vòng 2: q21 lại trùng d10-q23, q24 trùng d10-q26).

### Đánh giá giai đoạn chữ Đề 13 so với Đề 12 (AC-11-17)

| Tiêu chí | Đề 12 | Đề 13 | Ngưỡng AC-11-17 | Đạt? |
|---|---|---|---|---|
| Token agent kiểm khung | — | **194k** | ≤ 160k | **không** (+21 %) |
| Câu fail vì trùng khung ở vòng 1 | 6/80 | **3/80** | ≤ 2/80 | **không** (giảm một nửa) |
| Tổng token agent giai đoạn chữ | 1,81M | **2,17M** (soạn 769k + kiểm 194k + duyệt 848k + sửa 354k) | — | +20 % |
| Fail vòng 1 / số vòng duyệt | 7 / 4 | 6 / 3 | — | tốt hơn |
| Hạn mức 5 giờ / tuần | +14 % / +2 % | +19 % / +2 % | — | tệ hơn |

- **Trùng khung giảm một nửa nhưng chưa đạt ngưỡng.** Agent kiểm bắt được 16 câu và tất cả đều được viết lại. Sau đó vẫn còn 3 câu lọt:
  q13 bị agent kiểm xét rồi bỏ qua ("cùng chủ đề, điểm kiểm khác"); q58 (語彙・文法, trùng d11-q06) và q21 (trùng d11-q24) không bị nghi.
  q21 là câu agent kiểm đã nghi (≈ d10-q23). Người sửa viết lại nhưng câu mới lại trùng một câu khác (d11-q24). Bản sửa sau vòng 1
  quay về khung d10-q23, tới vòng 3 mới bỏ hẳn được bối cảnh danh thiếp. Khung "danh thiếp sau triển lãm" đã dùng 4 lần
  (d5-q59, d6-q27, d10-q23, d11-q24) nên mã tình huống `business-card-customer-list` coi như đã cạn.
- **Token tăng 20 %.** Phần thêm gồm kiểm khung 194k và sửa 16 câu 163k, cộng 357k, nhiều hơn phần bớt được nhờ ít vòng hơn
  (duyệt vòng 2–3 tốn 318k, Đề 12 tốn 411k). Gói duyệt vòng 1 cũng lớn hơn (271k so với 239k ký tự), vì có thêm `nearest` và `frameSuspect`.
- **Gợi ý tiếp:** (1) khoá mã tình huống đã dùng ≥ 4 lần (như `business-card-customer-list`) ngay từ phiếu, không để người soạn
  hay người sửa rơi lại vào khung đó; (2) với câu đã viết lại, cho agent kiểm so lần nữa chỉ với các câu này, thay vì đợi reviewer; (3) cắt
  `frames-old.md` theo mã tình huống hoặc chủ đề để agent kiểm về dưới 160k; (4) q58 cho thấy câu 語彙・文法 cũng trùng khung (cùng mẫu
  お知らせ + nhiễu gần y hệt). Agent kiểm nên so cả bộ nhiễu, không chỉ tình huống.
- **Còn treo:** q21 vẫn gán `business-card-customer-list` trong `_topics.json` dù nội dung đã thành đi xem cửa hàng. Gán tình huống
  mới thì độ lệch số lần dùng tình huống tăng lên 5 và test fail (người sửa đã thử rồi hoàn tác). Cần quyết khi làm Đề 14.
