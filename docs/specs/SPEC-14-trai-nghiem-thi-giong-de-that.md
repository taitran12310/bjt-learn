# SPEC-14: Trải nghiệm thi giống đề thật

- Trạng thái: Draft (v3: bỏ câu "đề thật chỉ phát một lần" vì chưa xác minh (AC-1-9 cấm); gợi ý ngắn một dòng; màn hẹp đưa trình phát xuống cuối thẻ)
- Task: BL-22
- Dựa trên: SPEC-9 (chế độ thi: ẩn lời thoại, 場面把握 chỉ nghe), SPEC-13 (trình phát), SPEC-1 AC-1-18 (CSS+JS < 60 KB/trang),
  AC-1-29 (bật/tắt furigana)

## Yêu cầu (lời người dùng)

> "Làm SPEC-14"

Các điểm đã nêu trước đó trong cuộc trò chuyện:

> "Khi chuyển câu, tôi nghĩ nên tự start âm thanh mới đúng chứ nhỉ (thực tế khi đi thi thì như nào)"

> "khi nghe có vẻ đang bị lặp lại giải thích của phần. VD: như giải thích nhìn hình và chọn phương án đúng nhất. khi thi thực tế,
> tôi nghĩ nó sẽ có phần giải thích trước khi vào làm. và khi làm đến từng câu thì không có lời giải thích này mới đúng chứ nhỉ?"

Người dùng đã chọn: "Ẩn cho giống đề thật" (ẩn chữ câu hỏi và phương án của 発言聴解 / 総合聴解 khi thi). Các lỗi do phiên điều
phối phát hiện: chữ Hán có ruby bị hở khoảng trắng, chọn đáp án làm trang tự cuộn, mỗi câu không gọn trong một màn hình.

## Phạm vi

1. CSS ruby (style.css): chữ Hán không bị giãn khi furigana dài hơn chữ gốc.
2. Máy thi (study.mjs): chỉ focus và cuộn khi đổi câu; tự phát âm thanh khi hiện câu nghe; câu dẫn phần đọc một lần; phím tắt.
3. Dựng câu (components.mjs, pages.mjs): chỉ nghe cho cả phần 1 ở chế độ thi; tách câu dẫn chung của một dạng; sửa dòng luật thi.
4. Bố cục khi đang thi (mock.css): ẩn phần giới thiệu, gọn trong một màn hình, thanh điều hướng dính đáy.
5. Không đổi: dữ liệu bộ đề (`src/content/mock-sets/*`, phiên khác quản lý), trang luyện theo level, trình phát (SPEC-15 làm tốc
   độ và giọng).

## Tiêu chí chấp nhận

- **AC-14-1** Ruby: `ruby { ruby-align: center; }`. Trong câu có 「送料」「注文」, hai chữ Hán đứng sát nhau (không hở) cả khi bật
  lẫn tắt furigana. Bằng chứng: đo trên Chromium (khung trình duyệt) khoảng cách giữa hai chữ trong cùng một nhóm ruby, và test
  CSS. Khoảng cách giữa hai nhóm ruby liền nhau (ví dụ {品質}{管理}) khi furigana dài hơn chữ gốc là ngoài phạm vi (xem Rủi ro).
- **AC-14-2** Chọn đáp án ở chế độ thi không cuộn trang và không đổi focus: `show()` chỉ chạy `focus` + `scrollIntoView` khi câu
  hiện ra khác câu trước (`id !== shownId`). Có test.
- **AC-14-3** Chỉ nghe cho cả phần 1 khi thi: mọi câu `part === 1` ở chế độ thi (場面把握, 発言聴解, 総合聴解) có
  `data-listen-only` và dòng gợi ý ngắn một dòng "Nghe rồi chọn số 1–4."; khi máy thi chạy, chữ câu hỏi và chữ phương án bị ẩn tới khi chấm (giữ cơ chế CSS SPEC-9).
  Không JS thì chữ vẫn hiện. Hình cảnh (nếu có) vẫn hiện. Trang luyện theo level không đổi. Phần 2, 3 không đổi.
- **AC-14-4** Tự phát âm thanh: ở chế độ thi, khi một câu có nút Nghe được hiện ra (bấm Bắt đầu, Câu tiếp, Bỏ qua, ←/→, hết giờ
  phần), máy thi tự bấm Nghe của câu đó. Chọn đáp án không phát lại. Âm thanh câu trước dừng khi đổi câu (như hiện nay). Nút
  Nghe vẫn bấm lại được. Nếu máy không có giọng tiếng Nhật thì hiện thông báo như khi bấm tay. Dòng luật thi ghi: "Câu nghe tự
  phát khi hiện câu; bấm Nghe để nghe lại." Không ghi đề thật phát mấy lần, vì chưa có nguồn xác minh (AC-1-9 cấm câu "chỉ
  phát/nghe một lần").
