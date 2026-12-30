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
  **Đã xử lý ở Đề 14:** q21 → `market-research-new-product` (mã cũ, 4 lần); để giữ trần 3 câu/chủ đề của Đề 13, q50 (báo cáo kết quả
  bán thử) → `sales-results-report`. Độ lệch vẫn ≤ 3, không đụng test.

## Đề 14 (SPEC-11 v5, phiếu tránh mã khung đã cạn)

Trước khi bắt đầu (2026-12-18 ~15:06 VN): hạn mức 5 giờ 22 %, tuần 23 %. Phiên điều phối mới, chỉ chạy `next` và giao agent.

Chuẩn bị: sửa treo d13-q21 (xem mục Đề 13). `planSet` có thêm `avoid`: mã trong `_plan.json` `avoidSituations` xếp sau mọi mã khác,
chỉ chọn khi hết lựa chọn (test `plan-set: tình huống trong avoid xếp sau cùng…`). Đặt `business-card-customer-list`. Phiếu Đề 14 không
còn mã này; trước khi sửa, planner xếp nó vào d14-q10 vì đó là mã ít dùng nhất.

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn phần 1 (25 câu có hình) | 1 | 283 930 | check sạch, 1 cảnh báo `nearest` để cố ý (q05 ↔ d4-q05); q09 `lunch-phone-duty-swap` giữ mã, viết khác |
| Soạn phần 2 (25 câu, 5 có hình) | 1 | 275 326 | check sạch; `nearest` đủ 25; q42, q48 giữ mã, viết khác khung đã cạn |
| Soạn phần 3 (30 câu chữ) | 1 | 214 069 | check sạch; `nearest` đủ 30 |
| **Kiểm trùng khung** (`frames`: 80 câu mới, 1 104 câu cũ) | 1 | **180 761** | nghi 9 câu (q08, q23, q28, q35, q38, q39, q48, q73, q78); 2 cặp sát nhưng bỏ qua (q18 ~ d6-q28, q09 ~ d4-q13) |
| **Sửa 9 câu nghi trùng khung** | 1 | **140 733** | viết lại cả 9; điều phối đổi mã q48 `sick-report-boss` → `leave-request` (xin nghỉ đi tái khám) |
| Duyệt vòng 1 (80 mục: 50 chữ + 30 prepass, gói 278k ký tự), 1 reviewer/cả gói | 2 | 506 432 | a 262 397 (fail 2), b 244 035 (fail 3); hợp: 3 câu |
| Sửa 3 câu fail vòng 1 | 1 | 92 514 | viết lại cả 3 (2 cảnh mới); điều phối đổi mã q04 → `guest-guide-to-room`, q08 → `line-inspection-safety` |
| Duyệt vòng 2 (3 câu) | 2 | 143 785 | a 73 365, b 70 420: pass |

Sau giai đoạn chữ (2026-12-18 ~15:40 VN): hạn mức 5 giờ 43 % (+21), tuần 26 % (+3). Con số 5 giờ gồm cả một phiên khác chạy song song
trong cùng thư mục (SPEC-12 giao diện), nên mức của riêng Đề 14 thấp hơn. Ngữ cảnh phiên điều phối cuối giai đoạn ~155k.

Vòng 1 fail 3/80: **trùng khung bộ cũ 2** (q04 ~ d3-q01 khách tự đăng ký ở lễ tân, chỉ reviewer b bắt; q08 ~ d11-q10, là câu agent kiểm đã
nghi, viết lại mà vẫn cùng khung), lặp điểm kiểm trong bộ 1 (q66 ~ q11 おつなぎします, không tính là trùng câu cũ). 2 vòng duyệt.

### Đánh giá giai đoạn chữ Đề 14 so với Đề 12, Đề 13 (AC-11-17)

| Tiêu chí | Đề 12 | Đề 13 | Đề 14 | Ngưỡng AC-11-17 | Đạt? |
|---|---|---|---|---|---|
| Token agent kiểm khung | — | 194k | **181k** | ≤ 160k | **không** (+13 %) |
| Câu fail vì trùng khung bộ cũ ở vòng 1 | 6/80 | 3/80 | **2/80** | ≤ 2/80 | **đạt** |
| Tổng token agent giai đoạn chữ | 1,81M | 2,17M | **1,84M** (soạn 773k + kiểm 181k + duyệt 650k + sửa 233k) | — | −15 % so với Đề 13 |
| Fail vòng 1 / số vòng duyệt | 7 / 4 | 6 / 3 | **3 / 2** | — | tốt nhất tới nay |
| Hạn mức 5 giờ / tuần | +14 % / +2 % | +19 % / +2 % | +21 % / +3 % (có phiên khác chạy cùng) | — | không so được trực tiếp |

- **Trùng khung đạt ngưỡng lần đầu (2/80), token kiểm khung vẫn vượt.** Kiểm khung tốn 181k, giảm 13k so với Đề 13 nhưng còn cao hơn
  ngưỡng 160k khoảng 13 %. Lý do là `frames-old.md` tăng lên 1 104 câu cũ (Đề 13: 1 024). Nếu không cắt gói, cứ thêm mỗi bộ thì kiểm khung
  lại đắt hơn.
- **Ít câu nghi hơn nên rẻ hơn.** Agent kiểm nghi 9 câu (Đề 13: 16), sửa tốn 141k (Đề 13: 163k). Vòng 1 chỉ fail 3 nên vòng 2 nhỏ (3 câu,
  144k), không có vòng 3. Tổng giai đoạn chữ về 1,84M, gần mức Đề 12.
- **Hai lỗ hổng còn lại:** (1) q08 là câu agent kiểm đã nghi; người sửa viết lại mà vẫn cùng khung, giống q21 ở Đề 13. Gợi ý (2) của Đề 13
  (cho agent kiểm so lần nữa chỉ các câu vừa viết lại) sẽ bắt được câu này trước vòng 1. (2) q04 (場面把握) không bị nghi; chỉ 1/2
  reviewer bắt. Câu cảnh lễ tân có nhiều câu cũ cùng bố cục, nên agent kiểm cần so cả bố cục cảnh, không chỉ lời thoại.
- **Mã tình huống lệch nội dung sau khi viết lại:** 3 lần ở Đề 14 (q04, q08, q48), điều phối tự đổi mã trong cùng chủ đề hoặc chủ đề còn chỗ.
  Nên để `set-pipe` nhắc kiểm mã mỗi khi người sửa đổi cảnh hay tình huống.
