# SPEC-5: Bộ đề thi thử 80 câu như đề thật (Đề 1–3, mở rộng theo SPEC-7)

- Trạng thái: Draft (v9 — theo spec gate #467: Kế hoạch bước 2 bỏ "Đề 1 không phát hành riêng" (Đề 1 phát hành ngay khi đạt SPEC-7 mục 3), AC-5-1 bỏ cụm "ít nhất Đề 1–3 hiện có", Thiết kế/Kiểm định ghi ngưỡng lấy mẫu ≥ 10 %, lỗi ≤ 5 %; v8 — theo spec gate #465: Thiết kế/Kiểm định, mục Thi giờ thật dùng ngân hàng, sơ đồ mermaid và Kế hoạch bước 3 đọc theo quy tắc phát hành từng bộ của SPEC-7 v13 mục 3 (bỏ "dãy liên tiếp, bội của 5, dưới 5 bộ không dựng"); ghi bù: v7 cũng đổi dòng Rủi ro/Khối lượng sang "bộ nào xong thì phát hành bộ đó"; v7 — ngân sách HTML trang bộ đề đổi thành ≤ 120 KB sau gzip theo SPEC-9 v4: gzip mức 9, KB = 1024 (người dùng chọn "Đo theo gzip"); v6 — sửa chữ còn sót của v5 theo spec gate #318: dữ liệu `de-<n>.json`, khối lượng 80 câu/bộ, luồng chạy có nhánh dừng ở đợt chưa đạt lấy mẫu và nói rõ "đủ 80 câu verified kèm hình"; v5 — số bộ và quy tắc phát hành theo SPEC-7 (30 bộ, 6 đợt × 5, phát hành dãy liên tiếp từ Đề 1, bội của 5,
  đợt phải đạt lấy mẫu): bỏ "chờ đủ 3 bộ", AC-5-1/5-3/5-5/5-6/5-11 đọc "mọi bộ phát hành", luồng chạy sửa nhánh phát hành; v4 — ghi rõ thay đổi validator cho khoá chờ ảnh, theo spec gate #258)
- Task: BL-5
- Liên quan: SPEC-1 (AC-1-9 thi nhanh, AC-1-22 thi giờ thật, AC-1-18 ngân sách, AC-1-24 hình, AC-1-32 trình phát)

## Yêu cầu (lời người dùng)

> "Phần thi thử hiện tại mới chỉ có 55 câu chưa giống với thi thật => hãy bổ sung thêm cho giống thi thật. ngoài ra, cần bổ sung thêm
> nhiều bộ đề khác nhau để có thể thi được nhiều loại đề. tránh thi đi thi lại 1 bộ đề thành ra chỉ học tủ được bộ đề đó."

Số bộ đề người dùng chốt (2026-12-13): **"3 sets"**.

