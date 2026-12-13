# SPEC-4: Song ngữ Việt – Anh (vi/en), làm 2 bước

- Trạng thái: Draft (v5)
- Task: BL-4 (bước 1: BL-4a, bước 2: BL-4b)
- Liên quan: SPEC-1 (web tĩnh BJT-Learn), quy trình kiểm định 2 reviewer (SPEC-1 › Quy trình kiểm định dữ liệu)

## Yêu cầu (lời người dùng)

> cần có change theme (dark, light), change language (vi, en)

> full content là bao gồm những gì?

> Viết spec 2 bước

Bối cảnh: giao diện sáng/tối đã làm ở SPEC-1 v14. Người dùng hỏi "full content" gồm những gì; trả lời gồm 5 nhóm (nội dung học, thông tin kỳ thi,
trang tĩnh, SEO/GEO tiếng Anh, giao diện) và đề xuất làm 2 bước: **bước 1** hạ tầng đa ngôn ngữ + giao diện + trang tĩnh + thông tin kỳ thi,
**bước 2** dịch câu hỏi và từ vựng theo từng level, mỗi đợt qua 2 reviewer. Người dùng chọn viết spec theo 2 bước đó.

## Phạm vi

Thêm bản tiếng Anh cho toàn bộ trang, giữ bản tiếng Việt là bản chính. Phần tiếng Nhật (câu hỏi, lựa chọn, lời thoại, furigana, ví dụ) **không đổi**:
chỉ phần đang viết bằng tiếng Việt được dịch sang tiếng Anh.

### Bước 1 — hạ tầng, giao diện, trang tĩnh, thông tin kỳ thi (BL-4a)

1. **Đường dẫn**: tiếng Việt giữ nguyên ở gốc (`/`, `/j2/`, … — không đổi URL đã có, không làm hỏng SEO cũ); tiếng Anh ở `/en/…`
   (`/en/`, `/en/what-is-bjt/`, `/en/strategy/`, `/en/j4/` … `/en/j1-plus/`, `/en/mock-test/`, `/en/history/`, `/en/privacy/`).
   Mỗi trang có cặp trang tương ứng ở ngôn ngữ kia (bảng ánh xạ một chỗ trong mã, có test). GitHub Pages chỉ phục vụ một trang 404 ở gốc,
   nên `/404.html` là **một trang song ngữ** (khối tiếng Việt và khối `lang="en"`), không có `/en/404.html`; trang 404 **không có nút đổi ngôn ngữ**
   (mỗi khối có liên kết về trang chủ ngôn ngữ của nó: `/` và `/en/`).
2. **Nút đổi ngôn ngữ** trên header, cạnh nút giao diện: là **liên kết** (không phải JS) tới đúng trang tương ứng ở ngôn ngữ kia, hiện mã ngôn ngữ đích
   ("EN" trên trang Việt, "VI" trên trang Anh), cao ≥ 44 px, `hreflang` + `lang` trên liên kết (liên kết là phần tử `lang` của ngôn ngữ đích),
   `aria-label` "English version" / "Bản tiếng Việt", chú thích khi rê chuột
   như nút giao diện. Không tự chuyển trang theo ngôn ngữ trình duyệt (tránh khoá người dùng và bot vào một bản); không lưu lựa chọn (không thêm khoá `localStorage`).
   Header điện thoại vẫn trong giới hạn AC-1-30 (≤ 120 px dọc, ≤ 72 px xoay ngang).
3. **Chuỗi giao diện**: mọi chữ cố định trong mã render (`src/lib/render/*`, `seo.mjs`, `site.mjs` — tiêu đề, mô tả, breadcrumb —, `art.mjs`) và trong JS trình duyệt
   (`app.mjs`, `core.mjs` — vd thời lượng "… phút … giây" —, `player.mjs` — nhãn, chú thích nút trình phát —, `icons.mjs`, `infographic.mjs`)
   chuyển vào từ điển `src/i18n/vi.json` và `src/i18n/en.json` (cùng bộ khoá). Mã render nhận `ctx.lang` và lấy chữ bằng `t(key)`. JS trình duyệt nhận chuỗi
   của ngôn ngữ trang qua một khối `<script type="application/json" id="i18n">` trong trang (chỉ chuỗi JS cần, chỉ một ngôn ngữ, không tăng ngân sách CSS + JS của AC-1-18).
   Khoá dùng cho **chữ nội dung trang tĩnh** (đoạn văn, tiêu đề mục, mô tả trang) có tiền tố `page.`; khoá còn lại là chữ giao diện ngắn (nhãn nút, thông báo).
   Ngày giờ ở lịch sử định dạng theo `vi-VN` / `en-GB`. Chữ của `src/content/site.json` (khẩu hiệu, mô tả, miễn trừ) có bản tiếng Anh ở
   `src/content/en/site.json` cùng khoá.
