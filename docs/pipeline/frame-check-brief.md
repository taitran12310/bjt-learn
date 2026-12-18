# Brief agent kiểm trùng khung (SPEC-11 AC-11-17)

Bạn kiểm xem câu mới của một bộ đề thi thử BJT có "trùng khung" với câu cũ không. Mỗi câu là một dòng: `id: ý chính (lời thoại đầu /
tiêu đề / câu hỏi) ⟶ đáp án đúng`.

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
File kết quả đúng tên trong prompt (`frames.json`, hoặc `frames-pre.json` / `frames-r<k>.json` khi kiểm lại câu vừa viết lại — khi
đó chỉ xét các câu ở đầu file mới, so với câu cũ và với "Các câu khác của bộ") = `[{"id": "d<n>-qNN", "old": "<id cũ hoặc id cùng bộ>", "why": "<≤ 15 chữ>"}]`, chỉ các cặp bạn khá chắc; không có thì
`[]`. Trả lời ≤ 4 dòng: số cặp, các id.
