# SPEC-16: Thiết kế lại trang chủ theo ảnh mẫu của người dùng

- Trạng thái: Draft (v2: cổng spec v1 đạt, sửa 2 chỗ không khớp nhỏ, bỏ mũi tên xuống ở banner)
- Task: BL-21
- Dựa trên: SPEC-1 (AC-1-17 responsive 320–2560 px, AC-1-18 ngân sách CSS+JS < 60 KB/trang, AC-1-31 sáng/tối,
  AC-1-33 trang chủ landing, AC-1-35 thẻ bộ đề), SPEC-13 (nguyên tắc trong `docs/ui-ux-phan-tich-va-ke-hoach-hinh.md`)
- Ảnh mẫu: `docs/screenshots/spec16/reference.webp` (1344×756, nền tối)
- Thay thế: phần bố cục của AC-1-33 (5 mục toàn màn hình, nhãn "Bước 1/Hiểu kỳ thi/Bước 2/Hỏi nhanh", lưới "BJT trong 30 giây",
  thẻ "Thang điểm BJT", hàng 3 điểm thi thử, cuộn bắt dính). Phần dữ liệu của AC-1-33/AC-1-35 (số câu, phút, khoảng điểm,
  thẻ level, thẻ bộ đề, FAQ, footer, bản in) vẫn giữ và vẫn được test.

## Yêu cầu (lời người dùng)

> "về Ui UX, tôi muốn sửa lại theo phong cách này" (kèm ảnh mẫu trang chủ nền tím đậm)

## Phân tích ảnh mẫu

| Thành phần trong ảnh | Trang hiện tại | Làm gì |
|---|---|---|
| Banner gọn (~1/3 màn hình), chữ và nút bên trái, ảnh chùa và trăng bên phải | Banner chiếm cả màn hình đầu | Thu chiều cao banner, giữ nguyên chữ, nút, ảnh |
| Tiêu đề mục đánh số "01. BJT LÀ GÌ & CHIẾN LƯỢC ÔN LUYỆN", số màu tím nhạt, chữ in hoa, dòng mô tả nhỏ | Nhãn nhỏ "Bước 1" + tiêu đề chữ thường cỡ lớn | Đổi sang tiêu đề đánh số 01–04, in hoa bằng CSS |
| Dải level ngang J5 → J1+ có chấm, nhãn điểm, đoạn tô theo màu | Thẻ "Thang điểm BJT" (thanh 6 ô) | Dải level mới, bấm mốc để vào trang level |
| Hai thẻ cạnh nhau: "Cấu trúc đề thi BJT" (3 ô phần thi) và "Chiến lược" (các chip) | Lưới 4 khối "BJT trong 30 giây" | Hai thẻ mới, số liệu lấy từ facts.json |
| Mục "02. ĐỀ THI THỬ CHUẨN FORMAT BJT": dải "Không cần đăng nhập · Lưu kết quả…" + "Kiểm tra âm thanh: Sẵn sàng (Bấm nghe thử)" | Có thẻ bộ đề, không có kiểm tra âm thanh | Thêm dải thông tin và nút kiểm tra âm thanh |
| Thẻ bộ đề: tên, dòng mô tả, thời lượng/số câu có biểu tượng, nhãn nhỏ, nút tím full chiều ngang | Thẻ bộ đề nền tối | Đổi kiểu thẻ, thêm nhãn nhỏ; giữ chữ và liên kết |
| "Lịch sử thi thử trên trình duyệt này" liệt kê vài lần thi gần nhất, "Xem chi tiết" | Chỉ có liên kết "Xem lịch sử" | Thêm khung lịch sử gần đây (đọc localStorage) |
| Hình nét mảnh (chùa, núi, cành đào) mờ hai bên mục | Không có | Chỉ lên kế hoạch hình (E1–E3) cho Vast; giờ dùng nền chuyển màu nhẹ |
| Mật độ cao: chữ nhỏ, khoảng cách hẹp, khung nội dung hẹp | Mỗi mục cao một màn hình, chữ lớn | Bỏ mục toàn màn hình và cuộn bắt dính, thu khoảng cách |

**Không chép từ ảnh mẫu** (ảnh có số liệu và chữ không đúng):
- Khoảng điểm "J5 (0-399), J4 (400+)…", "190 phút · 60 câu · 0-500 điểm", "610/900 (J1)": dùng số trong `facts.json`.
- "nộp bài biết ngay điểm số và mức J tương đương": trang không ước lượng điểm BJT (điểm tính theo IRT), nên không hứa điều này.
- Chữ lỗi trong chip ("Mẹo làm bài ô Tú vựng…"): chip lấy tiêu đề thật trong `facts.strategy`.

## Phạm vi

1. Trang chủ: banner gọn, 4 mục đánh số theo thứ tự ảnh mẫu, rồi đến phần còn lại của trang:
   `#top` banner → `#about` 01 BJT là gì & chiến lược → `#mock` 02 Đề thi thử → `#levels` 03 Luyện theo level → `#faq` 04 Câu hỏi thường gặp.
   Nút banner "Bắt đầu luyện" vẫn tới `#levels`.
