# SPEC-8: Giai đoạn hình Đề 1–10 bằng Workers AI

- Trạng thái: Draft (v9 — sau vòng 4 còn 13 khoá trượt; người dùng được báo (sai) là cả 13 đã đủ 4 lần klein và Đề 8, 9 mỗi bộ 3 khoá vượt trần
  2 ảnh `flux-2-dev` — thực tế chỉ 5 khoá Đề 3–6 đủ 4 lần, 8 khoá Đề 8–10 mới 3 lần; người dùng chọn (2026-12-18) sửa cảnh rồi tạo lại: khoá trượt vì đồ vật hay bị vẽ chữ mà đáp án không cần được viết lại `scene.vi` + `p2`, đếm lại lần
  klein (mục 10, AC-8-13); v8 — lượt klein thứ 4 chạy bằng Workers AI `queue run`, 1 ảnh/khoá, người dùng chọn 2026-12-18; v7 — sau vòng 3 (prompt `p2`, 3 ứng viên/khoá) còn 23/108 khoá trượt, 9 khoá Đề 3–6 đã đủ 3 lần klein, Đề 3 và
  Đề 4 mỗi bộ 3 khoá vượt trần 2 ảnh `flux-2-dev`; người dùng chọn (2026-12-18) thêm một lượt klein thay vì nới trần: MAX_KLEIN = 4, lượt 4
  dùng `p2` viết lại theo lý do trượt và có câu khẳng định cho lỗi lặp (cổ tay áo, mặt máy/xe) (mục 10, AC-8-12); v5 — Đề 3–10 vòng 1 trượt 108/240; thí nghiệm mù 12 cảnh × 3 seed: prompt cũ đạt 8/36, prompt viết lại kiểu B đạt 29/36;
  người dùng chọn B (2026-12-18): khoá bị loại của Đề 3–10 dùng prompt `p2` khẳng định, gọi người bằng ngoại hình + vị trí, 3 seed mỗi lần
  tạo, người làm chọn trước 1 ảnh rồi mới đưa 2 reviewer (mục 10, AC-8-10, AC-8-11); v4 — Đề 2 vòng 1 trượt 14/30 (đồng hồ có số mà prompt không nhắc, chữ giả trên tường, thừa ống nghe): `BLANK_PROPS`
  thêm tường trơn, không đồng hồ/lịch/poster/biển nếu cảnh không nêu, mỗi điện thoại một ống nghe; v3 — trước khi tạo Đề 2–10: prompt cảnh Đề 2–10 thêm câu chung "đồ vật trống" (AC-8-9), vì chữ giả là nguyên nhân chính ảnh Đề 1
  bị loại vòng 1; v2 — theo lúc code: ảnh WebP thay file JPEG cũ cùng khoá; câu luyện giữ `alt` viết tay; khoá quá 3 lần klein tạo tay bằng
  `flux-2-dev`; AC-8-7 quét tệp được theo dõi, log commit và hàng đợi thay cho `dist/`; v1 — spec đầu)
- Task: BL-12
- Dựa trên: SPEC-7 (quyết định 2: hình làm sau cùng, bằng spec riêng; AC-7-6, AC-7-12; v12: `targetSets` = 10),
  SPEC-6 (hình cảnh, ảnh mẫu nhân vật, `isQuotaError`), SPEC-5 (mỗi câu một hình, phát hành bộ verified), SPEC-1 AC-1-6/AC-1-24 (duyệt theo hash gồm ảnh)

## Yêu cầu (lời người dùng)

> "dùng tạm cloudflare worker AI trước" (2026-12-15, trả lời câu hỏi chọn cách tạo hình: thuê GPU trên Vast hay hạn mức miễn phí Workers AI)

Hiểu là: giai đoạn hình của SPEC-7 chạy **trước** bằng hạn mức miễn phí Cloudflare Workers AI (không trả phí, không thuê GPU); "tạm" = cách
tạo hình có thể đổi sau (ví dụ thuê GPU cho các ảnh klein làm không đạt hoặc cho Đề 11–30), không phải quyết định cuối cho cả dự án.

## Hiện trạng