4. **Trang tĩnh** dịch sang tiếng Anh: trang chủ (banner "BJT Practice", giới thiệu, thẻ level, infographic, FAQ), BJT là gì, chiến lược, thi thử (hướng dẫn,
   ghi chú thời gian), lịch sử, quyền riêng tư & miễn trừ (cùng nội dung pháp lý: không lưu máy chủ, AI soạn, không liên quan 日本漢字能力検定協会), 404,
   phần đầu trang level (tiêu đề, mô tả, trọng tâm học — trường `title`, `metaDescription`, `intro`, `focus` của level), nhãn chặng cây, biểu đồ, thẻ con, alt ảnh.
5. **Thông tin kỳ thi**: chữ tiếng Anh của sự kiện và 7 câu FAQ ở `src/content/en/facts.json`, **chỉ gồm các trường chữ** của `facts.json` theo cùng đường dẫn khoá
   (**trường chữ** = mọi giá trị chuỗi tiếng Việt, **trừ** khoá `ja` (tiếng Nhật, không đổi), `id`, `chart`, `src`, `checked`, `url`,
   các trường của `sources` **trừ** `sources.<k>.title` khi tiêu đề là chữ tiếng Việt (vd "Blog thí sinh đạt J1+…", "Diễn đàn WaniKani — …"; tiêu đề tiếng Nhật/Anh
   của trang nguồn giữ nguyên), và giá trị không phải chuỗi; khoá giữ nguyên tên kể cả khi tên là `vi`, vd `parts.0.vi` chứa chữ tiếng Anh)
   (mảng như `faq`, phí cùng độ dài và thứ tự); trường không phải chữ (số, `src`, ngày kiểm) **không lặp lại** mà lấy từ `facts.json`; test kiểm tập đường dẫn
   trường chữ hai bên trùng nhau. `en/site.json` cũng vậy (chỉ khẩu hiệu, mô tả, miễn trừ; `name`, URL, repo, ngày lấy từ `site.json`). Chữ tiếng Việt trong `facts.json` có số nằm trong câu ("8.000 yên", "từ 0 đến 800", "khoảng 45 phút") nên bản Anh **cũng chứa số**;
   test rút mọi số ở hai bản và so sau khi chuẩn hoá (dấu ngăn nghìn 8.000/8,000, ngày, tiền tệ) — số phải trùng. Nguồn (`src`) và ngày kiểm giữ nguyên, không có bản riêng.
   Chữ tiếng Anh này và chữ trang tĩnh là dữ liệu sự thật nên **cũng qua 2 reviewer AI độc lập** như bản dịch bước 2 (đối chiếu nguồn chính thức tiếng Anh/Nhật),
   ghi ở `docs/content-review/<reviewer>-en.json`; chưa qua 2 reviewer thì không phát hành bước 1. **Đơn vị duyệt**: mỗi đường dẫn trường chữ là một mục,
   id `en-facts:<đường dẫn>` (vd `en-facts:faq.3.a`, `en-facts:sources.wanikani.title`), `en-site:<khoá>`, `en-i18n:<khoá>` cho mọi khoá `page.*` trong `en.json` (chữ giao diện ngắn ngoài `page.*` do gate code duyệt), `en-page:<level>.<trường>` cho phần đầu trang level;
   hash = sha256 JSON chuẩn hoá của `{ id, text, vi }` (gồm chữ tiếng Việt tương ứng, nên sửa bản Việt cũng làm bản duyệt tiếng Anh mất hiệu lực).
   Sửa chữ làm hash đổi thì duyệt cũ mất hiệu lực và **build bản thật dừng** tới khi 2 reviewer duyệt lại (như AC-1-6).
