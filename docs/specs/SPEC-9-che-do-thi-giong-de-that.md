# SPEC-9: Chế độ thi giống đề thật (không lộ chữ khi đang làm bài)

- Trạng thái: Draft (v4 — spec gate v3 không đạt: bỏ mục bỏ mảng kana `data-speak` (không cần khi đo gzip, nút Nghe có thể im lặng); thêm mục 8 thông báo lỗi giọng đọc ở chế độ thi không ghi "Đã mở lời thoại"; ghi rõ KB = 1024 byte và số gzip là ước lượng; v3 — gate code #352: trang bộ đề thật 462–530 KB HTML thô, vượt 400 KB; người dùng chọn "Đo theo gzip": ngân sách HTML trang bộ đề đổi thành ≤ 120 KB sau gzip, bỏ chuỗi kana đọc lặp `data-speak` của thẻ câu, sửa dòng luật thi "Xem lời thoại"; v2 — sửa theo spec gate #350: Rủi ro thống nhất phạm vi Thi nhanh; lý do không làm 発言聴解/総合聴解 theo đúng docs/research; bỏ aria-label cố định; v1)
- Task: BL-16
- Dựa trên: SPEC-1 (thẻ câu hỏi, AC-1-9 luật thi thử, AC-1-24 ảnh có alt), SPEC-5 (trang bộ đề, AC-5-7 đọc được không cần JS),
  `docs/research/01-bjt-chinh-thuc.md` (場面把握: nhìn ảnh, 4 lựa chọn được đọc lên [S1])

## Yêu cầu (lời người dùng)

> "khi đi thi thật, có hiển thị nội dung tiếng việt như phần khoanh đỏ không?" (2026-12-17, ảnh chụp câu 1 trang bộ đề, khoanh dòng
> "Hình minh hoạ (mô phỏng): Trong văn phòng, một người đàn ông cầm danh thiếp bằng hai tay và đưa cho một người phụ nữ…").

Trả lời: đề thật không có chữ tiếng Việt; với 場面把握, đề thật chỉ cho xem ảnh, câu hỏi và 4 lựa chọn được đọc lên. Đề xuất hai việc:
(1) không hiện chú thích tiếng Việt khi đang làm bài, chuyển vào phần đáp án; (2) câu 場面把握 chỉ nghe câu hỏi và 4 lựa chọn, chỉ có 4 ô số.
Người dùng: "Làm cả hai".

v3: gate code #352 thấy trang bộ đề thật (Đề 1 462 KB, Đề 2 492 KB, bản nháp Đề 3–10 tới 530 KB HTML thô; gzip ~88 KB) vượt ngân sách 400 KB
của AC-5-10/AC-7-5. Phương án được hỏi: đo theo gzip; tách giải thích ra file tải sau; tách bộ đề thành 3 trang. Người dùng: "Đo theo gzip".

## Phạm vi

Áp dụng cho thẻ câu hỏi ở **chế độ thi** (`data-mode="mock"`): trang bộ đề `/thi-thu/de-n/` và Thi nhanh/Thi giờ thật ở `/thi-thu/`.
Trang luyện tập theo level (`data-mode="practice"`) giữ nguyên: vẫn hiện chú thích, chữ câu hỏi và lời thoại để hỗ trợ người học.

1. **Chú thích hình tiếng Việt:** ở chế độ thi, `<figure class="scene">` chỉ còn ảnh, không có `<figcaption>`. Mô tả `scene.vi` chuyển vào
   phần "Đáp án & giải thích" (`details.answer`) thành `<p class="scene-note"><b>Hình minh hoạ (mô phỏng):</b> …</p>`, đứng đầu phần đó.
   Máy thi đã ẩn `details.answer` khi đang làm bài và hiện lại khi chấm (`markCard`), nên chú thích chỉ thấy sau khi nộp bài.
2. **Alt của ảnh ở chế độ thi** không tả cảnh (tả cảnh là lộ đáp án với người dùng trình đọc màn hình và khi ảnh không tải):
   alt cố định "Hình minh hoạ của câu hỏi; mô tả bằng chữ có trong phần đáp án sau khi nộp bài." (≥ 30 ký tự, giữ luật AC-1-24 alt ≥ 30 ký tự).
   Chế độ luyện tập giữ alt tả cảnh như cũ.
3. **場面把握 chỉ nghe:** thẻ câu `type = 場面把握` ở chế độ thi có thuộc tính `data-listen-only`. Khi máy thi chạy (`.mock-js`) và thẻ chưa chấm
   (không có lớp `is-correct`/`is-wrong`): ẩn chữ câu hỏi (`.stem`) và chữ của 4 lựa chọn (`.opt [lang="ja"]`, `display: none` nên trình đọc
   màn hình cũng chỉ đọc số); nút lựa chọn chỉ còn số 1–4 (không gắn `aria-label` cố định, để khi không JS hoặc sau khi chấm nút vẫn đọc đủ chữ); hiện dòng hướng dẫn `<p class="listen-hint">` "Nghe câu hỏi và 4 lựa chọn, rồi chọn số."
   Nút "Nghe" đọc lời dẫn (có câu hỏi) và 4 lựa chọn như hiện nay (phần 1 đã đẩy 4 lựa chọn vào lời đọc). Sau khi chấm, chữ hiện lại để xem lại.
   Không có JS (không `.mock-js`): mọi chữ vẫn hiện, trang đọc được như AC-5-7.
4. **Lời thoại ở chế độ thi** (suy ra từ cùng yêu cầu "giống đề thật": đề thật không cho đọc lời thoại phần nghe): khối "Xem lời thoại"
   (`details.transcript`) chuyển vào `details.answer` (sau chú thích hình), nên chỉ mở được sau khi nộp bài. Chế độ luyện tập giữ nguyên.
5. CSS bố cục chế độ thi (`mock.css`) bỏ ô lưới riêng của `.transcript` (giờ nằm trong `.answer`); `.document` và `.passage` (phần đọc) giữ nguyên.
6. Không đổi nội dung câu, hash duyệt, đáp án; không đổi trang lịch sử.
7. **Ngân sách HTML trang bộ đề (v3):** đo kích thước tải về: HTML mỗi trang bộ đề ≤ 120 KB sau gzip (mức 9), thay cho ≤ 400 KB HTML thô
   (AC-5-10, AC-7-5 sửa theo), KB = 1024 byte. GitHub Pages gửi HTML nén nên đây là ước lượng số byte người dùng tải (máy chủ có thể nén
   mức khác hoặc dùng brotli; dư ~30 % so với trang lớn nhất hiện nay). Đo trên mọi trang bộ đề trong `dist` (build thường và `--draft`)
   lẫn 50 bộ dựng trong bộ nhớ. AC-1-18 (CSS + JS < 61 440 byte, đo thô) không đổi.
8. **Thông báo khi không đọc được (v4):** nút Nghe lỗi (trình duyệt không hỗ trợ, máy không có giọng tiếng Nhật, không tải được trình phát,
   không đọc được) vẫn mở `details.transcript`, nhưng chỉ thêm câu "Đã mở lời thoại." khi lời thoại thấy được (`offsetParent` khác null).
   Ở chế độ thi lời thoại nằm trong `details.answer` đang ẩn nên thông báo chỉ nêu lỗi, không lộ và không báo sai. Luyện tập giữ như cũ.
   (v3 từng bỏ mảng kana `data-speak` để giảm cỡ trang; spec gate v3 không đạt vì không cần sau khi đo gzip và nút Nghe im lặng nếu module
   tải lười chưa xong — v4 bỏ, `data-speak` giữ mảng JSON như trước.)
9. **Dòng luật thi (v3):** luật trên `/thi-thu/` và trang bộ đề đổi "Câu nghe có nút Nghe và "Xem lời thoại"" thành: câu nghe có nút Nghe;
   lời thoại xem được trong phần đáp án sau khi nộp bài.

Không làm: phát âm thanh tự động, giới hạn số lần nghe, ẩn chữ câu hỏi/lựa chọn của các dạng nghe khác (発言聴解, 総合聴解). `docs/research/01-bjt-chinh-thuc.md`
ghi ở đề thật các lựa chọn của hai dạng này cũng được đọc lên, nhưng người dùng chỉ chọn làm 場面把握; báo lại người dùng, làm ở spec sau nếu họ muốn.

## Tiêu chí chấp nhận

- **AC-9-1** Chế độ thi: mọi thẻ có `scene` không có `<figcaption>`; `details.answer` có `<p class="scene-note"><b>Hình minh hoạ (mô phỏng):</b> {scene.vi}</p>`
  đứng trước dòng "Đáp án đúng". Chế độ luyện tập: `<figcaption>` như cũ, không có `scene-note`. Test: build (trang bộ đề dựng trong bộ nhớ + trang level thật).
- **AC-9-2** Chế độ thi: `<img class="scene-img">` có alt cố định của mục 2, không chứa `scene.vi`; chế độ luyện tập alt tả cảnh như cũ; luật AC-1-24
  (alt ≥ 30 ký tự, lazy) vẫn đạt mọi trang. Test: build + art-pipeline.
- **AC-9-3** Chế độ thi, câu 場面把握: thẻ có `data-listen-only`, có `<p class="listen-hint">` với câu hướng dẫn, nút lựa chọn không có `aria-label`;
  câu dạng khác không có `data-listen-only` và không có `listen-hint`; chế độ luyện tập không có. CSS có luật ẩn `.stem` và `.opt [lang="ja"]`
  chỉ khi `.mock-js` và thẻ chưa có `is-correct`/`is-wrong`, và luật hiện `listen-hint` chỉ khi `.mock-js` (không JS thì ẩn hướng dẫn, chữ vẫn hiện). Test: build.
- **AC-9-4** Trình duyệt: trên trang bộ đề, khi đang làm câu 場面把握 không thấy chữ câu hỏi, chữ lựa chọn hay chú thích tiếng Việt, chỉ thấy ảnh,
  nút Nghe, hướng dẫn và 4 ô số; chọn được đáp án; sau khi nộp bài, phần xem lại hiện chữ, chú thích và lời thoại. Câu nghe dạng khác khi đang làm
  không có "Xem lời thoại". Test: kiểm tra bằng trình duyệt (ảnh chụp kèm gate).
- **AC-9-5** Chế độ thi: `details.transcript` nằm trong `details.answer`; ngoài `details.answer` không có `class="transcript"`. Chế độ luyện tập giữ
  `transcript` ngoài `answer` như cũ. `mock.css` không còn ô lưới `.transcript`. Test: build.
- **AC-9-6** (v3) Ngân sách: CSS+JS (AC-1-18) vẫn đạt; HTML mỗi trang bộ đề ≤ 120 KB sau gzip mức 9, đo trên mọi trang bộ đề trong `dist`
  (build thường và `--draft`) và trên 50 bộ dựng trong bộ nhớ; `npm test` không lỗi. Test: build + content.
- **AC-9-7** (v4) Nút Nghe lỗi: thông báo chỉ thêm "Đã mở lời thoại." khi `.transcript` của thẻ thấy được; ở chế độ thi đang làm bài
  (lời thoại trong `details.answer` ẩn) không có câu đó; `data-speak` của thẻ câu vẫn là mảng kana JSON. Test: build (mã `fallback`, vị trí lời thoại)
  + trình duyệt (giả lập máy không có giọng tiếng Nhật ở trang bộ đề và trang level).
- **AC-9-8** (v3) Luật thi trên `/thi-thu/` và trang bộ đề không còn "Xem lời thoại" mà ghi lời thoại xem trong phần đáp án sau khi nộp. Test: build.

## Luồng chạy

```mermaid
flowchart TD
  Q[questionCard q, mode] --> M{mode = mock?}
  M -- practice --> P[Giữ nguyên: figcaption, alt tả cảnh, lời thoại ngoài đáp án]
  M -- mock --> F[figure chỉ có ảnh, alt cố định]
  F --> A[details.answer: scene-note + lời thoại + đáp án + giải thích]
  A --> L{type = 場面把握?}
  L -- có --> LO[data-listen-only + listen-hint]
  L -- không --> N[Chữ câu hỏi và lựa chọn hiện như cũ]
  LO --> J{Có JS: .mock-js?}
  J -- không --> R[Mọi chữ hiện, đọc được không cần JS]
  J -- có --> H[Đang làm: ẩn stem và chữ lựa chọn, hiện hướng dẫn]
  H --> S[Nộp bài: markCard thêm is-correct/is-wrong, mở details.answer]
  H --> T[Nghe lỗi: báo lỗi, không ghi Đã mở lời thoại vì lời thoại đang ẩn]
  N --> S
  S --> V[Xem lại: hiện chữ, chú thích, lời thoại]
```

## Rủi ro

- **Người học chưa quen nghe (thấp):** câu 場面把握 khó hơn khi không có chữ (ở cả trang bộ đề lẫn Thi nhanh/Thi giờ thật); đúng với đề thật, trang luyện tập theo level vẫn có chữ để luyện.
- **Trình đọc màn hình (thấp):** alt không tả cảnh nên người khiếm thị không làm được 場面把握 ở chế độ thi; mô tả vẫn có sau khi nộp. Đề thật cũng không có mô tả.
- **Giọng máy đọc (thấp):** nếu trình duyệt không có giọng tiếng Nhật thì câu 場面把握 không làm được; nút Nghe đã báo lỗi giọng (`tts-msg`) như hiện nay.
- **Đổi ngân sách (thấp, v3):** HTML thô lớn hơn (tới ~530 KB) nhưng tải về ~90 KB nhờ gzip; máy yếu phân tích HTML lâu hơn chút. Người dùng đã chọn.
- **Lời thoại (mục 4) là phần suy ra (thấp):** người dùng chỉ nêu chú thích và 場面把握; ẩn lời thoại khi đang thi cùng mục đích "giống đề thật", báo lại người dùng.

## Câu hỏi mở

Không còn. Mục 4 (lời thoại) báo lại người dùng sau khi làm.
