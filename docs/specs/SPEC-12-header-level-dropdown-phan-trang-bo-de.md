# SPEC-12: Chọn level dạng dropdown trên header, phân trang và tìm kiếm bộ đề

- Trạng thái: Done — cổng spec (v2), code (lần 2), test (lần 2) đạt; chưa commit (v3 — cổng code lần 1 fail: 320 px trang J1+ rớt dòng/tràn → ≤ 380 px hộp 7em căn phải + nút đệm 8 px; Escape bắt trên document; v2 — cổng spec v1 unclear: ghi cách test AC bố cục/console không cần package, chọn cách thu gọn ≤ 380 px, thêm AC focus/cuộn của phân trang, header trong suốt trang chủ, xoay ngang, liệt kê trang cần kiểm; v1)
- Task: BL-19 (ProcessTracker mất kết nối khi soạn: tạo task khi có mạng)
- Dựa trên: SPEC-1 (AC-1-17 responsive 320–2560 px, AC-1-18 ngân sách CSS+JS < 60 KB/trang, AC-1-30 header dính),
  SPEC-5 (AC-5-5 thẻ "Sắp phát hành" ở trang chủ, AC-5-8 trang chọn bộ đề), SPEC-7 (AC-7-5 bộ lọc Chưa làm/Đã làm, 50 bộ ≤ 100 KB)

## Yêu cầu (lời người dùng)

> 1. "Chỗ J4-J1+ ở trên header trông khá thô. tôi nghĩ nên đưa lên chung hàng trên của header + sửa lại thành dropdown."
> 2. "các bộ đề chiếm khá nhiều chỗ hiển thị. hãy thêm phân trang + search"

Kèm theo từ phiên điều phối: dropdown dùng được trên mobile lẫn desktop, có bàn phím và aria, không làm vỡ JS hiện có; site vẫn tĩnh
(không API, không package); không JS vẫn thấy mọi bộ đề; bộ đề nháp vẫn hiện "Sắp phát hành" như hiện nay; số bộ dự kiến lên ~30.

## Phạm vi

1. **Dropdown level trên header.** Bỏ dải `<nav class="level-bar">` (hàng chip J4…J1+ nằm dưới header ở trang con). Thay bằng
   `<nav class="lv-menu" aria-label="Chọn level">` nằm **trong hàng trên của header** (`.header-row`, giữa menu chính và nút
   ふりがな/giao diện), chứa `<details>` + `<summary>` (nút mở) + danh sách liên kết 5 level theo thứ tự J4 → J1+, mỗi liên kết
   có chấm màu level. Có ở **mọi trang** có danh sách level (gồm cả trang chủ, trước đây trang chủ không có dải level).
   - Nút ghi "Level" ở trang không thuộc level nào; ở trang level ghi "Level J3" (tên level đang xem) và liên kết của level đó có
     `aria-current="page"`.
   - Dùng `<details>`/`<summary>` gốc của trình duyệt: mở/đóng bằng chuột, chạm, Enter, Space **không cần JS**; trình đọc màn hình
     đọc trạng thái mở/đóng của summary. JS thêm (nhỏ, trong `core.mjs`, gọi từ `app.mjs`): Escape (bắt trên document, vì Safari không focus nút khi bấm chuột) đóng menu đang mở và trả focus về nút;
     bấm/chạm ra ngoài hoặc Tab ra khỏi menu thì đóng.
   - Danh sách mở ra là hộp nổi dưới nút (không đẩy bố cục), căn phải nút (≤ 380 px hộp hẹp 7em và nút đệm 8 px để hàng trên
     không rớt dòng ở trang J1+), không tràn khỏi khung nhìn ở 320 px; mỗi liên kết cao ≥ 44 px.
   - Màn ≤ 720 px: hàng trên giữ logo + dropdown + nút ふりがな + nút giao diện; menu chính vẫn xuống hàng dưới như hiện nay.
     Điện thoại xoay ngang (`max-height: 500px`): header một hàng như hiện nay, dropdown nằm trong hàng đó.
   - Màn ≤ 380 px (bề ngang dùng được 296 px ở 320 px): chữ "Level" của nút (`span.lv-word`) chỉ trong media này bị ẩn trực quan theo kiểu chỉ-trình-đọc (clip, 1 px; không dùng `display: none`), nút chỉ còn chấm
     màu + tên level đang xem (hoặc biểu tượng ▾ ở trang không thuộc level), khoảng cách hàng trên giảm còn 6 px; tên đọc được
     của nút vẫn là "Level …".
   - Header trong suốt trên banner trang chủ (`.on-hero:not(.is-solid)`): nút dropdown dùng cùng kiểu nền mờ trắng/chữ sáng như nút
     ふりがな; hộp danh sách mở ra luôn nền thẻ (`--card`) chữ thường để đọc rõ.
   - JS header hiện có giữ nguyên hành vi: `--hdr-h` và `--hdr` vẫn được đặt (không còn dải level dính nên `--hdr` = chiều cao
     header), nút giao diện, ふりがな, header trong suốt trên banner trang chủ.
