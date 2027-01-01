# SPEC-2: Mở rộng ngân hàng từ vựng và câu luyện từ nguồn mở

- Trạng thái: Draft (v2, 2027-01-01 — sửa theo spec gate #494:
  - `jmdict-sync --apply` ghi lại trường nguồn để hash lệch; mục bị xoá khỏi JMdict có luật xử lý; build báo khi dữ liệu nguồn quá 45 ngày;
  - AC-2-4 so `meaning`/`glossEn` có chuẩn hoá; `vocabRefs` chỉ trỏ tới mục verified;
  - ghi công trong `llms-full.txt`; làm rõ `jmdict-pick` và cách mở rộng `review-apply`/`validateReview`;
  - thêm AC cho đề mẫu chỉ đặt link, không dịch hay phỏng theo đề có bản quyền;
  - sơ đồ đủ nhánh; thêm Q4–Q5.
  v1 — bản đầu.)
- Task: BL-2
- Nghiên cứu nền: `docs/research/05-nguon-mo.md` (giấy phép JMdict/EDRDG, Tatoeba, văn bản nhà nước Nhật; đối chiếu 2026-12-13)

## Yêu cầu (lời người dùng)

> (2026-12-13) Người dùng muốn có nhiều câu hỏi hơn, lấy từ nguồn uy tín. Người dùng đã chọn:
> - chỉ lấy dữ liệu từ nguồn có giấy phép mở (JMdict CC BY-SA, Tatoeba CC BY, văn bản của cơ quan nhà nước Nhật), thêm tiếng Việt;
> - đề thi thử có bản quyền và đề mẫu chính thức chỉ dùng để phân tích dạng câu, chủ đề, độ khó; AI viết câu hỏi mới, mỗi câu qua 2 reviewer;
> - đề mẫu chính thức chỉ đặt link, không chép;
> - phần lấy từ JMdict phát hành theo CC BY-SA 4.0, phần còn lại giữ CC BY 4.0.
>
> (2027-01-01) "Hãy làm các phần ngoài phần tạo hình trước."

Yêu cầu nền (SPEC-1, memory dự án): học liệu phải chính xác, ghi nguồn, nghiên cứu trước khi làm.

## Phạm vi

**Làm trong v1** (phương án đề xuất; các điểm người dùng cần quyết nằm ở Câu hỏi mở)
1. **Từ vựng công sở theo level**, khung lấy từ JMdict (bản `eng` của jmdict-simplified, có ghi ngày phiên bản).
   - Mỗi mục gồm: từ; cách đọc; `entSeq` (`ent_seq` của JMdict); gloss tiếng Anh đã dùng; nghĩa tiếng Việt do AI dịch từ gloss; câu ví dụ; mức J4–J1+ do dự án gán.
   - Dữ liệu nằm ở file riêng `src/content/vocab-jmdict/<level>.json`; cả thư mục phát hành theo **CC BY-SA 4.0**.
2. **Câu ví dụ**: AI viết mới theo `docs/content-guide.md`. Vì nằm trong file BY-SA nên câu ví dụ cũng phát hành BY-SA cùng file (không tách giấy phép theo từng trường).
   Câu Tatoeba **không** dùng ở v1 (Q2). Lý do: chất lượng Tanaka Corpus thấp, ít câu bối cảnh công sở, lại phải ghi công tác giả từng câu và theo dõi khi câu đổi chủ.
3. **Câu luyện mới** trong `src/content/levels/<level>.json` (CC BY 4.0):
   - AI viết mới, mỗi câu qua 2 reviewer theo hash (SPEC-1);
   - chỉ **tham chiếu id** từ vựng (`vocabRefs`), không chép nghĩa hay gloss từ file BY-SA (để site là tập hợp, không phải phái sinh);
   - không chép, dịch hay phỏng theo câu đề có bản quyền;
   - chỉ dùng dạng **không cần hình** (không có `scene.art`), vì phần tạo hình để sau (yêu cầu 2027-01-01; Q5).
4. **Ghi công và giấy phép**:
   - footer trang từ vựng ghi công EDRDG, kèm link trang dự án và trang giấy phép;
   - trang `/nguon-giay-phep/` liệt kê nguồn, giấy phép, phiên bản, phần đã sửa, và **link** tới đề mẫu chính thức (không chép);
   - `llms-full.txt` có câu ghi công trước phần từ vựng JMdict;
   - `LICENSE` có khối "Dữ liệu từ JMdict/EDRDG — CC BY-SA 4.0" chỉ đúng đường dẫn thư mục.
