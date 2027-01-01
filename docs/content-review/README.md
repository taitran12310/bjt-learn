# Kết quả kiểm định nội dung

Mỗi mục (từ vựng, câu hỏi) phải được **2 reviewer AI độc lập**, khác người soạn, cùng đánh `pass` đúng `hash` của nội dung hiện tại
(sha256 của JSON chuẩn hoá, bỏ trường `review`). Dòng sau của cùng một mục thắng dòng trước. Quy trình: [content-guide.md](../content-guide.md).

| Reviewer | Số dòng | Vòng 1 | Vòng 2 (mục đã sửa) |
|---|---|---|---|
| reviewer-a | 135 | 125 mục: 124 pass, 1 fail | 10 mục: 10 pass |
| reviewer-b | 135 | 125 mục: 124 pass, 1 fail | 10 mục: 10 pass |

Kết quả cuối: **125/125 mục đã kiểm định** (ngày 2026-12-13). Chưa có giáo viên bản xứ duyệt.

## Lỗi đã bắt và đã sửa

- j1-v07 (reviewer-a): example.vi dịch 明日までに là "trước ngày mai" — tiếng Việt hiểu là trước ngày mai (tức trong hôm nay), sai nghĩa までに (hạn chót bao gồm ngày mai). Sửa: "Chúng tôi sẽ gửi bảng báo giá chậm nhất là trong ngày mai."
- j4-q11 (reviewer-b): passage.title "お知らせ" has kanji 知 without furigana (guide: passage has furigana; j3-q11/j2-q11 titles do). Fix: "お{知|し}らせ". Content, answer (index 1) and explanations are otherwise correct.

Ngoài 2 lỗi trên, vòng 1 có các góp ý không làm sai đáp án nhưng vẫn được sửa để chính xác hơn:
- Dịch `までに` thành "chậm nhất là" thay vì "trước" (j1-q03, j1-q11).
- `課長` dịch thống nhất là "trưởng ban", `部長` là "trưởng phòng" (j2-q04, j2-q05, j1p-q04, j1p-q07).
- j2-v12: "gọi lại" thành "liên lạc lại" (ご連絡いたします).
- j2-q06: bỏ năm trong tiêu đề bảng cho khớp lời thoại (今年度).
- j1-q03: biểu tượng 📧 thành 📞 (tình huống gọi điện).

Mọi mục đã sửa được cả 2 reviewer duyệt lại ở vòng 2.

## Bộ đề thi thử: lỗi theo bộ (SPEC-7 AC-7-11)

Mỗi bộ đề (đã phát hành hoặc đang soạn) có một dòng. Số liệu đếm từ `reviewer-a.json` / `reviewer-b.json` (50 câu chữ mỗi bộ; 30 câu có
hình được duyệt chính thức ở giai đoạn hình). "Vòng" = số lượt duyệt nhiều nhất của một câu.