Trả lời câu hỏi mở (2026-12-13, review #382):
1. Thay "Thi giờ thật" dùng cả ngân hàng 55 câu bằng 3 bộ đề: **"Thay bằng 3 bộ đề"** (Thi nhanh giữ nguyên).
2. Phát hành: **"Chờ đủ 3 bộ"** — không phát hành từng bộ. (v5: thay bằng quyết định ở SPEC-7: 6 đợt × 5 bộ, lần phát hành đầu cần
   Đề 1–5; Đề 1–3 không phát hành riêng. v8: thay tiếp bằng SPEC-7 v13 — bộ nào xong thì phát hành bộ đó.)
3. Phân bố độ khó: **"Hãy phân tích cấu trúc đề thi thực tế hoặc đề thi thử trên tài liệu chính thống."** → đã nghiên cứu
   (`docs/research/04-do-kho-de-thi.md`): nguồn chính thức không công bố phân bố độ khó trong đề; khung ở mục Thiết kế dựa trên phân bố
   level thí sinh chính thức 2023–2025 và mô tả chính thức của từng dạng câu, ghi rõ là thiết kế của trang.

Theo SPEC-6 (người dùng 2026-12-13: "mỗi câu một hình ảnh khác nhau"), câu có hình trong bộ đề cũng mỗi câu một hình riêng.

Ràng buộc chung đã có của dự án: học liệu phải chuẩn và có nguồn; mọi câu là câu gốc (không chép, không dịch lại đề có bản quyền);
mỗi mục qua 2 reviewer AI độc lập; giao diện tiếng Việt, không emoji; hình tạo bằng Cloudflare Workers AI (10.000 neurons/ngày).

## Hiện trạng

- Ngân hàng câu luyện ở 5 trang level: 55 câu (場面把握 5, 発言聴解 10, 総合聴解 5, 状況把握 5, 資料聴読解 5, 総合聴読解 5,
  語彙・文法 5, 表現読解 10, 総合読解 5) — thiếu so với đề thật 80 câu.
- `/thi-thu/` có **Thi nhanh** (13 câu chọn sẵn trong `mock.json`, AC-1-9) và **Thi giờ thật** (mọi câu của ngân hàng, AC-1-22).
- Có 16 hình cảnh (`src/assets/img/scene/*.jpg`) cho câu luyện; theo SPEC-6 bộ đề **không** dùng lại hình của câu khác.

## Phạm vi

Làm:
1. **3 bộ đề đầu** ("Đề 1", "Đề 2", "Đề 3"; v5: mở rộng tới 30 bộ theo SPEC-7), mỗi bộ **80 câu mới**, đúng cấu trúc đề CBT đã xác minh (`docs/research/01-bjt-chinh-thuc.md`):

   | Phần | Thời gian | Dạng (số câu) | Tổng |
   |---|---|---|---|
   | 1 聴解 | 45 phút | 場面把握 5 · 発言聴解 10 · 総合聴解 10 | 25 |
   | 2 聴読解 | 30 phút | 状況把握 5 · 資料聴読解 10 · 総合聴読解 10 | 25 |
   | 3 読解 | 30 phút | 語彙・文法 10 · 表現読解 10 · 総合読解 10 | 30 |

   Tổng 240 câu mới cho Đề 1–3 (v5: 80 câu mỗi bộ thêm). Câu của các bộ **không trùng nhau** và **không trùng 55 câu luyện ở trang level** (người đã luyện trang level
   không gặp lại câu cũ khi thi thử, đúng ý "tránh học tủ").
2. **Độ khó trải từ J5 đến J1+ trong mỗi bộ** (suy luận từ nguồn chính thức: đề dựng sẵn, đủ 80 câu cho mọi thí sinh, không thấy nói là đề thích ứng — `docs/research/04-do-kho-de-thi.md`): mỗi câu có trường `level` (mức mục tiêu
   J5|J4|J3|J2|J1|J1+, là gợi ý của trang, không phải dữ liệu của kỳ thi).
3. Trang `/thi-thu/de-1/`, `/thi-thu/de-2/`, `/thi-thu/de-3/`: thi theo giờ thật 45/30/30 phút.
   (v5: `/thi-thu/de-n/` cho mọi bộ phát hành.) Trang `/thi-thu/` thành trang chọn: Thi nhanh (giữ nguyên AC-1-9) + các bộ đề đã phát hành.
4. Lịch sử ghi bộ đề; trang chọn hiện trạng thái từng bộ và gợi ý bộ nên làm tiếp.
5. Kết quả theo phần **và theo 9 dạng câu**, vẫn không quy ra điểm BJT.

Không làm:
- Không ước lượng điểm 0–800 hay level từ số câu đúng (điểm thật tính bằng IRT, không tái tạo được — quyết định đã có).
- Không xáo trộn câu/phương án (đề thật cố định thứ tự); không sinh đề ngẫu nhiên từ ngân hàng.
- Không đổi 55 câu luyện ở trang level. Không bỏ chế độ Thi nhanh.
- Không khẳng định âm thanh đề thật chỉ phát một lần (chưa xác minh, `docs/research/01-bjt-chinh-thuc.md:50`).

## Thiết kế

- **Dữ liệu**: `src/content/mock-sets/de-<n>.json` (v6: mỗi bộ một tệp, `de-1.json` … `de-30.json` theo SPEC-7):
  `{ "id": "de-1", "name": "Đề 1", "title", "metaDescription", "intro", "questions": [...] }`.
  Câu dùng đúng schema câu hỏi hiện có (`docs/content-guide.md`) cộng trường `level`; id `d1-q01` … `d1-q80` theo thứ tự trong đề.
  Thứ tự trong file = thứ tự thi: phần 1 → 3, trong phần theo thứ tự dạng ở bảng trên.
- **Độ khó** (theo nghiên cứu `docs/research/04-do-kho-de-thi.md`): **không nguồn chính thức nào công bố** phân bố độ khó trong đề BJT
  (không có tỉ lệ câu theo level, thứ tự dễ→khó, hay tham số IRT); kỳ thi chỉ nói điểm IRT phản ánh độ khó từng câu, đề dựng trước từ
  câu đã phân tích IRT, và mức điểm tăng theo "lượng và độ khó của xử lý thông tin". Vì vậy phân bố dưới đây là **thiết kế của trang**,
  dựa trên phân bố level của thí sinh thật (2023–2025: J3 ~30–34%, J2 ~40–43%, J4 ~10–12%, J1 ~9–10%, J1+ ~3–4%, J5 ~2–3%) nhưng
  làm dày hai đầu để mọi ranh giới level đều có câu đo. **Một khung chung cho mọi bộ** (v5; mỗi bộ đúng bảng này) để kết quả các bộ so được:

  | Dạng (số câu) | J5–J4 | J3 | J2 | J1 | J1+ |
  |---|---|---|---|---|---|
  | 場面把握 (5) | 2 | 2 | 1 | 0 | 0 |
  | 発言聴解 (10) | 2 | 3 | 3 | 1 | 1 |
  | 総合聴解 (10) | 1 | 3 | 3 | 2 | 1 |
  | 状況把握 (5) | 2 | 2 | 1 | 0 | 0 |
  | 資料聴読解 (10) | 1 | 3 | 3 | 2 | 1 |
  | 総合聴読解 (10) | 1 | 3 | 3 | 2 | 1 |
  | 語彙・文法 (10) | 2 | 3 | 3 | 1 | 1 |
  | 表現読解 (10) | 1 | 3 | 3 | 2 | 1 |
  | 総合読解 (10) | 0 | 2 | 4 | 2 | 2 |
  | **Tổng (80)** | **12** | **24** | **24** | **12** | **8** |

  Dạng phải gộp nhiều thông tin nghiêng khó hơn, dạng 5 câu nghiêng dễ hơn (suy luận từ câu chính thức về "xử lý thông tin", không phải
  luật của kỳ thi). Trong mỗi dạng xếp từ dễ tới khó — là lựa chọn sư phạm của trang, **không** nói là đề thật làm vậy.
  Nhóm J5–J4: `level` là J5 hoặc J4 (tác giả chọn). Nhãn `level` do người soạn gán, chưa hiệu chỉnh; trang ghi rõ là ước lượng.
- **Không trùng**: id duy nhất toàn site; không có hai câu (mọi bộ + 55 câu luyện) trùng `stem` + `options` sau khi bỏ furigana và khoảng trắng;
  không dùng lại cùng `passage`, `document` hay lời thoại `audio` (trừ câu dẫn chuẩn của ナレーター như 「写真を見てください。…」).
  Chủ đề trải đều: điện thoại, email, họp, tiếp khách, báo cáo, lịch, nhân sự, bán hàng, sản xuất, du lịch công tác…, một bộ không lặp
  cùng tình huống quá 3 câu.
- **Hình cảnh**: mọi câu phần 1 và 状況把握 (30 câu/bộ) có `scene.art`, **mỗi câu một hình riêng** (SPEC-6): không câu nào (mọi câu
  bộ đề + 25 câu luyện có hình) dùng chung khoá hình. Tạo bằng `scripts/gen-art.mjs` theo thiết kế nhân vật SPEC-6 (5 nhân vật + người phụ
  cùng phong cách); riêng 場面把握 4 phương án mô tả hình nên hình phải khớp từng chi tiết. 90 hình mới cho Đề 1–3 (v5: cách tạo hình cho 30 bộ do spec giai đoạn hình của SPEC-7 quy định; klein ~100 neurons/hình,
  cảnh nhạy số người dùng dev), chia nhiều ngày theo hạn mức; hết hạn mức thì ghi khoá còn thiếu vào task và hôm sau tạo tiếp (SPEC-6 AC-6-7).
  Câu chữ được soạn và kiểm (validate) trước; câu cần hình chỉ đưa đi review khi đã có hình (`scene.art` trỏ khoá chờ ảnh: `--draft`
  chấp nhận, build thường thì không)
  — **cần sửa mã**: danh sách khoá chờ ảnh là các khoá có trong `scripts/art-prompts.mjs` mà chưa có ảnh trong manifest; `schema.mjs`
  (hiện bắt `scene.art ∈ SCENE_KEYS`) nhận thêm tuỳ chọn `pendingScenes` chỉ khi `--draft`; câu có khoá chờ ảnh không tính hash và
  không được `verified` (canonical không ném lỗi mà bỏ qua câu đó khi xuất review), nên mỗi câu có hình chỉ duyệt một lần cùng hình thật. Mỗi hình mới được 2 reviewer AI xem ảnh và đối chiếu `scene.vi` + đáp án.
- **Kiểm định**: như câu luyện — `scripts/review-export.mjs` xuất theo lô (≤ 20 câu), 2 reviewer độc lập ghi `pass/fail` đúng hash,
  `scripts/review-apply.mjs` ghi `review`. Build thường (`node build.mjs`) **chỉ dựng các trang bộ đề đã phát hành theo SPEC-7 mục 3** (v5, thay "chờ đủ 3 bộ"):
  (v8, theo SPEC-7 v13 mục 3) mọi bộ đánh số không phải draft, đủ 80 câu verified đúng hash (câu có hình được duyệt cùng hình thật) và có đợt
  (5 bộ) đạt lấy mẫu reviewer 3 (mẫu mới nhất ≥ 10 % số câu của đợt, lỗi ≤ 5 % — SPEC-7 mục 3, AC-7-7) thì phát hành, theo số bộ tăng dần; không cần dãy liên tiếp, không cần bội của 5. Bộ chưa đạt chỉ có trong
  bản nháp (`--draft`), không làm hỏng build. Chưa có bộ nào phát hành thì `/thi-thu/` giữ nguyên như cũ (Thi nhanh + Thi giờ thật dùng
  ngân hàng). Có ≥ 1 bộ phát hành thì chế độ Thi giờ thật dùng ngân hàng được bỏ.
- **Trang bộ đề**: dùng lại máy thi thử hiện có (`app.mjs` phần mock, `core.mjs` `mock*`): chế độ giờ thật với `plan` = 3 phần của bộ,
  đồng hồ 45/30/30 phút (bằng thời gian chính thức vì số câu đúng 25/25/30; phần 1–2 đề thật chạy theo âm thanh nên đồng hồ ở hai phần
  này là ước lượng — ghi rõ trên trang). Luật như AC-1-9: phần 1–2 tuần tự không quay lại, phần 3 quay lại sửa được, hết giờ phần thì
  sang phần sau, hết phần 3 tự nộp, nộp sớm có xác nhận. Nghe lại và xem lời thoại được như hiện tại (AC-1-9).
  Không cần JS: trang vẫn hiện đủ đề như bài đọc (như `/thi-thu/` hiện nay).
- **Trang chọn `/thi-thu/`**: thẻ Thi nhanh + thẻ mỗi bộ đã phát hành (v5; lọc và Bộ trước/sau theo SPEC-7 mục 4) (tên, 80 câu, 105 phút, trạng thái: "Chưa làm" / "Đã làm n lần · lần gần nhất
  x/80"); bộ chưa làm đầu tiên có nhãn "Gợi ý làm tiếp"; làm hết rồi thì gợi ý bộ lâu chưa làm nhất. Trạng thái đọc từ lịch sử (JS);
  không JS thì thẻ chỉ có liên kết.
- **Chế độ "Thi giờ thật" dùng cả ngân hàng (AC-1-22) được thay bằng các bộ đề** (người dùng đồng ý, câu hỏi mở 1), có hiệu lực khi
  có ≥ 1 bộ phát hành trong build thường (v8, SPEC-7 v13; v5 từng cần đợt đầu Đề 1–5); SPEC-1 AC-1-22 sửa thành tham chiếu SPEC-5.
- **Lịch sử**: bản ghi thêm `set` (`"quick"` | `"de-<n>"`) và `byType` (đúng/tổng theo 9 dạng).
  Bản ghi cũ không có `set` hiện là "Thi nhanh" hoặc "Thi giờ thật (ngân hàng cũ)" theo `mode`. Xoá từng bản ghi / xoá hết như hiện tại.
- **Kết quả**: bảng theo phần (đúng / đã trả lời / tổng) + bảng 9 dạng (đúng/tổng), câu "Đây không phải điểm BJT", rồi xem lại từng câu
  có đáp án và giải thích (như hiện tại).
- **SEO/GEO**: mỗi trang bộ đề có title ≤ 60 ký tự, meta 120–160 ký tự, canonical, OG, JSON-LD `Quiz` (`inLanguage` `ja`,
  `educationalLevel` "J5–J1+"), BreadcrumbList; vào `sitemap.xml` và `llms.txt` khi đã dựng; đoạn intro trả lời trực tiếp "đề này là gì".
- **Ngân sách**: trang bộ đề dùng cùng CSS/JS với `/thi-thu/` nên AC-1-18 (CSS + JS < 61 440 byte/trang) không đổi; HTML mỗi trang bộ
  đề ≤ 120 KB sau gzip (80 câu có giải thích; đổi từ ≤ 400 KB HTML thô theo SPEC-9 v4: gzip mức 9, KB = 1024).

## Tiêu chí chấp nhận

- **AC-5-1** Mỗi bộ phát hành (v9: mọi bộ đạt SPEC-7 mục 3) là file `src/content/mock-sets/de-<n>.json`, đúng 80 câu, số câu từng dạng đúng bảng ở Phạm vi, thứ tự
  phần 1 → 3 và thứ tự dạng trong phần đúng bảng; id `d<n>-q01…q80` liên tục. Test: `tests/content.test.mjs`.
- **AC-5-2** Mọi câu qua schema câu hỏi hiện có (`src/lib/schema.mjs`) + `level` ∈ {J5, J4, J3, J2, J1, J1+}; furigana đúng cú pháp cho
  mọi chữ Hán ở `stem`, `options`, `audio[].text`, `passage.lines`; `explanation.options` đủ 4 dòng; đúng 1 đáp án. Test: schema + content.
- **AC-5-3** Không trùng: id duy nhất toàn site; không hai câu nào (mọi câu bộ đề + 55 câu luyện) trùng `stem` + `options` đã chuẩn hoá;
  không dùng lại `passage`, `document`, lời thoại `audio` (trừ câu dẫn ナレーター chuẩn). Test: content.
- **AC-5-4** Độ khó mỗi bộ đúng **bảng khung** ở mục Thiết kế: số câu theo (dạng × nhóm J5–J4 / J3 / J2 / J1 / J1+) khớp từng ô, tổng
  12/24/24/12/8; trong mỗi dạng `level` không giảm theo thứ tự câu (dễ → khó). Trang bộ đề và trang kết quả ghi rõ nhãn level là ước lượng
  của trang, kết quả không phải điểm BJT. `docs/research/04-do-kho-de-thi.md` ghi nguồn và phần suy luận. Test: content (+ build cho dòng chữ).
- **AC-5-5** Kiểm định: mỗi câu có `review.status = "verified"` bởi 2 reviewer khác người soạn, `hash` khớp nội dung hiện tại; build thường
  chỉ dựng trang của các bộ phát hành theo SPEC-7 AC-7-4 (v5, thay "cả 3 bộ"); bộ không draft chưa verified không làm hỏng build;
  chưa có bộ phát hành thì không có trang bộ đề nào (chỉ có trong `--draft`) và `/thi-thu/` giữ Thi nhanh + Thi giờ thật dùng ngân hàng. Test: build + content; `docs/content-review/README.md`
  ghi số câu, số lỗi bắt được theo bộ.
- **AC-5-6** Hình cảnh: mọi câu phần 1 và 状況把握 có `scene.art` trỏ tới hình có trong manifest, **mỗi câu một khoá hình riêng** (không
  trùng khoá hay sha256 với câu nào khác của mọi bộ và 25 câu luyện, SPEC-6); hình mới có `model`, `prompt`, ngày,
  sha256/size khớp, dung lượng ≤ 220 KB (AC-1-24); không emoji. Việc 2 reviewer duyệt ảnh được ghi qua **hash câu**: hash tính cả
  `sha256` ảnh (như câu luyện), reviewer xem ảnh thật khi duyệt câu, nên câu `verified` đúng hash = ảnh đã được duyệt. Test: content
  (khoá/sha256 không trùng, manifest) + content (verified đúng hash có ảnh) + schema test: khoá chờ ảnh được nhận ở chế độ nháp,
  bị từ chối khi không ở chế độ nháp.
- **AC-5-7** Trang `/thi-thu/de-n/`: đồng hồ 45/30/30 phút, ghi rõ đồng hồ phần 1–2 là ước lượng; luật như AC-1-9 (phần 1–2 không quay lại,
  phần 3 quay lại được, hết giờ phần sang phần sau, hết phần 3 tự nộp, nộp sớm có xác nhận); trình phát, furigana, giao diện sáng/tối
  hoạt động như trang khác (AC-1-10, AC-1-31, AC-1-32); không JS vẫn đọc được cả đề. Test: build (HTML có 80 thẻ câu, đồng hồ, chú thích)
  + trình duyệt thật (làm hết một bộ ở chế độ giờ thật có dời đồng hồ: hết giờ từng phần, tự nộp; nộp sớm; 0 lỗi console).
- **AC-5-8** Trang `/thi-thu/`: thẻ Thi nhanh + thẻ mỗi bộ đã dựng; trạng thái mỗi bộ đọc từ lịch sử ("Chưa làm" / "Đã làm n lần · lần gần
  nhất x/80"); nhãn "Gợi ý làm tiếp" ở bộ chưa làm đầu tiên, hết thì bộ lâu chưa làm nhất. Hàm thuần chọn gợi ý có test (`core.test.mjs`).
- **AC-5-9** Kết quả: bảng theo phần và bảng 9 dạng (đúng/tổng), câu "không phải điểm BJT", xem lại từng câu; không có số điểm 0–800 hay level
  ước lượng. Lịch sử lưu `set` và `byType`; trang lịch sử hiện tên bộ đề; bản ghi cũ vẫn hiện đúng; xoá từng bản ghi/xoá hết vẫn chạy.
  Test: hàm thuần (`core.test.mjs`: tính `byType`, đọc bản ghi cũ) + trình duyệt.
- **AC-5-10** SEO/GEO: trang bộ đề có title, meta, canonical, OG, JSON-LD `Quiz` + `BreadcrumbList`, có trong `sitemap.xml` và `llms.txt`
  khi đã dựng; HTML ≤ 120 KB sau gzip (SPEC-9 v4: gzip mức 9, KB = 1024); CSS + JS mỗi trang vẫn < 61 440 byte (AC-1-18); responsive 9 cỡ AC-1-17 không tràn ngang. Test: build + trình duyệt.
- **AC-5-11** SPEC-1 cập nhật: AC-1-22 (thi giờ thật dùng cả ngân hàng) thay bằng tham chiếu SPEC-5; khi có bộ phát hành (v5) thì `/thi-thu/` không
  còn chế độ giờ thật dùng ngân hàng (trước đó vẫn còn); bản ghi lịch sử cũ của chế độ đó vẫn hiện. Test: build.

## Luồng chạy

```mermaid
flowchart TD
  R[Nghiên cứu dạng câu, chủ đề: docs/research] --> W[Soạn câu theo lô ≤ 20 câu: bộ, phần, dạng, level]
  W --> V[validate: schema, furigana, trùng lặp, khung độ khó]
  V --> S{Câu cần hình cảnh?}
  S -->|có: mỗi câu một hình riêng, chưa có hình| G[gen-art.mjs tạo hình theo hạn mức ngày; hết hạn mức thì ghi task, hôm sau tiếp]
  G --> PK[pick: hình vào manifest, hash câu đổi]
  PK --> X
  S -->|không cần hình, hoặc đã có hình| X[review-export lô] --> RA[reviewer A] & RB[reviewer B]
  RA & RB --> AP[review-apply: ghi verified theo hash, gồm sha256 ảnh]
  AP -->|có fail| W
  AP --> B{Có bộ phát hành theo SPEC-7 mục 3: không nháp, đủ 80 câu verified kèm hình, đợt đạt lấy mẫu?}
  B -->|chưa có bộ nào| D[Bộ đề chỉ có trong bản nháp --draft; /thi-thu/ giữ Thi nhanh + Thi giờ thật cũ]
  B -->|có ≥ 1 bộ| SW[Chọn mọi bộ đạt, không cần liên tiếp; bộ chưa đạt ghi lý do, không làm hỏng build]
  SW --> P[Dựng /thi-thu/de-n/ của các bộ phát hành + thẻ ở /thi-thu/, bỏ Thi giờ thật cũ, sitemap, llms.txt]
  P --> U[Người học chọn bộ ở /thi-thu/]
  U --> T[Thi giờ thật 45/30/30: phần 1–2 tuần tự, phần 3 quay lại được]
  T -->|hết giờ phần| T
  T -->|nộp hoặc hết phần 3| K[Kết quả theo phần + 9 dạng, xem lại]
  K --> H[Lưu lịch sử: set, byType] --> U
```

## Kế hoạch làm (thứ tự)

1. Sửa schema/validate/test cho `mock-sets` (AC-5-1…5-4) và máy thi theo bộ, trang chọn, lịch sử, kết quả theo dạng (AC-5-7…5-11) —
   dùng một bộ nháp ngắn để thử.
2. Soạn Đề 1 (80 câu) theo lô, 2 reviewer; tạo hình theo hạn mức rồi duyệt lại câu có hình. Đề 1 có trong `--draft` cho tới khi đạt đủ điều kiện SPEC-7 v13 mục 3, rồi phát hành ngay (v9; v5 từng ghi "không phát hành riêng").
3. Đề 2, rồi Đề 3, cùng quy trình. (v5) Phát hành từng bộ theo SPEC-7 v13 mục 3: bộ nào đạt thì phát hành (v8; v5 từng chờ Đề 1–5) (CHANGELOG).

## Rủi ro

- **Khối lượng**: 80 câu/bộ × 2 reviewer (v6: 30 bộ = 2 400 câu, SPEC-7), ~30 câu/bộ cần hình; mỗi lô có thể phải sửa nhiều vòng. Làm tuần tự từng bộ; bộ nào xong thì phát hành bộ đó (SPEC-7 v13).
- **Độ tự nhiên tiếng Nhật**: chưa có giáo viên bản xứ; giảm bằng 2 reviewer độc lập và quy tắc "phương án nhiễu chắc chắn sai".
- **Độ khó gắn nhãn**: kỳ thi không công bố phân bố độ khó; khung là thiết kế của trang dựa trên phân bố thí sinh, `level` là ước lượng của người soạn, không phải độ khó IRT thật; trang ghi rõ. Khi có dữ liệu tỉ lệ đúng của người dùng có thể hiệu chỉnh.
- **Hạn mức hình** 10.000 neurons/ngày: 90 hình mới (+ hình làm lại) cần nhiều ngày; chữ soạn trước, câu không cần hình duyệt ngay, câu có hình duyệt khi có hình.
- **Người học ở nước ngoài dễ hơn**: thí sinh ngoài Nhật 2023–2025 có ~27% ở J5–J4 (nghiên cứu 04) trong khi khung giữ 15%; giữ khung chung cho mọi bộ để so được, có thể xem lại khi có dữ liệu người dùng.
- **HTML lớn** (80 câu + giải thích): giữ ≤ 120 KB sau gzip (SPEC-9 v4: gzip mức 9, KB = 1024), ảnh `loading="lazy"`.
- **Đổi AC-1-22** (bỏ thi giờ thật dùng ngân hàng): người dùng đã đồng ý; chỉ bỏ khi có bộ phát hành để không lúc nào thiếu chế độ thi theo giờ.

## Câu hỏi mở

- Đã trả lời cả 3 (xem đầu spec). Không còn câu hỏi mở.
