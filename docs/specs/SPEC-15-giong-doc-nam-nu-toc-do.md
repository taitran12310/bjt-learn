# SPEC-15: Giọng đọc: tốc độ 1.0×, giọng nam/nữ theo người nói

- Trạng thái: Draft (v2: giọng nam trùng giọng mặc định thì vẫn hạ cao độ; nói rõ nhánh nào kiểm được trên máy này)
- Task: BL-23
- Dựa trên: SPEC-13 (trình phát, nhóm nút tốc độ AC-13-3), SPEC-14 (câu dẫn đọc một lần, `data-intro`),
  SPEC-1 AC-1-18 (CSS+JS < 60 KB/trang)

## Yêu cầu (lời người dùng)

> "Làm SPEC-15"

Phạm vi SPEC-15 đã nêu ở cuối SPEC-14 và được người dùng chấp nhận khi chọn làm tiếp: "tốc độ mặc định 1.0×; đổi giọng
nam/nữ theo người nói". Lý do: mọi lời thoại hiện đọc bằng cùng một giọng nữ ở 0,9×, nên khó phân biệt ai nói (đề thật có
giọng nam, giọng nữ và người dẫn), và tốc độ chậm hơn đề thật.

## Phạm vi

1. Trình phát (`player.mjs`): tốc độ mặc định 1×; chọn giọng cho từng lời theo người nói.
2. Dựng câu (`components.mjs`): ghi người nói của từng lời vào nút Nghe.
3. Không đổi: dữ liệu bộ đề và level (trường `audio[].speaker` đã có: 男, 女, ナレーター), trình phát của trang hội thoại
   (một lời, giọng mặc định), cách chọn giọng tiếng Nhật mặc định (`pickJapaneseVoice`).
4. Ngoài phạm vi: giọng TTS neural thu sẵn (Style-Bert-VITS2, VOICEVOX…): cần kiểm giấy phép và lưu file âm thanh, để spec riêng.

## Tiêu chí chấp nhận

- **AC-15-1** Tốc độ mặc định: `playerInit` mặc định `rate = 1`; nhóm nút tốc độ đặt sẵn 1×. Bốn mức 0,7× / 0,9× / 1× / 1,2× giữ
  nguyên. Test AC-13-3 và test `playerInit` được cập nhật theo (không xoá kiểm tra).
- **AC-15-2** Ghi người nói: nút Nghe của câu có ít nhất một lời 男 mang `data-who`, một ký tự cho mỗi phần tử của
  `data-speak`, cùng thứ tự: `m` cho lời 男, `f` cho lời khác (女, ナレーター, các phương án 「1。…」 của phần 1). Câu không có lời
  男 thì không có `data-who` (giọng như cũ). Câu dẫn tách ra theo SPEC-14 (`data-intro`) không có ký tự trong `data-who`.
- **AC-15-3** Khớp lời với người nói khi có câu dẫn: khi máy thi chèn câu dẫn vào đầu danh sách lời (SPEC-14), lời thứ `i` vẫn
  lấy đúng ký tự người nói, tính từ cuối danh sách (`who[i - (số lời - who.length)]`); lời không có ký tự (câu dẫn) đọc bằng giọng
  mặc định. Hàm thuần, có test.
- **AC-15-4** Chọn giọng nam: lời `m` đọc bằng giọng tiếng Nhật nam nếu máy có (tên chứa Otoya, Hattori, Ichiro, Keita, Daichi
  hoặc Naoki; không dùng các giọng "vui" của macOS như Grandpa, Rocko). Máy không có giọng nam, hoặc giọng nam đó cũng chính là giọng mặc
  định (ví dụ máy chỉ có Otoya), thì lời `m` đọc bằng giọng mặc định với cao độ thấp hơn (`pitch` 0,7) để vẫn nghe ra hai người. Lời `f` đọc bằng giọng mặc định, cao độ 1. Hàm chọn giọng nam là hàm thuần, có test.
- **AC-15-5** Không hỏng chỗ khác: trang hội thoại, các nút phát / tạm dừng / tua / đổi tốc độ vẫn chạy như SPEC-13; đổi tốc độ giữa
  chừng vẫn giữ đúng giọng của lời đang đọc. Kiểm trên trình duyệt (Chromium khung trình duyệt): ghi lại `voice`, `pitch`, `rate`
  của từng lời được đọc ở một câu có cả 男 và 女 (Đề 1) và ở câu 1 khi thi (có câu dẫn). Máy kiểm (macOS, Chromium) chỉ có Kyoko và các giọng
  "vui", nên trình duyệt chỉ kiểm được nhánh hạ cao độ; nhánh có giọng nam thật và nhánh giọng nam trùng giọng mặc định kiểm bằng
  test hàm thuần.
- **AC-15-6** Ngân sách: mọi trang vẫn < 60 KB CSS+JS. Toàn bộ test qua.

## Luồng chạy

```mermaid
flowchart TD
  B[build: câu có lời 男?] -->|có| W[nút Nghe có data-who: m/f mỗi lời]
  B -->|không| N[không có data-who]
  U[bấm Nghe / máy thi tự phát] --> L[danh sách lời, có thể thêm câu dẫn ở đầu]
  L --> P[trình phát đọc lời i]
  P --> K{ký tự người nói của lời i, tính từ cuối}
  K -->|m| M{máy có giọng nam tiếng Nhật khác giọng mặc định?}
  M -->|có| MV[giọng nam, pitch 1]
  M -->|không| MP[giọng mặc định, pitch 0,7]
  K -->|f hoặc không có| F[giọng mặc định, pitch 1]
  MV & MP & F --> R[rate theo nút tốc độ, mặc định 1×]
```

## Rủi ro

- Giọng có sẵn tuỳ máy: macOS mặc định chỉ có Kyoko (nữ); Otoya phải tải thêm. Hạ cao độ giọng nữ nghe hơi lạ nhưng vẫn phân biệt được
  người nói. Nếu máy chỉ có giọng nam (giọng mặc định là nam) thì lời nữ và lời nam cùng một giọng, lời nam thấp hơn
  (AC-15-4). Danh sách tên giọng nam là ước đoán; giọng không có tên quen (Android…) rơi vào nhánh hạ cao độ.
- Một số trình duyệt bỏ qua `pitch` (ví dụ giọng online của Edge): khi đó lời nam và lời nữ nghe giống nhau, như hiện nay.
- Ngân sách trang bộ đề chỉ còn ~341 B: code phải gọn; nếu vượt thì rút gọn chỗ khác trong `player.mjs`.
- Người dùng quen 0,9× có thể thấy nhanh hơn: vẫn chọn lại được trong nhóm nút (không nhớ giữa các trang, như hiện nay).

## Câu hỏi mở

- Có nhớ tốc độ người dùng chọn giữa các câu / các lần vào trang không? Đề xuất: chưa, hỏi sau.
- Giọng người dẫn (ナレーター) có nên khác giọng nữ không (ví dụ chậm hơn một chút)? Đề xuất: chưa, giữ giọng mặc định.
- Giọng TTS neural thu sẵn: spec riêng khi người dùng muốn.
