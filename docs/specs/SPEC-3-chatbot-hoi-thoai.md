# SPEC-3: Chatbot luyện hội thoại BJT (Knowledge Graph JSON + engine JS thuần)

- Trạng thái: Draft (v2 — sửa theo spec gate #275: `skip()` và cách tính lần thử, chuẩn hoá kana luôn áp dụng, Expression/Mistake cùng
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
  "edges": [ { "from": "s1-t1", "type": "has_valid_expression", "to": "ex-..." }, ... ]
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
cần nói gì). Lượt không phải node riêng; cạnh dùng id lượt làm `from` (và `to` của `next_step`): khi kiểm "cạnh trỏ tới node có thật",
id lượt được tính như node có type `Turn` (chỉ dùng trong kiểm tra cạnh).

Cạnh:

| type | from → to | Ý nghĩa |
|---|---|---|
| `suitable_for_role` | Situation → Role | tình huống dành cho vai người nghe này (một tình huống có thể nhiều vai) |
| `requires_keigo` | lượt → KeigoType | lượt này cần loại kính ngữ |
| `has_valid_expression` | lượt → Expression | câu đúng (≥ 1 mỗi lượt) |
| `triggers_mistake` | lượt → Mistake | câu sai của lượt (≥ 1 `wrong-role` và ≥ 1 `wrong-keigo` mỗi lượt) |
| `better_alternative` | Mistake → Expression | câu nên nói thay cho câu sai (đúng 1 mỗi Mistake, cùng lượt) |
| `next_step` | lượt → lượt | thứ tự lượt trong tình huống; lượt cuối không có |

Kiểm tra (`validateChatKg` trong `src/lib/schema.mjs`, chạy khi build): id duy nhất; mọi cạnh trỏ tới node có thật và đúng cặp type như bảng;
mỗi Situation có ≥ 1 `suitable_for_role`, 2–6 lượt, `next_step` nối thành một chuỗi không vòng từ lượt 1; mỗi lượt đủ cạnh như bảng;
`requiredKeywords` ≥ 1 mục và mỗi mục là chuỗi con của `ja` đã chuẩn hoá; `forbiddenKeywords` của Expression không là chuỗi con của chính `ja`
của nó; (v2) mỗi Mistake có `forbiddenKeywords` ≥ 1 mục, **mỗi mục là chuỗi con của `ja` đã chuẩn hoá của chính Mistake đó** (để gõ lại câu sai
luôn bị bước 2 bắt); câu đúng không khớp `forbiddenKeywords` của Mistake cùng lượt (để chấm không tự mâu thuẫn); furigana hợp lệ như câu hỏi (AC-1-29);
không emoji.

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
  kính ngữ" sai đúng loại đã ghi, nghĩa và giải thích tiếng Việt đúng, từ khoá chấm không quá lỏng/chặt (thử 2 cách nói đúng khác nhau).

### 3. Engine `src/assets/js/chat.mjs` (thuần, không DOM)

```js
const e = new BJTChatEngine(kg, { seed });
e.start(situationId, roleId)   // lỗi nếu vai không thuộc suitable_for_role
e.state                        // { currentSituation, targetRole, currentStep, score, done, attempts }
e.turn()                       // { id, partner, partnerVi, goal, keigo: [...] }
e.options()                    // phương án của lượt: mọi Expression + Mistake của lượt, trộn theo seed (cố định trong một lượt)
e.choose(id)                   // { ok, kind, explain, better, keigo } và cập nhật score
e.answer(text)                 // chấm câu gõ tự do, cùng dạng kết quả
e.hint()                       // câu mẫu đầu tiên của lượt (ja, vi); dùng gợi ý thì lượt đó tối đa 1 điểm
e.skip()                       // (v2) bỏ qua lượt: hiện câu mẫu, lượt được 0 điểm, đánh dấu lượt đã xong để next() đi tiếp
e.next()                       // sang lượt kế (chỉ khi lượt hiện tại đã đúng hoặc đã skip); hết lượt thì done = true
```

- **Điểm:** mỗi lượt 2 điểm nếu đúng ngay lần đầu, 1 điểm nếu đúng sau ít nhất một lần thử không đúng hoặc sau khi xem gợi ý, 0 nếu `skip()`;
  `score` = tổng, thang tối đa 2 × số lượt. (v2) **Lần thử không đúng** = mọi kết quả `choose`/`answer` không đúng, gồm Mistake và `unknown`;
  chỉ `empty` không tính. Trả lời sau khi lượt đã đúng hoặc đã skip bị bỏ qua (không đổi điểm).