5. **Cập nhật định kỳ (điều kiện của EDRDG)**: `scripts/jmdict-sync.mjs` + workflow GitHub Actions chạy hằng tháng và chạy tay.
   - Tải bản mới nhất và so với từng `entSeq` đang dùng.
   - `--apply` ghi lại vào file: `reading`/`glossEn` mới, `source.version` mới, và `sourceStatus: "deleted"` cho mục bị xoá khỏi JMdict.
     Hash gồm các trường này nên mục bị đổi tự mất verified; build bỏ mục đó và in lý do tới khi reviewer duyệt lại. Mục bị xoá không bao giờ được dựng.
   - Workflow mở pull request (quyền `contents: write`, `pull-requests: write`, chỉ `GITHUB_TOKEN`) kèm `docs/content-review/jmdict-changes.md`;
     người dùng hoặc phiên sau duyệt lại các mục đổi (Q3).
   - Build thường **không** tải mạng; build in cảnh báo khi `source.version` cũ hơn 45 ngày, để phát hiện cron bị GitHub tự tắt.

**Không làm trong v1**
- Tatoeba, KANJIDIC2, JmdictFurigana, Wiktionary.
- Văn bản nhà nước (Q4): chỉ dùng 敬語の指針 để reviewer đối chiếu khái niệm kính ngữ; không đưa nội dung lên trang; trang nguồn ghi là "tài liệu tham khảo".
- Audio nguồn ngoài, mã SKIP, nguồn đóng (Mazii, JETRO, sách luyện thi, đề mẫu chính thức).
- Từ điển tra cứu toàn văn.

## Thiết kế

### 1. Dữ liệu
- File `src/content/vocab-jmdict/<level>.json` có dạng
  `{ level, license: "CC BY-SA 4.0", source: {name: "JMdict", url, licenseUrl, version}, items: [...] }`.
  Mỗi mục có dạng
  `{ id: "jm-<level>-NNN", entSeq, word, reading, glossEn, meaning, example: {ja, vi}, topic, sourceStatus?, author, review }`.
  - `glossEn`: gloss gốc đã dùng để dịch.
  - `review.hash`: sha256 JSON chuẩn hoá của mục bỏ `review`; gồm cả `entSeq`, `reading`, `glossEn`, `sourceStatus` (hàm như `canonical.mjs`).
- Kho tạm `tools/jmdict/` (gitignore) chứa bản JSON tải về. Không commit bản JMdict đầy đủ.
- `scripts/jmdict-pick.mjs` chọn ứng viên theo **hợp** của hai nguồn:
  - (a) mục khớp từ trong `src/content/vocab-jmdict/_seeds.json` (chủ đề công sở → danh sách từ do dự án lập; nhiều từ công sở không có thẻ `bus`);
  - (b) mục có thẻ `bus`/`econ`/`finc`/`law`/`comp`.
  Sau đó:
  - bộ lọc tần suất (`news1`/`ichi1`/`nf01–nf24`) chỉ áp cho nguồn (b) và chỉ cho J4–J2; J1/J1+ giữ cả từ ít gặp;
  - bỏ từ đã có trong `vocab` của level và trong file JMdict của level khác;
  - xuất danh sách ứng viên để người soạn chọn.
  Mức J là giả định của dự án; trang ghi rõ điều này.

### 2. Kiểm định (mở rộng dây chuyền hiện có)
- `scripts/review-export` / `review-apply.mjs` nhận thêm mục `vocab-jmdict`, cùng `reviewer-a.json` / `reviewer-b.json` và định dạng `{itemId, hash, reviewer, result, notes, date}`.
- `validateReview` giữ nguyên cho `levels/*.json` (mục chưa verified thì lỗi build).
  File `vocab-jmdict` dùng hàm mới `jmdictBuildable(item, reviews)`: mục chưa verified, hash lệch hoặc `sourceStatus: "deleted"` thì **bị bỏ qua, build in lý do**, không làm hỏng build.
  Lý do khác `validateReview`: cho phép dữ liệu đồng bộ tự động vào repo trước khi được duyệt lại.
- Reviewer kiểm:
  - nghĩa Việt đúng theo gloss và cách dùng ở công sở;
  - cách đọc đúng;
  - ví dụ tự nhiên, đúng level, furigana theo luật SPEC-1;
  - câu luyện không chép, dịch hay phỏng theo đề có bản quyền (đề thi thử, đề mẫu chính thức, sách luyện thi).
- Đợt: 100 mục hoặc 20 câu luyện. Reviewer 3 lấy mẫu 10 % (làm tròn lên), lỗi ≤ 5 %, như SPEC-7 mục 6, áp cho cả từ vựng và câu luyện.

