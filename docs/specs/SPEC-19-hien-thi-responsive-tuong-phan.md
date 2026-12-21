# SPEC-19: Hiển thị, responsive, tương phản, ngôn ngữ (review UI/UX 2026-12-21)

- Trạng thái: Approved (v6: AC-19-1 mọi bảng tài liệu vừa khung ở 375 px, cột điểm không xuống dòng; AC-19-7 nhãn ふりがな một span; theo cổng code v5; v5: AC-19-1 bảng cấu trúc vừa khung 320–375 px; v4: AC-19-1, AC-19-3, AC-19-4, AC-19-13 theo cổng code; v3: AC-19-2 dấu vẽ bằng CSS do AC-1-24; v2 theo cổng spec #393 và review #399)
- Task: BL-25

## Yêu cầu (lời người dùng)

"Hãy cho các sub-agent có chuyên môn cao về design, dùng thêm các skill như ui-ux-pro-max, taste ui,... để review lại UI/UX
và fix lại các lỗi".

Bốn agent review độc lập dùng skill `ui-ux-pro-max`. Spec này gom các lỗi **hiển thị** mà agent đã đo được: bảng vỡ chữ,
nav bị che, tương phản, dấu hiệu chỉ bằng màu, `lang`, vùng chạm. Các lỗi về hành vi nằm ở SPEC-18. Mã lỗi (H-, L-, M-, A-)
lấy theo `ui-review/tong-hop.md` trong thư mục ghi chú của phiên.

## Phạm vi

- Trong: sửa CSS (`style.css`, `home.css`, `level.css`, `mock.css`, `chat.css`) và chỉnh nhỏ HTML render (`layout.mjs`,
  `components.mjs`, `pages.mjs`), thêm vài dòng JS (`app.mjs`, `chat-ui.mjs`). Không đổi màu thương hiệu, không đổi bố cục chính.
- Ngoài: header hai hàng ở tablet (H-2a), tách màu accent khỏi màu level (L-3), các mục khác trong "Câu hỏi mở" của SPEC-18.
- Ràng buộc: ngân sách CSS+JS < 61 440 B mỗi trang (`/thi-thu/` còn ~926 B, `/hoi-thoai/` ~1,6 KB lúc viết spec; để vừa, luật lịch sử/mẹo/404 tách sang `extra.css` và hàm chỉ build dùng chuyển từ `core.mjs` sang `src/lib/exam.mjs`); không có z-index mới ≥ 20
  trong `style.css`.

## Tiêu chí chấp nhận

- **AC-19-1** (H-1, A-1, M-14) Ở 375 px, chữ trong bảng không bị bẻ giữa từ hay giữa số, kể cả bảng "Cấu trúc đề"
  (`/bjt-la-gi/`) và các bảng kết quả thi. `th, td` dùng `overflow-wrap: break-word` (thay `anywhere`, thứ làm cột co tới
  mức bẻ giữa từ). Cột số của bảng kết quả và cột "Điểm" của bảng thang điểm (`600–800`) không xuống dòng. Không dùng
  `word-break: keep-all` và không đặt `min-width` cho bảng. Chữ Nhật vẫn ngắt giữa các ký tự như bình thường.
  Bảng tài liệu trong thẻ câu (`.document`, khung 275–279 px ở 375 px) có nhiều cột số như `16,000円`: ở ≤ 720 px ô thu
  padding `.3em` và chữ `.85rem` (khoảng 13,6 px) để **mọi** bảng tài liệu của các level và bộ đề hiện có vừa khung ở
  375 px, không phải cuộn ngang (đo trên trình duyệt, cổng code v5). Dưới 375 px (320 px) bảng nào vẫn rộng hơn khung thì
  cuộn ngang bên trong `.table-scroll`, trang không cuộn ngang; không thu chữ nhỏ hơn nữa vì dưới 12 px khó đọc.
  Bảng cấu trúc đề (`/bjt-la-gi/`) vừa khung ở 320–375 px: ô thu padding (`.4em` ngang ở ≤ 480 px) và chữ `.9rem`
  ở ≤ 380 px (`home.css`).
- **AC-19-2** (L-4, M-12, A-8) Sau khi chấm, phương án đúng (`.opt.right`) có dấu tích và phương án chọn sai (`.opt.wrong`)
  có dấu chéo ở mép phải. Hai dấu vẽ bằng CSS (viền xoay / gradient), không dùng ký tự ✓ ✗ vì AC-1-24 cấm ký tự biểu tượng
  trong mã giao diện. Đúng/sai không còn chỉ phân biệt bằng màu. Phần cho trình đọc màn hình dựa vào chữ có sẵn: dòng
  phản hồi ("Chính xác!" / "Chưa đúng…") và "Đáp án đúng: …" trong phần giải thích. Spec này không thêm chữ ẩn.
- **AC-19-3** (L-5) `summary` của "Đáp án & giải thích" (`.answer`) và "Xem lời thoại" (`.transcript`) có dấu mở/đóng hiện
  rõ. Dấu này xoay khi `details[open]`. Dấu mặc định của WebKit (`::-webkit-details-marker`) bị ẩn để Safari không hiện hai dấu.
- **AC-19-4** (H-2b, H-3) Nav không che mục mà người dùng không biết:
  - Ở 721–1120 px, khoảng cách và padding của link nav được thu gọn để có nhiều mục hiện đủ nhất có thể.
  - `app.mjs` đặt lớp `is-scroll` cho `.main-nav` khi `scrollWidth > clientWidth`, lúc tải và khi đổi cỡ cửa sổ
    (bỏ lớp trước khi đo, vì `padding-right` của lớp làm `scrollWidth` tăng). CSS chỉ
    hiện mặt nạ mờ ở mép phải khi `.main-nav.is-scroll` (ở mọi độ rộng); nav vừa đủ chỗ thì không có mặt nạ.
  - Luật mặt nạ cũ trong `@media (max-width: 720px)` giữ nguyên.
  - Khi tải trang, mục nav có `aria-current` được cuộn vào tầm nhìn của thanh nav (đặt `scrollLeft`, không cuộn trang).
  - Thay một phần AC-13-7 (SPEC-13): AC-13-7 cấm `mask-image` ngoài media ≤ 720 px. Nay được phép thêm, nhưng chỉ dưới
    selector `.main-nav.is-scroll`. Test `tests/ui-player.test.mjs` (AC-13-7) được sửa có chủ đích theo đúng điều kiện này.
- **AC-19-5** (A-4, A-7) Trên banner trang chủ (header chưa đặc), các nút Level / ふりがな / giao diện tối có nền tối mờ.
  Chữ trắng đạt tương phản ≥ 4.5:1 dù ảnh nền phía sau sáng. Vòng focus trên banner có màu sáng (≥ 3:1 so với nền tím).
- **AC-19-6** (H-8, A-6) Ô "Tìm bộ đề" là ô nhập thật: không mang lớp `.btn`, có viền mảnh, bo góc như ô nhập, chữ thường,
  cao ≥ 44 px. Placeholder ở cả hai theme đạt tương phản ≥ 4.5:1 (`color: var(--muted); opacity: 1`).
- **AC-19-7** (H-5, H-11, L-13) Chữ tiếng Nhật dùng font Nhật: `:lang(ja)` khai báo font-family Hiragino / Yu Gothic /
  Noto Sans JP / Meiryo trước font hệ thống. Chữ ふりがな trên nút furigana nằm trong `<span lang="ja">` (cả HTML ban đầu
  lẫn khi JS đổi nhãn); cả nhãn "ふりがな: Bật/Tắt" bọc chung một `<span>` vì `.furi-toggle` là inline-flex có `gap`,
  tách đôi sẽ hở trước dấu hai chấm (cổng code v5). Tên tổ chức tiếng Nhật trong footer và tiêu đề nguồn tiếng Nhật ở dòng "Nguồn" có `lang="ja"`.
- **AC-19-8** (H-6, H-7) Trang chủ: nhãn của dải thang điểm không đè lên dòng ghi chú bên dưới. Donut ở ≤ 375 px không cắt
  chữ "phút làm bài".
- **AC-19-9** (L-14) Đoạn mở đầu và ghi chú ở hero trang level giới hạn khoảng 70 ký tự mỗi dòng.
- **AC-19-10** (H-13, H-14) Footer: mục không có link ("Cập nhật: …") không có khe rộng giữa nhãn và giá trị. Trang ngắn
  (404) thì footer nằm sát đáy màn hình. Ngày ở dòng "Nguồn" không bị ngắt giữa chừng.
- **AC-19-11** (A-10) Link "Xem chi tiết" ở khối lịch sử gần đây trên trang chủ và nút trong thanh phân trang bộ đề có vùng
  chạm ≥ 44 px.
- **AC-19-12** (H-12; người dùng chọn "Đổi dạng thẻ", review #399) Câu hỏi FAQ dạng thu gọn ở trang chủ không còn đặt
  `<h3>` trong `<summary>`. Thay vào đó là `<span class="faq-q" role="heading" aria-level="3">`, giữ nguyên chữ để khớp
  `name` của JSON-LD FAQPage, và giữ nguyên hình như cũ. Xác minh: test HTML (không còn `<summary><h3`, chữ khớp
  JSON-LD) và cây accessibility đọc bằng `read_page`. Chưa thử VoiceOver; ghi rõ trong bằng chứng.
- **AC-19-13** (L-11, L-12) `/hoi-thoai/`: vùng thông báo đọc phản hồi không lặp phần furigana (bỏ `<rt>` trước khi gán),
  không đọc nghĩa tiếng Việt khi nút "Nghĩa" đang tắt (bỏ `.vi`), và các đoạn nối nhau bằng dấu cách.
  Ô gõ câu trả lời có gợi ý phím "Ctrl/⌘ + Enter để gửi" và `aria-describedby` trỏ tới vùng phản hồi.
- **AC-19-14** Mọi trang vẫn dưới ngân sách 61 440 B. `npm test` pass. Ảnh trước/sau ở 375 px và 1280 px cho các mục trên.

## Luồng chạy

```mermaid
flowchart TD
  A[Trang tải] --> B[layout.mjs: header, ふりがな lang=ja, footer lang=ja]
  B --> C[app.mjs: cuộn mục nav aria-current vào tầm nhìn - AC-19-4]
  A --> D[CSS chung style.css]
  D --> D1[bảng: break-word, .document ô .3em chữ .85rem ≤720px - AC-19-1]
  D --> D2[.opt.right dấu tích / .opt.wrong dấu chéo, vẽ bằng CSS - AC-19-2]
  D --> D3[summary có dấu mở/đóng - AC-19-3]
  D --> D4[:lang ja font Nhật - AC-19-7]
  A --> E{Loại trang}
  E -- trang chủ --> H[home.css: nút trên banner, focus sáng, thang điểm, donut - AC-19-5, AC-19-8]
  E -- /thi-thu/ --> M[mock.css: ô tìm, placeholder, pager 44px - AC-19-6, AC-19-11]
  E -- level --> L[level.css: độ dài dòng hero - AC-19-9]
  E -- hội thoại --> C2[chat-ui.mjs: live bỏ rt, gợi ý phím - AC-19-13]
```

## Rủi ro

- Thêm CSS vào `style.css` tính vào mọi trang. Ưu tiên đặt luật ở CSS riêng của trang (`home.css`, `mock.css`, `level.css`).
- Bảng nhiều cột ở 320–375 px có cột hẹp, chữ xuống nhiều dòng. Ở 320 px còn 5 bảng tài liệu (j2-q07, d1-q50, d3-q32, d3-q37, d3-q38) cuộn ngang trong `.table-scroll` mà không có dấu hiệu cuộn; dấu hiệu CSS (bóng ở mép) tốn khoảng 200 B, `/thi-thu/` không đủ ngân sách. Bộ đề mới có bảng rộng hơn cần đo lại ở 375 px.
- Font Nhật khác nhau giữa các hệ điều hành. Luật chỉ thêm tên font, không tải font ngoài.

## Để lại (ghi lý do)

- H-5, phần nội dung: gắn `lang="ja"` cho từng cụm chữ Nhật trong nội dung `/chien-luoc/` và `/bjt-la-gi/` (khoảng 120 cụm).
  Việc này là sửa dữ liệu nội dung và cách render từng đoạn, nên để thành việc riêng. Spec này chỉ làm phần font
  (`:lang(ja)`) và các chỗ chính (nút ふりがな, footer, dòng Nguồn).
- H-11, phần `aria-pressed` báo trạng thái hai lần: mức thấp, giữ nguyên.

## Câu hỏi mở

- H-2a: chuyển header sang hai hàng ở ≤ 1100 px (đổi bố cục header). Người dùng quyết.
- L-3: màu accent theo level trùng màu đúng/sai. Người dùng quyết.
