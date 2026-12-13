# Hướng dẫn soạn nội dung BJT-Learn

Tài liệu cho người soạn và reviewer. Quy tắc gốc nằm trong `docs/specs/SPEC-1-bjt-static-site.md`; schema được kiểm bằng
`src/lib/schema.mjs`.

## Nguyên tắc bắt buộc

1. **Tự soạn 100%.** Không chép hay sửa nhẹ câu hỏi trong đề mẫu chính thức, sách 公式模擬テスト hay sách luyện thi khác.
2. **Tiếng Nhật đúng và tự nhiên** trong môi trường công ty Nhật; kính ngữ (尊敬語・謙譲語・丁寧語) và ウチ/ソト phải đúng.
3. **Đúng 1 đáp án đúng.** 3 phương án nhiễu phải *chắc chắn sai* trong ngữ cảnh đã cho (sai kính ngữ, sai nghĩa, sai thông tin
   trong tài liệu…), không được "cũng tạm chấp nhận được".
4. **Giải thích tiếng Việt** ngắn, câu đơn, dễ hiểu cho cả học sinh: `explanation.correct` nói vì sao đáp án đúng;
   `explanation.options[i]` nói vì sao lựa chọn i đúng/sai (lựa chọn đúng cũng có một dòng).
5. **Furigana** cho mọi từ có chữ Hán trong `stem`, `options`, `audio[].text`, `passage.lines`, `example.ja`:
   cú pháp `{漢字|かんじ}`, okurigana để ngoài ngoặc: `{行|い}きます`, `{会議|かいぎ}`, `{打|う}ち{合|あ}わせ`.
   Cách đọc phải đúng với nghĩa trong câu (vd `{今日|きょう}`, `{一日|ついたち}` ngày mùng 1, `{一日|いちにち}` một ngày).
   Không đặt furigana trong `document` (bảng/biểu đồ) và trong `word` của từ vựng (đã có `reading`).
6. Không viết điều gì về quy định thi BJT trong câu hỏi; mọi sự kiện về BJT chỉ nằm ở `src/content/facts.json`.
7. Tên người, công ty là giả định (vd 田中, 山本, さくら商事). Số liệu trong bảng là giả định, phải khớp với đáp án.

## Cấu trúc file `src/content/levels/<id>.json`

```jsonc
{
  "id": "j4",                    // j4 | j3 | j2 | j1 | j1-plus
  "name": "J4",
  "factLevel": "J4",             // trùng facts.levels.items[].id
  "color": "#2e7d32",
  "mascot": "🐣",
  "mascotName": "Hiyo",
  "title": "…",                  // tiêu đề trang (≤ 60 ký tự)
  "metaDescription": "…",        // 120–160 ký tự, tiếng Việt
  "intro": "…",                  // 1–2 câu trả lời trực tiếp: level này là gì, học gì
  "focus": ["…", "…", "…"],      // 3–6 trọng tâm học (tiếng Việt)
  "vocab": [ /* ≥ 12 mục */ ],
  "questions": [ /* ≥ 9 câu, đủ 9 dạng */ ]
}
```

### Mục từ vựng

```json
{
  "id": "j4-v01",
  "word": "会議",
  "reading": "かいぎ",
  "meaning": "cuộc họp",
  "example": { "ja": "{午後|ごご}３{時|じ}から{会議|かいぎ}があります。", "vi": "Từ 3 giờ chiều có cuộc họp." },
  "author": "bjt-learn-author"
}
```

`reading` chỉ dùng kana. Cụm cố định (vd お疲れ様です) cũng được, `reading` viết đủ: おつかれさまです.

### Câu hỏi

Trường chung: `id`, `part` (1|2|3), `type`, `stem`, `options` (4), `answer` (0–3), `explanation`, `author`.

| part | type | Trường bắt buộc thêm |
|---|---|---|
| 1 | 場面把握 | `scene`, `audio` |
| 1 | 発言聴解 | `scene`, `audio` |
| 1 | 総合聴解 | `scene`, `audio` |
| 2 | 状況把握 | `scene`, `audio` |
| 2 | 資料聴読解 | `audio`, `document` |
| 2 | 総合聴読解 | `audio`, `document` |
| 3 | 語彙・文法 | — (stem có chỗ trống `（　　）`) |
| 3 | 表現読解 | — (stem có chỗ trống `（　　）`) |
| 3 | 総合読解 | `passage` |

- `scene`: `{ "art": "<khoá hình>", "vi": "Mô tả hình: ai, ở đâu, đang làm gì. Bạn là …" }` — `art` là khoá trong `SCENES` của `src/lib/art.mjs` (mỗi câu một hình, SPEC-6); không dùng emoji.
- `audio`: `[{ "speaker": "男", "text": "…" }, …]` — lời thoại được đọc bằng giọng máy; `speaker` là 男 / 女 / ナレーター.
  Ở phần 1, 4 lựa chọn cũng được đọc to sau lời thoại, nên `options` viết thành câu nói hoàn chỉnh.
