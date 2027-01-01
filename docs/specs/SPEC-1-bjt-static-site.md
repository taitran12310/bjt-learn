# SPEC-1: Web tĩnh học & ôn luyện BJT theo level (J4–J1+)

- Trạng thái: Draft (v23 — AC-1-22: điều kiện bỏ chế độ giờ thật dùng ngân hàng ghi theo luật phát hành từng bộ của SPEC-7 v19 mục 3
  thay cho "3 bộ de-1..3, 240 câu"; v22 — theo review #391 của người dùng: làm lại cả icon level và icon giao diện; giao diện tối thêm đĩa nền sáng mờ
  sau icon; làm rõ test nét viền (mọi `stroke` khác `none` là `#2e1065`); mục phong cách v2 ghi là lịch sử; v21 — người dùng 2026-12-13: "các icon hiện tại vẫn chưa ổn, cần tạo lại các icons thành 2D hợp với chủ đề hiện tại của web hơn
  (phong cách anime, japanese)": bộ icon v3 "Tranh 2D anime – nét Nhật" thay v2 cho cả icon giao diện và icon level SVG; v20 — làm rõ câu "không chữ Nhật thiếu" của test schema `cardLine`; v19 — làm rõ theo spec gate #269: URL GitHub, cùng thẻ, nội dung hàng thẻ ≤ 760 px, minify, dự phòng gần như chắc dùng; v18 — sửa theo review #386: bỏ chữ v16 mâu thuẫn, định nghĩa khối đo độ lấp, cột màn nhỏ, ngân sách có ước lượng và
  phương án dự phòng, icon GitHub ở footer; v17 — trang chủ lấp đầy từng màn theo bản thiết kế đã duyệt)
- Task: BL-1
- Nghiên cứu nền: `docs/research/01-bjt-chinh-thuc.md`, `02-tai-lieu-de-thi-thu.md`, `03-chien-luoc-thi.md`

## Yêu cầu (lời người dùng)

> Tôi đang muốn tạo 1 trang web học, ôn luyện BJT. Có chia ra từng level (J4~J1+).
> Tôi muốn tạo web (có thể dùng github pages hoặc cloudflare) - web tĩnh để không tốn chi phí server.
> Tối ưu về SEO, GEO để nhiều người biết tới.
> Giao diện đơn giản nhưng bắt mắt, thu hút người học (Phục vụ cho cả trẻ em và người lớn)

Bổ sung (cùng ngày):

> 1. Hãy tuân thủ nghiêm ngắt các quy tắc thiết kế trong phát triển phần mềm.
> 2. Vì là học thuật nên data phải chuẩn (nếu data sai thì người học cũng sai => rất nguy hiểm)
> 3. Trước khi thực hiện, tôi muốn bạn lên mạng search Thông tin về BJT; các đề thi thử; cách thi tối ưu thời gian, điểm;...

Bổ sung (sau bản v4, 2026-12-13):

> nếu xong, hãy bổ sung thêm .gitignore, README.MD, LICENSE

> 1. Tôi nghĩ là nên có thêm chế độ thi thử (tính giờ giống thi thật). và lưu kết quả vào localstorage. (người dùng có thể vào xem lịch sử và xoá thủ công).
> 2. Về icon và hình ảnh, tôi muốn bạn tạo ra các icon và hình ảnh riêng chứ không dùng các icon mặc định (trông rất AI)