- **Gói người soạn chạm ngưỡng 100 000 ở Đề 15:** sau khi thêm Đề 14 vào kho, gói p3 của Đề 15 lên 110k ký tự (test AC-11-14/15/16 fail).
  SPEC-11 v6 thêm bậc rút: trích câu cũ cùng tình huống 600 → 400 ký tự (câu hỏi + phương án + đáp án vẫn giữ), p3 còn 89k. Ước tính
  cũ là Đề 20–30; bậc tiếp theo nếu lại vượt: chia phần 3 cho 2 người soạn.
- **Đề 15:** `avoidSituations` vẫn giữ `business-card-customer-list`. Bỏ khi mã này cần dùng lại để cân độ lệch.

## Đề 15 (SPEC-11 v6, gói người soạn ≤ 100k)

Trước khi bắt đầu (2026-12-18 ~16:20 VN): hạn mức 5 giờ 50 %, tuần 27 %. Gói người soạn p1/p2/p3 = 89 846 / 93 593 / 88 602 ký tự
(dưới 100k; p2 sát ngưỡng). Phiên điều phối mới, chỉ chạy `next` và giao agent.

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn phần 1 (25 câu có hình) | 1 | 265 373 | check sạch; `nearest` đủ 25; 25 cảnh mới |
| Soạn phần 2 (25 câu, 5 có hình) | 1 | 264 443 | check sạch; `nearest` đủ 25; q26 `sick-report-boss` viết khác khung đã cạn |
| Soạn phần 3 (30 câu chữ) | 1 | 233 531 | check sạch; `nearest` đủ 30; tự đổi 3 điểm kiểm ngữ pháp đã có trong kho (q56, q65, q68) |
| **Kiểm trùng khung** (`frames`: 80 câu mới, 1 184 câu cũ) | 1 | **207 138** | nghi 22 câu / 26 cặp (4 cặp chỉ "khá chắc") |
| **Sửa 22 câu nghi trùng khung** | 1 | **167 814** | viết lại 12 (q07, q10, q16, q18, q20, q43, q45, q47, q49, q57, q71, q80), giữ 10 có lý do (`frames-fixed.md`) |
| Duyệt vòng 1 (80 mục: 50 chữ + 30 prepass, gói 282k ký tự), 1 reviewer/cả gói | 2 | 541 732 | a 273 584 (fail 2), b 268 148 (fail 0); hợp: 2 câu |
| Sửa 2 câu fail vòng 1 | 1 | 69 343 | q16 viết lại; q47 đổi mốc ngày; điều phối đổi mã q16 `quick-meeting-time` → `report-ask-senior-review` |
| Duyệt vòng 2 (2 câu) | 2 | 143 438 | a 74 458 (fail q16), b 68 980 (fail q47) |
| Sửa 2 câu fail vòng 2 | 1 | 69 735 | đổi điểm kiểm cả 2; tự cập nhật `nearest.json` của 2 câu |
| Duyệt vòng 3 (2 câu) | 2 | 134 830 | a 65 886, b 68 944: pass |

Sau giai đoạn chữ (2026-12-18 ~17:00 VN): hạn mức 5 giờ 78 % (+28), tuần 31 % (+4). Có phiên khác chạy song song trong cùng thư mục
(SPEC-13/SPEC-16 giao diện), nên phần của riêng Đề 15 thấp hơn. Ngữ cảnh phiên điều phối cuối giai đoạn ~145k.

Vòng 1 fail 2/80: **trùng khung bộ cũ 1** (q16 ≈ d12-q19; q16 là câu đã viết lại sau kiểm khung để tránh d2-q16), lặp dữ kiện trong bộ 1
(q47 ≈ q39: cùng "hôm nay thứ Sáu, thứ Tư tuần sau, quy định 5営業日 nên quá hạn"; không tính là trùng câu cũ). 3 vòng duyệt: bản sửa vòng 1
của q16 lại ≈ d9-q29, của q47 lại ≈ d13-q19, mỗi câu chỉ 1/2 reviewer bắt.

Còn treo: q47 giữ mã `phone-inquiry-routing` (khách gọi đến, chuyển người phụ trách), nội dung hiện là nhân viên gọi trung tâm dịch nhờ dịch
tài liệu. Lệch nhẹ, chưa có mã khớp hơn trong cùng chủ đề; xem lại khi cân mã cho Đề 16. Reviewer góp ý p2 q16 "apologetic smile" của
người nam nên đổi thành "friendly smile": sửa khi làm hình.

### Đánh giá giai đoạn chữ Đề 15 so với Đề 12, 13, 14 (AC-11-17)

| Tiêu chí | Đề 12 | Đề 13 | Đề 14 | Đề 15 | Ngưỡng AC-11-17 | Đạt? |
|---|---|---|---|---|---|---|
| Token agent kiểm khung | — | 194k | 181k | **207k** | ≤ 160k | **không** (+29 %) |
| Câu fail vì trùng khung bộ cũ ở vòng 1 | 6/80 | 3/80 | 2/80 | **1/80** | ≤ 2/80 | **đạt** |
| Tổng token agent giai đoạn chữ | 1,81M | 2,17M | 1,84M | **2,10M** (soạn 763k + kiểm 207k + duyệt 820k + sửa 307k) | — | +14 % so với Đề 14 |
| Fail vòng 1 / số vòng duyệt | 7 / 4 | 6 / 3 | 3 / 2 | **2 / 3** | — | fail vòng 1 thấp nhất, nhưng thêm 1 vòng |
| Câu nghi trùng khung (agent kiểm) | — | 16 | 9 | **22** | — | nhiều nhất |
| Hạn mức 5 giờ / tuần | +14 % / +2 % | +19 % / +2 % | +21 % / +3 % | +28 % / +4 % (có phiên khác chạy cùng) | — | không so được trực tiếp |

- **Trùng khung vòng 1 tiếp tục giảm (1/80), nhưng vì agent kiểm nghi rộng hơn.** Agent nghi 22 câu (Đề 14: 9), nên phải sửa nhiều hơn
  (168k, Đề 14: 141k). Kho câu cũ càng lớn (1 184 câu) thì càng nhiều câu mới gần một câu cũ nào đó.
- **Token kiểm khung tăng lại (207k).** `frames-old.md` thêm 80 câu mỗi bộ; xu hướng 194k → 181k → 207k cho thấy không tự giảm được.
- **Thêm 1 vòng duyệt vì câu viết lại rơi vào khung khác.** q16 viết lại 3 lần, mỗi lần tránh một câu cũ lại trùng câu cũ khác
  (d2-q16 → d12-q19 → d9-q29). Đây là lỗ hổng (1) đã nêu ở Đề 13, 14: câu viết lại không được so khung lần nữa trước khi duyệt.