- Đề 1–10 xong chữ (SPEC-7 v12): 300 câu có hình, mỗi câu một khoá cảnh trong `MOCK_SCENES` (`scripts/art-prompts.mjs`; 304 khoá, 4 khoá
  `dmau-*` của đề mẫu nháp không thuộc phạm vi). `set-status` báo 10/10, `imageGate` cho sang giai đoạn hình.
- Câu luyện: 16/25 khoá `SCENES` đã có ảnh JPEG trong manifest; 9 khoá còn chờ (content test 16 đang TODO "chờ ảnh 9 khoá", BL-7).
- `scripts/gen-art.mjs scene` chỉ đọc `SCENES` (câu luyện), không đọc `MOCK_SCENES`; `pick` xuất JPEG; không có hàng đợi qua nhiều ngày.
- Hạn mức: gói Free 10 000 neurons/ngày, reset 0h UTC (7h sáng giờ VN); hết hạn mức trả lỗi 4006 hoặc 429 (`isQuotaError` đã nhận).
  klein-4b khoảng 26 neurons mỗi ô 512² đầu ra (ước tính đã ghi ở SPEC-6), ảnh 1024×640 ≈ 2,5 ô → ước 60–110 ảnh/ngày tuỳ số ảnh tham chiếu;
  **đo lại ở ngày đầu**.

## Phạm vi

1. **Cách tạo (người dùng chốt):** Workers AI, model mặc định `@cf/black-forest-labs/flux-2-klein-4b`, chỉ hạn mức miễn phí. Không thuê GPU,
   không gói trả phí. `flux-2-dev` (~2 ảnh/ngày) chỉ cho cảnh mà klein đã sai ≥ 2 lần ((v7) chỉ sau MAX_KLEIN = 4 lần) ở điểm quyết định đáp án (số người/vật, ai làm gì),
   tối đa 2 ảnh dev mỗi bộ (AC-7-6), ghi `model` trong manifest. So sánh model (klein / Qwen / FLUX.2 dev trên GPU thuê) của SPEC-7 quyết định 2
   **hoãn**: chỉ làm nếu tỉ lệ ảnh đạt của klein quá thấp (mục Rủi ro). (v5) GPU thuê theo SPEC-10 được phép (người dùng thuê Vast
   2026-12-17), cùng model klein-4b; mục 10.
2. **Đối tượng:** 300 khoá cảnh của Đề 1–10 + 9 khoá câu luyện còn chờ = 309 ảnh. Thứ tự: theo bộ (Đề 1 → Đề 10), rồi câu luyện; bộ nào
   đủ ảnh trước được duyệt trước.
3. **Hàng đợi nhiều ngày** `tools/art/gen-queue.json` (khác hàng đợi review): mỗi khoá có trạng thái `todo | generated | picked | rejected`,
   số lần tạo, model, ngày, lý do bị loại. Lệnh `gen-art.mjs queue run` lấy các khoá `todo`/`rejected` theo thứ tự, tạo **1 ảnh mỗi khoá**
   (không tạo n bản để tiết kiệm hạn mức; (v5) trên GPU thuê `vast pack --seeds N` tạo N ứng viên mỗi khoá, vẫn tính 1 lần tạo, mục 10), ghi trạng thái sau **mỗi** ảnh, dừng ngay khi hết hạn mức; chạy lại hôm sau tiếp đúng chỗ dừng,
   không tạo lại khoá đã `generated`/`picked`. `queue status` in số khoá theo trạng thái và theo bộ. Chạy tay mỗi ngày (không cron, vì
   cần `.env` trên máy người dùng); token Cloudflare chỉ nằm trong `.env`, không vào repo, build, CI hay log (lọc như hiện nay).
4. **Định dạng ảnh (AC-7-6):** ảnh cảnh mới là **WebP 1024×640, ≤ 220 KB** (mục tiêu ~40–80 KB). `imgtool.py` thêm chế độ WebP. Manifest
   ghi đường dẫn có đuôi (`.webp`), `sha256`, `model`, `prompt`, ảnh tham chiếu, ngày; đường dẫn ảnh của một khoá lấy theo manifest
   (ảnh JPEG cũ của câu luyện giữ nguyên tới khi được thay; (v2) pick WebP cho một khoá đã có JPEG thì **xoá file JPEG cũ** của khoá đó,
   manifest chỉ còn dòng WebP). SPEC-6 AC-6-5 đọc "JPEG hoặc WebP, ≤ 220 KB".