### 3. Hiển thị
- Trang mới `/<level>/tu-vung/`: từ, furigana, nghĩa, ví dụ, chủ đề; footer ghi công EDRDG. Trang level chỉ có link tới đó, để không vượt ngân sách.
- Câu luyện có `vocabRefs` hiện link "Từ liên quan" tới mục trên trang từ vựng; chỉ hiện với id được dựng.
- Ngân sách: CSS + JS < 61 440 B (AC-1-18) giữ nguyên. Trang từ vựng ≤ 120 KB sau gzip; vượt thì chia trang.

## Tiêu chí chấp nhận

- **AC-2-1** Có `src/content/vocab-jmdict/<level>.json` cho 5 level. Schema validate từng mục:
  - đủ trường; `entSeq` là số nguyên; `glossEn`, `meaning` không rỗng;
  - ví dụ có furigana theo luật SPEC-1;
  - `source.version` là ngày ISO; `sourceStatus` chỉ nhận `deleted` hoặc không có.
  Lỗi schema làm build hỏng.
- **AC-2-2** Chỉ mục có `review.status = verified`, hash khớp, 2 reviewer khác người soạn, và không `deleted` mới được dựng.
  Mục còn lại bị bỏ qua và build in lý do (test: mục hash lệch, mục chưa duyệt, mục deleted đều không có trên trang).
- **AC-2-3** Số lượng v1 (mục tiêu, Q1): ≥ 60 mục mỗi level (300 mục) và ≥ 10 câu luyện mới mỗi level có `vocabRefs`, không câu nào có `scene.art`.
- **AC-2-4** Ranh giới tập hợp:
  - câu luyện trong `levels/*.json` (stem, lựa chọn, giải thích) không chứa chuỗi con ≥ 12 ký tự trùng với `meaning` hoặc `glossEn` của file BY-SA;
  - so sau khi chuẩn hoá: bỏ furigana `{漢字|かな}` → `漢字`, gộp khoảng trắng, chữ thường;
  - `vocabRefs` chỉ trỏ tới id được dựng theo AC-2-2; id không được dựng thì build hỏng.
- **AC-2-5** Trang `/<level>/tu-vung/` và footer của nó ghi công:
  "Từ vựng dựa trên JMdict của Electronic Dictionary Research and Development Group (EDRDG), CC BY-SA 4.0; đã chọn lọc, gán mức và thêm nghĩa tiếng Việt",
  kèm link trang JMdict và trang giấy phép EDRDG. Trang ghi rõ mức J là ước lượng của dự án.
- **AC-2-6** Trang `/nguon-giay-phep/` có:
  - danh sách nguồn (JMdict phiên bản ngày X; 敬語の指針 chỉ tham khảo);
  - giấy phép từng phần, đường dẫn file;
  - link tới đề mẫu chính thức.
  Footer mọi trang có link tới trang này. Test: trang nguồn không chứa đoạn nào của đề mẫu (chỉ có thẻ `<a>`).
- **AC-2-7** `LICENSE` có khối CC BY-SA 4.0 cho `src/content/vocab-jmdict/`; khối CC BY 4.0 loại trừ thư mục đó.
  `llms-full.txt` có câu ghi công EDRDG + CC BY-SA ngay trước phần từ vựng JMdict.
- **AC-2-8** `scripts/jmdict-sync.mjs`:
  - `--check <file.json>` chạy offline trên file đã tải, báo mục bị xoá, đổi reading hoặc đổi gloss;
  - `--apply` ghi trường mới + `sourceStatus`, làm hash lệch.
  Test dùng fixture nhỏ: mục đổi gloss thì không còn được dựng; mục bị xoá thì có `deleted`.
  Workflow `.github/workflows/jmdict-sync.yml` có cron hằng tháng + `workflow_dispatch`, chỉ dùng `GITHUB_TOKEN`, mở PR khi có thay đổi.
  Build in cảnh báo khi `source.version` cũ hơn 45 ngày.
- **AC-2-9** Build và `npm test` không tải mạng (dùng fixture).
- **AC-2-10** Ngân sách và hiển thị:
  - CSS + JS < 61 440 B;
  - trang từ vựng ≤ 120 KB sau gzip -9;
  - 9 cỡ màn hình của AC-1-17 không tràn ngang;
  - sáng và tối đạt tương phản AA.
- **AC-2-11** Nguồn bắt buộc và nguồn cấm:
  - mọi file `vocab-jmdict/*.json` phải có `source.name = "JMdict"` cùng `url`, `licenseUrl`, `version`;
  - test quét `src/content/**` không có URL hay tên miền của nguồn cấm (mazii, jetro, tatoeba ở v1, và tên miền đề mẫu), trừ link trên trang nguồn;
  - test quét `scripts/` không có URL tải nào ngoài jmdict-simplified và EDRDG.
