# Báo cáo kiểm thử — SPEC-1 (2026-12-13)

## 1. Test tự động (`npm test`)

`node --test tests/*.test.mjs` trên Node v20.19.4: **49 test, 49 đạt, 0 lỗi**.

| File | Kiểm gì | AC |
|---|---|---|
| `tests/lib.test.mjs` | canonical JSON + hash, escape, furigana (ruby/plain/reading), URL đường dẫn con, meta, JSON-LD, robots, sitemap | 1-12…1-15, 1-19 |
| `tests/schema.test.mjs` | validator: 9 dạng câu, 4 lựa chọn, giải thích, scene/audio/document/passage, kana, 2 reviewer ≠ người soạn, hash lệch, fail/unclear, dòng sau thắng, mock, facts | 1-2, 1-3, 1-6, 1-19 |
| `tests/content.test.mjs` | dữ liệu thật: 125/125 mục đủ 2 pass đúng hash; 5 level đúng khoảng điểm, ≥12 từ, ≥9 câu, đủ 9 dạng; facts khớp nghiên cứu 01; chiến lược tách nguồn | 1-1…1-6 |
| `tests/core.test.mjs` | sao, streak qua tháng/năm, kho lưu trữ chịu lỗi, luật thi thử (không quay lại phần 1–2, quay lại phần 3, nộp khi hết), đồng hồ, chọn giọng | 1-7, 1-9, 1-20 |
| `tests/build.test.mjs` | build thật 2 lần (đường dẫn con / gốc): đủ trang, HTML có sẵn câu hỏi, meta, 1 h1, OG 1200×630, JSON-LD, sitemap/robots/llms, link nội bộ, không tài nguyên ngoài, CSS+JS < 60 KB, miễn trừ + link Issues, workflow + README | 1-1, 1-5, 1-9, 1-11…1-18, 1-21 |

## 2. Kiểm trên trình duyệt thật (khung xem trước của ứng dụng, Chromium)

Bản build `SITE_URL=http://localhost:4173/`, phục vụ bằng `python3 -m http.server`.

| # | Kiểm | Cách làm | Kết quả |
|---|---|---|---|
| 1 | Không tràn ngang (AC-1-17) | 10 trang × 360/768/1280 px, mỗi trang trong iframe đúng bề rộng, so `scrollWidth` | ✅ 30/30 không tràn (thanh chọn level cuộn ngang bên trong là chủ ý) |
| 2 | Chữ ≥ 16 px (AC-1-17) | quét `main p, li, td, .opt` | ⚠️ lần đầu: `.src`, `.eyebrow` 14.4 px, `.vocab-ex` 15.5 px → đã nâng lên 1rem ✅ |
| 3 | Nút ≥ 44 px (AC-1-17) | quét `button, .btn, .chip, nav a` hiển thị | ✅ 0 nút thấp hơn 44 px |
| 4 | Tương phản (AC-1-17) | script tính tỉ lệ WCAG cho màu level/nhấn trên #fff và #fff7ed | ✅ mọi màu chữ ≥ 4.5:1 trên nền dùng thật |
| 5 | Chọn đáp án (AC-1-7) | J4: 1 câu chọn sai, 10 câu đúng | ✅ báo sai/đúng ngay, mở giải thích, khoá lựa chọn; cuối bài "10/11 ★★☆"; lưu `best:j4`, streak 1 ngày |
| 6 | Tiến độ ở trang chủ (AC-1-7) | mở `/` sau bài J4 | ✅ thẻ J4 "★★☆ · tốt nhất 10/11", "🔥 Chuỗi học: 1 ngày" |
| 7 | localStorage bị chặn (AC-1-7) | J3 trong iframe, `localStorage` ném `SecurityError` | ✅ làm đủ 11/11, bật/tắt furigana vẫn chạy, 0 lỗi JS |
| 8 | Nghe ja-JP (AC-1-8) | bấm 🔊 câu 1 J4 | ✅ có giọng ja-JP, đang đọc; nội dung đọc là kana đã duyệt (おとこのひとは…) |
| 9 | Không có giọng tiếng Nhật (AC-1-8) | giả lập chỉ có giọng en-US; giả lập không có Web Speech | ✅ báo "Máy chưa có giọng tiếng Nhật"/"Trình duyệt không hỗ trợ đọc" và tự mở lời thoại, 0 lỗi |
| 10 | Thi thử (AC-1-9) | làm hết 13 câu | ✅ phần 1–2 không có nút quay lại, "Câu tiếp" khoá tới khi chọn; phần 3 đồng hồ 06:00, quay lại sửa được; kết quả theo phần 4/4, 3/3, 4/6, 2 câu "Chưa trả lời", hiện lại 13 câu kèm giải thích |
| 11 | Hết giờ tự nộp (AC-1-9) | giả lập đồng hồ +6 phút 2 giây | ✅ hiện "Còn 00:00" và tự hiện kết quả |
| 12 | Furigana (AC-1-10) | bấm nút ở `/`, mở `/j2/` | ✅ `rt` ẩn, nhãn "ふりがな: Tắt", được ghi nhớ |
| 13 | Bàn phím (AC-1-17) | Tab đầu tiên vào "Bỏ qua tới nội dung"; Enter trên lựa chọn | ✅ chọn được bằng Enter, có vòng focus |
| 14 | Console (AC-1-18) | mở 10 trang | ✅ 0 lỗi JS; một lỗi 404 duy nhất là do cố ý mở `/nope/` trên server thử (GitHub Pages sẽ trả `404.html`) |