- `document`:
  - bảng: `{ "kind": "table", "title": "…", "headers": ["…","…"], "rows": [["…","…"]] }`
  - biểu đồ cột: `{ "kind": "bar", "title": "…", "unit": "…", "labels": ["…"], "values": [12, 15] }`
  - văn bản: `{ "kind": "text", "title": "…", "lines": ["…"] }`
- `passage`: `{ "title": "…", "lines": ["…", "…"] }` (email, thông báo, báo cáo; có furigana).
- `stem`: câu hỏi bằng tiếng Nhật (có furigana).

## Bộ đề thi thử 80 câu (SPEC-5)

File `src/content/mock-sets/de-<n>.json`; quy tắc đầy đủ ở `docs/specs/SPEC-5-bo-de-thi-thu-80-cau.md`.

```jsonc
{
  "id": "de-1",                 // trùng tên file
  "draft": true,                // đang soạn: chỉ có trong build --draft, chưa kiểm số câu/khung (chỉ kiểm không vượt)
  "name": "Đề 1",
  "title": "…",                 // "<title> | BJT-Learn" ≤ 60 ký tự
  "metaDescription": "…",       // 120–160 ký tự
  "intro": "…",                 // trả lời trực tiếp "đề này là gì"
  "questions": [ /* 80 câu theo thứ tự thi */ ]
}
```

- Câu dùng schema câu hỏi ở trên, thêm `level`: `J5` | `J4` | `J3` | `J2` | `J1` | `J1+` (ước lượng của người soạn).
- Id `d1-q01` … `d1-q80` liên tục theo thứ tự thi: phần 1 → 3, trong phần theo thứ tự dạng (場面把握 5, 発言聴解 10, 総合聴解 10,
  状況把握 5, 資料聴読解 10, 総合聴読解 10, 語彙・文法 10, 表現読解 10, 総合読解 10). Trong mỗi dạng xếp `level` từ dễ đến khó.
- Số câu mỗi dạng theo nhóm J5–J4 / J3 / J2 / J1 / J1+ phải khớp đúng bảng khung trong SPEC-5 (`SET_FRAME` trong `schema.mjs`).
- **Mọi chữ Hán** trong `stem`, `options`, `audio[].text`, `passage` phải nằm trong furigana (validator bắt chữ Hán trần).
- **Không trùng** (so sau khi bỏ furigana và khoảng trắng): `stem` + `options` với mọi câu khác (3 bộ + câu luyện); không dùng lại
  `passage`, `document` hay câu thoại của câu khác. Câu thoại tính trùng là lời không phải ナレーター dài ≥ 8 ký tự; câu dẫn của
  ナレーター và câu chào ngắn được lặp.
- Câu phần 1 và 状況把握 có `scene.art` **riêng** (không câu nào khác dùng khoá đó, ảnh không trùng sha256). Hình chưa tạo thì thêm prompt
  vào `MOCK_SCENES` của `scripts/art-prompts.mjs`: khoá đó là **khoá chờ ảnh**, chỉ bản nháp nhận; `review-export` bỏ qua câu đó cho tới
  khi ảnh được pick và khoá vào `SCENES` của `src/lib/art.mjs`.
- Kiểm: `node scripts/validate.mjs --set de-1`; duyệt theo lô 20 câu: `node scripts/review-export.mjs --set de-1 --batch 1`.

## Độ khó gợi ý theo level

Gán level là gợi ý của BJT-Learn, không phải phân loại chính thức.

| Level | Điểm | Tình huống và ngôn ngữ gợi ý |
|---|---|---|
| J4 | 200–319 | Chào hỏi, giới thiệu bản thân, giờ giấc, đồ dùng văn phòng, câu cố định (お疲れ様です, 失礼します); thể lịch sự cơ bản. Dễ hiểu cả với học sinh. |
| J3 | 320–419 | Kính ngữ thông dụng (いらっしゃる, 申す, 参る), nghe điện thoại, nhắn lại, lịch hẹn, email ngắn, bảng đơn giản. |
| J2 | 420–529 | Phân biệt 尊敬語/謙譲語, ウチ/ソト, email công việc, họp, biểu đồ, thông báo nội bộ, báo cáo–liên lạc–bàn bạc. |
| J1 | 530–599 | Cách nói mềm, nhờ vả và từ chối khéo (恐れ入りますが, 差し支えなければ), đàm phán, biên bản họp, báo cáo. |
| J1+ | 600–800 | Xử lý khiếu nại, văn bản dài (bài báo, báo cáo công tác), cách nói gián tiếp, thuật ngữ kinh doanh. |

## Kiểm định

1. `node scripts/validate.mjs --level <id>` để kiểm cấu trúc khi đang soạn.
2. `node scripts/review-export.mjs` xuất `docs/content-review/_queue.json` (mỗi mục kèm `hash`).
3. Hai reviewer độc lập, không phải người soạn, ghi kết quả vào `docs/content-review/<reviewer>.json`:
   `{ "itemId", "hash", "reviewer", "result": "pass"|"fail"|"unclear", "notes", "date" }`.
4. `node scripts/review-apply.mjs` ghi `review` vào mục được cả hai reviewer `pass` đúng `hash` hiện tại.
5. Sửa mục nào thì hash đổi → phải duyệt lại; build từ chối mục chưa duyệt.
