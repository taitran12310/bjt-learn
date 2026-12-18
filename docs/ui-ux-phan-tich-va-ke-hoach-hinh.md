# Phân tích UI/UX và kế hoạch hình (SPEC-13, BL-20)

Ngày: 2026-12-18. Spec đi kèm: `docs/specs/SPEC-13-sua-ui-trinh-phat-va-ra-soat-giao-dien.md`.
Tài liệu này không tạo hình nào. Phần 4 là kế hoạch để người dùng tự thuê GPU trên Vast AI rồi chạy sau.

## 1. Người dùng và thói quen

| Đặc điểm | Hệ quả cho giao diện |
|---|---|
| Người Việt đi làm hoặc sắp vào công ty Nhật, ôn BJT J4–J1+ vào giờ rảnh: trên xe buýt, giờ nghỉ trưa, tối trước khi ngủ | **Ưu tiên điện thoại**: bấm bằng ngón cái, vùng chạm ≥ 44 px, thao tác chính nằm ở nửa dưới màn hình |
| Phiên học ngắn (5–15 phút), hay bị ngắt giữa chừng | Mở lại thấy ngay "làm tiếp", tiến độ lưu trên máy, không bắt đăng nhập |
| Phần nghe là phần khó nhất (45 phút, 25 câu) và hay nghe lại nhiều lần | Trình phát phải đọc được trong một cái liếc: đang ở lời nào, còn bao nhiêu, tốc độ nào. Đổi tốc độ chỉ một chạm, không mở danh sách hệ thống |
| Học buổi tối, nhiều người bật nền tối | Nền tối phải giữ tương phản như nền sáng: rãnh, viền và chữ phụ vẫn thấy rõ |
| Thi thử tính giờ: căng thẳng, sợ bấm nhầm | Nút trạng thái rõ (đang chọn, đã chọn), không có hiệu ứng gây phân tâm; đồng hồ và "Nộp bài" luôn trong tầm mắt |
| Quen app học Nhật (Mazii, Migii, Duolingo) và mạng xã hội | Quen nút viên thuốc, nhóm nút chọn (segmented), thẻ bo tròn, biểu tượng minh hoạ dễ thương. Nhóm nút chọn quen hơn ô `<select>` của form văn phòng |

## 2. Gu thẩm mĩ hiện tại

- **Màu:** tím hoàng gia (gradient `#7c3aed → #5b21b6`) làm màu thương hiệu; vàng nghệ (`#f5b83d`) để nhấn; hồng anh đào để trang trí. Nền sáng tím rất nhạt, nền tối tím than `#140d24`.
- **Ảnh và minh hoạ:**
  - Banner trang chủ: tranh phẳng tím có núi Phú Sĩ, chùa tháp, trăng và hoa anh đào. Phong cách "Japan landing" yên tĩnh.
  - Biểu tượng: hoạt hình 2D có viền đậm `#2e1065`, bóng cel cứng, hoạ tiết sakura (ví dụ chuông "Nghe").
  - Hình câu hỏi: anime văn phòng.
- **Chữ:** tiêu đề in nghiêng có chân ("Luyện thi BJT"), nhãn nhỏ viết hoa giãn chữ màu vàng ("BƯỚC 1"), thân chữ không chân đậm vừa.
- **Hình khối:** thẻ bo 14–18 px, nút viên thuốc, nút tròn 44 px, bóng mềm.
- **Nhận xét:**
  - Phong cách thống nhất và có cá tính "Nhật, nhẹ nhàng, dễ thương nhưng nghiêm túc".
  - Điểm phá vỡ là các control gốc của trình duyệt, vì chúng không theo hệ hình khối trên: thanh trượt hai nét mảnh và ô `<select>` "0,9× ⌄". Hai chỗ này làm trình phát trông "chưa xong" giữa các nút tròn đã được vẽ kỹ.

## 3. Nguyên tắc thiết kế (dùng cho SPEC-13 và về sau)

1. **Không để control gốc lộ ra.** Mọi control nhìn thấy được đều đi theo hệ viên thuốc/tròn, tím, viền `--line`. Vẫn giữ phần tử gốc bên dưới (`input range`, `radio`) để có bàn phím và trình đọc màn hình miễn phí.
2. **Một chạm cho việc hay làm.** Đổi tốc độ, nghe lại và sang lời sau mỗi việc chỉ cần một chạm. Lựa chọn có ≤ 5 giá trị thì hiện hết dưới dạng nhóm nút, không dùng danh sách thả xuống.
3. **Trạng thái đọc được trong một cái liếc.** Phần tô dừng đúng dưới nút kéo, mục đang chọn tô đặc bằng gradient, mục khác chữ nhạt.
4. **Hai nền như một.** Màu phụ trộn từ màu chữ (`color-mix` với `--ink`), không gõ màu riêng cho từng nền. Nhờ vậy rãnh và viền tự đủ tương phản ở cả nền sáng lẫn nền tối.
5. **Điện thoại trước.** Bố cục thiết kế cho 375 px rồi mới nới ra, kiểm thêm 320 px. Thứ gì bị cắt khi cuộn ngang phải có dấu hiệu còn tiếp (viền mờ).
6. **Nhẹ.** Mỗi trang dưới 60 KB CSS+JS. Hình dùng WebP, có `width`/`height`, tải lười, và không đưa hình vào những chỗ chữ đã đủ rõ.
7. **Minh hoạ đúng một phong cách.** Mọi hình mới theo phong cách biểu tượng và banner hiện có: 2D, viền tím đậm, tông tím/vàng/hồng anh đào. Không chụp ảnh thật, không 3D bóng bẩy.