5. **Đăng ký khoá:** khoá `MOCK_SCENES` có ảnh được pick (file + dòng manifest `scene-<khoá>`) thì được coi là khoá cảnh hợp lệ như `SCENE_KEYS`
   (hết là "khoá chờ ảnh"); `alt` của ảnh bộ đề lấy từ `scene.vi` của câu dùng khoá đó (không chép tay 300 `alt`).
   (v2) Câu luyện giữ `alt` viết tay trong `art.SCENES`; khi 9 ảnh câu luyện mới được duyệt, reviewer đối chiếu cả `alt` đó với ảnh (AC-8-8). Hash duyệt của câu
   (canonical) gồm `khoá@sha256(ảnh)` như câu luyện (AC-1-24), nên đổi ảnh thì câu phải duyệt lại.
6. **Duyệt ảnh = duyệt chính thức câu có hình** (SPEC-7 mục 6): sau khi ảnh của một bộ được tạo, 2 reviewer AI khác nhau, không phải người
   soạn, **nhìn ảnh thật** và câu hỏi đầy đủ, ghi dòng `reviewer-{a,b}.json` theo hash mới. Fail khi: số người/giới tính/nhân vật sai so với
   `scene.vi` và đáp án; đồ vật/hành động quyết định đáp án sai hoặc không thấy; có chữ/số/logo đọc được trong ảnh; lỗi giải phẫu rõ (tay thừa,
   mặt méo) làm khó nhận ra hành động; ảnh khiến một phương án nhiễu cũng đúng hoặc đáp án sai. Nét vẽ/phong cách chỉ là góp ý.
   - Ảnh fail: khoá về `rejected` (ghi lý do), tạo lại ở lượt sau, tối đa 3 lần với klein ((v7) 4 lần). Nếu ảnh lệch `scene.vi` nhưng đáp án và phương án
     nhiễu vẫn đúng/sai rõ thì **sửa `scene.vi` cho khớp ảnh** (SPEC-6 mục 3) thay vì tạo lại; sửa chữ thì câu được duyệt lại cả chữ.
   - Sau 3 ((v7) 4) lần klein: `queue run` bỏ qua khoá đó; (v2) người làm tạo tay `gen-art.mjs scene <khoá> --model @cf/black-forest-labs/flux-2-dev` rồi `pick`. Dùng `flux-2-dev` (trong trần 2 ảnh/bộ) hoặc sửa prompt cảnh; nếu vẫn không được thì báo người dùng (task `blocked`).
7. **Bộ verified và phát hành:** bộ có đủ 80 câu verified theo hash gồm ảnh thì bỏ `draft`. Build thường phát hành theo `releasableSets`
   (SPEC-7 mục 3): Đề 1–5 khi đợt 1 đủ, Đề 6–10 khi đợt 2 đủ; mẫu đợt 1–2 đã đạt (samples.json). Câu luyện: 9 khoá mới xong thì content
   test 16 hết TODO.
8. **(v3) Chống chữ giả cho Đề 2–10:** ảnh Đề 1 vòng 1 bị loại 12/30, phần lớn vì klein vẽ chữ giả lên catalogue, hoá đơn, đồng hồ, lịch,
   gáy bìa hồ sơ, cổ tay áo. Trước khi tạo Đề 2–10, `scenePrompt` thêm vào cuối prompt mọi khoá `d2-`…`d10-` một câu chung `BLANK_PROPS`
   (giấy, thẻ, sách, bìa hồ sơ, catalogue, poster, biển, bảng, nhãn, hộp, màn hình, điện thoại, lịch: trống hoặc chỉ mảng màu, không chữ/số/logo;
   đồng hồ không số; tay áo trơn). (v4) Thêm: tường trơn, không đồng hồ, lịch, poster, biển trừ khi cảnh nêu tên; mỗi điện thoại một ống
   nghe. Đề 1, đề mẫu `dmau-` và câu luyện **giữ prompt cũ** để `manifest.prompt` vẫn khớp ảnh đã duyệt. Mọi prompt
   ≤ 2048 ký tự. (v5) Khoá có `p2` (mục 10) không dùng `BLANK_PROPS`. Không sửa từng prompt bằng tay (v5: trừ `p2` của khoá bị loại, mục 10); khoá nào vẫn ra chữ thì xử lý như ảnh fail ở mục 6.