| Bộ | Trạng thái | Vòng duyệt chữ | Câu fail (reviewer-a / reviewer-b) | Loại lỗi |
|---|---|---|---|---|
| de-1 | phát hành | 3 | 3 / 1 | trùng tình huống trong bộ (d1-q72/d1-q17), quá giống câu luyện (d1-q65), giải thích sai (d1-q45) |
| de-2 | phát hành | 3 | 4 / 2 | quá giống câu luyện hoặc bộ khác (d2-q51, d2-q55), giải thích nêu dữ kiện không có (d2-q44, d2-q76), phương án nhiễu vẫn đúng (d2-q62) |
| de-3 | phát hành | 3 | 3 / 0 | furigana đặt sai chỗ với số đếm (d3-q72, d3-q73, d3-q76); giai đoạn hình: vòng 1 fail 17/30 → vòng 3 (p2) 14/17 → vòng 4 1/3 → vòng 6 (flux-2-dev) 2/2, 30/30 |
| de-4 | phát hành | 4 | 4 / 9 | quá giống bộ khác hoặc câu luyện (d4-q33, d4-q63, d4-q64 ba vòng, d4-q73, d4-q80), trùng tình huống trong bộ (d4-q77/d4-q23), giờ tàu phi thực tế (d4-q49), furigana số đếm (d4-q36, d4-q53, d4-q74, d4-q78); giai đoạn hình: vòng 1 fail 15/30 → vòng 3 (p2) 12/14 → vòng 4 2/3 → vòng 6 (flux-2-dev) 1/1, 30/30 |
| de-5 | phát hành | 3 | 3 / 0 | quá giống câu cùng tình huống ở bộ trước (d5-q38 hai vòng, d5-q74), lặp tình huống trong bộ (d5-q53/d5-q22); giai đoạn hình: vòng 1 fail 12/30 → vòng 3 (p2, 3 ứng viên) 11/12 → vòng 4 (Workers AI, p2 v7) 1/1, 30/30 |
| de-6 | phát hành | 2 | 2 / 3 | hình lặp bộ cũ (d6-q01 ≈ d1-q05), cùng điểm kiểm (d6-q10 ≈ d1-q54), lặp tình huống trong bộ (d6-q67/d6-q14), số 3 của 3階 (さんがい) để ngoài ruby (d6-q41, q74; sửa luôn d1-q18, d3-q16, d4-q50, j4-v08/q04/q07/q11), thứ ngày sai (d6-q75); câu hình fail 2 / 4; giai đoạn hình: vòng 1 fail 11/30 → vòng 3 (p2) 9/11 → vòng 6 (flux-2-dev) 2/2, 30/30 |
| de-7 | phát hành | 3 | 3 / 0 | lặp chi tiết trong bộ (d7-q12/d7-q38 cấm chụp ảnh dây chuyền), cùng khung với bộ cũ (d7-q47 ≈ d4-q38, d7-q61 ≈ d3-q69), thiếu câu dẫn (d7-q38), lời giải nêu điều lời thoại không nói (d7-q17, thêm vòng 3); câu hình fail 1 / 2; giai đoạn hình: vòng 1 fail 11/30 (chữ giả, đảo vai, đồng hồ/lịch) → vòng 3 prompt p2 (SPEC-8 v5) 3 ứng viên/khoá, chọn trước rồi 2 reviewer: 11/11 đạt, 30/30 |
| de-8 | phát hành | 2 | 2 / 2 | hình/khung lặp bộ cũ (d8-q01 ≈ d4-q15, q04 ≈ d6-q04, q11 ≈ d2-q15, q21 ≈ d1-q25, q25 ≈ d6-q21), lặp trong bộ (q17/q43, q20/q49), lời giải nêu chức vụ không có (q32), trích sai phương án (q08); câu hình fail 4 / 6; giai đoạn hình: vòng 1 fail 12/30 → vòng 3 (p2) 7/9 → vòng 4 2/5 → vòng 5 (đổi cảnh d8-q28; SPEC-8 v9) 1/3 → vòng 7 (đổi cảnh d8-q22, 1 ảnh flux-2-dev) 2/2, 30/30 |
| de-9 | phát hành | 2 | 1 / 2 | cùng khung bộ cũ (d9-q31 ≈ d1-q46 loại ngày làm từ xa), lặp tình huống (d9-q72 ≈ d5-q24, d9-q35 tiệc chào mừng sếp đến muộn); sửa thêm prompt hình d9-q27 (số bộ tài liệu); câu hình fail 0 / 0; giai đoạn hình: d9-q03 (giữ cửa) trượt tới vòng 7, vòng 8 (flux-2-dev, p2 góc nhìn trong phòng) 2/2, 30/30 |
| de-10 | phát hành | 3 | 7 / 6 | bộ thử người soạn Sonnet: hai đáp án đúng (q18, q62, q78), tiếng Nhật không tự nhiên (q33, q39), ruby số đếm (q71, q78), trích sai audio (q19), hình lệch lời (q07), trùng bộ cũ (q03, q42, q72, q79), mâu thuẫn trong bài khi sửa (q72); câu hình fail 4 / 4; giai đoạn hình: vòng 1 fail 13/30 → vòng 3 (p2) 9/11 → vòng 4 2/4 → vòng 5 2/2, 30/30 |
| de-11 | xong chữ (chờ hình) | 3 | 4 / 5 | quy trình SPEC-11 (máy kiểm + gói ngữ cảnh); cùng khung bộ cũ (d11-q41 ≈ d9-q34, q45 ≈ d4-q50, q75 ≈ d6-q71, q76 ≈ d6-q72, q76 thêm vòng 3), lời giải trích sai (q27) hoặc sai người (q25), sai logic số ngày (q49), đáp án lộ do dài/chép stem (q14), sai level (q60 〜たばかりに ≈ J2); câu hình fail 3 / 3 |
| de-12 | xong chữ (chờ hình) | 4 | 3 / 6 | SPEC-11 v3 (phiên ngắn `set-pipe next`, gói gọn, khung đã dùng); cùng khung bộ cũ (d12-q17 ≈ d9-q24, q35 ≈ d9-q39, q37 ≈ d5-q24, q38 ≈ d1-q38, q51 ≈ d9-q52, q71 ≈ d4-q74), lời giải sai người (q26); q38 viết lại vẫn trùng khung (vòng 2) rồi sai furigana 棚卸 (vòng 3), pass vòng 4; câu hình fail 1 / 2 |
| de-13 | xong chữ (chờ hình) | 3 | 4 / 2 | SPEC-11 v5 (khai `nearest` + agent kiểm trùng khung trước vòng 1: nghi 16, viết lại cả 16); vẫn cùng khung bộ cũ (d13-q13 ≈ d8-q11, q21 ≈ d11-q24, q58 ≈ d11-q06), lặp trong bộ (q24 ≈ q17), sai ngữ pháp が/に (q26), sai furigana 閉/留 (q29); q21 viết lại vẫn trùng d10-q23, q24 trùng d10-q26 (vòng 2), pass vòng 3; câu hình chưa duyệt |
| de-14 | xong chữ (chờ hình) | 2 | 2 / 3 | SPEC-11 v5 (khai `nearest` + agent kiểm trùng khung: nghi 9, viết lại cả 9); phiếu tránh `business-card-customer-list` (`_plan.json` avoidSituations); vẫn cùng khung bộ cũ (d14-q04 ≈ d3-q01, q08 viết lại vẫn ≈ d11-q10), lặp điểm kiểm trong bộ (q66 ≈ q11 おつなぎします); pass vòng 2; câu hình chưa duyệt |
| de-15 | xong chữ (chờ hình) | 3 | 2 / 0 | SPEC-11 v6 (khai `nearest` + agent kiểm trùng khung: nghi 22 câu/26 cặp, viết lại 12, giữ 10); vẫn cùng khung bộ cũ (d15-q16 viết lại sau kiểm khung ≈ d12-q19, vòng 2 lại ≈ d9-q29; q47 vòng 2 ≈ d13-q19), lặp dữ kiện trong bộ (q47 ≈ q39 hạn 5営業日); pass vòng 3; câu hình chưa duyệt |
| de-16 | xong chữ (chờ hình) | 2 | 7 / 2 | SPEC-11 v7 (thẻ khung gọn + kiểm lại khung câu viết lại: kiểm 80 câu nghi 17, viết lại 13, giữ 4; kiểm lại 13 nghi 6, viết lại cả 6); vẫn cùng khung bộ cũ (d16-q20 ≈ d6-q19 và q23 ≈ d4-q76, cả hai là câu người sửa "giữ" sau kiểm khung; q72 viết lại sau kiểm khung vẫn ≈ d11-q49, kiểm lại không bắt), đáp án chép lời dẫn (q06, q11), lời giải sai ngữ pháp (q55 Aの以外, q67 ところです), lộ đáp án qua câu khác trong bộ (q69 お引き立て in ở q48, q32); kiểm lại khung sau vòng 1 bắt thêm q72 ≈ d6-q48; pass vòng 2; câu hình chưa duyệt |
| de-17 | xong chữ (chờ hình) | 2 | 2 / 2 | SPEC-11 v7 (kiểm khung 80 câu nghi 26, viết lại 25 + q51, giữ 2; kiểm lại 25 nghi 4, viết lại cả 4; 14 + 3 mã tình huống đổi theo nội dung); vòng 1 không câu nào trùng khung bộ cũ; cả 2 reviewer cùng bắt: hội thoại thiếu một lượt nói (q38), phương án nhiễu vẫn đúng 心苦しい次第ですが (q60); pass vòng 2; câu hình chưa duyệt |
| de-18 | xong chữ (chờ hình) | 4 | 1 / 1 | SPEC-11 v7 (kiểm khung 80 câu nghi 21, viết lại cả 21; kiểm lại 21 nghi 10, viết lại 9, giữ 1); vòng 1 không câu nào trùng khung bộ cũ, chỉ lặp dữ kiện trong bộ (q27 ≈ q30 lấy địa chỉ trên danh thiếp, q44 ≈ q17 khách gọi tìm người 営業部 vắng); sửa tối thiểu vẫn lặp (kiểm lại bắt), q44 viết lại rơi vào khung d4-q40 (vòng 2, cả 2 reviewer) rồi d15-q78 (kiểm lại) → đổi hẳn sang `workload-consult-boss`; vòng 3 thiếu dữ kiện người nữ là 松田 (1/2 reviewer); pass vòng 4; câu hình chưa duyệt; mẫu reviewer 3 đợt 4 (2027-01-01) bắt d18-q41 cùng khung + điểm kiểm d15-q31 (ngày nghỉ → hôm sau) → viết lại (giữ ngày tới, kiểm buổi giao), 2 reviewer pass vòng 5 |
| de-19 | xong chữ (chờ hình) | 2 | 0 / 1 | SPEC-11 v7 (kiểm khung 80 câu nghi 16, viết lại cả 16, 9 cảnh mới; kiểm lại 16 nghi 5 — cả 5 vẫn trùng đúng câu cũ đã nghi — viết lại cả 5, đổi 3 mã); vòng 1 còn 1 câu cùng khung bộ cũ (d19-q71 ≈ d6-q72 xin giảm 1割 bị từ chối, có phương án thay; chỉ reviewer-b bắt); pass vòng 2; câu hình chưa duyệt |
| de-20 | xong chữ (chờ hình) | 2 | 0 / 1 | SPEC-11 v7 (kiểm khung 80 câu nghi 44, viết lại 25, giữ 19, 14 cảnh mới; kiểm lại 25 nghi 6, viết lại cả 6); vòng 1 không còn câu cùng khung bộ cũ, chỉ 1 fail hai đáp án đúng (d20-q61 入る/入れる, reviewer-b bắt) → sửa xong lại ≈ d15-q53 khi kiểm lại khung → viết lại hẳn (liên từ その代わり, mã `lunch-phone-duty-swap` dù đang trong `avoidSituations`); pass vòng 2; câu hình chưa duyệt |
| de-21 | xong chữ (chờ hình) | 2 | 2 / 0 | SPEC-11 v8 (mã tình huống lớp 21; kiểm khung 2 mảnh nghi 10, viết lại q14/q18/q39, giữ 7; kiểm lại `pre` 0 nghi); vòng 1 fail 2: d21-q12 cùng khung d3-q10 (agent kiểm khung bỏ sót) và d21-q44 lời giải trích câu không có trong audio; sửa → kiểm lại `r1` thấy q12 vẫn gần d2-q09 → viết lại hẳn (khách ngày mưa, nhận ô/áo, mã `visitor-umbrella-coat`); pass vòng 2; câu hình chưa duyệt |
| de-22 | xong chữ (chờ hình) | 3 | 1 / 0 | SPEC-11 v9, nhóm 22–26 (soạn song song 5 bộ, kiểm khung nhóm 1 lượt + 4 mảnh câu cũ; nghi 6 câu, viết lại q17/q30/q32/q35, giữ q10/q12; kiểm lại `pre` nghi 3, viết lại q17 (mã → `projector-setup`), giữ q30/q32); vòng 1 fail 1: d22-q53 trùng điểm kiểm + bộ phương án d14-q61 → viết lại (cụm 気, đáp án 気がつきました); vòng 2 fail 1 chỉ ở lời giải phương án 0 (気をつける đi với に) → sửa lời giải, thẻ khung không đổi nên dùng lại kết quả kiểm lại `r1` (0 nghi); pass vòng 3; câu hình chưa duyệt |
| de-23 | xong chữ (chờ hình) | 2 | 2 / 0 | SPEC-11 v9, nhóm 22–26 (lỗi planner: 11 ô trùng mã + dạng với Đề 21 → `reassign-codes` đổi mã 23 ô nghi rồi viết lại cùng lượt sửa khung nhóm; nghi 23 câu/27 cặp, viết lại cả 23; kiểm lại `pre` nghi 7, viết lại q17/q22 (mã → `expo-materials-shipping`)/q50/q80, giữ q14/q42/q45); vòng 1 fail 2 (q07, q10) → sửa, kiểm lại `r1` 0 nghi; vòng 2 pass |
| de-24 | xong chữ (chờ hình) | 2 | 2 / 0 | SPEC-11 v9, nhóm 22–26 (kiểm khung nhóm nghi 21 câu/23 cặp, viết lại q13/q30/q33 (→ `mentor-assignment`)/q45 (→ `iso-certification-renewal`)/q68 (→ `purchase-approval-limit`), giữ 16; kiểm lại `pre` nghi q13/q33, viết lại q13, giữ q33); vòng 1 fail 2: d24-q47 furigana 一列 (ひとれつ → いちれつ), d24-q65 trùng điểm kiểm + phương án j1-q09 → đổi điểm kiểm sang 今後の参考; kiểm lại `r1` nghi q47 ≈ d9-q41 → giữ (khác logic đáp án); vòng 2 pass |
| de-25 | xong chữ (chờ hình) | 2 | 1 / 0 | SPEC-11 v9, nhóm 22–26 (kiểm khung nhóm nghi 27 câu/28 cặp, viết lại q10, giữ 26; kiểm lại `pre` q10 vẫn ≈ d8-q10 → viết lại hẳn (chỉ ra lỗi báo cáo của cấp trên, nhờ xác nhận)); vòng 1 fail 1: d25-q43 không rõ năm nên phí huỷ có hai đáp án → thêm 「契約期間は来年の3月末まで」; kiểm lại `r1` nghi q43 ≈ d19-q28 → giữ (khác dạng + cách tính); vòng 2 pass |
| de-26 | xong chữ (chờ hình) | 3 | 3 / 0 | SPEC-11 v9, nhóm 22–26 (lỗi planner: 54/80 ô trùng mã + dạng với Đề 21, nghi 48 câu ≥ 30 → lập kế hoạch lại cả bộ và soạn lại 3 phần; lượt khung nhóm riêng T = {26} nghi 29 câu/44 cặp, viết lại 13, giữ 16; kiểm lại `pre` nghi 8, viết lại q15/q25/q42/q51/q72/q80, giữ q16/q21); vòng 1 fail 3: q15 đáp án chép lời dẫn, q24 ≈ d24-q21, q72 ≈ d19-q43 → viết lại; kiểm lại `r1` 0 nghi; vòng 2 fail q15 (lặp dữ kiện d26-q50) → đổi công ty + lý do chậm; kiểm lại `r2` 0 nghi; vòng 3 pass |
| de-27 | xong chữ (chờ hình) | 3 | 3 / 1 | SPEC-11 v11, nhóm 27–30 (mã lớp 27; kiểm khung nhóm nghi 8 câu/9 cặp, viết lại q04/q14 (→ `junior-work-advice`)/q30/q62, giữ 4; kiểm lại `pre` nghi q30/q62 → giữ); vòng 1 fail 4: q39/q74/q77 trùng việc + điểm kiểm với d29-q77/d30-q36/d29-q39 → chỉ viết lại phía Đề 27 (câu đối ứng giữ), q66 ≈ d13-q07 (よろしければどうぞ) → kiểm お試しになる; kiểm lại `r1` nghi q39/q77 → viết lại; vòng 2 pass; kiểm thêm q39 ≈ d9-q30 → viết lại hẳn (kiểm kê thiết bị, → `office-asset-inventory`), kiểm lại 0 nghi; vòng 3 pass |
| de-28 | xong chữ (chờ hình) | 3 | 2 / 2 | SPEC-11 v11, nhóm 27–30 (check: 3 câu trùng nguyên văn chéo trường với Đề 27 → sửa; kiểm khung nhóm nghi 4 câu, viết lại q18/q45/q77, giữ q27; kiểm lại `pre` nghi q18/q77 → viết lại (q77 → `seminar-postpone-notice`)); vòng 1 fail 3: q15 đáp án dài hẳn, q23 cùng khung q17, q66 ≈ j2-q09 → sửa; kiểm lại `r1` nghi q23 ≈ d18-q47 → giữ; vòng 2 pass; kiểm thêm q18 (bản lần 2) vẫn ≈ d14-q48/d17-q39 → viết lại hẳn (đăng ký câu lạc bộ, → `club-activity-invite`), kiểm lại 0 nghi; vòng 3 pass |
| de-29 | xong chữ (chờ hình) | 2 | 1 / 0 | SPEC-11 v11, nhóm 27–30 (kiểm khung nhóm nghi 13 câu/16 cặp, viết lại q01/q27/q33, giữ 10 — gồm q39/q77 vì trùng chéo d27-q77/q39 chỉ viết lại phía Đề 27; kiểm lại `pre` nghi q27/q33 → viết lại q27 (cửa phụ cho nhà thầu), giữ q33; kiểm lại q27 0 nghi); vòng 1 fail 1: q26 hình đặt ở phòng thử có ghế + máy ảnh, mâu thuẫn lời thoại và lộ đáp án "chụp ảnh" → chuyển cảnh sang bàn trưởng ban; kiểm lại `r1` 0 nghi; vòng 2 pass; mẫu reviewer 3 đợt 6 (2027-01-01) bắt d29-q15 đáp án chép lời dẫn → viết lại đáp án, 2 reviewer pass vòng 3 |
| de-30 | xong chữ (chờ hình) | 1 | 0 / 0 | SPEC-11 v11, nhóm 27–30 (kiểm khung nhóm nghi 19 câu/19 cặp, viết lại q22/q26/q60, giữ 16 — gồm q36 vì trùng chéo d27-q74 chỉ viết lại phía Đề 27; kiểm lại `pre` nghi q22 ≈ d27-q60/d28-q21, q26 ≈ d27-q64 → viết lại chỉ phía Đề 30 (q22 khách định đổi nhà cung cấp máy cà phê, q26 gặp khách ở sân ga); kiểm lại q22/q26 0 nghi); vòng 1 pass 80/80 |