6. **Nội dung học ở bước 1**: trang level, thi thử bản Anh hiển thị câu hỏi tiếng Nhật như bản Việt; phần giải thích, nghĩa từ, mô tả cảnh **chưa dịch thì hiện
   tiếng Việt** trong khối `lang="vi"` kèm ghi chú "Explanation available in Vietnamese only (English translation in progress)". Trang level bản Anh
   và trang thi thử bản Anh có `noindex` và không vào sitemap **cho tới khi mọi mục trang đó dùng đã có bản dịch hợp lệ** (trang level: mọi mục của level;
   thi thử: mọi câu trong đề) — tránh đưa trang nửa Việt nửa Anh lên kết quả tìm kiếm.
7. **SEO/GEO**: cặp trang mà **cả hai bản đều được index** thì mỗi bản có `<link rel="alternate" hreflang="vi">`, `hreflang="en"`, `hreflang="x-default"`
   (= bản Việt) trỏ tới cả hai; cặp có bản Anh đang `noindex` thì **không** khai hreflang ở cả hai bản (không trỏ hreflang tới trang noindex); canonical
   của từng bản trỏ chính nó; `html lang="en"`; JSON-LD trang/FAQ tiếng Anh có `inLanguage: "en"`
   (JSON-LD `Quiz` vẫn `inLanguage: "ja"` vì câu hỏi là tiếng Nhật); `og:locale` `vi_VN` / `en_US` + `og:locale:alternate`; ảnh chia sẻ
   tiếng Anh `og-en.png` (chữ "BJT Practice", sinh và kiểm như `og.png`); sitemap có cả hai bản (trừ trang `noindex`) và `xhtml:link` hreflang chỉ cho cặp cả hai được index;
   `llms.txt` liệt kê bản Việt và **chỉ các trang tiếng Anh đang được index** (trang `/en/` còn `noindex` không đưa vào); thêm `en/llms-full.txt` (kiến thức tiếng Anh có nguồn).
8. **Chân trang, miễn trừ** bản Anh: "Content written by AI…" cùng ý với bản Việt (AC-1-21), phiên bản, changelog, báo lỗi.

### Bước 2 — dịch câu hỏi và từ vựng theo level (BL-4b)

1. **Bản dịch là bản ghi riêng**, không sửa mục tiếng Việt đã duyệt: `src/content/en/levels/<level>.json` gồm các bản ghi
   `{ id, source: "<hash mục gốc>", meaning?, example?, scene?, explanation?, author, review }` theo `id` của mục gốc:
   - từ vựng: `meaning` (nghĩa tiếng Anh), `example` (dịch câu ví dụ);
   - câu hỏi: `scene` (mô tả cảnh, nếu có), `explanation.correct`, `explanation.options[4]`.
   `source` = `itemHash` của mục gốc theo SPEC-1 (`canonical.mjs`, đã gồm sha256 ảnh cảnh), nên đổi chữ **hoặc đổi ảnh** của mục gốc đều làm bản dịch lỗi thời.
   Hash bản dịch = sha256 JSON chuẩn hoá của bản ghi bỏ `review` (đã gồm `source`). Vì vậy **duyệt tiếng Việt cũ vẫn giữ nguyên hiệu lực**; chỉ bản dịch cần duyệt.
2. **Bản dịch lỗi thời**: nếu mục gốc đổi (hash gốc ≠ `source`), bản dịch coi như chưa có: build hiện bản Việt + ghi chú như bước 1 và in cảnh báo;
   test báo danh sách bản dịch lỗi thời. Không bao giờ xuất bản bản dịch không khớp mục gốc.
3. **Kiểm định**: mỗi bản dịch qua **2 reviewer AI độc lập** (khác người dịch, không thấy kết quả của nhau), ghi ở `docs/content-review/<reviewer>-en.json`
   cùng định dạng SPEC-1. Reviewer kiểm: nghĩa tiếng Anh đúng với tiếng Nhật (không chỉ đúng với bản Việt), giải thích vẫn khớp đáp án đúng và từng phương án sai,
   thuật ngữ BJT/kính ngữ dịch nhất quán (bảng thuật ngữ `docs/i18n/glossary.md`: 尊敬語 = honorific language, 謙譲語 = humble language, ウチ/ソト = in-group/out-group…),
   mô tả cảnh khớp ảnh thật. Chỉ bản dịch được **cả hai** cho qua mới xuất bản; `fail`/`unclear` phải sửa rồi duyệt lại.
