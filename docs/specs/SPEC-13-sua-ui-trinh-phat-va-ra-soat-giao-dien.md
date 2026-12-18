# SPEC-13: Sửa trình phát (thanh tiến độ, chọn tốc độ) và rà soát lỗi giao diện

- Trạng thái: Draft (v2 — cổng spec v1: R6 ngân sách unclear → ghi rõ cách bù bằng `level.css`, số byte đo được, chi phí L4/L5 ở style.css, selector focus; v1)
- Task: BL-20
- Dựa trên: SPEC-1 (AC-1-17 responsive 320–2560 px, AC-1-18 ngân sách CSS+JS < 60 KB/trang, AC-1-31 sáng/tối,
  AC-1-32 trình phát lời thoại), SPEC-12 (AC-12-1, AC-12-3 dropdown level)
- Phân tích thói quen người dùng, gu thẩm mĩ và kế hoạch hình: `docs/ui-ux-phan-tich-va-ke-hoach-hinh.md`

## Yêu cầu (lời người dùng)

> "về ui ux của trang chưa được tốt. hãy phân tích thói quen người dùng, phân tích gu thẩm mĩ để sửa lại (nếu cần tạo hình
> ảnh nào thì hãy lên plan. tôi sẽ thuê vast ai rồi thực hiện sau.) Ngoài ra, vẫn còn 1 vài lỗi về UI. hãy rà soát lại.
> VD: thanh chạy audio đang lỗi UI. chỗ dropdown tốc độ trông cũng khá phèn."

Kèm theo từ phiên điều phối: rà soát cả site (desktop và mobile, nền sáng và tối), ưu tiên thanh tiến độ audio (rãnh, phần tô,
nút kéo thẳng hàng, giống nhau giữa các trình duyệt) và ô tốc độ (đẹp, dễ bấm trên mobile, vẫn có bàn phím và aria); giữ
ngân sách 60 KB; không tạo hình mới, chỉ lên kế hoạch.

## Kết quả rà soát (trình duyệt pane, 1280 px và 375 px, sáng và tối, ngày 2026-12-18)

Trang đã xem: `/`, `/bjt-la-gi/`, `/chien-luoc/`, `/j4/`, `/j3/`, `/j1-plus/`, `/thi-thu/`, `/thi-thu/de-1/` (luyện và thi),
`/hoi-thoai/`, `/lich-su/`, `/quyen-rieng-tu/`. Quét tự động: không trang nào cuộn ngang ở 375 px và 1280 px.

| # | Lỗi | Ở đâu | Nguyên nhân |
|---|-----|-------|-------------|
| L1 | Thanh tiến độ: phần rãnh còn lại hiện kiểu gốc của trình duyệt (hai nét mảnh ở nền tối, gần như không thấy ở nền sáng), nút kéo lệch xuống dưới rãnh, màu tô xanh hệ thống (Chrome) thay vì tím | Mọi trình phát | `.pseek` thiếu `appearance: none` nên Blink/WebKit bỏ qua `::-webkit-slider-runnable-track`; không định kiểu nút kéo; `--track` sáng `#f4f0fb` gần trùng nền `--panel` `#fbf9ff` |
| L2 | Phần tô và nút kéo không khớp: ảnh người dùng "Lời 4/6" nút ở 60 % nhưng tô dừng ở ~57 % | Mọi trình phát | Nút theo `index / (n − 1)`, phần tô theo tiến độ liên tục `(index + frac) / n` |
| L3 | Ô tốc độ là `<select>` mặc định ("0,9× ⌄"), lệch phong cách với các nút tròn, trên mobile phải mở danh sách hệ thống | Mọi trình phát | Dùng `<select>` gốc |
| L4 | ≤ 380 px (iPhone SE/12 mini/Android 360–375 px) ở trang không thuộc level, nút level chỉ còn "▾", không rõ là gì | Trang chủ, thi thử, hội thoại, lịch sử… | Luật SPEC-12 ẩn chữ "Level" ở mọi trang ≤ 380 px, kể cả khi không có tên level hiện |
| L5 | Menu chính trên mobile cuộn ngang nhưng mục cuối bị cắt cứng ("Thi thử"), không có dấu hiệu còn mục bên phải | Mọi trang ≤ 720 px | `overflow-x: auto` + ẩn thanh cuộn, không có viền mờ |