Pre-pass câu có hình (SPEC-7 AC-7-12, 2026-12-14; `prepass-a.json` / `prepass-b.json`, hash gồm câu + prompt cảnh): Đề 1 và Đề 3 30/30 pass
cả 2 reviewer ngay vòng 1. Đề 2 vòng 1: d2-q21 (cả 2 reviewer) furigana `週3{日|か}` → `{3日|みっか}`; d2-q09 (reviewer-b) phương án nhiễu
"đến giờ hẹn quay lại quầy" chưa sai rõ → thay bằng "mời khách ra ngoài chờ" (trái lời dẫn ロビーで待ってもらいます). Vòng 2: 2/2 pass cả 2 reviewer.
Đề 4 pre-pass: vòng 1 fail reviewer-a 4 / reviewer-b 2 (d4-q01 giống j3-q01, d4-q18 giống d3-q19, d4-q19 giống d2-q28, d4-q27 giải thích
trích câu không có trong lời thoại); vòng 2 còn d4-q01 (giống d4-q05), d4-q18 (lời mở đầu sai cảnh), d4-q19 (furigana `{30分|さんじゅっぷん}`); vòng 3 pass hết.
Đề 5 pre-pass: vòng 1 fail reviewer-a 3 / reviewer-b 9, đều do gần câu cùng mã tình huống ở Đề 1–4 (d5-q03, q12, q13, q14, q15, q20,
q22, q26, q29); d5-q15 thêm furigana `{本日中|ほんじつちゅう}`. Vòng 2 còn d5-q13, q15, q20 (q20 sang gần d5-q71); vòng 3 pass hết. Năm câu
đổi hẳn khung nên đổi mã tình huống trong `_topics.json` (d5-q13, q15, q22, q38, q53).