- **AC-2-12** Trang từ vựng có trong sitemap và `llms-full.txt`; chữ Nhật có `lang="ja"` (tagJa); trang có 1 `h1`, breadcrumb, JSON-LD như trang level.

## Luồng chạy

```mermaid
flowchart TD
  S[_seeds.json chủ đề công sở] --> P[jmdict-pick: hợp seeds + thẻ bus/econ/finc/law/comp, lọc tần suất J4–J2, bỏ trùng]
  J[(jmdict-simplified eng, tools/jmdict gitignore)] --> P
  V[vocab hiện có của level + file JMdict level khác] --> P
  P --> C[Người soạn Opus: chọn từ, gán mức, dịch nghĩa Việt từ glossEn, viết ví dụ]
  C --> R{2 reviewer theo hash}
  R -->|fail| C
  R -->|pass cả 2| M{Mẫu reviewer 3: 10 %, lỗi ≤ 5 %}
  M -->|không đạt| C
  M -->|đạt| B
  Q[Câu luyện mới, không cần hình, vocabRefs] --> R2{2 reviewer theo hash}
  R2 -->|fail| Q
  R2 -->|pass cả 2| M2{Mẫu reviewer 3 câu luyện}
  M2 -->|không đạt| Q
  M2 -->|đạt| B
  B[build] --> F{jmdictBuildable: verified, hash khớp, không deleted?}
  F -->|không| SKIP[Bỏ mục, in lý do; vocabRefs tới mục này làm build hỏng]
  F -->|có| OUT[Dựng /level/tu-vung/ + ghi công + /nguon-giay-phep/ + llms-full]
  B --> AGE{source.version > 45 ngày?} -->|có| WARN[Cảnh báo: kiểm cron jmdict-sync]
  CR[Cron hằng tháng: jmdict-sync --apply] --> D{entSeq đổi hay bị xoá?}
  D -->|có| PR[Ghi trường nguồn mới + jmdict-changes.md, mở PR; hash lệch nên mục mất verified] --> C
  D -->|không| OK[Cập nhật source.version]
```

## Rủi ro
- **Điều kiện cập nhật của EDRDG**: sync tự ghi dữ liệu mới và mở PR, nhưng vẫn cần người merge PR và duyệt lại mục đổi (Q3).
  Nếu PR bị bỏ mặc, mục đổi sẽ không được dựng; không mục nào bị xuất bản theo bản cũ sau khi PR được merge.
- **Cron bị tắt** sau 60 ngày repo không hoạt động: build cảnh báo theo `source.version`.
- **Ranh giới tập hợp/phái sinh**: AC-2-4 chặn bằng test; ngưỡng 12 ký tự có thể báo nhầm cụm cố định, nên reviewer xem từng trường hợp.
- **Nghĩa Việt sai**: không có từ điển Nhật–Việt mở để đối chiếu, nên dựa vào 2 reviewer và mẫu reviewer 3.
- **Mức J là giả định**: BJT không công bố danh sách từ; trang ghi "ước lượng".
- **Dung lượng trang**: 60–100 mục/trang (ước lượng ~1 KB thô/mục) dưới 120 KB gzip; vượt thì chia trang.
- **Tốn token**: 300 mục + 50 câu qua 2 reviewer, ước lượng bằng khoảng 1 bộ đề.
- Đây không phải ý kiến pháp lý; trước khi phát hành phần BY-SA nên đọc lại toàn văn CC BY-SA 4.0.

## Câu hỏi mở
- **Q1** Quy mô v1: 60 mục/level (300 mục) + 10 câu luyện/level (đề xuất), hay lớn hơn (ví dụ 100 mục + 20 câu/level)?
  Ngân hàng câu đã có 30 bộ × 80 câu, nên v1 đề xuất tập trung vào từ vựng.
- **Q2** Bỏ Tatoeba ở v1 (đề xuất), dù người dùng từng liệt kê nó trong các nguồn được phép?
- **Q3** Ai xử lý PR đồng bộ hằng tháng: người dùng merge, còn phiên Claude duyệt lại các mục đổi?
- **Q4** Văn bản nhà nước chỉ dùng làm tài liệu tham khảo cho reviewer ở v1, không đưa nội dung lên trang (đề xuất)?
- **Q5** Câu luyện mới chỉ dùng dạng không cần hình để khỏi chờ giai đoạn tạo hình (đề xuất)?