4. **Theo đợt level**: J4 → J3 → J2 → J1 → J1+ (mỗi level ~25 mục: 14 từ + 11 câu). Xong một level (mọi mục của level có bản dịch đã duyệt, không lỗi thời)
   thì trang `/en/<level>/` bỏ `noindex`, vào sitemap, có hreflang hai chiều, bỏ ghi chú "Vietnamese only". Thi thử bản Anh dùng bản dịch của từng câu nếu có,
   và chỉ được index khi mọi câu trong đề đã dịch. Mục tiếng Việt chưa duyệt (chưa có `review` hợp lệ) phải duyệt xong theo SPEC-1 trước khi dịch đợt chứa nó.
5. Sau đợt cuối: mọi 125 mục có bản dịch đã duyệt; `en/llms-full.txt` có thêm phần từ vựng và câu luyện tiếng Anh.

### Ngoài phạm vi

Ngôn ngữ thứ ba; dịch phần tiếng Nhật; bản Anh của `manifest.webmanifest` (dùng chung bản tiếng Việt); tự chuyển ngôn ngữ theo trình duyệt hay theo IP; lưu lựa chọn ngôn ngữ; bản Anh của ảnh cảnh (ảnh không có chữ nên dùng chung);
giọng đọc tiếng Anh; tên miền riêng cho bản Anh; dịch `CHANGELOG.md`, README, spec.

## Thiết kế

```
src/i18n/vi.json, en.json          từ điển chuỗi giao diện (cùng khoá); t(lang, key, vars)
src/i18n/routes.mjs                bảng ánh xạ trang vi ↔ en (đường dẫn, khoá tiêu đề)
src/content/en/facts.json          chỉ các trường chữ của facts.json (cùng đường dẫn), số trong chữ trùng bản Việt
src/content/en/site.json           chỉ khẩu hiệu, mô tả, miễn trừ tiếng Anh (cùng đường dẫn site.json)
src/content/en/levels/<lv>.json    bước 1: page{title, metaDescription, intro, focus}; bước 2: items[] bản dịch có review
docs/content-review/<r>-en.json    kết quả 2 reviewer cho bản dịch
docs/i18n/glossary.md              bảng thuật ngữ dịch
src/lib/i18n.mjs                   (thuần, có test) t(), chọn nội dung theo ngôn ngữ, phát hiện bản dịch lỗi thời, trạng thái dịch từng level
build.mjs                          render mỗi trang 2 lần (vi ở gốc, en ở /en/)
```

- Không thêm gói npm. Logic chọn nội dung (bản dịch hợp lệ hay quay về tiếng Việt) là hàm thuần trong `src/lib/i18n.mjs`, render chỉ gọi hàm này.
- `schema.mjs` kiểm thêm: từ điển hai ngôn ngữ cùng khoá, không chuỗi rỗng; bản dịch đúng `id` có thật, đủ trường theo loại mục (4 giải thích lựa chọn…),
  `author`/`review` như SPEC-1.
- Build bản thật **dừng** nếu: từ điển thiếu khoá, trang tĩnh thiếu chữ tiếng Anh, bản dịch có `review` sai/thiếu. Bản dịch chưa có hoặc lỗi thời **không** làm dừng
  build (hiện bản Việt + ghi chú) để bước 1 phát hành được trước bước 2.

## Tiêu chí chấp nhận

### Bước 1 (BL-4a)
- **AC-4-1** Build tạo đủ trang tiếng Anh dưới `/en/` tương ứng mọi trang tiếng Việt trừ 404 (bảng ánh xạ); `/404.html` song ngữ; URL tiếng Việt cũ không đổi
  (test so danh sách trang trước/sau); HTML tiếng Việt trước/sau (trừ `/404.html` đã thành song ngữ) chỉ khác ở: khối hreflang, `og:locale:alternate`,
  nút đổi ngôn ngữ và khối chuỗi i18n (test so sau khi bỏ đúng các phần đó; `inLanguage` của JSON-LD tiếng Việt vẫn là `vi`, không được đổi).