Ghi nhận, ngoài phạm vi lần này: thanh điểm dính (`.score-bar`) ở trang level là viên nổi, chữ phía sau lộ hai bên khi cuộn
(đúng thiết kế AC hiện có, không vỡ bố cục).

## Phạm vi

1. **Thanh tiến độ (L1, L2)** trong `player.css` / `player.mjs`:
   - `.pseek` có `appearance: none` (kèm `-webkit-appearance`), nền trong suốt, cao 44 px (vùng chạm) như cũ.
   - Rãnh cao 6 px, bo tròn, nền = gradient: phần đã qua `var(--accent)` tới `--p`, phần còn lại màu chữ pha trong suốt
     (`color-mix(in srgb, var(--ink) 18%, transparent)`) để thấy rõ ở cả nền sáng lẫn tối. Cùng một khai báo cho
     `::-webkit-slider-runnable-track` và `::-moz-range-track`.
   - Nút kéo tròn 16 px màu `--accent`, viền vòng `--card` (bằng `box-shadow`, không đổi kích thước), căn giữa rãnh:
     WebKit `margin-top: -5px` ((6 − 16) / 2); Firefox `::-moz-range-thumb` cùng kích thước, `border: 0`.
   - `--p` = vị trí nút: `index / (n − 1)` (n ≥ 2); n = 1 thì 0 %, hoặc 100 % khi đã đọc hết. Hàm thuần mới
     `playerSeekPct(s)` trong `player.mjs` (giữ `playerProgress` cho test cũ). Phần tô luôn dừng dưới nút kéo.
   - Không bỏ `aria-label`, `aria-valuetext`, bước 1 lời, phím mũi tên như cũ.
2. **Chọn tốc độ (L3)**: thay `<select class="pspeed">` bằng nhóm nút phân đoạn
   `<div class="pspeed" role="radiogroup" aria-label="Tốc độ đọc">` gồm 4 `<label>` chứa `<input type="radio">` gốc
   (tên nhóm riêng mỗi trình phát) + `<span>` nhãn "0,7×", "0,9×", "1×", "1,2×".
   - Radio gốc ẩn trực quan (vẫn focus được) → mũi tên trái/phải đổi tốc độ, Tab vào/ra nhóm, trình đọc màn hình đọc
     "Tốc độ đọc, nhóm nút chọn, 0,9×, đã chọn, 2 trên 4" — không cần JS bàn phím riêng.
   - Mục đang chọn (`.pspeed :checked + span`) nền `--grad` chữ `--on-accent`; mục khác chữ `--muted`; focus bàn phím
     (`.pspeed :focus-visible + span`) hiện viền 3 px `--focus` quanh nhãn.
   - Mỗi nhãn rộng ≥ 44 px, cao 44 px; nhóm bo tròn kiểu viên thuốc, viền `--line`, cùng ngôn ngữ với nút tròn.
   - `render` đánh dấu `checked` radio theo `s.rate`; sự kiện `change` của nhóm gọi `playerSetRate`.
3. **Nút level ≤ 380 px (L4)**: chữ "Level" chỉ ẩn trực quan khi nút có tên level đi kèm (trang level), dùng
   `.lv-word:has(~ .dot)`; trang khác vẫn ghi "Level ▾". Trình duyệt không hỗ trợ `:has` thì luôn hiện chữ (chấp nhận).
4. **Menu chính mobile (L5)**: ≤ 720 px, `.main-nav` có viền mờ 24 px ở mép phải (`mask-image`) và đệm phải 16 px để mục
   cuối vẫn đọc rõ khi đã cuộn hết.