- **`nearest` không cập nhật sau khi viết lại** (reviewer b vòng 1 nêu 12 câu). Người sửa vòng 2 tự cập nhật; prompt sửa nên yêu cầu.

### Tổng kết 4 bộ Đề 12–15

- **Token trung bình mỗi bộ (giai đoạn chữ): ~1,98M** (1,81 / 2,17 / 1,84 / 2,10M). Soạn ổn định ~760–790k; duyệt vòng 1 (gói 80 mục)
  ~500–540k là khoản lớn thứ hai; kiểm + sửa khung ~320–370k từ khi thêm ở Đề 13.
- **Xu hướng trùng khung vòng 1: 6 → 3 → 2 → 1 trên 80.** Bước khai `nearest` + agent kiểm khung có tác dụng rõ. Nhưng chi phí kiểm khung
  tăng theo kho (1 024 → 1 104 → 1 184 câu cũ) và chưa bộ nào đạt ngưỡng 160k.
- **Đề xuất cho Đề 16 trở đi:**
  1. **Thu gọn `frames-old.md`:** mỗi câu cũ chỉ một dòng "việc + điểm kiểm" (bỏ trích lời thoại), hoặc chỉ đưa câu cũ cùng chủ đề/dạng với
     câu mới. Mục tiêu ≤ 160k và không tăng theo số bộ.
  2. **So khung lần 2 cho câu vừa viết lại** (sau sửa khung và sau mỗi vòng sửa): agent kiểm nhỏ chỉ với các câu đã đổi. Rẻ hơn một vòng
     duyệt (~135–145k) và chặn kiểu q16 Đề 15, q08 Đề 14, q21 Đề 13.
  3. **Prompt sửa câu yêu cầu cập nhật `nearest`** và nhắc kiểm mã tình huống khi đổi cảnh/việc (Đề 14: 3 mã lệch, Đề 15: 2).
  4. **Check lặp dữ kiện trong bộ:** cảnh báo khi hai câu cùng bộ dùng cùng quy định/mốc ngày (q47 ≈ q39).
  5. **Gói người soạn:** p2 Đề 15 đã 93,6k; thêm Đề 15 vào kho thì Đề 16 có thể vượt 100k. Chuẩn bị bậc rút tiếp theo (chia phần 3 hoặc rút
     trích câu cũ 400 → 300) trước khi `start 16`.

## Đề 16 (SPEC-11 v7: thẻ khung gọn, kiểm lại khung câu viết lại)

Ngày 2026-12-23. Phiên điều phối là phiên con, làm liền Đề 16–20; chỉ chạy `next` và giao agent. Gói người soạn p1/p2/p3 =
89 485 / 92 016 / 90 017 ký tự (dưới 100k, chưa cần bậc rút v7). `frames-old.md` 1 264 câu cũ, 249 130 ký tự (thẻ v7 ≤ 102).

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn phần 1 (25 câu có hình) | 1 | 265 997 | check sạch; đề xuất đổi mã q16 `lunch-phone-duty-swap` (khung đã cạn) → `ask-senior-help`, điều phối đổi |
| Soạn phần 2 (25 câu, 5 có hình) | 1 | 251 903 | check sạch |
| Soạn phần 3 (30 câu chữ) | 1 | 250 204 | check sạch; sau merge, check báo q75 trùng câu kết với q48 (ご検討いただけますと幸いです): điều phối đổi câu kết q75 |
| **Kiểm trùng khung** (80 câu mới, 1 264 câu cũ) | 1 | **161 215** | nghi 17 câu / 17 cặp; 4 lượt gọi công cụ (đọc mỗi file một lần) |
| Sửa 17 câu nghi | 1 | 153 970 | viết lại 13, giữ 4 (q13, q20, q23, q27); đổi khoá cảnh q01, q03; mã q01 → `trip-before-after-office` |
| **Kiểm lại khung** 13 câu viết lại (AC-11-19, `frames-pre`) | 1 | 158 493 | nghi 6 (q14, q38, q47, q56, q60, q65) |
| Sửa 6 câu | 1 | 131 456 | viết lại cả 6; mã q14 → `quote-conditions-email` |
| Duyệt vòng 1 (80 mục, gói 273k ký tự) | 2 | 528 524 | a 263 767 (fail 7), b 264 757 (fail 2); hợp: 8 câu |
| Sửa 8 câu fail vòng 1 | 1 | 111 704 | viết lại q06, q11, q20, q23, q72; sửa lời giải q55, q67; giữ q69, sửa q48 + q32 cho hết lộ đáp án; mã q20 → `price-revision-letter`, q23 → `system-rollout` |
| **Kiểm lại khung** 7 câu sửa (`frames-r1`) | 1 | 157 264 | nghi q72 ≈ d6-q48 |
| Sửa q72 | 1 | 80 709 | viết lại hẳn (tổng vệ sinh cuối năm); mã → `garbage-rules-facility` |
| Duyệt vòng 2 (10 mục) | 2 | 183 598 | a 93 029, b 90 569: pass |

Vòng 1 fail 8/80: **trùng khung bộ cũ 3** (q20 ≈ d6-q19, q23 ≈ d4-q76: cả hai là câu người sửa *giữ* sau kiểm khung, reviewer a không
chấp nhận lý do; q72 ≈ d11-q49: viết lại sau kiểm khung, lượt kiểm lại không bắt), đáp án chép lời dẫn 2 (q06, q11), lời giải sai 2 (q55, q67),
lộ đáp án qua câu khác trong bộ 1 (q69: お引き立て in nguyên ở q48 và q32). 2 vòng duyệt.

### Đánh giá giai đoạn chữ Đề 16 so với Đề 13–15 (AC-11-17, lần đầu chạy v7)

| Tiêu chí | Đề 13 | Đề 14 | Đề 15 | Đề 16 | Ngưỡng | Đạt? |
|---|---|---|---|---|---|---|
| Token agent kiểm khung (cả bộ) | 194k | 181k | 207k | **161k** | ≤ 160k | **sát, chưa đạt** (+0,8 %) |
| Câu fail vì trùng khung bộ cũ ở vòng 1 | 3/80 | 2/80 | 1/80 | **3/80** | ≤ 2/80 | **không** |
| Tổng token agent giai đoạn chữ | 2,17M | 1,84M | 2,10M | **2,44M** (soạn 768k + kiểm 477k + duyệt 712k + sửa 478k) | — | cao nhất |
| Fail vòng 1 / số vòng duyệt | 6 / 3 | 3 / 2 | 2 / 3 | **8 / 2** | — | fail nhiều hơn, ít vòng hơn Đề 15 |