2. **Tìm kiếm và phân trang ở trang chọn bộ đề `/thi-thu/`** (chỉ trang này; trang chủ vẫn chỉ 3 thẻ đầu, không đổi).
   - HTML vẫn chứa **thẻ của mọi bộ đã phát hành**, không thẻ nào có `hidden`, nên không JS vẫn thấy và vào được mọi bộ.
     Ô tìm kiếm và thanh phân trang có `hidden` trong HTML; `sets-ui.mjs` (tải lười, đã có) mới hiện chúng.
   - Ô tìm kiếm: `<input type="search">` có `<label>` "Tìm bộ đề", đặt trước bộ lọc Chưa làm/Đã làm. Lọc ngay khi gõ.
     - Câu tìm chỉ có số (cho phép chữ "đề"/"de"/"bộ đề" phía trước, có hoặc không dấu, có hoặc không khoảng trắng, ví dụ `12`,
       `Đề 12`, `de12`) → khớp **đúng số bộ** (`12` chỉ ra Đề 12, không ra Đề 1).
     - Câu tìm khác → khớp khi tên bộ (bỏ dấu, không phân biệt hoa thường, đ = d) chứa câu tìm. Câu tìm rỗng → mọi bộ.
   - Phân trang: **6 bộ mỗi trang** (`PAGE_SIZE`). 30 bộ → 5 trang. Thẻ "Thi nhanh" luôn hiện, không tính vào phân trang.
     Thanh phân trang `<nav aria-label="Phân trang bộ đề">` đặt sau lưới thẻ: nút "Trước", các nút số trang, nút "Sau"; nút trang
     hiện tại có `aria-current="page"`; "Trước"/"Sau" bị `disabled` ở trang đầu/cuối. Chỉ hiện khi có ≥ 2 trang.
   - Tìm kiếm, bộ lọc Chưa làm/Đã làm và phân trang kết hợp: bộ hiện = bộ qua bộ lọc **và** khớp câu tìm, rồi cắt theo trang.
     Đổi câu tìm hoặc bộ lọc thì về trang 1. Dòng đếm (`role="status"`, đã có) ghi "x/y bộ" (x bộ khớp trên y bộ), không khớp bộ
     nào thì ghi "Không có bộ đề khớp".
   - Bấm số trang: focus ở lại nút trang vừa chọn (sau khi vẽ lại), và đưa ô tìm kiếm vào khung nhìn nếu đã cuộn qua.
3. **Không đổi:** trang chủ vẫn 3 thẻ đầu, bộ chưa phát hành (bản nháp hoặc chưa có) ghi "Sắp phát hành", không liên kết
   (AC-5-5); `/thi-thu/` vẫn chỉ liệt kê bộ đã phát hành (bộ nháp không có trang nên không có thẻ), thứ tự thẻ không đổi.