2. Mã mới: thành phần `levelTrack`, `structureCard`, `strategyCard` (components.mjs). Bỏ `quickGrid` và `scaleBar`, vì
   sau thay đổi không trang nào dùng (cả CSS của chúng).
3. `src/assets/js/home.mjs` (mới, tải lười, chỉ trang chủ): kiểm tra âm thanh và lịch sử gần đây. `app.mjs` chỉ thêm một dòng
   `import()` khi trang có `[data-home]`. Chi phí cho trang khác: ~70 B ở app.mjs.
4. `home.css`: viết lại phần của các mục (bỏ snap, bỏ q-grid, scale-card, mock-points, kiểu mục toàn màn hình), thêm kiểu mới,
   cả nền sáng lẫn nền tối.
5. `docs/ui-ux-phan-tich-va-ke-hoach-hinh.md`: thêm nhóm E (hình nét mảnh trang trí mục) vào kế hoạch hình. Không tạo hình.
6. Không đổi: đầu trang (đã giống ảnh mẫu), các trang khác. Áp phong cách này cho trang level, thi thử, BJT là gì… là đợt sau,
   sau khi người dùng xem trang chủ.

## Tiêu chí chấp nhận

- **AC-16-1** Banner gọn: chữ, nút, 3 điểm nổi bật và ảnh nền giữ nguyên; bỏ nút mũi tên xuống (`hero-down`), vì mục 01 đã thấy ngay dưới banner. Ở 1280×800 và 1344×756, banner cao ≤ 55 % chiều cao
  màn hình, và tiêu đề mục 01 nằm trong màn hình đầu (top < innerHeight) khi chưa cuộn.
- **AC-16-2** Thứ tự và tiêu đề: các mục theo thứ tự `top, about, mock, levels, faq`. Mỗi `<h2>` của 4 mục bắt đầu bằng
  `<span class="sec-no" aria-hidden="true">0N.</span>` (01–04), chữ: "BJT là gì &amp; chiến lược ôn luyện",
  "Đề thi thử chuẩn format BJT", "Luyện theo level", "Câu hỏi thường gặp". CSS in hoa tiêu đề (`text-transform`), chữ trong
  HTML giữ chữ thường. Không còn `sec-kicker`. Dải chấm `sec-dots` có 5 liên kết theo đúng thứ tự mới.
- **AC-16-3** Dải level `ol.lv-track`: 6 mốc từ J5 đến J1+ theo `facts.levels`, mỗi mốc đặt ở `left: min/800`, nhãn gồm tên
  level và khoảng điểm (mốc đầu `0–199`, mốc giữa `min+`, mốc cuối `600–800`, theo dữ liệu). J4…J1+ là liên kết tới trang level
  (aria-label có khoảng điểm đầy đủ), J5 không có trang nên là chữ. Đoạn tô dùng màu level. Có câu "Level trên trang là mức
  mục tiêu để luyện, không phải điểm ước lượng." ≤ 560 px dải chuyển thành lưới 2 cột (3 hàng), không cuộn ngang.
- **AC-16-4** Thẻ cấu trúc đề: tiêu đề `{total} câu · {số phần} phần · khoảng {tổng phút} phút`, 3 ô phần thi (tên tiếng Nhật,
  tiếng Việt, `{count} câu · {time}`), dòng cuối "Thang điểm 0–800, không có đậu/rớt · chỉ phần {canReturn} được quay lại sửa",
  liên kết "BJT là gì". Mọi số lấy từ `facts.structure`.
- **AC-16-5** Thẻ chiến lược: chip là tiêu đề trong `facts.strategy.official`, kèm liên kết "Chiến lược làm bài" tới
  `/chien-luoc/`. Nguồn (`src-more`) của mục 01 vẫn còn.
- **AC-16-6** Dải thông tin mục 02: "Không cần đăng nhập · Lưu kết quả trên trình duyệt này", và nút "Kiểm tra âm thanh"
  (`[data-audio-check]`, ẩn khi không có JS) với trạng thái `[data-audio-status]` (`aria-live="polite"`):
  - không có `speechSynthesis` → "Trình duyệt không đọc được";
  - có danh sách giọng nhưng không có giọng tiếng Nhật → "Máy chưa có giọng tiếng Nhật";
  - còn lại → đọc một câu tiếng Nhật ngắn và ghi "Sẵn sàng". Nếu đọc lỗi thì ghi "Không phát được".
  Hàm chọn trạng thái là hàm thuần, có test.
