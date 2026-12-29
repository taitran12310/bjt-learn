# SPEC-7: Mở rộng lên 30–50 bộ đề thi thử

- Trạng thái: Draft (v19 — sửa hết chỗ còn ghi luật hình cũ như hiện hành theo cổng spec #476: Quyết định 2, Dây chuyền bước 5–6, mục 6, Kế hoạch giai đoạn 3, sơ đồ mermaid (nút L, E, H), Rủi ro "Phát hành muộn" nay ghi hình làm theo từng bộ và lấy mẫu trước khi bỏ `draft` (SPEC-11 AC-11-12); mục 3 nhắc lấy mẫu lại có thể gỡ bộ đã phát hành; `imageGate` trả "lý do chưa đủ". v18 — AC-7-12 theo SPEC-11 AC-11-12: hình làm theo từng bộ, `imageGate` chỉ là thông tin, không chặn script hình; quyết định 3 ghi "Thiết kế mục 3"; Kế hoạch giai đoạn 2 ghi đã thay; Thiết kế mục 4 ghi "thô". v17 — theo review #404 người dùng duyệt: quyết định 3, dòng tiến độ và bảng Kế hoạch ghi mục tiêu hiện là 30 bộ (`targetSets` = 30), các câu "10 bộ" của v12 ghi là bản cũ, bỏ cụm "phát hành áp dụng cho 10 bộ này"; AC-7-5 ghi rõ trang chọn đo thô; v16 — theo spec gate #468: AC-7-3 trỏ SPEC-5 v9, AC-7-4 nhắc đầu vào đã lọc của `isFullRelease`; AC-7-12 ghi `targetSets` hiện là 30; SPEC-5 v9 bỏ "Đề 1 không phát hành riêng"; v15 — theo spec gate #466: mục 3 liệt kê các chỗ SPEC-5 sửa theo quy tắc từng bộ (SPEC-5 v8), nói rõ đầu vào của `isFullRelease` là danh sách bộ đã qua `releasableSets`, bảng Kế hoạch đổi "phát hành theo đợt" thành "phát hành từng bộ"; v14 — ngân sách HTML trang bộ đề đổi thành ≤ 120 KB sau gzip theo SPEC-9 v4: gzip mức 9, KB = 1024; v13 — người dùng đổi cách phát hành: bộ nào xong thì phát hành bộ đó, không chờ đủ đợt 5 bộ và không cần dãy liên tiếp; lấy mẫu reviewer 3 theo đợt vẫn giữ; có ≥ 1 bộ phát hành thì bỏ Thi giờ thật dùng ngân hàng; v12 — người dùng tạm dừng ở 10 bộ (đợt 1–2), 20 bộ còn lại bổ sung sau: `targetSets` = 10, giai đoạn hình và phát hành theo 10 bộ; ma trận tình huống vẫn đủ cho 30 bộ; người soạn dùng Opus sau lần thử Sonnet ở Đề 10; v11 — theo code gate #314: danh mục 34 chủ đề không đủ cho 30 bộ (4 chủ đề có 9–11 tình huống, mô phỏng gãy ở de-15) → tách thành 38 chủ đề, mỗi chủ đề ≤ 8 tình huống; `plan-set` mô phỏng tới bộ mục tiêu trước khi in/ghi phiếu; v10 — áp dụng review #388: đợt chưa đạt lấy mẫu chặn các đợt sau (phát hành dãy liên tiếp từ Đề 1); nêu tên các chỗ phải sửa
  cùng ở SPEC-5/code/test; số liệu 2 400 câu, ~900 prompt; số chủ đề ≥ 27 (hiện 34) và tình huống ≤ 1 lần mỗi bộ cho thống nhất; v9 — người dùng đổi mục tiêu thành 30 bộ, chia 6 đợt × 5 bộ (đợt 1 = Đề 1–5); phương án ngắn < 12 ký tự không tính
  trùng chéo trường; v8 — đo trùng gần trên Đề 1–3: cặp hồi quy d1-q72/d1-q17 chỉ giống 0,08 nên test hồi quy trùng gần dùng cặp diễn đạt lại;
  `_phrases.json` so khớp nguyên câu và có reviewer; định dạng `samples.json` thuộc 1a; v7 — danh sách cụm cố định được phép lặp `_phrases.json` (đo trên Đề 1–3); tách giai đoạn 1 thành 1a công cụ soạn
  và 1b phát hành/giao diện; v6 — áp dụng quyết định review #387: `topic` lưu trong bảng riêng của `_topics.json`, không trong câu nên không đổi
  hash; công thức hash pre-pass rõ ràng; test chặn script hình; reviewer khác nhau; v5 — sửa theo spec gate #263: lấy mẫu reviewer 3 phần chữ + prompt trước giai đoạn hình, AC-7-12 định nghĩa
  nơi lưu/hash pre-pass, phạm vi test; v4 — người dùng chốt làm xong chữ + prompt cảnh của cả 33 bộ trước, tạo hình một lần sau cùng;
  v3: ảnh WebP không phá hash, ngân sách ảnh dev, trần theo chủ đề, ngưỡng trùng gần, sửa SPEC-5 cho N bộ, lấy mẫu rõ ràng)
- Task: BL-8, BL-15 (v13 phát hành từng bộ)
- Dựa trên: SPEC-5 (máy thi theo bộ, khung độ khó, 2 reviewer, mỗi câu một hình), SPEC-6 (hình cảnh, nhân vật)

## Yêu cầu (lời người dùng)

> "hãy lên thêm plan để bổ sung thêm nhiều bộ đề khác (tôi muốn có khoảng 30-50 bộ đề)" (2026-12-13)

> (v13) "tôi muốn xong đề nào thì cho dùng đề đó" (2026-12-17), sau khi Đề 1–2 xong hình mà web vẫn ghi "Sắp phát hành" vì đợt 1 mới có 2/5 bộ.

> (v12) "trước tiên hãy làm thử 1 bộ và đánh giá. ngoài ra, tôi nghĩ nên làm đến bộ 10 thôi. 20 bộ còn lại sẽ bổ sung sau." (2026-12-14);
> sau khi xem kết quả Đề 10: "Dùng Opus".

> (v9) "Về 33 bộ, tôi muốn thay đổi lại thành 30 bộ cho chẵn" (2026-12-13); chọn "6 đợt × 5 bộ" (đợt 1 = Đề 1–5).