- **Thẻ gọn có tác dụng về token:** kiểm khung cả bộ 207k → 161k (−22 %) dù kho tăng 1 184 → 1 264 câu; agent đọc mỗi file một lần
  (4 lượt công cụ). Còn vượt ngưỡng ~1k; bộ sau kho thêm 80 câu nên sẽ vượt rõ hơn nếu không lọc `frames-old` theo chủ đề/dạng.
- **Kiểm lại khung đắt gần bằng kiểm cả bộ** (158k, 157k), vì phần lớn token là đọc `frames-old.md`, không phải số câu mới. Hai lượt kiểm lại
  (316k) + sửa (212k) đắt hơn một vòng duyệt nhỏ (~184k). Lượt `pre` bắt được 6 câu viết lại vẫn trùng, lượt `r1` bắt q72; nhưng q72 bản `pre`
  đã lọt (≈ d11-q49) tới reviewer.
- **Lỗ hổng mới: câu "giữ" sau kiểm khung không được ai so lại.** q20, q23 người sửa giữ có lý do; reviewer a bác cả hai. Gợi ý: câu giữ đi kèm
  lý do vào lượt kiểm lại, hoặc khi agent kiểm "chắc" thì bắt buộc viết lại.
- **Lỗi không phải khung tăng** (đáp án chép lời dẫn, lời giải sai ngữ pháp, lộ đáp án chéo câu): 5/8 fail. Check lặp dữ kiện trong bộ
  (AC-11-21) chưa bắt được cụm お引き立て lặp giữa câu tài liệu và câu chọn từ.
- **Đề xuất cho Đề 17:** giữ v7 như cũ để có thêm số đo (người dùng chưa duyệt thay đổi quy trình); ghi lại token kiểm khung để xem xu hướng.

## Đề 17 (SPEC-11 v7, lần 2)

Ngày 2026-12-23. Gói người soạn p1/p2/p3 = 98 368 / 87 802 / 98 887 ký tự (sát 100k, chưa cần bậc rút). `frames-old.md` 1 344 câu cũ,
266 263 ký tự. Thêm `lunch-phone-duty-swap` vào `_plan.json` `avoidSituations` (Đề 16 q16 và Đề 17 q10 đều phải bỏ mã này).

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn phần 1 (25 câu có hình) | 1 | 266 689 | check sạch; q10 `lunch-phone-duty-swap` → `ask-senior-help` |
| Soạn phần 2 (25 câu, 5 có hình) | 1 | 270 224 | check sạch |
| Soạn phần 3 (30 câu chữ) | 1 | 251 584 | check sạch |
| **Kiểm trùng khung** (80 câu mới, 1 344 câu cũ) | 1 | **171 120** | nghi 26 câu / 26 cặp (1 cặp trong bộ q27 ~ q51) |
| Sửa 26 câu nghi | 1 | 272 739 | prompt thêm "ưu tiên viết lại" (bài học Đề 16); viết lại 25 + q51, giữ 2 (q25, q27); đổi 14 mã, 7 cảnh mới |
| **Kiểm lại khung** 25 câu (`frames-pre`) | 1 | 164 941 | nghi 4 (q11, q17, q33, q44) |
| Sửa 4 câu | 1 | 171 778 | viết lại hẳn cả 4; đổi 3 mã |
| Duyệt vòng 1 (80 mục, gói 288k ký tự) | 2 | 526 436 | a 254 153 (fail 2), b 272 283 (fail 2); hợp: 2 câu (cùng q38, q60) |
| Sửa 2 câu | 1 | 62 458 | sửa tối thiểu (chèn 1 lượt thoại, đổi 1 nhiễu) |
| **Kiểm lại khung** 2 câu (`frames-r1`) | 1 | 162 901 | 0 cặp |
| Duyệt vòng 2 (2 câu) | 2 | 126 314 | a 64 178, b 62 136: pass |

Tổng ~2,45M (soạn 788k + kiểm 499k + duyệt 653k + sửa 507k). Vòng 1 fail 2/80, **0 câu trùng khung bộ cũ**.

### Đánh giá Đề 17

- **Trùng khung vòng 1: 0/80, đạt ngưỡng** (Đề 16: 3). Viết lại mạnh tay (25/26 câu nghi, chỉ giữ 2 có lý do rõ) + lượt kiểm lại bắt thêm 4
  câu đã chặn hết. Hai câu giữ được cả 2 reviewer chấp nhận.
- **Token kiểm khung cả bộ 171k: không đạt** (Đề 16: 161k). Tăng theo kho (+80 câu cũ, +17k ký tự). Đúng như dự báo: không lọc
  `frames-old` thì mỗi bộ sau đắt hơn ~5–10k.
- **Lượt kiểm lại `r1` cho 2 câu sửa tối thiểu tốn 163k mà không thể bắt gì:** chỉ đổi 1 lượt thoại và 1 phương án nhiễu, khung câu không
  đổi. Đề xuất: chỉ chạy kiểm lại khi người sửa đổi việc/cảnh/điểm kiểm (khai trong câu trả lời hoặc so `nearest`), bỏ qua khi chỉ sửa lời
  giải/nhiễu. Hoặc lọc `frames-old` theo dạng câu của câu cần kiểm (2 câu ≠ 1 344 thẻ).
- **Sửa khung tốn nhiều hơn** (273k + 172k) vì viết lại nhiều câu và đổi cảnh; đổi lại vòng duyệt chỉ có 2 câu fail và vòng 2 rẻ (126k).
- **Cân mã sau khi sửa:** người sửa đổi 17 mã, đẩy 3 mã lên 8 lần (min 4 là `business-card-customer-list` đang tránh) → độ lệch 4 > 3, test
  plan-set fail. Điều phối cân lại: q30 → `production-capacity` (mã phiếu gốc), q57 → `trip-on-the-road`, q46 → `career-consultation`,
  q50 → `performance-review`. Prompt sửa nên nhắc "chỉ chọn mã dùng ≤ 6 lần" (hoặc `check` báo độ lệch ngay).

## Đề 18 (SPEC-11 v7, lần 3)

