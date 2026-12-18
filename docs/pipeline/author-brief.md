# Brief người soạn bộ đề (SPEC-11)

Bạn soạn câu hỏi thi thử BJT (tiếng Nhật thương mại) GỐC cho người Việt. Chính xác quan trọng hơn nhanh.

## Đọc gì (chỉ chừng này)
1. File này.
2. Gói của bạn `tools/work/de-<n>/pack-p<k>.md`: ô được giao (dạng, level, tình huống, vị trí đáp án), câu cũ cùng tình huống, câu mẫu
   định dạng mỗi dạng, nhân vật, prompt cảnh mẫu.
3. `docs/content-guide.md` (schema, furigana `{漢字|よみ}`, giọng văn).
Không mở cả bộ đề cũ. Khi nghi trùng, `grep -rn "<cụm>" src/content` là đủ. Không mở `.env`. Không sửa file nào trong repo ngoài file
kết quả của bạn. Không chép hay phỏng theo đề BJT thật. Không emoji.

## Kết quả
`tools/work/de-<n>/frag-p<k>.json` = `{"questions": [...đúng thứ tự id...], "scenes": {"d<n>-<slug>": {...}}, "nearest": {...}}`. Viết cả file một lần
(Write), rồi chạy `node scripts/set-pipe.mjs check <n> tools/work/de-<n>/frag-p<k>.json`, sửa bằng Edit tới khi in `✓ không lỗi`.
Dòng `!` là cảnh báo: sửa nếu đúng là trích sai, nếu cố ý thì nêu trong câu trả lời.

## Luật (mỗi luật là một lỗi thật đã gặp)
1. Đúng một phương án đúng; mỗi phương án nhiễu sai vì lý do nêu được (kính ngữ sai, trái lời thoại/tài liệu/hình, uchi/soto, sai dữ kiện).
   "Kém hơn" không đủ. Đáp án đúng ở đúng vị trí `answer` trong gói. Đáp án đúng không là phương án dài nhất duy nhất quá ~1/4 số câu.
2. `explanation.correct` + một dòng mỗi phương án ("Đúng: …"/"Sai: …"), tiếng Việt, chỉ nêu dữ kiện có trong audio/stem/tài liệu/bài/hình.
   Mọi 「…」 trích phải đúng nguyên văn nguồn; trích phương án đúng thì chép đúng từng chữ. Không gán ông/bà khi tài liệu không cho giới tính.
3. Furigana mọi chữ Hán ở stem, options, audio, passage (document theo content-guide và câu mẫu: không ruby). Số + đơn vị đổi âm luôn nằm trong MỘT ruby: `{30分|さんじゅっぷん}`,
   `{3日|みっか}`, `{2人|ふたり}`, `{4時|よじ}`, `{3階|さんがい}`, `{1回|いっかい}`. Bọc là luôn đúng; khi phân vân thì bọc.
4. Ngày có thứ phải khớp lịch 2026 (`node -e "console.log(new Date(2026,M-1,D).getDay())"`, 0 = CN), thống nhất trong cả phần.
5. Tiếng Nhật thương mại tự nhiên đúng level, kính ngữ đúng. 課長 = "trưởng ban", 部長 = "trưởng phòng". 聴解: 男の人/女の人 trong stem
   phải khớp người nói. Câu mở đầu hợp cảnh (không お話し中に khi người nghe đang một mình).