Lấy mẫu reviewer 3 đợt 1 (SPEC-7 AC-7-7, 2026-12-14; `samples.json`): hạt giống 20261214, 40/400 câu (10 %), reviewer-c fail 1 câu
(d2-q16 furigana `30{分|ぷん}`), xác nhận là lỗi → tỉ lệ lỗi mẫu 2,5 % ≤ 5 %, đợt 1 đạt. Vì lỗi này, quy tắc furigana chốt lại: số đếm có cách
đọc đổi (ぷん, っ, しち, く, し, ついたち, …) luôn nằm trong ruby (`{30分|さんじゅっぷん}`, `{9時|くじ}`, `{7月|しちがつ}`, `{1回|いっかい}`); quét toàn bộ
nội dung sửa 22 câu + 1 mục từ vựng j4-v09 (Đề 1–4, câu luyện j2–j4, bộ mẫu), 2 reviewer duyệt lại 22 mục (bộ mẫu không duyệt): vòng 1 còn d3-q75
(`{1か月|いっかげつ}`, `{7月|しちがつ}〜{8月|はちがつ}`), vòng 2 pass.

Lấy mẫu reviewer 3 đợt 3–6 (SPEC-7 mục 6, 2027-01-01; `samples.json`): mỗi đợt 40/400 câu (10 %), hạt giống 20270103–20270106 (LCG
`seed·1664525+1013904223`, Fisher–Yates trên id theo thứ tự bộ rồi câu), duyệt lại từ đầu phần chữ + prompt (câu có hình: mô tả + prompt),
mỗi đợt một reviewer Opus mới. Đợt 3: 0/40; đợt 4: 1/40 (d18-q41 cùng khung + điểm kiểm d15-q31); đợt 5: 0/40; đợt 6: 1/40 (d29-q15 đáp án
chép lời dẫn). Hai lỗi được xác nhận → tỉ lệ lỗi mẫu 0 / 2,5 / 0 / 2,5 % ≤ 5 %, cả 4 đợt đạt; hai câu đã viết lại, 2 reviewer pass.