Ngày 2026-12-23. Gói người soạn p1/p2/p3 = 85 345 / 90 127 / 87 799 ký tự. `frames-old.md` 1 424 câu cũ, 282 882 ký tự.

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn phần 1 / 2 / 3 | 3 | 271 961 / 275 280 / 252 402 | check sạch cả 3; không đổi mã |
| **Kiểm trùng khung** (80 câu mới, 1 424 câu cũ) | 1 | **177 129** | nghi 21 câu / 21 cặp |
| Sửa 21 câu nghi | 1 | 191 001 | viết lại cả 21 nhưng giữ nguyên cảnh hình |
| **Kiểm lại khung** 21 câu (`frames-pre`) | 1 | 174 312 | nghi 10; 3 câu (q19, q45, q77) vẫn trùng đúng câu cũ cũ vì giữ cảnh |
| Sửa 10 câu | 1 | 165 245 | cho phép đổi cảnh; viết lại 9, giữ q15; mã q24 → `overseas-expansion`, q27 → `business-card-customer-list` (mã đang tránh; nội dung khác khung cũ) |
| Duyệt vòng 1 (80 mục, gói 282k ký tự) | 2 | 544 259 | a 276 472 (fail q27), b 267 787 (fail q44): đều lặp dữ kiện trong bộ |
| Sửa 2 câu (tối thiểu) | 1 | 68 475 | đổi nguồn địa chỉ, tên, giờ |
| Kiểm lại khung `r1` | 1 | 170 332 | vẫn lặp trong bộ cả 2 |
| Sửa 2 câu lần 2 | 1 | 93 291 | đổi điểm kiểm |
| Duyệt vòng 2 (2 câu) | 2 | 142 449 | q27 pass; q44 fail cả 2 (≈ d4-q40) |
| Sửa q44 | 1 | 73 132 | lần 4 |
| Kiểm lại khung `r2` | 1 | 169 260 | q44 ≈ d4-q40, d15-q78 |
| Viết lại q44, đổi tình huống | 1 | 74 455 | `phone-absent-colleague` → `workload-consult-boss` |
| Duyệt vòng 3 (q44) | 2 | 126 021 | a pass, b fail (không rõ người nữ là 松田) |
| Sửa q44 (1 câu ナレーター) | 1 | 63 397 | |
| Kiểm lại khung `r3` | 1 | 169 041 | 0 cặp |
| Duyệt vòng 4 (q44) | 2 | 119 837 | a 59 564, b 60 273: pass |

Tổng ~3,32M (soạn 800k + kiểm 860k + duyệt 933k + sửa 729k): đắt nhất từ trước tới nay. Vòng 1 fail 2/80, **0 câu trùng khung bộ cũ**.

### Đánh giá Đề 18

- **Trùng khung vòng 1 đạt lần thứ hai liên tiếp (0/80)**, fail vòng 1 chỉ 2. Phần chặn khung trước vòng 1 hiệu quả.
- **Chi phí đuôi rất lớn vì một câu (q44):** 4 vòng duyệt, 4 lượt kiểm lại (mỗi lượt ~170k dù chỉ 1–2 câu) → kiểm khung chiếm 860k, nhiều
  hơn cả soạn. Nguyên nhân: mã `phone-absent-colleague` đã cạn khung (mọi biến thể "gọi tìm người vắng" đều có câu cũ), người sửa cố giữ mã.
  Nên đưa mã này vào `avoidSituations` (đã làm cùng commit này) và dặn người sửa đổi tình huống sau lần viết lại thứ 2.
- **Kiểm khung cả bộ 177k (không đạt)**; xu hướng 161k → 171k → 177k theo kho.
- **Lượt kiểm lại có ích nhưng quá đắt cho 1 câu.** Đề xuất (cho người dùng quyết, chưa làm): cắt `frames-old` theo dạng câu + chủ đề của câu
  cần kiểm lại (1 câu 総合聴読解 chỉ cần ~100 thẻ cùng dạng, không cần 1 424) → mỗi lượt kiểm lại từ ~170k xuống dưới ~40k.

## Đề 19 (SPEC-11 v7, lần 4)

Ngày 2026-12-23. Gói người soạn p1/p2/p3 = 89 985 / 93 458 / 94 184 ký tự. `frames-old.md` 1 504 câu cũ, ~293 KB.

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn phần 1 / 2 / 3 | 3 | 263 937 / 274 511 / 256 007 | check sạch; q78 `deal-pipeline-priority` (khung cạn) → `business-card-customer-list` |
| **Kiểm trùng khung** (80 câu mới, 1 504 câu cũ) | 1 | **180 685** | nghi 16 câu / 16 cặp |
| Sửa 16 câu | 1 | 248 153 | viết lại cả 16, 9 cảnh mới |
| **Kiểm lại khung** 16 câu (`frames-pre`) | 1 | 177 717 | nghi 5 — đều trùng đúng câu cũ của lượt trước (bản sửa chỉ đổi bề mặt) |
| Sửa 5 câu | 1 | 140 243 | đổi hẳn việc; mã q09 → `workplace-accident-report`, q17 → `garbage-rules-facility`, q48 → `phone-absent-colleague` |
| Duyệt vòng 1 (80 mục, gói 278k ký tự) | 2 | 534 938 | a 272 672 (fail 0), b 262 266 (fail q71 ≈ d6-q72) |
| Sửa q71 | 1 | 79 631 | viết lại (giảm 5% đổi lấy bài 導入事例) |
| **Kiểm lại khung** `r1` (q71) | 1 | **71 532** | 0 cặp; `frames-old` vượt giới hạn đọc một lần, agent tự lọc theo dạng 総合読解 bằng grep/sed (lệch brief) |
| Duyệt vòng 2 (q71) | 2 | 120 328 | a 61 225, b 59 103: pass |

Tổng ~2,35M (soạn 794k + kiểm 430k + duyệt 655k + sửa 468k). Vòng 1 fail 1/80, **trùng khung bộ cũ 1/80** (đạt ≤ 2).

### Đánh giá Đề 19

- **Trùng khung vòng 1: 1/80, đạt.** Tổng token về gần mức Đề 15–17.
- **Kiểm khung cả bộ 181k, không đạt**; xu hướng 161 → 171 → 177 → 181k.
- **`frames-old.md` đã vượt giới hạn đọc một lần (~293 KB).** Agent kiểm lại tự lọc theo dạng câu và chỉ tốn 72k (so với ~170k khi đọc cả
  file) mà vẫn không bỏ sót (reviewer xác nhận q71 pass). Đây là bằng chứng thực tế cho đề xuất lọc `frames-old` theo dạng câu/chủ đề.
- **Câu viết lại vẫn trùng đúng câu cũ cũ** (cả 5 câu ở lượt kiểm lại): người sửa đổi bề mặt (tên, số, cảnh) mà giữ việc. Prompt lượt 2 nêu
  rõ "trùng đúng câu cũ đã nghi, đọc mọi câu cũ cùng mã trước" thì sửa được ngay.