> Về phong cách hình ảnh, tôi muốn có 1 chút tính chất anime (Cần tạo khoảng 5 nhân vật dạng anime chủ đạo cho web, từ đó thì mới tạo các hình ảnh liên quan đến 5 nhân vật này. tôi muốn 5 nhân vật có phong cách như anime TENSEI SLIME DATTA KEN

> Hãy thêm cả version và changelog

> Tôi cần thêm Privacy nữa (Không lưu trữ data user trên DB, chỉ lưu local của người dùng. Nội dung do AI tổng hợp và tạo ra, không chịu trách nhiệm nếu có sai sót,...)

Bổ sung (sau bản v8, 2026-12-13):

> Khi nhấn mở furigana, layout bị nhảy xuống (do furigana hiển thị làm tăng size (width, height)) hãy fix lại để hạn chế layout nhảy

> Tôi muốn web có responsive hỗ trợ tất cả các size màn hình hiện có. (PC, mobile,...)

> các nhân vật tạo ra trông chưa được tốt. hãy thêm file để tôi có thể dán google ai studio key và để tạo hình ảnh

> hãy dừng việc tạo hình lại (vì hiện tại tôi muốn chuyển sang dùng API của gemini để tạo hình) · tôi sẽ chuyển sang Cloudflare Workers AI ·
> hãy bỏ luôn google AI, Gemini trong env đi

> 1. 5 nhân vật đó chỉ dùng thay cho hình trong hội thoại. 2. các icon trong web cần tạo các hình ảnh riêng biết khác (không cần dùng lại 5 nhân vật đó).
> 3. mỗi 1 biểu cảm chỉ cần tạo 1 hình chứ không cần tạo nhiều hình cho tôi lựa. nếu hình đó chưa vừa ý tôi sẽ yêu cầu tạo lại sau (để tiết kiệm token)

> các icon tượng trung cho từng level có vẻ không đúng lắm. hãy sửa lại 5 icon đó cho hợp lý hơn

> Về trang chủ, tôi muốn làm giống như này: https://www.pinterest.com/pin/826199494144848964/ (mẫu "Welcome to Japan landing page" của Freepik)
> → duyệt bản xem thử banner "Luyện thi BJT" (người dùng: "Duyệt, làm tiếp").

Bổ sung (v11, 2026-12-13):

> các icon như clock, bug, lock, hình cây của các level trông còn khá đơn giàn (nhìn vẫn giống như image có sẵn, không có đặc trưng nào
> và cũng không thấy style hài hoà, bắt mắt lắm. hãy lên ý tưởng và sửa lại (Hãy trở thành chuyên gia trong lĩnh vực thiết kế)

Bổ sung (v12, 2026-12-13, kèm ảnh tham khảo: banner tím + 5 thẻ level màu chồng lên banner, nhãn bậc, cây bonsai bóng, chữ level lớn, "Luyện ngay"):

> style của web hãy fix lại trông cho chuyên nghiệp và bắt mắt hơn. tương tự như hình (mặc dù hình nhìn còn hơi sến) nhưng hãy lấy tham khảo
> và tạo cho chuyên nghiệp hơn (không tạo giống y hệt)

Góp ý tiếp theo trong v12 (cùng ngày, kèm ảnh chụp):

> trông chữ ệ giống như bị lỗi font tiếng việt · hãy trình bày dạng biểu đồ trông cho trực quan (câu điểm J1/J2) ·
> Thêm biểu đồ tròn nhìn cho trực quan (câu cấu trúc đề) · sửa lại thành các child-card (mỗi card tượng trưng cho 1 phần. phần nào quay lại được,
> phần nào không quay lại được thì phân biệt bằng màu (thêm description để giải thích) · Tôi nghĩ nên chuyển phần này thành dạng inforgraphic
> cho trực quan, dễ hiểu (dùng canvas tag vẽ) ("BJT trong 30 giây") · các card level có size không đều so với page (đang bị lệch bên trái,
> phần bên phải trống) => hãy giàn đều ra · 1. size nhỏ vỡ layout. 2. icon mũi tên nhìn còn phèn

Bổ sung (v14, 2026-12-13):

> 1. header nên scroll sticky khi scroll
> 2. cần có change theme (dark, light), change language (vi, en)

(Phần đổi ngôn ngữ vi/en thuộc task BL-4, spec riêng; SPEC-1 chỉ làm header dính và giao diện sáng/tối.)

> button change theme tôi muốn là button icon thôi không cần text (hover vào thì hiển thị tooltip)

Bổ sung (v15, 2026-12-13):

> khi nhấn button nghe hội thoai, hãy hiển thị thanh kéo, các button pause, stop,...

> phần banner tôi nghĩ nên để 100vh

> đã sửa lại banner thành 100vh => các level nên đưa lên phần banner hoặc đưa xuống dưới hẳn chứ không nên để 50% ở trên, 50% ở dưới.

(Chọn **đưa xuống dưới hẳn**: 5 thẻ level cao ~300 px, đặt trong banner thì tiêu đề + giới thiệu + 2 nút + thẻ không vừa một màn hình 1280×800, banner lại cao quá 100vh.)

> (v16, kèm ảnh chụp trang chủ giao diện tối phần thẻ level + "BJT trong 30 giây") Thông tin ở đây chằng chịt nhìn rất rối. hãy sửa lại trang chủ theo style
> landing page (khi scroll xuống giống như move sang section khác - cố định theo section) tuy nhiên cần xử lý phù hợp cho cả những thiết bị width nhỏ

> (v16, sau đó) Hiện tại UI vẫn còn chưa đẹp và có nhiều vấn đề. hãy dùng claude design để thiết kế lại cho tôi duyệt trước rồi mới sửa tiếp ui/ux
>
> hình cho các level không ổn lắm. … TÔi nghĩ các icon nên sửa theo hướng học thuật, sách tăng tương tự như này. (kèm ảnh: sổ tay + bút, bìa hồ sơ,
> sổ có tab, hộp hồ sơ, sách mở phát sáng) … tôi nghĩ nên vẽ theo dạng svg chứ không tạo từ cloudflare … text chưa sửa theo (vẫn là nảy mầm, cây non,...)
>
> Duyệt, áp vào code

Bản thiết kế đã duyệt (canvas Claude Design "BJT-Learn — thiết kế lại giao diện", 2026-12-13): trang chủ máy tính 1440 px và điện thoại 390 px,
màn thi thử câu nghe máy tính và điện thoại, bảng icon level SVG. Chỗ code khác bản vẽ (có chủ đích): dùng chữ hệ thống thay font Google trong bản vẽ
(AC-1-18 cấm font ngoài); đoạn giới thiệu banner giữ câu trả lời trực tiếp hiện có (AC-1-12); điểm nổi bật thứ nhất ghi "2 lượt kiểm định AI" cho đúng sự thật;
nút "Nộp bài" ở thanh trạng thái bài thi (bản vẽ đặt trên header) để header giống mọi trang; màn thi thử trên điện thoại giữ header chung của trang
(bản vẽ điện thoại thay header bằng nút "Thoát bài thi"); câu dẫn các mục dùng một câu cho cả máy tính và điện thoại (bản vẽ điện thoại rút ngắn);
nhãn nhỏ của mục và chip chuỗi ngày học vẫn hiện trên điện thoại; hàng nút dính đáy màn thi thử điện thoại không có "Xem lời thoại"
(nút này nằm ngay dưới trình phát trong câu hỏi).

> (v17, kèm 2 ảnh chụp mục "Chọn level mục tiêu" và "BJT trong 30 giây") Nhìn bố cục nó cứ trống trống kì kì. bạn hãy trở thành chuyên gia, sửa lại design trước đi (dùng claude design
>
> Phần chọn level các card tăng dần toạ độ nhìn rất kì. … icon của các level bị bỏ đi rồi? … số ở dưới đang bị lệch rồi
>
> Duyệt, làm tiếp

Bản thiết kế v17 đã duyệt (canvas Claude Design "BJT-Learn: thiết kế lại trang chủ", 2026-12-13, 4 bản vẽ 1440×900 cho 4 mục `#levels`, `#quick`, `#mock`, `#faq`):
mỗi mục lấp gần đủ một màn (nội dung không dồn thành một khối nhỏ giữa vùng trống). Người dùng đã sửa trực tiếp trên canvas: bỏ dòng chú thích dưới thang 0–800, nên code không có dòng đó.
Chỗ code khác bản vẽ (có chủ đích): chữ hệ thống thay font của bản vẽ (AC-1-18); thẻ bộ đề không hiện trạng thái "Đã làm / điểm lần trước" của từng bộ
(cần đọc lịch sử bằng JS, vượt ngân sách AC-1-18 của trang chủ; trạng thái này đã có ở `/thi-thu/` và `/lich-su/`); khi bộ đề chưa phát hành (SPEC-5) thẻ bộ đề hiện "Sắp phát hành", không có liên kết;
câu mô tả level lấy từ trường `cardLine` của file level (tóm tắt đúng mục `focus` của chính level đó), không phải chữ tự đặt trong code;
dòng cuối mục "BJT trong 30 giây" giữ `<details>` "Nguồn" như v16 thay cho câu "Số liệu theo trang chính thức"; footer dùng icon SVG/CSS cùng bộ icon hiện có của trang (không thêm ảnh).
(v18) Người dùng: "footer hãy thêm icon github => khi nhấn vào sẽ mở repo." — bản vẽ footer có icon GitHub cạnh tên trang, liên kết tới repo `site.repo`.
`cardLine`: người soạn viết từ mục `focus` của chính level (không thêm ý mới); reviewer của code gate đối chiếu từng câu với `focus`.

Remote: `git@github.com:taitran12310/bjt-learn.git` → địa chỉ mặc định `https://taitran12310.github.io/bjt-learn/`.

## Phạm vi

Bản đầu tiên (MVP) của một trang web tĩnh, giao diện tiếng Việt, cho người Việt học BJT
(ビジネス日本語能力テスト). Câu hỏi bằng tiếng Nhật, giải thích bằng tiếng Việt.

### Điểm quan trọng về "level" (để không dạy sai)

BJT **không có đề riêng cho từng level**: mọi thí sinh làm cùng một đề 80 câu, điểm 0–800 (IRT) rồi được xếp
level J5–J1+. Vì vậy trên trang này "level" nghĩa là **mức mục tiêu**: mỗi trang level gom bài luyện có độ khó
phù hợp để đạt khoảng điểm đó. Trang phải ghi rõ điều này. Việc gán câu/từ vào level là **gợi ý của trang**,
không phải phân loại chính thức. Trang **không** ước lượng điểm BJT từ bài luyện: điểm BJT tính theo IRT trên
80 câu đã chuẩn hoá, vài câu tự soạn không thể quy ra điểm đúng.

Không có trang học cho J5 (người dùng yêu cầu J4~J1+), nhưng bảng điểm trên `/bjt-la-gi/` vẫn ghi **đủ 6 level kể cả J5 0–199**.

### Ngoài phạm vi

Tài khoản, backend, bảng xếp hạng chung, bản tiếng Anh (task BL-4), mua tên miền, âm thanh thu sẵn (nghe dùng giọng đọc
của trình duyệt), ảnh chụp thật (bối cảnh là tranh minh hoạ do AI tạo + mô tả chữ), ước lượng điểm, trang học J5, công cụ thống kê truy cập,
tạo ảnh lúc build hay trên trình duyệt (ảnh chỉ tạo trên máy người làm site, rồi commit).

## Thiết kế

### Kiến trúc (tách lớp, mỗi module một trách nhiệm)

```
src/content/      dữ liệu: site.json, facts.json (sự kiện BJT + nguồn), levels/*.json, mock.json
src/lib/          logic thuần, không I/O, có unit test:
  schema.mjs        kiểm tra dữ liệu (cấu trúc, đáp án, nguồn, trạng thái kiểm định)
  url.mjs           ghép URL theo SITE_URL/base path
  seo.mjs           meta, JSON-LD, sitemap, robots, llms.txt
  render/*.mjs      template từng loại trang (layout, home, level, about, strategy, mock, history, 404)
  html.mjs          escape HTML, ruby furigana
  art.mjs           danh mục hình: 5 nhân vật (tên, giới tính, vai), SCENE_KEYS + nhân vật trong cảnh + mô tả alt, đường dẫn ảnh
  level-art.mjs     icon level SVG vẽ trong mã (v16)
src/assets/       style.css (chung), home.css (chỉ trang có banner/thẻ level/biểu đồ/thẻ con, v15; v16 thêm các mục landing, thẻ số liệu, dải thi thử), player.css + js/player.mjs (trình phát, tải lười), mock.css (chỉ trang thi thử, v16),
                  js/core.mjs (logic thuần, có test), js/app.mjs (gắn DOM), js/icons.mjs (tên icon → ảnh),
                  img/scene/*.jpg (hình cảnh), img/icon/*.png (icon giao diện),
                  img/hero/home.jpg (nền banner trang chủ), favicon, og.png
build.mjs         điều phối: đọc → validate → render → ghi dist/ (chỉ file này làm I/O)
scripts/gen-art.mjs, art-prompts.mjs, imgtool.py
                  công cụ tạo ảnh cho người làm site (KHÔNG chạy khi build/CI): gọi Cloudflare Workers AI, chọn ảnh (pick),
                  thu nhỏ/nén (Pillow), xoá nền trắng của icon, ghi tools/art/manifest.json (sha256, model, prompt, ảnh tham chiếu, ngày)
tests/            node:test cho lib/ và cho dist/ sau build
```

- Không phụ thuộc gói npm nào (chỉ Node ≥ 20 có sẵn). Đã cân nhắc Astro/11ty (thêm phụ thuộc) và SPA (bot khó đọc) → loại.
- Build **dừng với lỗi** nếu dữ liệu sai schema hoặc có mục chưa qua kiểm định.
- Phía trình duyệt: ES module thuần, `core.mjs` chứa logic không chạm DOM (chấm điểm, sao, streak, đồng hồ, luật điều hướng thi thử,
  thời gian từng phần của chế độ thi thật, bản ghi và xoá lịch sử thi, kho lưu trữ chịu lỗi),
  `app.mjs` chỉ gắn DOM, giọng đọc, furigana. Khi tắt JS vẫn đọc được bài và đáp án (đáp án ẩn trong `<details>`).

### Quy trình kiểm định dữ liệu (yêu cầu "data phải chuẩn")

1. Sự kiện về BJT (điểm, cấu trúc, phí, quy định) chỉ lấy từ `facts.json`; mỗi sự kiện có `source` (URL chính thức) và `checked` (ngày).
   Sự kiện chưa xác minh (vd "âm thanh chỉ phát một lần") **không đưa lên trang**.
2. Mỗi câu hỏi, mục từ vựng và câu thi thử có `id` duy nhất trên toàn bộ dữ liệu, `author` và
   `review: { status: "verified", by: [r1, r2], date, hash }` (`r1 ≠ r2`, cả hai khác `author`).
   `hash` = sha256 của JSON chuẩn hoá (khoá sắp xếp) của mục **bỏ trường `review`**: sửa bất kỳ chữ nào trong mục thì hash đổi
   và mục phải được duyệt lại. **Hai reviewer AI độc lập** (không phải
   người soạn, không thấy kết quả của nhau) kiểm riêng từng mục; chỉ mục được **cả hai** cho qua mới xuất bản (người dùng chọn, 2026-12-13).
   Mỗi reviewer kiểm: tiếng Nhật đúng ngữ pháp/kính ngữ, đúng 1 đáp án đúng, 3 phương án nhiễu thật sự sai, cách đọc
   furigana đúng, nghĩa tiếng Việt và giải thích đúng. Kết quả ghi dạng máy đọc được ở
   `docs/content-review/<reviewer>.json`: mảng `{ itemId, hash, reviewer, result: "pass"|"fail"|"unclear", notes, date }`,
   mỗi mục một dòng; kèm bản tóm tắt `docs/content-review/README.md`.
3. Mục bị reviewer đánh "sai/không chắc" phải sửa hoặc bỏ, không được xuất bản.
4. Mỗi trang có dòng "Câu hỏi do AI soạn cho BJT-Learn, đã qua 2 lượt kiểm định AI độc lập nhưng chưa qua giáo viên bản xứ;
   không phải đề thi chính thức; trang không liên quan tới 日本漢字能力検定協会"
   và liên kết báo lỗi (GitHub Issues). Không chép câu hỏi mẫu/đề chính thức.

### Phục vụ cả trẻ em và người lớn

- Furigana **bật mặc định**, tắt được (không làm nhảy bố cục, AC-1-29); giải thích tiếng Việt ngắn, câu đơn; mỗi level một icon (đồ học tập nhiều dần, v16) và màu riêng; sao, chuỗi ngày học, lời khen khi làm đúng.
- **Giao diện v12 "chuyên nghiệp, bắt mắt, không sến"** (yêu cầu người dùng kèm ảnh tham khảo; lấy ý, không chép):
  hệ thống thiết kế chung trong `style.css`: biến màu (tím thương hiệu + màu từng level), bo góc 3 mức (20/14/10 px), bóng 2 mức mềm,
  khoảng cách theo lưới 8 px, chữ hệ thống với thang cỡ rõ ràng; header kính mờ; nút chính gradient tím, nút phụ viền.
  **Thẻ level** (trang chủ): 5 thẻ ngay **dưới** banner (v12 chồng lên mép dưới banner; v15 bỏ chồng, xem AC-1-28); nền trắng, dải màu level trên cùng và gradient màu level rất nhạt;
  **nhãn chặng** của BJT-Learn — v16: J4 "Nhập môn", J3 "Cơ bản", J2 "Trung cấp", J1 "Nâng cao", J1+ "Tinh thông" (trước v16 theo hình cây: Nảy mầm … Nở hoa)
  (nhãn của trang, không phải tên chính thức của kỳ thi; tên level và khoảng điểm vẫn lấy từ `facts.json`);
  icon level đặt trên quầng sáng màu level; tên level chữ lớn màu level; khoảng điểm; mô tả năng lực (v16: bỏ trên trang chủ, xem mục landing page); chân thẻ có chip tiến độ và "Luyện ngay" + mũi tên.
  Kiềm chế để không "sến": không viền phát sáng dày, không hạt lấp lánh trang trí, gradient nhạt, mỗi thẻ một màu nhấn; hover nâng nhẹ + bóng màu level;
  chữ trên thẻ đạt tương phản AA. Trang level dùng cùng ngôn ngữ (đầu trang có dải màu level, icon level, nhãn chặng).
  **Biểu đồ thang điểm** (người dùng: "hãy trình bày dạng biểu đồ trông cho trực quan" cho câu "Bao nhiêu điểm thì đạt J1 hay J2?"):
  câu trả lời FAQ về điểm và mục "Thang điểm và level" có thêm biểu đồ thanh ngang trên trục 0–800 — mỗi level một hàng (J1+ trên cùng → J5),
  thanh đặt đúng khoảng điểm, màu level (J5 xám vì trang không có trang J5), nhãn level + khoảng điểm, vạch 0/200/400/600/800.
  Vẽ bằng HTML/CSS (không thư viện, không JS), số liệu lấy từ `facts.json`; chữ trong câu trả lời và JSON-LD FAQ giữ nguyên (AC-1-13),
  biểu đồ là phần thêm, có `role="img"` + `aria-label` đọc đủ các khoảng.
  **Biểu đồ tròn cấu trúc đề** (người dùng: "Thêm biểu đồ tròn nhìn cho trực quan" cho câu "Đề BJT có bao nhiêu câu và làm trong bao lâu?"):
  2 donut CSS `conic-gradient` — số câu mỗi phần (25/25/30, giữa ghi 80) và thời gian mỗi phần (45/30/30, giữa ghi ~105 phút) — kèm chú giải 3 màu phần;
  có ở câu FAQ đó và ở mục cấu trúc đề trang "BJT là gì". Số phút lấy từ `facts.structure.parts[].minutes`.
  **Thẻ con "quay lại sửa đáp án"** (người dùng: "sửa lại thành các child-card (mỗi card tượng trưng cho 1 phần. phần nào quay lại được,
  phần nào không quay lại được thì phân biệt bằng màu (thêm description để giải thích)"): 3 thẻ, mỗi phần một thẻ; đỏ + icon khoá + "Không quay lại được"
  cho phần 1–2, xanh lá + icon dấu tích + "Quay lại được" cho phần 3 (màu không phải tín hiệu duy nhất); mỗi thẻ một câu giải thích
  (`facts.structure.parts[].returnNote`) và dòng chú giải màu dưới thẻ.
  **(Lịch sử, v12–v15 — v16 thay bằng 4 thẻ số liệu HTML/CSS theo bản thiết kế đã duyệt, bỏ `infographic.mjs` và `infoLayout`; đoạn sau chỉ còn để tra cứu.)**
  **Infographic "BJT trong 30 giây" vẽ bằng `<canvas>`**: 4 ô — "80 câu" (thanh 25/25/30 màu 3 phần),
  "~2 giờ" (vòng tròn 45/30/30 phút trên 120 phút, phần còn lại màu xám ghi "Hướng dẫn, khảo sát" — không ghi số phút vì nguồn chỉ nói "khoảng 2 giờ, đã gồm hướng dẫn và phiếu khảo sát"), "0–800 điểm" (thanh 6 level đúng khoảng `facts.json`, nhãn từng level), "Quay lại sửa?"
  (3 ô phần: khoá đỏ phần 1–2, dấu tích xanh phần 3). Số liệu nhúng sẵn trong HTML (`data-info` từ `facts.json`), vẽ bằng `js/infographic.mjs`
  (chỉ tải khi trang có infographic), nét theo `devicePixelRatio`, vẽ lại khi đổi bề rộng; bố cục ô là hàm thuần `infoLayout` trong `core.mjs`
  (4 cột ≥ 880 px, 2 cột ≥ 440 px, 1 cột). Danh sách chữ cùng nội dung vẫn có trong HTML (bot, trình đọc màn hình, khi tắt JS hoặc trình duyệt cũ);
  khi canvas vẽ xong, danh sách chỉ ẩn khỏi mắt (vẫn đọc được bằng trình đọc màn hình, canvas `aria-describedby` trỏ tới nó).
  **Bố cục thẻ level** (người dùng: thẻ "lệch bên trái, phần bên phải trống", "size nhỏ vỡ layout"): ≥ 1081 px 5 cột đều kín bề ngang khung;
  761–1080 px 3 + 2 (hàng dưới căn giữa); ≤ 760 px mỗi thẻ một hàng ngang (icon trái, chữ phải), không bóp 2 cột hẹp.
  **Mũi tên** (người dùng: icon mũi tên "nhìn còn phèn"): liên kết/nút "Luyện ngay", "Đọc đầy đủ", "Câu tiếp", phân trang dùng **chevron vẽ bằng CSS**
  trong vòng tròn nhạt theo màu chữ (không ảnh, không ký tự), trượt nhẹ khi hover.
- **Header dính khi cuộn (v14)**: header (logo, menu, nút furigana, nút giao diện) luôn dính ở mép trên khi cuộn,
  ở mọi cỡ màn hình kể cả điện thoại và điện thoại xoay ngang. Dải chọn level của trang con nằm ngay dưới header: dính theo header trên màn > 720 px và cao > 500 px,
  còn trên điện thoại (dọc và xoay ngang) thì cuộn đi để header không quá cao. Header một hàng từ 721 px (menu cuộn ngang nếu thiếu chỗ);
  ≤ 380 px chỉ hiện logo, chữ "BJT-Learn" vẫn đọc được bằng trình đọc màn hình. Trang chủ: lúc ở đầu trang header vẫn trong suốt trên banner; cuộn khỏi đầu trang thì
  chuyển sang nền đặc theo giao diện (sáng/tối) để chữ đủ tương phản trên nội dung. Không có JS thì header trang chủ nằm yên trên banner như cũ (không dính,
  để không có chữ trắng trên nền sáng). Thanh điểm/đồng hồ dính của bài luyện và thi thử nằm ngay dưới header (theo chiều cao thật của header), không bị header che;
  nhảy tới mục (`#…`) không bị header che (`scroll-margin-top`). Trên điện thoại menu là một hàng cuộn ngang để header không cao quá.
- **Giao diện sáng/tối (v14)**: nút tròn 44 × 44 px trên header **chỉ có biểu tượng** (trăng lưỡi liềm khi đang sáng, mặt trời khi đang tối; vẽ bằng CSS, không emoji),
  không có chữ trên nút (yêu cầu người dùng). Rê chuột hoặc focus bằng bàn phím thì hiện **chú thích** ("Chuyển sang giao diện tối"/"… sáng", tooltip vẽ bằng CSS,
  không dùng `title` để không hiện hai chú thích). Tên cho trình đọc màn hình cố định `aria-label="Giao diện tối"` + `aria-pressed` (bật = đang tối). Mặc định theo cài đặt hệ điều hành (`prefers-color-scheme`); người dùng chọn thì ghi nhớ trong `localStorage` (khoá `bjt-learn:theme`)
  và áp dụng trước khi vẽ trang (đoạn script nhỏ trong `<head>`, không nháy màu). Toàn bộ màu nằm ở biến CSS: bảng màu tối là tím đêm (nền #140d24, thẻ #1e1533),
  chữ sáng, màu level được làm sáng đủ tương phản AA trên nền tối; mọi thành phần (thẻ level, câu hỏi, đúng/sai, bảng, biểu đồ, thẻ con, thẻ số liệu, thi thử, lịch sử,
  footer) dùng biến chứ không gõ cứng `#fff`. Khai báo `color-scheme` đúng giao diện đang dùng
  (`light`/`dark`); `theme-color` giữ màu tím thương hiệu #4c1d95 dùng chung cho cả hai (thanh trình duyệt tím trên cả nền sáng lẫn tối).
  Không có JS: trang dùng giao diện sáng, nút đổi giao diện ẩn (không có nút bấm mà không làm gì). Nút và header cố định của trang chủ chỉ bật khi `app.mjs`
  chạy được (lớp `app-ready` trên `<html>`), nên module lỗi thì trang trở về như không JS. Chữ trên nền màu (banner, nút gradient, huy hiệu, chip đang chọn)
  dùng biến `--on-accent` (trắng ở cả hai giao diện). Ảnh (icon giao diện nền trong suốt, hình cảnh, banner) giữ nguyên, riêng icon có đĩa nền sáng mờ phía sau (v22, mục "Icon riêng"). In ra giấy luôn dùng bảng màu sáng.
- **Hình ảnh riêng, không dùng emoji/icon mặc định** (yêu cầu người dùng, v5): mọi icon giao diện, hình cảnh câu hỏi, banner trang chủ,
  logo, favicon và ảnh chia sẻ là hình làm riêng cho dự án.
- **Nguồn hình (v9)**: người dùng thấy nhân vật SVG vẽ tay "trông chưa được tốt" và chuyển sang **ảnh tạo bằng AI qua Cloudflare Workers AI**
  (gói Free, 10.000 neurons/ngày; vượt thì API báo lỗi, không tính tiền). Không dùng Google/Gemini (người dùng bỏ). Quy trình:
  `.env` (không commit; mẫu `.env.example` chỉ có `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_IMAGE_MODEL`) →
  `node scripts/gen-art.mjs sheet|scene|icon|hero …` tạo **1 hình mỗi mục** (người dùng muốn tiết kiệm; hình chưa ưng thì người dùng yêu cầu tạo lại)
  → người làm site xem và `pick` → ảnh đã tối ưu vào `src/assets/img/`, metadata vào `tools/art/manifest.json`. Model mặc định
  `@cf/black-forest-labs/flux-2-klein-4b`; cảnh nhạy số người/tư thế được tạo lại bằng `flux-2-dev` (`--model`, `--steps`).
  Build chỉ đọc ảnh đã commit, không gọi API; khoá API không bao giờ vào repo, build hay CI.
- **5 nhân vật anime chủ đạo** (yêu cầu người dùng, v6; phạm vi đổi ở v9): phong cách anime fantasy kiểu isekai pha công sở, dáng chibi
  đầu to. Đây là **nhân vật gốc của BJT-Learn**: prompt chỉ tả phong cách chung, không nhắc tên tác phẩm, **không** dùng nhân vật, tên,
  hình slime, ký hiệu hay bố cục của tác phẩm có sẵn nào (kể cả 転生したらスライムだった件). Thiết kế chốt bằng ảnh mẫu người dùng chọn
  (`tools/art/ref/<id>.png`, bản "sheet-2" của cả 5), dùng làm ảnh tham chiếu để các hình cảnh giữ đúng mặt, tóc, trang phục:
  - **Hina** — thực tập sinh, tóc nâu ngắn, kẹp tóc mầm cây, áo xanh lá, ôm sổ tay (nữ).
  - **Sora** — lễ tân, tóc xanh đậm buộc hai bên, băng đô xanh nhạt, áo xanh dương (nữ). (SPEC-6: thay tai nghe bằng băng đô,
    bỏ ảnh mẫu phụ `sora-plain.png`.)
  - **Rin** — thư ký pháp sư, tóc tím dài, kính tròn, áo tím (nữ).
  - **Kaito** — trưởng nhóm, tóc đen dựng, vest xám than, cà vạt đỏ (nam). (SPEC-6: bỏ áo choàng.)
  - **Ouka** — nữ hiền giả cố vấn (vai cấp trên hoặc khách), tóc trắng dài, hai sừng vàng nhỏ, áo nâu đồng viền vàng (nữ).
  **Nhân vật chỉ xuất hiện trong hình cảnh hội thoại của câu hỏi** (yêu cầu người dùng, v9). Thẻ level, trang level, trang chủ,
  404, trạng thái trống, lời khen và ảnh chia sẻ **không** dùng nhân vật mà dùng icon/banner riêng. Người phụ trong cảnh (đồng nghiệp, khách thứ hai)
  không phải nhân vật thứ 6; từ SPEC-6 họ được vẽ cùng phong cách nhân vật chính, 3 người phụ có ảnh mẫu (`EXTRAS` trong `art.mjs`). Khi mô tả cảnh ghi rõ giới tính/vai và chọn nhân vật khớp.
  Vì vậy v10 **bỏ** chân dung nhân vật SVG vẽ tay, thư mục `src/assets/img/char/` và việc gán nhân vật cho level (trường `character` của level);
  nhân vật không có ảnh biểu cảm riêng, chỉ có ảnh mẫu thiết kế trong `tools/art/ref/` (mỗi người một ảnh, thêm ảnh mẫu 3 người phụ theo SPEC-6; không xuất bản).
- **Icon riêng (v9)**: bộ icon giao diện (nghe, lửa chuỗi ngày, sao, sao rỗng, tài liệu, báo lỗi, đồng hồ, cúp, đúng, sai, lịch sử, xoá,
  mũi tên trái/phải (v12: chỉ còn trong bộ icon, liên kết và nút dùng chevron CSS), bỏ qua, cảnh báo, lấp lánh, khoá, gửi, phát) là ảnh PNG nền trong suốt, không dùng nhân vật.
  **(Lịch sử, đã thay bằng v3 ở dưới — không áp dụng nữa) Phong cách bộ icon v2 "Đêm trăng – huy hiệu men" (v11)** (người dùng chê bộ v1 "đơn giản, giống ảnh có sẵn, không hài hoà"):
  mọi icon vẽ như **huy hiệu men** (enamel pin): viền kim loại **vàng** cùng độ dày, men bóng có một đốm sáng nhỏ trên-trái, khối tròn mập,
  bóng hình rõ khi nhỏ 24 px; **chung một bảng màu với banner** (tím đậm #4c1d95, tím #7c3aed, oải hương #c4b5fd, hồng anh đào #f9a8d4,
  kem trăng #fef3c7, vàng #f5b83d) và **một họa tiết Nhật nhỏ** cho từng icon để có đặc trưng: nghe = chuông gió furin; lửa có lõi hồng;
  sao có hoa anh đào; tài liệu = giấy washi có dấu hanko; báo lỗi = bọ cánh cứng đuôi phát sáng như đom đóm; đồng hồ = đồng hồ cát khung sơn mài,
  cát hồng; cúp có hoa anh đào; đúng/sai = nét bút lông (giữ xanh/đỏ để đọc nghĩa ngay); khoá có lỗ khoá hình hoa anh đào;
  gửi = máy bay giấy origami; còn lại theo cùng bảng màu. Prompt chung nằm ở `scripts/art-prompts.mjs` (`ICON_STYLE`).
  **Phong cách bộ icon v3 "Tranh 2D anime – nét Nhật" (v21, thay v2; bộ v2 chưa từng được tạo)** (người dùng: "cần tạo lại các icons thành 2D
  hợp với chủ đề hiện tại của web hơn (phong cách anime, japanese)"): mọi icon là **hình minh hoạ 2D phẳng kiểu anime**: tô màu phẳng
  **cel-shading 2 tông** (màu nền + đúng một mảng bóng cứng phía dưới-phải, một vệt sáng nhỏ trên-trái), **nét viền đều màu tím than #2e1065**
  (không đen, không viền kim loại), không bóng men, không chuyển màu mượt, không 3D, không đổ bóng ra nền; khối tròn mập dễ thương, bóng hình rõ
  khi nhỏ 24 px; vẫn **chung bảng màu với banner** (tím đậm #4c1d95, tím #7c3aed, oải hương #c4b5fd, hồng anh đào #f9a8d4, kem trăng #fef3c7,
  vàng #f5b83d; đúng/sai giữ xanh #16a34a / đỏ #dc2626) và giữ **họa tiết Nhật riêng** của từng icon như v2 (chuông gió furin, giấy washi + dấu hanko,
  đồng hồ cát khung sơn mài, máy bay giấy origami, hoa anh đào, nét bút lông...). Prompt chung (`ICON_STYLE`) chứa cụm `flat 2D anime cel-shaded`.
  (v22, review #391: làm lại **cả** icon giao diện và icon level theo v3.) **Giao diện tối (v22)**: nét viền tím than `#2e1065` gần như chìm
  vào nền tối, nên ở giao diện tối mọi icon có **một đĩa nền sáng mờ màu kem trăng `#fef3c7`** phía sau, ở cả ba chỗ:
  (1) icon giao diện `img.icon` (style.css): `background: color-mix(in srgb, #fef3c7 22%, transparent)` + `border-radius: 50%`;
  (2) khung icon level ở thẻ trang chủ `.level-art` (home.css): **phủ kem lên trên màu nhạt của level, giữ màu riêng từng level** —
  `background: color-mix(in srgb, #fef3c7 22%, color-mix(in srgb, var(--c) 14%, var(--card)))`, giữ bo góc 18 px của khung;
  (3) đầu trang level `.level-hero-art::before` (style.css): quầng `radial-gradient` hiện có thêm điểm màu kem ở tâm —
  `radial-gradient(circle, color-mix(in srgb, #fef3c7 22%, transparent) 0%, color-mix(in srgb, var(--c) 22%, transparent) 45%, transparent 70%)`.
  Độ phủ kem nằm trong khoảng **18–25 %** (giá trị chọn 22 %; dưới 18 % đĩa gần như không thấy). Mọi luật này chỉ nằm trong
  `@media screen { :root[data-theme="dark"] … }` (giao diện tối chỉ bật bằng `data-theme` do script `<head>` đặt, v14; không có khối
  `prefers-color-scheme` riêng), ở home.css cũng bọc `@media screen` như style.css, nên **bản in và giao diện sáng không đổi**;
  luật `.level-art` ở lại home.css (trang không liên kết home.css không dùng lớp của nó). Đĩa dùng `background` + `border-radius` của phần tử
  sẵn có (không thêm phần tử, không đổi `width`/`height`, không nhảy bố cục). Icon đặt trên nút màu/gradient cũng có đĩa (chấp nhận; người dùng xem ảnh chụp).
  Nét viền của icon level: mọi nét (kể cả nét trang trí bên trong như dòng kẻ trang, sóng seigaiha, dây omamori) có `stroke` là `#2e1065`;
  chi tiết màu khác vẽ bằng `fill`; không đặt `stroke` qua `style=` hay CSS.
  **Icon level (v11–v15, v16 thay bằng SVG học thuật — xem mục "Icon level SVG")** là **một cây bonsai lớn dần** trong **cùng một chậu gốm Nhật nông**, màu men chậu = màu level, phía sau là **đĩa trăng tròn màu kem**
  giống banner (họa tiết chung của cả bộ): J4 mầm 2 lá (xanh lá) → J3 cây non (xanh dương) → J2 bonsai non thân cong, 2 chùm lá (tím)
  → J1 bonsai thông trưởng thành, 3 tầng lá (đỏ) → J1+ bonsai anh đào nở rộ, có cánh hoa bay và lấp lánh vàng (vàng đồng).
  Mỗi icon tạo 1 bản; trước khi tạo cả bộ thì thử 3 icon để chốt phong cách — v22: 2 icon giao diện tạo bằng AI (đồng hồ, khoá) và icon level J1+ vẽ SVG; người dùng xem bảng tổng hợp (ảnh chụp gửi trong chat và review trên dashboard, theo dõi ở BL-6) và yêu cầu tạo lại icon chưa ưng.
- **Banner trang chủ (v9)** theo phong cách mẫu người dùng chọn ("Welcome to Japan landing page"): nền tím, núi Phú Sĩ, trăng, chùa tháp, hoa anh đào.
  Ảnh nền **tự tạo** (không dùng file Freepik, vì giấy phép của họ), **không có chữ trong ảnh**: tiêu đề "Luyện thi BJT", đoạn giới thiệu,
  nút "Bắt đầu luyện" và "Thi thử tính giờ", menu đều là HTML phủ lên ảnh. Lớp gradient tối bên trái và nền tối mờ sau menu giữ tương phản chữ.
  Không có chấm trượt ảnh (chỉ có một banner). Tiêu đề dùng **chữ serif nghiêng có sẵn trong hệ điều hành** và dựng đúng dấu chồng tiếng Việt
  (`Didot, "Bodoni 72", Palatino, "Palatino Linotype", "Book Antiqua", Georgia, "Noto Serif", "Times New Roman", serif`), không tải font ngoài (AC-1-18).
  (v12: người dùng thấy chữ "ệ" như lỗi font — Apple Chancery/Brush Script đặt sai dấu chồng; font viết tay khác không có trên Windows/Android.)
  Ngay dưới banner là 5 thẻ level (icon level, tên level, khoảng điểm từ `facts.json`, tiến độ). Màu chủ đạo của trang đổi sang tím cho khớp banner.
  (v15, người dùng: "phần banner tôi nghĩ nên để 100vh": banner cao tối thiểu một màn hình — `min-height: 100vh`, rồi `100svh` ở trình duyệt hỗ trợ;
  nội dung dài hơn màn hình (điện thoại xoay ngang) thì banner cao theo nội dung; thẻ level nằm **hẳn dưới** banner ở mọi cỡ, không còn chồng lên mép banner — người dùng: "không nên để 50% ở trên, 50% ở dưới".)
- **Trang chủ dạng landing page theo mục (v16, theo bản Claude Design đã duyệt)** (người dùng: "chằng chịt nhìn rất rối", "move sang section khác - cố định theo section",
  "xử lý phù hợp cho cả những thiết bị width nhỏ", rồi "dùng claude design để thiết kế lại cho tôi duyệt"). Trang chủ chia **5 mục**, mỗi mục một ý, ít chữ;
  mục 2–4 có **nhãn nhỏ** chữ hoa phía trên tiêu đề (`.sec-kicker`):
  1. **Banner** (AC-1-28): nhãn "Tiếng Nhật thương mại · J4 đến J1+" (bản vẽ dùng mũi tên; AC-1-24 cấm ký tự mũi tên trong mã giao diện), `h1` "Luyện thi BJT", đoạn giới thiệu (giữ câu trả lời trực tiếp hiện có), 2 nút,
     **3 điểm nổi bật** có dấu tích vẽ bằng CSS ("Câu hỏi tự soạn, 2 lượt kiểm định AI", "Giải thích bằng tiếng Việt", "Có furigana"),
     nút tròn 44 px ở đáy banner (chevron CSS, `aria-label` "Xuống mục chọn level", tới `#levels`). Chuỗi ngày học không ở banner.
     ≤ 560 px (bản vẽ điện thoại): không hiện 3 điểm nổi bật và nút xuống; 2 nút xếp dọc, rộng hết khung.
  (v18) Bố cục mục 2–5 và footer ở v17 theo **AC-1-35** (thay chỗ mâu thuẫn bên dưới: thẻ bộ đề thay 2 thẻ + dòng "Sắp có", FAQ câu đầu mở sẵn,
  lưới khối thay 4 thẻ số liệu bằng nhau); phần dưới giữ để tra cứu nội dung từng mục.
  2. **Chọn level mục tiêu** (`#levels`): nhãn "Bước 1", tiêu đề, câu dẫn "Mỗi level là một chặng học, từ cuốn sổ tay nhập môn đến cuốn sách tinh thông.
     Chọn mức điểm bạn muốn đạt, rồi luyện từng dạng câu."; 5 thẻ level **gọn**: nhãn chặng (Nhập môn/Cơ bản/Trung cấp/Nâng cao/Tinh thông), icon SVG,
     tên level, khoảng điểm, **thanh tiến độ mảnh** (độ dài = câu đúng tốt nhất / tổng câu của level, rỗng khi chưa làm; trang trí, `aria-hidden`), chữ tiến độ
     (sao + "tốt nhất a/b" như cũ, "Chưa làm bài" khi chưa làm) và "Luyện ngay" — **không có câu mô tả năng lực trên thẻ** (vẫn có ở trang level và bảng điểm trang "BJT là gì");
     ghi chú IRT **một câu ngắn**; nguồn gom vào một dòng **"Nguồn"** thu gọn (`<details>`), mở ra thấy đủ liên kết và ngày đối chiếu như cũ.
     ≥ 1081 px 5 cột đều; 761–1080 px 3 + 2; ≤ 760 px mỗi thẻ **một hàng gọn**: icon 64 px bên trái, giữa là nhãn chặng / tên level + khoảng điểm / chữ tiến độ,
     chevron bên phải, không có thanh tiến độ và chữ "Luyện ngay" (cả hàng là liên kết).
  3. **BJT trong 30 giây** (`#quick`): (v17: lưới khối 4 + 2 / 3 + 3, 2 nút cạnh tiêu đề — AC-1-35 thay phần bố cục bên dưới) nhãn "Hiểu kỳ thi", tiêu đề, **một câu dẫn ngắn** dựng từ `facts.json` ("Bài thi tiếng Nhật thương mại, không có đậu/rớt:
     điểm 0–800, xếp vào 6 level J5–J1+."), rồi **4 thẻ số liệu HTML/CSS** (thay infographic canvas; chữ thật trong HTML nên bot, trình đọc màn hình, bản in đều đọc được):
     "80 câu" + "3 phần, trắc nghiệm 4 lựa chọn" + thanh 3 đoạn tỉ lệ 25/25/30 màu 3 phần có chú thích "Nghe 25 · Nghe + đọc 25 · Đọc 30";
     "~2 giờ" + "không có giờ nghỉ" + danh sách phút từng phần (45/30/30, chấm màu phần); "0–800" + "điểm IRT, 6 level" + thang 6 đoạn đúng khoảng điểm
     `facts.json` (màu level, J5 xám) có nhãn J5…J1+; "Quay lại sửa?" + "Chỉ phần 3 được quay lại" + 2 dòng "Phần 1, 2 — Không" (đỏ) / "Phần 3 — Được" (xanh)
     (chữ + màu, không chỉ màu). Số liệu lấy từ `facts.json`. Lưới 4 cột ≥ 1081 px, 2 cột 561–1080 px; ≤ 560 px **lưới 2 × 2 thẻ gọn** như bản vẽ điện thoại:
     mỗi thẻ chỉ còn số lớn + dòng chú thích ngắn (thanh màu, chú giải, danh sách phút và 2 dòng phần ẩn khỏi mắt nhưng vẫn trong HTML cho trình đọc màn hình và bản in). Dưới thẻ: hàng liên kết "Đọc đầy đủ: BJT là gì", "Chiến lược làm bài"
     và "Nguồn" thu gọn như mục 2. Câu tổng quan dài (`facts.overview.text`) vẫn ở trang "BJT là gì".
  4. **Thi thử** (`#mock`): **dải nền tím đậm** (cả giao diện sáng và tối, chữ sáng đạt AA), nhãn "Bước 2", tiêu đề, một câu dẫn,
     nút chính nền vàng "Vào thi thử" (tới `/thi-thu/`) và nút viền "Xem lịch sử" (tới `/lich-su/`), chip chuỗi ngày học (streak) khi có;
     (v16, thay ở v17 — AC-1-35: 3 thẻ bộ đề + thẻ Thi nhanh + hàng 3 điểm; không còn 2 thẻ "Thi giờ thật"/"Kết quả theo từng phần" và dòng "Sắp có").
  5. **Câu hỏi thường gặp** (`#faq`): (v17: 2 cột, nhãn "Hỏi nhanh", câu đầu mở sẵn — AC-1-35) 4 câu dạng **hàng phẳng thu gọn** (`<details>`/`<summary>`, chỉ trên trang chủ,
     dấu cộng/trừ vẽ bằng CSS, hàng cao ≥ 56 px); mở ra thấy câu trả lời và biểu đồ như cũ; chữ câu hỏi/trả lời và JSON-LD `FAQPage` giữ nguyên (AC-1-13);
     liên kết "Xem tất cả câu hỏi" tới trang "BJT là gì"; footer nằm cuối mục này.
  Phong cách chung: tiêu đề mục lớn (khoảng 3 rem ở màn rộng, 1,9 rem trên điện thoại), thẻ bo 24 px, viền mảnh + bóng nhẹ, nền mục xen kẽ
  (nền trang / tím rất nhạt / tím đậm); mọi màu qua biến CSS (giao diện tối dùng bảng màu tối như AC-1-31); chữ hệ thống, không tải font ngoài.
  **Cuộn theo mục** chỉ ở màn **rộng ≥ 1081 px và cao ≥ 700 px** (v16: dưới mức này thẻ level 3 + 2 và thẻ số liệu 2 cột làm mục cao hơn màn hình, khoá mục gây khó cuộn): `html` dùng `scroll-snap-type: y mandatory`, mỗi mục `scroll-snap-align: start`,
  cao tối thiểu một màn hình (`100vh`, rồi `100svh`), nội dung căn giữa theo chiều dọc, chừa chỗ cho header cố định (đo `--hdr-h`).
  Đi xuống vào mục kế tiếp (bánh xe, Page Down) hoặc bấm chấm thì mép trên mục khớp đầu khung nhìn; mục dài hơn màn hình (vd mở nhiều câu FAQ) thì cuộn tự do bên trong mục
  rồi mới khớp sang mục sau (hành vi chuẩn của scroll snap khi vùng lớn hơn khung nhìn); đi lên vào mục cao hơn khung nhìn thì dừng ở cuối mục đó (chuẩn của trình duyệt); footer là điểm dừng cuối (`scroll-snap-align: end`).
  Bên phải có **dải chấm điều hướng** 5 chấm (liên kết `#id`, vùng bấm 44 × 44 px, `aria-label` tên mục, chú thích khi rê chuột/focus,
  chấm của mục đang xem có `aria-current="true"` — đổi bằng `IntersectionObserver` trong `app.mjs`, chỉ chạy khi trang có dải chấm).
  **Màn nhỏ** (< 1081 px rộng hoặc < 700 px cao: điện thoại dọc/ngang, máy tính bảng, cửa sổ thấp): **không** cuộn khoá theo mục (khoá mục trên màn nhỏ làm
  mục dài bị cắt và khó cuộn); các mục xếp liền nhau, cao theo nội dung, cách nhau rõ (khoảng trắng + tiêu đề mục), không dải chấm; banner vẫn ≥ một màn hình.
  `prefers-reduced-motion: reduce` thì không cuộn mượt (nhảy thẳng tới mục). Không có JS: cuộn theo mục vẫn chạy (CSS), dải chấm vẫn là liên kết, chỉ không đánh dấu mục đang xem.
  **In**: không snap, không dải chấm; trước khi in, `app.mjs` mở mọi `<details>` nguồn và FAQ của trang chủ (sự kiện `beforeprint`) và đóng lại các mục nó đã mở sau khi in
  (`afterprint`), để bản in luôn có nguồn đi kèm số liệu. Không có JS thì câu đang đóng chỉ in tiêu đề (chấp nhận; nguồn đầy đủ có ở trang "BJT là gì").
- **Icon level SVG (v16, người dùng: "theo hướng học thuật, sách tăng", "vẽ theo dạng svg chứ không tạo từ cloudflare")**: thay 5 ảnh cây bằng **SVG vẽ trong mã**
  (v21: vẽ lại theo phong cách v3 "Tranh 2D anime – nét Nhật", vẫn là SVG trong mã như người dùng đã chọn: tô phẳng, mỗi khối một mảng bóng cel cứng
  bằng màu đậm hơn cùng tông, nét viền đều `#2e1065` cùng độ dày, **không gradient** (bỏ `id` gradient nên không lo trùng id); giữ chủ đề học thuật
  đồ học tập nhiều dần, thêm một họa tiết Nhật mỗi level: J4 sổ tay + bút chì + một cánh hoa anh đào (xanh lá) → J3 giáo trình bìa họa tiết sóng
  seigaiha (xanh dương) → J2 chồng 2 sách + sổ còng có tab và dây bùa omamori (tím) → J1 chồng 4 sách gáy vàng + bút lông fude (đỏ) → J1+ sách bìa vàng
  mở, cành hoa anh đào và 3 lấp lánh (vàng đồng). Phần mô tả v16 dưới đây giữ cho bố cục, cách nhúng và kích thước.)
  (`src/lib/level-art.mjs`), đồ học tập nhiều dần theo level, cùng nét viền đậm màu sẫm, cùng góc nhìn, một đốm sáng nhỏ trên-trái:
  J4 sổ tay gáy lò xo + bút chì (xanh lá) → J3 một cuốn giáo trình có nhãn và dải đánh dấu (xanh dương) → J2 chồng 2 sách + sổ còng có tab màu (tím)
  → J1 chồng 4 sách dày gáy viền vàng + bút máy (đỏ) → J1+ sách bìa vàng mở, quầng sáng và 3 lấp lánh (vàng đồng).
  SVG nhúng thẳng vào HTML (không tải thêm file, không tính vào ngân sách CSS + JS), `aria-hidden="true"` + `focusable="false"` (tên level luôn có chữ bên cạnh),
  (v16–v20) `id` gradient riêng mỗi level (`la-j4-…`) để nhiều icon trên một trang không trùng — v21 bỏ gradient nên không còn `id`; có `width`/`height` (không nhảy bố cục).
  Dùng ở thẻ level trang chủ và đầu trang level. Bỏ 5 file `img/icon/level/*.png` và dòng manifest của chúng.
- **Màn thi thử khi đang làm bài (v16, AC-1-34)** theo bản vẽ:
  **thanh trạng thái** nền tím đậm, dính ngay dưới header: trái là chế độ + phần ("Thi giờ thật · Phần 1") và "Câu k / N" của phần;
  giữa là **dải vạch tiến độ** một vạch mỗi câu của phần đang làm (câu đã qua sáng, câu đang làm màu vàng, câu chưa tới mờ — khác nhau cả độ sáng; trang trí, `aria-hidden`,
  chữ "Câu k / N" là phần đọc được); phải là **đồng hồ dạng chip vàng** (giữ `role="timer"`, chỉ hiện khi phần có giờ) và nút "Nộp bài".
  Phần 1–2 có ghi chú nhỏ cạnh hàng nút "Phần k không quay lại câu trước" (như bản vẽ máy tính); nút "Câu trước" chỉ hiện ở phần 3 (AC-1-9, như hiện có).
  Màn ≥ 1000 px: câu có **hình cảnh** xếp **2 cột** (trái: hình, nút Nghe + trình phát, "Xem lời thoại"; phải: câu hỏi, phương án, phản hồi); câu nghe kèm tài liệu đọc (phần 2) và câu chỉ chữ giữ **một cột** để tài liệu đứng trước câu hỏi (v16, sau code gate: tài liệu dưới phương án khó đọc);
  câu chỉ có chữ (tài liệu/đoạn đọc) giữ một cột. Phương án là **thẻ lớn**: số trong vòng tròn, viền 2 px, vùng bấm ≥ 56 px; phương án đã chọn nền tím nhạt,
  viền tím và vòng số tím đặc chữ trắng (khác cả độ sáng, không chỉ màu). Màn < 720 px: thanh trạng thái gọn (chữ nhỏ, vạch thành một thanh liền tỉ lệ),
  hàng nút điều hướng **dính đáy màn hình** ("Câu trước" chỉ ở phần 3, nút "Câu tiếp" chiếm phần còn lại); hình cảnh rộng hết khung nội dung. Bài luyện ở trang level giữ bố cục một cột như cũ.
- Bố cục sạch, chữ to, không quảng cáo, không đếm ngược gây áp lực ở bài luyện thường (chỉ có ở thi thử).
- Nội dung BJT là tiếng Nhật thương mại, khó với trẻ nhỏ: J4 dùng tình huống quen thuộc (chào hỏi, giới thiệu, hẹn giờ) để trẻ em/người mới vẫn theo được.

### Cấu trúc trang

| Đường dẫn | Nội dung |
|---|---|
| `/` | Landing page 5 mục (v16, AC-1-33; bố cục v17): banner "Luyện thi BJT" (AC-1-28), chọn level (thang điểm + dải chặng + thẻ), BJT trong 30 giây (lưới khối), thi thử (thẻ bộ đề + thi nhanh), FAQ 2 cột |
| `/bjt-la-gi/` | BJT là gì, cấu trúc 3 phần/9 dạng/80 câu, bảng điểm đủ 6 level (J5–J1+), dùng cho xuất nhập cảnh, phí (trong Nhật và Việt Nam), thi lại, FAQ, nguồn |
| `/chien-luoc/` | Chiến lược thời gian và điểm: mẹo chính thức tách riêng với kinh nghiệm thí sinh, lỗi hay gặp, nguồn |
| `/j4/` `/j3/` `/j2/` `/j1/` `/j1-plus/` | Trang level: khoảng điểm, mô tả năng lực chính thức, trọng tâm học, từ vựng, bài luyện |
| `/thi-thu/` | Thi thử, 2 chế độ: **Thi nhanh** (bộ câu chọn sẵn, đồng hồ chỉ ở phần 3) và **Thi giờ thật** (toàn bộ ngân hàng câu, mỗi phần một đồng hồ theo tỉ lệ thời gian của đề thật); báo số câu đúng từng phần và lưu vào lịch sử |
| `/lich-su/` | Lịch sử thi thử lưu trên máy (`localStorage`): xem từng lần, xoá từng lần hoặc xoá hết; `noindex`, không đưa vào sitemap |
| `/quyen-rieng-tu/` | Quyền riêng tư và miễn trừ trách nhiệm (AC-1-27) |
| `/404.html` | Trang lỗi thân thiện |

### Mô phỏng dạng câu

Mỗi câu có `part` (1 聴解, 2 聴読解, 3 読解) và `type` thuộc 9 dạng chính thức:
場面把握, 発言聴解, 総合聴解, 状況把握, 資料聴読解, 総合聴読解, 語彙・文法, 表現読解, 総合読解.

- Phần 1–2: phần nghe đọc bằng `speechSynthesis` (`ja-JP`); có nút xem lời thoại. Các dạng đề thật dùng ảnh/tranh
  (場面把握, 発言聴解, 総合聴解, 状況把握) dùng **hình cảnh do AI tạo** (`img/scene/<khoá>.jpg`, 1024×640) + mô tả bối cảnh thay cho ảnh. Câu hỏi ghi
  `scene.art` là một khoá trong danh sách cố định `SCENE_KEYS` của `art.mjs`; validator từ chối khoá lạ. Mỗi hình phải **khớp từng chi tiết
  mô tả** của mọi câu dùng nó (giới tính, số người, đồ vật, tư thế), nhất là dạng 場面把握 vốn hỏi về chính bức tranh; vì vậy câu nào có chi
  tiết riêng thì có hình riêng. Vì model ảnh hay đếm sai người, **mô tả chữ của câu (`scene.vi`) và alt của hình phải tả đúng hình thật**:
  nếu hình lệch mô tả mà đáp án và 3 phương án nhiễu vẫn đúng/sai rõ ràng thì sửa mô tả cho khớp hình, ngược lại phải tạo lại hình.
  Danh sách khoá và câu dùng: **xem bảng trong SPEC-6** (`docs/specs/SPEC-6-hinh-canh-rieng-tung-cau.md`): từ SPEC-6 mỗi câu
  (25 câu) có một khoá và một hình riêng, không câu nào dùng chung hình.

  Đổi khoá hoặc **thay ảnh** đều làm hash mục đổi (hash tính trên mục với `scene.art` thay bằng `khoá@sha256(file ảnh)`)
  → 2 reviewer duyệt lại, **nhìn ảnh thật** để kiểm hình khớp mô tả, đáp án và phương án nhiễu.
- **Trình phát lời thoại (v15)** (người dùng: "khi nhấn button nghe hội thoai, hãy hiển thị thanh kéo, các button pause, stop,..."):
  bấm "Nghe" thì hiện ngay dưới nút một thanh điều khiển cho câu đó gồm: nút **Phát/Tạm dừng** (một nút đổi trạng thái), **Dừng** (về đầu), **Lời trước**/**Lời sau**,
  **thanh kéo tiến độ** (`<input type="range">`, vùng bấm cao 44 px) và nhãn "Lời k/N" (gọi là "lời" để không nhầm với nút "Câu tiếp" chuyển câu hỏi), chọn **tốc độ** 0,7× / 0,9× (mặc định, như hiện nay) / 1,0× / 1,2×.
  Giọng đọc `speechSynthesis` không cho biết thời lượng hay tua tới giây, nên **tiến độ tính theo lời** (mỗi dòng lời thoại, và ở phần 1 mỗi phương án, là một lời):
  thanh kéo có N nấc, kéo tới nấc k thì đọc từ đầu lời k; trong lúc đọc, thanh tiến chậm trong lời theo sự kiện `boundary` (vị trí ký tự) nếu trình duyệt có, không thì nhảy theo lời.
  **Tạm dừng** = dừng đọc và nhớ lời đang đọc; **Phát** lại đọc từ đầu lời đó (không dùng `speechSynthesis.pause()` vì không ổn định trên Chrome Android/Safari).
  **Dừng** = dừng và đưa về lời 1. Hết lời cuối thì về trạng thái dừng ở cuối; bấm **Phát** lúc đó thì đọc lại từ lời 1. Đổi tốc độ khi đang đọc thì đọc lại lời đang dở
  ở tốc độ mới. Sự kiện của lượt đọc đã huỷ (`cancel()` vẫn bắn `end`/`error`) bị bỏ qua bằng số lượt, không làm nhảy lời. Lời đang đọc được **tô sáng trong lời thoại** (nếu đang mở; phương án phần 1 không tô vì không nằm trong lời thoại).
  Mỗi lúc chỉ một câu hỏi phát: phát câu khác thì câu đang phát dừng; rời trang, chuyển câu hỏi trong thi thử, hết giờ một phần, nộp bài hoặc làm lại thì dừng. Thanh tự xuống dòng trên màn hẹp (320 px không tràn ngang). Thanh điều khiển dùng được bằng bàn phím
  (Tab, Space/Enter; mũi tên trên thanh kéo), mọi nút ≥ 44 px chỉ có **biểu tượng vẽ bằng CSS** (tam giác phát, hai vạch tạm dừng, ô vuông dừng, tam giác có vạch cho lời trước/sau; không emoji, không ký tự biểu tượng
  trong mã theo AC-1-24) với `aria-label` và chú thích khi rê chuột/focus như nút giao diện; thanh kéo có `aria-valuetext` "Lời k trên N". Danh sách giọng nạp chậm trên Chrome nên chờ sự kiện `voiceschanged`
  (tối đa 1,5 giây) rồi mới kết luận không có giọng tiếng Nhật; nếu sau khi chờ danh sách giọng vẫn **rỗng** (một số trình duyệt không liệt kê giọng nhưng vẫn đọc được)
  thì vẫn hiện thanh điều khiển và thử đọc (lỗi thì mở lời thoại như AC-1-8); chỉ khi danh sách có giọng mà không có giọng `ja-JP` mới không hiện thanh. Lệnh đọc đầu tiên nằm trong thao tác bấm (iOS Safari chặn đọc ngoài thao tác người dùng); module tải trước khi nhấn
  (`pointerdown`). Lỗi đọc thật thì huỷ các lời còn lại, hiện thông báo và mở lời thoại. Trong thi thử, chọn đáp án **không** làm dừng; chỉ đổi câu hỏi, hết giờ phần, nộp bài hoặc làm lại/bắt đầu lượt mới mới dừng. Bản in ẩn thanh điều khiển.
  Khi đang dừng/tạm dừng, bấm lời trước/sau hoặc kéo thanh chỉ **dời vị trí** (bấm Phát để đọc); khi đang phát thì đọc ngay từ đầu lời mới. Trình duyệt không hỗ trợ, hoặc có giọng nhưng không có giọng tiếng Nhật: không hiện thanh điều khiển, giữ thông báo và mở lời thoại như AC-1-8. Thi thử dùng cùng trình phát (không giới hạn số lần nghe, AC-1-9).
  Trình phát ở `player.mjs` + `player.css`, **tải lười** khi bấm "Nghe" lần đầu (giữ ngân sách AC-1-18); logic trạng thái (phát/tạm dừng/dừng, lời hiện tại, tua, tiến độ
  trong lời) là hàm thuần xuất từ `player.mjs`, có unit test; phần DOM chỉ gắn thanh điều khiển và gọi `speechSynthesis`. Tải module lỗi thì mở lời thoại như AC-1-8.
- Phần 2: tài liệu (bảng/biểu đồ/văn bản) render bằng HTML/SVG.
- Phần 3: điền chỗ trống hoặc đọc văn bản dài (email, thông báo, báo cáo).

## Tiêu chí chấp nhận

### Nội dung
- **AC-1-1** Có 5 trang level J4, J3, J2, J1, J1+; mỗi trang ghi đúng khoảng điểm (J1+ 600–800, J1 530–599, J2 420–529,
  J3 320–419, J4 200–319) và diễn giải mô tả năng lực chính thức, kèm nguồn; ghi rõ "level là mức mục tiêu, BJT dùng chung một đề".
- **AC-1-2** Mỗi trang level có ≥ 12 mục từ vựng/cách nói (chữ, cách đọc, nghĩa tiếng Việt, ví dụ) và ≥ 9 câu luyện,
  **mỗi trang level phủ đủ cả 9 dạng câu** (ít nhất 1 câu mỗi dạng, nên tự động phủ đủ 3 phần).
- **AC-1-3** Mỗi câu (ở trang level và thi thử) có đúng 4 lựa chọn, đúng 1 đáp án, giải thích tiếng Việt (vì sao đúng và vì sao các
  phương án khác sai). Mọi câu hỏi, mục từ vựng và câu thi thử có `author` và `review.status = "verified"` với đúng 2 reviewer
  khác nhau và khác `author`; build từ chối dữ liệu thiếu hoặc sai các trường này.
- **AC-1-4** Mọi sự kiện BJT hiển thị trên trang đến từ `facts.json` có `source` và `checked`; trang `/bjt-la-gi/` khớp nghiên cứu 01
  (80 câu; 25/25/30; ~45/~30/30 phút; IRT 0–800; không đậu/rớt; phần 1–2 không quay lại, phần 3 quay lại được; thi lại cách 3 tháng;
  phí trong Nhật 8.000 yên, Việt Nam 33 USD theo bảng phí 4/2026; bảng điểm đủ 6 level kể cả J5 0–199; các mốc 300/400/480 cho
  xuất nhập cảnh kèm lời nhắc kiểm tra ISA). Không hiển thị điều chưa xác minh (vd "âm thanh chỉ phát một lần").
- **AC-1-5** Trang `/chien-luoc/` tách mục "Hướng dẫn chính thức" và "Kinh nghiệm thí sinh (tham khảo)", mỗi ý có nguồn; không đưa con số giờ học.
  Lời khuyên "không bỏ trống câu" ghi rõ là **suy luận** (chưa thấy nguồn chính thức nói có/không trừ điểm); không khẳng định "không trừ điểm".
- **AC-1-6** `docs/content-review/<reviewer>.json` có kết quả cho mọi mục đã xuất bản từ **cả 2 reviewer** ghi trong `review.by`
  của mục đó, đều là `pass` **với `hash` trùng hash tính lại từ nội dung hiện tại** (test và build tự tính lại; lệch thì từ chối);
  `id` các mục không trùng nhau; mục nào bị một trong hai đánh `fail`/`unclear` thì không được xuất bản cho tới khi sửa và cả hai cùng cho qua
  (test đối chiếu dữ liệu với báo cáo).
- **AC-1-21** Mọi trang hiển thị dòng miễn trừ (do AI soạn; đã qua 2 lượt kiểm định AI độc lập, chưa qua giáo viên bản xứ; không phải
  đề chính thức; không liên quan tới 日本漢字能力検定協会) và liên kết báo lỗi tới GitHub Issues của repo.

### Tương tác
- **AC-1-7** Bài luyện: chọn đáp án → báo đúng/sai ngay (icon đúng/sai), hiện giải thích; cuối bài hiện số câu đúng, 0–3 sao (icon sao) và lời khen (icon cúp, không nhân vật); kết quả tốt nhất
  mỗi level lưu `localStorage` và hiện ở trang chủ; có chuỗi ngày học (streak). Lỗi `localStorage` (chế độ riêng tư) không làm hỏng trang.
- **AC-1-8** Câu nghe có nút "Nghe" dùng `speechSynthesis` giọng `ja-JP`; không có giọng tiếng Nhật thì báo và cho xem lời thoại.
  Lời thoại có trong HTML.
- **AC-1-9** `/thi-thu/` mô phỏng luật CBT đã xác minh: phần 1–2 đi tuần tự, không quay lại câu trước; phần 3 có đồng hồ đếm ngược,
  được quay lại sửa, hết giờ tự nộp. Thời gian phần 3 = số câu × 1 phút, ghi rõ là **tỉ lệ rút gọn từ 30 phút/30 câu**, không phải quy định.
  Câu nghe trong thi thử được nghe lại và xem lời thoại như bài luyện; trang **không** giới hạn số lần nghe và không nói đề thật chỉ phát một lần.
  Kết quả báo số câu đúng theo từng phần và nhắc rằng đây không phải điểm BJT. (AC này là chế độ **Thi nhanh**; chế độ giờ thật ở AC-1-22.)
- **AC-1-10** Nút bật/tắt furigana (ruby) cho câu hỏi, bật mặc định; lựa chọn được ghi nhớ.
- **AC-1-22** `/thi-thu/` có thêm chế độ **Thi giờ thật**: dùng mọi câu trong ngân hàng (các trang level), xếp theo thứ tự dạng câu
  chính thức rồi theo level J4→J1+; mỗi phần có đồng hồ đếm ngược riêng = số câu × tỉ lệ của đề thật
  (phần 1: 45 phút/25 câu = 1,8 phút/câu; phần 2: 30/25 = 1,2 phút/câu; phần 3: 30/30 = 1 phút/câu), ghi rõ đây là **tỉ lệ theo
  thời lượng thật, không phải quy định**, và phần 1–2 thật chạy theo âm thanh. Hết giờ một phần thì tự chuyển phần sau (câu chưa làm
  tính là chưa trả lời), hết phần 3 thì tự nộp. Luật quay lại như AC-1-9. Có thể bỏ qua câu. Trang cho biết số câu và tổng thời gian
  mỗi chế độ trước khi bắt đầu; có nút nộp sớm (hỏi xác nhận).
  **Thay bằng SPEC-5 (v19, người dùng đồng ý 2026-12-13; điều kiện cập nhật v23 theo SPEC-7 v19 mục 3):** khi build thường có ít nhất
  1 bộ đề 80 câu được phát hành (`releasableSets`: không `draft`, đủ 80 câu verified theo hash kể cả hình, và mẫu reviewer 3 mới nhất
  của đợt đạt ≥ 10 % số câu với lỗi ≤ 5 %), chế độ giờ thật dùng ngân hàng ở trên được bỏ (xem SPEC-5 AC-5-5, AC-5-7, AC-5-11);
  trước đó AC này vẫn áp dụng. (v19–v22 ghi "3 bộ `de-1..3` đủ 240 câu": đã thay ở v23, phát hành tính theo từng bộ.)
  Bản ghi lịch sử cũ của chế độ này vẫn hiện là "Thi giờ thật (ngân hàng cũ)".
- **AC-1-23** Mỗi lần thi thử xong (cả 2 chế độ, kể cả hết giờ) lưu vào `localStorage` một bản ghi
  `{ id, mode, startedAt, finishedAt, durationSec, timedOut, parts: [{ part, correct, answered, total }], correct, total }`; giữ 100 bản
  ghi mới nhất. `/lich-su/` liệt kê mới nhất trước (ngày giờ, chế độ, đúng/tổng từng phần, thời gian làm), có nút **xoá từng lần** và
  **xoá toàn bộ** (chỉ xoá lịch sử thi thử; không đụng tiến độ level, streak, cài đặt furigana), cả hai hỏi xác nhận trước khi xoá; có trạng thái trống; nếu `localStorage` không dùng được thì báo không lưu được,
  trang không lỗi. Lịch sử không gửi đi đâu, chỉ nằm trên máy.
- **AC-1-24** Không dùng emoji hay ký tự biểu tượng làm icon/hình trong giao diện (HTML render sẵn, JS, `og.png`): icon giao diện,
  hình cảnh câu hỏi, banner, logo/favicon và ảnh chia sẻ đều là ảnh riêng của dự án (mục "Nguồn hình"); mỗi tên icon mà mã dùng
  có file ảnh tương ứng (build dừng nếu thiếu). Riêng **icon level là SVG vẽ trong mã** (v16, `level-art.mjs`): không phải file ảnh, không có dòng manifest,
  không chứa `<text>`, `<image>`, `<script>`, `<foreignObject>` hay liên kết ngoài (test). Icon trang trí có `alt=""` + `aria-hidden`, icon mang nghĩa có nhãn chữ (nút chỉ có biểu tượng thì `aria-label` + chú thích khi rê chuột/focus được tính là nhãn chữ). Mọi ảnh dùng trên trang có
  `width`/`height` (không nhảy bố cục); hình cảnh `loading="lazy"`. Câu hỏi dùng `scene.art` thuộc danh sách cố định; mọi mục đổi ảnh cảnh được
  2 reviewer duyệt lại theo AC-1-6. Mỗi ảnh trong `src/assets/img/` có dòng trong `tools/art/manifest.json` với `sha256` trùng file
  (test kiểm), `model`, `prompt`, ngày. Dung lượng: icon ≤ 40 KB, hình cảnh ≤ 220 KB, banner ≤ 260 KB; mỗi icon level SVG ≤ 4 KB.
  Mọi icon giao diện thuộc bộ v3 "Tranh 2D anime – nét Nhật" (v21, mục thiết kế): `prompt` trong manifest của từng icon chứa
  `flat 2D anime cel-shaded` (test kiểm); icon level SVG (v21) không có gradient (`<linearGradient>`/`<radialGradient>`), mọi nét viền
  dùng `#2e1065` (test kiểm, v22 làm rõ: mọi thuộc tính `stroke` có giá trị khác `none` trong SVG đều là `#2e1065`, có ≥ 1 nét viền, SVG không có `style=`); giao diện tối (v22) có đĩa nền
  sáng mờ kem trăng `#fef3c7` độ phủ 18–25 % sau `img.icon`, `.level-art` và `.level-hero-art::before` (test kiểm luật CSS, chỉ trong `@media screen` + `[data-theme="dark"]`; ảnh chụp nền tối do người dùng duyệt); người dùng duyệt bảng tổng hợp icon (ảnh chụp, cả icon giao diện và icon level, nền sáng và tối) trước khi chốt (theo dõi ở BL-6).
  Kiểm tự động: `dist/` không có ký tự `\p{Extended_Pictographic}` hay U+FE0F; mã giao diện (`src/lib/render`, `art.mjs`, `app.mjs`,
  `core.mjs`, `icons.mjs`, `player.mjs`, `level-art.mjs`, `player.css`, `home.css`, `mock.css`) không có ký tự biểu tượng ★ ☆ ✓ ✔ ✗ ✕ ✖ ⚠ ☎ ⏱ ⏭ ⏮ ⏯ ⏸ ⏹ ← → ▶ ▷ ◀ ◁ ‖ □ ■;
  `dist/` cũng không có ▶ ▷ ◀ ◁ ‖ □ ■ ⏮ ⏯ ⏸ ⏹ (biểu tượng trình phát phải vẽ bằng CSS). Mũi tên "→" trong **văn bản giải thích** của dữ liệu (nghĩa "suy ra") là chữ, không phải icon, nên được giữ.
  `og.png` 1200×630 chụp bằng Chrome headless từ trang `tools/og.html` (banner + chữ "Luyện thi BJT") do script sinh; test **sinh lại**
  `tools/og.html` rồi kiểm `sha256` **của `og.html`** khớp `tools/og.sha256` (đổi thiết kế mà chưa chụp lại thì test báo; ảnh chụp Chrome không
  tái tạo được từng byte nên không băm `og.png`) và `og.png` đúng 1200×630.
  Không có ký tự © trong `dist/`. Hình do AI tạo theo giấy phép nội dung CC BY 4.0 trong phạm vi dự án có quyền (ghi trong `LICENSE`,
  kèm ghi chú tạo bằng Cloudflare Workers AI / FLUX.2).
- **AC-1-25** Có đúng 5 nhân vật anime gốc (Hina, Sora, Rin, Kaito, Ouka) như mô tả ở phần thiết kế, khác nhau rõ (tóc, phụ kiện, màu áo)
  và giữ cùng thiết kế ở mọi hình cảnh (dựa trên ảnh mẫu đã chọn). Nhân vật **chỉ** xuất hiện trong hình cảnh hội thoại (mọi khoá `SCENE_KEYS`
  có ít nhất một nhân vật); thẻ level, trang chủ, trang level, 404, lịch sử, lời khen và `og.png` không dùng ảnh nhân vật. Không có tên,
  nhân vật, hình slime hay ký hiệu của tác phẩm có sẵn; trang và prompt không nhắc tên tác phẩm khác. Hình cảnh có `alt` tả đúng hình (ai, làm gì, số người).

- **AC-1-28** Trang chủ theo thiết kế đã duyệt: banner ảnh nền tím (Phú Sĩ, trăng, chùa tháp) phủ toàn chiều ngang và **cao tối thiểu một màn hình** (v15: `min-height: 100vh`, ghi đè bằng `100svh`
  ở trình duyệt hỗ trợ để thanh công cụ trình duyệt điện thoại không làm banner nhảy; nội dung dài hơn thì banner cao theo nội dung; kiểm ở 9 cỡ: chiều cao banner ≥ chiều cao khung nhìn); `h1` "Luyện thi BJT",
  đoạn giới thiệu trả lời trực tiếp "trang này là gì", nút "Bắt đầu luyện" (tới thẻ level) và "Thi thử tính giờ" (tới `/thi-thu/`), menu trên banner;
  chữ trên banner đạt tương phản AA với vùng ảnh phía sau (kiểm bằng ảnh chụp + đo màu điểm ảnh sau lớp phủ); không có chấm trượt ảnh.
  Ngay dưới là 5 thẻ level với icon level SVG (đồ học tập nhiều dần, v16), màu level, khoảng điểm từ `facts.json` và tiến độ. Ảnh banner tải ưu tiên (`fetchpriority="high"`),
  có `width`/`height`; trên điện thoại bố cục chữ trong banner thu gọn (banner vẫn ≥ một màn hình), chữ không đè lên chùa tháp.
  Thẻ level nằm hẳn dưới banner ở mọi cỡ (v15; kiểm trên trình duyệt: mép trên thẻ level đầu tiên ≥ mép dưới banner ở 9 cỡ), mỗi thẻ có nhãn chặng (Nhập môn/Cơ bản/Trung cấp/Nâng cao/Tinh thông — v16),
  thanh tiến độ mảnh + chữ tiến độ và "Luyện ngay" (≤ 760 px: hàng gọn, không thanh, không chữ "Luyện ngay", cả hàng là liên kết); cả thẻ là một liên kết có tên đọc được (level + khoảng điểm). Thẻ trên trang chủ không có câu mô tả năng lực chính thức; từ v17 có một dòng `cardLine` (chủ đề luyện của level) và số câu hỏi, số từ vựng thật của level (AC-1-35).
  Biểu đồ thang điểm 0–800 (6 hàng, đúng khoảng của `facts.json`) có ở câu FAQ về điểm và ở mục "Thang điểm và level" (test kiểm vị trí/độ rộng từng thanh).
  Câu FAQ cấu trúc đề có 2 biểu đồ tròn (tỉ lệ cung đúng 25/25/30 câu); câu FAQ quay lại sửa đáp án có 3 thẻ con (phần 1–2 đỏ/khoá, phần 3 xanh/dấu tích, có giải thích); chữ trả lời FAQ giữ nguyên
  (trên trang chủ các câu FAQ thu gọn, biểu đồ nằm trong câu trả lời khi mở — v16).
  Mục "BJT trong 30 giây" có 4 khối số liệu HTML/CSS (v16, bố cục lưới khối v17 theo AC-1-35; số câu từng phần, phút từng phần, khoảng điểm 6 level, phần được quay lại khớp `facts.json`; test kiểm);
  banner có nhãn nhỏ, 3 điểm nổi bật và nút xuống `#levels` (> 560 px; ≤ 560 px ẩn theo AC-1-33); thẻ level 5 cột đều ≥ 1081 px, 3 + 2 ở 761–1080 px, một hàng ngang gọn ≤ 760 px, không phần tử nào tràn khỏi thẻ ở mọi cỡ (kiểm trên trình duyệt);
  mũi tên liên kết là chevron CSS.

- **AC-1-35** Trang chủ lấp đầy từng màn (v17, theo bản thiết kế đã duyệt; giữ mọi điều của AC-1-33 trừ chỗ ghi ở đây):
  - `#levels`: hàng đầu 2 cột ≥ 1081 px (trái: nhãn, `h2`, câu dẫn; phải: thẻ "Thang điểm BJT" có thanh 6 ô theo đúng tỉ lệ khoảng điểm `facts.json` và câu "Level trên trang là mức mục tiêu để luyện, không phải điểm ước lượng");
    dải 5 nhãn "Chặng 1" … "Chặng 5" nối bằng một đường kẻ CSS nằm trên hàng thẻ (trang trí, `aria-hidden`; không dùng ký tự mũi tên, AC-1-24); 5 thẻ cùng chiều cao, mép trên thẳng hàng (không so le); mỗi thẻ giữ icon level SVG, nhãn chặng, tên level, khoảng điểm, thêm dòng `cardLine` và 2 nhãn "N câu hỏi" / "M từ vựng" đếm từ dữ liệu level; thanh tiến độ, chữ tiến độ, "Luyện ngay" như AC-1-28.
  - `#quick`: hàng đầu có 2 nút "BJT là gì" và "Chiến lược làm bài" cạnh tiêu đề (≥ 1081 px); lưới khối: khối lớn "80 câu" với 3 đoạn tỉ lệ đúng số câu từng phần, tên phần, số câu và 3 dạng câu tiếng Nhật của phần (từ `facts.structure`);
    khối "Quay lại sửa?"; khối "~2 giờ" với dòng thời gian tỉ lệ đúng số phút từng phần; khối "0–800" với thanh 6 ô tỉ lệ đúng khoảng điểm và các mốc số đặt đúng vị trí điểm dưới ranh giới ô (mốc lệch so với ranh giới ≤ 1 px, kiểm trên trình duyệt).
  - `#mock`: 3 thẻ bộ đề (theo SPEC-5: tên, thanh 3 phần, "80 câu", phút từng phần, nút vào bộ đề) + thẻ "Thi nhanh" (tới `/thi-thu/`), rồi hàng 3 điểm (đồng hồ riêng từng phần, kết quả theo từng phần, lưu lịch sử trên máy — có liên kết lịch sử); chuỗi ngày học như AC-1-33.
    Thẻ bộ đề là 3 bộ đầu (Đề 1–3; SPEC-7 có tới 30 bộ, danh sách đầy đủ ở `/thi-thu/`). Bộ đề chưa phát hành: thẻ vẫn có tên "Đề n", thanh 3 phần
    (trang trí), "80 câu", phút từng phần, và nhãn "Sắp phát hành" ở chỗ nút; không có liên kết, không có trang `/thi-thu/de-n/` (SPEC-5 AC-5-5).
    Không còn dòng "Sắp có" riêng.
  - `#faq`: 2 cột ≥ 1081 px (trái: nhãn "Hỏi nhanh", `h2`, câu dẫn, nút "Xem tất cả câu hỏi"; phải: 4 câu `<details>`, câu đầu mở sẵn); JSON-LD `FAQPage` vẫn trùng chữ.
  - Ở 1280×800 và 1440×900: mỗi mục `#levels`…`#faq` có **khối nội dung** cao ≥ 70 % chiều cao khung nhìn trừ header (đo trên trình duyệt), không phần tử nào tràn khỏi thẻ.
    Khối nội dung = hình chữ nhật bao từ mép trên phần tử đầu tiên (nhãn nhỏ) tới mép dưới phần tử cuối cùng của khung `.wrap` trong mục (`getBoundingClientRect`),
    không tính padding của mục; độ lấp = chiều cao khối / (`innerHeight` − chiều cao header).
  - Màn nhỏ (v18, cột cụ thể): `#levels` 761–1080 px thẻ 3 + 2, thẻ thang điểm xuống dưới câu dẫn; ≤ 760 px mỗi thẻ một hàng như AC-1-33
    (icon, chặng, tên, điểm, tiến độ; `cardLine` và nhãn số câu/từ vựng ẩn khỏi mắt, vẫn đọc được).
    `#quick` 561–1080 px lưới 2 cột (khối "80 câu" chiếm cả hàng), 2 nút xuống dưới tiêu đề; ≤ 560 px lưới 2 × 2 gọn như AC-1-33.
    `#mock` 561–1080 px lưới 2 cột (3 thẻ bộ đề + thẻ Thi nhanh thành 2 × 2), hàng 3 điểm thành một cột; ≤ 560 px mọi thẻ xếp dọc.
    `#faq` < 1081 px một cột (nhãn, tiêu đề, câu dẫn, nút trên; 4 câu dưới). Dải chặng ẩn ≤ 760 px. Giao diện tối và sáng đều đạt tương phản AA cho chữ mới.
  - Ngân sách AC-1-18 của trang chủ vẫn đạt. Ước lượng (v18): hiện 61 197 / 61 440 byte (còn 243 byte); CSS mới của 4 mục + footer khoảng +5 KB (đã minify, đúng cách đo AC-1-18),
    bỏ CSS v16 không còn dùng (thẻ số liệu bằng nhau, dải thi thử 2 thẻ, hàng "Sắp có", footer cũ) khoảng −3 KB. Ròng ~+2 KB nên **phương án dự phòng** gần như chắc phải dùng:
    tách phần JS của `app.mjs` không chạy ở trang chủ (màn làm bài thi thử, trang lịch sử) thành module chỉ các trang đó tải (`import()` như `player.mjs`),
    để trang chủ không tính phần đó; không bỏ tính năng nào của trang chủ để vừa ngân sách.
  - Footer chung mọi trang (người dùng: "Phần footer trông khá kì"; bản vẽ "Footer chung mọi trang"): nằm trong khung `.wrap`, 3 cột ≥ 861 px (trái: tên trang + "Lưu ý" giới hạn ~60 ký tự/dòng;
    giữa: tiêu đề nhỏ "Góp ý & thông tin" + 3 liên kết xếp dọc Báo lỗi / Quyền riêng tư & miễn trừ / llms.txt, mỗi liên kết một icon cùng cỡ, chữ và icon cùng hàng; phải: "Phiên bản" + liên kết nhật ký thay đổi + ngày cập nhật),
    dải dưới cùng "Mã nguồn MIT · Nội dung và hình CC BY 4.0"; ≤ 860 px xếp một cột.
    (v18) Cạnh tên trang có icon GitHub (SVG trong mã cùng bộ icon, không ảnh, không emoji) là liên kết tới `site.repo` (mở repo), `aria-label`
    "Mã nguồn BJT-Learn trên GitHub", `rel="noopener"`, vùng bấm ≥ 44 × 44 px. URL là `https://github.com/${site.repo}`, mở cùng thẻ (như các liên kết GitHub khác của footer). Không còn dấu "·" ngăn liên kết; vùng bấm mỗi liên kết ≥ 44 px; chữ đạt AA ở sáng/tối; nội dung chữ lưu ý giữ nguyên (AC-1-21).
  Test: build (dải chặng 5 nhãn; thẻ level có `cardLine` và số câu/số từ khớp dữ liệu; khối 80 câu có 3 đoạn đúng tỉ lệ; mốc thang điểm có `left` đúng `min/800`; 3 thẻ bộ đề + thẻ Thi nhanh, bộ chưa phát hành không có `href` và có "Sắp phát hành"; FAQ câu đầu `open`, 3 câu sau không; nhãn "Hỏi nhanh";
  footer có liên kết GitHub tới `site.repo` với `aria-label`; không ký tự mũi tên; ngân sách);
  schema (`cardLine` bắt buộc, 10–80 ký tự; chữ Nhật trong `cardLine` chỉ là thuật ngữ đã có trong `focus` của level — reviewer code gate đối chiếu, không có luật máy); trình duyệt thật: 1440×900, 1280×800 (độ lấp ≥ 70 %, thẻ level cùng mép trên ± 1 px, mốc thang điểm khớp ranh giới ô), 9 cỡ AC-1-17 sáng/tối không tràn, ảnh chụp từng mục cạnh bản vẽ, 0 lỗi console.

- **AC-1-29** Bật/tắt furigana không làm nhảy bố cục: chữ furigana luôn giữ chỗ (ẩn bằng `visibility`, không `display:none`), dòng chữ tiếng Nhật có
  chiều cao cố định đủ cho furigana; nút bật/tắt có độ rộng cố định cho cả hai nhãn. Kiểm trên trình duyệt: đo vị trí và kích thước các khối câu hỏi
  trước/sau khi bấm, lệch ≤ 1 px.

- **AC-1-30** Header dính khi cuộn (v14): trên mọi loại trang (chủ, BJT là gì, chiến lược, level, thi thử, lịch sử, quyền riêng tư, 404) ở đủ 9 cỡ của AC-1-17,
  sau khi cuộn 1500 px (hoặc tới cuối nếu trang ngắn hơn) header vẫn ở `top: 0` trong khung nhìn; trang chủ chuyển nền đặc khi cuộn
  khỏi đầu trang và chữ header đạt tương phản AA trên nền đó; thanh điểm/đồng hồ dính không bị header (và dải chọn level khi nó dính) che; header trên điện thoại
  (≤ 720 px) cao không quá 120 px, ở 844×390 không quá 72 px (một hàng); không JS thì trang vẫn đọc được (header trang chủ nằm yên trên banner). Kiểm trên trình duyệt.
- **AC-1-31** Giao diện sáng/tối (v14): nút đổi giao diện trên mọi trang (chỉ biểu tượng, 44 × 44 px, `aria-label` cố định + `aria-pressed`, chú thích hiện khi rê chuột/focus); mặc định theo `prefers-color-scheme`;
  lựa chọn lưu ở `localStorage` `bjt-learn:theme` (`light`|`dark`), áp dụng bằng script trong `<head>` trước stylesheet; lỗi `localStorage` không làm hỏng trang.
  Mọi màu trắng/nền của `style.css`, `home.css` và `player.css` (v15) ngoài khối biến dùng `var(--…)` (test: bỏ các khối `:root…{…}` rồi không còn `#fff`, `#ffffff` hay `white` nào, không ngoại lệ —
  chữ trên nền màu dùng `--on-accent`); `:root` khai báo `color-scheme: light`, khối tối `color-scheme: dark`, khối tối chỉ áp dụng trên màn hình (`@media screen`, in ra luôn sáng);
  không có lớp `app-ready` (JS tắt hoặc `app.mjs` lỗi) thì nút giao diện ẩn và header trang chủ không cố định;
  ở giao diện tối mọi chữ nội dung, tên level, đúng/sai, thẻ số liệu và dải thi thử đạt tương phản AA (đo bằng script trên trình duyệt ở trang chủ, trang level, thi thử, lịch sử);
  trang quyền riêng tư liệt kê khoá `bjt-learn:theme` (AC-1-27).

- **AC-1-32** Trình phát lời thoại (v15): bấm "Nghe" hiện thanh điều khiển (Phát/Tạm dừng, Dừng, Lời trước, Lời sau, thanh kéo N nấc + "Lời k/N", tốc độ 0,7–1,2×);
  tạm dừng rồi phát tiếp đọc lại từ đầu lời đang dở; dừng về lời 1; kéo/bấm lời trước/sau khi đang phát thì đọc từ đầu lời đó (khi dừng/tạm dừng chỉ dời vị trí); lỗi đọc thật thì huỷ phần còn lại và mở lời thoại;
  chọn đáp án trong thi thử không làm dừng; hết bài bấm phát đọc lại từ đầu; đổi tốc độ đọc lại lời đang dở; sự kiện của lượt đọc đã huỷ bị bỏ qua (không nhảy lời);
  chờ `voiceschanged` (tối đa 1,5 giây) trước khi kết luận không có giọng;
  lời đang đọc tô sáng trong lời thoại; chỉ một câu hỏi phát một lúc; chuyển câu hỏi/hết giờ phần/nộp bài/làm lại thi thử thì dừng (chọn đáp án không dừng); nút và vùng bấm thanh kéo ≥ 44 px, nút chỉ biểu tượng CSS có `aria-label` + chú thích, thanh kéo có `aria-valuetext`; danh sách giọng có giọng nhưng không có `ja-JP` (hoặc trình duyệt không có `speechSynthesis`) thì không hiện thanh, hành vi như AC-1-8; danh sách vẫn rỗng sau khi chờ thì vẫn hiện thanh và thử đọc (lỗi thì như AC-1-8).
  Test: hàm thuần trạng thái trình phát (phát, tạm dừng, phát tiếp, dừng, tua, lời sau ở cuối, tiến độ trong lời, hết bài, phát lại sau hết bài, đổi tốc độ, bỏ qua sự kiện của lượt đã huỷ, lỗi thật thì tạm dừng) trong `core.test.mjs`; HTML không chứa ký tự biểu tượng (AC-1-24);
  trình duyệt thật: thao tác đủ các nút, bàn phím, giả lập không có giọng, hai câu hỏi phát lần lượt, chuyển câu trong thi thử, chọn đáp án không làm dừng, làm lại thi thử thì dừng, giả lập lỗi đọc (thông báo giữ nguyên, phần còn lại huỷ), danh sách giọng rỗng vẫn hiện thanh và thử đọc,
  bản in ẩn thanh (test CSS), thanh mở ở 320 px và 844×390 không tràn, không lỗi console.

- **AC-1-33** Trang chủ landing page (v16, theo bản thiết kế đã duyệt): đúng 5 mục theo thứ tự banner, `#levels`, `#quick`, `#mock`, `#faq`, mỗi mục có tiêu đề `h2` hiện (trừ banner có `h1`);
  mục 2–5 có nhãn nhỏ ("Bước 1", "Hiểu kỳ thi", "Bước 2", "Hỏi nhanh" — nhãn mục 5 từ v17); thẻ level không có câu mô tả năng lực, có thanh tiến độ mảnh; ghi chú IRT một câu; nguồn của mục 2–3 nằm trong `<details>` "Nguồn"
  (đủ liên kết và ngày như cũ); mục 3 là 4 thẻ số liệu, không có canvas; mục 4 có thẻ bộ đề, thẻ Thi nhanh và liên kết lịch sử (bố cục v17, AC-1-35);
  FAQ trang chủ 4 câu `<details>`, câu đầu mở sẵn, 3 câu sau đóng (v17), JSON-LD `FAQPage` trùng chữ, có liên kết "Xem tất cả câu hỏi"; chuỗi ngày học ở mục thi thử.
  Rộng ≥ 1081 px và cao ≥ 700 px: `scroll-snap-type: y mandatory`, mỗi mục ≥ một màn hình; đi xuống vào mục kế tiếp (bánh xe, Page Down) hoặc bấm chấm thì mép trên mục = 0 ± 2 px;
  đi lên vào mục vừa khung nhìn thì mép trên = 0 ± 2 px, vào mục cao hơn khung nhìn thì mép dưới mục = đáy khung nhìn ± 2 px; mục cao hơn màn hình cuộn tự do bên trong rồi mới khớp mục sau; tiêu đề mục không bị header che; dải chấm 5 liên kết, vùng bấm 44 × 44 px, có `aria-label`,
  chấm của mục đang xem có `aria-current="true"`; mở cả 4 câu FAQ vẫn đọc và cuộn tới footer được.
  Màn nhỏ (320×640, 360×740, 390×844, 768×1024, 844×390, 1024×600, 1024×768): không snap, không dải chấm, không tràn ngang, các mục cao theo nội dung.
  ≤ 560 px: thẻ số liệu lưới 2 × 2 gọn, banner không có điểm nổi bật và nút xuống, mục thi thử xếp thẻ dọc (v17, AC-1-35).
  Bỏ `app-ready` thì snap vẫn chạy, chấm vẫn là liên kết. In (có JS): mọi `<details>` nguồn/FAQ mở khi in và trở lại như trước sau khi in. Ngân sách AC-1-18 vẫn đạt.
  Test: build (5 mục đúng id/thứ tự, nhãn nhỏ, thẻ không có `level-ability`, `<details>` nguồn và FAQ, 4 thẻ số liệu khớp `facts.json`, không còn `info30`/`infographic.mjs`,
  dải chấm 5 liên kết, CSS snap nằm trong `@media (min-width: 1081px) and (min-height: 700px)`, FAQ JSON-LD trùng chữ, `app.mjs` có xử lý `beforeprint`/`afterprint`);
  trình duyệt thật: 1280×800 và 1440×900 (mép mục sau từng bước cuộn xuống/lên giữa các mục kề và sau bấm chấm, mục FAQ mở hết cuộn tự do tới footer, `aria-current`),
  `prefers-reduced-motion` thì không cuộn mượt,
  9 cỡ AC-1-17 + 1024×600 × sáng/tối (header không che tiêu đề mục, tràn ngang, phần tử tràn khỏi thẻ), giả lập in bằng phát sự kiện `beforeprint`/`afterprint` (nguồn và FAQ mở rồi trở lại),
  ảnh chụp từng mục ở 1280×800 và 390×844 đặt cạnh bản vẽ, 0 lỗi console.

- **AC-1-34** Màn thi thử khi đang làm bài (v16, theo bản thiết kế đã duyệt): thanh trạng thái nền tím đậm dính dưới header (không bị header che, AC-1-30) có
  chế độ + phần, "Câu k / N" của phần, dải vạch tiến độ đúng số câu của phần (vạch câu đang làm khác vạch đã qua/chưa tới cả về độ sáng), đồng hồ chip vàng `role="timer"`
  (chỉ khi phần có giờ) và nút "Nộp bài"; ≥ 1000 px câu có hình cảnh xếp 2 cột (hình + trình phát + lời thoại bên trái, câu hỏi + phương án bên phải), câu nghe kèm tài liệu đọc và câu chỉ chữ một cột (tài liệu trước câu hỏi);
  phương án dạng thẻ (vòng số, viền 2 px, cao ≥ 56 px), phương án đã chọn khác rõ (nền, viền, vòng số đặc); phần 1–2 không có nút "Câu trước" hiện ra và có ghi chú
  "Phần k không quay lại câu trước", phần 3 có nút "Câu trước"; < 720 px hàng nút điều hướng dính đáy màn hình và không che phương án cuối (trang chừa khoảng dưới bằng chiều cao hàng nút). Luật làm bài, đồng hồ, chấm điểm, trình phát giữ nguyên (AC-1-9, 1-22, 1-32).
  Test: build (thanh trạng thái có chỗ cho dải vạch, đồng hồ `role="timer"`, CSS 2 cột nằm trong `@media (min-width: 1000px)`, hàng nút dính trong `@media (max-width: 719px)`),
  hàm thuần tạo trạng thái từng vạch (`partTicks`) trong `core.test.mjs`; trình duyệt thật: 1440×900, 1024×768, 390×844, 844×390 × sáng/tối, câu nghe và câu đọc,
  chọn phương án, chuyển câu, phần 1–2 không thấy "Câu trước" và thấy ghi chú, phần 3 thấy "Câu trước", hết giờ phần (đồng hồ giả lập), không tràn ngang, phương án cuối không bị hàng nút che, ảnh chụp đặt cạnh bản vẽ, 0 lỗi console.

- **AC-1-26** Dự án có số phiên bản theo SemVer ở `package.json` (`version`) và `CHANGELOG.md` theo mẫu Keep a Changelog
  (mục mới nhất trước; mỗi bản có ngày `YYYY-MM-DD` và nhóm Added/Changed/Fixed/Removed). Bản phát hành đầu tiên là `1.0.0`, liệt kê đủ các
  chức năng của spec này. Chân trang mọi trang hiện "Phiên bản X.Y.Z" (lấy từ `package.json` khi build, không gõ tay) và liên kết tới
  `CHANGELOG.md` trên GitHub; `llms.txt` ghi phiên bản. README nói cách tăng phiên bản (MAJOR/MINOR/PATCH) và cập nhật changelog.
  Test: phiên bản ở chân trang = `package.json`, `CHANGELOG.md` có mục đúng phiên bản đó với ngày hợp lệ.

- **AC-1-27** Trang `/quyen-rieng-tu/` "Quyền riêng tư & miễn trừ trách nhiệm", có link ở chân trang mọi trang, ghi đúng sự thật về cách trang hoạt động:
  (a) trang không có tài khoản, máy chủ hay cơ sở dữ liệu của BJT-Learn; không gửi dữ liệu người học đi đâu; không dùng cookie, công cụ
  thống kê hay quảng cáo; (b) liệt kê đủ các mục lưu trong `localStorage` của trình duyệt (cài đặt furigana, giao diện sáng/tối, chuỗi ngày học, kết quả tốt nhất
  từng level, lịch sử thi thử), chỉ nằm trên máy người dùng, xoá được ở `/lich-su/` (lịch sử) hoặc bằng cách xoá dữ liệu trang trong trình duyệt;
  (c) nhà cung cấp hosting (GitHub Pages) có thể ghi nhật ký truy cập kỹ thuật (vd địa chỉ IP) theo chính sách riêng của họ, kèm link chính sách đó;
  giọng đọc dùng `speechSynthesis` của trình duyệt (một số trình duyệt có thể xử lý giọng qua dịch vụ của hãng); liên kết ngoài (nguồn, GitHub) theo
  chính sách của trang đó; (d) miễn trừ: câu hỏi, từ vựng và giải thích **do AI soạn và tổng hợp**, đã qua 2 lượt kiểm định AI độc lập nhưng chưa qua
  giáo viên bản xứ, có thể còn sai sót; chỉ để tham khảo ôn luyện; BJT-Learn không chịu trách nhiệm về kết quả thi hay quyết định dựa trên nội dung;
  thông tin thi (phí, lịch, quy định, mốc xuất nhập cảnh) phải đối chiếu trang chính thức; không liên quan tới 日本漢字能力検定協会; (e) ngày cập nhật
  chính sách và cách liên hệ/báo lỗi (GitHub Issues). Dòng miễn trừ ở chân trang (AC-1-21) đổi thành "Nội dung do AI soạn…" cho khớp.
  Trang có trong sitemap. Test: trang tồn tại, có đủ các ý (a)–(e), link chân trang, và mọi khoá `localStorage` mà `app.mjs` dùng đều được liệt kê.

### Build, SEO, GEO, triển khai
- **AC-1-11** `node build.mjs` không cần cài gói, tạo `dist/` với mọi trang ở trên, HTML render sẵn (bài và câu hỏi đọc được không cần JS).
- **AC-1-12** Mỗi trang: `<title>` và `meta description` riêng, canonical tuyệt đối, `html lang="vi"`, Open Graph + Twitter card
  (ảnh PNG 1200×630), đúng một `h1`, đoạn mở đầu trả lời trực tiếp câu hỏi chính của trang.
- **AC-1-13** JSON-LD hợp lệ: `WebSite` (trang chủ), `BreadcrumbList` (trang con), `Course` (trang level), `Quiz` (trang có bài luyện),
  `FAQPage` (trang có FAQ, nội dung trùng FAQ hiển thị). Kiểm bằng `JSON.parse` từng khối, có `@context` schema.org, đúng `@type`
  và các thuộc tính bắt buộc của từng loại (vd `Course.name/description/provider`, `FAQPage.mainEntity[].acceptedAnswer.text`).
- **AC-1-14** `sitemap.xml` liệt kê mọi trang nội dung (URL tuyệt đối, `lastmod`; `/lich-su/` và 404 là `noindex` nên không có); `robots.txt` cho phép mọi crawler kể cả GPTBot, ClaudeBot,
  PerplexityBot, Google-Extended và trỏ tới sitemap; `llms.txt` (tóm tắt + liên kết) và `llms-full.txt` (kiến thức dạng văn bản có nguồn).
- **AC-1-15** `SITE_URL` có đường dẫn con thì mọi liên kết nội bộ, CSS/JS, canonical, sitemap, llms.txt đều đúng đường dẫn con.
- **AC-1-16** Workflow GitHub Actions chạy test, build và triển khai GitHub Pages (không cần khoá Cloudflare); README hướng dẫn GitHub Pages, Cloudflare Pages
  và cách tạo ảnh (`.env`, `gen-art.mjs`, hạn mức Free);
  repo có `.gitignore` (bỏ `dist/`, file sinh ra, `.env`, file hệ điều hành/editor), `README.md` và `LICENSE` (mã MIT, nội dung CC BY 4.0).

### Giao diện, chất lượng
- **AC-1-17** Responsive cho mọi cỡ màn hình phổ biến (yêu cầu người dùng, v9): kiểm ở **320, 360, 390, 768, 1024, 1280, 1920, 2560 px** chiều
  ngang và **điện thoại xoay ngang 844×390**: không tràn ngang (`scrollWidth` ≤ `clientWidth`), không chữ/nút bị che hay cắt, nội dung không
  kéo dài quá ~75 ký tự/dòng ở màn rộng (khung giới hạn bề ngang, banner vẫn phủ hết), màn thấp không khoá cuộn; cỡ chữ dùng `rem`, không theo `vh`.
  Chữ nội dung ≥ 16 px; mỗi level một màu và một icon; nút ≥ 44 px; tương phản chữ WCAG AA; điều khiển dùng được bằng bàn phím;
  tôn trọng `prefers-reduced-motion`; ảnh không làm tràn ngang.
- **AC-1-18** Không dùng font/thư viện ngoài; CSS + JS mỗi trang < 60 KB chưa nén gzip (ảnh tính riêng theo AC-1-24), tính cả module tải lười trang đó có thể dùng
  (`player.mjs` + `player.css` ở trang có câu nghe; `home.css` ở trang liên kết nó — v15; `mock.css` ở trang thi thử — v16, CSS màn làm bài AC-1-34; `infographic.mjs` bỏ ở v16). CSS riêng của trang chủ
  và "BJT là gì" (banner, thẻ level, biểu đồ, thẻ con, thẻ số liệu) tách sang `home.css`, chỉ trang có các khối đó mới liên kết; trang không liên kết `home.css`
  không được dùng lớp nào của nó (test);
  khi build, CSS/JS được thu gọn an toàn (`src/lib/minify.mjs`: bỏ chú thích và khoảng trắng đầu dòng, không đổi mã; test so khoá export và kết quả hàm của
  `core.mjs` trước/sau khi thu gọn); không lỗi console khi tải trang và làm bài.
- **AC-1-19** Có unit test cho `src/lib/` (schema, url, seo, html, render) và test kiểm `dist/` sau build; tất cả chạy bằng `node --test`.
- **AC-1-20** Logic tương tác (chấm câu, tính sao, streak, đồng hồ thi thử, thời gian từng phần chế độ giờ thật, luật quay lại, bản ghi/xoá
  lịch sử, lưu trữ chịu lỗi) nằm trong module thuần
  `src/assets/js/core.mjs` có unit test `node --test`; phần gắn DOM tách riêng.

### Cách kiểm chứng
- Kiểm bằng `node --test`: AC-1-1 → 1-6, 1-11 → 1-15, 1-19, 1-20, 1-21; phần logic của AC-1-22, 1-23 (thời gian từng phần, thứ tự câu,
  bản ghi, giới hạn 100, xoá); AC-1-26 (phiên bản, changelog); AC-1-27 (trang quyền riêng tư đủ ý, khoá localStorage khớp); AC-1-24, 1-25 (quét emoji/ký tự biểu tượng như AC-1-24, mỗi icon/cảnh có file + dòng manifest khớp sha256 và trong giới hạn dung lượng,
  ảnh có width/height, ảnh nhân vật không có ngoài hình cảnh, không có tên tác phẩm khác, khoá `scene.art` hợp lệ, hash ảnh cảnh nằm trong hash mục,
  `og.html` sinh lại khớp `tools/og.sha256`, `og.png` 1200×630, không có ©); AC-1-28 phần HTML (h1, 2 nút, 5 thẻ level, ảnh có fetchpriority); AC-1-16 phần có workflow + mục README + `LICENSE` + `.gitignore` có `dist/` và `.env`;
  AC-1-18 phần dung lượng và quét `dist/` không có URL ngoài trong `<link>`, `<script>`, `@import`, `url()`; phần logic của AC-1-7 và 1-9.
  v12 (AC-1-28, AC-1-18): vị trí/độ rộng thanh thang điểm, tỉ lệ cung donut số câu, 3 thẻ quay lại, FAQ giữ nguyên chữ,
  `minifyCss`/`minifyJs` (giữ chuỗi có "//", `core.mjs` sau thu gọn cùng export và kết quả), ngân sách 60 KB.
  v15: ngân sách tính theo từng trang HTML gồm module tải lười trang đó dùng (`player.mjs` + `player.css` nếu có câu nghe, `home.css` nếu trang liên kết); quét ký tự biểu tượng cả `player.mjs`, `player.css`, `home.css`;
  trang không liên kết `home.css` không dùng lớp nào của nó.
  v14: hàm thuần chọn giao diện (`resolveTheme(saved, prefersDark)`), script `<head>` (trước stylesheet) và nút giao diện có trên mọi trang, `style.css` + `home.css` + `player.css` không gõ cứng màu trắng ngoài khối biến,
  có khối biến giao diện tối trong `@media screen` với `color-scheme: dark`, trang quyền riêng tư có `bjt-learn:theme`, ngân sách 60 KB vẫn đạt;
  nút giao diện không có chữ, có `aria-label` cố định + `aria-pressed` + chú thích; nút ẩn khi thiếu lớp `app-ready`.
  v21–v22: icon giao diện có `flat 2D anime cel-shaded` trong prompt manifest; icon level không gradient, mọi `stroke` khác `none` là `#2e1065`;
  SVG không có `style=`; luật đĩa nền: đủ 3 chỗ (`img.icon`, `.level-art`, `.level-hero-art::before`), mỗi luật nằm trong `@media screen` và có `[data-theme="dark"]`,
  phần trăm kem đọc từ `color-mix(in srgb, #fef3c7 N%` với 18 ≤ N ≤ 25; ngoài khối tối không luật nào của 3 bộ chọn đó chứa `#fef3c7` (giao diện sáng, bản in không đổi);
  luật không đặt `width`/`height`/`padding`/`margin`; ngân sách AC-1-18 vẫn đạt.
  v16: AC-1-33, AC-1-34 phần build/hàm thuần (xem từng AC); icon level SVG (5 icon khác nhau, không thẻ cấm, ≤ 4 KB, id không trùng trên trang, không còn PNG level); nhãn chặng mới.
  Test chỉ kiểm được *có* đoạn trả lời trực tiếp (AC-1-12) và mô tả năng lực (AC-1-1); *đúng nghĩa* do reviewer ở gate code đối chiếu với nghiên cứu 01.
- Kiểm sau triển khai (ghi bằng log tiến độ, không tính trong gate code): AC-1-16 lần chạy Actions đầu tiên thành công và URL Pages trả 200.
- Kiểm trên trình duyệt thật (khung xem trước của ứng dụng, có ảnh chụp và checklist ghi trong báo cáo test): AC-1-7 → 1-10
  (thao tác thật, giả lập lỗi `localStorage`, có/không có giọng `ja-JP`), AC-1-22 (hết giờ từng phần bằng đồng hồ giả lập),
  AC-1-23 (lưu, xem, xoá từng lần, xoá hết, `localStorage` bị chặn), AC-1-24, 1-25 (2 reviewer xem từng ảnh cảnh, đối chiếu mô tả/đáp án),
  AC-1-17 (đủ 9 cỡ màn hình ở trên trên mọi loại trang; đo `scrollWidth`; ảnh chụp; bàn phím; tương phản tính bằng script),
  AC-1-28 (ảnh chụp banner ở các cỡ, tương phản chữ trên ảnh; dấu "ệ" của tiêu đề hiển thị đúng; thẻ số liệu 4 cột / 2 cột / 2 × 2 gọn (≤ 560 px);
  thẻ level không có phần tử tràn khỏi thẻ ở 320–1920 px), AC-1-29 (đo khối trước/sau bật furigana), AC-1-18 (console không lỗi trên mọi trang),
  AC-1-32 (trình phát: các nút, thanh kéo, bàn phím, không giọng, chuyển câu hỏi),
  AC-1-30 (vị trí header sau khi cuộn ở các cỡ, thanh dính không bị che, nền đặc trang chủ), AC-1-31 (đổi giao diện, tải lại vẫn giữ, theo hệ điều hành khi chưa chọn,
  tương phản AA ở giao diện tối bằng script, ảnh chụp cả hai giao diện, chú thích khi rê chuột/focus, bỏ lớp `app-ready` thì nút ẩn và header trang chủ không cố định,
  xem bản in khi đang tối: bản in sáng),
  AC-1-33 (landing: vị trí từng mục sau cuộn bánh xe/Page Down/bấm chấm ở màn lớn, không snap ở màn nhỏ, FAQ mở hết vẫn tới footer, in mở nguồn/FAQ, ảnh chụp từng mục),
  AC-1-34 (màn thi thử: thanh trạng thái, 2 cột, thẻ phương án, hàng nút dính đáy, ảnh chụp các cỡ).

## Luồng chạy

```mermaid
flowchart TD
  subgraph Research["Nguồn"]
    K[kanken.or.jp, Pearson VUE] --> FACT[facts.json<br/>sự kiện + URL + ngày]
  end
  subgraph Art["Tạo ảnh (máy người làm site, không chạy khi build)"]
    ENV[.env: khoá Cloudflare<br/>không commit] --> GEN[gen-art.mjs<br/>Workers AI FLUX.2, 1 hình mỗi mục]
    REF[Ảnh mẫu 5 nhân vật] --> GEN
    GEN --> PICK{Người làm site xem<br/>đạt?}
    PICK -->|chưa đạt: sửa prompt, tạo lại| GEN
    PICK -->|đạt: pick| IMG[src/assets/img: cảnh, icon,<br/>banner + manifest.json]
  end
  subgraph Content["Soạn & kiểm định"]
    W[Soạn câu hỏi, từ vựng] --> RV{2 reviewer AI độc lập<br/>cả hai cho qua?}
    RV -->|một bên sai / không chắc| W
    RV -->|verified| LV[levels/*.json, mock.json]
  end
  subgraph Build["Build (máy dev / CI)"]
    FACT --> V[schema.mjs validate]
    LV --> V
    IMG -->|sha256 ảnh cảnh vào hash mục| V
    V -->|lỗi| X[Build dừng]
    V -->|hợp lệ| R[render/*.mjs + seo.mjs<br/>SITE_URL]
    IMG --> R
    PKG[package.json version<br/>CHANGELOG.md] --> R
    R --> P[dist/*.html render sẵn]
    R --> S[sitemap.xml, robots.txt,<br/>llms.txt, llms-full.txt]
    P --> T[node --test]
    S --> T
  end
  T -->|pass| D{Triển khai}
  D -->|GitHub Actions| GH[GitHub Pages]
  D -->|Cloudflare build| CF[Cloudflare Pages]
  subgraph Browser["Trình duyệt người học"]
    U[Trang level / thi thử] --> Q[Làm câu hỏi]
    Q -->|câu nghe| TTS[speechSynthesis ja-JP<br/>hoặc xem lời thoại]
    TTS --> PL[Trình phát: phát/tạm dừng/dừng<br/>tua theo lời, tốc độ]
    Q --> A[Báo đúng/sai + giải thích]
    A --> RS[Hết bài: số câu đúng, sao]
    RS --> LS[(localStorage)]
    LS --> H[Trang chủ: tiến độ, streak]
    U --> MM{Thi thử: chọn chế độ}
    MM -->|Thi nhanh| QK[Bộ câu chọn sẵn<br/>đồng hồ phần 3]
    MM -->|Thi giờ thật| TM[Toàn bộ ngân hàng<br/>đồng hồ từng phần]
    QK -->|nộp sớm có xác nhận / hết giờ phần 3 tự nộp| MR[Kết quả theo phần]
    TM -->|hết giờ phần → phần sau, hết phần 3 tự nộp| MR
    MR --> HS[(localStorage: lịch sử, tối đa 100)]
    HS --> HP["Trang /lich-su/: xem, xoá từng lần, xoá hết"]
    LS -.->|chỉ trên máy, không gửi đi| PV["Trang /quyen-rieng-tu/"]
    HD["Script trong head"] -->|bjt-learn:theme đã lưu?| TH{Có}
    TH -->|có| DT[data-theme = lựa chọn]
    TH -->|chưa| OS[prefers-color-scheme] --> DT
    DT --> CSS[Biến CSS sáng / tối]
    TG[Nút giao diện - biểu tượng] -->|bấm| DT
    TG --> LS
    SC[Cuộn trang] --> HDR[Header dính top 0<br/>trang chủ: nền đặc khi rời banner]
    SC --> SN{Trang chủ, màn ≥ 1081 × 700?}
    SN -->|có| SNAP[Dừng đúng đầu từng mục<br/>chấm mục đang xem]
    SN -->|không| FLOW[Cuộn tự do, mục cao theo nội dung]
    PR[In trang chủ] -->|beforeprint| OPEN[Mở mọi details nguồn và FAQ] -->|afterprint| CLOSE[Đóng lại các mục đã mở]
    MS[Thi thử: hiện câu] --> BAR[Thanh trạng thái: Câu k/N, vạch tiến độ, đồng hồ]
    MS --> WIDE{Màn ≥ 1000 px và câu có hình cảnh?}
    WIDE -->|có| TWO[2 cột: hình + trình phát / câu hỏi + phương án]
    WIDE -->|không: câu chỉ chữ, câu nghe kèm tài liệu, màn hẹp| ONE[1 cột; < 720 px hàng nút dính đáy]
  end
  GH --> U
  CF --> U
  BOT[Google / bot AI] --> P
  BOT --> S
```

## Rủi ro

- **Cuộn theo mục (v16)**: `mandatory` có thể làm khó cuộn khi mục dài hơn màn hình hoặc với bàn di chuột; giảm bằng điều kiện ≥ 1081 × 700, mục cao theo nội dung,
  kiểm "mở hết FAQ vẫn tới footer"; tìm trong trang (Ctrl+F) và liên kết `#id` vẫn hoạt động. Nếu người dùng thấy khó chịu thì đổi sang `proximity` (một dòng CSS).
- **Sai nội dung tiếng Nhật** (nghiêm trọng nhất): giảm bằng 2 reviewer độc lập từng mục, giải thích từng phương án, nút báo lỗi;
  vẫn khuyến nghị người bản xứ/giáo viên duyệt lại trước khi quảng bá rộng.
- Thông tin thi (phí, mốc xuất nhập cảnh) có thể đổi: mỗi sự kiện ghi ngày đối chiếu và nguồn, nhắc kiểm tra trang chính thức.
- Giọng đọc khác nhau theo máy, có máy không có giọng tiếng Nhật: có lời thoại thay thế; giọng máy không giống đề thật.
- Mô phỏng thiếu ảnh thật cho các dạng có ảnh/tranh (場面把握, 発言聴解, 総合聴解, 状況把握): ghi rõ đây là mô phỏng.
- Lượng câu MVP ít (9–12 câu/level, mỗi dạng ≥ 1 câu): cấu trúc JSON dễ bổ sung.
- Kiểm định bằng 2 reviewer AI vẫn chưa thay được giáo viên bản xứ: trang ghi rõ điều này và có nút báo lỗi.
- GitHub Pages trên gói Free cần repo public: người dùng đã đồng ý để public.
- Chế độ giờ thật chỉ có số câu bằng ngân hàng hiện tại (ít hơn 80 câu) và đồng hồ phần 1–2 là ước lượng (đề thật chạy theo âm thanh):
  trang ghi rõ; thêm câu vào level thì chế độ này tự dài thêm.
- Lịch sử chỉ nằm trên trình duyệt: xoá dữ liệu trình duyệt hoặc đổi máy là mất; trang ghi rõ.
- Ảnh AI có thể sai chi tiết (đếm sai người, nhầm tay, chép phụ kiện của nhân vật khác, chữ giả): mọi ảnh cảnh qua người làm site xem rồi
  2 reviewer nhìn ảnh thật; mô tả chữ sửa theo hình khi đáp án vẫn đúng duy nhất, còn lại tạo lại hình.
- Ảnh AI có thể bị chê "trông rất AI" (người dùng từng nêu): giữ một phong cách thống nhất, người dùng duyệt từng nhóm hình; tạo lại khi chưa ưng.
- Hạn mức Free 10.000 neurons/ngày: mỗi hình klein ~80–150 neurons, flux-2-dev ~1.500–2.000; script dừng cả lượt khi hết hạn mức.
- Quyền với ảnh do AI tạo chưa rõ ở mọi nước; FLUX.2 [dev] có giấy phép riêng cho trọng số mô hình. Trang phi thương mại, ghi rõ ảnh do AI tạo
  và giấy phép CC BY 4.0 "trong phạm vi dự án có quyền".
- **Thiết kế lại v16**: bản vẽ dùng font Google và màu nền sáng; code dùng chữ hệ thống nên chiều rộng chữ khác bản vẽ — kiểm tràn chữ trong thẻ ở mọi cỡ.
  (v17 bỏ dòng "Sắp có"; thẻ bộ đề theo SPEC-5/SPEC-7.)
- **Thiết kế lại v17 (trung bình)**: ngân sách trang chủ chỉ còn ~243 byte; ước lượng và phương án dự phòng ở AC-1-35. `cardLine` có thể lệch ý `focus`
  (trung bình): reviewer code gate đối chiếu từng câu. Đo độ lấp phụ thuộc chữ hệ thống (thấp): đo ở cả 2 cỡ, ghi số đo trong test gate.
  Bỏ infographic canvas làm mất bản vẽ đẹp ở trang chủ nhưng giảm JS và chữ đọc được trực tiếp; `bjt-la-gi` chưa từng dùng infographic.
- Trang nặng thêm vì ảnh: giới hạn dung lượng từng loại (AC-1-24), hình cảnh tải lười, icon nhỏ; AC-1-18 vẫn chỉ tính CSS + JS.
- Font tiêu đề khác nhau theo hệ điều hành (không tải font ngoài): chỉ dùng serif nghiêng phổ biến có dấu chồng tiếng Việt; không dùng font viết tay hệ thống (đặt sai dấu "ệ").
- Biểu đồ vẽ bằng CSS (`conic-gradient`, `color-mix`) cần trình duyệt mới (2023+); trình duyệt cũ vẫn đọc được chữ trả lời và bảng số liệu bên dưới.
- Trình phát dựa vào `speechSynthesis`: sự kiện `boundary` và danh sách giọng khác nhau theo trình duyệt; tiến độ trong lời chỉ là ước lượng, tua chỉ theo lời
  (nhãn "Lời k/N" cho người học biết thanh kéo đi theo lời).
- Header dính chiếm chỗ trên màn thấp (điện thoại xoay ngang): giữ header một hàng, menu cuộn ngang; đo chiều cao trong AC-1-30.
- Ngân sách CSS + JS 60 KB (AC-1-18; 1 KB = 1024 byte, tức 61 440 byte): sau v15 (tách `home.css`, trình phát tải lười) trang có câu nghe 52 992 byte, trang chủ 57 971 byte (đo trên bản build nháp); v17 trước khi làm: trang chủ 61 197 byte (xem AC-1-35). Thêm tính năng phải tách module/CSS theo trang; test dung lượng báo nếu vượt.
- BL-4 (đổi ngôn ngữ) sẽ cần thêm một nút trên header: header điện thoại phải còn chỗ (giới hạn chiều cao ở AC-1-30).
- Giao diện tối (v22): icon v3 có nét viền tím than `#2e1065`, gần như chìm trên nền tối; đĩa kem 22 % nâng tương phản nét viền lên khoảng 2:1,
  chưa tới 3:1 (WCAG 1.4.11) — chấp nhận vì icon luôn có nhãn chữ hoặc `aria-label` đi kèm (AC-1-24), mảng màu bên trong icon vẫn rõ, và người dùng
  duyệt ảnh chụp nền tối; nếu chưa ưng thì tăng độ phủ trong khoảng 18–25 % hoặc đổi màu đĩa. Hình cảnh được tạo cho nền sáng, người dùng xem ảnh chụp để duyệt.
- Ngân sách (v22): luật đĩa nền thêm khoảng 250–300 byte CSS (style.css, home.css); trang chủ còn khoảng 243 byte trước khi thêm, nên có thể vượt —
  nếu vượt thì rút gọn luật CSS khác của trang chủ hoặc dùng phương án dự phòng của AC-1-35 (chuyển lớp chỉ-trang-chủ sang home.css); không nới ngân sách.
- Bản quyền: "phong cách như" một anime chỉ được hiểu là phong cách chung của thể loại; nhân vật phải là thiết kế gốc (AC-1-25).

## Câu hỏi mở

- ~~Mức kiểm định~~ → đã chốt: 2 reviewer AI độc lập, cả hai cho qua mới xuất bản, có nhãn công khai (người dùng, 2026-12-13).
- ~~Hosting~~ → đã chốt: GitHub Pages, repo public (người dùng, 2026-12-13); Cloudflare Pages chỉ có hướng dẫn trong README.

- Giấy phép hình: mặc định CC BY 4.0 như nội dung (người khác được dùng lại, kể cả thương mại, nếu ghi nguồn); người dùng có thể đổi trước khi công khai.
- Tên miền riêng sau này? Hiện dùng `https://taitran12310.github.io/bjt-learn/` (đổi bằng `SITE_URL`).
- ~~Bản tiếng Anh~~ → người dùng muốn song ngữ Việt–Anh: làm ở task BL-4 (spec riêng) sau SPEC-1.