- **AC-4-2** Nút đổi ngôn ngữ trên header mọi trang (trừ `/404.html` song ngữ: không có nút, hai khối có liên kết về `/` và `/en/`) là liên kết tới đúng trang tương ứng (test đi qua mọi cặp, hai chiều), có `hreflang`, `lang`, `aria-label`, ≥ 44 px,
  chú thích khi rê chuột/focus; không có script tự chuyển ngôn ngữ; không thêm khoá `localStorage`. Header vẫn đạt AC-1-30 ở 9 cỡ (kiểm trên trình duyệt).
- **AC-4-3** Không còn chữ giao diện gõ cứng: test quét `src/lib/render/*.mjs`, `seo.mjs`, `site.mjs`, `art.mjs`, `app.mjs`, `core.mjs`, `player.mjs`, `icons.mjs`, `infographic.mjs` không có chữ tiếng Việt
  (ký tự có dấu tiếng Việt) ngoài chú thích mã (thông báo lỗi cho người làm site trong các file này cũng chuyển sang tiếng Anh hoặc vào từ điển); `vi.json` và `en.json` cùng bộ khoá, không giá trị rỗng; trang tiếng Anh không chứa chữ tiếng Việt trong nút chữ (text node) và thuộc tính `alt`/`aria-label`/`title`/`content`, trừ bên trong phần tử `lang="vi"`
  (khối "Vietnamese only" có ghi chú, và nút đổi ngôn ngữ — liên kết `lang="vi"` có `aria-label` "Bản tiếng Việt"); test quét HTML `dist/en/` kể cả JSON-LD;
  chữ tạo lúc chạy (trình phát, đồng hồ, kết quả thi thử, lịch sử) kiểm trên trình duyệt ở `/en/`: không có chữ tiếng Việt ngoài khối `lang="vi"`.
- **AC-4-4** Thông tin kỳ thi bản Anh: tập đường dẫn của `en/facts.json` (và `en/site.json`) đúng bằng tập đường dẫn **trường chữ** của `facts.json` (`site.json`) theo định nghĩa ở mục 5
  (mảng cùng độ dài/thứ tự; không có khoá `ja`, `src`, `url`, `id`, `chart`, `checked`; trong `sources` chỉ có `<k>.title` của các tiêu đề tiếng Việt); số trong từng chuỗi tiếng Anh trùng số
  trong chuỗi tiếng Việt tương ứng sau chuẩn hoá (test rút số hai bên); trang `/en/` hiện nguồn (`src`) như bản Việt; không thêm điều chưa xác minh (như AC-1-4);
  mọi mục duyệt `en-facts:*`, `en-site:*`, `en-i18n:*`, `en-page:*` có 2 reviewer AI độc lập cùng `pass` với hash khớp ở `docs/content-review/*-en.json`
  (test tính lại hash từng mục; sửa chữ mà chưa duyệt lại thì test và build bản thật báo lỗi).
- **AC-4-5** SEO/GEO: cặp trang cả hai đều index có đủ 3 `hreflang` (vi, en, x-default) ở cả hai bản, trỏ đúng cặp (test hai chiều); không `hreflang` nào trỏ tới
  trang `noindex`; canonical tự trỏ, `html lang` đúng, `og:locale` + `og:locale:alternate`,
  JSON-LD có `inLanguage` đúng và vẫn đạt AC-1-13; `og-en.png` 1200×630 có test như `og.png`; sitemap có `xhtml:link` hreflang cho mọi cặp mà cả hai bản đều được index, không `xhtml:link` nào tới trang `noindex`;
  trang level và thi thử `/en/` chưa dịch xong có `noindex` và không trong sitemap; `llms.txt` liệt kê bản Việt và chỉ trang `/en/` đang được index; JSON-LD `Quiz` vẫn `inLanguage` `ja`; `en/llms-full.txt` tồn tại, có nguồn.
- **AC-4-6** Trang level/thi thử bản Anh: phần chưa dịch hiện tiếng Việt trong khối `lang="vi"` kèm ghi chú; câu hỏi, đáp án, furigana, nghe, chấm điểm, lịch sử
  chạy như bản Việt (lịch sử dùng chung `bjt-learn:mock-history`, nhãn chế độ hiện theo ngôn ngữ trang); ngày giờ theo `en-GB`.