## 4. Kế hoạch hình (chưa tạo — người dùng thuê Vast AI)

### 4.1 Cấu hình chung

- **Model gợi ý:** FLUX.2 [klein] 4B (`black-forest-labs/FLUX.2-klein-4B`, Apache 2.0, ~13 GB VRAM). Đây là model đã dùng cho hình câu hỏi (SPEC-8, SPEC-10), nên giữ được cùng phong cách và chạy lại được bằng `tools/art` + `gen.py`. Chạy 4 bước, `guidance_scale` 1.0, bf16.
- **Model dự phòng:** FLUX.1 [schnell] (Apache 2.0), nếu klein khó ra tranh phẳng nền rộng.
- **Máy:** 1 GPU ≥ 16 GB VRAM (RTX 4090 / A5000). Tổng khoảng 15 hình × 4 biến thể là chưa tới 10 phút chạy.
- **Quy trình:**
  - Tạo 4 biến thể mỗi hình, chọn 1.
  - Hậu kỳ trên máy mình: cắt về đúng tỉ lệ; banner xuất WebP chất lượng 78; biểu tượng xuất PNG 256 px nền trong.
  - Thêm `width`/`height` và `loading="lazy"`, trừ banner trên màn đầu.
- **Hậu tố chung cho mọi prompt (phong cách):**
  `flat 2D anime illustration, clean bold dark purple outlines (#2e1065), cel shading with one hard shadow, palette royal purple #7c3aed, deep violet #5b21b6, saffron gold #f5b83d, sakura pink #f9a8d4, cream #fef3c7, calm Japanese mood, no text, no letters, no watermark`
- **Biểu tượng (nhóm C)** thêm vào prompt:
  `single object centered, plain white background, sticker style, thick outline, 1:1`
  Sau đó tách nền bằng `rembg` (Apache 2.0) và kiểm viền sạch.

### 4.2 Danh sách hình