- **Chuẩn hoá** (dùng chung cho câu gõ, từ khoá, câu mẫu, ở **mọi** bước so sánh kể cả Dice — v2): bỏ furigana (giữ chữ gốc), NFKC,
  katakana → hiragana (luôn luôn; chữ kanji giữ nguyên), bỏ khoảng trắng và dấu câu (。、！？!?,. 「」), chữ Latin về thường.
- **Chấm câu gõ** (theo thứ tự):
  1. Chuỗi rỗng sau chuẩn hoá → `kind: 'empty'`, không trừ lượt.
  2. Khớp `forbiddenKeywords` của một Mistake cùng lượt → trả Mistake đó (`kind` của nó, `explain`, `better`).
  3. Chứa đủ `requiredKeywords` của một Expression và không chứa `forbiddenKeywords` của nó → đúng.
  4. Tính độ giống Dice của bigram ký tự với **mọi** Expression và Mistake của lượt; lấy mục có điểm cao nhất nếu ≥ 0,75 (v2); bằng điểm
     thì Mistake thắng (câu sai vai thường gần như chép câu đúng, nên nghiêng về báo lỗi). Mục đó là Expression → đúng (chấp nhận khác nhỏ
     như thiếu よろしく…); là Mistake → Mistake đó.
  5. Còn lại → `kind: 'unknown'`, kèm từ khoá còn thiếu của Expression gần nhất (để gợi ý, không lộ cả câu).
- Ngưỡng 0,75 và luật trên là của dự án tự chọn; test có cặp câu đúng diễn đạt khác và câu sai vai để ngưỡng không lỏng.
- Engine không đọc `localStorage`; trang lưu điểm cao nhất mỗi tình huống qua `createStore` (khoá `bjt-learn:chat`), thêm vào `STORAGE_KEYS`
  (`src/lib/render/pages.mjs`) để trang Quyền riêng tư liệt kê khoá này như các khoá hiện có.

### 4. Trang `/hoi-thoai/`

- Thêm vào NAV sau "Thi thử": nhãn "Hội thoại". Sitemap, llms.txt có trang này.
- HTML tĩnh (đọc được khi không có JS, tốt cho SEO/GEO): đoạn giới thiệu trả lời trực tiếp "luyện gì, chấm thế nào"; danh sách tình huống
  (tiêu đề ja + vi, vai, số lượt, loại kính ngữ cần). JSON-LD `LearningResource`.
- Phần tương tác tải lười `chat-ui.mjs` + `chat.mjs` khi bấm "Bắt đầu" ở một tình huống. (v2) Móc tải lười nằm trong `app.mjs` (tải ở mọi trang)
  như móc `study.mjs` hiện có: một dòng kiểm `[data-chat]` rồi `import('./chat-ui.mjs')`, không thêm logic khác (trang chủ chỉ còn khoảng 243 byte
  dư ngân sách); CSS của trang ở `src/assets/chat.css` riêng, chỉ trang có `[data-chat]` liên kết (như `mock.css`), không thêm vào `style.css`; KG nằm trong `<script type="application/json"
  id="chat-kg">` của trang (không fetch thêm, không lộ trường `review`).
- Khung hội thoại: bong bóng người kia (ja + nghĩa vi theo nút "Nghĩa"), dòng mục tiêu của lượt, nhãn loại kính ngữ cần dùng; 2 tab
  "Chọn câu" / "Tự gõ"; nút "Gợi ý mẫu câu"; khung giải thích sau mỗi lần trả lời (đúng/sai, loại lỗi bằng chữ: "Sai vai vế", "Sai kính ngữ",
  "Quá suồng sã", câu nên nói, giải thích); nút "Lượt tiếp"; kết thúc: điểm và nút "Làm lại".
- Đúng/sai thể hiện bằng chữ + icon `check`/`cross` hiện có (không chỉ màu). Furigana dùng nút chung của site (AC-1-29). Đọc lời người kia
  bằng TTS hiện có (nút "Nghe", như câu hỏi).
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
  `better_alternative`, từ khoá bắt buộc không nằm trong câu, Mistake không có từ khoá cấm hoặc từ khoá cấm không nằm trong chính câu sai (v2), câu đúng khớp từ khoá cấm của Mistake cùng lượt, furigana sai. Test: schema.
