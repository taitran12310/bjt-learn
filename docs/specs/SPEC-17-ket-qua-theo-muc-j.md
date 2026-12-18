# SPEC-17: Kết quả đúng/sai theo mức J5–J1+ sau khi nộp bài

- Trạng thái: Draft
- Task: BL-24

## Yêu cầu (lời người dùng)

Người dùng hỏi (2026-12-18): "Hiện tại chỉ tính số câu đúng. có công thức nào tính điểm giống như khi thi thật để biết được
rằng năng lực hiện tại đang ở khoảng mức độ nào không". Phiên chính đề xuất "Biểu đồ đúng/sai theo mức J5–J1+ sau khi nộp
bài, ghi rõ đây không phải điểm BJT"; người dùng chọn **"Làm"**, làm sau đợt SPEC-14/15.

Quyết định phạm vi (review #398, 2026-12-18, người dùng chọn "Cả Thi nhanh"): bảng hiện ở cả trang bộ đề lẫn Thi nhanh trên
/thi-thu/; câu không có nhãn mức riêng thì lấy level của ngân hàng chứa câu; ghi chú nói rõ ở chế độ đó mức là mức của ngân
hàng (ước lượng) và không phải điểm BJT; mức không có câu thì ẩn dòng (không hiện 0/0).

## Bối cảnh (có nguồn)

- Điểm BJT là 0–800, tính theo lý thuyết ứng đáp câu hỏi (IRT), không phải số câu đúng; level theo điểm: J5 0–199,
  J4 200–319, J3 320–419, J2 420–529, J1 530–599, J1+ 600–800 (`src/content/facts.json` → `levels`, nguồn
  kanken.or.jp, đã kiểm 2026-12-13). Không có công thức công khai đổi số câu đúng ra điểm, nên trang **không** ước điểm.
- Mỗi câu trong bộ đề đã có trường `level` (J5…J1+) là **độ khó do người soạn gắn**. Câu ở ngân hàng luyện theo level
  (`src/content/levels/j*.json`, dùng cho Thi nhanh và Thi giờ thật trên /thi-thu/) không có trường này; mức của câu là
  `name` của ngân hàng chứa nó (J4, J3, J2, J1, J1+; ngân hàng không có J5).

## Phạm vi

- Trong: bảng kết quả theo mức J (mỗi mức một dòng: thanh tỉ lệ đúng, số đúng/tổng) trong khung kết quả sau khi nộp bài
  ở trang bộ đề (`/thi-thu/<bộ>/`) và ở Thi nhanh, Thi giờ thật trên `/thi-thu/`, kèm ghi chú rõ đây không phải điểm BJT.
- Ngoài: ước điểm 0–800 hay ước level; lưu kết quả theo mức J vào lịch sử; trang luyện theo level.

## Tiêu chí chấp nhận

- **AC-17-1** Thẻ câu thi thử có `data-level="<mức>"`: ở trang bộ đề lấy từ `q.level`; ở /thi-thu/ (Thi nhanh, Thi giờ
  thật) lấy `name` của ngân hàng level chứa câu. Thẻ ở trang luyện level không cần thuộc tính này.
- **AC-17-2** Hàm thuần `mockByLevel(state, answerKey, levelOf)` trong `sets.mjs` trả `[{ level, correct, total }]` theo thứ tự
  J5, J4, J3, J2, J1, J1+, bỏ mức không có câu nào trong bài; câu chưa trả lời tính là sai. `mockByType` giữ nguyên kết quả.
- **AC-17-3** Bảng `levelTable(byLevel)` (caption "Theo mức độ khó của câu"): mỗi dòng có tên mức, một `<meter>` với
  `value` = số đúng, `max` = tổng (có `aria-label` dạng "J3: 5/8 câu đúng") và chữ "đúng/tổng". Rỗng thì trả `''`.
- **AC-17-4** Bảng là phần cuối của nội dung kết quả (ghi chú "Đã lưu vào lịch sử" dời lên trước bảng), ghi chú kết quả
  (`resultNote`) nằm ngay dưới. Ghi chú nói: bảng chỉ đếm số câu
  đúng ở từng mức, **không phải điểm BJT** và không quy ra level BJT (điểm thật 0–800 tính theo IRT). Ở trang bộ đề ghi chú
  nói mức là độ khó người soạn gắn cho từng câu (ước lượng); ở /thi-thu/ ghi chú nói mức của câu là **level của ngân hàng
  chứa câu (ước lượng)**. Không câu chữ nào trên trang kết quả nói "điểm ước tính" hay "bạn đạt J…".
- **AC-17-5** Khung kết quả sau khi nộp bài hiện bảng theo mức J ở trang bộ đề và ở Thi nhanh trên /thi-thu/ (Thi giờ thật
  dùng cùng mã; hiện chỉ dựng khi chưa có bộ đề phát hành nên không kiểm trên trang); mức không có câu nào thì không có dòng (không hiện 0/0). Số liệu khớp các câu của bài vừa làm (kiểm trên
  trình duyệt: Đề 1 và Thi nhanh, trả lời vài câu rồi nộp).
- **AC-17-6** Ngân sách: mọi trang vẫn < 61 440 B CSS+JS, tính cả module tải lười (`sets.mjs`, và module mới nếu tách
  file). Trang chặt nhất là `/thi-thu/` (tải thêm `sets-ui.mjs`): đo trên `dist` sau build trước khi làm còn khoảng 156 B;
  trang bộ đề (Đề 1) còn khoảng 3,8 KB (3 813 B). Đo bằng build thử vào thư mục tạm, không dùng `dist/` cũ. Toàn bộ test cũ vẫn qua, không xoá kiểm tra nào.

## Luồng chạy

```mermaid
flowchart TD
  A[Dựng trang thi thử] --> A2{Câu có q.level?}
  A2 -- có, trang bộ đề --> B[Thẻ câu có data-level từ q.level]
  A2 -- không, ngân hàng /thi-thu/ --> B2[data-level = name của ngân hàng]
  B2 --> C
  B --> C[Người học làm bài rồi Nộp bài]
  C --> D[finish: mockScore + mockByType]
  D --> E[mockByLevel: đúng/tổng theo J5..J1+, bỏ mức trống]
  E --> F[levelTable: mỗi mức một meter + đúng/tổng]
  F --> H[Bảng ở cuối nội dung kết quả]
  H --> G[Ghi chú ngay dưới: mức là ước lượng, không phải điểm BJT]
```

## Rủi ro

- Người học hiểu nhầm thành điểm/level BJT → ghi chú bắt buộc (AC-17-4), không có chữ "ước tính".
- Nhãn `level` là đánh giá của người soạn, có thể lệch so với độ khó thật; phân bố không đều (Đề 1: J5 2 câu, J1+ 8 câu) nên
  mức ít câu dao động mạnh.
- Ngân sách /thi-thu/ còn rất ít (~156 B) → dùng `<meter>` có sẵn (không thêm CSS), gộp logic chung với `mockByType`,
  ghi chú dựng sẵn ở HTML (không thêm JS); nếu vẫn thiếu thì tìm chỗ tiết kiệm trong JS/CSS đang tải.
- Level ngân hàng là mức của cả ngân hàng, không phải độ khó từng câu → ghi chú nói rõ "ước lượng".

## Câu hỏi mở

- Có lưu kết quả theo mức J vào lịch sử để xem xu hướng không? Đề xuất: chưa, để spec sau.