4. **Ngân sách:** AC-1-18 (CSS + JS mỗi trang < 60 KB, gồm trang hội thoại đang sát trần và trang chọn bộ đề) và AC-7-5 (trang chọn
   50 bộ ≤ 100 KB HTML) vẫn đạt. Bỏ CSS dải level cũ và mã `.level-bar` trong `app.mjs` để bù cho dropdown.

Ngoài phạm vi: lưu trang/câu tìm vào URL; tìm theo nội dung câu hỏi; đổi trang chủ.

## Tiêu chí chấp nhận

- **AC-12-1** Mọi trang HTML trong dist có `.site-header` (mọi trang dùng `layout`, gồm 404) có `<nav class="lv-menu" aria-label="Chọn level">`
  **bên trong** `.header-row`, chứa `<details>` có `<summary>` và 5 liên kết level đúng thứ tự J4, J3, J2, J1, J1+ trỏ tới trang
  level; không còn `<nav class="level-bar">`. Trang level X: summary ghi "Level X", liên kết X có `aria-current="page"`, các liên
  kết khác không có; trang khác: summary ghi "Level", không liên kết nào có `aria-current`.
- **AC-12-2** Bàn phím và aria: không JS vẫn mở/đóng được (details gốc). Với JS: Escape khi menu mở → đóng và focus về summary;
  click ngoài menu → đóng; focus chuyển ra phần tử ngoài menu → đóng; click/focus bên trong menu không đóng.
- **AC-12-3** Bố cục: desktop (≥ 1024 px) và mobile (375 px, 320 px) dropdown ở cùng hàng với logo; danh sách mở ra không làm trang
  cuộn ngang, nằm trong khung nhìn; liên kết cao ≥ 44 px; ≤ 380 px chữ "Level" chỉ cho trình đọc; trên banner trang chủ nút đọc rõ.
  Kiểm bằng: (a) test đọc `style.css` — hộp danh sách `position: absolute` + `right: 0` + `max-width` theo `100vw`, liên kết
  `min-height: 44px`, có luật ≤ 380 px ẩn trực quan `.lv-word`, hộp 7em, nút đệm 8 px và luật `.on-hero:not(.is-solid)` cho nút; (b) kiểm trên trình duyệt
  pane ở 1280, 375, 320 px (đo `scrollWidth ≤ clientWidth` khi menu mở, hộp nằm trong khung nhìn, cùng hàng với logo), ảnh chụp làm
  bằng chứng cổng test.
- **AC-12-4** JS hiện có không vỡ: không lỗi console khi tải trang chủ, trang level, `/thi-thu/`; `--hdr-h` và `--hdr` được đặt
  bằng chiều cao header; nút giao diện và ふりがな vẫn đổi trạng thái. Kiểm bằng: test DOM giả cho `levelMenu` (core.mjs) và test
  nguồn `app.mjs` không còn tham chiếu `.level-bar`; trên trình duyệt pane đọc console (không lỗi), đọc `--hdr`/`--hdr-h` bằng
  `getComputedStyle` so với `header.offsetHeight`, bấm hai nút và đọc `aria-pressed`.
- **AC-12-5** Tìm kiếm: hàm thuần khớp theo luật ở Phạm vi 2 (số → đúng số bộ; chữ → tên bỏ dấu chứa câu tìm; rỗng → mọi bộ).
  `/thi-thu/` có ô `type="search"` có nhãn, `hidden` trong HTML, JS bỏ `hidden`.
- **AC-12-6** Phân trang: hàm thuần cắt trang 6 bộ, kẹp số trang trong [1, số trang]; `mountChooser` chỉ hiện các bộ của trang
  hiện tại trong số bộ qua bộ lọc và khớp câu tìm; thanh phân trang có `aria-label`, `aria-current="page"`, "Trước"/"Sau"
  `disabled` đúng, ẩn khi ≤ 1 trang; đổi tìm/lọc về trang 1; dòng đếm "x/y bộ" hoặc "Không có bộ đề khớp"; sau khi bấm số trang
  (hoặc Trước/Sau) focus nằm ở nút trang hiện tại của thanh vừa vẽ lại và ô tìm được gọi `scrollIntoView({ block: 'nearest' })`
  (test DOM giả).