- **AC-3-2** 2 tình huống mẫu của mục 5, mỗi tình huống 3 lượt, mỗi lượt đủ cạnh; build thường chỉ chạy khi mọi Situation/Expression/Mistake
  verified bởi 2 reviewer khác nhau đúng hash; đổi một từ khoá, một cạnh `better_alternative`, (v2) vai đích `suitable_for_role`, loại kính ngữ
  `requires_keigo`, thứ tự `next_step` hay nhãn Role/KeigoType đều làm hash của mục tương ứng đổi. Test: schema + content.
- **AC-3-3** `BJTChatEngine`: `start` từ chối vai không phù hợp; `options` trộn cố định theo seed và gồm đúng các câu của lượt; `choose` đúng/sai
  trả `kind`, `explain`, `better`; `next` không sang lượt khi chưa đúng hoặc chưa skip; `done` sau lượt cuối; điểm 2 (đúng ngay), 1 (sau một Mistake, sau một `unknown`, sau `hint`),
  0 (`skip`); `empty` không tính lần thử; trả lời sau khi lượt xong không đổi điểm.
  Test: core (thuần, `node --test`).
- **AC-3-4** Chấm câu gõ đúng thứ tự mục 3: rỗng; khớp từ khoá cấm của Mistake; đủ từ khoá bắt buộc; Dice cao nhất ≥ 0,75 (bằng điểm thì Mistake thắng); còn lại `unknown` kèm từ khoá
  thiếu. Test với mỗi lượt của dữ liệu thật: câu mẫu đúng → đúng; câu đúng diễn đạt khác (do reviewer viết, ghi trong fixture) → đúng; mọi
  Mistake gõ lại → đúng Mistake đó; câu có furigana, khoảng trắng, dấu câu, katakana/hiragana khác nhau → cùng kết quả.
- **AC-3-5** Trang `/hoi-thoai/`: trong NAV, sitemap, llms.txt; HTML có giới thiệu + danh sách 2 tình huống khi không có JS; JSON-LD
  `LearningResource`; KG nhúng không chứa `review`; chat JS chỉ tải khi bấm "Bắt đầu" (trang khác không tải). Test: build.
- **AC-3-6** Giao diện: chọn tình huống/vai, 2 tab chọn câu/tự gõ, gợi ý, khung giải thích có nhãn lỗi bằng chữ, nghĩa bật/tắt, furigana dùng nút
  chung, nghe lời người kia, điểm cuối + làm lại; điểm cao nhất lưu ở `bjt-learn:chat` và trang Quyền riêng tư liệt kê khoá. Test: build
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
  U --> L[Tải lười chat-ui.mjs + chat.mjs]
  L --> E[BJTChatEngine.start]
  E --> T[Lượt: lời người kia, mục tiêu, kính ngữ cần]
  T --> A{Chọn câu / tự gõ / gợi ý}
  A --> C[choose / answer: chuẩn hoá, từ khoá cấm, từ khoá bắt buộc, Dice]
  C -- sai --> F[Giải thích + câu nên nói] --> A
  C -- đúng --> N{Còn lượt?}
  N -- còn --> T
  N -- hết --> S[Điểm, lưu điểm cao nhất bjt-learn:chat, Làm lại]
```

## Rủi ro

- **Chấm câu gõ sai (trung bình):** tiếng Nhật có nhiều cách nói đúng; từ khoá + Dice có thể từ chối câu đúng lạ hoặc nhận câu gần đúng.
  Giảm: chế độ chọn câu là chính, câu gõ luôn có giải thích + câu mẫu; test với câu diễn đạt khác do reviewer viết; kết quả `unknown` nói rõ
  "chưa nhận ra", không nói "sai".
- **Chất lượng tiếng Nhật (trung bình):** chỉ AI duyệt (như các nội dung khác); 2 reviewer và câu "sai vai vế" phải thật sự đúng ngữ pháp.
- **Ngân sách JS (thấp):** engine + UI mới tải lười chỉ trên trang này; trang chủ còn ~243 byte dư nên móc trong `app.mjs` phải tối thiểu.
- **Chọn vai (thấp):** mỗi tình huống mẫu chỉ có 1 vai, nên bước chọn vai hiện vai duy nhất (chưa có gì để chọn); hữu ích khi thêm tình huống
  nhiều vai ở task sau.
- **Đụng SPEC-4 (thấp):** trang mới thêm chuỗi tiếng Việt; khi làm SPEC-4 bước 1 trang này vào bảng ánh xạ và file i18n.

## Câu hỏi mở

Không có câu cần người dùng trả lời trước khi làm. Giá trị dự án tự chọn (ngưỡng Dice 0,75, thang điểm 2/1/0, nhãn NAV "Hội thoại",
3 lượt mỗi tình huống) báo lại người dùng và chỉnh được sau.
