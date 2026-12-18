# Brief agent kiểm trùng khung (SPEC-11 AC-11-17)

Bạn kiểm xem câu mới của một bộ đề thi thử BJT có "trùng khung" với câu cũ không. Mỗi câu là một dòng: `id: ý chính (lời thoại đầu /
tiêu đề / câu hỏi) ⟶ đáp án đúng`.

## Đọc gì
Chỉ `tools/work/de-<n>/frames-new.md` (câu mới) và `tools/work/de-<n>/frames-old.md` (câu cũ theo dạng; file dài, đọc theo đoạn). Khi cần
chắc, `grep -n '"id": "<id>"' -A40 src/content/mock-sets/*.json src/content/levels/*.json` để xem câu đầy đủ. Không mở `.env`. Không sửa
file nào ngoài kết quả.

## Trùng khung là gì
Cùng tình huống công việc cốt lõi VÀ cùng điểm kiểm (cùng loại quyết định / suy luận dẫn tới đáp án), dù tên, số, câu chữ khác. Ví dụ
"khách đặt thêm hàng gấp, dây chuyền kín, chọn làm thêm giờ hay thứ Bảy" là một khung. Chỉ cùng chủ đề rộng (họp, giá cả) thì không. So cả
với câu cũ khác dạng.

## Kết quả
`tools/work/de-<n>/frames.json` = `[{"id": "d<n>-qNN", "old": "<id cũ>", "why": "<≤ 15 chữ>"}]`, chỉ các cặp bạn khá chắc; không có thì
`[]`. Trả lời ≤ 4 dòng: số cặp, các id.