> (v4, sau khi bàn thuê GPU trên Vast và model ảnh tốt hơn) "nếu vậy thì tôi nghĩ trước tiên nên chuẩn bị trước 33 bộ đề + prompt để tạo ảnh.
> sau khi nội dung ổn hết rồi mới tạo ảnh (vì nếu nội dung sai thì khả năng cao ảnh cũng phải tạo lại)" (2026-12-13)

## Quyết định của người dùng (2026-12-13)

1. **Phát hành (v13, thay v9–v10):** **bộ nào xong thì phát hành bộ đó**: không chờ đủ 5 bộ của đợt, không cần các bộ trước đã xong.
   Đợt 5 bộ chỉ còn dùng để soạn và lấy mẫu reviewer 3 (mục 6); giai đoạn hình chạy theo từng bộ (v19).
   (v9, thay bằng v13) 6 đợt × 5 bộ: đợt 1 = Đề 1–5, đợt 2 = Đề 6–10, …, đợt 6 = Đề 26–30 (thay "đợt 1 = Đề 1–3, sau đó mỗi đợt 5" của v1–v8).
   (v12, đã thay ở v17) Từng chỉ làm đợt 1–2 (Đề 1–10). Hiện làm đủ đợt 1–6 (Đề 1–30, `targetSets` = 30 theo SPEC-11 AC-11-12).
2. **Hình — hiện (v19, theo SPEC-11 AC-11-12 / BL-15):** giai đoạn hình chạy theo từng bộ: bộ nào xong chữ (và đợt của nó đã lấy mẫu phần chữ + prompt) thì làm hình bộ đó, không chờ đủ `targetSets` bộ; `imageGate` chỉ là thông tin.
   (v4–v18, đã thay ở v19) **Hình (v4, thay quyết định "chỉ hạn mức miễn phí" của v3):** soạn và duyệt xong **phần chữ và mô tả/prompt cảnh của cả `targetSets` bộ trước** (hiện 30; v12 từng là 10);
   chỉ khi toàn bộ nội dung đã duyệt mới tạo hình, một lần cho cả `targetSets` bộ, kèm 25 câu luyện (việc thay ảnh câu luyện vốn có từ SPEC-6/BL-7,
   chỉ gộp vào cùng lần chạy để cài máy một lần). Cách tạo hình (thuê GPU trên Vast theo quy trình
   người dùng tả: thuê → tạo → lấy ảnh về → destroy → kiểm tra → thuê lại tạo các ảnh sai; hay hạn mức miễn phí) và model (so sánh thử
   klein 4B / Qwen-Image-Edit-2511 / FLUX.2 dev GGUF trên một máy 5090) được chốt ở giai đoạn hình, bằng một spec riêng (SPEC-6 v5 hoặc spec mới)
   có spec gate trước khi chạy; SPEC-7 không quy định cách tạo hình nữa.
3. **Mục tiêu (v17): 30 bộ**, `targetSets` = 30 (SPEC-11 AC-11-12); phát hành theo từng bộ ở Thiết kế mục 3, không giới hạn theo `targetSets`.
   (v12, đã thay) Từng làm 10 bộ trước (Đề 1–10 = đợt 1–2), `targetSets` = 10, rồi bổ sung Đề 11–30 sau; ma trận tình huống (38 chủ đề) giữ cỡ cho 30 bộ.
   (v9, thay bằng v12) **30 bộ** trước (người dùng chốt, thay 33 của v1–v8), đánh giá tỉ lệ lỗi và độ đa dạng rồi mới quyết lên 50.
   (v9–v12, bỏ ở v13) Số bộ phát hành là bội của 5.
4. **Bộ/đợt chưa đạt (v13, thay v10):** bộ chưa xong (nháp, thiếu câu, có câu chưa verified đúng hash) chỉ làm **chính bộ đó** không phát hành;
   đợt chưa lấy mẫu hoặc lỗi mẫu > 5 % làm các bộ của **đợt đó** không phát hành. Các bộ khác đạt vẫn phát hành.
   (v10, bỏ ở v13) Dãy đợt liên tiếp từ Đề 1, dừng ở đợt đầu tiên chưa đạt.
5. **Duyệt:** chỉ AI (2 reviewer mỗi câu + reviewer thứ 3 lấy mẫu 10 % mỗi đợt); không có người bản xứ.
6. **Người soạn (v12):** Opus. Đề 10 thử người soạn Sonnet: 12 câu fail vòng 1 (Opus ở Đề 6–9: 8/4/10/2), token mỗi người soạn không giảm,
   lỗi nặng hơn (hai đáp án đúng, tiếng Nhật không tự nhiên) → người dùng chốt dùng Opus. Reviewer luôn là Opus.

## Hiện trạng

- (v12, 2026-12-14) Đề 1–10 xong chữ (80 câu/bộ, 2 reviewer theo hash; 30 câu có hình theo hash pre-pass); lấy mẫu reviewer 3:
  đợt 1 = 1/40 (2,5 %), đợt 2 = 0/40 → `set-status` báo 10/10 bộ mục tiêu, `imageGate` cho sang giai đoạn hình. Các dòng dưới là hiện trạng lúc viết v1.
- SPEC-5 làm 3 bộ (Đề 1–3), phát hành một lần khi đủ 3 bộ. Đề 1–3 đã soạn xong, 50 câu chữ mỗi bộ verified (2 reviewer, hash);
  30 câu có hình mỗi bộ đã được 2 reviewer duyệt trước phần chữ + prompt cảnh, nhưng kết quả chỉ nằm ngoài repo và chưa theo hash của AC-7-12.
  Vì vậy Đề 1–3 **chưa** "xong chữ" theo AC-7-12: cần duyệt lại 90 câu có hình theo hash mới (ghi vào `prepass-*.json`) và lấy mẫu đợt 1 (Đề 1–5).
