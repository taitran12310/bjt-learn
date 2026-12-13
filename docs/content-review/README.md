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