- **AC-4-7** Mọi AC của SPEC-1 vẫn đạt trên bản Việt; trên bản Anh cũng đạt, **trừ phần ngôn ngữ** được thay bằng AC-4-3/4-5/4-6 (`html lang="vi"` của AC-1-12,
  "giải thích tiếng Việt" của AC-1-3, chữ miễn trừ tiếng Việt của AC-1-21 — bản Anh có miễn trừ cùng ý bằng tiếng Anh): 1 `h1`, không emoji, ảnh có kích thước,
  không tràn ngang, tương phản sáng/tối, header dính, trình phát lời thoại; ngân sách CSS + JS < 60 KB mỗi trang.

### Bước 2 (BL-4b)
- **AC-4-8** Bản dịch ở `src/content/en/levels/*.json` đúng cấu trúc theo loại mục, `id` trỏ mục có thật, `source` = hash hiện tại của mục gốc; mục tiếng Việt
  chỉ được sửa khi qua quy trình SPEC-1 (2 reviewer duyệt lại): test so 125 mục gốc với ảnh chụp hash lưu ở `docs/i18n/baseline-hashes.json` (tạo khi bắt đầu bước 2) — mục nào đổi hash thì phải có `review` mới hợp lệ
  (AC-1-6) và bản dịch của nó bị coi là lỗi thời cho tới khi dịch + duyệt lại.
- **AC-4-9** Mỗi bản dịch xuất bản có 2 reviewer khác nhau, khác người dịch, cả hai `pass` với hash khớp, ghi ở `docs/content-review/*-en.json`; bản dịch
  `fail`/`unclear`/lỗi thời/thiếu duyệt không xuất bản (hiện bản Việt + ghi chú) — test đối chiếu dữ liệu với báo cáo như AC-1-6.
- **AC-4-10** Bảng thuật ngữ `docs/i18n/glossary.md` (dạng bảng: thuật ngữ tiếng Nhật | tiếng Việt | tiếng Anh đã chốt) có các thuật ngữ BJT/kính ngữ chính;
  test: với mỗi dòng, nếu thuật ngữ tiếng Nhật có trong mục gốc (câu hỏi, lựa chọn, lời thoại, ví dụ) hoặc chữ tiếng Việt của dòng có trong giải thích tiếng Việt,
  thì phần giải thích/nghĩa tiếng Anh của bản dịch phải chứa cách dịch tiếng Anh đã chốt (không phân biệt hoa thường).
- **AC-4-11** Một level được coi là "đã dịch" khi mọi mục của level có bản dịch hợp lệ; khi đó trang `/en/<level>/` không còn `noindex`, có trong sitemap và hreflang
  hai chiều, không còn khối "Vietnamese only"; thi thử `/en/` index khi mọi câu trong đề đã dịch (test tính trạng thái bằng hàm thuần và so với HTML).
- **AC-4-12** Hết bước 2: cả 5 level và thi thử "đã dịch"; `en/llms-full.txt` có từ vựng và câu luyện tiếng Anh; `docs/content-review/README.md` có bảng mỗi đợt:
  level, số bản dịch, số `pass` lượt đầu, số phải sửa, số lỗi thời đã dịch lại, ngày (test kiểm có đủ 5 dòng level với số khớp dữ liệu).

### Cách kiểm chứng
- `node --test`: AC-4-1, 4-3, 4-4 (số liệu), 4-5, 4-6 (HTML), 4-8 → 4-11; chạy lại bộ test SPEC-1 cho cả `dist/` và `dist/en/` (AC-4-7).
- Trình duyệt thật: AC-4-2 (bấm đổi ngôn ngữ qua mọi loại trang, header 9 cỡ), AC-4-6 (làm bài, thi thử, lịch sử ở `/en/`), AC-4-7 (tràn ngang, tương phản,
  console), ảnh chụp trang chủ/level bản Anh ở cả hai giao diện.
- Reviewer: bước 1, chữ tiếng Anh của trang tĩnh, `en/facts.json`, `en/site.json` qua 2 reviewer AI độc lập (đối chiếu nguồn chính thức) rồi gate code; bước 2 mỗi đợt level là một lượt 2 reviewer + gate test.

## Luồng chạy