- **Kho mã tình huống đã bão hoà:** hầu hết mã đã dùng 6–8 lần; khi cần đổi mã gần như không còn mã ≤ 6 trong cùng chủ đề. q48 buộc phải
  dùng `phone-absent-colleague` (mã vừa đưa vào `avoidSituations` sau Đề 18) và vẫn được cả 2 reviewer cho pass. Từ Đề 21 nên thêm mã
  tình huống mới vào `_topics.json` hoặc nới quy tắc độ lệch.

## Đề 20 (SPEC-11 v7, lần 5)

Ngày 2026-12-23. Gói người soạn p1/p2/p3 = 97 737 / 89 020 / 98 163 ký tự. `frames-old.md` 1 584 câu cũ, ~318 KB.

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn phần 1 / 2 / 3 | 3 | 257 390 / 295 282 / 243 708 | check sạch; điều phối tự sửa q38 (lặp lời thoại q23), q75 không đổi |
| **Kiểm trùng khung** (80 câu mới, 1 584 câu cũ) | 1 | **195 362** | nghi 44 câu / 44 cặp |
| Sửa q01–q50 / q51–q80 (2 lượt tuần tự) | 2 | 226 018 / 124 392 | viết lại 19 + 6, giữ 4 + 15; 9 cảnh mới; q42 → `business-card-customer-list` |
| **Kiểm lại khung** 25 câu (`frames-pre`) | 1 | 185 851 | nghi 6 (q13, q14, q15, q20, q23, q48) |
| Sửa 6 câu | 1 | 149 689 | viết lại cả 6, 5 cảnh mới |
| Duyệt vòng 1 (80 mục, gói 284k ký tự) | 2 | 489 614 | a 259 187 (fail 0), b 230 427 (fail q61: hai đáp án đúng) |
| Sửa q61 | 1 | 60 626 | đổi stem 費用が（　）います + nhiễu |
| **Kiểm lại khung** `r1` (q61) | 1 | 181 870 | q61 ≈ d15-q53 (giá đã gồm khoản nào) |
| Sửa khung q61 | 1 | 78 224 | viết lại hẳn: email cảm ơn nhận trực trưa, kiểm その代わり; mã → `lunch-phone-duty-swap` |
| Duyệt vòng 2 (q61) | 2 | 120 232 | a 60 235, b 59 997: pass |

Tổng ~2,61M (soạn 796k + kiểm 563k + duyệt 610k + sửa 639k). Vòng 1 fail 1/80, **trùng khung bộ cũ 0/80** (đạt ≤ 2).

### Đánh giá Đề 20

- **Trùng khung vòng 1: 0/80, đạt.** Fail duy nhất là lỗi hai đáp án đúng, không phải trùng khung.
- **Kiểm khung cả bộ 195k, không đạt**; xu hướng 161 → 171 → 177 → 181 → 195k, tăng đều theo kho. Số câu bị nghi tăng mạnh
  (Đề 19: 16 → Đề 20: 44), nên một người sửa không đủ ngữ cảnh: phải chia 2 lượt tuần tự.
- **Sửa 1 câu kéo theo cả lượt kiểm lại ~182k.** Sửa ngữ pháp q61 chỉ đổi stem và nhiễu, nhưng agent kiểm khung vẫn bắt được trùng với
  d15-q53, vì việc (báo giá, giá đã gồm gì) vẫn giữ nguyên.
- **Kho mã tình huống bão hoà rõ hơn:** khi viết lại q61, mã duy nhất ≤ 6 lần mà chủ đề trong đề còn chỗ là `lunch-phone-duty-swap`,
  dù mã này đang trong `avoidSituations`. Cả 2 reviewer cho pass vì điểm kiểm khác (liên từ, không phải nhờ hoặc từ chối đổi ca). Trước
  Đề 21 cần thêm mã tình huống mới.

## Đề 21 (SPEC-11 v8, lần 1)

Ngày 2026-12-29. Gói người soạn p1/p2/p3 = 43 083 / 49 191 / 52 319 ký tự. Kiểm khung 2 mảnh: `frames-old-s1/s2.md` = 80 029 / 42 888 ký tự.

| Pha | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn phần 1 / 2 / 3 | 3 | 257 531 / 261 333 / 218 125 | mã lớp 21, check sạch |
| **Kiểm trùng khung** (2 mảnh) | 2 | **146 940 / 108 043** | nghi 10 câu / 11 cặp; mỗi agent ≤ 160k (đạt) |
| Sửa 10 câu | 1 | 108 731 | viết lại q14, q18, q39 (q39 → `meeting-absent-catchup`), giữ 7 |
| Kiểm lại khung `pre` (3 câu, lọc FRAME_REL, 2 mảnh) | 2 | 142 956 / 87 446 | 0 nghi |
| Duyệt vòng 1 (80 mục) | 2 | 440 142 | a 244 326 (fail q12, q44), b 195 816 (fail q44) |
| Sửa q12, q44 | 1 | 72 498 | q12 đổi điểm kiểm; q44 sửa trích dẫn |
| Kiểm lại khung `r1` (2 câu, 2 mảnh) | 2 | 142 985 / 88 062 | q12 ≈ d2-q09 |
| Sửa khung q12 | 1 | 77 952 | viết lại hẳn: khách ngày mưa, nhận ô/áo; mã → `visitor-umbrella-coat`, cảnh mới |
| Duyệt vòng 2 (q12, q44) | 2 | 130 552 | a 66 286, b 64 266: pass |

Tổng ~2,25M (soạn 737k + kiểm 716k + duyệt 571k + sửa 259k). Vòng 1 fail 2/80, **trùng khung bộ cũ 1/80** (q12 ≈ d3-q10, đạt ≤ 2).

### Đánh giá Đề 21

- **Mã lớp 21 có tác dụng:** người sửa đổi mã không còn phải dùng mã tránh; `check` không báo lỗi luật mã lần nào.
- **Kiểm khung chia mảnh đạt ≤ 160k/agent** (147k/108k), nhưng tổng lượt cả bộ 255k (> ước 210k) vì mảnh 1 dài 1 110 dòng phải đọc 2 lần Read.
- **Lượt kiểm lại lọc theo FRAME_REL** vẫn ~230k cho 2–3 câu (2 mảnh × đọc lại câu mới); lọc chỉ giảm mảnh 2.
- **Agent kiểm khung bỏ sót q12 ≈ d3-q10** (lý do giữ chỉ so với d2-q09); reviewer bắt ở vòng 1.

## Đề 22 (SPEC-11 v9, nhóm 22–26)