- Mỗi bộ: 80 câu, 30 câu cần hình riêng (25 câu phần 1 + 5 câu 状況把握), khung độ khó cố định (SPEC-5).
- Máy thi, trang chọn bộ, lịch sử theo bộ, gợi ý bộ chưa làm, gate "khoá chờ ảnh" đã có (SPEC-5 bước 1, code gate #259).

## Quy mô (ước tính, 50 bộ)

| Hạng mục | 1 bộ | 30 bộ | 50 bộ |
|---|---|---|---|
| Câu hỏi | 80 | 2 400 | 4 000 |
| Lượt review (2 reviewer) | 160 | 4 800 | 8 000 |
| Hình cảnh mới | 30 | 900 | 1 500 |
| Dung lượng hình (~85 KB/ảnh JPEG; ~40 KB nếu WebP) | 2,5 MB | 77 MB (36 MB) | 128 MB (60 MB) |

Nút cổ chai là **chất lượng tiếng Nhật và độ đa dạng tình huống**, không phải máy thi: 4 000 câu thương mại khác nhau mà không lặp
tình huống/cách hỏi là việc khó nhất. Hình làm sau cùng trong mỗi bộ (quyết định 2, theo từng bộ từ v19), chi phí/thời gian hình ước lượng ở spec giai đoạn hình.

## Thiết kế

### 1. Ma trận tình huống (chống lặp, chống học tủ)
- Tệp `src/content/mock-sets/_topics.json`: danh mục tình huống thương mại (khoảng 150–250 mục; hiện 214), mỗi mục gồm lĩnh vực (văn phòng,
  bán hàng, sản xuất/chất lượng, nhân sự, kế toán, logistics, CSKH, IT, đối ngoại…), loại việc (điện thoại, email, họp, tiếp khách,
  báo cáo, đàm phán, xin lỗi, nhờ vả…) và vai (cấp trên/đồng nghiệp/khách/đối tác).
- Script `scripts/plan-set.mjs` phân tình huống cho bộ mới: mỗi tình huống ≤ 1 lần trong một bộ (như dưới); ưu tiên tình huống ít được dùng nhất
  trên toàn ngân hàng; xuất "phiếu giao việc" cho người soạn (dạng câu × level × tình huống). Người soạn chỉ viết theo phiếu.
- Mỗi tình huống thuộc một **chủ đề** (v10: ít nhất 27 chủ đề, vì một bộ 80 câu với ≤ 3 câu mỗi chủ đề cần ≥ ⌈80/3⌉ = 27; hiện 38 (v11): công tác, tuyển dụng, chi phí, đổi trả, chất lượng, triển lãm, làm việc từ xa…).
  (v11) Mỗi chủ đề **≤ 8 tình huống**: với ≤ 3 câu/chủ đề mỗi bộ, chủ đề k tình huống chỉ cho mỗi tình huống ≤ 3/k lần mỗi bộ, trong khi trung bình
  là 80/(số tình huống) ≈ 0,37; k > 3·214/80 ≈ 8 thì các tình huống đó tụt lại và độ lệch toàn ngân hàng vượt 3 (danh mục v10 có chủ đề 9, 9, 10, 11
  tình huống, mô phỏng gãy ở de-15). Tách theo nội dung: chất lượng sản phẩm / sản xuất-dây chuyền, trong cuộc họp / lịch-chuẩn bị họp,
  quan hệ-nhờ vả / chào hỏi-phép lịch sự, khai thác khách hàng / quản lý kinh doanh-cửa hàng. Bảng `topics` không thuộc nội dung câu nên không đổi hash.
  Trước khi in hoặc ghi phiếu, `plan-set` mô phỏng lập phiếu các bộ kế tiếp tới `targetSets` (`planAhead`); danh mục không đủ thì báo bộ gãy và dừng.
  (v6, người dùng chọn ở review #387) Gán câu → tình huống nằm trong bảng `assign` của `_topics.json` (`{"d1-q01": "<id tình huống>", …}`),
  **không** ghi vào câu: nội dung câu và hash duyệt không đổi, Đề 1–3 không phải duyệt lại vì gắn chủ đề. Trong một bộ: mỗi tình huống ≤ 1 lần, mỗi **chủ đề ≤ 3 câu** (Đề 1 vòng 1 có 7 câu
  công tác vì 3 người soạn không biết phần của nhau). Toàn ngân hàng: số lần dùng của tình huống nhiều nhất − ít nhất ≤ 3.
- **Trùng chéo trường** (trong bộ và giữa các bộ, cả 55 câu luyện): tách đề bài, phương án, lời thoại, đoạn văn, ô bảng thành câu
  (theo 。？！ và xuống dòng, sau khi bỏ furigana và khoảng trắng); câu ≥ 8 ký tự xuất hiện ở hai câu hỏi khác nhau là lỗi (trừ lời dẫn
  chuẩn của ナレーター và cụm trong `src/content/mock-sets/_phrases.json`).
  (v10) "Xuất hiện" = bằng một câu của câu hỏi kia **hoặc nằm trong** một câu của nó: chỉ so nguyên câu thì không bắt được cặp hồi quy
  d1-q17 「切符は私がまとめて買っておきます」 / d1-q72 「切符は私がまとめて買っておきますので、田村さんは…」 (câu dài hơn nối bằng ので). Cụm cố định
  (kính ngữ, câu xin lỗi, tiêu đề cột bảng) nằm trong câu dài hơn được miễn bằng cách đưa cụm đó vào `_phrases.json` (qua reviewer).
  (v9) Phương án (`options`) ngắn hơn 12 ký tự sau chuẩn hoá không tính: đó là một từ/dạng kính ngữ được chọn (vd いらっしゃいます trong
  câu chọn kính ngữ), lặp giữa các câu là bình thường và không phải lặp tình huống; reviewer cụm cố định từ chối đưa dạng từ đơn vào
  `_phrases.json`. Ô bảng không có chữ (chỉ số và ký hiệu, vd 10:30〜12:00) cũng không tính.
  (v7) `_phrases.json` là danh sách cụm cố định đã chuẩn hoá (câu chào, kính ngữ cố định, câu hỏi mẫu của đề như
  「写真の様子を最もよく表しているものはどれですか」「このメールの内容と合っているものはどれですか」), mỗi mục `{text, reviewer, note}`. Đo trên Đề 1–3
  + 55 câu luyện (2026-12-13): mọi câu trùng còn lại đều thuộc loại này. Thêm cụm mới phải qua reviewer như nội dung; cụm phải ≤ 30 ký tự
  và không chứa chữ số (để không che trùng tình huống cụ thể). Một cụm chỉ miễn cho câu **bằng đúng** nó sau chuẩn hoá (không miễn câu dài hơn
  chứa nó). Bắt được cặp d1-q72/d1-q17 của Đề 1 vòng 1 (chung câu 切符は私がまとめて買っておきます; dùng làm test hồi quy).
- **Trùng gần**: độ giống Jaccard của 4-gram ký tự trên toàn văn bản chuẩn hoá của câu hỏi (đề + phương án + lời thoại + đoạn văn + tài
  liệu); cặp ≥ 0,45 bị báo. Cặp đã được reviewer xác nhận là khác nhau ghi vào `src/content/mock-sets/_similar-ok.json`
  (`{a, b, reviewer, note}`), validate bỏ qua cặp đó. (v8) Đo trên Đề 1–3 + 55 câu luyện (2026-12-13): cặp cao nhất 0,30 (j2-q07/j3-q07), nên
  0,45 không báo nhầm câu nào hiện có; cặp d1-q72/d1-q17 chỉ 0,08 (khác dạng, chỉ chung một câu) nên do trùng chéo trường bắt, không phải trùng gần.
  Test hồi quy trùng gần dùng cặp mẫu: một câu thật của Đề 1 và bản diễn đạt lại của nó (đổi tên người, giờ, vài từ) phải ≥ 0,45.
- Đáp án đúng ở mỗi vị trí 0–3: 15–25 câu mỗi bộ. Phương án đúng là phương án dài nhất duy nhất (đếm ký tự sau khi bỏ furigana):
  ≤ 22/80 câu mỗi bộ.

### 2. Dây chuyền mỗi bộ (lặp lại cho từng bộ)
1. `plan-set` tạo phiếu giao việc → 3 người soạn (phần 1/2/3) song song → gộp `de-n.json` (`draft: true`) + cảnh vào `MOCK_SCENES`.
2. Kiểm tự động (schema, khung độ khó, trùng nguyên văn + trùng gần, furigana, bố cục).
3. 2 reviewer độc lập: 50 câu chữ duyệt chính thức (hash); 30 câu có hình duyệt trước phần chữ + prompt cảnh.
4. Sửa các câu fail → duyệt lại câu đã sửa.
5. Bộ "xong chữ": 50 câu chữ verified + 30 câu có hình pre-pass (chữ + prompt cảnh, AC-7-12). Bộ vẫn `draft`; chuyển sang bộ kế tiếp.
   Lấy mẫu reviewer 3 phần chữ + prompt của đợt (mục 6) trước khi bỏ `draft` bộ đầu tiên của đợt; mẫu phải ≥ 10 % số câu của cả đợt
   (v19, SPEC-11 AC-11-12; v5–v18 từng chờ cả 5 bộ của đợt xong chữ, trước giai đoạn hình).
   Prompt cảnh viết theo dạng không phụ thuộc model (`cast`, `extras`, `text` có "Exactly N people", không chữ trong hình, không phụ kiện cấm);
   script tạo hình của giai đoạn hình tự chuyển sang cú pháp của model được chọn.
6. Giai đoạn hình, theo từng bộ (v19; v4–v18 từng chờ cả `targetSets` bộ xong chữ): tạo hình → pick → duyệt chính thức 30 câu có hình mỗi bộ (hash gồm ảnh) → bộ đủ 80 câu
   verified → bỏ `draft` → phát hành theo mục 3.
7. Ghi số lỗi bắt được theo bộ (vòng, câu, loại lỗi) vào `docs/content-review/README.md`; đo số vòng và thời gian thật của mỗi bộ để
   ước lượng lại kế hoạch sau đợt 1 và đợt 2.

### 3. Phát hành từng bộ (v13, người dùng đã chốt)
- Build thường phát hành mọi bộ đánh số `de-n` thoả cả ba điều kiện: (1) không `draft`; (2) đủ 80 câu, mọi câu verified đúng hash (gồm ảnh);
  (3) đợt của bộ (`waveOf(n)`, 5 bộ mỗi đợt) có mẫu reviewer 3 mới nhất đủ 10 % số câu của đợt và lỗi ≤ 5 %.
  Chỉ mẫu mới nhất của đợt được tính: lấy mẫu lại (khi bộ sau của đợt phát hành) mà không đạt thì cả các bộ đã phát hành của đợt bị gỡ ở build kế tiếp (v19, SPEC-11 AC-11-12).
  Thứ tự phát hành theo số bộ tăng dần; không yêu cầu dãy liên tiếp (Đề 6 chưa xong, Đề 7 xong → Đề 7 vẫn phát hành).
- Bộ không đạt **không làm hỏng build**, chỉ không được phát hành; `reasons` ghi lý do cho từng bộ/đợt không phát hành
  (vd "de-3: 30 câu chưa kiểm định đúng hash", "đợt 2 (de-6…de-10) chưa lấy mẫu reviewer 3"); lỗi cấu trúc vẫn làm build hỏng (như SPEC-5).
- Có ≥ 1 bộ phát hành thì `/thi-thu/` bỏ Thi giờ thật dùng ngân hàng (SPEC-5 AC-5-11 "khi có bộ phát hành"; v9–v12 cần ≥ 5 bộ).
  Trang chủ: thẻ Đề 1–3 có liên kết khi bộ đó phát hành, còn lại "Sắp phát hành" (như cũ, theo từng bộ).
- Code: `releasableSets` (`src/lib/schema.mjs`) đổi sang quy tắc từng bộ; `isFullRelease` nhận danh sách bộ **đã lọc qua `releasableSets`** và đúng khi danh sách đó có ≥ 1 bộ đánh số không nháp (v15; gọi trên bộ chưa lọc là sai, vì một bộ chưa verified sẽ làm mất Thi giờ thật ngân hàng trái AC-5-11);
  test `tests/schema.test.mjs` (`releasableSets`), `tests/content.test.mjs` (bộ phát hành thật) và `tests/build.test.mjs`
  (trạng thái chưa có bộ phát hành dựng trong bộ nhớ thay vì đọc dist thật) viết lại theo AC-7-4 v13.
- SPEC-5 sửa theo (v15 → SPEC-5 v8): Thiết kế/Kiểm định (bỏ "dãy liên tiếp, bội của 5, dưới 5 bộ không dựng"), mục Thi giờ thật
  dùng ngân hàng (bỏ "v5: từ đợt đầu, Đề 1–5"), nút B/D/SW của sơ đồ mermaid và Kế hoạch bước 3 đọc theo mục 3 này.

### 3a. Phát hành theo đợt (v9–v10, thay bằng mục 3 ở v13)
- (v9) Mỗi đợt 5 bộ: Đề 1–5, 6–10, …, 26–30; đợt chỉ phát hành khi cả 5 bộ đã verified đủ hình. Đề 1–3 không còn phát hành riêng
  (thay quyết định "chờ đủ 3 bộ" của SPEC-5: lần phát hành đầu cần Đề 1–5).
- Vì hình làm sau cùng (v4), đợt 1 cũng chỉ phát hành sau giai đoạn hình; có thể phát hành nhiều đợt cùng lúc nếu cả các đợt đều đạt
  (quy tắc bội của 5 và lấy mẫu vẫn áp dụng cho từng đợt).
- Build gate đổi từ "đúng de-1..3" (SPEC-5) sang: lấy dãy bộ liên tiếp từ Đề 1 mà mỗi bộ không phải draft và có đủ 80 câu verified
  (kèm hình); số bộ phát hành = bội của 5 lớn nhất không vượt độ dài dãy đó (dưới 5 thì không phát hành, `/thi-thu/` như SPEC-5).
  Bộ không phải draft nhưng chưa verified **không làm hỏng build**, chỉ không được phát hành; lỗi cấu trúc thì build hỏng (như SPEC-5).
- Đợt chỉ phát hành khi lấy mẫu của đợt đạt (mục 6). (v10, review #388) Dãy phát hành dừng ở đợt đầu tiên chưa đạt (thiếu bộ verified,
  chưa lấy mẫu hoặc lỗi mẫu > 5 %): ví dụ đợt 1 đạt, đợt 2 lỗi mẫu 8 %, đợt 3 đạt → chỉ phát hành Đề 1–5.
- SPEC-5 được sửa (v5) cho N bộ: AC-5-1, 5-3, 5-5, 5-6, 5-11 đọc "mọi bộ phát hành" thay cho "3 bộ / 240 câu", và trỏ về SPEC-7.
  (v10) Các chỗ phải sửa cùng lúc ở giai đoạn 1b: SPEC-5 v4 — dòng trạng thái "chờ đủ 3 bộ", mục phát hành ("phát hành khi đủ 3 bộ"),
  AC-5-5 và nhánh phát hành trong mermaid; code — `RELEASE_SET_IDS` (`src/lib/schema.mjs`) bỏ, `releasableSets` (`src/lib/schema.mjs`)
  đổi sang quy tắc dãy liên tiếp + bội của 5 + lấy mẫu; test — `tests/content.test.mjs` (test phát hành đúng de-1..3 và đếm 240 câu)
  và `tests/schema.test.mjs` (test `releasableSets`) viết lại theo AC-7-4.

### 4. Giao diện khi có nhiều bộ
- `/thi-thu/`: danh sách bộ dạng lưới gọn (số bộ, trạng thái, điểm lần gần nhất), lọc "Chưa làm / Đã làm", nút "Gợi ý làm tiếp"
  (quy tắc SPEC-5 AC-5-8 giữ nguyên). Không tải dữ liệu câu hỏi trên trang chọn.
- Trang bộ đề giữ như SPEC-5; thêm liên kết "Bộ trước / Bộ sau" (chỉ tới bộ đã phát hành).
- Lịch sử: lọc theo bộ; thống kê theo 9 dạng gộp qua mọi lần thi (điểm yếu theo dạng).
- Ngân sách: CSS+JS (AC-1-18) giữ nguyên; HTML mỗi trang bộ đề ≤ 120 KB sau gzip (đổi từ 400 KB thô ở SPEC-9 v4: gzip mức 9, KB = 1024); trang chọn không lớn dần theo số bộ quá 100 KB HTML thô (không nén).

### 5. Hình (giai đoạn sau cùng; chi tiết cách tạo do spec giai đoạn hình quy định — v4)
- Các điều dưới đây là ràng buộc với ảnh kết quả, đúng với mọi cách tạo; phần "hạn mức", "ảnh dev" và hàng đợi theo ngày chỉ áp dụng
  nếu giai đoạn hình chọn hạn mức miễn phí.
- Một hình mới cho mỗi câu (giữ SPEC-5/SPEC-6).
- **WebP cho ảnh tạo từ nay** (~40 KB, 1024×640): mọi ảnh cảnh hiện có (16 JPEG) đều bị thay trong BL-7 (SPEC-6) và chưa ảnh nào của bộ
  đề được tạo, nên chuyển định dạng **không làm mất verified** của câu nào đang phát hành: câu nào đổi ảnh thì vốn đã phải duyệt lại
  theo SPEC-6. Manifest ghi đường dẫn có đuôi; `scenePath` theo manifest. SPEC-6 AC-6-5 sửa (v5) thành "JPEG hoặc WebP, ≤ 220 KB".
- **Ảnh dev** (model flux-2-dev, ~2 000 neurons) chỉ cho cảnh mà đáp án phụ thuộc số người/vật cụ thể và klein đã sai 2 lần; tối đa
  2 ảnh dev mỗi bộ, ghi trong manifest (`model`).
- Hàng đợi tạo hình chung `tools/art/gen-queue.json` (khác hàng đợi review `docs/content-review/_queue.json`): mỗi ngày chạy tới hết
  hạn mức, ghi khoá đã xong/còn thiếu, chạy lại không tạo trùng khoá đã có ảnh được pick (đã có `isQuotaError`).
- (v4) Cách tạo hình, thứ tự tạo và ngân sách chốt ở spec giai đoạn hình.

### 6. Chất lượng
- Mỗi câu 2 reviewer AI khác người soạn (giữ nguyên). Thêm **reviewer thứ 3 lấy mẫu**, áp dụng cho mọi đợt **kể cả đợt 1 (Đề 1–5)**:
  (v19) trước khi bỏ `draft` bộ đầu tiên của đợt (nên trước giai đoạn hình của bộ đó, để lỗi nội dung không bắt tạo lại ảnh); khi bộ sau của đợt
  phát hành thì lấy mẫu lại có cả câu của nó (SPEC-11 AC-11-12; v5–v18 từng chờ mọi bộ của đợt xong chữ). Chọn ngẫu nhiên 10 % số câu (làm tròn lên, có hạt giống ghi trong `docs/content-review/samples.json`
  cùng danh sách câu và kết quả) để một reviewer mới duyệt lại từ đầu.
  - **Lỗi mẫu** = câu reviewer thứ 3 đánh fail và người sửa xác nhận phải sửa (fail bị bác có lý do thì không tính).
  - Tỉ lệ lỗi mẫu > 5 %: bộ của đợt không được phát hành (`releasableSets`, mục 3; v5–v18 từng ghi "không được sang giai đoạn hình"); 2 reviewer mới duyệt lại toàn đợt, sửa, rồi lấy mẫu lại với hạt giống mới.
  - Câu có hình trong mẫu được duyệt phần chữ + prompt; sau giai đoạn hình, việc duyệt chính thức của 2 reviewer (hash gồm ảnh) là kiểm tra ảnh,
    không lấy mẫu lại phần chữ.
- Các quy tắc mới của SPEC-7 (trùng chéo trường, trần chủ đề, mẹo độ dài, vị trí đáp án) áp dụng **cả cho Đề 1–3** vì chưa phát hành.
- Ghi số lỗi bắt được theo bộ vào `docs/content-review/README.md`.
- Không có người bản xứ (người dùng chốt); vì vậy lấy mẫu reviewer thứ 3 là bắt buộc, và trang bộ đề ghi rõ câu hỏi do AI soạn và duyệt.

## Tiêu chí chấp nhận

- **AC-7-1** `_topics.json` (danh mục tình huống → chủ đề, bảng `assign` câu → tình huống) và `scripts/plan-set.mjs` có; mỗi câu bộ đề có
  đúng một dòng trong `assign` trỏ tới tình huống có thật, không có dòng thừa cho câu không tồn tại; câu không có trường `topic`; trong một bộ mỗi tình
  huống ≤ 1 lần, mỗi chủ đề ≤ 3 câu; toàn ngân hàng số lần dùng tình huống (nhiều nhất − ít nhất) ≤ 3. (v11) Danh mục đủ cho `targetSets` bộ: mô phỏng `planAhead` từ bộ kế tiếp
  tới bộ mục tiêu không lỗi, mỗi chủ đề ≤ 8 tình huống; `plan-set` dừng khi mô phỏng gãy. Test: schema/content.
- **AC-7-2** Trùng gần: Jaccard 4-gram ≥ 0,45 bị báo trừ cặp trong `_similar-ok.json`; test hồi quy bắt cặp câu thật + bản diễn đạt lại (v8),
  không báo hai câu khác chủ đề mẫu, không báo cặp nào trong Đề 1–3 + câu luyện hiện tại. Test: schema + content.
- **AC-7-3** Mọi bộ phát hành đạt SPEC-5 AC-5-1 → AC-5-6 (đọc theo SPEC-5 v9 cho N bộ). SPEC-5 trỏ về SPEC-7 từ v5; v8–v9 sửa Thiết kế, sơ đồ, Kế hoạch theo mục 3. Test: content.
- **AC-7-4** (v13) Phát hành từng bộ đúng mục 3; test `releasableSets` với: 0, 2, 3, 5, 10 bộ verified và đợt đạt mẫu (phát hành 0, 2, 3, 5, 10);
  bộ có lỗ (Đề 6 chưa verified, Đề 1–5 và 7–11 verified, đợt 1–3 đạt mẫu → phát hành Đề 1–5, 7–11, `reasons` nêu de-6); thiếu file Đề 6
  (→ Đề 1–5, 7–11); bộ draft hoặc thiếu câu (chỉ bộ đó không phát hành); bộ không draft chưa verified (không ném lỗi, không phát hành);
  đợt 2 lỗi mẫu > 5 % hoặc chưa lấy mẫu trong khi đợt 1 và 3 đạt → phát hành Đề 1–5 và 11–15, không có Đề 6–10, `reasons` nêu đợt 2;
  mẫu đúng 5 % vẫn đạt; chưa lấy mẫu đợt 1 → Đề 1–5 không phát hành. `isFullRelease` (đầu vào: danh sách đã lọc qua `releasableSets`, mục 3) đúng khi danh sách có 1 bộ không nháp, sai khi rỗng.
  Build: dựng trong bộ nhớ với 0 bộ → không trang bộ đề, còn Thi giờ thật ngân hàng; với 2 bộ → 2 trang bộ đề, bỏ Thi giờ thật ngân hàng.
  Dữ liệu thật: mọi bộ phát hành đạt AC-7-3. Test: schema + content + build.
- **AC-7-5** Trang chọn với 30 và 50 bộ: lọc Chưa làm/Đã làm, gợi ý và trạng thái đúng như SPEC-5 AC-5-8; HTML trang chọn ≤ 100 KB thô (không nén; khác trang bộ đề đo sau gzip);
  trang bộ đề có Bộ trước/Bộ sau đúng và HTML vẫn ≤ 120 KB sau gzip (SPEC-9 v4: gzip mức 9, KB = 1024); CSS+JS < 61 440 byte; 9 cỡ màn hình của SPEC-1 AC-1-17 không tràn ngang.
  Test: build (dữ liệu giả 50 bộ) + trình duyệt.
- **AC-7-6** Ảnh mới WebP 1024×640 ≤ 220 KB (mục tiêu ~40 KB), manifest có đuôi tệp và `model`; SPEC-6 AC-6-5 sửa v5. Phần
  "≤ 2 ảnh dev mỗi bộ" và `gen-queue.json` chạy lại sau khi hết hạn mức chỉ áp dụng nếu giai đoạn hình dùng hạn mức miễn phí. **Làm ở giai đoạn hình (v4)**,
  không thuộc giai đoạn 1. Test: lib + content.
- **AC-7-12** (v6) Trạng thái "xong chữ" của một bộ (mục 2 bước 5) đo được:
  - Dòng pre-pass lưu trong repo ở `docs/content-review/prepass-a.json` và `prepass-b.json` (`{itemId, hash, reviewer, result, notes, date}`),
    với `hash` = sha256(JSON chuẩn hoá — khoá sắp xếp mọi cấp, như `canonicalJson` — của `{ item, prompt }`): `item` là **toàn bộ** câu hỏi bỏ
    trường `review`, `scene.art` giữ nguyên khoá trần (không gắn sha ảnh vì chưa có ảnh); `prompt` là toàn bộ mục `MOCK_SCENES[scene.art]`
    (mọi trường của mục, ví dụ `cast`, `extras`, `text`, `crowd`). Sửa câu hoặc prompt làm đổi hash, dòng cũ không còn tính. Phần khung chung của prompt (phong cách, mô tả nhân vật)
    không nằm trong hash; đổi phần đó phải duyệt lại toàn bộ câu có hình (ghi trong README review).
  - 2 dòng `pass` phải của 2 reviewer khác nhau (`reviewer` khác nhau), không phải người soạn bộ đó (như mục 6).
  - Bộ "xong chữ" ⇔ mọi câu không có hình có `review` verified hợp lệ (hash như hiện nay); mọi câu có hình có dòng `pass` của cả 2 reviewer khớp hash
    trên; mỗi `scene.art` của bộ là một khoá trong `MOCK_SCENES` có `cast` ≥ 1 nhân vật hợp lệ, `extras` hợp lệ và ≤ 4 ảnh tham chiếu
    (kiểm từng khoá, không dựa vào cờ chung `SCENE_CAST_OK`); bộ qua `validateMockSet` ở chế độ draft.
  - Hàm thuần `setStatus(set, ctx)` trả `writing | text-done | images | released`; `scripts/set-status.mjs` in bảng mọi bộ và số bộ `text-done`
    so với mục tiêu `targetSets` trong `src/content/mock-sets/_plan.json` (hiện 30 theo SPEC-11 AC-11-12; v12 từng là 10; bội của 5, người dùng đổi được).
  - (v4–v17, bỏ ở v18 theo SPEC-11 AC-11-12) Script tạo hình từng từ chối chạy khi `set-status` báo ít hơn `targetSets` bộ `text-done` hoặc có đợt chưa đạt lấy mẫu.
    Hiện (v18): giai đoạn hình chạy theo từng bộ ("xong đề nào cho dùng đề đó"), `imageGate` của `set-status` chỉ là thông tin; chặn phát hành vẫn do `releasableSets` (mục 3: đợt chưa đạt lấy mẫu thì bộ không phát hành).
  - Lấy mẫu đợt (mục 6) ghi trong `docs/content-review/samples.json` (định dạng thuộc 1a): mảng `{wave, seed, items: [id], fails: [id], date}`;
    `fails` = lỗi mẫu đã được người sửa xác nhận; tỉ lệ lỗi = |fails| / |items|; `items` phải ≥ 10 % số câu của đợt (làm tròn lên); hàm thuần `imageGate(status, samples, plan)` trả lý do chưa đủ (thiếu bộ, đợt chưa lấy mẫu,
    đợt lỗi mẫu > 5 %) hoặc rỗng; `set-status` in kết quả này (v18: thông tin, script hình không bắt buộc gọi).
  - Test: lib — `setStatus` cho bộ thiếu pre-pass, pre-pass lệch hash sau khi sửa prompt, 2 dòng cùng một reviewer, khoá cảnh thiếu/cast sai, bộ đủ;
    `imageGate` cho thiếu bộ, đợt chưa lấy mẫu, đợt lỗi 6 %, mọi thứ đủ; content — mọi bộ mà
    `set-status` báo `text-done` thoả các điều trên (không đòi đủ 30 bộ trong lúc đang soạn).
- **AC-7-7** Lấy mẫu: `samples.json` có hạt giống, danh sách câu (≥ 10 % đợt), kết quả; đợt có tỉ lệ lỗi mẫu > 5 % hoặc chưa có mẫu không
  được phát hành (test build); trang bộ đề ghi "câu hỏi do AI soạn, 2 AI duyệt, chưa có người bản xứ duyệt" (test build).
- **AC-7-8** Lịch sử: lọc theo bộ, thống kê theo 9 dạng gộp qua mọi lần thi (test hàm thuần trong core.test.mjs).
- **AC-7-9** Trùng chéo trường như mục 1 (trong bộ, giữa các bộ, với 55 câu luyện); test hồi quy với d1-q72/d1-q17 vòng 1; cụm trong
  `_phrases.json` không bị báo, phương án < 12 ký tự và ô bảng chỉ có số không bị báo (v9), mục `_phrases.json` dài quá 30 ký tự hoặc có chữ số là lỗi; Đề 1–3 hiện tại không còn lỗi. Test: schema + content.
- **AC-7-10** Mỗi bộ (kể cả Đề 1–3): vị trí đáp án 0–3 mỗi loại 15–25 câu; đáp án là phương án dài nhất duy nhất ≤ 22/80. Test: content.
- **AC-7-11** `docs/content-review/README.md` có bảng lỗi theo bộ (vòng, số câu fail, loại lỗi) cho mọi bộ đã phát hành. Test: content
  (mỗi bộ phát hành có một dòng).

## Kế hoạch

| Giai đoạn | Việc | Ước lượng |
|---|---|---|
| 0 | Đề 1–3 soạn xong, 50 câu chữ/bộ verified (2026-12-13) | — |
| 1a | Công cụ soạn (cần trước khi soạn Đề 4): AC-7-1, 7-2, 7-9, 7-10, 7-12 | 1 code gate + 1 test gate |
| 1b | Phát hành và giao diện (cần trước giai đoạn hình/phát hành): AC-7-3, 7-4, 7-5, 7-7, 7-8, 7-11 | 1 code gate + 1 test gate |
| 1 (tổng) | Hạ tầng quy mô (không gồm hình): `_topics.json` (bảng `assign` cho Đề 1–3), duyệt lại 90 câu có hình của Đề 1–3 theo hash pre-pass, `plan-set`, trùng gần, phát hành từng bộ (v13; v9–v12 theo đợt), trang chọn nhiều bộ, lấy mẫu, `set-status` | 2 code gate + 2 test gate (1a, 1b) |
| 2 | (v12, đã thay ở v17: Đề 11–30 đang làm) Đề 4–10 xong chữ (Đề 11–30 bổ sung sau, cùng quy trình) + prompt cảnh, 5 bộ một lô (soạn song song, review song song); lấy mẫu reviewer 3 mỗi đợt (đợt 1 = Đề 1–5) | giả thuyết: mỗi bộ 1–2 ngày chữ + review; đo lại sau lô đầu |
| 3 | Giai đoạn hình theo từng bộ (v19; v4–v18 từng làm một lần cho `targetSets` bộ; Đề 1–10 đã có hình) + 25 câu luyện: spec riêng (cách tạo, model qua so sánh thử, chi phí), tạo, pick, duyệt chính thức câu có hình, phát hành | theo spec giai đoạn hình |
| 4 | Đánh giá sau Đề 10 (v12), rồi sau Đề 30 khi bổ sung: tỉ lệ lỗi theo đợt, độ đa dạng tình huống; người dùng quyết có lên 50 không | — |

Ước tổng thời gian (giả thuyết, đo lại sau đợt 1 và 2): khoảng 6–9 tuần cho 30 bộ. Đề 1 vòng 1 cần 2 vòng duyệt (fail: trùng chéo
trường, 7 câu công tác, mẹo độ dài), Đề 2–3 cần 3 vòng; phần chữ + review là giới hạn chính. Thời gian giai đoạn hình ước lượng ở spec riêng.

## Luồng chạy

```mermaid
flowchart TD
  T[_topics.json] --> P[plan-set: phiếu giao việc bộ n]
  P --> W[3 người soạn song song]
  W --> M[Gộp de-n.json draft + MOCK_SCENES]
  M --> V{validate: schema, khung, trùng nguyên văn, trùng gần}
  V -- lỗi --> W
  V -- đạt --> R[2 reviewer: 50 câu chữ chính thức, 30 câu hình duyệt trước]
  R -- fail --> F[Sửa] --> R
  R -- pass --> X[Bộ xong chữ, vẫn draft]
  X --> L{Đợt đã có mẫu reviewer 3 ≥ 10% câu của đợt, chữ + prompt, lỗi ≤ 5%?}
  L -- không --> RR[2 reviewer mới duyệt lại cả đợt, sửa] --> L
  L -- có --> H[Giai đoạn hình của bộ đó: tạo hình theo từng bộ]
  X --> P
  H --> I[Pick ảnh, duyệt chính thức 30 câu có hình mỗi bộ]
  I -- ảnh sai --> H
  I --> D[Bộ verified, bỏ draft]
  D --> B{Build thường: bộ không draft, 80 câu verified, đợt đạt mẫu?}
  B -- có --> BP[Phát hành bộ đó ngay]
  B -- không --> BS[Bộ đó chưa phát hành, các bộ khác không bị chặn]
  B --> U[Đánh giá, người dùng quyết có lên 50]
```

## Rủi ro

- **Chất lượng ở quy mô lớn (cao, người dùng chấp nhận):** 2 400 câu (30 bộ) chỉ qua reviewer AI, không có người bản xứ; lỗi tự nhiên của
  tiếng Nhật có thể lọt. Giảm bằng lấy mẫu reviewer thứ 3 và ghi rõ trên trang.
- **Lặp tình huống/cách hỏi (trung bình):** càng nhiều bộ càng dễ lặp; ma trận tình huống + trùng gần giảm nhưng không loại hết.
- **Phát hành muộn (thấp từ v13):** từ v19 hình làm theo từng bộ (v4–v18 từng chờ `targetSets` bộ xong chữ), và từ v13 mỗi bộ lên web ngay khi xong hình, không chờ cả đợt.
- **Gỡ bộ đã phát hành (thấp, v19):** `waveSample` chỉ dùng mẫu mới nhất của đợt; lấy mẫu lại khi bộ sau của đợt phát hành mà mẫu < 10 % đợt hoặc lỗi > 5 % thì các bộ đã phát hành của đợt bị gỡ ở build kế tiếp (SPEC-11 AC-11-12 đã chấp nhận).
- **Ít bộ lúc đầu (thấp, v13):** khi mới có 1–2 bộ, `/thi-thu/` đã bỏ Thi giờ thật dùng ngân hàng; Thi nhanh vẫn còn, người học làm hết bộ thì chờ bộ kế tiếp.
- **Lỗi nội dung phát hiện sau khi có ảnh (trung bình):** lấy mẫu chạy trước giai đoạn hình, nhưng duyệt chính thức câu có hình vẫn có thể bắt
  lỗi chữ; khi đó sửa chữ cho khớp ảnh nếu được, chỉ tạo lại ảnh khi bắt buộc.
- **Duyệt lại câu có hình của Đề 1–3 (thấp):** 90 câu × 2 reviewer vì kết quả trước chưa theo hash AC-7-12; chủ đề lưu ngoài câu nên 150 câu
  chữ đã verified không phải duyệt lại.
- **Chi phí/thời gian hình chưa chốt (thấp):** do spec giai đoạn hình ước lượng và đo bằng lần so sánh thử; không chạy trước khi spec đó qua gate.
- **Prompt cảnh không hợp model được chọn (trung bình):** ~900 prompt (30 bộ × 30 câu có hình) viết trước khi biết model. Giảm bằng dạng prompt không phụ thuộc model
  (mục 2 bước 5) và so sánh thử model trên cảnh của Đề 1–3 ở đầu giai đoạn hình; nếu model đòi cách mô tả khác, script chuyển đổi, không viết lại tay.
- **Lặp chủ đề (trung bình):** trần chủ đề + trùng chéo trường + trùng gần giảm nhưng không loại hết lặp ý.
- **Thời gian (trung bình):** ước lượng là giả thuyết; đo lại sau đợt 1–2.
- **Chi phí token AI (trung bình):** mỗi bộ ~1 triệu token (3 người soạn + 2 reviewer + sửa); 50 bộ ~50 triệu token.
- **Dung lượng repo (thấp):** ~60 MB ảnh WebP; trong giới hạn GitHub Pages (1 GB) nhưng clone chậm hơn.
- **Khung độ khó chưa hiệu chỉnh (thấp):** giữ ghi chú "ước lượng" như SPEC-5.

## Câu hỏi mở

Không còn câu cần người dùng trả lời trước khi làm. Các giá trị dự án tự chọn (ngưỡng trùng gần 0,45, quy tắc lấy mẫu;
≤ 2 ảnh dev/bộ chỉ khi giai đoạn hình dùng hạn mức miễn phí) được báo lại người dùng và có thể chỉnh sau đợt 1.
