# SPEC-3: Chatbot luyện hội thoại BJT (Knowledge Graph JSON + engine JS thuần)

- Trạng thái: Draft (v16 — người dùng chọn 2026-12-14 sau duyệt nội dung vòng 11 (thêm từ khoá cấm mỗi vòng không hội tụ): **chấm chặt + bộ đo cố định** — bỏ bước 3 (đủ `requiredKeywords` không còn tự thành đúng), câu gõ chỉ đúng qua bước Dice ≥ 0,75; chất lượng chấm đo bằng bộ câu cố định `tests/fixtures/chat-bench.json` có ngưỡng đạt; reviewer nội dung chỉ duyệt câu tiếng Nhật của mục (cùng nghĩa và giải thích tiếng Việt), không duyệt độ phủ của bộ chấm; v15 — theo duyệt nội dung vòng 9: từ khoá cấm (của Mistake, của Expression và trong validator) xét **trong từng câu**
  bằng `kwAny(text, k) = sentences(text).some(x => hasKw(x, k))`: `$` là cuối **mỗi** câu, từ khoá không `$` không khớp vắt qua hai câu; v14 — dữ liệu lượt với trưởng phòng: `部長` chỉ là gốc ghép sau gốc lịch sự, không đứng riêng (reviewer nội dung vòng 8); v13 — người dùng quyết review #393: đuôi lịch sự viết dạng **gốc + một trợ từ cuối tuỳ chọn** (`polite: { stems,
  particles }`) thay cho danh sách từng tổ hợp, tách câu không dùng lookbehind (đổi chuỗi nhiều dấu chấm thành 「…」 trước khi tách), ngân
  sách AC-3-8 giữ nguyên — rút gọn mã khác cho vừa; v12 (tracker) / v11 — theo spec gate #289 (R6): không tách câu ở 〜/… (chỉ khoảng, ngập ngừng), không tách ở 「.」 đứng trước chữ số,
  danh sách mẫu thêm 下さい và 〜けれども, sửa ví dụ ở Rủi ro, thêm ca test câu đúng có 〜/…/số thập phân; v10 — theo spec gate v9 (R6): danh sách mẫu thêm thể quá khứ/rủ lịch sự, mỗi đuôi ≥ 2 ký tự, `politeEndings` bắt buộc ở mọi
  lượt, ghi đúng tập ký tự tách câu và hàm `sentences` dùng chung engine/validator, ghi các đường lọt của luật, thêm ca âm …/〜; v9 — người dùng đồng ý 2026-12-14 sau duyệt nội dung vòng 7: luật **đuôi câu lịch sự** theo lượt (`politeEndings`):
  mỗi câu trong câu gõ phải kết thúc bằng một đuôi lịch sự của lượt, nếu không thì không Expression nào được tính đúng; validator kiểm câu mẫu đúng
  thoả luật; danh sách nằm trong lượt nên thuộc hash của Situation; v8 — theo spec gate #283: đoạn từ khoá đuôi câu đưa lên cạnh chuẩn hoá (áp cả bước 2), chuẩn hoá ghi đủ dấu bỏ và bỏ
  「ー」 cuối câu, test nối phần trước `$`, thêm rủi ro/hạn chế của `$`; v7 — theo duyệt nội dung vòng 5: từ khoá cấm có thể đánh dấu `$` ở cuối để chỉ khớp ở **cuối** câu gõ đã chuẩn hoá
  (chặn đuôi thân mật 「…遅れるよ。」 mà không chặn 「遅れるようです」); v6 — theo spec gate #279: từ khoá cấm của Expression tính chung cho cả lượt (bước 3 và 4), validator
  kiểm từ khoá cấm của lượt không nằm trong câu mẫu nào của lượt, gợi ý báo "có cách nói chưa phù hợp" khi không thiếu từ khoá, test chèn từ khoá cố định; v5 — theo duyệt nội dung vòng 3: ở bước Dice, Expression mà câu gõ chứa từ khoá cấm của nó không được tính là đúng
  (câu kana 「おつかれさまです…お世話になっております」 từng được chấm đúng nhờ Dice); v4 — góp ý nhỏ của spec gate #277: ≥ 1 `requires_keigo` mỗi lượt, `better_alternative` cùng lượt có test,
  từ khoá ≥ 2 ký tự, Expression gần nhất khi hoà, test gợi ý sau khi đã đúng; v3 — sửa theo spec gate #276: nhiều Mistake cùng khớp, Dice với chuỗi ngắn, nút "Bỏ qua" trên giao diện, móc tải
  `chat-ui.mjs` khi trang có `[data-chat]` và engine khi bấm "Bắt đầu", id lượt, AC-3-1/3-2 đủ luật, miễn trừ AI nhắc nội dung hội thoại; v2 — sửa theo spec gate #275: `skip()` và cách tính lần thử, chuẩn hoá kana luôn áp dụng, Expression/Mistake cùng
  vượt ngưỡng, từ khoá cấm bắt buộc cho Mistake, `chat.css` riêng trang, móc tải lười nhỏ trong `app.mjs`, ngân sách gồm trình phát, hash duyệt gồm
  mọi cạnh của tình huống và lượt, nhãn Role/KeigoType cũng duyệt; v1 — bản đầu)
- Task: BL-3
- Dựa trên: SPEC-1 (web tĩnh, quy trình 2 reviewer + hash AC-1-6, ngân sách AC-1-18, furigana AC-1-29, nhân vật AC-1-25)

## Yêu cầu (lời người dùng)

Người dùng dán một prompt dài (2026-12-13; bản gốc không còn trong lịch sử, nội dung được ghi lại vào task BL-3 cùng ngày) và sau đó bảo
"hãy làm cả BL4, BL3, BL6" (2026-12-13). Các ý của prompt, theo task BL-3:

- Chatbot luyện hội thoại thương mại chạy **hoàn toàn ở trình duyệt**, không backend, không gọi API.
- Dữ liệu là một Knowledge Graph `bjt-kg.json`: node `Situation`, `Role`, `KeigoType`, `Expression`, `Mistake`; cạnh `suitable_for_role`,
  `requires_keigo`, `has_valid_expression`, `triggers_mistake`, `better_alternative`, `next_step`.
- `BJTChatEngine` tách khỏi UI, giữ trạng thái `currentSituation`, `targetRole`, `currentStep`, `score`.
- 2 chế độ: **chọn phương án** và **gõ tự do** (chuẩn hoá chuỗi, `requiredKeywords` / `forbiddenKeywords`, độ tương đồng).
- Dữ liệu mẫu 2 tình huống: 納期遅延の報告 (báo trễ hạn giao hàng cho khách ngoài công ty) và 上司への丁寧な断り (từ chối khéo cấp trên);
  mỗi tình huống ≥ 2–3 lượt; mỗi lượt có phương án chuẩn, phương án đúng ngữ pháp nhưng sai vai vế, phương án sai kính ngữ.
- Giao diện: chọn tình huống/vai, bật furigana/nghĩa, khung giải thích, nút "Gợi ý mẫu câu".

Ràng buộc của dự án (task BL-3): tích hợp vào site hiện có (vanilla JS, zero-dependency, logic thuần có `node --test`, giao diện tiếng Việt,
trang `/hoi-thoai/`); mọi `Expression`/`Mistake` là học liệu nên qua 2 reviewer + hash như AC-1-6.

## Phạm vi

Trong phạm vi: dữ liệu KG, engine thuần, trang `/hoi-thoai/`, 2 tình huống mẫu (mỗi tình huống 3 lượt), kiểm định nội dung, test.
Ngoài phạm vi: nhận dạng giọng nói, chấm phát âm, sinh câu bằng AI lúc chạy, bản tiếng Anh của trang (thuộc SPEC-4 bước 1, trang này vào
bảng ánh xạ khi SPEC-4 làm), thêm tình huống ngoài 2 tình huống mẫu (task sau).

## Thiết kế

### 1. Dữ liệu `src/content/chat/bjt-kg.json`

```json
{
  "version": 1,
  "nodes": [ { "id": "role-client", "type": "Role", ... }, ... ],
  "edges": [ { "from": "s-delay-t1", "type": "has_valid_expression", "to": "ex-..." }, ... ]
}
```

Node (mọi node có `id` duy nhất, `type`; chữ Nhật viết theo cú pháp furigana của site `{漢字|かな}`):

| type | Trường | Ghi chú |
|---|---|---|
| `Role` | `label` (vi), `relation`: `outside` \| `superior` \| `colleague` | vai người nghe |
| `KeigoType` | `label` (vi), `ja`: 尊敬語 \| 謙譲語 \| 丁寧語 | 3 node cố định |
| `Situation` | `title` (ja), `titleVi`, `context` (vi: bối cảnh, ai nói với ai), `turns`: mảng lượt | xem dưới |
| `Expression` | `ja`, `vi` (nghĩa), `note` (vi: vì sao đúng), `requiredKeywords`, `forbiddenKeywords` | câu đúng của một lượt |
| `Mistake` | `ja`, `vi`, `kind`: `wrong-role` \| `wrong-keigo` \| `too-casual`, `explain` (vi), `forbiddenKeywords` | câu sai thường gặp |

Lượt (`turns[i]`, id dạng `<situationId>-t<n>`): `partner` (ja, lời của người kia; rỗng nếu người học mở lời), `partnerVi`, `goal` (vi: người học
cần nói gì). (v3) Mỗi lượt lưu `id` của nó, đúng dạng `<situationId>-t<n>` với n = 1, 2, … theo thứ tự trong `turns`, không trùng id node nào.
Lượt không phải node riêng; cạnh dùng id lượt làm `from` (và `to` của `next_step`): khi kiểm "cạnh trỏ tới node có thật",
id lượt được tính như node có type `Turn` (chỉ dùng trong kiểm tra cạnh).

Cạnh:

| type | from → to | Ý nghĩa |
|---|---|---|
| `suitable_for_role` | Situation → Role | tình huống dành cho vai người nghe này (một tình huống có thể nhiều vai) |
| `requires_keigo` | lượt → KeigoType | lượt này cần loại kính ngữ (≥ 1 mỗi lượt, v4) |
| `has_valid_expression` | lượt → Expression | câu đúng (≥ 1 mỗi lượt) |
| `triggers_mistake` | lượt → Mistake | câu sai của lượt (≥ 1 `wrong-role` và ≥ 1 `wrong-keigo` mỗi lượt) |
| `better_alternative` | Mistake → Expression | câu nên nói thay cho câu sai (đúng 1 mỗi Mistake, cùng lượt) |
| `next_step` | lượt → lượt | thứ tự lượt trong tình huống; lượt cuối không có |

Kiểm tra (`validateChatKg` trong `src/lib/schema.mjs`, chạy khi build): id duy nhất; mọi cạnh trỏ tới node có thật và đúng cặp type như bảng;
mỗi Situation có ≥ 1 `suitable_for_role`, 2–6 lượt, `next_step` nối thành một chuỗi không vòng từ lượt 1; mỗi lượt đủ cạnh như bảng;
`requiredKeywords` ≥ 1 mục và mỗi mục là chuỗi con của `ja` đã chuẩn hoá; mọi từ khoá (bắt buộc và cấm) dài ≥ 2 ký tự sau chuẩn hoá, không tính dấu `$` đuôi câu (v4, v7); `$` chỉ được ở cuối từ khoá cấm (v7); các luật "từ khoá nằm / không nằm trong câu" dùng cách khớp của mục 3 (từ khoá `$` = câu kết thúc bằng nó) (v7); (v15) với **từ khoá cấm**, "nằm trong câu" và "là chuỗi con của `ja`" ở mọi luật dưới đây nghĩa là khớp trong **ít nhất một câu** của `ja` theo `kwAny` (mục 3) — từ khoá cấm vắt qua 。 của câu mẫu không được tính là nằm trong câu; `requiredKeywords` vẫn xét cả `ja` như engine (`hasKw`); `forbiddenKeywords` của Expression không là chuỗi con của chính `ja`
của nó (v6: cũng không là chuỗi con của `ja` của Expression khác cùng lượt); (v2) mỗi Mistake có `forbiddenKeywords` ≥ 1 mục, **mỗi mục là chuỗi con của `ja` đã chuẩn hoá của chính Mistake đó** (để gõ lại câu sai
luôn bị bước 2 bắt); (v3) từ khoá cấm của một Mistake không là chuỗi con của câu `ja` đã chuẩn hoá của Mistake **khác** cùng lượt
(để gõ lại câu sai A không bị nhận nhầm thành câu sai B); câu đúng không khớp `forbiddenKeywords` của Mistake cùng lượt (để chấm không tự mâu thuẫn); furigana hợp lệ như câu hỏi (AC-1-29);
không emoji.


- (v9–v13) **Đuôi câu lịch sự của lượt:** **mọi** lượt phải có `polite` (mọi lượt đều có `requires_keigo`, tức đều cần nói lịch sự):
  `{ "stems": [...], "particles": [...] }` (v13, review #393). Một đoạn câu (mục 3) **thoả** khi nó kết thúc bằng một **gốc** trong `stems`,
  hoặc bằng một gốc nối ngay sau là một **trợ từ cuối** trong `particles` (tối đa một trợ từ). Mọi mục đã chuẩn hoá theo mục 3
  (`normalize(x) === x`: hiragana/kanji, không dấu câu) và không trùng trong cùng mảng; gốc ≥ 2 ký tự (để không có gốc kiểu か/ね/た mở
  cửa cho đuôi thân mật); trợ từ ≥ 1 ký tự (chỉ được tính khi đứng sau gốc).
  - Gốc mẫu (mọi lượt): `です` `ます` `ません` `ました` `でした` `ましょう` `でしょう` `ください` `下さい` `ませ`, cộng thán từ lịch sự
    đứng thành câu `はい` `いいえ` `ええ`. Nhờ đó 「ございます」「いたします」「かしこまりました」「申し訳ございませんでした」
    「いかがでございましょうか」「お待ちくださいませ」 đều thoả.
  - Trợ từ mẫu (mọi lượt): `か` `ね` `が` `ので` `けれども` → 「仕上げましょうか」「資料でしたね」「恐れ入りますが」「申し訳ございませんけれども」.
  - Lượt có thể thêm gốc/trợ từ hợp với vai, ví dụ lượt với trưởng phòng thêm trợ từ `よね`
    (「資料ですよね」 với cấp trên trong công ty là chấp nhận được — người duyệt nội dung xác nhận ở vòng 6–7) và hô ngữ cuối câu `部長`.
    **v14**: `部長` **không đứng riêng làm gốc** — reviewer nội dung vòng 8 chỉ ra câu thân mật + 「、部長」 (「やっとく、部長。」, 「難しい、部長。」)
    thoả luật và được chấm đúng. Thay vào đó lượt với trưởng phòng có **gốc ghép**: mỗi gốc lịch sự `g` thêm `g + 部長` và mỗi `g + q`
    (q là trợ từ của lượt) thêm `g + q + 部長` (「はい、部長。」, 「…でしょうか、部長。」, 「…ですね、部長。」 vẫn thoả). Luật và mã không đổi
    (vẫn là gốc + tối đa một trợ từ); chỉ dữ liệu đổi. Hạn chế chấp nhận: câu chỉ có 「部長。」 và hô ngữ kèm tên (「鈴木部長」, tình huống không nêu tên) bị chặn.
  - Vì nằm trong `turns` của Situation nên `polite` thuộc hash của Situation (mục 2): đổi danh sách thì tình huống phải duyệt lại (chủ ý:
    tình huống được duyệt cùng đúng cách chấm của nó; như từ khoá của Expression/Mistake). (v16) Reviewer nội dung chỉ xác nhận các gốc/trợ
    từ là tiếng Nhật lịch sự đúng; danh sách có thiếu đuôi phổ biến hay để lọt câu thân mật không thì do bộ đo cố định (mục 3) đo, không làm
    mục fail. Trước v16 reviewer kiểm cả độ phủ này.

### 2. Kiểm định nội dung (AC-1-6)

- Mọi Situation, Expression, Mistake, Role, KeigoType là một **mục kiểm định** (Role/KeigoType có nhãn tiếng Việt là học liệu):
  hash = sha256(JSON chuẩn hoá của `{ node bỏ review, edges }`), trong đó `edges` là danh sách cạnh (sắp xếp) gắn với mục:
  - Situation: **mọi cạnh xuất phát từ tình huống hoặc từ một lượt của nó** (`suitable_for_role`, `requires_keigo`, `next_step`,
    `has_valid_expression`, `triggers_mistake`) — đổi vai đích, loại kính ngữ cần, thứ tự lượt hay câu thuộc lượt nào đều đổi hash (v2);
  - Expression/Mistake: mọi cạnh xuất phát hoặc kết thúc ở chúng (đổi "câu nên nói" `better_alternative` cũng đổi hash);
  - Role/KeigoType: không cạnh (chỉ nhãn).
- `scripts/review-export.mjs --chat` xuất các mục này vào hàng đợi; reviewer ghi vào `docs/content-review/reviewer-a.json` / `reviewer-b.json`
  như hiện nay; `review-apply` ghi `review` vào node khi 2 reviewer khác nhau pass đúng hash.
- Build thường từ chối khi có mục chưa verified (như câu hỏi); `--draft` cho phép.
- Reviewer kiểm: tiếng Nhật tự nhiên trong thương mại, kính ngữ đúng vai, câu "sai vai vế" thật sự đúng ngữ pháp nhưng sai quan hệ, câu "sai
  kính ngữ" sai đúng loại đã ghi, nghĩa và giải thích tiếng Việt đúng (việc từ khoá không chặn chính câu mẫu đã do validator AC-3-1 kiểm).
  (v16) **Độ phủ của bộ chấm không phải tiêu chí pass/fail của mục**: câu thân mật lọt hay câu đúng diễn đạt khác chưa được nhận là việc
  của bộ đo cố định (mục 3, AC-3-4 v16). Câu thử reviewer viết (tuỳ chọn, không thuộc tiêu chí duyệt) được đưa vào bộ đo (thêm, không xoá) thay vì làm mục fail.

### 3. Engine `src/assets/js/chat.mjs` (thuần, không DOM)

```js
const e = new BJTChatEngine(kg, { seed });
e.start(situationId, roleId)   // lỗi nếu vai không thuộc suitable_for_role
e.state                        // { currentSituation, targetRole, currentStep, score, done, attempts }
e.turn()                       // { id, partner, partnerVi, goal, keigo: [...] }
e.options()                    // phương án của lượt: mọi Expression + Mistake của lượt, trộn theo seed (cố định trong một lượt)
e.choose(id)                   // { ok, kind, explain, better, keigo } và cập nhật score
e.answer(text)                 // chấm câu gõ tự do, cùng dạng kết quả
e.hint()                       // câu mẫu đầu tiên của lượt (ja, vi); dùng gợi ý trước khi đúng thì lượt đó tối đa 1 điểm (sau khi đã đúng/skip: không đổi điểm)
e.skip()                       // (v2) bỏ qua lượt: hiện câu mẫu, lượt được 0 điểm, đánh dấu lượt đã xong để next() đi tiếp
e.next()                       // sang lượt kế (chỉ khi lượt hiện tại đã đúng hoặc đã skip); hết lượt thì done = true
```

- **Điểm:** mỗi lượt 2 điểm nếu đúng ngay lần đầu, 1 điểm nếu đúng sau ít nhất một lần thử không đúng hoặc sau khi xem gợi ý, 0 nếu `skip()`;
  `score` = tổng, thang tối đa 2 × số lượt. (v2) **Lần thử không đúng** = mọi kết quả `choose`/`answer` không đúng, gồm Mistake và `unknown`;
  chỉ `empty` không tính. Trả lời sau khi lượt đã đúng hoặc đã skip bị bỏ qua (không đổi điểm).
- **Chuẩn hoá** (dùng chung cho câu gõ, từ khoá, câu mẫu, ở **mọi** bước so sánh kể cả Dice — v2): bỏ furigana (giữ chữ gốc), NFKC,
  katakana → hiragana (luôn luôn; chữ kanji giữ nguyên), bỏ khoảng trắng và dấu câu (。、！？!?,. 「」『』()・…〜~ — v8 ghi đủ như mã), (v8) bỏ
  「ー」 ở **cuối** chuỗi (sau khi bỏ dấu câu; 「ー」 giữa chuỗi giữ nguyên) để 「遅れるよー」 cũng kết thúc bằng 「よ」, chữ Latin về thường.
- (v7, v8) **Từ khoá đuôi câu** — áp cho **mọi** bước chấm bên dưới, **kể cả bước 2**, và cho luật validator: một mục `forbiddenKeywords`
  (của Expression hoặc Mistake) kết thúc bằng `$` chỉ khớp khi **câu** (đã chuẩn hoá; từ v15 là từng câu theo `sentences`, xem dưới — v8 từng xét cuối toàn bộ câu gõ) **kết thúc** bằng phần trước `$` (đã chuẩn hoá); mục không
  có `$` khớp ở bất kỳ đâu như cũ. `requiredKeywords` không dùng `$`. "Chứa từ khoá" ở mọi chỗ trong spec hiểu theo cách khớp này (từ khoá cấm: trong từng câu, v15; từ khoá bắt buộc: trên cả câu gõ).
  **(v15) Xét trong từng câu:** từ khoá cấm được so trên **từng câu** của câu gõ gốc, tách bằng cùng hàm `sentences` của luật đuôi lịch sự:
  `kwAny(text, k) = sentences(text).some(x => hasKw(x, k))` (export từ `chat.mjs`, validator import dùng chung). Vì vậy `$` khớp ở cuối
  **mỗi** câu (「遅れますね。申し訳ございません。」 khớp `ますね$`), còn từ khoá không `$` không khớp vắt qua ranh giới câu
  (「申し訳ございません。ネジの…」 không khớp `ませんね`). Câu nối bằng 、 … 〜 vẫn là một câu. `requiredKeywords` và Dice vẫn so trên cả câu gõ
  đã chuẩn hoá như cũ. Lý do: reviewer nội dung vòng 9 thấy trợ từ ね (cho phép theo #393) ở câu giữa thoát `$`, còn thêm từ khoá không `$`
  thì chặn nhầm câu sau bắt đầu bằng ね (ねじ, 念のため).
- **Chấm câu gõ** (theo thứ tự):
  1. Chuỗi rỗng sau chuẩn hoá → `kind: 'empty'`, không trừ lượt.
  2. Câu chứa **ít nhất một** từ khoá cấm của một Mistake cùng lượt → trả Mistake đó (`kind` của nó, `explain`, `better`). (v3) Nhiều Mistake
     cùng khớp (câu gõ ghép nhiều lỗi) → chọn Mistake có Dice cao nhất với câu gõ; bằng nhau thì Mistake đứng trước trong `edges`.
  3. (v16: **bỏ**) Trước v16, chứa đủ `requiredKeywords` của một Expression (và không chứa từ khoá cấm) là đúng; duyệt nội dung vòng
     6–11 cho thấy đường này để lọt câu thân mật giữ đủ từ khoá (mỗi vòng một dạng mới: 〜たんで, 〜たし, 〜てて, 〜けれど…), còn thêm
     từ khoá cấm thì chặn nhầm câu đúng (「揃ったとき」, 「とくに」). Từ v16 câu gõ chỉ thành đúng ở bước 4. `requiredKeywords` vẫn dùng để
     gợi ý từ khoá còn thiếu (bước 5) và trong validator (AC-3-1). (v6) "Từ khoá cấm của lượt" = hợp `forbiddenKeywords` của mọi Expression
     cùng lượt; câu gõ chứa một từ khoá cấm của lượt thì không Expression nào của lượt được tính đúng ở bước 4.
  4. Tính độ giống Dice của bigram ký tự với **mọi** Expression và Mistake của lượt; lấy mục có điểm cao nhất nếu ≥ 0,75 (v2); bằng điểm
     thì Mistake thắng (câu sai vai thường gần như chép câu đúng, nên nghiêng về báo lỗi). Mục đó là Expression → đúng (chấp nhận khác nhỏ
     như thiếu よろしく…); là Mistake → Mistake đó.
     (v5) Expression mà câu gõ chứa ít nhất một `forbiddenKeywords` của nó bị loại khỏi bước này (không thể thành "đúng" nhờ Dice); nó vẫn
     được dùng ở bước 5 để gợi ý từ khoá còn thiếu. (v6) Loại theo từ khoá cấm của lượt (mọi Expression của lượt); lấy mục cao nhất
     trong các mục còn lại (Mistake), vẫn với ngưỡng 0,75.
     (v3) Chuỗi dưới 2 ký tự sau chuẩn hoá không có bigram: Dice = 0.
  5. Còn lại → `kind: 'unknown'`, kèm từ khoá còn thiếu của Expression gần nhất (Dice cao nhất; hoà kể cả
     khi mọi Dice = 0 thì Expression đứng trước trong `edges` — v4); kết quả mang `item` = chính Expression gần nhất đó. (v6) Nếu câu gõ chứa
     từ khoá cấm của lượt thì kèm `forbidden: true`; giao diện báo "Câu có cách nói chưa phù hợp với vai này" (không nêu từ khoá) thay cho
     danh sách thiếu. (v16, theo lựa chọn của người dùng "báo 'chưa nhận ra' kèm câu mẫu") giao diện hiện **"Câu mẫu: "** + `item.ja`
     (furigana) + `item.vi` (theo nút Nghĩa) với **mọi** `unknown`, kể cả khi `forbidden: true` — trước v16 không lộ câu mẫu để giữ gợi ý; từ
     v16 chấm chặt nên phần lớn câu đúng diễn đạt khác là `unknown` không thiếu từ khoá nào, và câu mẫu là thứ duy nhất để người học so.
     Điểm không lệch: sau một `unknown` lượt đã tối đa 1 điểm, bằng mức sau `hint`.
- (v9–v13) **Luật đuôi câu lịch sự** (lượt có `polite`):
  - `sentences(text)` xuất từ `chat.mjs` (validator dùng chung, nên luật kiểm câu mẫu và luật chấm không lệch):
    `String(text).normalize('NFKC').replace(/\.{2,}/g, '…').split(/[。!?\n]|\.(?!\d)/)`. NFKC chạy **trước**, nên ．｡！？ toàn hình đã
    thành . 。 ! ?; (v13) chuỗi từ 2 dấu chấm trở lên (「...」, cũng là kết quả NFKC của 「…」) đổi thành 「…」 trước khi tách, nên
    **không** dùng lookbehind (Safari/iOS < 16.4 không hiểu cú pháp này và cả `chat.mjs` sẽ không tải được); 「.」 đứng trước chữ số
    (số thập phân 「1.5日」) không tách; **không** tách ở 〜/~ (chỉ khoảng 「水曜日〜木曜日」), ở 「…」 (ngập ngừng 「あの…」), ở 、, hay ở khoảng trắng.
  - Mỗi đoạn được `normalize`; bỏ đoạn rỗng; mỗi đoạn còn lại phải **thoả** `polite` của lượt (mục 1). Phải gọi `sentences` trên
    **câu gõ gốc**, không phải chuỗi đã chuẩn hoá (chuẩn hoá đã bỏ 。 nên cả câu sẽ thành một đoạn).
  - Có đoạn không thoả → câu gõ "không lịch sự": xử lý như chứa từ khoá cấm của lượt (v6) — bước 2 (Mistake) vẫn chạy trước như cũ;
    ở bước 4 (v16: bước 3 đã bỏ) không Expression nào được tính đúng; bước 5 trả `unknown` kèm `forbidden: true` (giao diện báo "Câu có cách nói chưa phù
    hợp với vai này"). Luật bắt cả nhóm đuôi thể thường (「…遅れる。」「…難しい。」「…遅延するんだ。」「…遅れるの。」) mà không cần liệt kê
    từng đuôi, và vì xét **từng câu** nên câu gõ nhiều câu (「…遅れるよ。よろしくお願いします。」) không thoát được.
  - Lượt không có `polite` (chỉ có ở KG tổng hợp trong test; dữ liệu thật bị validator bắt) chấm như v16 nhưng bỏ luật đuôi lịch sự (vẫn không có bước 3).
- Ngưỡng 0,75 (`DICE_MIN`) và luật trên là của dự án tự chọn; từ v16 độ lỏng/chặt của ngưỡng do bộ đo cố định dưới đây canh.
- (v16) **Bộ đo cố định** `tests/fixtures/chat-bench.json`: `{ <id lượt>: { good: [{ text, by, note? }], bad: [...] } }`, gồm câu đúng và câu
  sai/thân mật/sai vai vế do reviewer nội dung viết ở vòng 10–11 (lượt s-delay-t2, s-delay-t3, s-decline-t3 — ba lượt nhiều cách nói nhất);
  câu reviewer đổi ý (ví dụ 「…仕上げる形で、よろしいでしょうか」 từ bad sang good) ghi `note`. Bộ đo chỉ **thêm** câu (vòng sau reviewer viết
  thêm), không xoá hay đổi nhãn để test qua: **khoá v16** `tests/fixtures/chat-bench.lock.json` liệt kê sha256 của `<id lượt>|<good|bad>|
  normalize(text)` mọi câu lúc chốt; test đòi mọi mục khoá vẫn có trong bộ đo đúng nhãn (đổi nhãn sau này phải sửa cả khoá, có `note`, và qua
  review như đổi spec). Câu trùng giữa `good` và `bad` của một lượt so **sau `normalize`**. Ngưỡng đạt (AC-3-4 v16), tính **từng lượt** và
  **gộp**: **0** câu `bad` được `correct`; câu `good` bị báo sai (Mistake hoặc `forbidden`) ≤ 2 % mỗi lượt; câu `good` được `correct` ≥ 10 %
  mỗi lượt và ≥ 15 % gộp (đo lúc chốt v16: s-delay-t2 15/76 ≈ 19,7 %, s-delay-t3 13/76 ≈ 17,1 %, s-decline-t3 8/64 = 12,5 %, gộp 36/216 ≈
  16,7 %; báo sai 1/76 ở s-delay-t2 — câu `good` 「大変申し訳ございません。部品の納品が遅れるかもしれません。」 của reviewer-b v10 bị
  `forbidden` vì từ khoá かも, hạn chế đã biết); phần còn lại là `unknown` ("Chưa nhận ra" + câu mẫu), chấp nhận. Từ khoá cấm có thể thu hẹp
  khi chúng chặn nhầm câu `good`, miễn bộ đo vẫn đạt; để không khớp riêng bộ đo, câu thử reviewer viết ở vòng sau được **thêm vào bộ đo
  trước** khi chỉnh từ khoá theo chúng.
- Engine không đọc `localStorage`; trang lưu điểm cao nhất mỗi tình huống qua `createStore` (khoá `bjt-learn:chat`), thêm vào `STORAGE_KEYS`
  (`src/lib/render/pages.mjs`) để trang Quyền riêng tư liệt kê khoá này như các khoá hiện có.

### 4. Trang `/hoi-thoai/`

- Thêm vào NAV sau "Thi thử": nhãn "Hội thoại". Sitemap, llms.txt có trang này.
- HTML tĩnh (đọc được khi không có JS, tốt cho SEO/GEO): đoạn giới thiệu trả lời trực tiếp "luyện gì, chấm thế nào"; danh sách tình huống
  (tiêu đề ja + vi, vai, số lượt, loại kính ngữ cần). JSON-LD `LearningResource`.
- (v3) Tải lười hai tầng: móc trong `app.mjs` (tải ở mọi trang), như móc `study.mjs` hiện có, chỉ là một dòng kiểm `[data-chat]` rồi
  `import('./chat-ui.mjs')` — nên `chat-ui.mjs` chỉ tải ở trang có `[data-chat]` (chỉ `/hoi-thoai/`), lúc trang mở; `chat-ui.mjs` gắn nút và
  `import('./chat.mjs')` (engine) khi bấm "Bắt đầu" lần đầu. Móc không thêm logic khác (trang chủ chỉ còn khoảng 243 byte
  dư ngân sách); CSS của trang ở `src/assets/chat.css` riêng, chỉ trang có `[data-chat]` liên kết (như `mock.css`), không thêm vào `style.css`; KG nằm trong `<script type="application/json"
  id="chat-kg">` của trang (không fetch thêm, không lộ trường `review`).
- Khung hội thoại: bong bóng người kia (ja + nghĩa vi theo nút "Nghĩa"), dòng mục tiêu của lượt, nhãn loại kính ngữ cần dùng; 2 tab
  "Chọn câu" / "Tự gõ"; nút "Gợi ý mẫu câu"; (v3) nút "Bỏ qua" (gọi `skip()`: hiện câu mẫu, lượt 0 điểm, sang được lượt tiếp); khung giải thích sau mỗi lần trả lời (đúng/sai, loại lỗi bằng chữ: "Sai vai vế", "Sai kính ngữ",
  "Quá suồng sã", câu nên nói, giải thích; (v16) câu gõ `unknown` có tiêu đề "Chưa nhận ra" — `forbidden` thì "Chưa đúng" — và "Câu mẫu: …");
  nút "Lượt tiếp"; kết thúc: điểm và nút "Làm lại".
- Đúng/sai thể hiện bằng chữ + icon `check`/`cross` hiện có (không chỉ màu). Furigana dùng nút chung của site (AC-1-29). Đọc lời người kia
  bằng TTS hiện có (nút "Nghe", như câu hỏi).
- (v3) Câu miễn trừ "nội dung do AI soạn" ở trang Quyền riêng tư nhắc cả nội dung hội thoại (câu mẫu, câu sai, giải thích).
- Không dùng ảnh nhân vật (AC-1-25: ảnh nhân vật chỉ xuất hiện trong hình cảnh); người nói hiện bằng nhãn vai ("Khách hàng", "Trưởng phòng").
- Bàn phím: mọi nút là `<button>`, ô gõ có `<label>`, kết quả chấm vào vùng `aria-live="polite"`; ≥ 44 px; không tràn ở 9 cỡ của AC-1-17.
- Ngân sách: CSS + JS của trang (đã minify, gồm phần tải lười: `chat-ui.mjs`, `chat.mjs`, `chat.css`, và `player.mjs` + `player.css` của nút "Nghe")
  < 61 440 byte (AC-1-18); HTML ≤ 400 KB.

### 5. Hai tình huống mẫu (nội dung soạn trong code phase, rồi qua 2 reviewer)

| id | Tiêu đề | Vai | Lượt (ý) |
|---|---|---|---|
| `s-delay` | 納期遅延の報告 | khách hàng ngoài công ty (`outside`) | 1. Gọi điện, xưng tên công ty và vào việc; 2. Báo trễ hạn và xin lỗi (謙譲語); 3. Đề xuất ngày giao mới và xin xác nhận |
| `s-decline` | 上司への丁寧な断り | trưởng phòng (`superior`) | 1. Đáp lời nhờ việc gấp; 2. Từ chối khéo, nêu lý do; 3. Đề xuất phương án thay thế |

Mỗi lượt: ≥ 1 Expression, ≥ 1 Mistake `wrong-role` (vd dùng cách nói nội bộ/thân mật với khách, hoặc nói như với khách khi chỉ cần
丁寧語 với đồng nghiệp — đúng ngữ pháp, sai quan hệ), ≥ 1 Mistake `wrong-keigo` (vd 尊敬語 cho hành động của mình, 二重敬語).
Mọi câu là câu gốc, không chép tài liệu có bản quyền.

## Tiêu chí chấp nhận

- **AC-3-1** `src/content/chat/bjt-kg.json` đúng cấu trúc mục 1; `validateChatKg` bắt: id trùng, cạnh trỏ node không có, sai cặp type,
  lượt thiếu Expression / thiếu Mistake `wrong-role` hoặc `wrong-keigo`, `next_step` vòng hoặc đứt, Mistake không có đúng 1
  `better_alternative`, từ khoá bắt buộc không nằm trong câu, Mistake không có từ khoá cấm hoặc từ khoá cấm không nằm trong chính câu sai (v2), câu đúng khớp từ khoá cấm của Mistake cùng lượt, furigana sai,
  (v3) Situation không có `suitable_for_role`, số lượt ngoài 2–6, chuỗi `next_step` không bắt đầu ở lượt 1, id lượt sai dạng hoặc trùng,
  từ khoá cấm của Expression nằm trong chính câu của nó, (v6) từ khoá cấm của Expression nằm trong câu của Expression khác cùng lượt, (v7) `$` ở giữa từ khoá hoặc trong `requiredKeywords`, từ khoá `$` của Mistake mà không câu nào của câu sai kết thúc bằng nó (v15: xét từng câu), (v15) từ khoá cấm của Mistake chỉ khớp khi vắt qua 。 của câu sai, từ khoá cấm của Mistake nằm trong câu của Mistake khác cùng lượt, emoji, (v4) lượt không có `requires_keigo`,
  `better_alternative` trỏ Expression của lượt khác, từ khoá dưới 2 ký tự, (v9–v13) lượt thiếu `polite`, `polite.stems`/`polite.particles` không phải mảng chuỗi (stems khác rỗng), gốc dưới 2 ký tự, mục
  chưa chuẩn hoá (`normalize(x) !== x`) hoặc trùng, câu mẫu Expression của lượt có đoạn (theo `sentences`) không thoả `polite`; test kiểm
  validator dùng đúng hàm `sentences` của `chat.mjs`. Test: schema.
- **AC-3-2** 2 tình huống mẫu của mục 5, mỗi tình huống 3 lượt, mỗi lượt đủ cạnh; build thường chỉ chạy khi mọi Situation/Expression/Mistake/(v3) Role/KeigoType
  verified bởi 2 reviewer khác nhau đúng hash; đổi một từ khoá, một cạnh `better_alternative`, (v2) vai đích `suitable_for_role`, loại kính ngữ
  `requires_keigo`, thứ tự `next_step`, nhãn Role/KeigoType hay (v3) chuyển một Expression/Mistake sang lượt khác (`has_valid_expression`/
  `triggers_mistake`) đều làm hash của mục tương ứng đổi. Test: schema + content.
- **AC-3-3** `BJTChatEngine`: `start` từ chối vai không phù hợp; `options` trộn cố định theo seed và gồm đúng các câu của lượt; `choose` đúng/sai
  trả `kind`, `explain`, `better`; `next` không sang lượt khi chưa đúng hoặc chưa skip; `done` sau lượt cuối; điểm 2 (đúng ngay), 1 (sau một Mistake, sau một `unknown`, sau `hint`),
  0 (`skip`); `empty` không tính lần thử; trả lời hay gợi ý sau khi lượt xong không đổi điểm (v4).
  Test: core (thuần, `node --test`).
- **AC-3-4** Chấm câu gõ đúng thứ tự mục 3: rỗng; khớp từ khoá cấm của Mistake; (v16: bỏ bước đủ từ khoá bắt buộc); Dice cao nhất ≥ 0,75 (bằng điểm thì Mistake thắng; v5: bỏ Expression có từ khoá cấm trong câu gõ); còn lại `unknown` kèm từ khoá
  thiếu. Test với mỗi lượt của dữ liệu thật: câu mẫu đúng → đúng; câu đúng diễn đạt khác (do reviewer viết, ghi trong fixture) → (v16) `correct` hoặc `unknown` không kèm `forbidden`, không bao giờ là Mistake; mọi
  Mistake gõ lại → đúng Mistake đó; (v3) câu ghép hai câu sai → Mistake có Dice cao hơn; chuỗi 1 ký tự → `unknown` (v4: mọi từ khoá, cả bắt buộc lẫn cấm, dài ≥ 2 ký tự sau chuẩn hoá, nên 1 ký tự không khớp từ khoá nào); câu có furigana, khoảng trắng, dấu câu, katakana/hiragana khác nhau → cùng kết quả; (v5/v6) với mỗi Expression và mỗi từ khoá cấm của lượt: câu mẫu
  của nó nối thêm từ khoá đó ở cuối (v8: với từ khoá `$` thì nối phần trước `$`, không nối ký tự `$`) → không phải `correct` (test kiểm cả Dice ≥ 0,75 để chắc đi qua bước 4, và `forbidden: true` khi `unknown`);
  các câu sai do reviewer tìm ra (fixture, gồm 「お疲れさまです。ABC商事の田中です。いつもお世話になっております。」) → không phải `correct`;
  (v7) từ khoá `$`: câu kết thúc bằng nó → khớp, cùng chuỗi ở giữa câu → không khớp (ví dụ 「…遅れるよ。」 bị chặn, 「遅れるようです」 không bị chặn), kể cả khi có dấu câu/khoảng trắng/「ー」 cuối (v8: test chạy trên dữ liệu thật — từ khoá `$` của lượt s-delay-t2 — và trên KG tổng hợp nhỏ cho luật validator).
  (v9–v13) Đuôi câu lịch sự: mọi lượt của dữ liệu thật có `polite`; với mỗi Expression, câu mẫu đổi đuôi sang thể thường (fixture)
  → không `correct`, `unknown` kèm `forbidden: true` hoặc đúng Mistake; câu mẫu nối thêm một câu thể thường bằng 。, ！, ？ (cả toàn hình) hoặc
  xuống dòng (「…。遅れる。」「遅れる！よろしくお願いします。」) → không `correct`; câu mẫu nhiều câu của Expression (toàn đuôi lịch sự) → vẫn `correct` (v16: vì Dice = 1 với chính nó; câu nhiều câu khác toàn đuôi lịch sự → không `forbidden`); mọi câu đúng
  diễn đạt khác trong fixture vẫn không bị báo sai (v16); các câu đúng sau thoả luật (test luật đuôi trên KG tổng hợp hoặc kiểm `impolite` trực tiếp, vì v16 không còn đường từ khoá bắt buộc): gốc + trợ từ (「仕上げましょうか」「資料でしたね」「お待ちくださいませ」
  「いかがでございましょうか」「申し訳ございませんけれども、…」), 「かしこまりました。」, 「...」 gõ bằng dấu chấm (「えっと...少々お待ちください。」),
  〜 chỉ khoảng (「来週の水曜日〜木曜日には納品できる見込みです。」), 「…」 ngập ngừng (「あの…申し訳ございません。」), số thập phân
  (「1.5日ほど…」), 「お待ち下さい。」; ba câu người dùng dẫn (「申し訳ございません。納品が遅れる。」「申し訳ないです、今日中は難しい。」
  「…遅延するんだ。」) nằm trong fixture câu sai → không `correct`; mã nguồn `chat.mjs` không có lookbehind `(?<`; lượt không có `polite`
  (KG tổng hợp) chấm như v16 bỏ luật đuôi lịch sự: câu thể thường gần câu mẫu → `correct`, cùng câu khi lượt có `polite` → không `correct`.
  (v15) `kwAny`: từ khoá `$` khớp ở cuối câu giữa (「遅れますね。申し訳ございません。」), không khớp vắt qua 。 (「申し訳ございません。ねじの…」 không
  khớp `ませんね`), khớp trong cùng câu nối bằng 、; 「納品が遅れることになりますね。大変申し訳ございません。」 không `correct`;
  「大変申し訳ございません。ネジの納品が遅れることになりました。」 không bị chặn (v16: `correct` hoặc `unknown` không `forbidden` — trước v16
  là `correct` nhờ bước 3); validator import `kwAny` từ `chat.mjs`.
- **AC-3-4 (v16)** Bộ đo cố định: test chạy `gradeText` trên `tests/fixtures/chat-bench.json` với dữ liệu thật và kiểm các ngưỡng của mục 3
  — đủ bốn điều kiện: **0** câu `bad` được `correct` ở mỗi lượt; `good` bị báo sai (Mistake hoặc `forbidden`) **≤ 2 % mỗi lượt**; `good` được
  `correct` **≥ 10 % mỗi lượt** và **≥ 15 % gộp** — in số đo; tỉ lệ đếm trên câu **riêng sau `normalize`** (bộ đo không có câu trùng sau
  `normalize` trong cùng danh sách hay giữa hai danh sách của một lượt; test kiểm). Test kiểm engine không còn đường "đủ từ khoá bắt buộc → đúng": Expression tổng hợp có
  câu mẫu khác hẳn câu gõ nhưng câu gõ chứa đủ `requiredKeywords` → không `correct`. Mọi câu mẫu vẫn `correct`, mọi Mistake gõ lại vẫn đúng
  Mistake đó, mọi câu trong `chat-negatives.json` vẫn không `correct`; `DICE_MIN === 0.75`; mọi câu của bộ đo có `by` không rỗng; mọi mục
  của khoá v16 còn trong bộ đo đúng nhãn; mỗi lượt của bộ đo có ít nhất số câu lúc chốt (s-delay-t2 76/121, s-delay-t3 76/145, s-decline-t3
  64/132 — số câu riêng sau `normalize`, đã bỏ 9 câu `bad` trùng lúc chốt; test đọc khoá, không tự sinh lại file khoá). Giao diện (test build trên mã nguồn + trình duyệt): `unknown` không kèm `forbidden` hiện tiêu đề "Chưa nhận ra" (không phải "Chưa
  đúng") kèm lời "Trang chưa nhận ra câu này là cách nói phù hợp"; mọi `unknown` (cả `forbidden`) hiện "Câu mẫu:" + câu mẫu gần nhất (ja có
  furigana, vi theo nút Nghĩa); nút Gợi ý như cũ.
- **AC-3-5** Trang `/hoi-thoai/`: trong NAV, sitemap, llms.txt; HTML có giới thiệu + danh sách 2 tình huống khi không có JS; JSON-LD
  `LearningResource`; KG nhúng không chứa `review`; (v3) trang khác không có `[data-chat]` nên không tải `chat-ui.mjs`; `chat-ui.mjs` chỉ
  `import('./chat.mjs')` trong trình xử lý nút "Bắt đầu" (test: build kiểm mã nguồn; trình duyệt: `chat.mjs` chưa tải trước khi bấm). Test: build + trình duyệt.
- **AC-3-6** Giao diện: chọn tình huống/vai, 2 tab chọn câu/tự gõ, gợi ý, (v3) nút "Bỏ qua" (lượt 0 điểm, sang được lượt tiếp), khung giải thích có nhãn lỗi bằng chữ, nghĩa bật/tắt, furigana dùng nút
  chung, nghe lời người kia, điểm cuối + làm lại; điểm cao nhất lưu ở `bjt-learn:chat` và trang Quyền riêng tư liệt kê khoá, câu miễn trừ AI nhắc nội dung hội thoại. Test: build
  (markup, khoá) + trình duyệt (chơi hết 2 tình huống bằng cả 2 chế độ, 0 lỗi console).
- **AC-3-7** Truy cập: chỉ bàn phím chơi hết một tình huống; `aria-live` đọc kết quả; đúng/sai có chữ + icon; ≥ 44 px; tương phản AA sáng/tối;
  9 cỡ AC-1-17 không tràn. Test: trình duyệt.
- **AC-3-8** Ngân sách AC-1-18 cho `/hoi-thoai/` (CSS + JS đã minify gồm `chat-ui.mjs`, `chat.mjs`, `chat.css`, `player.mjs`, `player.css`)
  < 61 440 byte; `chat.css` chỉ liên kết ở trang có `[data-chat]`; các trang khác không tăng quá 200 byte (mục NAV + móc tải lười) và mọi trang,
  đo cả trang chủ, vẫn < 61 440 byte. Không emoji, không ảnh nhân vật. Test: build.

## Luồng chạy

```mermaid
flowchart TD
  K[bjt-kg.json] --> V{validateChatKg}
  V -- lỗi --> X[Build hỏng]
  V -- đạt --> R{Mọi mục verified 2 reviewer?}
  R -- chưa, build thường --> X
  R -- rồi / --draft --> P[Trang /hoi-thoai/: HTML tĩnh + KG nhúng]
  P --> U[Người học chọn tình huống + vai, bấm Bắt đầu]
  P --> L0[app.mjs thấy data-chat: tải chat-ui.mjs]
  L0 --> U
  U --> L[chat-ui.mjs tải chat.mjs]
  L --> E[BJTChatEngine.start]
  E --> T[Lượt: lời người kia, mục tiêu, kính ngữ cần]
  T --> A{Chọn câu / tự gõ / gợi ý / bỏ qua}
  A -- bỏ qua: 0 điểm, hiện câu mẫu --> Q[Lượt tiếp]
  A --> C[choose / answer: chuẩn hoá, từ khoá cấm từng câu, đuôi câu lịch sự từng câu, Dice ≥ 0,75]
  C -- sai / Mistake --> F[Giải thích + câu nên nói] --> A
  C -- unknown --> UK[Chưa nhận ra / chưa phù hợp + câu mẫu gần nhất] --> A
  C -- đúng --> Q
  Q --> N{Còn lượt?}
  N -- còn --> T
  N -- hết --> S[Điểm, lưu điểm cao nhất bjt-learn:chat, Làm lại]
```

## Rủi ro
- **(v16) Bộ đo bị khớp riêng (thấp–trung bình):** từ khoá cấm được chỉnh để bộ đo đạt nên có thể vừa đúng bộ đo mà vẫn lọt câu ngoài
  bộ đo. Giảm: câu thử reviewer viết ở vòng sau được **thêm vào bộ đo trước** khi chỉnh từ khoá theo chúng; khoá v16 chỉ cho thêm câu, không
  xoá/đổi nhãn; ngưỡng Dice cố định (`DICE_MIN === 0.75`) chứ không chỉnh theo bộ đo.
- **(v16) Bộ đo chỉ phủ 3/6 lượt (thấp–trung bình):** s-delay-t1, s-decline-t1, s-decline-t2 không có trong bộ đo; ba lượt này vẫn được
  `chat-negatives.json` (mọi câu không `correct`) và fixture câu đúng canh, nhưng chưa có ngưỡng tỉ lệ. Vòng duyệt sau thêm câu thử của các
  lượt này vào bộ đo.
- **(v16) Chấm chặt nhận ít cách diễn đạt khác (trung bình, người dùng chấp nhận):** chỉ khoảng 1/6 câu đúng diễn đạt khác của bộ đo được
  `correct`; còn lại `unknown` "Chưa nhận ra" và lần thử đó tính như lần thử không đúng (điểm lượt còn 1). Giảm: thông báo nói rõ "chưa nhận
  ra", không nói "sai"; nút Gợi ý mẫu câu; chế độ chọn câu là chính; thêm Expression biến thể (qua 2 reviewer) để nâng tỉ lệ. Câu thân mật
  gần như chép câu mẫu (Dice cao) vẫn phải bị luật đuôi lịch sự / từ khoá cấm chặn — bộ đo canh điều này.

- **Chấm câu gõ sai (trung bình):** tiếng Nhật có nhiều cách nói đúng; từ khoá + Dice có thể từ chối câu đúng lạ hoặc nhận câu gần đúng.
  Giảm: chế độ chọn câu là chính, câu gõ luôn có giải thích + câu mẫu; kết quả `unknown` nói rõ "chưa nhận ra", không nói "sai"; từ v16 tỉ lệ
  nhận/chặn đo bằng bộ đo cố định — xem rủi ro (v16) ở đầu mục.
- **(v8, v15 thu hẹp) Hạn chế của từ khoá đuôi câu `$` (thấp–trung bình từ v15):** v15 xét `$` ở cuối **từng câu** (mục 3), nên câu nhiều câu
  ngăn bằng 。!? xuống dòng không còn thoát `$`, và gõ lại câu sai rồi thêm **câu** khác phía sau vẫn bị bước 2 bắt. Còn thoát khi phần thêm
  nằm **trong cùng câu**: câu nối bằng 、 … 〜 hoặc không có dấu câu (`$` chỉ xét cuối cả cụm đó), hoặc gõ lại câu sai rồi viết tiếp không ngắt câu;
  khi đó rơi xuống bước 4–5 (v16: chỉ `correct` nếu Dice ≥ 0,75 với một câu mẫu). Từ khoá không `$` trong cùng câu vẫn có thể
  khớp nhầm phần đầu từ phía sau (「申し訳ございません、ねじの…」, 「申し訳ございません、ねんのため…」 gõ hiragana khớp `ございませんね` → chặn nhầm, chấp nhận vì hiếm; gõ 念 thì không).
  Mức **thấp–trung bình** vì nối bằng 、 là cách viết tự nhiên (「遅れますね、申し訳ございません。」): lượt báo trễ (s-delay-t2) có thêm từ khoá
  không `$` cho các dạng ね hay gặp (遅れますね, 遅延しますね, しまいますね, ことになりますね, ございませんね) nên câu này bị chặn (test ghi rõ);
  dạng ね khác nối bằng 、 vẫn có thể lọt; (v16) câu thử như vậy được thêm vào bộ đo, từ khoá bổ sung theo bộ đo (không còn là việc của reviewer nội dung).
  Ký tự cuối không bị bỏ ngoài 「ー」 (ví dụ chữ Latin, emoji) làm `$` không khớp. `$` không tự bao các đuôi thân mật khác (よね, っす, かも,
  みたい, んだ…): mỗi đuôi cần từ khoá riêng, do người soạn liệt kê theo bộ đo (v16; trước v16 do reviewer nội dung liệt kê) — luật đuôi lịch sự v13 chặn phần lớn các đuôi này.
  Câu đúng không bị chặn (như 「遅れるようです」, hiện kiểm ở AC-3-4 v7) chỉ chứng minh "không bị chặn"; từ v16, câu đúng tìm được sau này thì
  thêm vào nhóm `good` của bộ đo.
  (Lịch sử v8: chuẩn hoá bỏ 。 nên mất ranh giới câu; `$` chỉ xét cuối toàn bộ câu gõ, nên câu nhiều câu 「…遅れるよ。よろしくお願いします。」
  từng thoát `$` — v15 đã sửa.)
- **(v9–v13) Đuôi câu lịch sự (trung bình):**
  - Câu đúng kết thúc lạ bị báo "chưa phù hợp" dù không sai: câu bỏ lửng (「…ので。」), câu chỉ có danh từ (「田中様。」), thán từ ngoài
    danh sách, đuôi + trợ từ ngoài `particles` (「ですよ」 bị chặn là cố ý; 「ですよね」 chỉ mở ở lượt với trưởng phòng), chữ viết tắt Latin có
    dấu chấm (「ABC Co., Ltd.の田中です。」 tách ở 「Co.」). Giảm: gốc + trợ từ phủ các tổ hợp (v13 thay danh sách liệt kê từng tổ hợp, vốn đã
    sót 〜ました rồi 〜ましょうか/ませ/でしたね), fixture câu đúng không bị báo sai (v16: tỉ lệ `correct` theo bộ đo), reviewer viết câu đúng diễn đạt khác để thử. Câu bỏ lửng
    thể thường với khách/cấp trên vốn không nên khuyến khích.
  - **Đường lọt** (luật chỉ xét đuôi từng đoạn): câu gõ không có dấu câu hoặc chỉ cách bằng khoảng trắng (「納期が遅れる よろしくお願いします」),
    câu nối bằng 「…」 hoặc 〜 (「遅れる…申し訳ございません。」 — không tách ở đó để giữ câu đúng có khoảng ngày/ngập ngừng), câu nối bằng
    dấu phẩy (「今日中は難しい、申し訳ないです。」 — không tách ở 、 vì câu đúng như ex-decline-2 có mệnh đề thể thường trước 、) vẫn qua luật
    nếu đoạn cuối lịch sự; khi đó còn từ khoá cấm và Dice (v16: từ khoá bắt buộc không còn tự cho đúng). Ngược lại 。 nằm trong 「」 khi trích dẫn tách câu sai (hiếm).
  - Câu có đuôi lịch sự nhưng vẫn suồng sã (「…遅れるんです。」「…遅れちゃいます。」「OKです」), câu 〜から suồng sã, câu nhờ ngược khách vẫn
    cần từ khoá cấm riêng như v7/v8.
  - **Ngân sách (trung bình, review #393 Q2):** mã của luật ước khoảng 290 byte sau minify (minifier chỉ bỏ thụt dòng, không đổi tên biến),
    trang `/hoi-thoai/` khi đó (v13) còn ~143 byte — số hiện tại xem mục "(v15) Ngân sách AC-3-8 sát ngưỡng" ngay dưới. Ngân sách AC-3-8 **không nới**: phải rút gọn mã khác của `chat.mjs` / `chat-ui.mjs` / `chat.css`
    (không đổi hành vi, test hiện có vẫn pass) cho tới khi vừa; truyền `polite` qua `turnItems` (đã có `turnOf`), dùng lại thông báo `forbidden`.
- **(v15) Ngân sách AC-3-8 sát ngưỡng (trung bình):** sau v13–v15 và luật giao diện tối của SPEC-1 v22 (style.css dùng chung), /hoi-thoai/ còn
  khoảng 30 byte dưới 61 440 B (đo bằng cách tính của test build). Mọi thay đổi engine/UI sau này phải giữ dưới ngưỡng (test build kiểm); không
  nới ngân sách — nếu cần thì rút gọn mã khác không đổi hành vi (như helper `btn`, `q` trong `chat-ui.mjs`). (v16) Bỏ bước 3 bớt khoảng 140 B
  (còn ~175 B); tiêu đề "Chưa nhận ra" và dòng "Câu mẫu" tốn thêm, phải vẫn dưới ngưỡng (test build).
- **Chất lượng tiếng Nhật (trung bình):** chỉ AI duyệt (như các nội dung khác); 2 reviewer và câu "sai vai vế" phải thật sự đúng ngữ pháp.
- **Ngân sách JS (thấp):** engine + UI mới tải lười chỉ trên trang này; trang chủ còn ~243 byte dư nên móc trong `app.mjs` phải tối thiểu.
- **Chọn vai (thấp):** mỗi tình huống mẫu chỉ có 1 vai, nên bước chọn vai hiện vai duy nhất (chưa có gì để chọn); hữu ích khi thêm tình huống
  nhiều vai ở task sau.
- **Đụng SPEC-4 (thấp):** trang mới thêm chuỗi tiếng Việt; khi làm SPEC-4 bước 1 trang này vào bảng ánh xạ và file i18n.

## Câu hỏi mở

Không có câu cần người dùng trả lời trước khi làm. Giá trị dự án tự chọn (ngưỡng Dice 0,75, ngưỡng bộ đo v16 ≥ 10 %/lượt, ≥ 15 % gộp, ≤ 2 % báo sai, thang điểm 2/1/0, nhãn NAV "Hội thoại",
3 lượt mỗi tình huống) báo lại người dùng và chỉnh được sau.