## 2b. v14 — header dính, giao diện sáng/tối (2026-12-13, bản nháp `--draft`)

Test tự động: core + lib + schema **44/44**, build (bản nháp) **23/23** (thêm: `resolveTheme`, script `<head>` trước stylesheet + nút giao diện trên mọi trang,
`style.css` không gõ cứng màu trắng ngoài khối biến và có khối tối trong `@media screen`). `content.test.mjs` vẫn 3 lỗi đã biết (mục chờ duyệt lại, bộ icon v2 chưa tạo).

| # | Kiểm | Cách làm | Kết quả |
|---|---|---|---|
| 1 | Header dính (AC-1-30) | 8 loại trang × 9 cỡ AC-1-17 × 2 giao diện = 144 lượt, iframe đúng cỡ, cuộn 1500 px (hoặc tới cuối) | ✅ header `top: 0`; trang chủ có `is-solid`; không tràn ngang; dải chọn level dính sát header trên màn rộng; thanh điểm/đồng hồ không bị che. Lần đầu header điện thoại 148–191 px, xoay ngang 158 px → tách dải chọn level khỏi header, header một hàng ≥ 721 px → 95–97 px (điện thoại), 59 px (xoay ngang, máy tính) |
| 2 | Tương phản AA (AC-1-31) | script đo mọi phần tử có chữ (trộn nền bán trong suốt, đọc `color(srgb …)`) ở 7 trang × 2 giao diện, 1280 px | ✅ giao diện tối 0 lỗi. Giao diện sáng: nhãn "Nảy mầm" 4.49 (có từ trước) → làm đậm chữ nhãn chặng ✅; nút gradient bị script báo nhầm vì không đọc gradient (chữ trắng trên tím #5b21b6–#7c3aed) |
| 3 | Nút giao diện (AC-1-31) | bấm trên `/j2/`, tải lại | ✅ đổi `data-theme`, `aria-pressed`, nhãn Sáng/Tối, lưu `bjt-learn:theme` = `"light"`, tải lại vẫn giữ; ≤ 480 px nút 44×44 chỉ có biểu tượng |
| 4 | Theo hệ điều hành | xoá lựa chọn đã lưu, máy đang dùng giao diện tối | ✅ trang mở ở giao diện tối |
| 5 | Ảnh chụp | Chrome headless 1440 px, `preferredColorScheme` sáng/tối: `docs/screenshots/v14-{home,j2,about}-{light,dark}.png` | ✅ thẻ level, infographic, trang level đúng màu cả hai giao diện. Phát hiện nhãn phần ô "80 câu" đè nhau ở 1440 px (lỗi từ v12) → thu nhỏ/cắt nhãn cho vừa cột ✅ |
| 6 | Tài nguyên, console | HEAD mọi `src`/`href` nội bộ của 11 trang; console lần tải mới | ✅ tất cả 200, 0 lỗi |

## 2c. v15 — trình phát lời thoại, banner 100vh, tách `home.css` (2026-12-13, bản nháp `--draft`)

Test tự động: core + lib + schema **45/45**, build (bản nháp) **23/23**. Ngân sách AC-1-18 đo trên bản build: phần chung 43 540 byte,
trang có câu nghe 52 992 byte, trang chủ 57 971 byte (giới hạn 61 440 byte).

Cách chạy: iframe cùng origin đúng cỡ trên `http://localhost:4173`. Lượt cần giả lập thì tải HTML qua `srcdoc` có `<base>` và chèn script trước mọi script của trang.
Script đó ghi `error`/`unhandledrejection`/`console.error`/`console.warn`, bọc `speechSynthesis.speak` và dời `Date.now` để giả lập hết giờ.

| # | Kiểm | Cách làm | Kết quả |
|---|---|---|---|
| 1 | Banner, thẻ level (AC-1-28) | trang chủ, 9 cỡ AC-1-17 × 2 giao diện | ✅ banner ≥ chiều cao màn (844×390: 475 px vì nội dung cao hơn); mép trên thẻ level đầu − mép dưới banner = 40 px ở cả 18 lượt; không tràn ngang |
| 2 | Tách `home.css` (AC-1-18) | computed style 28 thuộc tính của mọi phần tử `/` và `/bjt-la-gi/`, sáng/tối × 1280/390, trước và sau khi tách; 11 trang còn lại ở 320 px | ✅ không khác một giá trị nào; chỉ `/` và `/bjt-la-gi/` liên kết `home.css`; không trang nào tràn ngang |
| 3 | Chưa có JS (AC-1-30/31) | bỏ lớp `app-ready` trên trang chủ | ✅ nút giao diện `display: none`, header trang chủ `position: absolute` (không fixed); thêm lại thì `flex` / `fixed` |
| 4 | Chú thích khi focus bàn phím (AC-1-31) | nhấn Tab thật 9 lần tới nút giao diện | ✅ `:focus-visible`, chú thích "Chuyển sang giao diện sáng" hiện (opacity 1); `aria-label` cố định "Giao diện tối", `aria-pressed="true"` |
| 5 | `localStorage` lỗi (AC-1-31) | mọi hàm của `Storage.prototype` ném `SecurityError` trước khi trang chạy; `/`, `/j3/`, `/thi-thu/` | ✅ trang chạy (`app-ready`), bấm nút đổi tối → sáng, `aria-pressed` đổi; 0 lỗi JS |
| 6 | In khi đang giao diện tối (AC-1-31, AC-1-32) | (a) Chrome headless `--force-dark-mode` in PDF trang chủ: `docs/test-evidence/v15-print-dark-home.pdf`; (b) bật luật `@media print`, tắt `@media screen` trên `/`, `/bjt-la-gi/`, `/j3/` đang tối (đã mở trình phát) | ✅ (a) ảnh màn hình cùng cấu hình là nền tối, bản PDF nền sáng chữ tối, không header/nút, canvas infographic ẩn, danh sách chữ hiện; (b) nền `rgb(250,247,255)`, chữ `rgb(31,18,53)`, `.info30` ẩn, `.facts-list` tĩnh và có chiều cao, `.player` ẩn, header ẩn |
| 7 | Danh sách giọng rỗng (AC-1-32) | `getVoices()` luôn trả `[]`, `/j3/`, bấm Nghe | ✅ tới 0,4 s chưa có thanh (đang chờ `voiceschanged`), tới 2 s thanh hiện, 5 lời được đưa vào `speak`, đang đọc, "Đang đọc…", tô sáng 1 lời; 0 lỗi |
| 8 | Hết giờ phần, nộp bài (AC-1-32) | thi giờ thật: đang đọc thì dời `Date.now` 3 giờ; thi nhanh: đang đọc thì bấm Nộp bài | ✅ hết giờ: ngừng đọc, sang câu khác, trình phát về "Lời 1/5"; nộp bài: ngừng đọc, hiện kết quả; 0 lỗi. Thi nhanh không có đồng hồ nên không có lượt hết giờ |
| 9 | Nút, tua, tốc độ, hai câu (AC-1-32) | `/j3/` ở 390×844: phát, tạm dừng, lời sau khi đang dừng, phát tiếp, đổi tốc độ 1.2, kéo tới lời 4, phát câu khác, dừng | ✅ tạm dừng thì ngừng đọc; lời sau khi tạm dừng chỉ dời "Lời 2/5"; phát tiếp đọc từ lời 2; đổi tốc độ vẫn đọc; kéo → "Lời 4/5", `aria-valuetext` "Lời 4 trên 5"; phát câu 2 thì câu 1 dừng; dừng → "Lời 1/n"; 0 lỗi, 0 cảnh báo console |
| 10 | Tô sáng lời đang đọc (AC-1-32) | lượt 7–9 | ✅ lời trong `.transcript` được tô khi đang phát/tạm dừng. Câu phần 1 đọc thêm 4 phương án (`1。…`) sau lời thoại; các lời này không có trong lời thoại nên không có dòng để tô (đúng, phương án là nút đáp án) |
| 11 | Thanh ở 3 cỡ (AC-1-32) | `/j3/` mở cả 7 trình phát ở 320×640, 844×390, 1280×800 | ✅ 7 thanh, nút nhỏ nhất 44 px, không tràn, `player.css` tải lười |

Còn lại: đọc trên iPhone/iPad thật (mở khoá đọc trong thao tác bấm) chưa thử, vì máy thử chỉ có Chromium trên macOS.

## 2d. v16/v17 — trang chủ landing page, icon level SVG, màn thi thử (2026-12-13, bản nháp `--draft`)

Theo bản Claude Design người dùng đã duyệt. Spec gate #249 (v16), #252 (v17); code gate #250 (fail: D1 tài liệu phần 2 nằm dưới phương án, D2 bản in chữ sáng), #251 (fail: chữ spec AC-1-34 lệch code) → #253 pass.

Test tự động: `core` + `lib` + `schema` 45/45, `build` (bản nháp) 26/26. Test mới: trang chủ đủ 5 icon `level-icon`, FAQ JSON-LD trang chủ khớp chữ hiển thị và cùng số câu (AC-1-13), icon level SVG (5 hình khác nhau, không thẻ cấm, ≤ 4 KB, id không trùng), landing page (5 mục, nhãn nhỏ, 4 thẻ số liệu khớp `facts.json`, dải thi thử, FAQ, chấm, snap chỉ ≥ 1081 × 700, beforeprint/afterprint), màn thi thử (thanh trạng thái, `mock.css` chỉ ở `/thi-thu/`, chỉ câu có hình cảnh xếp lưới 2 cột, câu kèm tài liệu: tài liệu trước câu hỏi), `partTicks`. Kiểm đột biến: đặt lại luật 2 cột cũ `:has(.scene, .listen-row)` → test AC-1-34 fail.
`tests/content.test.mjs` còn 3 lỗi **không do v16**: 8 mục nội dung bị reviewer `fail` (j1p-q02, j1-q02, j1-q03, j2-q02, j3-q02, j3-q03, j4-q01, j4-q03) và prompt icon v2 chưa tạo lại (BL-6); build thật vẫn từ chối tới khi sửa.

| # | Kiểm | Cách làm | Kết quả |
|---|---|---|---|
| 1 | Ngân sách (AC-1-18) | cộng CSS + JS mỗi trang (bản cuối) | ✅ `/` và `/bjt-la-gi/` 60 785 B (còn 655 B), `/thi-thu/` ≈ 56 950 B, `/j3/` 53 652 B < 61 440 — trang chủ sát ngân sách, thêm CSS phải bỏ bớt ở chỗ khác |
| 2 | Trang chủ 1440 × 900 (AC-1-28, AC-1-33) | sáng/tối, cuộn từng mục | ✅ banner có nhãn, 3 điểm, nút xuống; 5 thẻ icon SVG + thanh tiến độ (J4 7/11); 4 thẻ số liệu; dải thi thử tím; FAQ phẳng; `scroll-snap-type: y mandatory`; chấm `aria-current` đúng mục |
| 3 | Trang chủ 390 / 320 (AC-1-17, AC-1-33) | cuộn, `scrollWidth` | ✅ thẻ level hàng ngang icon 64 px, thẻ số liệu 2 × 2, không snap, không tràn ngang |
| 4 | In (AC-1-33, AC-1-32) | phát `beforeprint`/`afterprint`; reviewer giả lập luật in | ✅ mở rồi đóng lại mọi `details`; dải thi thử, nhãn banner, nhãn quay lại sửa in chữ tối, không nền |
| 5 | Màn thi thử 1440 (AC-1-34) | thi giờ thật, chọn đáp án | ✅ thanh tím dính, "Câu 1 / 20", 20 vạch, đồng hồ vàng, "Nộp bài"; câu có hình cảnh 2 cột, phương án số tròn, chọn → tô đặc; mỗi lần chỉ 1 câu (lỗi đầu: `display: grid` đè `[hidden]` → thêm `:not([hidden])`); câu phần 2 kèm tài liệu (j4-q06) 1 cột, tài liệu trước câu hỏi |
| 6 | Màn thi thử 390 / 320 (AC-1-34) | như trên | ✅ thanh một hàng (đồng hồ chỉ còn số, nhãn ẩn cho mắt), vạch thành 1 thanh; hàng "Câu tiếp" dính đáy + ghi chú "Phần 1 không quay lại câu trước."; lỗi đầu: chữ tiến độ bị bóp từng ký tự, tràn 4 px ở 320 → đã sửa |
| 7 | Giao diện tối (AC-1-31) | `bjt-learn:theme` = `"dark"` | ✅ thẻ level, dải thi thử, màn thi thử đúng màu |
| 8 | Console, tài nguyên | lần tải mới `/`, `/thi-thu/` | ✅ 0 lỗi, không tài nguyên ≥ 400 |
| 9 | Ma trận trang chủ (AC-1-17, AC-1-33) | 320×568, 360×740, 390×844, 768×1024, 1024×768, 1024×600, 1280×800, 1920×1080, 2560×1440, 844×390 × sáng/tối = 20 lượt: tràn ngang, phần tử tràn khỏi thẻ, tiêu đề mục bị header che sau khi tới mục, mở hết FAQ rồi cuộn tới footer | ✅ 20/20: `scrollWidth − clientWidth` = 0, không phần tử tràn thẻ (chi tiết thẻ số liệu ẩn cho mắt ở ≤ 560 px được loại trừ đúng), không tiêu đề nào bị che, tới được footer; snap `y mandatory` chỉ ở 1280×800, 1920, 2560, các cỡ khác `none` |
| 10 | Vị trí mục bằng input thật (AC-1-33) | Chrome headless qua CDP, 1280×800 và 1440×900, rồi 1280×800 + `prefers-reduced-motion: reduce`: 4 × Page Down, 4 × Page Up, bấm chuột vào chấm #faq/#quick/#top | ✅ mọi bước mép trên mục = 0 px (levels → quick → mock → faq → ngược lại); `scroll-behavior` = `auto` (không cuộn mượt) ở cả hai chế độ chuyển động |
| 11 | Bánh xe (AC-1-33) | như lượt 10, `mouseWheel` delta 120 / 360 / 800 px | ⚠️ delta 800 px sang mục kế, mép trên = 0; delta 120 và 360 px (kiểu touchpad, độ chính xác pixel) trình duyệt snap về điểm gần nhất nên ở lại mục cũ — đúng hành vi `mandatory`. Chuột có nấc thật (snap theo hướng như Page Down) **chưa kiểm được** trong môi trường này |
| 12 | Tương phản AA (AC-1-31) | script trộn nền bán trong suốt, đọc `color(srgb …)`; 81 phần tử chữ của thẻ level, thẻ số liệu, dải thi thử, FAQ, nhãn mục, banner (nhãn, điểm) ở 320 và 1280 px; 37 phần tử của thanh trạng thái, thẻ câu, phương án, hàng nút ở `/thi-thu/` 1440 px; sáng/tối | ✅ 0 phần tử dưới 4.5:1 (3:1 với chữ lớn). Một báo nhầm: nút "Câu tiếp" nền gradient (script không đọc gradient) — chữ trắng trên #7c3aed ≈ 5.7:1, trên #5b21b6 ≈ 8.6:1 |
| 13 | Màn thi thử 4 cỡ × 2 giao diện (AC-1-34) | 1440×900, 1024×768, 390×844, 844×390 × sáng/tối; thi giờ thật: câu 1, chọn + sang câu 2, câu phần 2 kèm tài liệu, câu 1–2 phần 3, rồi dời `Date.now` 2 giờ | ✅ 8/8: không tràn ngang; câu có hình 2 cột ở ≥ 1000 px, 1 cột ở nhỏ hơn; câu kèm tài liệu luôn 1 cột; phương án cao 64–102 px, viền 2 px; phương án cuối không bị hàng nút che sau khi cuộn hết; "Câu trước" ẩn ở phần 1–2 + ghi chú "Phần k không quay lại câu trước.", hiện ở phần 3; độ sáng vạch (đã trộn alpha trên nền thanh 0,008, lượt 15): đang làm 0,72, đã qua 0,43, chưa tới 0,05 — vạch đang làm sáng nhất; hết giờ phần 3 tự nộp và hiện kết quả. Thanh trạng thái cách header 8 px suốt lúc thẻ câu còn trên màn; chỉ khi thẻ câu đã cuộn hết lên (844×390) thì thanh đi theo thẻ — đúng `position: sticky` |
| 14 | Cuộn lên vào mục cao hơn màn (AC-1-33) | CDP 1100×720 (snap bật; mục "Chọn level" cao 796 px): đứng ở mục kế rồi Page Up | ✅ mép dưới mục = đáy khung nhìn (0 px), mép trên −76 px |
| 15 | Độ sáng vạch có alpha (AC-1-34) | CDP 1440: trộn màu vạch với nền thanh `#1a1033` | ✅ đang làm 0,722 > đã qua 0,431 > chưa tới 0,050 |
| 16 | Console 11 trang × sáng/tối (AC-1-18) | CDP: `Runtime.exceptionThrown`, `console.error`, `Log` lỗi tài nguyên trên `/`, BJT là gì, chiến lược, thi thử, 5 level, lịch sử, quyền riêng tư | ✅ 22 lượt, 0 lỗi |
| 17 | Ảnh chụp đặt cạnh bản vẽ (AC-1-33, AC-1-34) | CDP: 5 mục trang chủ × 1280×800 / 390×844 × sáng/tối, màn thi thử 1440×900 / 390×844 × sáng/tối: `docs/screenshots/v16-home-*.png`, `v16-exam-*.png` (24 ảnh); so với `Main`, `HomePhone`, `Exam`, `ExamPhone` của bản Claude Design | ✅ bố cục, thứ tự, màu khớp bản vẽ, trừ các khác biệt đã ghi trong spec (font hệ thống, v.v.). Phát hiện: nhãn "Thi giờ thật · Phần 1" ở 390 px xuống dòng tách "1" → điện thoại chỉ hiện "Phần 1" như bản vẽ (chế độ vẫn có cho trình đọc màn hình), chụp lại ✅ |

## 3. Chưa kiểm được trước khi deploy

- AC-1-16: lần chạy GitHub Actions đầu tiên và URL Pages trả 200. Kiểm sau khi push.
- Giọng đọc trên iOS/Android thật: chưa thử, vì máy thử chỉ có Chromium trên macOS.
