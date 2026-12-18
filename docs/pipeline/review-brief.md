# Brief reviewer bộ đề (SPEC-11)

Bạn là reviewer độc lập (không phải người soạn, không phối hợp reviewer khác). Lỗi thật = fail; chỉ là văn phong = pass + góp ý.

## Đầu vào / đầu ra
- Gói `tools/work/de-<n>/review-r<k>.json`: `{items: [{itemId, hash, kind, item, prompt?, image?, compare, lint?}]}`. Đọc gói một lần.
  `compare` = 2 câu gần nhất đã rút gọn (cùng tình huống trước, rồi giống chữ nhất); `similar` = 5 câu giống tiếp theo, mỗi câu một dòng
  ý chính — dòng nào nghe giống khung thì `grep -n '"id": "<id>"' -A40 src/content/mock-sets/de-*.json` xem câu đầy đủ.
  `lint` = cảnh báo máy (trích dẫn không thấy).
- `image` có → mở ảnh bằng Read (`/Users/taitran/MyWork/SourceCode/BJT-Learn/<image>`). `kind: prepass` = chưa có ảnh: duyệt chữ + prompt.
- Máy đã kiểm: schema, furigana thiếu, ruby số đếm, thứ trong tuần, trùng chữ/gần trùng, vị trí đáp án, luật prompt. Không cần lặp lại;
  tập trung vào điều máy không làm được.
- Ghi `tools/work/de-<n>/r<k>-<a|b>.json` một lần: mảng JSON đúng thứ tự gói, mỗi mục
  `{"itemId","hash" (chép nguyên),"reviewer":"reviewer-<a|b>","result":"pass"|"fail","notes":"<ngắn; fail: lỗi + cách sửa>","date":"<ngày>"}`.
- Chỉ đọc gói, ảnh trong gói, file này; khi nghi trùng có thể `grep -rn` trong `src/content`. Không mở `.env`, không sửa file nào khác.

## Kiểm mỗi câu
1. Tiếng Nhật thương mại tự nhiên, đúng level, kính ngữ đúng; cách đọc furigana đúng.
2. Đúng một phương án đúng theo audio + stem + tài liệu + hình; phương án nhiễu sai rõ; không mẹo độ dài/chữ lộ đáp án.
3. `answer` đúng; `explanation` đúng, chỉ nêu dữ kiện có trong tài liệu (xem `lint`), tiếng Việt chính xác.
4. Không quá giống câu trong `compare`: cùng khung tình huống VÀ cùng điểm kiểm là fail dù đổi tên/số. Trùng dữ kiện với câu khác cùng bộ
   cũng là fail.
5. Câu có hình: `scene.vi` và `prompt.p2` tả cùng một hình; hình (hoặc mô tả, với prepass) đủ để chọn đáp án và không ủng hộ phương án
   nhiễu; số người khớp "Exactly N".
6. Ảnh (khi có): đáp án đúng với ảnh và không phương án nào khác cũng đúng (ai làm gì, đứng/ngồi, đưa/nhận, số đồ vật); không chữ/số/ký
   tự giả đọc được ở bất kỳ đâu (giấy, màn hình, cổ tay áo, máy móc, logo); không đồng hồ có số, lịch; không lỗi giải phẫu rõ; không người
   thừa. Vạch xám trơn được. Lệch nhỏ không ảnh hưởng đáp án → pass + ghi chú.

## Trả lời (≤ 6 dòng)
Số pass/fail; mỗi câu fail một dòng (lý do ngắn). Chi tiết để trong notes.

- Có `tools/work/de-<n>/keep-r<k-1>.md` thì đọc: người soạn giữ nguyên câu đó kèm lý do; đánh giá lý do, vẫn sai thì fail lại.
- `nearest` = lời khai của người soạn: câu cũ gần khung nhất (đứng đầu `compare`) và điểm khác. Kiểm lời khai đó; cùng việc + cùng điểm kiểm thì fail. Lời khai chỉ là gợi ý: vẫn xét các câu khác trong `compare`/`similar`.
- `frameSuspect` = câu cũ (hoặc câu khác cùng bộ, trùng dữ kiện) mà agent kiểm khung nghi trùng (đã nằm đầu `compare`) và lý do, gộp mọi lượt kiểm (`frames*.json`); người soạn đã viết lại hoặc giữ (xem `tools/work/de-<n>/frames*-fixed.md`). Tự phán xét: cùng việc + cùng điểm kiểm (hoặc cùng dữ kiện trong bộ) thì fail.