5. **Ngân sách**: AC-1-18 vẫn đạt mọi trang. Đo thử (bản dựng có mục 1–4): CSS trình phát + JS radio + mask/`:has` ở
   `style.css` (~100 B, tính vào mọi trang) làm trang chọn bộ đề vượt 584 B và trang hội thoại vượt 164 B. Bù bằng cách
   tách **`src/assets/level.css`**: các luật chỉ trang level dùng (`.level-hero*`, `.eyebrow`, `.stage-pill`, `.vocab*`,
   `.score-bar`, `.quiz-done*`, `.praise-icon`, luật tối `.level-hero-art::before`, luật ≤ 720 px của chúng) chuyển nguyên văn
   từ `style.css` sang; `layout.mjs` chỉ gắn `<link>` khi trang có `class="level-hero` (`LEVEL_CSS_RE`, giống `home.css`/
   `mock.css`). Kết quả đo: trang chọn bộ đề còn ~1,9 KB, hội thoại ~2,3 KB; trang level tổng không đổi (chỉ thêm 1 thẻ
   link). Các test đọc `style.css` cho luật đã chuyển (BL-6 luật tối, quét màu cứng, quét ký tự, tổng ngân sách) được mở rộng
   sang `level.css` — không bỏ kiểm tra nào.
6. **Tài liệu**: `docs/ui-ux-phan-tich-va-ke-hoach-hinh.md` — phân tích thói quen người học BJT người Việt, gu thẩm mĩ
   hiện tại, nguyên tắc thiết kế; kế hoạch hình (danh sách, vị trí, kích thước, prompt, model gợi ý) cho người dùng tự
   chạy trên Vast AI. Không tạo hình trong spec này.

Ngoài phạm vi: thiết kế lại trang (bố cục mới, màu mới), tạo hình, đổi `.score-bar`.

## Tiêu chí chấp nhận

- **AC-13-1** Thanh tiến độ: `player.css` có `.pseek` với `appearance: none`; rãnh 6 px cùng nền gradient dùng `--p` cho
  cả `::-webkit-slider-runnable-track` và `::-moz-range-track`; phần còn lại dùng `color-mix(... var(--ink) ...)`; nút kéo
  `::-webkit-slider-thumb` (16 px, `margin-top: -5px`, `-webkit-appearance: none`) và `::-moz-range-thumb` (16 px,
  `border: 0`). Trên trình duyệt pane (Chromium) ở nền sáng và tối, 1280 px và 375 px: tâm dọc nút kéo trùng tâm rãnh
  (đo ảnh chụp), phần còn lại của rãnh thấy được, phần tô màu tím.
- **AC-13-2** Phần tô khớp nút: `playerSeekPct` trả `index / (n − 1) × 100` (n ≥ 2), 0 khi n = 1 chưa hết, 100 khi đã hết;
  `render` đặt `--p` bằng giá trị này. Test thuần cho n = 6 (index 3 → 60), n = 1, trạng thái `ended`.
- **AC-13-3** Chọn tốc độ: trình phát có `role="radiogroup"` `aria-label="Tốc độ đọc"` với đúng 4 radio (0.7, 0.9, 1,
  1.2) cùng `name` riêng mỗi trình phát, nhãn "0,7×", "0,9×", "1×", "1,2×", mặc định 0.9 `checked`; không còn `<select>`.
  Chọn radio khác → `s.rate` đổi (đọc lại với tốc độ mới như cũ); `render` giữ đúng radio `checked`. Ở trình duyệt pane:
  Tab tới nhóm, mũi tên phải đổi tốc độ, viền focus thấy được.
- **AC-13-4** Kích thước chạm và giao diện: mỗi nhãn tốc độ ≥ 44 × 44 px (đo trên trình duyệt pane ở 375 px); radio ẩn
  bằng `opacity: 0` (không `display: none`, không `visibility: hidden`); mục chọn có nền `--grad`. Ảnh chụp trước/sau ở
  sáng và tối.
- **AC-13-5** Không vỡ trình phát: các test trình phát hiện có (`tests/core.test.mjs`) vẫn qua; trên trình duyệt pane bấm
  Nghe → phát/tạm dừng/lời sau/kéo thanh/đổi tốc độ không lỗi console; `@media print` vẫn ẩn `.player`.
- **AC-13-6** Nút level: ≤ 380 px trang không thuộc level hiện "Level ▾"; trang level hiện chấm + tên level (chữ "Level"
  chỉ cho trình đọc); 320 px trang `/j1-plus/` hàng trên không rớt dòng và không cuộn ngang (giữ AC-12-3).
