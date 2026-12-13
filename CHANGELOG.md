# Changelog

Mọi thay đổi đáng kể của BJT-Learn được ghi ở đây, theo mẫu [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/)
và đánh số phiên bản theo [SemVer](https://semver.org/lang/vi/): MAJOR.MINOR.PATCH.

## [Unreleased]

### Added
- Hạ tầng bộ đề thi thử 80 câu (SPEC-5, chưa phát hành): dữ liệu `src/content/mock-sets/`, kiểm cấu trúc 80 câu, thứ tự phần/dạng, khung độ khó J5–J1+, trùng lặp với câu luyện, mỗi câu một hình; trang `/thi-thu/de-n/` thi theo giờ thật 45/30/30 phút; thẻ bộ đề có trạng thái và gợi ý làm tiếp; kết quả theo 9 dạng câu; lịch sử ghi tên bộ đề. Chỉ dựng khi đủ 3 bộ đã kiểm định; hiện chỉ có đề mẫu trong bản nháp.
- Khoá hình chờ ảnh: câu trỏ tới hình chưa tạo được nhận trong bản nháp, bị từ chối khi build thường và chưa được đưa đi kiểm định.

### Changed
- Thiết kế nhân vật: Kaito bỏ áo choàng (chỉ mặc vest); Sora đeo băng đô thay tai nghe; người phụ trong hình cảnh vẽ cùng phong cách nhân vật chính (3 người phụ có ảnh mẫu) (SPEC-6).
- Mỗi câu có hình cảnh riêng: thêm 9 cảnh để 25 câu không còn dùng chung hình (đang tạo dần theo hạn mức ảnh mỗi ngày).
- `gen-art.mjs`: hết hạn mức ngày thì in đủ danh sách cảnh chưa tạo và lệnh chạy lại; nhận nhiều cảnh một lần (`scene a,b,c`).
- Trang chủ thiết kế lại theo bản Claude Design đã duyệt: 5 mục (banner, chọn level, BJT trong 30 giây, thi thử, câu hỏi thường gặp), nhãn nhỏ từng mục, dải chấm chuyển mục, cuộn theo mục ở màn ≥ 1081 × 700.
- Icon level vẽ bằng SVG theo hướng học thuật (sổ tay, sách, chồng sổ, chồng sách, sách mở); nhãn chặng Nhập môn / Cơ bản / Trung cấp / Nâng cao / Tinh thông; thẻ level có thanh tiến độ.
- "BJT trong 30 giây" dùng 4 thẻ số liệu HTML thay infographic canvas (số liệu lấy từ `facts.json`).
- Màn thi thử: thanh trạng thái tím có vạch tiến độ và đồng hồ, câu có hình xếp 2 cột trên màn rộng, phương án dạng thẻ đánh số, hàng nút dính đáy trên điện thoại, ghi chú phần không quay lại.
- Bản in trang chủ mở sẵn nguồn và câu hỏi thường gặp, chữ luôn tối trên nền trắng.
- Banner trang chủ cao đủ một màn hình (100vh/100svh); thẻ level nằm hẳn dưới banner thay vì chồng lên mép.
- Nút giao diện sáng/tối chỉ còn biểu tượng, chú thích hiện khi rê chuột hoặc focus.
- Header dính khi cuộn ở mọi cỡ màn hình; trang chủ chuyển nền đặc khi rời banner; dải chọn level dính dưới header trên màn rộng.
- Giao diện v12: hệ thống thiết kế chung (bo góc, bóng, nút gradient), header kính mờ, thẻ level chồng mép banner với nhãn chặng, chip tiến độ và "Luyện ngay".
- Thẻ level giàn đều 5 cột; 3 + 2 trên máy tính bảng; một hàng ngang trên điện thoại.
- Mũi tên liên kết đổi sang chevron vẽ bằng CSS.
- Tiêu đề banner đổi sang chữ serif nghiêng để dấu tiếng Việt ("ệ") hiển thị đúng.
- CSS/JS được thu gọn khi build.

### Added
- Trình phát lời thoại: phát/tạm dừng, dừng, lời trước/sau, thanh kéo theo lời, tốc độ 0,7–1,2×, tô sáng lời đang đọc; tải lười khi bấm "Nghe".
- Giao diện sáng/tối: theo cài đặt máy, đổi bằng nút trên header và được ghi nhớ; infographic vẽ lại theo giao diện.
- Biểu đồ thang điểm 0–800, 2 biểu đồ tròn cấu trúc đề, 3 thẻ "quay lại sửa đáp án" trong FAQ và trang "BJT là gì".

### Fixed
- Nhãn phần trong ô "80 câu" của infographic không còn đè lên nhau ở màn ~1440 px.

## [1.0.0] - 2026-12-13

### Added

- Trang chủ với banner "Luyện thi BJT" (ảnh nền tím: Phú Sĩ, trăng, chùa tháp), menu trên banner và 5 thẻ level J4–J1+ có icon cây lớn dần.
- Trang "BJT là gì" (cấu trúc 80 câu / 3 phần, thang điểm 0–800, 6 level, quy định, lệ phí, mốc điểm cho thủ tục lưu trú) và trang "Chiến lược làm bài", mọi sự kiện có nguồn và ngày đối chiếu.
- 5 trang level: từ vựng có furigana, bài luyện đủ 9 dạng câu chính thức, giải thích tiếng Việt cho từng lựa chọn, sao, lời khen và chuỗi ngày học.
- Thi thử 2 chế độ: **Thi nhanh** (đề ngắn chọn sẵn) và **Thi giờ thật** (toàn bộ ngân hàng câu, đồng hồ từng phần theo tỉ lệ thời lượng đề thật, hết giờ tự chuyển phần/tự nộp, nộp sớm có xác nhận).
- Trang Lịch sử thi thử: lưu tối đa 100 lần gần nhất trên máy, xem chi tiết từng phần, xoá từng lần hoặc xoá toàn bộ.
- Trang Quyền riêng tư & miễn trừ trách nhiệm; liệt kê đủ dữ liệu lưu trong `localStorage`.
- Nghe bằng giọng máy `ja-JP` của trình duyệt, luôn có lời thoại để đọc.
- Bật/tắt furigana, ghi nhớ lựa chọn, không làm nhảy bố cục.
- Bộ hình riêng do AI tạo (Cloudflare Workers AI, FLUX.2): 20 icon giao diện, 5 icon level, 16 hình cảnh câu hỏi với 5 nhân vật anime gốc (Hina, Sora, Rin, Kaito, Ouka), banner và ảnh chia sẻ `og.png`.
- Quy trình kiểm định nội dung: mỗi mục được 2 reviewer AI độc lập duyệt, gắn với hash nội dung (gồm cả ảnh cảnh); build từ chối mục chưa duyệt.
- SEO/GEO: meta và Open Graph từng trang, JSON-LD (WebSite, Course, Quiz, FAQPage, BreadcrumbList, Article), `sitemap.xml`, `robots.txt` mở cho bot AI, `llms.txt`, `llms-full.txt`.
- Giao diện responsive từ 320 px tới 2560 px, nút ≥ 44 px, tương phản WCAG AA.
- Triển khai GitHub Pages bằng GitHub Actions; hướng dẫn Cloudflare Pages trong README.