| Bước | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn 3 phần (song song cùng cả nhóm) | 3 | 738 752 | p1 273 694, p2 232 784, p3 232 274 |
| Kiểm khung nhóm (lượt chung 22–26, chia đều 5 bộ) | 5/5 | ~154 000 | cả lượt 770 377 (câu mới + 4 mảnh câu cũ); nghi 6 câu Đề 22 |
| Sửa khung | 1 | 109 135 | viết lại 4, giữ 2 |
| Kiểm lại khung `pre` (4 câu, 2 mảnh) | 2 | 259 411 | nghi 3 |
| Sửa khung lần 2 | 1 | 89 457 | viết lại q17 (mã `projector-setup`), giữ q30/q32 |
| Duyệt vòng 1 (80 mục) | 2 | 538 548 | a 265 695, b 272 853: cả hai fail q53 |
| Sửa q53 | 1 | 67 762 | đổi điểm kiểm sang cụm 気 |
| Kiểm lại khung `r1` (q53) | 1 | 101 494 | 0 nghi |
| Duyệt vòng 2 (q53) | 2 | 123 912 | cả hai fail lời giải phương án 0 |
| Sửa lời giải q53 | — | 0 | sửa tay một câu lời giải theo đúng góp ý hai reviewer; thẻ khung không đổi nên `frames-r2.json` = `frames-r1.json` |
| Duyệt vòng 3 (q53) | 2 | 120 261 | pass |

Tổng ~2,30M. Vòng 1 fail 1/80; trùng khung bộ cũ ở vòng duyệt 1/80 (q53 ≈ d14-q61).

## Đề 23 (SPEC-11 v9, nhóm 22–26)

| Bước | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn 3 phần (song song cùng cả nhóm) | 3 | 789 817 | p1 282 350, p2 283 108, p3 224 359 |
| Kiểm khung nhóm (lượt chung 22–26, chia đều 5 bộ) | 5/5 | ~154 000 | nghi 23 câu Đề 23 |
| Đổi mã 23 ô + viết lại + sửa khung | 1 | 206 149 | lỗi planner (mã cùng dạng Đề 21), `reassign-codes` rồi viết lại 23 câu |
| Kiểm lại khung `pre` (23 câu, 2 mảnh) | 2 | 259 236 | nghi 7 |
| Sửa khung lần 2 | 1 | 120 762 | viết lại q17/q22/q50/q80, giữ q14/q42/q45 |
| Duyệt vòng 1 (80 mục) | 2 | 528 791 | a 264 374, b 264 417: fail q07, q10 |
| Sửa q07/q10 | 1 | 72 691 | |
| Kiểm lại khung `r1` | 2 | 246 840 | 0 nghi |
| Duyệt vòng 2 | 2 | 128 858 | pass |

Tổng ~2,51M. Vòng 1 fail 2/80.

## Đề 24 (SPEC-11 v9, nhóm 22–26)

| Bước | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn 3 phần (song song cùng cả nhóm) | 3 | 727 372 | p1 235 587, p2 256 738, p3 235 047 |
| Kiểm khung nhóm (lượt chung 22–26, chia đều 5 bộ) | 5/5 | ~154 000 | nghi 21 câu Đề 24 |
| Sửa khung | 1 | 144 113 | viết lại 5 (q13/q30/q33/q45/q68), giữ 16 |
| Kiểm lại khung `pre` (2 mảnh) | 2 | 276 767 | nghi q13, q33 |
| Sửa khung lần 2 | 1 | 87 501 | viết lại q13, giữ q33 |
| Duyệt vòng 1 (80 mục) | 2 | 466 365 | a 211 927 fail q47, b 254 438 fail q65 |
| Sửa q47/q65 | 1 | 72 002 | |
| Kiểm lại khung `r1` | 2 | 275 386 | nghi q47 ≈ d9-q41 |
| Sửa khung `r1` | 1 | 66 695 | giữ q47 |
| Duyệt vòng 2 | 2 | 128 297 | pass |

Tổng ~2,40M. Vòng 1 fail 2/80.

## Đề 25 (SPEC-11 v9, nhóm 22–26)

| Bước | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn 3 phần (song song cùng cả nhóm) | 3 | 824 610 | p1 264 321, p2 288 820, p3 271 469 |
| Kiểm khung nhóm (lượt chung 22–26, chia đều 5 bộ) | 5/5 | ~154 000 | nghi 27 câu Đề 25 |
| Sửa khung | 1 | 129 466 | viết lại q10, giữ 26 |
| Kiểm lại khung `pre` (q10, 2 mảnh) | 2 | 247 009 | q10 vẫn ≈ d8-q10 |
| Sửa khung lần 2 | 1 | 80 426 | viết lại hẳn q10 |
| Duyệt vòng 1 (80 mục) | 2 | 510 967 | a 265 226, b 245 741: cả hai fail q43 (thiếu năm) |
| Sửa q43 | 1 | 62 135 | thêm hạn hợp đồng vào lời thoại |
| Kiểm lại khung `r1` (q43) | 2 | 170 724 | nghi q43 ≈ d19-q28 |
| Sửa khung `r1` | 1 | 64 993 | giữ q43 |
| Duyệt vòng 2 | 2 | 126 705 | pass |

Tổng ~2,37M. Vòng 1 fail 1/80.

## Đề 26 (SPEC-11 v9, nhóm 22–26)

| Bước | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn 3 phần lần đầu (bỏ: lỗi planner) | 3 | 683 843 | p1 254 003, p2 241 574, p3 188 266 |
| Kiểm khung nhóm lượt chung (phần của Đề 26) | 5/5 | ~154 000 | nghi 48 câu, 54/80 ô trùng mã + dạng Đề 21 |
| Soạn lại 3 phần (kế hoạch mới) | 3 | 708 711 | p1 258 411, p2 247 832, p3 202 468 |
| Kiểm khung nhóm T = {26} | 4 | 522 229 | in 94 543 + 3 mảnh; nghi 29 câu |
| Sửa khung | 1 | 189 705 | viết lại 13, giữ 16 |
| Kiểm lại khung `pre` (13 câu, 2 mảnh) | 2 | 280 301 | nghi 8 |
| Sửa khung lần 2 | 1 | 158 552 | viết lại 6, giữ 2 |
| Duyệt vòng 1 (80 mục) | 2 | 510 121 | a 266 745 pass hết, b 243 376 fail q15/q24/q72 |
| Sửa 3 câu | 1 | 105 313 | |
| Kiểm lại khung `r1` | 2 | 258 118 | 0 nghi |
| Duyệt vòng 2 (3 câu) | 2 | 145 151 | cả hai fail q15 (lặp dữ kiện q50) |
| Sửa q15 | 1 | 75 604 | |
| Kiểm lại khung `r2` | 2 | 246 833 | 0 nghi |
| Duyệt vòng 3 | 2 | 127 860 | pass |