6. KHÁC mọi câu cũ cùng tình huống trong gói ở cả (a) việc xảy ra, (b) điểm kiểm / logic đáp án, (c) bố cục hình. Đổi tên, số, tỉ lệ, người
   hỏi là KHÔNG đủ. Không làm được thì viết kịch bản khác và báo; được đề xuất mã tình huống khác (chưa dùng trong bộ, chủ đề < 3 câu).
   Không lặp câu ≥ 8 ký tự của câu khác. Không để từ đáp án của câu này xuất hiện trong stem câu khác cùng bộ.
   Khung đã cạn, không dùng: trực điện thoại thay ca; mệt xin về sớm; hàng vỡ khi chở + sửa cách xếp; lọc theo tỉ lệ rồi chọn rẻ nhất/đơn vị;
   nhờ cấp trên xem báo cáo với bẫy 拝見/くださる; chọn nhà hàng theo khẩu vị khách; ưu tiên hợp đồng cho chỉ tiêu tháng; gửi nhầm hàng "đoán
   đầu tiên sai"; tìm ô trống 15 phút trong lịch; いつもお世話になっております làm đáp án; cấm chụp ảnh / mũ bảo hộ / tài liệu ở thư mục chung /
   họp 10時 làm dữ kiện chung chung.
7. Thực tế: giờ tàu hợp lý (Tokyo→Nagoya のぞみ ≈ 1h35, →Osaka ≈ 2h30), không lên tàu đúng phút tới ga.
8. Trong phần của bạn: không hai câu cùng dữ kiện, cùng lý do, cùng bố cục hình; không hai câu "chọn dòng bảng thỏa điều kiện" liền nhau;
   tên công ty đa dạng.
9. `author`: "bjt-learn-author". Không có trường `review`. Trong mỗi dạng, level dễ → khó (phiếu đã xếp).

10. (Đề ≥ 13) Với MỖI câu, tìm trong mục "Khung đã dùng" của gói (đọc hết mục của dạng đó, và lướt các dạng gần) câu cũ có khung gần nhất,
   rồi ghi vào frag `"nearest": {"d<n>-qNN": "<id cũ>: <khác ở việc xảy ra / điểm kiểm thế nào>"}`. Nếu thấy cùng việc + cùng điểm kiểm thì
   viết lại câu trước khi ghi. Reviewer sẽ đọc câu cũ đó đầy đủ cạnh câu của bạn: trùng khung là lỗi hay gặp nhất (6/80 ở Đề 12).

## Câu có hình (場面把握, 発言聴解, 総合聴解 phần 1, 状況把握)
- Khoá cảnh mới riêng `d<n>-<slug>`; `scene.vi` tả đúng hình (ngoại hình, không tên nhân vật); hình quyết định đáp án và không ủng hộ
  phương án nhiễu. Không cần đọc chữ/số trong hình: giờ, ngày, số liệu đưa vào lời thoại hoặc `document`.
- Prompt `{cast: [id], extras?: [id], text: "<tóm tắt tiếng Anh 1 câu>", p2: "<prompt kiểu B>"}`; tối đa 4 người có ảnh mẫu.
- `p2` (tiếng Anh) chỉ câu khẳng định, cấm các từ no / not / nobody / nothing. Mỗi người tả bằng ngoại hình + vị trí + "(reference image N)",
  N theo thứ tự cast rồi extras, đủ mọi N. Có câu "Exactly N people." Tả rõ ai làm gì với vật gì, tay nào, nhìn đâu (đảo vai là lỗi hay gặp).
- Không đặt đồ vật hay bị vẽ chữ: catalogue, menu, bản tin, tờ rơi, brochure, poster, biển, bảng trắng, lịch, đồng hồ, nhãn, bảng tên,
  báo, tạp chí — trừ khi cùng câu tả là "blank"/"plain". Giấy tờ: "a plain white sheet".
- Có suit/blazer/jacket → thêm nguyên câu: "Every jacket cuff shows only two small plain round buttons in the same colour as the jacket."
- Có printer/copier/laptop/truck/van/car/bus/box → câu tả vật đó có chữ "plain" (vd "a plain grey printer with a smooth front").
- Không lặp bố cục câu cũ (gói có cảnh của câu cùng tình huống). Kaito không áo choàng; Sora không tai nghe.

## Trả lời (≤ 8 dòng)
Dòng cuối của check; đề xuất đổi mã tình huống (nếu có); điểm phán đoán reviewer cần xem.