9. **Báo cáo:** mỗi ngày ghi vào BL-12 (`log_progress`): số ảnh tạo, neurons ước tính/đo được, số đạt/loại, khoá còn lại; khi hết hạn mức
   giữa chừng thì task `paused` tới hôm sau.
10. **(v5) Prompt kiểu B và nhiều ứng viên (khoá bị loại của Đề 3–10):** nguyên nhân chính ảnh trượt: klein (guidance 1.0, không có
   negative prompt) coi câu cấm "no clocks, no calendars, no text" là gợi ý; gọi nhân vật bằng tên làm đảo vai; prompt > 1.500 ký tự làm
   hành động chính bị chìm. Thí nghiệm mù (12 cảnh từng trượt × 3 seed, 3 reviewer không biết cách viết): prompt cũ 8/36, prompt B 29/36,
   B không ảnh mẫu 31/36 nhưng lệch trang phục nhân vật nên không dùng.
   - Khoá có trường `p2` trong `MOCK_SCENES` dùng prompt `SCENE_STYLE_B + p2 + SCENE_ENV_B`, không thêm `BLANK_PROPS`, `SIDE_STYLE`, câu
     "Image N is…". `p2` tả từng người bằng ngoại hình + vị trí (trái/phải/giữa) + "(reference image N)" ngay trong câu hành động, câu khẳng
     định, không câu cấm (không chữ "no "/"not "/"nobody"), nêu số người "Exactly N people". `SCENE_ENV_B` tả tường trơn, giấy/màn hình
     chỉ có sọc xám, tay áo trơn. Ảnh tham chiếu giữ như cũ (`sceneRefs`). Chỉ thêm `p2` cho khoá đang `rejected`; khoá đã pick/duyệt giữ
     prompt cũ để `manifest.prompt` khớp ảnh. `p2` có hiệu lực cho mọi đường tạo (`queue run` Workers AI và `vast`), vì cả hai dùng
     `scenePrompt`.
   - Lượt `p2` chạy `vast pack --seeds 3`. `vast pack --seeds N` (1–5, mặc định 1): mỗi khoá N việc cùng prompt, file `<khoá>-<lần>.png` (ứng viên 1, seed như cũ) và
     `<khoá>-<lần>c<i>.png` (i = 2..N, seed `vastSeed(khoá, "<lần>c<i>")`). Một lần tạo = N ứng viên, vẫn tính 1 lần klein (MAX_KLEIN = 3; (v7) 4).
   - `vast import` nhận mọi ứng viên hợp lệ của khoá (cùng luật như AC-10-5: lần tạo kế tiếp, đúng cỡ, `.json` khớp prompt, không ghi đè),
     `markGenerated` một lần với `file` = ứng viên đầu tiên hợp lệ và `candidates` = danh sách file. Mỗi ứng viên nhập kèm `.json` của nó
     vào `tools/art/out/scene/` (để `pick` ghi `prompt`, `seed`, `model` vào manifest). Nhập lại: ứng viên đã có trong `file`/`candidates` →
     "đã nhập", không tăng lần. Mọi ứng viên của khoá đều hỏng → khoá giữ nguyên trạng thái (như AC-10-5). Tên file "lần tạo kế tiếp" của
     AC-10-5 mở rộng thành `<khoá>-<lần>.png` hoặc `<khoá>-<lần>c<i>.png`, i = 2..5.
   - Chọn trước: người làm xem các ứng viên, `pick` ảnh tốt nhất (ảnh rõ chữ giả/đảo vai thì bỏ). Đây không phải lượt duyệt: ảnh được pick
     vẫn qua 2 reviewer độc lập như mục 6; nếu không ứng viên nào dùng được thì `queue reject` như ảnh fail.
   - 55 ảnh Đề 3–6 đã tạo lại bằng prompt cũ (lần 2, trước v5) chưa duyệt thì bỏ: khoá về `rejected`, lần 2 vẫn tính; lượt `p2` của các khoá
     đó là lần 3. ~~(v5) Khoá vẫn trượt sau lần klein thứ 3 thì tạo bằng `flux-2-dev`~~ — (v7) thay bằng lượt klein thứ 4 ở gạch dưới;
     `flux-2-dev` chỉ dùng sau lần 4.
   - **(v7) Lượt klein thứ 4** (người dùng chọn 2026-12-18 thay vì nới trần `flux-2-dev`): MAX_KLEIN = 4 cho mọi khoá. Trước lượt này,
     `p2` của mỗi khoá đang `rejected` được viết lại theo lý do trượt (reviewer hoặc người chọn trước): sửa hướng, tư thế, số vật, bỏ đồ
     vật hay bị vẽ chữ nếu đáp án không cần (kiểm bằng tay qua bước chọn trước và 2 reviewer). Thêm câu khẳng định cho lỗi lặp lại của
     vòng 3, **chỉ khi cảnh có thứ đó**: cảnh có người mặc vest/blazer/áo khoác (suit, blazer, jacket) thì thêm câu cổ tay áo chỉ có vài nút
     tròn trơn cùng màu áo (cụm "plain round buttons"); cảnh có máy in, máy photocopy, laptop, xe (truck, van, car, bus) hoặc hộp thì thêm câu mặt trước trơn một
     màu (cụm "plain" trong cùng câu với vật đó). MAX_KLEIN = 4 áp cho mọi khoá là chủ ý (một hằng số), không chỉ 9 khoá Đề 3–6. (v8, người dùng 2026-12-18: chỉ 23
     khoá nên không thuê GPU) lượt 4 chạy `queue run` Workers AI, 1 ảnh/khoá, không có bước chọn trước; ảnh vẫn `pick` rồi 2 reviewer như trên. Khoá vẫn trượt sau lần 4: `flux-2-dev` trong trần 2 ảnh/bộ; vượt trần hoặc vẫn trượt thì báo người dùng.
     Khoá đã pick giữ nguyên `p2` (manifest.prompt khớp ảnh, AC-8-10).
   - **(v9) Đổi cảnh** (người dùng chọn 2026-12-18 thay vì nới trần `flux-2-dev` cho Đề 8, 9): khoá trượt vì một đồ vật hay bị vẽ chữ
     (catalogue, thực đơn, bản tin…) mà đáp án không cần nhìn đồ vật đó thì viết lại cảnh: bỏ đồ vật đó khỏi `scene.vi` và `p2`, sửa
     luôn lỗi phụ đã nêu trong lý do trượt (vd. hai cặp → một vali), sửa `explanation` nếu có nhắc hình; `stem`, phương án, đáp án, lời
     thoại giữ nguyên (kiểm bằng `questionCoreHash` ghi vào hàng đợi lúc đổi cảnh). Câu đổi cảnh được 2 reviewer duyệt lại cả chữ lẫn ảnh (hash đổi).
     `queue rescene <khoá> "<lý do>"`: khoá phải đang `rejected`, đếm lại `kleinAttempts` từ 0, ghi `rescenes` (tối đa 1 lần/khoá), `core`
     = `questionCoreHash` của câu ở bản HEAD (CLI báo lỗi nếu bản đang sửa khác HEAD ở stem/options/answer/audio), `resceneReason` = lý do đổi
     cảnh, giữ lý do trượt cũ trong `reason`; đổi cảnh được làm ở bất kỳ lần klein nào (không cần đủ MAX_KLEIN); khoá đã đổi cảnh mà vẫn trượt sau MAX_KLEIN lần: `flux-2-dev`; rồi
     tạo bằng `queue run` (Workers AI) như khoá thường. Lượt này đổi cảnh 3 khoá: d8-two-sample-chairs (bỏ catalogue), d8-catalog-room-leaflet
     (bỏ thực đơn và chồng catalogue), d9-newsletter-ask (bỏ bản tin). 5 khoá Đề 8–10 còn lại mới 3 lần klein: chạy lần klein thứ 4 cùng
     lượt (`queue run`). 5 khoá Đề 3, 4, 6 đã đủ 4 lần: `flux-2-dev` (Đề 3: 2, Đề 4: 1, Đề 6: 2, trong trần). Khoá nào còn trượt sau lượt
     này mới dùng `flux-2-dev`, mỗi bộ ≤ 2 ảnh.