Tổng ~4,17M (gồm ~0,84M bản đầu bị bỏ). Vòng 1 fail 3/80.

## Đề 27 (SPEC-11 v11, nhóm 27–30)

| Bước | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn 3 phần (song song cùng cả nhóm) | 3 | 817 268 | p1 280 644, p2 343 835, p3 192 789 |
| Kiểm khung nhóm (lượt chung 27–30, chia đều 4 bộ) | 5/4 | ~176 000 | nghi 8 câu Đề 27 |
| Sửa khung | 1 | 130 027 | viết lại q04/q14/q30/q62, giữ 4 |
| Kiểm lại khung `pre` (3 mảnh) | 3 | 372 997 | nghi q30/q62 |
| Sửa khung lần 2 | 1 | 75 189 | giữ cả hai |
| Duyệt vòng 1 (80 mục) | 2 | 567 480 | a 282 320 fail q39/q74/q77 (trùng chéo Đề 29/30), b 285 160 fail q66 |
| Sửa 4 câu (chỉ phía Đề 27, câu đối ứng giữ) | 1 | 141 620 | |
| Kiểm lại khung `r1` | 3 | 365 602 | nghi q39/q66/q77 |
| Sửa khung `r1` | 1 | 105 853 | viết lại q39/q77, giữ q66 |
| Duyệt vòng 2 (4 câu) | 2 | 154 521 | pass |
| Kiểm lại khung q39/q77 (thêm) | 2 | 256 468 | q39 ≈ d9-q30 |
| Viết lại q39 (chung agent với d28-q18) | ½ | ~62 700 | kiểm kê thiết bị cuối năm |
| Kiểm lại khung q39 | 2 | 255 222 | 0 nghi |
| Duyệt vòng 3 | 2 | 129 034 | pass |

Tổng ~3,61M. Vòng 1 fail 4/80.

## Đề 28 (SPEC-11 v11, nhóm 27–30)

| Bước | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn 3 phần (song song cùng cả nhóm) | 3 | 725 976 | p1 270 631, p2 258 366, p3 196 979 |
| Sửa câu trùng nguyên văn chéo trường (check) | 1 | 61 545 | q29/q37/q64 |
| Kiểm khung nhóm (lượt chung 27–30, chia đều 4 bộ) | 5/4 | ~176 000 | nghi 4 câu Đề 28 |
| Sửa khung | 1 | 98 251 | viết lại q18/q45/q77, giữ q27 |
| Kiểm lại khung `pre` (2 mảnh) | 2 | 279 215 | nghi q18/q77 |
| Sửa khung lần 2 | 1 | 88 243 | viết lại q18/q77 (q77 → `seminar-postpone-notice`) |
| Duyệt vòng 1 (80 mục) | 2 | 536 543 | a 261 958 fail q15/q23, b 274 585 fail q15/q66; hợp 3 câu |
| Sửa 3 câu | 1 | 85 928 | |
| Kiểm lại khung `r1` | 3 | 363 664 | nghi q23 |
| Sửa khung `r1` | 1 | 63 446 | giữ q23 |
| Duyệt vòng 2 (3 câu) | 2 | 146 860 | pass |
| Kiểm lại khung q18/q77 (bản lần 2 chưa kiểm) | 2 | 279 540 | q18 ≈ d14-q48/d17-q39/d2-q44 |
| Viết lại q18 (chung agent với d27-q39) | ½ | ~62 700 | đăng ký câu lạc bộ (→ `club-activity-invite`) |
| Kiểm lại khung q18 | 2 | 279 253 | 0 nghi |
| Duyệt vòng 3 | 2 | 127 498 | pass |

Tổng ~3,37M. Vòng 1 fail 3/80.

## Đề 29 (SPEC-11 v11, nhóm 27–30)

| Bước | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn 3 phần (song song cùng cả nhóm) | 3 | 740 504 | p1 242 257, p2 268 415, p3 229 832 |
| Kiểm khung nhóm (lượt chung 27–30, chia đều 4 bộ) | 5/4 | ~176 000 | nghi 13 câu / 16 cặp |
| Sửa khung | 1 | 131 422 | viết lại q01/q27/q33, giữ 10 (gồm q39/q77, đối ứng d27-q77/q39 do Đề 27 viết lại) |
| Kiểm lại khung `pre` (2 mảnh) | 2 | 286 571 | nghi q27/q33 |
| Sửa khung lần 2 | 1 | 92 580 | viết lại q27 (cửa phụ cho nhà thầu), giữ q33 |
| Kiểm lại khung q27 (thêm) | 2 | 253 977 | 0 nghi |
| Duyệt vòng 1 (80 mục) | 2 | 514 635 | a 265 624 fail q26 (hình mâu thuẫn lời thoại, máy ảnh lộ đáp án), b 249 011 pass hết |
| Sửa q26 (chung agent với sửa khung Đề 30) | ½ | ~63 400 | chuyển cảnh sang bàn trưởng ban |
| Kiểm lại khung `r1` (q26) | 2 | 253 929 | 0 nghi |
| Duyệt vòng 2 | 2 | 124 317 | pass |

Tổng ~2,64M. Vòng 1 fail 1/80.

## Đề 30 (SPEC-11 v11, nhóm 27–30)

| Bước | Agent | Token | Ghi chú |
|---|---|---|---|
| Soạn 3 phần (song song cùng cả nhóm) | 3 | 778 280 | p1 250 396, p2 280 810, p3 247 074 |
| Kiểm khung nhóm (lượt chung 27–30, chia đều 4 bộ) | 5/4 | ~176 000 | nghi 19 câu / 19 cặp |
| Sửa khung (chung agent với d29-q26) | ½ | ~63 400 | viết lại q22/q26/q60, giữ 16 (gồm q36: đối ứng d27-q74 do Đề 27 viết lại) |
| Kiểm lại khung `pre` (3 mảnh) | 3 | 366 123 | nghi q22 ≈ d27-q60/d28-q21, q26 ≈ d27-q64 |
| Sửa khung lần 2 (chỉ phía Đề 30) | 1 | 113 506 | q22 → khách định đổi nhà cung cấp máy cà phê, q26 → gặp khách ở sân ga |
| Kiểm lại khung q22/q26 (thêm) | 2 | 279 126 | 0 nghi |
| Duyệt vòng 1 (80 mục) | 2 | 534 345 | a 273 891, b 260 454: pass hết |

Tổng ~2,31M. Vòng 1 fail 0/80.
