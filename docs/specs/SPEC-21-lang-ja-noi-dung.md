# SPEC-21: Gắn lang="ja" cho chữ Nhật trong nội dung tiếng Việt

- Trạng thái: Draft
- Task: BL-27

## Yêu cầu (lời người dùng)

"hãy sửa các lỗi còn lại". Lỗi H-5 của review UI/UX, phần nội dung mà SPEC-19 để lại: chữ Nhật nằm trong câu tiếng Việt không có
`lang="ja"`. Trình đọc màn hình đọc sai hoặc bỏ qua, và trình duyệt có thể vẽ chữ Hán bằng phông Trung Quốc.

## Phạm vi

- Trong: mọi trang HTML mà build tạo ra. Đo trước khi sửa: `/bjt-la-gi/` 26 đoạn, `/chien-luoc/` 2, trang chủ 4, `/hoi-thoai/` 5,
  `/quyen-rieng-tu/` 1, `/thi-thu/` 121, mỗi trang level 80–141, mỗi bộ đề 583–721 (nhãn phần, nhãn dạng, lời giải thích).
  Cả chữ Nhật mà mã phía trình duyệt chèn vào (tên dạng câu ở bảng kết quả và lịch sử, trang hội thoại).
- Ngoài: file nội dung trong `src/content/` không sửa. Thuộc tính (`alt`, `aria-label`, `title`) không gắn được `lang` cho một đoạn.

## Tiêu chí chấp nhận

- **AC-21-1** Trên mọi trang build ra, mỗi đoạn chữ Nhật (kana, chữ Hán, 々) hiển thị nằm trong một phần tử có `lang="ja"` gần nhất. Không còn đoạn nào sót.
- **AC-21-2** Việc gắn do một hàm chung ở bước build làm, nên nội dung thêm sau tự được gắn. Test quét mọi trang và fail nếu có đoạn sót.
- **AC-21-3** Chữ hiển thị không đổi: bỏ thẻ ra thì chuỗi chữ giống hệt trước khi gắn. Nội dung `<script>` (JSON-LD, dữ liệu bộ đề, KG hội thoại), `<style>`,
  `<svg>`, `<title>`, `<option>` và mọi thuộc tính giữ nguyên từng byte. Không lồng thêm `lang="ja"` vào chỗ đã có.
- **AC-21-4** Một cụm như "第1部 聴解" hay "BJTビジネス日本語能力テスト 公式模擬テスト" (phần chữ Nhật) nằm trong một thẻ, không bị cắt vụn ở số, dấu chấm giữa hay một dấu cách.
- **AC-21-5** Tên dạng câu và câu tiếng Nhật do JS chèn vào ở bảng kết quả thi, lịch sử, hội thoại có `lang="ja"`, kể cả vùng `aria-live` đọc
  kết quả chấm của hội thoại (vùng này chép HTML đã thoát ký tự thay cho chữ thuần; hai test khoá chuỗi `live.textContent` đổi theo).
- **AC-21-6** Bố cục không vỡ: không trang nào cuộn ngang ở 375 px. Ngân sách CSS+JS < 61 440 B mỗi trang. `npm test` pass.

## Luồng chạy

```mermaid
flowchart TD
  A[Nội dung và mẫu trang] --> B[layout: HTML hoàn chỉnh]
  B --> C[tagJa: đi qua từng thẻ và đoạn chữ]
  C --> D{Đang trong lang=ja, script, style, svg, title, option?}
  D -- có --> E[Giữ nguyên]
  D -- không --> F[Bọc cụm chữ Nhật trong span lang=ja - AC-21-1, AC-21-4]
  E --> G[Ghi file]
  F --> G
  G --> H[Test quét mọi trang - AC-21-2]
```

## Rủi ro

- HTML mỗi bộ đề nặng thêm khoảng 13–17 KB trước khi nén (khoảng 4%), vẫn dưới giới hạn nén 120 KB (AC-9-6).
- Bộ chọn CSS kiểu con trực tiếp hoặc `:first-child` có thể bắt nhầm `<span>` mới. Kiểm bằng ảnh trước/sau.
- `<span>` mới trong khung flex có `gap` có thể tạo khe hở giữa chữ. Kiểm `summary`, `.badge`, danh sách ở chân trang và tiêu đề thẻ.
- Test so chuỗi HTML có chữ Nhật phải bỏ thẻ `<span lang="ja">` trước khi so; không nới điều kiện.

## Câu hỏi mở

Không có.
