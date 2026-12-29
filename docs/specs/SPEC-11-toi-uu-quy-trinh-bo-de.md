# SPEC-11: Tối ưu quy trình soạn bộ đề (giảm token, tăng chất lượng)

- Trạng thái: Draft (v12 — AC-11-31 chia phần thi vượt 100 000 ký tự thành 2 gói người soạn (thường 4 gói), giữ ngưỡng, người dùng chọn "Chọn A: chia 4 phần" 2026-12-30; v11 — AC-11-30 thêm ≥ 190 mã lớp since 27 trước nhóm 27–30, người dùng chọn "Bổ sung trước" 2026-12-29 sau khi thấy số liệu đã sửa; v10 — AC-11-25 (a)(iii): tỉ lệ thẻ gọn ≤ 96 % đo trên kho cố định Đề 1–21 + level, kiểm mất nội dung vẫn trên cả kho (người dùng chọn A 2026-12-29); v9 — chạy theo nhóm 2–5 bộ (sửa sau cổng spec #442: người ghi file chung chạy từng người một, land không khôi phục file mà review-apply --only, kiểm chỉ mục trước commit, hạ nhóm 5 → 3 và báo, start-batch lỗi thì hoàn tác; sau cổng spec #443: `frames-batch --active` chạy theo tập
lượt để hạ nhóm không kẹt, merge từ chối khi có fixer.json, start-batch chạy luật mã, rủi ro hạ nhóm; người dùng duyệt #403 kèm cách sửa: `x` của `--active` = bộ nhỏ nhất chưa land; sau cổng spec #445: `frames-batch --active` chỉ đòi mọi bộ nhỏ hơn `x` đã có lượt nhóm, test cap đếm bộ đã land): AC-11-26 lập kế hoạch nhóm, AC-11-27 kiểm khung chéo cả nhóm, AC-11-28 duyệt song song + commit lần lượt chỉ giữ thay đổi của bộ, AC-11-29 bước kế tiếp cả nhóm + giới hạn agent + chạy tiếp; v8 — sau Đề 16–20, trước Đề 21 (sửa sau cổng test lần 1: ghi AC-7-1 ≤ 8/chủ đề theo lớp, thêm test thứ tự đếm và planSet maxUses; sửa lý do luật ≤ 8 ở AC-11-23 theo cổng spec #422): AC-11-23 thêm mã tình huống mới theo lớp `since`, AC-11-24 `check` chặn mã tránh / mã vượt số lần, AC-11-25 thẻ khung gọn + lọc frames-old theo họ dạng cho lượt kiểm lại + chia mảnh cho lượt cả bộ; v7 — 5 cải tiến sau đo Đề 12–15, người dùng "Làm ở đây" 2026-12-18: AC-11-18 thu gọn thẻ khung + agent kiểm đọc mỗi file một lần, AC-11-19 kiểm lại khung câu vừa viết lại, AC-11-20 người sửa cập nhật nearest + mã tình huống và check cả bộ kiểm nearest, AC-11-21 kiểm trùng dữ kiện trong cùng bộ, AC-11-22 thêm 2 bậc rút gói người soạn; v6 — AC-11-14 thêm bậc rút trích câu cũ cùng tình huống 600 → 400 ký tự, vì kho chạm ngưỡng 100 000 ở Đề 15 (gói p3 110k), sớm hơn ước tính Đề 20–30; v5 — thêm agent kiểm trùng khung, AC-11-17, người dùng chọn "Thêm agent kiểm" 2026-12-18; v4 — người soạn khai câu gần khung nhất, AC-11-16, sau đo Đề 12; trước đó v3 — 3 cách giảm sau đo Đề 11, người dùng "Làm 3 cách giảm" 2026-12-18: gói duyệt gọn (AC-11-13), danh mục khung cho người soạn (AC-11-14), mỗi bộ một phiên ngắn với `set-pipe next` + runbook (AC-11-15); v2 — sửa theo spec gate lần 1; v1 — spec đầu)
- Task: BL-18 (tiếp BL-8, BL-12)
- Dựa trên: SPEC-5 (khung 80 câu), SPEC-7 (phiếu giao việc, pre-pass, kiểm trùng), SPEC-8 (giai đoạn hình, prompt `p2` kiểu B, AC-8-12)

## Yêu cầu (lời người dùng)

> "hãy phân tích xem có thể tối ưu ở đâu để giảm token cần dùng xuống 10-100 lần nhưng kết quả vẫn tương tự không (không được giảm chất
> lượng mà phải tăng chất lượng lên)" — 2026-12-18
>
> "ok hãy thực hiện theo kế hoạch trên và tạo thử bộ đề 11 rồi đánh giá" — 2026-12-18
>
> (v8) "Bước 0: sửa quy trình trước Đề 21 (SPEC-11 v8)" — phiên điều phối Đề 21–30 giao, 2026-12-23: (1) hầu hết mã tình huống
> đã dùng 6–8 lần, d18-q44 viết lại 5 lần, d20-q61 dùng mã nằm trong `avoidSituations` mà không có test kiểm → thêm mã mới đủ cho 10
> bộ, `set-pipe check` báo lỗi khi dùng mã tránh hoặc mã vượt số lần cho phép (ngoại lệ ghi lý do trong file); (2) token agent kiểm khung
> 161k → 195k theo kho, lượt kiểm lại 170–180k kể cả 1 câu → lọc frames-old theo dạng câu (và chủ đề nếu được), mục tiêu ≤ 160k cho lượt
> cả bộ và nhỏ hơn nhiều cho lượt kiểm lại, không để lọt trùng (đo bằng cặp đã biết: d18-q44 ≈ d4-q40, d20-q61 ≈ d15-q53, d19-q71 ≈ d6-q72).
>
> (v8, quyết định) Cổng spec lần 2 escalate (cách hiểu "≤ 160k" và tổng token); người dùng chọn: "A: Không lọt (Recommended)" — thẻ gọn,
> lượt kiểm lại lọc theo dạng liên quan, chia mảnh frames-old khi > 80k ký tự, mỗi agent ≤ 160k, chấp nhận tổng lượt cả bộ ~210k, không lọc
> thêm theo chủ đề/từ vựng; cặp lọt khi đo tách dữ liệu phải ghi rõ và sửa nếu được — 2026-12-23.
>
> (v9) "Sửa theo nhóm" — người dùng muốn soạn nhanh hơn bằng cách chạy nhiều bộ song song, 2026-12-29 (phiên điều phối giao): lập kế hoạch
> cả nhóm (`start-batch`, ghi `_topics.json` sau mỗi bộ), soạn song song + kiểm trong từng bộ, một lượt kiểm khung chéo cho cả nhóm (câu mới
> với nhau + với câu cũ của bộ đã commit, chia mảnh, không bộ nào vào review trước khi xong, đo bằng cặp đã biết kể cả cặp giữa hai bộ cùng
> nhóm), review song song từng bộ và commit lần lượt (file chung `reviewer-*.json`, README, usage, `_topics.json` chỉ ghi ở bước commit,
> `review-apply` chỉ giữ thay đổi của bộ đang commit), nhóm 2–5 bộ, chạm giới hạn sử dụng thì chạy tiếp từ trạng thái trong `tools/work/`.
>
> (v9, quyết định) Không chung mã trong nhóm 5 bộ là không làm được (5 × 80 = 400 ô > 190 mã lớp 21). Người dùng chọn:
> "A: Nhóm 5, chung có hạn (Recommended)" — nhóm 2–5 bộ; một mã dùng tối đa ⌈số ô của nhóm / 190⌉ lần trong nhóm; hai câu chung mã
> trong nhóm phải khác dạng; lượt kiểm khung chéo so cả 400 câu mới với nhau và đưa sẵn mọi cặp chung mã cho agent kiểm; có test — 2026-12-29.
>
> (v7) Hỏi "có muốn làm 5 cải tiến này ngay tại đây trước khi soạn Đề 16 không?" (5 đề xuất của phiên Đề 15 trong
> `docs/content-review/usage.md`) — người dùng: "Làm ở đây" — 2026-12-18

Kế hoạch đã trình bày: (1) script hoá điều phối, mỗi bộ một phiên ngắn; (2) máy kiểm trước khi Opus duyệt; (3) lọc ảnh bằng máy;
(4) chọn model theo việc; (5) bỏ phần lặp. Mục tiêu đặt ra: 5–10 lần ít token hơn mỗi bộ, chất lượng không giảm.

## Hiện trạng đo được (Đề 1–10)

- Người soạn: 3 agent Opus/bộ, mỗi agent ~220–250k token. Phần lớn là đọc: `de-1.json`, `content-guide.md`, SPEC-5, lướt Đề 1–9,
  `art-prompts.mjs`, README lỗi cũ, rồi tự grep câu cùng tình huống. Mỗi lượt gọi công cụ đọc lại toàn bộ ngữ cảnh đã mở.
- Reviewer: 2 reviewer × (hàng đợi chữ ~120 KB + pre-pass ~110 KB) × 2–4 vòng, tự tìm câu cũ để so trùng; `corpus.txt` 1,9 MB.
- Vòng 1 fail 2–13 câu/bộ; lỗi lặp lại: ruby số đếm, thứ trong tuần sai, lời giải trích câu không có, trùng khung bộ cũ, chữ giả trong hình.
- Hình: vòng 1 hỏng 108/240 (prompt cũ); sau `p2` kiểu B tỉ lệ đạt ~85–90 %.
- Script điều phối nằm ở scratchpad (`pipe.py`, `setup-set.sh`, `merge.py`, `check-fragment.mjs`), không có test, mất khi dọn máy.

Đã thử và **không dùng**: OCR bằng macOS Vision để lọc chữ giả (2026-12-18). Trên 799 ứng viên cũ, chỉ 9 ảnh bị gắn cờ; các ảnh đã biết
là fail vì chữ giả (d8-catalog-room-leaflet, d9-newsletter-ask, d8-two-sample-chairs) gần như đều 0 hộp chữ. Recall quá thấp để thay
mắt reviewer, nên mục (3) của kế hoạch đổi thành: chặn đồ vật hay sinh chữ ngay ở prompt (AC-11-4).

## Phạm vi

1. `scripts/lib/lint.mjs` — luật máy kiểm cho câu và cảnh (AC-11-1 … AC-11-4).
2. `scripts/set-pipe.mjs` — đưa quy trình scratchpad vào repo, có test: `start`, `check`, `merge`, `review`, `record`, `status`.
   Thư mục làm việc `tools/work/de-<n>/` (gitignore). Mỗi lệnh in ngắn (≤ 15 dòng).
3. `docs/pipeline/author-brief.md`, `docs/pipeline/review-brief.md` — brief cố định trong repo (để prompt agent ngắn và giống nhau giữa
   các bộ). Gộp các bài học của Đề 4–10 đang nằm rải trong brief scratchpad.
4. Gói ngữ cảnh: người soạn và reviewer nhận **một file** chứa đủ thứ cần đọc (câu cùng tình huống, câu gần nhất, ví dụ định dạng, nhân
   vật, kết quả máy kiểm), thay vì tự mở và tìm trong cả kho.
5. `docs/content-review/usage.md` — ghi token từng pha của mỗi bộ để đo.
6. Chạy thử Đề 11 theo quy trình mới và đánh giá (AC-11-9, AC-11-10).

Giữ nguyên (không nới): 2 reviewer Opus độc lập, khác người soạn, pass đúng hash cho mọi câu; người soạn Opus; pre-pass câu có hình;
mọi kiểm tra của `validate.mjs` và `scaleErrors`; luật phát hành SPEC-7/SPEC-8.

Không làm: đổi schema câu hỏi; chạy tạo hình trong `set-pipe` (vẫn là `gen-art.mjs`, đọc `.env`); sửa lại nội dung Đề 1–10 theo luật mới
(chỉ báo số vi phạm cũ để tham khảo).

## Tiêu chí chấp nhận

- **AC-11-1 (ruby số đếm)** Trong stem/options/audio/document/passage, chữ số đứng ngay trước ruby `{…|…}` (số nằm ngoài ruby) là lỗi khi
  phần đọc trong ruby không bắt đầu bằng cách đọc gốc của đơn vị, hoặc khi số đổi âm theo bảng (n = số, d = chữ số tận cùng):

  | Đơn vị (đọc gốc) | Đổi âm khi |
  |---|---|
  | 分 ふん | d ∈ {1,3,4,6,8,0} |
  | 時 じ | d ∈ {4,7,9} |
  | 日 にち | n ∈ 1–10, 14, 20, 24 |
  | 月 がつ | n ∈ {4,7,9} |
  | 人 にん | n = 1, n = 2, hoặc d = 4 |
  | 年 ねん | d = 4 |
  | 回 かい, 個 こ, 件 けん, か月/ヶ月 かげつ | d ∈ {1,6,8,0} |
  | 本 ほん, 杯 はい, 匹 ひき, 階 かい | d ∈ {1,3,6,8,0} |
  | 泊 はく | d ∈ {1,3,4,6,8,0} |
  | 足 そく | d ∈ {1,3,8,0} |
  | 冊 さつ, 歳 さい, 週 しゅう | d ∈ {1,8,0} |
  | 円 えん | d = 4 |

  Đơn vị là ký tự đầu của phần gốc ruby, nên `{時間|じかん}`, `{日間|にちかん}` tính theo 時, 日.
 Số ngoài ruby với cách đọc đều (`10{枚|まい}`, `11{時|じ}`) không lỗi.
  Test: ca đúng/sai cho từng đơn vị; chạy trên Đề 1–10 in số vi phạm cũ (không chặn).
- **AC-11-2 (thứ trong tuần)** Mọi cặp `M月D日（曜）` trong một câu (sau khi bỏ ruby) phải cùng khớp lịch của ít nhất một năm 2024–2030;
  không có năm nào khớp thì lỗi. Test: một ca khớp 2026, một ca hai cặp mâu thuẫn nhau.
- **AC-11-3 (lời giải trích dẫn)** Mỗi đoạn 「…」 trong `explanation` (bỏ ruby, bỏ khoảng trắng; bỏ qua đoạn có 〜/～/…) phải xuất hiện trong
  stem/options/audio/document/passage của chính câu; không thấy thì **cảnh báo** (không chặn), đưa vào gói duyệt để reviewer xem.
  Test: ca có, ca không có, ca 〜.
- **AC-11-4 (cảnh không sinh chữ)** Mỗi khoá cảnh mới của bộ ≥ 11 phải có `p2`, `p2Errors` rỗng, prompt ≤ 2048 ký tự, câu tay áo và câu
  "plain" theo luật AC-8-12, và không có từ chỉ đồ vật hay bị vẽ chữ (catalog(ue), menu, newsletter, leaflet, flyer, brochure, poster,
  sign(board), whiteboard, blackboard, calendar, clock, notice, label, name tag, banner, magazine, newspaper; số nhiều cũng tính) trừ khi
  đi kèm "blank"/"plain" trong cùng câu. Không có ngoại lệ "cần đồng hồ/lịch để trả lời": luật sẵn có (SPEC-6/SPEC-8) cấm câu cần đọc chữ/số
  trong hình; giờ, ngày đưa vào lời thoại hoặc trường `document`. Test: ca đạt, ca có `calendar`, ca thiếu câu tay áo khi có suit.
- **AC-11-5 (`start`)** `set-pipe start <n>` ghi phiếu giao việc (gọi `plan-set --write`), đáp án vị trí (hạt giống = n, mỗi vị trí 20
  lần, không 4 câu liền cùng vị trí) và 3 gói người soạn `pack-p{1,2,3}.md`. Mỗi gói có: bảng giao việc của phần đó, mọi câu cũ cùng mã
  tình huống (dạng rút gọn: bỏ ruby, stem + options + vị trí đáp án + scene.vi), một câu mẫu định dạng cho mỗi dạng của phần, danh sách
  nhân vật/extra, luật tay áo/plain. Gói ≤ 80 000 ký tự (v3: ≤ 100 000, xem AC-11-14). Test: đáp án đúng luật và lặp lại được; gói có mọi câu cùng tình huống.
- **AC-11-6 (`check`)** `set-pipe check <n> <file>` chạy trên một mảnh đề; `set-pipe check <n>` (không file) chạy trên cả
  `de-<n>.json` (bước V của lưu đồ, sau merge và sau mỗi lần sửa): các kiểm của `check-fragment` cũ (validateQuestion, furigana,
  khoá cảnh mới, trùng chéo trường, trùng gần) + AC-11-1 … AC-11-4 + vị trí đáp án đúng như `answers.json`. In `✓ không lỗi` hoặc từng lỗi
  một dòng, cảnh báo AC-11-3 in riêng. Test: mảnh có lỗi ruby, sai vị trí đáp án → in lỗi; mảnh sạch → ✓.
- **AC-11-7 (`merge`)** `set-pipe merge <n>` ghép `frag-p{1,2,3}.json` thành `src/content/mock-sets/de-<n>.json` (`draft: true`, id
  q01–q80 đúng thứ tự) và chèn cảnh vào `MOCK_SCENES` của `art-prompts.mjs` sau khối của bộ trước; chạy lại cho kết quả như nhau.
  Test: ghép 2 lần cho cùng file; thiếu câu thì báo lỗi, không ghi.
- **AC-11-8 (`review`)** `set-pipe review <n> <vòng>` tạo `review-r<vòng>.json`: đúng các câu của bộ chưa có 2 pass trên hash hiện tại.
  Câu có ảnh → `kind: question` (hash chính thức, có đường dẫn ảnh); câu chờ ảnh → `kind: prepass` (prepassHash, kèm prompt); câu chữ →
  `kind: question` (v3: compare/similar theo AC-11-13; v4: + câu khai nearest, AC-11-16). "Đủ 2 pass" = dòng mới nhất của reviewer-a và của reviewer-b cho câu đều pass đúng hash (cùng luật `review-apply`).
  Mỗi mục có `compare` (v3: ≤ 2 câu rút gọn + `similar` 5 dòng, xem AC-11-13; rút gọn từ kho, gồm cả câu khác cùng bộ: cùng mã tình huống trước, rồi câu gần nhất theo Jaccard 4-gram) và
  `lint` (cảnh báo AC-11-3). Test: mục đã đủ 2 pass không vào; mục prepass có prompt; compare ≤ 2 khi không có nearest/frameSuspect (v5: giới hạn compare theo AC-11-17).
- **AC-11-9 (`record`)** `set-pipe record <n> <vòng>` đọc `r<vòng>-a.json`, `r<vòng>-b.json`, từ chối (không ghi gì) nếu thiếu mục, hash
  khác gói, reviewer sai tên, result ngoài pass/fail; nếu hợp lệ thì nối dòng vào `reviewer-*.json` (kind question) hoặc `prepass-*.json`
  (kind prepass) và in mỗi câu fail một dòng. Test: hash sai → từ chối, không đổi file; hợp lệ → số dòng tăng đúng.
- **AC-11-10 (đo)** `docs/content-review/usage.md` có bảng theo bộ: token agent từng pha (soạn, duyệt chữ từng vòng, hình, gate), số vòng,
  số câu fail vòng 1, % hạn mức 5 giờ/tuần trước–sau. Đề 11 có đủ dòng. Mốc so sánh: ước tính Đề 10 (~1,5 triệu token/bộ).
- **AC-11-11 (chất lượng Đề 11)** Đề 11 qua đủ cổng như mọi bộ (2 reviewer pass mọi câu đúng hash, validate, test, build). Đánh giá báo
  cáo: số câu fail vòng 1 so với Đề 6–10, token/bộ so với mốc. Đây là kết quả đo, không phải điều kiện ép số liệu.

- **AC-11-12 (điều kiện phát hành Đề 11 theo luật cũ)** `_plan.json` `targetSets` = 30 (20 bộ người dùng định làm thêm; `planAhead` từ
  11 tới 30 không thiếu tình huống — test AC-7-1 vẫn xanh). Giai đoạn hình chạy theo từng bộ như Đề 3–10 (quyết định "xong đề nào cho dùng
  đề đó", BL-16), không chờ cả đợt; `imageGate` của `set-status` chỉ là thông tin. Trước khi bỏ `draft`, đợt 3 (Đề 11–15) có mẫu reviewer 3
  (`samples.json`) ≥ 40 câu thuộc đợt 3, lỗi ≤ 5 % (`releasableSets` chặn nếu thiếu — không đổi luật này). Khi Đề 12–15 phát hành sau,
  mẫu đợt 3 được lấy lại có cả câu của chúng (`waveSample` chỉ dùng mẫu cuối: mẫu mới < 40 câu hoặc lỗi > 5 % sẽ gỡ cả Đề 11 —
  luật cũ, chấp nhận). Test: `releasableSets` hiện có (AC-7-7) phủ; thêm kiểm `targetSets` = 30.

- **AC-11-13 (gói duyệt gọn, v3)** Mỗi mục của gói duyệt có `compare` ≤ 2 câu (cùng mã tình huống trước, rồi Jaccard), mỗi câu rút gọn
  ≤ 400 ký tự theo thứ tự ưu tiên stem → phương án + đáp án → cảnh/tài liệu/bài/lời thoại (để không mất điểm kiểm khi cắt), cộng `similar`
  = 5 câu giống tiếp theo, mỗi câu một dòng ý chính ≤ 90 ký tự (reviewer grep câu đầy đủ khi nghi trùng); JSON gói không thụt lề.
  Đo trên Đề 11 vòng 1: phần câu hỏi + prompt (~145k ký tự) không cắt được, nên gói chỉ nhỏ hơn ~18 % (275 605 → ~226 000); AC yêu cầu
  ≥ 15 %. Trên 4 câu trùng khung của vòng 1 Đề 11 (q41, q45, q75, q76), câu cũ bị trùng nằm trong `compare` hoặc `similar` (vị trí 3–4).
  (v4/v5: câu khai nearest và câu bị nghi đứng đầu khi có; giới hạn compare theo AC-11-17.) Test: compare ≤ 2 khi không có nearest/frameSuspect, mỗi câu ≤ 401 ký tự, similar ≤ 5 dòng ≤ 90; gói Đề 11 ≤ 85 % của 275 605; 4 câu trùng khung có trong compare/similar.
- **AC-11-14 (danh mục khung, v3)** Mỗi gói người soạn có mục "Khung đã dùng" liệt kê MỌI câu của các bộ khác và câu luyện cùng dạng với
  các ô của phần đó, mỗi câu một dòng ≤ 90 ký tự (id + ý chính: dòng audio/bài đầu hoặc stem, bỏ ruby), để tránh trùng khung khác mã tình
  huống (4/9 lỗi vòng 1 Đề 11). Gói ≤ 100 000 ký tự (nới từ 80 000 ở AC-11-5); vượt thì dòng khung rút còn 60 ký tự, vẫn vượt thì
  (v6) trích câu cũ cùng tình huống rút từ 600 còn 400 ký tự (giữ câu hỏi + phương án + đáp án trước), vẫn vượt thì `start` báo lỗi và chia phần cho
  nhiều người soạn hơn (v3 ước tính kho chạm ngưỡng quanh Đề 20–30; thực tế chạm ở Đề 15: p3 110k → 89k sau bậc v6). Test: mọi câu cùng dạng của bộ khác có dòng trong gói; gói
  ≤ 100 000; (v6) dòng khung 60 vẫn vượt thì mọi trích câu cũ ≤ 400 ký tự.
- **AC-11-15 (mỗi bộ một phiên, v3)** `set-pipe next <n>` đọc trạng thái (thư mục làm việc, mảnh đề, de-n.json, gói/kết quả duyệt từng vòng,
  hàng đợi hình) và in đúng bước kế tiếp (lệnh cần chạy hoặc agent cần giao, kèm file đầu vào/ra), ≤ 6 dòng. `docs/pipeline/runbook.md`
  ghi prompt mở phiên mới cho một bộ, thứ tự bước, luật báo cáo ngắn. Test: `next` trả đúng bước ở các trạng thái: chưa start → start;
  thiếu mảnh → giao người soạn phần thiếu; đủ mảnh chưa merge → merge; có gói vòng k chưa có kết quả → giao 2 reviewer; có kết quả chưa
  record → record; record còn fail → sửa câu fail; xong chữ → tạo hình / chờ hạn mức.
- Đo lại ở Đề 12 (AC-11-10): so token agent và % hạn mức với Đề 11.
- **AC-11-16 (khai câu gần khung nhất, v4)** Đo Đề 12: 6/80 câu trùng khung dù cả 6 câu cũ đều có trong "Khung đã dùng" (người soạn
  không đối chiếu); n-gram không tách được (10 cặp trùng thật có Jaccard 4-gram 0,03–0,19, trong khi câu sạch có trung vị 0,05, p95 0,21);
  một agent kiểm riêng bắt 5/6 nhưng tốn ~149k token và nêu thêm 19 cặp đáng ngờ. Nên với Đề ≥ 13: mảnh đề có `nearest`
  = `{ "<id câu>": "<id câu cũ>: <khác ở đâu, ≥ 10 ký tự>" }` cho MỌI câu; `check <n> <frag>` (chỉ dạng có file mảnh; `check <n>` cả bộ
  không kiểm) báo lỗi khi thiếu, khi id không phải id của một câu thuộc bộ khác hoặc câu luyện, hoặc lý do quá ngắn; và CẢNH BÁO (`!`) khi id
  khai không nằm trong 10 câu gần nhất máy tìm (cùng mã tình huống rồi Jaccard) — lời khai có thể đối phó, reviewer xem kỹ; `merge` ghi `nearest.json` vào thư mục làm việc (không vào de-n.json); `review` đặt câu cũ
  đó (rút gọn ≤ 400 như AC-11-13) đứng đầu `compare` (giới hạn compare theo AC-11-17) và kèm `nearest` = lời khai; `similar` 5 dòng giữ
  nguyên để reviewer không chỉ nhìn câu người soạn chọn. Lời khai buộc người soạn đối chiếu; việc phát hiện trùng khung bằng máy là
  AC-11-17 (agent kiểm riêng, người dùng chọn ở v5). Test: nearestErrors bắt thiếu / id lạ / lý do ngắn; check frag Đề ≥ 13 thiếu nearest
  thì exit 1, khai câu ngoài top 10 thì cảnh báo; merge ghi nearest.json (de-n.json không có `nearest`); review đưa câu khai lên đầu compare
  đúng một lần.
- **AC-11-17 (agent kiểm trùng khung, v5)** Người dùng chọn thêm agent kiểm riêng (thử trên Đề 12 vòng 1: bắt 5/6 câu trùng thật, ~149k
  token, nêu thêm 19 cặp đáng ngờ). Với Đề ≥ 13, sau `merge` + `check` và trước vòng duyệt 1: `set-pipe frames <n>` ghi
  `frames-new.md` (mọi câu của bộ) và `frames-old.md` (mọi câu bộ khác + câu luyện, theo dạng), mỗi câu một thẻ (v5: ý chính ≤ 90
  + đáp án đúng ≤ 40; v7 thu gọn theo AC-11-18); một agent Opus riêng theo `docs/pipeline/frame-check-brief.md` ghi `frames.json` = `[{id, old, why}]`.
  `next` (4 trạng thái, theo thứ tự; v7 thêm lượt kiểm lại theo AC-11-19): chưa có frames.json → in lệnh frames + prompt agent kiểm; frames.json sai định dạng (id không thuộc
  bộ, old không phải câu cũ, thiếu why) → giao lại; có câu bị nghi mà chưa có `frames-fixed.md` → prompt 1 người soạn viết lại hoặc ghi
  lý do giữ (máy không chấm lý do; reviewer chấm vì câu bị nghi luôn có `frameSuspect` ở vòng 1); `[]` hoặc đã có frames-fixed.md → review 1.
  **Giới hạn compare (thay cho AC-11-8/13/16):** "câu đầu" = câu khai nearest (nếu có) + tối đa 2 câu bị nghi khác nhau; compare = câu đầu
  rồi câu máy tìm (AC-11-13), không lặp id, tối đa min(4, số câu đầu + 2). Vậy: không nearest/không nghi ≤ 2; có nearest ≤ 3; có câu nghi
  ≤ 4. Mục bị nghi có `frameSuspect` = ["<old>: <why>"].
  Đạt (đo ở Đề 13, ghi `docs/content-review/usage.md`): agent kiểm ≤ 160k token; ≤ 2/80 câu fail vì trùng khung ở vòng 1 — phiên điều
  phối phân loại theo note fail của reviewer có nói giống/trùng một câu cũ (Đề 12: 6/80). Không đạt thì báo người dùng.
  Test: framesErrors 3 ca âm + không phải mảng; frameCard ≤ 135 (v7: ≤ 102); frames ghi đủ thẻ mọi câu; next đủ 4 trạng thái; review đưa câu nghi
  lên đầu compare, kèm frameSuspect, mục khác vẫn ≤ 2.

### v7 — 5 cải tiến sau đo Đề 12–15

Số đo (usage.md): agent kiểm khung 181k / 207k token (Đề 14 / 15), vượt ngưỡng 160k và tăng theo kho; Đề 15 q16 và q47 sau khi viết
lại lại trùng khung câu cũ khác (thêm 1 vòng duyệt); q47 vòng 1 trùng dữ kiện với q39 cùng bộ; q16 người sửa không cập nhật mã tình
huống; gói người soạn p2 Đề 15 = 93,6k, sát 100 000.

- **AC-11-18 (thu gọn đầu vào agent kiểm)** Thẻ khung = ý chính ≤ 70 + " ⟶ " + đáp án đúng ≤ 28 (từ 90 + 40): `frames-old.md` nhỏ hơn
  ≥ 5 % (đo trên kho hiện tại: 101 228 → 95 428 ký tự dòng thẻ). `frame-check-brief.md`: đọc mỗi file thẻ đúng một lần, cả file trong
  một lần Read, không grep, không mở câu đầy đủ, ghi kết quả bằng một lần Write. Đạt (đo ở Đề 16, ghi usage.md): agent kiểm lượt đầu
  ≤ 160k token. Không đạt thì báo người dùng kèm số đo (không tự hạ chất lượng). Test: frameCard ≤ 102; frames-old (dòng thẻ) ≤ 95 %
  độ dài thẻ 90 + 40 trên cùng kho.
- **AC-11-19 (kiểm lại khung câu vừa viết lại)** Đề ≥ 13. Người sửa ghi `frames-fixed.md` mỗi câu một dòng `- <id>: viết lại` hoặc
  `- <id>: giữ: <lý do>`. (a) Trước vòng 1: câu ghi "viết lại" → `next` in `set-pipe frames <n> pre <id,…>` + prompt agent kiểm →
  `frames-pre.json`; có câu nghi mà chưa có `frames-pre-fixed.md` → prompt người soạn; xong → review 1. (b) Sau vòng k ≥ 1: câu có
  trong `fails-r<k>.md` và đã đổi hash → trước review k+1 kiểm lại tương tự với tag `r<k>` (`frames-r<k>.json`, `frames-r<k>-fixed.md`);
  câu đổi hash mà không fail (vd có ảnh mới) không kiểm lại. Mỗi lượt kiểm lại chỉ một lần (sau đó đi tiếp dù vẫn còn nghi — reviewer
  chấm). `frames <n> <tag> <ids>` ghi `frames-new-<tag>.md` = các câu đó + danh sách các câu khác của bộ (để so trong bộ, AC-11-21),
  dùng chung `frames-old.md`; tag chỉ `pre` hoặc `r<k>`, id phải thuộc bộ. `frameSuspect` gộp mọi lượt (`frames.json`, `frames-pre.json`,
  `frames-r<k>.json`), giới hạn compare giữ như AC-11-17. Test: next in đúng lệnh pre/r1 chỉ cho câu viết lại/câu fail đã sửa; câu
  "giữ" không kiểm lại; có file kết quả rỗng → review; frameSuspect vòng 2 gồm cặp từ frames-r1.json.
- **AC-11-20 (người sửa cập nhật nearest + mã tình huống)** Mọi prompt sửa (`next` sau kiểm khung và sau vòng k) yêu cầu: câu viết lại
  thì cập nhật dòng của nó trong `nearest.json` và kiểm mã tình huống trong `_topics.json` (lệch nội dung thì đổi sang mã khớp, ≤ 3 câu/
  chủ đề, nêu trong câu trả lời). `set-pipe check <n>` cả bộ (Đề ≥ 13, có `nearest.json`) chạy nearestErrors cho mọi câu. Máy không
  chấm mã tình huống có khớp nội dung (reviewer chấm). Sửa kèm: `check` lỗi đặt `process.exitCode` thay cho `process.exit(1)` để không
  cắt stdout qua pipe. Test: prompt có `nearest.json` và `_topics.json`; check cả bộ báo "thiếu nearest" và vẫn in dòng tổng.
- **AC-11-21 (trùng dữ kiện trong cùng bộ)** `frame-check-brief.md`: so các câu mới với nhau; hai câu cùng bộ cùng dữ kiện (cùng quy
  định, mốc ngày, việc) cũng ghi, `old` = id câu kia của bộ. `framesErrors` nhận `old` là câu cũ hoặc câu khác cùng bộ (không phải
  chính nó). Prompt sửa nói rõ trường hợp này. Test: frames.json có cặp cùng bộ hợp lệ, cặp với chính nó lỗi; review đưa câu cùng bộ
  lên đầu compare kèm frameSuspect.
- **AC-11-22 (thêm bậc rút gói người soạn)** Bậc rút AC-11-14 thành 5 bậc [dòng khung, trích câu cũ]: [90, 600] → [60, 600] →
  [60, 400] → [60, 300] → [45, 300]; vẫn vượt 100 000 thì `start` báo lỗi (như cũ, cần chia phần — để sau). Test: bậc 4 trích câu cũ
  ≤ 300, bậc 5 dòng khung ≤ 45, mỗi bậc ngắn hơn bậc trước.

### v8 — mã tình huống mới và lọc thẻ khung (trước Đề 21)

Số đo (2026-12-23, kho Đề 1–20 + câu luyện, 1 584 câu cũ khi kiểm Đề 20):
- 214 mã tình huống, lần dùng 6/7/8 = 4/104/106 mã. `validateTopics` buộc lệch lần dùng ≤ 3 trên cả danh mục (`SITUATION_SPREAD`), nên
  thêm mã mới (0 lần) sẽ làm hỏng kiểm này — phải đổi cách tính (AC-11-23).
- Mã tránh đã bị dùng sau khi vào danh sách: business-card-customer-list (tránh từ Đề 14) ở d18-q27, d19-q78, d20-q42;
  lunch-phone-duty-swap (từ Đề 18) ở d20-q61; phone-absent-colleague (từ Đề 19) ở d19-q48. `planSet` chỉ xếp mã tránh sau cùng nên khi
  mọi mã đều mòn như nhau vẫn chọn chúng.
- 193 cặp trùng khung khác bộ do agent kiểm khung Đề 13–20 nêu (`frames*.json`) + d19-q71 ≈ d6-q72 (reviewer) = 194 cặp đã biết
  (`scripts/lib/frame-pairs.json`, `FRAME_REL` dựng lúc chạy từ file này; tính cả câu luyện j*/dmau làm câu cũ). Trên 194 cặp: chỉ 105 cùng dạng, 125 cùng chủ đề (theo
  `assign`), 70 cùng cả hai. d18-q44 ≈ d4-q40 khác dạng
  (総合聴読解 / 資料聴読解) và khác chủ đề (workplace-relations / phone-messages); d20-q61 ≈ d15-q53 khác dạng (表現読解 / 語彙・文法) và khác
  chủ đề. Thêm câu gần theo từ vựng (tf-idf, Jaccard 2-gram, top 100) cũng chỉ lên 93 %; d18-q44 ≈ d4-q40 xếp hạng ~500. **Lọc theo chủ đề
  hoặc theo một dạng sẽ để lọt cặp đã biết, nên không dùng.**
- Theo dạng, cặp nối thành 3 cụm: 場面把握 chỉ với chính nó; 語彙・文法 chỉ với 語彙・文法/表現読解; 6 dạng tình huống (発言聴解, 総合聴解,
  状況把握, 資料聴読解, 総合聴読解, 総合読解) nối dày với nhau và vài cặp với 表現読解. Bảng `FRAME_REL` (đối xứng) dựng từ cặp tới Đề 17 bắt
  92/93 cặp của Đề 18–20, dựng tới Đề 18 bắt 65/66 cặp của Đề 19–20 (sót d19-q80 ≈ d12-q36, 総合読解/資料聴読解); bảng một chiều kém hơn
  (89/93, 64/66). Cặp lọt khi đo tách dữ liệu là **d19-q80 ≈ d12-q36** (総合読解 / 資料聴読解, cặp đầu tiên nối hai dạng này). Bảng dùng thật
  dựng từ cả 194 cặp nên đã có cạnh 総合読解 ↔ 資料聴読解: trên cặp đã biết không lọt cặp nào (0/194); lỗ còn lại là cặp khác dạng **chưa gặp**,
  không sửa trước được — ghi ở Rủi ro. Tỉ lệ độ dài phần câu cũ giữ lại theo dạng (frames-old Đề 20, bảng đầy đủ): 場面把握 5 %, 語彙・文法 24 %, 表現読解 57 %,
  6 dạng tình huống 70–83 %.
- Ước token agent kiểm khung ≈ 1,38 × số ký tự câu cũ + phần cố định (khớp Đề 16 → Đề 20: +24,6k ký tự → +34k token). Kho tăng 80
  câu/bộ nên mọi cách không bỏ câu cũ đều tăng theo kho; chỉ chia mảnh giữ được mỗi agent dưới ngưỡng.
- Thẻ v7: 97 câu 場面把握 lặp lại đề "写真の様子を…" 26 ký tự; nhiều dòng mở bằng lời chào / ngoặc vai ("（取引先へ）", "もしもし",
  "お疲れさまです", "いつもお世話になっております"…) không mang khung.

- **AC-11-23 (mã tình huống mới, lớp `since`)** `_topics.json` có ≥ 190 mã mới (≥ 5 mã mới cho mỗi chủ đề trong 38 chủ đề), mỗi mã có
  `since: 21`, id và tên không trùng mã cũ (tên so sau khi bỏ dấu cách/hoa thường), `field`/`task`/`role` thuộc bộ giá trị đang dùng,
  mỗi mã là việc công sở có thật trong môi trường thi BJT (tên nói rõ ai làm gì). `validateTopics` tính lệch lần dùng ≤ 3 **trong từng
  lớp** (mã cùng `since`; không có `since` = lớp 1) thay vì cả danh mục; luật cũ giữ nguyên trong lớp 1. Giới hạn "mỗi chủ đề ≤ 8 tình
  huống" của SPEC-7 AC-7-1 cũng áp **cho từng lớp** (lớp 1 vẫn ≤ 8 như cũ, lớp 21 ≤ 8): ≥ 5 mã mới mỗi chủ đề cộng mã cũ sẽ vượt 8 nếu
  tính cả danh mục, mà mục đích của giới hạn (SPEC-7: mỗi bộ ≤ 3 câu/chủ đề nên chủ đề có quá nhiều mã không dùng đều được và làm
  lệch lần dùng vượt 3) chỉ cần giữ trong từng lớp vì lệch lần dùng đã tính theo lớp. Mô phỏng `planAhead` Đề 21–30
  xanh; theo mô phỏng (và `plan-set` thật), Đề 21–30 chỉ dùng mã lớp 21, mỗi mã ≤ 5 lần tới Đề 30, không chạm mã cũ.
  Test: danh mục thật có ≥ 190 mã `since: 21`, ≥ 5/chủ đề, tên/id không trùng; mô phỏng 21–30 chỉ dùng mã lớp 21, ≤ 5 lần, không mã tránh;
  `validateTopics` lớp mới 0 lần không lỗi lệch, nhưng lệch > 3 trong một lớp vẫn lỗi; test AC-7-1 kiểm ≤ 8 tình huống/chủ đề trong
  từng lớp.
- **AC-11-24 (`check` chặn mã tránh và mã vượt số lần)** `_plan.json` thêm `maxSituationUses` (= 8, mức cao nhất hiện có), `avoidSince`
  (mã → số bộ bắt đầu tránh: business-card-customer-list 14, lunch-phone-duty-swap 18, phone-absent-colleague 19) và
  `situationExceptions` (id câu → lý do ≥ 10 ký tự). `situationErrors(ids, {assign, situations, avoid, avoidSince, maxUses, exceptions})`
  báo lỗi cho câu (a) dùng mã trong `avoidSituations` khi số bộ ≥ `avoidSince` của mã (không ghi = luôn tránh), (b) là lần dùng thứ
  > `maxSituationUses` của mã (đếm theo thứ tự số bộ rồi số câu, mọi dòng `assign`), (c) trỏ tới mã không có — trừ câu có trong
  `situationExceptions`; lý do ngoại lệ < 10 ký tự cũng là lỗi. `set-pipe check <n> [mảnh]` chạy kiểm này cho câu của bộ (đọc `assign`
  hiện tại, vì người sửa có thể đổi mã). `planSet` nhận `maxUses`: mã đã đủ số lần xếp sau cùng như mã tránh. 5 câu cũ vi phạm (d18-q27,
  d19-q48, d19-q78, d20-q42, d20-q61) vào `situationExceptions` với lý do (đã qua 2 reviewer, mã được chọn vì danh mục cạn trước v8).
  Test: các ca a/b/c + ngoại lệ + lý do ngắn; thứ tự đếm (b) đúng khi `assign` không theo thứ tự; `planSet` với `maxUses` chọn mã chưa đủ
  lần trước mã đã đủ (và chỉ dùng mã đã đủ khi hết lựa chọn); kho thật không còn vi phạm ngoài ngoại lệ; `check` mảnh dùng mã tránh → exit 1 có dòng lỗi.
- **AC-11-25 (thẻ khung gọn, lọc theo dạng liên quan, chia mảnh)** (a) `frameCard`: bỏ đề chung của 場面把握 (thẻ chỉ còn đáp án đúng) và bỏ phần mở
  không mang khung ở đầu ý chính (ngoặc vai đầu dòng, lời chào, もしもし, tên + さん…); giới hạn 70 + 28 giữ như v7. (b) Lượt kiểm lại
  (`frames <n> <tag> <ids>`) ghi `frames-old-<tag>.md` chỉ gồm câu cũ thuộc các dạng trong `FRAME_REL` của dạng các câu kiểm lại; "Các câu khác
  của bộ" giữ đủ (để bắt trùng dữ kiện trong bộ, AC-11-21). `FRAME_REL` = với mỗi dạng, mọi dạng có cặp đã biết với nó (tính cả hai chiều),
  dạng không có dữ liệu thì không lọc. (c) Lượt cả bộ (`frames <n>`) không lọc (bộ có đủ 9 dạng; hợp `FRAME_REL` của 9 dạng là cả kho). File câu cũ
  của mỗi lượt (cả bộ hoặc kiểm lại) chia thành k = ⌈độ dài / 80 000⌉ mảnh liền nhau theo dạng (`SET_PIPE_FRAMES_MAX` chỉ để test): k = 1 giữ tên cũ (`frames-old.md` → `frames.json`; kiểm lại `frames-old-<tag>.md` → `frames-<tag>.json`); k > 1 ghi `frames-old[-<tag>]-s<i>.md`, mỗi agent đọc file câu mới + một mảnh và ghi `frames[-<tag>]-s<i>.json`. `next` in lệnh + k prompt (giao song song);
  lượt xong khi đủ k file hợp lệ; `frameSuspect` và bước sửa gộp mọi mảnh. Mỗi câu cũ nằm trong đúng một mảnh (không mất cặp nào).
  Đạt (đo bằng máy, trước Đề 21): (i) đo tách dữ liệu — `FRAME_REL` dựng từ cặp tới Đề 18 bắt ≥ 98 % cặp Đề 19–20 (hiện 65/66), và bảng
  dùng thật (dựng từ cả 194 cặp, thêm cặp mới khi phát hiện) có câu cũ của mọi cặp đã biết trong file kiểm lại câu mới tương ứng; (ii) độ dài
  file câu cũ của lượt kiểm lại 1 câu so với frames-old v7 cùng kho: 場面把握/語彙・文法 ≤ 40 %, 表現読解 ≤ 60 %, 6 dạng tình huống ≤ 85 %;
  (iii) thẻ gọn ≤ 96 % độ dài thẻ v7 **tính trên kho lúc chốt v8: Đề 1–21 + các level, danh sách bộ cố định trong test, không suy ra từ kho hiện tại** (v10, người dùng chọn A 2026-12-29: "A: Đo trên đề cũ" — đo trên cả kho thì tỉ lệ trôi theo số bộ: 0,9600 ở Đề 23, 0,9603 khi thêm Đề 24, 0,9606 với Đề 24–26, chặn land dù thẻ không đổi) (đo khi code: 95,8 %; giữ 70 ký tự sau khi bỏ phần mở — hạ còn 62 thì đạt 92 % nhưng 434/1 558 thẻ mất trung bình 6 ký tự cuối, không làm; phần mở chỉ bỏ ngoặc người nhận thuần (（課長に）, （取引先へのメール）, （社内通知）…) và lời chào / tên + さん khi có dấu câu ngay sau; cổng code lần 1–2 thấy bỏ rộng hơn làm mất tên chủ ngữ (d15-q35) và ngoặc tình huống (d10-q54, d15-q60)), và không thẻ nào mất nội dung so với v7 (cả đuôi lẫn đầu) — phép kiểm này vẫn chạy trên **cả kho hiện tại**; mảnh tính cả dòng tiêu đề dạng; (iv) mỗi mảnh ≤ 80 000 ký tự — áp cho cả lượt cả bộ và lượt kiểm lại (file lọc vượt ngưỡng cũng chia).
  **Token: "≤ 160k" là mỗi agent** (như AC-11-18 v7; người dùng chọn phương án A 2026-12-23): ước ≤ 1,38 × 80k + phần cố định ≈ 135k/agent lượt cả bộ, ≤ 100k/agent lượt
  kiểm lại (file lọc ≤ 60k ký tự/mảnh ở Đề 21). Tổng lượt cả bộ ước Đề 21 ≈ 2 × 105k ≈ 210k (v7 ước ≈ 205k), Đề 30 (~2 384 câu cũ ≈ 168k ký tự thẻ gọn, k = 3) ≈ 3 × 104k; tổng
  lượt kiểm lại 1 câu: 語彙・文法 ≈ 55k, dạng tình huống ≈ 140–150k (v7 170–180k). Giảm tổng nhiều hơn chỉ có cách bỏ câu cũ khỏi so sánh,
  mà mọi cách lọc đã đo (chủ đề, từ vựng) để lọt cặp đã biết — yêu cầu "không lọt trùng" đứng trước, nên không dùng; báo người dùng số
  thật sau Đề 21–30 (usage.md) để họ chọn nếu muốn đánh đổi.
  Test: frameCard 場面把握 không có đề chung, phần mở bị bỏ; FRAME_REL phủ 194 cặp và đo tách dữ liệu ≥ 98 %; tỉ lệ (ii)/(iii) + không mất nội dung; `frames NEW r1 <id>` lọc đúng họ và vẫn có câu cũ của
  3 cặp nêu tên (chạy thật trên kho); chia mảnh: hợp các mảnh = mọi câu cũ, không lặp, mỗi mảnh ≤ ngưỡng; `next` k = 2 in 2 prompt, đủ
  1 file thì chỉ giao mảnh thiếu, đủ 2 file → bước sửa/review; frameSuspect lấy cả từ `frames-s2.json`.

Rủi ro v8:
- (v8) `FRAME_REL` học từ cặp agent nêu, có thể thiếu cặp khác dạng chưa gặp (đo tách dữ liệu: sót 1/66 — d19-q80 ≈ d12-q36, nay đã vào bảng) → lượt kiểm lại bỏ sót.
  Giảm: chỉ lọc ở lượt kiểm lại (lượt cả bộ xem đủ); reviewer vẫn có compare/similar; sau mỗi bộ, cặp mới (frames*.json, fail trùng
  khung) thêm vào fixture và bảng được dựng lại từ fixture. (trung bình)
- (v8) Cách hiểu "≤ 160k" theo từng agent: tổng token lượt cả bộ không giảm. Đã nêu số ước ở AC-11-25 và sẽ báo người dùng số đo. (trung bình)
- (v8) Chia mảnh: tổng token lượt cả bộ không giảm (mỗi mảnh đọc lại frames-new), chỉ giảm token mỗi agent. Báo số thật. (trung bình)
- (v8) Mã mới viết tay có thể trùng ý mã cũ hoặc khó ra câu thật. Giảm: cổng code duyệt từng mã của danh mục mới (so với tên mã cũ cùng
  chủ đề, hỏi "có ra được câu BJT thật về việc này không": nghe điện thoại, email, thông báo, họp…); người soạn được đổi mã (AC-11-20),
  `check` chặn mã tránh/vượt lần. (thấp)
- (v8) Đổi luật lệch lần dùng sang theo lớp: lớp cũ có thể bị bỏ quên. Chấp nhận: mã cũ đã 6–8 lần là mục tiêu cần nghỉ. (thấp)

### v9 — chạy theo nhóm 2–5 bộ (sau Đề 21)

Số đo trước v9 (Đề 21, chạy một bộ): 3 người soạn song song ~11–19 phút, 2 agent kiểm khung song song (147k + 108k token, mảnh 1 dài 1 110
dòng nên agent phải đọc 2 lần Read), rồi sửa, duyệt 2–3 vòng — mỗi bước chờ bước trước, nên 10 bộ tuần tự mất nhiều phiên. Chạy song song
nhiều bộ cần giải 4 việc: tình huống không đụng nhau, trùng khung giữa các bộ cùng nhóm (chưa bộ nào commit nên không có trong kho), file dùng
chung bị ghi đè, và chạy tiếp được khi ngắt giữa chừng.

Thư mục nhóm `tools/work/batch-<a>-<b>/` (gitignore như `tools/work/`), `batch.json` = `{ sets: [a..b], cap, classSize }`. Một bộ thuộc nhóm
khi có `batch.json` liệt kê nó; bộ không thuộc nhóm chạy như v8, không đổi.

**Ai ghi file nào (v9, cổng spec #442).** Trong cây làm việc chung chỉ có hai kiểu ghi file dùng chung (`_topics.json`, `scripts/art-prompts.mjs`,
`docs/content-review/*`, README, usage): (1) lệnh của phiên điều phối (`start-batch`, `merge`, `record`, `land`) — chạy tuần tự trong một shell nên
không chồng nhau; (2) agent sửa câu (người sửa sau kiểm khung / sau vòng k, có thể đổi mã trong `_topics.json` hoặc cảnh trong `art-prompts.mjs`).
Người soạn chỉ ghi `frag-p<k>.json`, agent kiểm khung chỉ ghi `frames*.json`, reviewer chỉ ghi `r<k>-<x>.json` — đều trong `tools/work/`. Vì
vậy **mỗi lúc trong cả nhóm chỉ một agent sửa câu chạy** (AC-11-29): `next-batch` in prompt sửa của một bộ thì ghi `tools/work/batch-<a>-<b>/fixer.json`
= `{set, step}`; khi bước kế tiếp của bộ đó không còn là bước sửa thì xoá; còn file mà bước vẫn là sửa (bị ngắt) thì in lại đúng prompt đó.
Lệnh điều phối ghi file chung mà có thể chồng với agent sửa — `merge` và `land` của bộ trong nhóm — từ chối (exit 1, không ghi gì) khi có `fixer.json`.

- **AC-11-26 (lập kế hoạch nhóm, mã chung có hạn)** `set-pipe start-batch <a>-<b>` (2 ≤ số bộ ≤ 5, mọi `de-<n>.json` của nhóm chưa có,
  `a` = bộ kế tiếp sau bộ lớn nhất đang có) chạy `start` lần lượt a → b; `plan-set` ghi `_topics.json` sau mỗi bộ nên bộ sau thấy mã bộ trước
  đã nhận. `classSize` = số mã của lớp `since` lớn nhất (190), `cap` = ⌈80 × số bộ / classSize⌉ (nhóm 5 → 3, nhóm 4 → 2, nhóm 2 → 1).
  `planSet` nhận thêm `group = { cap, uses: Map(mã → [dạng, …]) }` của các bộ trước trong nhóm và chỉ chọn mã có lần dùng trong nhóm < `cap`
  và chưa có ô cùng dạng trong nhóm; vẫn giữ mọi luật cũ (mỗi mã ≤ 1 lần/bộ, ≤ 3 câu/chủ đề, mã tránh và mã đủ `maxSituationUses` xếp cuối).
  Không đủ mã thì lỗi. Sau khi `plan-set` ghi mỗi bộ, `start-batch` chạy `situationErrors` (có `group`) trên `assign` mới của bộ đó — `planSet` chỉ
  xếp cuối mã tránh/mã đủ lần, nên kế hoạch có lỗi luật mã cũng là lỗi của `start-batch`. `start-batch` chép `_topics.json` trước khi chạy; lỗi ở bộ nào (thiếu mã, gói vượt ngưỡng, luật mã) thì trả `_topics.json` về bản
  chép, xoá `tools/work/de-<n>/` của các bộ đã tạo trong lần chạy và không ghi `batch.json` (không để nhóm dở). `plan-set` nhận `--group <a>-<b>`
  và tự dựng `group` từ dòng `assign` của các bộ khác trong nhóm (cùng `cap`); `set-pipe check` của bộ trong nhóm cũng dựng `group` từ `batch.json`
  + `assign` hiện tại. `group`/`cap` đếm `assign` của **mọi** bộ trong `batch.json`, kể cả bộ đã land (land không làm bộ ra khỏi phép đếm mã chung). `situationErrors` nhận `group` tương tự: câu thuộc nhóm dùng mã quá `cap` lần trong nhóm, hoặc cùng mã
  cùng dạng với câu khác trong nhóm → lỗi (người sửa đổi mã cũng bị chặn ở `check`). Test: mô phỏng trên kho thật nhóm 22–26 rồi 27–30 —
  mỗi mã ≤ `cap` lần trong nhóm, hai câu chung mã khác dạng, không mã tránh, không vượt `maxSituationUses`, `planAhead` tới 30 xanh;
  `start-batch` chạy thật trên bản sao (tmpRoot) ghi đủ phiếu/gói mọi bộ; nhóm 1 hoặc 6 bộ, bộ đã có → lỗi; lỗi ở bộ thứ 2 (ép bằng
  `SET_PIPE_PACK_MAX` nhỏ) → `_topics.json` y như trước, không còn `tools/work/de-<n>/` mới, không có `batch.json`; `situationErrors` bắt vượt
  `cap` và cùng mã cùng dạng; bộ đã land (có `landed.txt`) vẫn được đếm: sau khi land bộ đầu, đổi mã một câu của bộ sau sang mã đã dùng `cap` lần trong nhóm (tính cả bộ đã land) → `check` của bộ sau báo lỗi; kế hoạch vi phạm luật mã (ép bằng danh mục chỉ còn mã tránh) → `start-batch` lỗi và hoàn tác.
- **AC-11-27 (kiểm khung chéo cả nhóm)** Lượt cả bộ của bộ trong nhóm (AC-11-17/25) thay bằng một lượt nhóm: `set-pipe frames-batch <a>-<b>`
  `[--active <x>-<y>]`. **Tập lượt** T = các bộ trong nhóm (hoặc trong `x..y` khi có `--active`) chưa có `frames.json` từ lượt nhóm; mọi bộ của nhóm **nhỏ hơn `x`**
  phải đã có lượt nhóm (vd lượt 2 `--active 20-20` sau lượt 1 `--active 18-19`; bộ trong `x..y` đã có lượt thì không thuộc T, nên `--active 23-26` khi 23–24 đã qua lượt cho T = {25, 26} — cùng `--active` của `next-batch`, AC-11-29); lệnh chỉ chạy khi mọi bộ của T đã merge + `check` ✓ (bộ ngoài T không cần merge — nên hạ nhóm không làm kẹt bộ active). Ghi trong thư mục nhóm
  `frames-new[-<x>-<y>].md` = thẻ mọi câu của T (theo bộ) và mục **"Cặp chung mã trong nhóm"** = mọi cặp câu khác bộ cùng mã tình huống có ít nhất một
  câu thuộc T, kèm thẻ cả hai câu (id ↔ id, mã; câu kia có thể thuộc bộ cùng nhóm đã qua lượt trước); câu cũ = câu của mọi bộ **ngoài T** đã có
  `de-<n>.json` (bộ ngoài nhóm, và bộ cùng nhóm đã qua lượt trước) + câu luyện, chia mảnh như
  AC-11-25 với ngưỡng `100 000 − độ dài frames-new.md` (tối thiểu 40 000) để mỗi agent đọc câu mới + một mảnh ≤ 100k ký tự.
  Agent: một agent so câu mới với nhau (`frames-new.md` + mọi cặp chung mã) ghi `frames-in.json`; mỗi mảnh một agent ghi `frames-s<i>.json`;
  giao song song. `framesErrors` nhận `old` là câu cũ hoặc câu khác trong nhóm. Đủ file hợp lệ thì `frames-batch` phân về từng bộ: dòng có
  `id` thuộc bộ n vào `tools/work/de-n/frames.json`; cặp giữa hai bộ trong nhóm giao cho bộ số lớn hơn (đổi chiều `id`/`old`) để chỉ một
  người sửa (cặp với bộ đã qua lượt trước giao cho bộ thuộc T). Bộ tạm dừng chạy tiếp sau bằng `frames-batch <a>-<b> --active <khác>`: T mới so
  với nhau và với bộ cùng nhóm đã qua lượt (nằm trong mảnh câu cũ) nên không cặp nào trong nhóm bị bỏ. Từ đó bước sửa, kiểm lại `pre`/`r<k>` (câu cũ = mọi bộ khác, gồm bộ cùng nhóm) chạy như v7/v8 trong từng bộ. Không bộ nào được
  `review` trước khi lượt nhóm phân xong (`next` của bộ in "chờ lượt kiểm khung nhóm"). `frame-check-brief.md`: file dài hơn một lần Read thì
  đọc tiếp bằng offset, vẫn đọc hết mỗi file đúng một lượt; nêu mọi cặp chung mã đã xem (giữ hay nghi).
  Đạt (đo bằng máy): giả Đề 19–20 là một nhóm trên bản sao — mọi cặp đã biết trong `frame-pairs.json` có một câu thuộc Đề 19/20 thì câu kia nằm
  trong `frames-new.md` (cặp trong nhóm) hoặc trong đúng một mảnh câu cũ (0 cặp lọt); mảnh câu cũ không chứa câu của Đề 19/20; mục cặp chung
  mã đúng bằng tập cặp tính từ `assign`. Hạ nhóm: giả nhóm 18–20, lượt 1 `--active 18-19` (Đề 20 chưa merge — xoá `de-20.json` trên bản sao), rồi
  khôi phục Đề 20 và lượt 2 `--active 20-20` — hợp hai lượt vẫn 0 cặp lọt với các cặp có câu thuộc 18–20 (cặp 18/19 ↔ 20 nằm trong mảnh câu cũ của
  lượt 2 hoặc mục chung mã). Test: điều vừa nêu; ngưỡng mảnh; `frames-batch --active` chạy khi bộ ngoài T chưa merge, từ chối khi bộ trong T chưa merge hoặc khi có bộ nhỏ hơn `x` chưa có lượt nhóm; `--active 23-26` khi 23–24 đã có lượt → T = {25, 26}; phân về bộ (cặp trong nhóm vào bộ số lớn hơn); bộ trong nhóm chưa có
  lượt nhóm thì `next` không cho review; bộ không thuộc nhóm vẫn chạy lượt riêng như v8.
- **AC-11-28 (duyệt song song, commit lần lượt)** Bộ trong nhóm: `record` ghi kết quả vào `tools/work/de-n/staged-{reviewer,prepass}-{a,b}.json`
  (không ghi `docs/content-review/`); `pendingItems`/"đủ 2 pass" đọc file chung + file staged của bộ. `set-pipe land <n>` (chỉ khi bộ n "Chữ
  xong", mọi bộ nhỏ hơn trong nhóm đã land, và không có agent sửa đang chạy — `fixer.json` không có): (1) nối dòng staged vào
  `reviewer-*.json`/`prepass-*.json` rồi xoá file staged (ghi dấu `landed.txt` trong `tools/work/de-n/`); (2) chạy `review-apply --only de-n` — chỉ
  ghi `review` cho câu của `de-n.json`, không chạm file bộ khác, câu luyện hay `chat/bjt-kg.json` (không chụp/khôi phục file); (3) đưa vào chỉ mục
  git (`git add`) đúng `de-n.json`, `reviewer-*.json`, `prepass-*.json`, README, usage; với `_topics.json` và `scripts/art-prompts.mjs` chỉ mục nhận
  bản lọc (`git hash-object -w` + `git update-index --cacheinfo`): bỏ dòng `assign` và khối cảnh của các bộ khác trong nhóm chưa land (cây làm
  việc giữ đủ để các bộ còn lại chạy tiếp); (4) **kiểm chỉ mục trước commit**: `git write-tree` → checkout cây đó vào git worktree tạm trong
  scratch (`git worktree add --detach` + `read-tree` + `checkout-index`), chạy `npm test` ở đó, xoá worktree; chỉ khi xanh mới in lệnh commit,
  đỏ thì in lỗi và không in lệnh commit (chỉ mục giữ nguyên để sửa). README/usage: người điều phối thêm dòng của bộ n trước `land` (land từ chối
  nếu README chưa có dòng `| de-<n> |`). Bộ đã land coi như ngoài nhóm khi ghi kết quả duyệt (vẫn tính trong `group`/`cap`, AC-11-26): `record` sau đó (giai đoạn hình) ghi thẳng file chung như v8 — vẫn là
  lệnh tuần tự của phiên điều phối. `samples.json` (mẫu reviewer 3) không đổi: chỉ dùng ở bước phát hành, sau khi mọi bộ của nhóm đã land.
  Test: hai bộ giả cùng nhóm, record bộ sau không đổi `docs/content-review/`; land bộ trước → chỉ mục có dòng của bộ trước, không có
  assign/cảnh/dòng duyệt của bộ sau, cây làm việc vẫn có assign/cảnh bộ sau; `review-apply --only` không đổi byte nào của file bộ khác/câu luyện/
  chat; land sai thứ tự hoặc khi có `fixer.json` → lỗi; chỉ mục làm test đỏ (ép bằng một file hỏng) → không in lệnh commit.
- **AC-11-29 (bước kế tiếp cả nhóm, giới hạn agent, chạy tiếp)** `set-pipe next-batch <a>-<b> [--agents k]` (k mặc định 6) đọc trạng thái file
  của từng bộ và của nhóm, in: bước nhóm khi tới (merge lần lượt, `frames-batch`, land lần lượt) và các bước của từng bộ, nhưng chỉ tối đa k
  prompt agent một lần (ưu tiên bộ số nhỏ, mỗi bộ ≤ 3); phần còn lại in "còn x agent chờ". Không có trạng thái nào chỉ nằm trong ngữ cảnh phiên:
  chạy lại `next-batch` sau khi bị ngắt in đúng việc còn lại (agent đang chạy dở thì file kết quả chưa có → giao lại phần đó). Agent sửa câu:
  tối đa 1 trong cả nhóm (xem "Ai ghi file nào"); các agent khác (người soạn, kiểm khung, reviewer) tính vào k.
  **Hạ nhóm (yêu cầu người dùng: nhóm 5 chạm giới hạn sử dụng thì giảm còn 3 và báo).** `next-batch <a>-<b> --active <x>-<y>` chỉ giao việc cho
  các bộ trong `x..y` (bộ còn lại tạm dừng, giữ nguyên trạng thái file); `batch.json` và `cap` không đổi (mã đã gán theo cap cũ vẫn hợp lệ, không
  phải sửa assign); bước nhóm của tập active chạy với cùng `--active` (`frames-batch <a>-<b> --active x-y`, AC-11-27), nên bộ active đi tới land
  mà không chờ bộ tạm dừng; land theo thứ tự số bộ chỉ đòi các bộ nhỏ hơn đã land, nên `x` phải là **bộ nhỏ nhất chưa land** của nhóm (lần hạ đầu
  x = a, vd 22–24 của 22–26); bộ tạm dừng chạy tiếp sau khi các bộ trước đã land bằng `--active` mới (vd `--active 25-26` khi 22–24 đã land), vẫn thuộc nhóm. Nhóm chưa start thì chỉ cần
  `start-batch` nhóm nhỏ hơn. Khi phiên điều phối hạ nhóm (thêm `--active` hoặc chia nhóm mới nhỏ hơn) thì **báo người dùng ngay** (bộ nào chạy,
  bộ nào tạm dừng, lý do) — ghi ở `runbook.md` và mỗi lần chạy `next-batch` có `--active` hẹp hơn nhóm thì dòng đầu in "Đang chạy x–y của nhóm
  a–b (đã hạ nhóm: báo người dùng)". `runbook.md` thêm mục chạy theo nhóm (chạm giới hạn sử dụng: dừng, chạy lại `next-batch` ở phiên mới).
  Test: `next-batch` ở các trạng thái: chưa start → `start-batch`; thiếu mảnh soạn của vài bộ → đúng prompt, ≤ k; đủ mảnh → merge theo thứ tự;
  đủ merge → `frames-batch`; lượt nhóm xong → bước từng bộ; mọi bộ xong chữ → land theo thứ tự; k = 2 → in đúng 2 prompt + "còn"; hai bộ cùng
  cần sửa → chỉ in 1 prompt sửa và ghi `fixer.json`, chạy lại (chưa sửa) in lại đúng prompt đó, sửa xong → xoá `fixer.json` và in prompt sửa của
  bộ kia; `--active 22-24` không in việc của 25–26, in dòng "đã hạ nhóm", và khi 22–24 đã merge còn 25–26 chưa thì in `frames-batch 22-26 --active
  22-24` (không kẹt); `--active` mà `x` không phải bộ nhỏ nhất chưa land → lỗi (`--active 25-26` khi Đề 22 chưa land → lỗi; khi 22–24 đã land → chạy, in việc của 25–26); `--active 23-26` khi 22 đã land, 23–24 đã qua lượt nhóm, 25–26 đã merge → in `frames-batch 22-26 --active 23-26` và lệnh đó chạy với T = {25, 26} (không kẹt); `merge` của bộ trong nhóm khi có `fixer.json` → từ chối (exit 1, không ghi).

Rủi ro v9:
- (v9) Chung mã trong nhóm (≤ 3 lần, khác dạng): người soạn không thấy câu cùng mã của bộ cùng nhóm → dễ trùng khung hơn. Giảm: mục cặp chung
  mã đưa sẵn cho agent so câu mới, bước sửa như v7. Đo số cặp trùng chéo trong nhóm mà lượt nhóm bắt, báo người dùng. (trung bình)
- (v9) Chỉ mục git nhận bản lọc khác cây làm việc → commit có thể hỏng mà `npm test` trên cây làm việc không thấy. Giảm: `land` chạy
  `npm test` trên cây của chỉ mục (worktree tạm) **trước** khi in lệnh commit (AC-11-28 bước 4). (trung bình)
- (v9) Agent so câu mới đọc 400 thẻ + danh sách cặp (~40–45k ký tự) một mình; không chia được vì phải thấy mọi câu mới cùng lúc. (thấp)
- (v9) Chạm giới hạn sử dụng giữa chừng: agent chạy dở mất kết quả, phải giao lại. (thấp)
- (v9) Ghi đồng thời file chung: chỉ agent sửa câu ghi `_topics.json`/`art-prompts.mjs`, và chỉ một agent sửa mỗi lúc trong nhóm; lệnh điều phối
  chạy tuần tự. Còn hở nếu phiên điều phối tự chạy `merge`/`record` trong lúc agent sửa đang ghi — `merge`/`land` từ chối khi có `fixer.json`;
  `record` chỉ ghi file staged trong `tools/work/`. (trung bình)
- (v9) Hạ nhóm 5 → 3 (`--active`): bộ tạm dừng giữ assign theo cap của nhóm 5 nên mã của chúng đã cố định; lượt kiểm khung chia hai lượt đọc
  lại câu cũ thêm một lần (thêm ~2–3 agent token); bộ tạm dừng có thể nằm lâu ở trạng thái dở. Giảm: `frames-batch --active` không kẹt bộ active,
  lượt sau so với bộ đã qua lượt trước; dòng "đã hạ nhóm" nhắc báo người dùng; runbook ghi cách chạy tiếp. (trung bình)
- (v9) Một bộ sửa xong mới tới bộ kế (một agent sửa mỗi lúc) → chậm hơn khi nhiều bộ cùng cần sửa; bước sửa ngắn (~3 phút, đo Đề 21), chấp nhận. (thấp)
- (v9) Kiểm chỉ mục trước commit chạy `npm test` thêm một lần trên worktree tạm (~1–2 phút/bộ). Chấp nhận để commit nào cũng tự đứng được. (thấp)
- (v9) `start-batch` lỗi giữa nhóm: hoàn tác `_topics.json` và thư mục bộ đã tạo; nếu bị ngắt giữa chừng (không kịp hoàn tác) thì `git diff
  _topics.json` thấy assign dở — runbook ghi: chạy lại `start-batch` sẽ báo "bộ đã có thư mục", xoá `tools/work/de-<n>/` và `git checkout
  _topics.json` rồi chạy lại. (thấp)

### v11 — bổ sung mã lớp `since` 27 (trước Đề 27)

Người dùng chọn 2026-12-29: "Bổ sung trước". Người dùng chọn sau khi đã thấy số liệu đã sửa. Lần chạy thử `start-batch 27-30` trên danh mục cũ cho 0/320 ô trùng dạng: luật khác dạng (`distinctTypeSince` 22) giữ được. Nhưng cả 320 ô phải dùng lại mã đã có ở dạng khác, vì danh mục 404 mã không còn mã nào chưa dùng. Sau Đề 30, mã dùng nhiều nhất sẽ chạm đúng `maxSituationUses` = 8. (Lần báo trước, "~118 ô trùng dạng", là sai: số đó ước dạng theo số thứ tự câu, không theo `slotTypes`.)

- **AC-11-30 (mã lớp `since` 27)** `_topics.json` có thêm ≥ 190 mã mới `since: 27`, ≥ 5 mã cho mỗi chủ đề trong 38 chủ đề. Mỗi mã theo đúng
  luật của AC-11-23: id và tên không trùng mã cũ (tên so sau khi bỏ dấu cách và hạ chữ hoa); `field`, `task`, `role` thuộc bộ giá trị đang dùng; mỗi mã là
  việc công sở có thật trong môi trường thi BJT (tên nói rõ ai làm gì). Mã mới phải **khác hẳn tình huống** của mọi mã cũ cùng chủ đề, không được
  chỉ đổi tên. Người soạn grep danh mục (tên mã cũ) và nội dung đã có (`src/content/mock-sets/de-*.json`, `src/content/levels`) trước khi thêm.
  Một reviewer độc lập đọc từng chủ đề, đặt 5 mã mới cạnh mã cũ, và báo mã nào trùng ý.
  **Cách tính số mã cần thêm:** nhóm 27–30 có 4 × 80 = 320 ô. Mỗi bộ ≤ 3 câu mỗi chủ đề (SPEC-7), nên mỗi chủ đề cần trung bình 320 / 38 ≈ 8,4 ô
  trong cả nhóm. Với 5 mã mỗi chủ đề, cap nhóm là ⌈80 × 4 / 190⌉ = 2 lần mỗi mã (`batchCap`, lấy cỡ lớp `since` lớn nhất). Như vậy mỗi
  chủ đề có tới 5 × 2 = 10 ô ≥ 8,4 (trung bình). Trường hợp xấu nhất một chủ đề có thể cần tới 3 × 4 = 12 ô > 10, nên câu "không ô nào phải lấy mã lớp cũ" phải được mô phỏng và chạy thử dưới đây xác nhận, không suy ra từ phép tính. Nếu mô phỏng cần mã lớp cũ thì thêm mã cho đúng chủ đề thiếu (lên 6 mã), không nới luật. Mã lớp 27 chưa dùng ở bộ nào, nên luật khác dạng với bộ đã land luôn thoả. Luật
  trong nhóm (cùng mã thì khác dạng) do `start-batch` giữ như v9. Lớp 27 dùng chung luật theo lớp của AC-11-23: lệch lần dùng ≤ 3 trong lớp, ≤ 8 mã
  mỗi chủ đề trong lớp.
  Đạt: mô phỏng `planSet` từ bộ kế tiếp tới Đề 30 chỉ dùng mã lớp 27 cho Đề ≥ 27, mỗi mã ≤ 2 lần, không dùng mã tránh. Chạy thử
  `start-batch 27-30` (trên bản sao, không ghi repo) cho 0 ô dùng lại mã ở cùng dạng với bộ đã land, 0 ô dùng mã lớp 1 hoặc lớp 21. Số lần dùng nhiều nhất
  của một mã sau Đề 30 không tăng so với trước nhóm 27–30. Chạy thử xanh thì mới chạy thật `start-batch 27-30`; báo cáo nhóm 27–30 ghi con số lần dùng nhiều nhất của một mã sau Đề 30 (tính cả danh mục). Test AC-11-23 đổi điều kiện "chỉ dùng mã lớp 21" thành "lớp 21 cho Đề 21–26, lớp 27
  cho Đề ≥ 27"; các phần khác của AC-11-23 giữ nguyên.
  Test: danh mục thật có ≥ 190 mã `since: 27`, ≥ 5 mã mỗi chủ đề, id và tên không trùng, `field`/`task`/`role` hợp lệ; mô phỏng 27–30 như trên;
  `validateTopics` xanh trên kho thật.

### v12 — chia gói người soạn thành 4 phần (sau Đề 27)

Người dùng chọn 2026-12-30: "Chọn A: chia 4 phần". Lý do: mục "Khung đã dùng" (AC-11-14) liệt kê mọi câu cùng dạng của toàn kho, nên gói lớn dần
theo kho. Đo `start 11` trên kho tạm của test AC-11-5 ở bậc rút cuối (AC-11-22), gói p3: 97 295 ký tự (kho tới Đề 26) → 98 705 (Đề 27) →
100 142 (Đề 28) → 103 002 (Đề 30). Từ Đề 28 `start` báo lỗi "chia phần — để sau" (AC-11-22). Bộ thật từ Đề 31 cũng sẽ chạm, vì gói nào cũng
mang danh mục khung của cả kho.

- **AC-11-31 (chia phần thi vượt ngưỡng thành 2 gói)** `start`: phần thi k (1–3) nào vẫn vượt 100 000 ký tự ở bậc rút cuối thì ô của phần
  đó chia thành 2 gói người soạn tại một ranh giới dạng câu. Ô cùng dạng nằm cùng gói, nên mỗi gói chỉ mang "Khung đã dùng" của dạng trong gói.
  Chọn ranh giới làm gói lớn hơn nhỏ nhất; mỗi gói con chạy lại bậc rút từ bậc 1. Ngưỡng 100 000 giữ nguyên. Phần chỉ có 1 dạng, hoặc gói con
  vẫn vượt ở bậc cuối, thì `start` báo lỗi như cũ. Gói đánh số liên tục p1…pK theo thứ tự id (K = 3 + số phần bị chia, thường 4), nên mảnh
  ghép lại vẫn đúng thứ tự câu; phiếu, đáp án và thứ tự câu không đổi. `start` ghi `tools/work/de-<n>/parts.json` = `{"parts": K}` và xoá
  `pack-p<i>.md` cũ với i > K. Dòng in đổi thành "gói p1/…/pK = …". `merge` đọc `frag-p1…pK.json` (K từ `parts.json`; không có file thì
  K = 3 như trước v12). `next` và `next-batch` đòi đủ K người soạn ("phần 1, 2, 3, 4").
  Test: AC-11-5 đọc mọi gói p1…pK (K từ `parts.json`), mỗi gói ≤ 100 000, đủ 80 id, có mọi câu cũ cùng tình huống (test cũ chỉ đọc p1–p3:
  đổi theo v12, không nới ngưỡng). Test mới hạ ngưỡng (`SET_PIPE_PACK_MAX`) để đúng một phần vượt ở bậc cuối → 4 gói, mỗi gói ≤ ngưỡng, ô
  cùng dạng cùng gói, các gói ghép lại đúng 80 id theo thứ tự, "Khung đã dùng" mỗi gói chỉ có dạng trong gói, `parts.json` = 4, `next` in
  "phần 1, 2, 3, 4", `merge` ghép 4 mảnh; ngưỡng nhỏ tới mức gói con vẫn vượt → `start` báo lỗi; thư mục không có `parts.json` → `merge`
  đọc 3 mảnh.

## Luồng chạy

```mermaid
flowchart TD
  NB[v9: next-batch a-b --agents k --active x-y: đọc file, in ≤ k prompt, ≤ 1 agent sửa cả nhóm, chạy lại sau khi ngắt] -.-> B0
  B0[v9: start-batch a-b: start từng bộ, mã chung ≤ cap, khác dạng; lỗi thì hoàn tác] --> P
  M -.->|v9: bộ trong nhóm, thay FR| BF[đủ merge tập lượt T: cả nhóm hoặc --active → frames-batch: 1 agent câu mới với nhau + cặp chung mã, k agent câu cũ → phân frames.json về từng bộ] --> FX
  RC -.->|v9: record ghi staged; bộ trong nhóm, chữ xong| LD[land n lần lượt: staged → file chung, review-apply --only, chỉ mục lọc, npm test trên cây chỉ mục, rồi commit]
  NB -.->|hạ nhóm 5 → 3| RU[báo người dùng: bộ chạy / tạm dừng]
  C27[v11: thêm ≥ 190 mã lớp since 27, 5/chủ đề, reviewer so với mã cũ] -.->|trước Đề 27| S0
  S0[v8: plan-set chọn mã lớp mới, tránh mã cấm/vượt lần] --> S
  S[set-pipe start n] --> P[3 gói ngữ cảnh + đáp án + phiếu]
  P -.->|v12: phần vượt 100 000 ở bậc cuối| SP[chia phần đó tại ranh giới dạng → 2 gói, K = 4, parts.json; vẫn vượt thì báo lỗi] -.-> A
  P --> A[3 người soạn Opus, mỗi người 1 gói, tự chạy set-pipe check tới ✓]
  A --> M[set-pipe merge n → de-n.json draft + cảnh p2]
  M --> V[validate --set + set-pipe check n cả bộ, v8: + mã tránh/vượt lần]
  V --> FR[Đề ≥ 13: set-pipe frames n → v8: k mảnh frames-old → k agent kiểm khung song song → frames.json hoặc frames-s i.json]
  FR -->|có câu nghi| FX[người soạn viết lại / ghi lý do giữ → frames-fixed.md, cập nhật nearest + mã tình huống]
  FX -->|có câu viết lại| FP[v7: kiểm lại khung câu viết lại, v8: frames-old-pre lọc theo FRAME_REL → frames-pre.json → sửa 1 lần] --> R
  FX -->|chỉ giữ| R
  FR -->|không nghi| R
  R[set-pipe review n k: 1 gói/reviewer gồm chữ + prepass + compare + lint]
  R --> RV[2 reviewer Opus độc lập, đọc 1 file, ghi 1 file]
  RV --> RC[set-pipe record n k]
  RC -->|còn fail| F[sửa câu fail + nearest + mã tình huống] --> V
  V -->|v7: vòng k ≥ 1, câu fail đã sửa| FK[kiểm lại khung câu đó → frames-r k .json → sửa 1 lần] --> R
  RC -->|đủ 2 pass chữ + prepass| G[gen-art queue run: ảnh p2 klein]
  G --> R
  RC -->|đủ 30/30 ảnh| SM[mẫu reviewer 3 đợt 3, 40 câu] --> REL[set-status, bỏ draft, README, test, build, commit] --> U[ghi usage.md]
```

## Rủi ro

- (v7) Kiểm lại khung thêm agent → tốn thêm token mỗi bộ (ước 1–2 lượt nhỏ, file câu mới chỉ vài câu nhưng vẫn đọc frames-old). Bù: bớt 1 vòng duyệt 2 reviewer như Đề 15. Đo ở Đề 16. (trung bình)
- (v7) Thẻ ngắn hơn làm agent kiểm bỏ sót khung. Giảm: vẫn còn reviewer với compare/similar; đo số câu trùng khung lọt vòng 1 ở Đề 16 so với Đề 13–15. (trung bình)
- (v7) Dòng khung bậc 5 của gói người soạn (45 ký tự) giấu chi tiết khung → người soạn trùng khung nhiều hơn; chỉ dùng khi bậc 4 vẫn vượt, ghi bậc đã dùng vào usage.md khi xảy ra. (trung bình)
- (v7) Chỉ đánh dấu "viết lại" theo lời người sửa → ghi sai thì bỏ qua lượt kiểm lại. Giảm: vòng k dựa vào fails + hash, không vào lời khai. (thấp)

- (v5) Agent kiểm khung nghi oan (19 cặp ngoài 6 câu thật ở Đề 12) → người soạn sửa thừa. Giảm: được ghi "giữ: lý do", reviewer chấm. (trung bình)
- (v5) Agent kiểm bỏ sót (5/6 ở Đề 12) → vẫn còn reviewer với compare/similar. (trung bình)
- (v4) Lời khai `nearest` cho có → cảnh báo khi ngoài top 10; agent kiểm độc lập. (thấp)
- (v5) Đo trên một bộ (Đề 13) và phân loại theo note reviewer có thể lệch → đo tiếp Đề 14–15 trước khi kết luận. (thấp)
- Gói ngữ cảnh thiếu câu cũ quan trọng (khung giống nhưng khác mã tình huống) → trùng lọt. Giảm: `compare` thêm câu gần nhất theo
  Jaccard; `scaleErrors` vẫn chạy; reviewer vẫn được grep nếu nghi ngờ. (trung bình)
- Bảng đổi âm AC-11-1 thiếu/thừa đơn vị → báo sai hoặc bỏ sót. Giảm: chạy trên Đề 1–10 đã duyệt, xem từng vi phạm cũ. (thấp)
- Reviewer chỉ đọc gói nên kém cẩn thận hơn. Giảm: brief vẫn đủ 7 điểm kiểm; vẫn 2 reviewer Opus. (thấp)
- (v3) Reviewer thấy 2 câu so sánh đầy đủ + 5 dòng `similar` → trùng ý khác mã tình huống có thể lọt (scaleErrors chỉ bắt trùng chữ). Giảm: compare chọn theo
  cùng mã tình huống + Jaccard trên toàn kho; brief cho phép reviewer grep kho khi nghi ngờ; reviewer 3 lấy mẫu đợt. (trung bình)
- Hạn mức Workers AI ngày: ảnh Đề 11 có thể phải chờ reset 7h sáng VN. (thấp)
- Đo token chỉ chính xác ở phần agent (thông báo `subagent_tokens`); phần phiên chính ước theo % hạn mức (bước 1 %). (thấp)

- (v11) Mã mới đặt tên khác nhưng ý vẫn gần mã cũ, nên khung câu vẫn mòn. Giảm: reviewer so từng chủ đề, có agent kiểm khung như cũ. (trung bình)
- (v12) Thêm 1 người soạn mỗi bộ (≈ +250k token) khi một phần bị chia. Gói con vẫn lớn dần theo kho; khi gói con cũng vượt, `start` lại báo lỗi và cần cách khác (lọc danh mục khung). (trung bình)
- (v12) Ô cùng phần thi chia cho 2 người soạn nên ít thấy câu của nhau hơn → trùng dữ kiện trong bộ. Giảm: kiểm khung vẫn so câu mới với nhau. (thấp)
- (v11) Lớp 27 chỉ đủ cho nhóm 27–30 (≤ 2 lần mỗi mã). Sau Đề 30 cần thêm lớp mới nếu còn làm bộ. (thấp)

## Câu hỏi mở

- Không có. Người dùng đã duyệt kế hoạch; mục tiêu 10–100 lần được báo trước là không đạt nếu giữ 2 reviewer Opus — đo và báo số thật.