Không làm: đổi nội dung câu hỏi/đáp án (trừ `scene.vi` như mục 6, (v9) `explanation` khi đổi cảnh), Đề 11–30, đổi icon/banner, so sánh model trên GPU (thuê GPU để chạy
klein được phép theo SPEC-10, mục 1).

## Tiêu chí chấp nhận

- **AC-8-1** `gen-art.mjs` tạo được ảnh cho khoá `MOCK_SCENES` (cùng prompt/ảnh tham chiếu như `--dry` in ra); `--dry` in prompt của khoá
  bộ đề không gọi API. Test: lib (hàm dựng prompt/ref cho khoá bộ đề, không gọi mạng).
- **AC-8-2** Hàng đợi: hàm thuần chọn lượt (`todo`/`rejected` theo thứ tự bộ, bỏ `generated`/`picked`, bỏ khoá `rejected` đã đủ MAX_KLEIN lần klein (v7: 4)),
  cập nhật trạng thái sau mỗi ảnh, dừng khi `isQuotaError`, chạy lại không tạo trùng. Test: lib với API giả (hết hạn mức ở ảnh thứ k, chạy lại
  tiếp từ k; lỗi bộ lọc 3030 thử lại như cũ).
- **AC-8-3** WebP: pick ảnh cảnh xuất WebP 1024×640 ≤ 220 KB, manifest có đuôi `.webp`, `sha256` khớp file, `model`, `prompt`, ngày;
  `scenePath` theo manifest; ảnh JPEG cũ vẫn hợp lệ. Test: lib + content (mọi ảnh cảnh trong manifest đúng kích thước, dung lượng, sha).