- **AC-13-7** Menu chính mobile: ≤ 720 px `.main-nav` có `mask-image` mờ mép phải và đệm phải; 375 px thấy mục bị mờ dần
  ở mép phải; cuộn hết thì mục "Lịch sử" đọc rõ; ≥ 721 px không có mask.
- **AC-13-8** Ngân sách: AC-1-18 đạt mọi trang dist (test hiện có, cộng thêm `level.css` khi trang có link); `level.css` chỉ
  được gắn ở 5 trang level; trang không phải level không dùng lớp nào chỉ có trong `level.css`; trang level vẫn hiển thị
  như cũ (ảnh chụp `/j3/` sáng/tối). Ghi số byte còn lại của trang chọn bộ đề và hội thoại.
- **AC-13-9** Tài liệu phân tích + kế hoạch hình có: thói quen người dùng, gu thẩm mĩ, nguyên tắc thiết kế, bảng hình
  (tên file, vị trí dùng, kích thước, prompt, model gợi ý, ghi chú tối ưu dung lượng); không có file hình mới trong
  `src/assets/img/`.

## Luồng chạy

```mermaid
flowchart TD
  U[Người học bấm Nghe] --> P[player.mjs: playerUI dựng thanh: 4 nút · pseek · pcount · nhóm radio tốc độ]
  P --> CSS[player.css: appearance none · rãnh 6px gradient --p · thumb 16px căn giữa · nhóm viên thuốc]
  P --> E{sự kiện}
  E -->|click nút| A1[playerToggle / Stop / Prev / Next]
  E -->|input pseek| A2[playerSeek index]
  E -->|change radio| A3[playerSetRate rate]
  A1 --> S[setState → render]
  A2 --> S
  A3 --> S
  S --> R1[--p = playerSeekPct: index / n-1]
  S --> R2[radio rate checked · aria-valuetext · Lời i/n]
  H[Header ≤ 380px] --> H1{có level hiện?}
  H1 -->|có| H2[ẩn chữ Level, hiện chấm + tên]
  H1 -->|không| H3[hiện Level ▾]
  N[Menu chính ≤ 720px] --> N1[mask mờ mép phải + đệm 16px]
```

## Rủi ro

- **Ngân sách**: trước khi tách `level.css` trang chọn bộ đề chỉ còn ~370 B và đo thử vượt 584 B; sau khi tách còn ~1,9 KB
  (hội thoại ~2,3 KB). Trang khác sau này muốn dùng `.vocab`/`.eyebrow`… phải tải `level.css` (test AC-13-8 bắt lỗi này).
- Firefox: `::-moz-range-track` và WebKit không gộp chung selector được (gộp làm hỏng cả luật) → hai luật riêng.
- `color-mix` cần Safari 16.2+/Chrome 111+/Firefox 113+ (site đã dùng ở home.css) — trình duyệt cũ hơn mất phần rãnh còn lại.
- `:has` cần Safari 15.4+/Chrome 105+/Firefox 121+; trình duyệt cũ hiện chữ "Level" ở trang level ≤ 380 px → có thể rớt
  dòng ở `/j1-plus/` 320 px (chấp nhận, hiếm).
- Mũi tên trong nhóm radio đổi tốc độ ngay mỗi lần bấm; đang phát thì lời hiện tại đọc lại với tốc độ mới (như `<select>`
  cũ khi đổi bằng bàn phím trên một số trình duyệt). Chấp nhận.
- Trình duyệt pane là Chromium: Firefox/Safari chỉ kiểm bằng đọc CSS (luật `-moz-` riêng, `margin-top` theo công thức).
- Phạm vi: lần này sửa lỗi + tài liệu nguyên tắc/kế hoạch hình; không thiết kế lại trang — báo rõ cho người dùng.
- Bỏ tô liên tục trong một lời: thanh chỉ nhảy theo lời (bù bằng "Lời i/n" và dòng đang đọc được tô trong lời thoại).

## Câu hỏi mở

- Có muốn hiện chữ "Tốc độ" cạnh nhóm nút? Tạm không (nhãn "×" đủ rõ, tiết kiệm ngân sách; trình đọc có `aria-label`).
