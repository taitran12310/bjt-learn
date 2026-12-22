# SPEC-20: Sửa các lỗi UI/UX còn lại (bố cục, thẩm mỹ, mục đã để lại)

- Trạng thái: Draft
- Task: BL-26

## Yêu cầu (lời người dùng)

"hãy sửa các lỗi còn lại". Đây là các lỗi trong `ui-review/tong-hop.md` (review UI/UX 2026-12-21) mà SPEC-18 và SPEC-19 để
lại: 11 mục đổi thẩm mỹ/bố cục và các mục ưu tiên thấp. Người dùng giao quyền chọn: mỗi mục lấy phương án mà agent review
đề xuất, ưu tiên cách nhất quán và ít rủi ro nhất, và ghi lý do.

## Phạm vi

- Trong: L-2 (phần nút), L-3, L-8, L-10, H-2(a), H-9, H-10, H-11 (aria-pressed), A-3, A-9, A-11, M-2(2), M-9 (bản lớn),
  M-15, M-16, M-17, O-2, bảng tài liệu cuộn ngang ở 320 px không có dấu hiệu, mã như `A-1021` bị ngắt ở dấu gạch.
- Ngoài: H-5 phần nội dung (SPEC-21). O-3 (hiện kết quả luyện level ở trang lịch sử) là tính năng mới, không phải sửa lỗi.
- Ràng buộc: CSS+JS mỗi trang < 61 440 B, không nới. Không bỏ chức năng nào. Không có z-index mới ≥ 20 trong `style.css`.
  Không ghi "đề thật chỉ phát/nghe một lần" (AC-1-9).

## Tiêu chí chấp nhận

### Trang level

- **AC-20-1** (L-3) Màu level không còn dùng cho trạng thái tương tác. Viền `.opt` khi rê chuột và khi chọn, viền `.btn`,
  viền `.quiz-done` và thanh kéo của trình phát dùng `--brand` (tím, giống nhau ở mọi trang). Màu level chỉ còn ở phần trang trí: hero, viền trên thẻ từ
  vựng, nhãn `.badge`, dấu của danh sách trọng tâm, cột biểu đồ. Ở J1 không còn viền đỏ trên phương án chưa trả lời, ở J4 không còn viền xanh lá.
  *Lý do chọn:* tách vai trò màu như báo cáo đề xuất; dùng biến `--brand` có sẵn nên không thêm biến mới.
- **AC-20-2** (L-8) Hero có hàng liên kết "Từ vựng (n từ)" tới `#vo-h` và "Luyện tập (n câu)" tới `#qz-h`, chạm ≥ 44 px.
  Bấm vào thì tiêu đề đích không bị header che. *Lý do chọn:* cách ít thay đổi nhất trong báo cáo; không giấu từ vựng vào `<details>`.
- **AC-20-3** (L-2) Hộp hoàn thành có các bước tiếp theo:
  - "Xem câu sai" chỉ hiện khi có câu sai; bấm thì cuộn và chuyển focus tới thẻ sai đầu tiên;
  - "Làm lại từ đầu";
  - liên kết sang level kế tiếp; level cuối (J1+) thì liên kết tới `/thi-thu/`.
  Nút "Làm lại từ đầu" dưới danh sách câu vẫn có khi đang làm dở, ẩn khi hộp hoàn thành đang hiện để không có hai nút giống nhau.
  *Lý do chọn:* báo cáo đề xuất dời nút vào hộp; giữ nút dưới khi làm dở để không mất chức năng.
- **AC-20-4** (L-10) Chữ từ vựng (`.vocab-word`) không còn furigana; cách đọc chỉ hiện ở dòng `.vocab-reading`. Khi tắt furigana,
  dòng này ẩn bằng `visibility: hidden` (không nhảy bố cục), nên người học tự kiểm tra được. Không có JS thì dòng luôn hiện.
  *Lý do chọn:* phương án (a) mà báo cáo khuyên, chữ cách đọc to và dễ đọc hơn.

### Header

- **AC-20-5** (H-2a) Ở ≤ 1100 px header có hai hàng: logo và công cụ ở trên, menu chính ở dưới. Từ 721 đến 1100 px (trừ màn ngang cao ≤ 500 px) thấy đủ 6 mục, không
  phải cuộn, ở mọi trang (kể cả trang level, nơi nút Level dài hơn). Trên 1100 px vẫn một hàng và đủ 6 mục
  (mức thu gọn chữ của AC-19-4 nới từ 1120 lên 1160 px, vì menu trang J1+ tràn ở 1121 px). Điện thoại xoay ngang
  (cao ≤ 500 px) giữ header một hàng như cũ. *Lý do chọn:* đúng cách báo cáo đề xuất, dùng lại bố cục hai hàng đã có ở điện thoại.