- **AC-8-4** Đăng ký khoá: khoá bộ đề có ảnh pick là khoá hợp lệ khi build thường (không cần `--draft`), `alt` = `scene.vi` của câu; khoá chưa
  có ảnh vẫn là khoá chờ (chỉ `--draft`); hash canonical của câu bộ đề gồm sha ảnh. Test: schema/lib (khoá có ảnh, khoá chờ, đổi ảnh → hash đổi).
- **AC-8-5** Duyệt: mọi câu có hình của bộ phát hành có 2 dòng `pass` của 2 reviewer khác nhau theo hash gồm ảnh; dòng pre-pass cũ (hash không
  ảnh) không thay được. Test: content (dùng `releasableSets`/`validateReview` hiện có).
- **AC-8-6** Phát hành: khi Đề 1–10 verified, build thường phát hành 10 bộ (đợt 1–2), trang bộ đề hiện ảnh WebP với `alt`; build không lấy
  bộ còn `draft`. Test: build (dữ liệu thật sau giai đoạn hình; trước đó test bằng dữ liệu giả 10 bộ có ảnh).
- **AC-8-7** Bí mật: (v2) không tệp được git theo dõi, log commit hay hàng đợi chứa giá trị `CLOUDFLARE_API_TOKEN`/`ACCOUNT_ID`;
  `tools/art/gen-queue.json` không chứa header/URL có account id. `dist/` không quét riêng: build chỉ đọc tệp trong repo, không đọc `.env`.
  Test: content (quét `git ls-files`, `git log`, hàng đợi).
- **AC-8-9** (v3) Prompt các khoá Đề 2–10 không có `p2` (v5) kết thúc bằng `BLANK_PROPS` (có "no letters", "no numbers", "no logos", đồng hồ không số, catalogue,
  lịch, cổ tay áo; (v4) tường trơn không đồng hồ, một ống nghe); khoá Đề 1, `dmau-` và câu luyện không có câu đó; mọi prompt cảnh ≤ 2048 ký tự. Test: art-pipeline.
- **AC-8-10** (v5) Khoá có `p2`: prompt = `SCENE_STYLE_B` + `p2` + `SCENE_ENV_B`, không có `BLANK_PROPS`/"Image 1 is"; **cả prompt** không chứa
  từ cấm (`\b(no|not|nobody|nothing)\b`, không phân biệt hoa thường); mỗi "(reference image N)" có N ≤ số ảnh tham chiếu và mỗi ảnh tham
  chiếu được nhắc; có "Exactly" + số người (chữ hoặc số); ≤ 2048 ký tự; khoá không có `p2` giữ nguyên prompt cũ (AC-8-9). Khoá có `p2` mà
  hàng đợi ghi `picked` thì `manifest.prompt` = prompt hiện tại (không pick nhầm ảnh prompt cũ). Test: art-pipeline.