| # | File (đích) | Dùng ở đâu | Kích thước xuất | Prompt (nội dung, ghép thêm hậu tố chung) | Ghi chú |
|---|---|---|---|---|---|
| A1 | `src/assets/img/hero/bjt-la-gi.webp` | Đầu trang "BJT là gì" (thay khối chữ trơn) | 1600×640 (sinh 1024×416 rồi phóng ×1,56), ≤ 90 KB | `wide banner, modern Tokyo office lobby at morning, glass windows, a reception desk with a small sakura branch in a vase, soft purple dawn light, empty space on the left for a headline` | Chừa 45 % bên trái cho chữ; lớp phủ tối như banner trang chủ |
| A2 | `src/assets/img/hero/chien-luoc.webp` | Đầu trang "Chiến lược" | 1600×640, ≤ 90 KB | `wide banner, a tidy desk seen from above with a notebook, a stopwatch, headphones and a pencil, purple desk mat, sakura petals, empty space on the left` | Gợi ý "giờ thi + nghe" |
| A3 | `src/assets/img/hero/thi-thu.webp` | Đầu trang chọn bộ đề `/thi-thu/` | 1600×640, ≤ 90 KB | `wide banner, an exam hall in a Japanese company training room, rows of empty desks with answer sheets, a wall clock, calm purple evening light through windows, empty space on the left` | Không người để tránh lệch nhân vật |
| A4 | `src/assets/img/hero/hoi-thoai.webp` | Đầu trang "Hội thoại" | 1600×640, ≤ 90 KB | `wide banner, two speech bubbles shapes made of paper floating above a meeting table with a desk phone and business cards, purple office, empty space on the left` | Chỉ hình khối bong bóng, không chữ |
| B1 | `src/assets/img/empty/lich-su.webp` | Trang Lịch sử khi chưa có lần thi nào (cạnh câu "Chưa có lần thi thử nào…") | 480×360, ≤ 30 KB | `a cute empty clipboard with a pencil and a small sakura flower, a tiny sparkle, centered, lots of white space` | Hình trạng thái trống: khuyến khích bấm "Làm bài thi thử" |
| B2 | `src/assets/img/empty/khong-khop.webp` | `/thi-thu/` khi tìm không ra bộ nào ("Không có bộ đề khớp") | 480×360, ≤ 30 KB | `a magnifying glass looking at an empty sheet of paper, a small question mark shaped sakura petal, centered` | Nhóm B tải lười, chỉ hiện khi rỗng |
| B3 | `src/assets/img/empty/xong-level.webp` | Thẻ "Hoàn thành" cuối trang level (`.quiz-done`) | 480×360, ≤ 30 KB | `a small trophy with a sakura ribbon and confetti in purple and gold, centered` | Thay biểu tượng cúp nhỏ, tạo cảm giác thưởng |
| C1 | `src/assets/img/icon/speed.png` | (tuỳ chọn) cạnh nhóm tốc độ trình phát nếu sau này hiện nhãn "Tốc độ" | 256×256 → hiển thị 20 px | `a small purple snail and a small gold rabbit side by side` | Chỉ làm nếu thêm nhãn; hiện tại nhãn "0,9×" đủ rõ |
| C2 | `src/assets/img/icon/chat.png` | Thẻ tình huống ở trang Hội thoại, menu | 256×256 → 24 px | `two overlapping speech bubbles, one purple one cream, with a tiny sakura` | Cùng bộ với 20 biểu tượng hiện có |
| C3 | `src/assets/img/icon/search.png` | Ô tìm bộ đề (SPEC-12) | 256×256 → 20 px | `a magnifying glass with a gold rim and purple lens` | Chỉ làm nếu muốn biểu tượng trong ô tìm |
| D1 | `src/assets/og.png` (thay) | Ảnh chia sẻ Facebook/Zalo | 1200×630 PNG → nén ≤ 200 KB (hiện 608 KB) | Dùng lại banner trang chủ, ghép logo và chữ "Luyện thi BJT J4–J1+" bằng công cụ dựng (không để AI viết chữ) | Chỉ hậu kỳ, không cần sinh mới; giảm dung lượng là chính |
| D2 | `src/assets/img/hero/home-portrait.webp` | Banner trang chủ trên điện thoại dọc (hiện cắt 24 % từ ảnh ngang) | 900×1600, ≤ 110 KB | `vertical composition, Mount Fuji at top, five-storey pagoda and sakura tree at bottom right, full moon, purple dusk, large calm sky in the middle for a headline` | `<picture>` với `media="(orientation: portrait)"`; giữ cảnh như banner hiện tại |
| E1 | `src/assets/img/deco/pagoda-line.svg` (hoặc `.webp` nền trong) | Trang trí mép trái mục 01 trang chủ (SPEC-16, theo ảnh mẫu) | 480×560, ≤ 25 KB; nét một màu, nền trong suốt | `minimal monoline line art, five-storey Japanese pagoda with Mount Fuji behind and a few birds, thin even white strokes, no fill, no shading, transparent background, lots of empty space` | Đặt ở `::after` của `.band`, `opacity: .08` (tối) / `.12` màu tím (sáng), `pointer-events: none`, ẩn ≤ 1240 px; nếu AI ra nét không đều thì vector hoá (potrace) rồi tối ưu SVG |
| E2 | `src/assets/img/deco/sakura-line.svg` | Trang trí mép phải mục 01 (cành anh đào, mây) | 520×420, ≤ 25 KB | `minimal monoline line art, a cherry blossom branch entering from the top right, small clouds and distant mountains, thin even strokes, no fill, transparent background` | Cùng cách đặt E1, đối xứng bên phải |
| E3 | `src/assets/img/deco/sparkle.svg` | Ngôi sao bốn cánh trang trí góc mục 02 | 96×96, ≤ 2 KB | Vẽ tay SVG (không cần AI): hình sao bốn cánh cong | Có thể làm ngay bằng SVG viết tay; đặt `opacity: .5` |

### 4.3 Thứ tự làm

1. D1 (chỉ hậu kỳ, lợi ngay khi chia sẻ link)
2. D2
3. B1–B3
4. A1–A4
5. C2–C3
6. C1 (chỉ làm nếu cần)
7. E1–E2: nét mảnh trang trí trang chủ (SPEC-16), sinh cùng lượt thuê với nhóm A; E3 vẽ tay, không cần GPU

### 4.4 Lưu ý

- Mỗi hình mới dùng ở trang nào cần một spec nhỏ, vì phải sửa HTML/CSS và kiểm ngân sách. Byte của hình không tính vào ngân sách CSS+JS, nhưng phải giữ tải lười và đặt kích thước để không làm nhảy bố cục.
- Không đưa người thật hay thương hiệu thật vào hình. Logo công ty trên danh thiếp hay biển hiệu để trống.
- Kiểm tương phản chữ đè lên banner ở cả nền sáng lẫn nền tối, như cách banner trang chủ đang dùng lớp phủ `hero-shade`.