- **AC-20-6** (H-11) Nút furigana chỉ báo trạng thái một lần: bỏ `aria-pressed`, tên nút là chữ đang hiện ("ふりがな: Bật" / "ふりがな: Tắt").
  Bật/tắt và ghi nhớ hoạt động như cũ. *Lý do chọn:* giữ nhãn động thì tên truy cập khớp chữ nhìn thấy (WCAG 2.5.3); cách kia phải
  giấu chữ "Bật/Tắt" khỏi trình đọc.
- **AC-20-7** (A-9) Khi header có hai hàng, thứ tự Tab theo thứ tự nhìn (logo, Level, furigana, giao diện, rồi menu) ở trình duyệt hỗ trợ CSS
  `reading-flow`. Trình duyệt chưa hỗ trợ giữ thứ tự cũ, mà báo cáo A-9 ghi là chấp nhận được. *Lý do chọn:* đổi thứ tự DOM sẽ làm
  desktop (nơi dùng phím Tab nhiều nhất) sai thứ tự.

### Phòng thi

- **AC-20-8** (A-3) Đang thi trên màn thấp (cao ≤ 500 px): header không dính nữa, thanh trạng thái dính sát mép trên, thanh nút gọn hơn. Ở
  812×375 vùng nội dung giữa hai thanh dính ≥ 60% chiều cao (trước đây 43%). Control nhận focus không nằm dưới thanh dính. Màn dọc giữ nguyên.
  Thay một phần AC-1-30 (header luôn dính) và AC-1-34 (thanh trạng thái dính dưới header): chỉ khi đang thi và cao ≤ 500 px.
  *Lý do chọn:* cách báo cáo đề xuất; header vẫn còn, cuộn lên là thấy.
- **AC-20-9** (M-2(2)) Màn ≥ 1000 px, câu có hình: nút Nghe đứng ngay dưới hình (khoảng cách ≤ 24 px), trình phát ngay dưới nút Nghe, dù cột
  phương án cao hơn hay thấp hơn hình. Câu có tài liệu giữ một cột. *Lý do chọn:* chỉ đổi lưới CSS, không đổi thứ tự HTML.
- **AC-20-10** (M-9) Phần 3 có danh sách câu bấm được: `<details>` "Danh sách câu · đã trả lời a/n" nằm sau thẻ câu. Mỗi câu là một nút số
  ≥ 44 px; bấm thì tới câu đó. Câu đang xem có `aria-current`; câu đã trả lời khác câu chưa trả lời bằng cả nền lẫn viền (không chỉ màu),
  và tên nút nói rõ ("Câu 5, đã trả lời" / "Câu 5, chưa trả lời"). Danh sách giữ trạng thái mở khi đổi câu. Phần 1–2 không có danh sách và
  không nhảy câu được, kể cả khi gọi hàm trực tiếp. Có ở cả Thi nhanh lẫn bộ đề.
  *Lý do chọn:* vạch tiến độ chỉ cao 8 px nên không biến thành nút được; `<details>` đóng sẵn không chiếm chỗ của câu hỏi.
- **AC-20-11** (M-15) Khi thi và khi xem lại, thẻ câu ghi số của toàn bài kèm tổng: "Câu 26 / 80 toàn bài"; thanh trạng thái ghi số trong phần:
  "Phần 2" và "Câu 1 / 25", giữ tên chế độ/bộ đề như cũ (AC-1-34). Trang level vẫn ghi "Câu n". *Lý do chọn:* giữ được cả hai số, có mẫu số nên không nhầm, không phải ẩn chữ nào.
- **AC-20-12** (M-16) Bảng kết quả theo mức J có hàng tiêu đề cột: Mức, Tỉ lệ, Đúng.
- **AC-20-13** (M-17) Trang bộ đề ở 375×812: nút "Bắt đầu Đề n" nằm trọn trong màn hình đầu ở mọi bộ đề. Nút đứng ngay dưới dòng "n câu, tổng m phút".
  Thời gian từng phần nằm trong `<details>` "Thời gian từng phần" ngay dưới nút. Ghi chú "Câu hỏi do AI soạn…" vẫn hiện đầy đủ, không thu gọn, chuyển xuống dưới thẻ bắt đầu.
  Câu "đồng hồ phần 1–2 là ước lượng" (AC-5-7) nằm ngoài `<details>`, dưới nút. *Lý do chọn:* báo cáo đề xuất đưa nút lên trên; một nút thay vì hai nút giống nhau.

### Trang chọn bộ đề, trang chủ, trang khác

- **AC-20-14** (H-9) Khi không có bộ đề nào khớp, trang `/thi-thu/` hiện một dòng nói rõ lý do:
  - đang tìm: "Không có bộ đề nào khớp “…”." kèm nút "Xoá tìm kiếm"; bấm thì xoá ô tìm, hiện lại danh sách và đưa focus về ô tìm;
  - lọc "Đã làm" mà chưa làm bộ nào: "Bạn chưa làm bộ đề nào."; lọc "Chưa làm" mà đã làm hết: "Bạn đã làm hết các bộ đề.".
  Chữ người dùng gõ được hiện dạng văn bản, không chèn HTML. Dòng đếm "Không có bộ đề khớp" (AC-12-6) giữ nguyên.
