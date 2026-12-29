# Brief agent kiểm trùng khung (SPEC-11 AC-11-17)

Bạn kiểm xem câu mới của một bộ đề thi thử BJT có "trùng khung" với câu cũ không. Mỗi câu là một dòng: `id: ý chính (lời thoại đầu /
tiêu đề / câu hỏi, đã bỏ lời chào và ngoặc vai ở đầu) ⟶ đáp án đúng`; câu 場面把握 chỉ có đáp án đúng (mô tả ảnh).
(v8) File câu cũ có thể là một **mảnh** (`frames-old[-<tag>]-s<i>.md`, các mảnh khác do agent khác kiểm) hoặc chỉ gồm các dạng liên quan
(lượt kiểm lại): chỉ so với những gì có trong file của bạn.

## Đọc gì (tiết kiệm token: mỗi lượt đọc lại cả ngữ cảnh)
Đọc `tools/work/de-<n>/frames-new*.md` (file trong prompt) và `tools/work/de-<n>/frames-old.md`, MỖI FILE ĐÚNG MỘT LẦN, cả file trong
một lần Read (không đọc theo đoạn, không đọc lại). Không grep, không mở câu đầy đủ: reviewer sẽ xem câu đầy đủ. Ghi kết quả bằng một lần
Write. Không mở `.env`. Không sửa file nào ngoài kết quả.

## Trùng khung là gì
Cùng tình huống công việc cốt lõi VÀ cùng điểm kiểm (cùng loại quyết định / suy luận dẫn tới đáp án), dù tên, số, câu chữ khác. Ví dụ
"khách đặt thêm hàng gấp, dây chuyền kín, chọn làm thêm giờ hay thứ Bảy" là một khung. Chỉ cùng chủ đề rộng (họp, giá cả) thì không. So cả
với câu cũ khác dạng, và so các câu mới với NHAU: hai câu cùng bộ cùng dữ kiện (cùng quy định, cùng mốc ngày, cùng việc) cũng ghi,
khi đó `old` là id câu kia của bộ.

## Kết quả
File kết quả đúng tên trong prompt (`frames.json` / `frames-s<i>.json`, hoặc `frames-pre[-s<i>].json` / `frames-r<k>[-s<i>].json` khi kiểm lại câu vừa viết lại — khi
đó chỉ xét các câu ở đầu file mới, so với câu cũ và với "Các câu khác của bộ") = `[{"id": "d<n>-qNN", "old": "<id cũ hoặc id cùng bộ>", "why": "<≤ 15 chữ>"}]`, chỉ các cặp bạn khá chắc; không có thì
`[]`. Trả lời ≤ 4 dòng: số cặp, các id.

## Lượt nhóm (v9, AC-11-27)
Khi chạy theo nhóm 2–5 bộ, file nằm trong `tools/work/batch-<a>-<b>/`. File câu mới `frames-new[-x-y].md` có thẻ mọi câu mới của các bộ trong
lượt (theo bộ) và mục **"Cặp chung mã trong nhóm"** (hai câu khác bộ cùng mã tình huống, kèm thẻ cả hai).
- **File câu mới** (`frames-in*.json`): so các câu mới với NHAU (cùng bộ và khác bộ), xem TỪNG cặp chung mã. Ghi `frames-in*.json` (chỉ cặp
  khá chắc trùng khung/dữ kiện; `old` = id câu kia) và `frames-in*-pairs.md`: mỗi cặp chung mã một dòng `- <id> ↔ <id>: giữ` hoặc `: nghi`.
- **Mảnh câu cũ** (`frames-s<i>.json`): so câu mới với câu cũ trong mảnh của bạn, như lượt một bộ.
- File dài hơn một lần Read (giới hạn ~2 000 dòng) thì đọc tiếp bằng `offset`, vẫn đọc hết mỗi file đúng một lượt, không đọc lại.