- **AC-8-11** (v5) `vast pack --seeds N`: N việc mỗi khoá, tên file và seed như mục 10, ứng viên 1 trùng tên/seed với `--seeds 1`; N ngoài 1–5
  báo lỗi. `vast import`: nhập mọi ứng viên hợp lệ (PNG kèm `.json`), một lần `markGenerated` (attempts +1, klein +1) có `candidates`, bỏ
  ứng viên sai cỡ/prompt mà vẫn nhập ứng viên khác; nhập lại (kể cả khi `file` là ứng viên `c<i>`) không tăng lần; mọi ứng viên hỏng thì
  trạng thái không đổi; tên `c<i>` ngoài 2–5 bị bỏ. Test: vast.
- **AC-8-12** (v7) MAX_KLEIN = 4: khoá `rejected` có 3 lần klein vẫn vào `nextBatch` và `vast pack`, có 4 lần thì không và nằm trong
  `exhaustedKeys`. Trước lúc `vast pack` lượt 4: mọi khoá có `p2` mà hàng đợi ghi `rejected` thì `p2` qua mọi luật của AC-8-10; nếu `p2` nhắc
  suit/blazer/jacket thì chứa "plain round buttons"; nếu nhắc printer, copier/photocopier, laptop, truck, van, car, bus, box thì có câu chứa cả vật đó lẫn "plain". So khớp theo từ (`\b`),
  không phân biệt hoa thường, tính cả số nhiều; "câu" = đoạn tách theo dấu chấm. Khoá đã đủ 4 lần klein vẫn bị kiểm (chủ ý, vô hại).
  Việc `p2` sửa đúng lý do trượt kiểm bằng tay (bước chọn trước và 2 reviewer), không có test tự động.
  (Khoá đã tạo lượt 4 chuyển `generated` nên ra khỏi phạm vi test — đúng ý: chỉ chặn trước lúc pack.) Test: art-pipeline, vast.
- **AC-8-13** (v9) `markRescene`: chỉ nhận khoá `rejected`, đặt `kleinAttempts` = 0, `rescenes` +1, ghi `core` và lý do (kèm lý do cũ); khoá
  đang trạng thái khác, khoá đã đổi cảnh 1 lần, thiếu lý do, thiếu `core` thì báo lỗi; `questionCoreHash` đổi khi `stem`/`options`/`answer`/
  `audio` đổi và không đổi khi chỉ `scene.vi`/`explanation` đổi; câu của khoá có `rescenes` có `questionCoreHash` = `core`; sau đổi cảnh khoá vào lại `nextBatch`. Khoá có `rescenes` trong hàng đợi thì `scene.vi` của
  câu và `p2` không nhắc đồ vật đã bỏ (catalogue/catalog, thực đơn/menu, bản tin/newsletter). Test: art-pipeline.
- **AC-8-8** Câu luyện: 9 khoá còn chờ có ảnh pick và được duyệt (gồm `alt` viết tay khớp ảnh); content test 16 hết TODO (25 câu ↔ 25 khoá). Test: content.

## Luồng chạy

```mermaid
flowchart TD
  Q[gen-queue.json: 309 khoá todo] --> T[v3: prompt Đề 2–10 + BLANK_PROPS] --> R[queue run: 1 ảnh/khoá, klein-4b, theo thứ tự bộ]
  R --> H{Hết hạn mức?}
  H -- có --> P[Ghi trạng thái, BL-12 paused, chạy lại sau 7h VN] --> R
  H -- không --> G[Khoá generated]
  G --> K[pick: WebP 1024x640 ≤ 220 KB, manifest]
  K --> V[2 reviewer nhìn ảnh + câu, hash gồm ảnh]
  V -- pass cả 2 --> OK[Câu verified]
  V -- fail --> D{Sửa scene.vi là đủ?}
  D -- có --> E[Sửa scene.vi, duyệt lại câu] --> V
  D -- không --> X{Đã MAX_KLEIN lần klein? v7: 4}
  X -- chưa hoặc rồi, v9: đồ vật hay vẽ chữ mà đáp án không cần --> RS[Đổi cảnh, tối đa 1 lần/khoá: sửa scene.vi + p2, queue rescene, duyệt lại chữ; trượt lại sau MAX_KLEIN lần thì F] --> R
  X -- chưa --> J[rejected; v5 Đề 3–10: thêm p2 kiểu B; v7: viết lại p2 theo lý do trượt] --> N2[Đề 3–10, p2: vast pack --seeds 3, GPU thuê] --> C2{Người làm chọn trước: có ứng viên dùng được?}
  C2 -- có --> K
  C2 -- không --> J2[queue reject] --> X
  X -- rồi --> F[flux-2-dev ≤ 2/bộ hoặc sửa prompt; không được thì báo người dùng]
  F --> K
  OK --> S{Bộ đủ 80 câu verified?}
  S -- rồi --> U[Bỏ draft]
  U --> B[Build thường: releasableSets phát hành đợt 1, 2]
```