```mermaid
flowchart TD
  subgraph S1["Bước 1 — BL-4a"]
    DICT[src/i18n/vi.json + en.json<br/>cùng bộ khoá] --> R
    EF[en/facts.json + en/site.json<br/>số trùng bản Việt, 2 reviewer] --> R
    PG[en/levels/*.json: page<br/>tiêu đề, mô tả, trọng tâm] --> R
  end
  subgraph S2["Bước 2 — BL-4b, từng level J4→J1+"]
    TR[Dịch từ vựng + câu hỏi<br/>bản ghi riêng, source = hash mục gốc] --> RV{2 reviewer AI độc lập<br/>cả hai pass?}
    RV -->|fail / unclear| TR
    RV -->|pass, ghi *-en.json| EL[en/levels/*.json: items]
  end
  EL --> SEL
  VI[levels/*.json tiếng Việt đã duyệt<br/>không sửa] --> SEL{i18n.mjs: bản dịch hợp lệ?<br/>có review, source = itemHash}
  SEL -->|có| EN_TXT[Giải thích tiếng Anh]
  SEL -->|chưa có / lỗi thời| FB[Khối lang=vi + ghi chú<br/>Vietnamese only; build cảnh báo]
  EN_TXT --> R
  FB --> R
  R[render mỗi trang 2 lần<br/>ctx.lang] --> VIP[dist/ tiếng Việt<br/>URL cũ giữ nguyên]
  R --> ENP[dist/en/ tiếng Anh]
  ENP --> IDX{Mọi mục trang dùng<br/>đã dịch?}
  IDX -->|chưa| NOI[noindex, ngoài sitemap<br/>không hreflang cặp này]
  IDX -->|rồi| SM[sitemap + hreflang hai chiều]
  VIP --> SM
  SM --> BOT[Google / bot AI<br/>llms.txt, en/llms-full.txt]
  subgraph Browser["Trình duyệt"]
    U[Trang bất kỳ] -->|bấm EN / VI| PAIR[Trang tương ứng ngôn ngữ kia]
    U --> JS[app.mjs đọc chuỗi từ khối JSON i18n của trang]
  end
  VIP --> U
  ENP --> U
```

## Rủi ro

- **Dịch sai nghĩa giải thích** (nghiêm trọng nhất, như SPEC-1): bản dịch qua 2 reviewer, đối chiếu với tiếng Nhật chứ không chỉ với bản Việt; bảng thuật ngữ; bản dịch
  lỗi thời tự quay về bản Việt.
- Trang nửa Việt nửa Anh ở bước 1 có thể làm người đọc tiếng Anh khó chịu: ghi chú rõ, `noindex` để không lên tìm kiếm tới khi dịch xong.
- Khối lượng: 125 bản dịch × 2 reviewer; chia đợt theo level để kiểm soát và phát hành dần.
- Header điện thoại thêm một nút: phải giữ ≤ 120 px (AC-1-30); có thể phải thu gọn nút furigana trên màn rất hẹp.
- Thay đổi lớn ở mã render (chuyển chữ vào từ điển) dễ làm vỡ trang Việt: AC-4-1 so danh sách trang và AC-4-7 chạy lại toàn bộ test SPEC-1; ảnh chụp trước/sau.
- `hreflang` sai cặp làm Google gộp nhầm trang: test hai chiều mọi cặp.
- Kích thước HTML tăng do khối chuỗi i18n: chỉ chuỗi JS cần, một ngôn ngữ (~2 KB).
- Chữ tiếng Anh của thông tin kỳ thi sai nghĩa: 2 reviewer đối chiếu nguồn chính thức tiếng Anh/Nhật; test số trùng bản Việt.
- Phụ thuộc SPEC-1: các mục SPEC-1 chưa có `review` hợp lệ (đang chờ duyệt lại) phải duyệt xong trước bước 2 của level chứa chúng, vì bản dịch trỏ hash mục gốc.

## Câu hỏi mở

- Tên tiếng Anh của trang và tiêu đề banner: đề xuất "BJT Practice" (banner), slug `/en/what-is-bjt/`, `/en/strategy/`, `/en/mock-test/`, `/en/history/`, `/en/privacy/`.
- Thứ tự dịch bước 2: đề xuất J4 → J1+ (dễ → khó); người dùng có thể đổi.
- Có cần người bản xứ tiếng Anh xem lại trước khi quảng bá bản Anh không (giống khuyến nghị giáo viên bản xứ ở SPEC-1)?