- **AC-16-7** Thẻ bộ đề giữ cấu trúc `li.set-tile` (tên, thanh 3 phần, `80 câu · 45 + 30 + 30 phút`, nút hoặc "Sắp phát hành"),
  thêm nhãn nhỏ `{n} dạng câu` (n = tổng `facts.structure.parts[].types`, hiện là 9, không ghi cứng) và `Có giải thích`. Nút tím full chiều ngang. Thẻ "Thi nhanh" giữ nguyên chữ
  và liên kết. Liên kết "Xem lịch sử" và `data-streak` vẫn có trong mục.
- **AC-16-8** Lịch sử gần đây `[data-recent]` (ẩn sẵn): `home.mjs` hiện tối đa 3 lần thi mới nhất từ localStorage `mock-history`,
  mỗi dòng gồm tên (Đề n / Thi nhanh / Thi thử), ngày giờ, `đúng c/t`, kèm liên kết "Xem chi tiết" tới `/lich-su/`.
  Không có bản ghi, hoặc không đọc được localStorage, thì vẫn ẩn. Không hiện điểm BJT hay level ước lượng. Hàm dựng dòng là hàm
  thuần, có test.
- **AC-16-9** Mục 03 giữ dải chặng và 5 thẻ level (cardLine, số câu/từ, tiến độ), bỏ thẻ "Thang điểm BJT". Mục 04 giữ FAQ 4 câu,
  câu đầu mở sẵn, có liên kết "Xem tất cả câu hỏi".
- **AC-16-10** Phong cách:
  - Mục không còn cao bằng màn hình và không còn `scroll-snap`.
  - Khung nội dung tối đa 1040 px.
  - Thẻ có viền mảnh `--line`, bo 14–16 px.
  - Hai mục 01 và 03 có dải nền khác màu với 02 và 04.
  - Đúng cả nền sáng lẫn nền tối, chữ đủ tương phản (AA).
  - Bản in vẫn chữ tối, mở sẵn nguồn và FAQ.
- **AC-16-11** Responsive: 320, 375, 768, 1280, 1440, 2560 px không cuộn ngang; thẻ cấu trúc và chiến lược xếp chồng ≤ 760 px;
  bộ đề 1 cột ≤ 560 px; nút ≥ 44 px.
- **AC-16-12** Ngân sách: trang chủ (gồm `home.css` và `home.mjs`) và mọi trang khác vẫn < 60 KB CSS+JS. `home.mjs` chỉ tải ở
  trang có `[data-home]`. Test AC-1-18 tính `home.mjs` cho trang chủ.
- **AC-16-13** Kế hoạch hình có nhóm E (E1–E3, hình nét mảnh trang trí mục) với prompt, kích thước, chỗ dùng. Không thêm file hình.
- **AC-16-14** Test: test bố cục AC-1-33 được viết lại theo SPEC-16, giữ mọi kiểm tra dữ liệu (số câu, phút, khoảng điểm, thẻ
  level, thẻ bộ đề, FAQ, footer, in). Có ảnh trước/sau ở 1344×756 (tối, sáng) và 375 px.

## Luồng chạy

```mermaid
flowchart TD
  F[facts.json, levels, sets] --> B[build: homeMain]
  B --> H[#top banner gọn]
  B --> A[#about 01: levelTrack + structureCard + strategyCard]
  B --> M[#mock 02: dải thông tin + thẻ bộ đề + khung lịch sử ẩn]
  B --> L[#levels 03: dải chặng + thẻ level]
  B --> Q[#faq 04]
  P[Trình duyệt mở trang chủ] --> APP[app.mjs]
  APP -->|có data-home| HM[import home.mjs]
  HM --> R{localStorage mock-history có bản ghi?}
  R -->|có| RS[hiện 3 lần thi mới nhất]
  R -->|không| RH[giữ ẩn]
  HM --> AC[hiện nút Kiểm tra âm thanh]
  AC -->|bấm| V{speechSynthesis? giọng ja?}
  V -->|không có API| S1[Trình duyệt không đọc được]
  V -->|không có giọng ja| S2[Máy chưa có giọng tiếng Nhật]
  V -->|có| S3[đọc câu thử, ghi Sẵn sàng]
```

## Rủi ro

- Trang chủ ngắn hơn và dày hơn: ở mobile, mục 01 dài vì dải level dọc. Cách xử lý: lưới 2 cột ≤ 560 px.
- Bỏ lưới "BJT trong 30 giây" làm mất khối "Quay lại sửa?" và "~2 giờ". Cách xử lý: ghi trong thẻ cấu trúc (dòng cuối và tiêu đề).
- Nhiều test cũ của AC-1-33 khóa cấu trúc cũ. Test được viết lại theo AC mới, giữ nguyên các kiểm tra dữ liệu, không xoá để test xanh.
- Ảnh mẫu là ảnh dựng bằng AI nên chi tiết không chính xác. Chỉ lấy phong cách và bố cục, không lấy số liệu.

## Câu hỏi mở

- Có áp phong cách này cho trang level, thi thử, BJT là gì… không? Đề xuất: làm đợt sau, khi người dùng đã xem trang chủ.