- **AC-14-5** Câu dẫn đọc một lần: khi dựng trang bộ đề, với mỗi dạng câu, nếu mọi câu của dạng đó có cùng lời đầu tiên của
  ナレーター (ví dụ 場面把握: 「写真を見てください。…」) thì lời đó là **câu dẫn của dạng**. Quy tắc tính trên các câu có trong
  từng trang (trang bộ đề, và trang /thi-thu/ cho Thi nhanh / Thi giờ thật):
  - `data-speak` của từng câu không còn câu dẫn; nút Nghe mang câu dẫn riêng (`data-intro`).
  - Trong một lần thi, câu dẫn của một dạng chỉ đọc ở **lần nghe đầu tiên** của dạng đó (thường là lần tự phát ở câu đầu của dạng;
    nếu trình duyệt chặn tự phát thì là lần bấm Nghe đầu tiên). Các lần nghe sau (câu sau, bấm nghe lại) chỉ đọc phần riêng.
    Trình xử lý nút Nghe (app.mjs) nhớ các câu dẫn đã đọc trên khung máy thi (`[data-mock]`); bắt đầu lần thi mới thì xoá.
  - Lời thoại trong phần đáp án (sau khi nộp) vẫn đủ, kể cả câu dẫn. Dữ liệu bộ đề không bị sửa.
  - Dạng có lời đầu khác nhau giữa các câu (発言聴解, 総合聴解…) không có câu dẫn.
- **AC-14-6** Một màn hình: khi đang thi (thanh trạng thái hiện), phần giới thiệu phía trên máy thi (tiêu đề, mô tả, ghi chú) và
  tiêu đề "Phần N" bị ẩn; thanh điều hướng dính đáy ở mọi bề rộng; hình cảnh cao tối đa theo màn hình. Câu chỉ nghe xếp 4 nút số
  thành một hàng; ở màn ≤ 999 px, trình phát (hiện ra khi đang đọc) xuống cuối thẻ để nút Nghe, gợi ý và 4 nút số không bị
  đẩy xuống. Đo ở Đề 1, câu 1 (場面把握) và câu 16 (総合聴解) tại 1280×800 và 375×812: đầu câu, hình, nút Nghe, 4 phương án
  và nút Câu tiếp đều nằm trong màn hình khi chưa cuộn. Khi nộp bài, phần giới thiệu hiện lại. Bằng chứng: đo vị trí phần tử
  trên Chromium (khung trình duyệt) và ảnh; repo không có bộ test trình duyệt tự động.
- **AC-14-7** Phím tắt khi đang thi: → = nút Câu tiếp / Bỏ qua / Nộp bài (giữ hỏi xác nhận); ← = Câu trước (chỉ khi được quay
  lại); 1–4 = chọn phương án. Bỏ qua khi đang gõ trong ô nhập, khi có phím Ctrl/Alt/Meta, hoặc khi chưa bắt đầu / đã nộp. Dòng
  luật thi nhắc phím tắt.
- **AC-14-8** Ngân sách: mọi trang vẫn < 60 KB CSS+JS (trang bộ đề đang còn ~1,7 KB). Toàn bộ test cũ vẫn qua; test SPEC-9
  AC-9-3 được cập nhật theo AC-14-3 (không xoá kiểm tra). Có ảnh trước/sau ở 1280×800 và 375×812.

## Luồng chạy

```mermaid
flowchart TD
  B[build trang bộ đề] --> I{mọi câu của dạng có cùng lời đầu ナレーター?}
  I -->|có| S[data-speak bỏ câu dẫn, nút Nghe có data-intro]
  I -->|không| N[data-speak như cũ]
  U[Người thi bấm Bắt đầu / Câu tiếp / phím →] --> SH[show: đổi câu]
  SH --> F[focus đầu câu + cuộn lên thanh trạng thái]
  SH --> A{câu có nút Nghe?}
  A -->|có| D{dạng này đã đọc câu dẫn trong lần thi?}
  D -->|chưa| P1[đọc câu dẫn + phần riêng]
  D -->|rồi| P2[chỉ đọc phần riêng]
  A -->|không| R[câu đọc: không phát]
  C[Chọn đáp án / phím 1–4] --> SH2[show: cùng câu] --> K[chỉ cập nhật nút, không cuộn, không phát lại]
```

## Rủi ro

- Tự phát âm thanh cần thao tác người dùng: lần phát nằm trong sự kiện bấm/phím nên Chrome và Safari cho phép; khi hết giờ phần
  (không có thao tác) trình duyệt có thể chặn, khi đó người thi bấm Nghe và vẫn nghe câu dẫn (AC-14-5).
- Khoảng hở giữa hai nhóm ruby liền nhau khi furigana dài hơn chữ gốc: Chromium chưa hỗ trợ cho furigana tràn sang chữ bên cạnh
  (ruby-overhang). Không sửa trong spec này; nếu người dùng vẫn thấy hở thì làm riêng. Safari: chưa rõ hỗ trợ ruby-align.
- Ẩn chữ 総合聴解 làm câu khó hơn trang luyện: đúng ý người dùng ("giống đề thật"), chữ vẫn xem được sau khi nộp.
- Ngân sách trang bộ đề còn ít: code phải gọn; nếu vượt thì chuyển luật chỉ-trang-thi sang mock.css hoặc rút gọn.
- `:has()` cho việc ẩn phần giới thiệu: trình duyệt cũ không hỗ trợ thì phần giới thiệu vẫn hiện (chỉ kém gọn, không hỏng).

## Câu hỏi mở

- Nhiều khả năng đề thật chỉ phát mỗi câu một lần (chưa có nguồn chính thức). Có nên khoá nút Nghe sau lần phát đầu (tuỳ chọn "nghiêm như đề thật") không? Đề xuất: chưa,
  giữ nghe lại được vì đây là trang luyện; hỏi người dùng sau.
- "Khoảng ước lượng theo nhãn J5–J1+" (không phải điểm IRT): để spec riêng khi người dùng muốn.