## Rủi ro

- **Thời gian (trung bình):** ước 60–110 ảnh/ngày → 309 ảnh mất 3–6 ngày, cộng ảnh tạo lại; đo ở ngày đầu và báo người dùng.
- **Tỉ lệ ảnh đạt của klein thấp (trung bình):** cảnh nhiều người, đếm vật, chữ/số trên màn hình hay bị sai. Nếu sau Đề 1 tỉ lệ fail > 40 % thì
  dừng và hỏi người dùng (sửa prompt hàng loạt, hay chuyển sang GPU thuê cho phần còn lại) — đây là lý do chữ "tạm".
- **Chi phí token reviewer (trung bình):** 300 câu × 2 reviewer nhìn ảnh; gom theo bộ (30 ảnh/reviewer) và yêu cầu báo cáo ngắn.
- **Sửa `scene.vi` kéo theo duyệt lại chữ (thấp):** chỉ khi ảnh lệch; câu được duyệt lại theo hash mới như mọi lần sửa.
- **Lộ token Cloudflare (cao nếu xảy ra):** token chỉ trong `.env` (gitignore), lọc đầu ra script, reviewer/subagent không mở `.env`, không chạy
  trên máy thuê; AC-8-7 quét repo.
- **Dung lượng repo (thấp):** ~309 × 40–80 KB ≈ 12–25 MB.
- **Hạn mức dùng chung với icon (thấp):** BL-6 còn 2 icon cần tạo; chạy trước lượt cảnh trong cùng ngày.
- **(v5) Chọn trước thiên vị (thấp):** người làm chọn ứng viên có thể bỏ sót lỗi; ảnh được chọn vẫn qua 2 reviewer độc lập, chuẩn không đổi.
- **(v5) Trần flux-2-dev (trung bình):** 55 khoá Đề 3–6 chỉ còn 1 lần klein (lượt `p2`; (v7) 2 lần); nếu nhiều khoá một bộ vẫn trượt sẽ vượt trần
  2 ảnh dev/bộ → báo người dùng. Giảm rủi ro bằng 3 ứng viên mỗi khoá và kiểm `p2` bằng test trước khi tạo.
- **(v5) Thời gian/chi phí GPU (thấp):** 3 ứng viên ≈ 3 s/khoá trên RTX 5090; ~108 khoá vài phút, máy thuê $0,52/giờ do người dùng trả.
- **(v7) Lượt 4 vẫn trượt (trung bình):** chữ giả ở cổ tay áo xuất hiện ở hầu hết ảnh có vest; câu khẳng định có thể chưa đủ.
  Còn trượt sau lần 4 thì dùng `flux-2-dev` trong trần, vượt trần thì báo người dùng. Chi phí thêm: ~23 khoá × 3 ứng viên, vài phút GPU.
- **(v5) Prompt B lệch scene.vi (thấp):** `p2` viết từ `scene.vi` + đáp án; reviewer vẫn so ảnh với `scene.vi` và câu hỏi.

## Câu hỏi mở

Không còn câu cần người dùng trả lời trước khi làm. Ngưỡng dừng (fail > 40 % sau Đề 1), số lần thử klein (3; (v7) 4 theo người dùng), trần dev (2/bộ) là giá trị dự án
tự chọn, báo lại người dùng sau Đề 1.