- **AC-12-7** Không JS: HTML `/thi-thu/` có thẻ và liên kết của mọi bộ đã phát hành, không thẻ nào `hidden`; ô tìm và thanh phân
  trang `hidden`. Thẻ "Thi nhanh" không bao giờ bị ẩn bởi tìm/phân trang.
- **AC-12-8** Không đổi: trang chủ vẫn 3 thẻ, bộ chưa phát hành ghi "Sắp phát hành" không liên kết; `/thi-thu/` không có thẻ bộ
  nháp.
- **AC-12-9** Ngân sách: AC-1-18 đạt trên mọi trang dist (test hiện có), trang chọn 50 bộ ≤ 100 KB và CSS+JS < 60 KB (test hiện
  có); 30 bộ → 5 trang.

## Luồng chạy

```mermaid
flowchart TD
  B[build.mjs: layout + mockMain] --> H[header-row: brand · main-nav · lv-menu details · tools]
  B --> C[/thi-thu/: ô tìm hidden · bộ lọc hidden · mọi thẻ bộ đề · pager hidden/]
  H -->|không JS| H1[details gốc: click/Enter/Space mở, liên kết đi tới level]
  H -->|app.mjs chạy| H2[levelMenu: Escape đóng + focus summary; click/focus ngoài thì đóng]
  C -->|không JS| C1[thấy mọi thẻ, vào được mọi bộ]
  C -->|study.mjs → sets-ui.mjs| M[mountChooser: trạng thái + gợi ý]
  M --> S[hiện ô tìm, bộ lọc, pager]
  S --> E{sự kiện}
  E -->|gõ tìm / đổi lọc| P1[trang = 1]
  E -->|bấm số trang / Trước / Sau| P2[trang = n]
  P1 --> A[apply: filterSets ∩ matchSet → pageOf 6 bộ]
  P2 --> A
  A --> R[ẩn/hiện thẻ, vẽ pager, dòng đếm role=status]
```

## Rủi ro

- **Ngân sách AC-1-18 trang hội thoại** còn ~50 byte: CSS dropdown + JS Escape/ngoài phải bù bằng phần bỏ (`.level-bar`, `.level-nav`,
  `.chip`, mã `levelBar` trong `app.mjs`). Nếu không đủ → báo lại, không nới ngân sách.
- Safari không focus `<summary>`/liên kết khi bấm chuột: không dùng `focusout` (đóng menu trước khi click kịp tới liên kết); dùng
  `click` và `focusin` trên document.
- `.level-bar` còn là tên lớp thanh tiến độ trong thẻ level ở `home.css` (không phải dải điều hướng): giữ nguyên lớp đó.
- Bộ gợi ý "Gợi ý làm tiếp" có thể nằm ở trang khác trang 1: chấp nhận (nhãn vẫn đúng khi lật tới).

## Cách kiểm

Không thêm package: AC-12-1, 5–9 kiểm bằng `node --test` (HTML dựng trong bộ nhớ/dist, hàm thuần, DOM giả như tests/core.test.mjs);
AC-12-2 bằng DOM giả cho `levelMenu`; AC-12-3, AC-12-4 bằng test đọc CSS/nguồn + kiểm trên trình duyệt pane (ảnh chụp, số đo, console)
ghi vào bằng chứng cổng test.

## Câu hỏi mở

- Có cần nhớ trang/câu tìm khi quay lại `/thi-thu/` (URL `?trang=`)? Tạm ngoài phạm vi; bfcache của trình duyệt thường giữ trạng thái
  khi bấm Back.