- **AC-20-15** (H-10) Dưới lưới bộ đề ở trang chủ có liên kết "Xem tất cả N bộ đề" (N = số bộ đã phát hành; không có bộ nào thì không hiện). Nút của thẻ Thi nhanh
  ghi "Chọn thi nhanh" và trỏ tới `/thi-thu/#m-quick`, là thẻ Thi nhanh.
  Thay phần thẻ Thi nhanh của AC-16-7 và AC-1-35 (chữ "Vào thi thử", liên kết `/thi-thu/`); hai test khoá chuỗi cũ (`build.test.mjs`, `home.test.mjs`) đổi theo.
  *Lý do chọn:* nút cũ ghi giống liên kết tới trang chọn, không nói rõ là Thi nhanh.
- **AC-20-16** (A-11) `/hoi-thoai/`: nút "Bắt đầu" của mỗi tình huống có tên truy cập riêng, bắt đầu bằng đúng chữ đang hiện. `/lich-su/`: nút "Xoá lần này" có tên
  "Xoá lần này: <ngày giờ>".
- **AC-20-17** (O-2) `/lich-su/` khi ngắn thì footer chạm đáy màn hình, như trang 404.
- **AC-20-18** Bảng rộng hơn khung `.table-scroll` có bóng ở mép phải báo còn nội dung; cuộn tới cuối thì bóng mất; bảng vừa khung thì không có bóng. Đúng ở cả hai giao diện.
  Ở ≤ 720 px lề ngang của ô thu từ `.3em` (AC-19-1, khoảng 4 px) xuống 3 px để bảng chỉ tràn vài px thì vừa khung hẳn.
- **AC-20-19** Ô bảng tài liệu chỉ chứa mã (chữ Latin, số, dấu gạch, ví dụ `A-1021`) không xuống dòng giữa mã. Ở 375 px vẫn không có bảng tài liệu nào tràn (AC-19-1).

### Chung

- **AC-20-20** Ngân sách < 61 440 B ở mọi trang. Chỗ trống lấy bằng cách tách theo trang: mã chỉ trang chủ dùng (header trên banner, chấm mục, chuỗi ngày học, tiến độ level,
  mở `<details>` khi in) chuyển từ `app.mjs` sang `home.mjs`. Các hành vi đó ở trang chủ không đổi; test đòi `beforeprint` trong `app.mjs` đổi sang tìm ở `home.mjs`.
  Test ngân sách không bị nới; file CSS/JS mới (nếu có) được cộng vào test. Nếu vẫn thiếu chỗ thì tách tiếp theo trang, không bỏ mục nào.
  `npm test` pass. Có ảnh trước/sau ở 375 và 1280 px.

## Luồng chạy

```mermaid
flowchart TD
  A[Trang tải: app.mjs] --> B{Loại trang}
  B -- trang chủ --> H[home.mjs: header trên banner, chấm mục, chuỗi ngày, tiến độ - AC-20-20]
  B -- level --> L[Hero: liên kết Từ vựng / Luyện tập - AC-20-2]
  L --> Q[quiz.mjs: trả lời hết] --> D[Hộp hoàn thành: câu sai, làm lại, bước tiếp - AC-20-3]
  B -- /thi-thu/ --> C[sets-ui.mjs: lọc, tìm] --> E{Có bộ khớp?}
  E -- không --> F[Dòng lý do + Xoá tìm kiếm - AC-20-14]
  B -- bộ đề / Thi nhanh --> S[Bắt đầu ở màn đầu - AC-20-13] --> P{Phần}
  P -- 1, 2 --> N[Đi tới, không quay lại]
  P -- 3 --> G[Danh sách câu bấm được, mockGoto - AC-20-10]
  N --> P
  G --> R[Kết quả: bảng mức J có tiêu đề cột - AC-20-12]
```

## Rủi ro

- Header hai hàng ở tablet cao thêm khoảng 44 px. Đổi lại thấy đủ menu.
- Bỏ ruby ở chữ từ vựng: khi tắt furigana thì không thấy cách đọc nào. Đây là chủ ý (tự kiểm tra), bật lại bằng nút trên header.
- Chuyển mã trang chủ sang `home.mjs` (tải lười): header trên banner nhận nền đặc chậm hơn một nhịp tải module.
- `reading-flow` mới có ở Chrome/Edge; Safari và Firefox giữ thứ tự Tab cũ ở header hai hàng.

## Câu hỏi mở

Không có. O-3 được nêu trong báo cáo cuối như một đề xuất tính năng.
