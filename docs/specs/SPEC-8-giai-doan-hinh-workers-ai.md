# SPEC-8: Giai đoạn hình Đề 1–10 bằng Workers AI

- Trạng thái: Draft (v4 — Đề 2 vòng 1 trượt 14/30 (đồng hồ có số mà prompt không nhắc, chữ giả trên tường, thừa ống nghe): `BLANK_PROPS`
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
   không gói trả phí. `flux-2-dev` (~2 ảnh/ngày) chỉ cho cảnh mà klein đã sai ≥ 2 lần ở điểm quyết định đáp án (số người/vật, ai làm gì),
   tối đa 2 ảnh dev mỗi bộ (AC-7-6), ghi `model` trong manifest. So sánh model (klein / Qwen / FLUX.2 dev trên GPU thuê) của SPEC-7 quyết định 2
   **hoãn**: chỉ làm nếu tỉ lệ ảnh đạt của klein quá thấp (mục Rủi ro).
2. **Đối tượng:** 300 khoá cảnh của Đề 1–10 + 9 khoá câu luyện còn chờ = 309 ảnh. Thứ tự: theo bộ (Đề 1 → Đề 10), rồi câu luyện; bộ nào
   đủ ảnh trước được duyệt trước.
3. **Hàng đợi nhiều ngày** `tools/art/gen-queue.json` (khác hàng đợi review): mỗi khoá có trạng thái `todo | generated | picked | rejected`,
   số lần tạo, model, ngày, lý do bị loại. Lệnh `gen-art.mjs queue run` lấy các khoá `todo`/`rejected` theo thứ tự, tạo **1 ảnh mỗi khoá**
   (không tạo n bản để tiết kiệm hạn mức), ghi trạng thái sau **mỗi** ảnh, dừng ngay khi hết hạn mức; chạy lại hôm sau tiếp đúng chỗ dừng,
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
   - Ảnh fail: khoá về `rejected` (ghi lý do), tạo lại ở lượt sau, tối đa 3 lần với klein. Nếu ảnh lệch `scene.vi` nhưng đáp án và phương án
     nhiễu vẫn đúng/sai rõ thì **sửa `scene.vi` cho khớp ảnh** (SPEC-6 mục 3) thay vì tạo lại; sửa chữ thì câu được duyệt lại cả chữ.
   - Sau 3 lần klein: `queue run` bỏ qua khoá đó; (v2) người làm tạo tay `gen-art.mjs scene <khoá> --model @cf/black-forest-labs/flux-2-dev` rồi `pick`. Dùng `flux-2-dev` (trong trần 2 ảnh/bộ) hoặc sửa prompt cảnh; nếu vẫn không được thì báo người dùng (task `blocked`).
7. **Bộ verified và phát hành:** bộ có đủ 80 câu verified theo hash gồm ảnh thì bỏ `draft`. Build thường phát hành theo `releasableSets`
   (SPEC-7 mục 3): Đề 1–5 khi đợt 1 đủ, Đề 6–10 khi đợt 2 đủ; mẫu đợt 1–2 đã đạt (samples.json). Câu luyện: 9 khoá mới xong thì content
   test 16 hết TODO.
8. **(v3) Chống chữ giả cho Đề 2–10:** ảnh Đề 1 vòng 1 bị loại 12/30, phần lớn vì klein vẽ chữ giả lên catalogue, hoá đơn, đồng hồ, lịch,
   gáy bìa hồ sơ, cổ tay áo. Trước khi tạo Đề 2–10, `scenePrompt` thêm vào cuối prompt mọi khoá `d2-`…`d10-` một câu chung `BLANK_PROPS`
   (giấy, thẻ, sách, bìa hồ sơ, catalogue, poster, biển, bảng, nhãn, hộp, màn hình, điện thoại, lịch: trống hoặc chỉ mảng màu, không chữ/số/logo;
   đồng hồ không số; tay áo trơn). (v4) Thêm: tường trơn, không đồng hồ, lịch, poster, biển trừ khi cảnh nêu tên; mỗi điện thoại một ống
   nghe. Đề 1, đề mẫu `dmau-` và câu luyện **giữ prompt cũ** để `manifest.prompt` vẫn khớp ảnh đã duyệt. Mọi prompt
   ≤ 2048 ký tự. Không sửa từng prompt bằng tay; khoá nào vẫn ra chữ thì xử lý như ảnh fail ở mục 6.
9. **Báo cáo:** mỗi ngày ghi vào BL-12 (`log_progress`): số ảnh tạo, neurons ước tính/đo được, số đạt/loại, khoá còn lại; khi hết hạn mức
   giữa chừng thì task `paused` tới hôm sau.

Không làm: đổi nội dung câu hỏi/đáp án (trừ `scene.vi` như mục 6), Đề 11–30, thuê GPU, đổi icon/banner, so sánh model trên GPU.

## Tiêu chí chấp nhận

- **AC-8-1** `gen-art.mjs` tạo được ảnh cho khoá `MOCK_SCENES` (cùng prompt/ảnh tham chiếu như `--dry` in ra); `--dry` in prompt của khoá
  bộ đề không gọi API. Test: lib (hàm dựng prompt/ref cho khoá bộ đề, không gọi mạng).
- **AC-8-2** Hàng đợi: hàm thuần chọn lượt (`todo`/`rejected` theo thứ tự bộ, bỏ `generated`/`picked`, bỏ khoá `rejected` đã đủ 3 lần klein),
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
- **AC-8-9** (v3) Prompt 270 khoá Đề 2–10 kết thúc bằng `BLANK_PROPS` (có "no letters", "no numbers", "no logos", đồng hồ không số, catalogue,
  lịch, cổ tay áo; (v4) tường trơn không đồng hồ, một ống nghe); khoá Đề 1, `dmau-` và câu luyện không có câu đó; mọi prompt cảnh ≤ 2048 ký tự. Test: art-pipeline.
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
  D -- không --> X{Đã 3 lần klein?}
  X -- chưa --> J[rejected, tạo lại lượt sau] --> R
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

## Câu hỏi mở

Không còn câu cần người dùng trả lời trước khi làm. Ngưỡng dừng (fail > 40 % sau Đề 1), số lần thử klein (3), trần dev (2/bộ) là giá trị dự án
tự chọn, báo lại người dùng sau Đề 1.
