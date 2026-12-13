# BJT-Learn

Web tĩnh miễn phí để học và ôn luyện **BJT (ビジネス日本語能力テスト – Business Japanese Proficiency Test)** bằng tiếng Việt,
chia theo level mục tiêu **J4 · J3 · J2 · J1 · J1+**.

Bản chạy thật: <https://taitran12310.github.io/bjt-learn/>

- **Kiến thức BJT có nguồn**: cấu trúc đề 80 câu / 3 phần, thang điểm 0–800 và 6 level, quy định thi CBT, lệ phí, mốc điểm cho
  thủ tục lưu trú. Mọi sự kiện nằm trong [`src/content/facts.json`](src/content/facts.json), kèm nguồn và ngày đối chiếu.
- **5 trang level**: từ vựng có furigana, bài luyện đủ **9 dạng câu chính thức**, giải thích tiếng Việt cho từng lựa chọn.
- **Thi thử 2 chế độ** mô phỏng luật CBT (phần 1–2 không quay lại, phần 3 quay lại được): *Thi nhanh* với đề ngắn, và
  *Thi giờ thật* với toàn bộ ngân hàng câu, đồng hồ từng phần theo tỉ lệ thời lượng đề thật.
- **Lịch sử thi thử** lưu trên máy (tối đa 100 lần), xoá từng lần hoặc xoá hết.
- **Nghe bằng giọng máy** (Web Speech API, `ja-JP`) theo cách đọc furigana đã duyệt; luôn có lời thoại để đọc.
- Lưu sao, kết quả tốt nhất và chuỗi ngày học trên máy (`localStorage`), không cần đăng ký, không có máy chủ hay cookie
  (xem trang *Quyền riêng tư*).
- **Hình riêng của dự án**: icon, icon level (cây lớn dần), hình cảnh câu hỏi với 5 nhân vật anime gốc, banner; không dùng emoji.
- **SEO/GEO**: meta và Open Graph cho từng trang, JSON-LD (WebSite, Course, Quiz, FAQPage, BreadcrumbList, Article),
  `sitemap.xml`, `robots.txt` mở cho bot AI, `llms.txt` và `llms-full.txt`.

> **Lưu ý:** câu hỏi, từ vựng và giải thích do AI soạn và tổng hợp, đã qua 2 lượt kiểm định AI độc lập **nhưng chưa qua giáo viên bản xứ**.
> Đây không phải đề thi chính thức; dự án không liên quan tới 日本漢字能力検定協会. Thấy lỗi? [Báo trên Issues](https://github.com/taitran12310/bjt-learn/issues/new?labels=content).

## Chạy ở máy

Cần Node.js ≥ 20. Dự án **không dùng gói ngoài** (không cần `npm install`).

```bash
npm test
```

```bash
node build.mjs
```

```bash
npx --yes serve dist
```

Lệnh cuối chỉ để xem thử (có thể dùng bất kỳ server tĩnh nào). Muốn build với địa chỉ khác:

```bash
SITE_URL=https://bjt.example.com/ node build.mjs
```

## Cấu trúc

```
build.mjs                 đọc nội dung → kiểm → render → ghi dist/
src/content/              dữ liệu: site.json, facts.json, levels/*.json, mock.json, mock-sets/*.json (bộ đề 80 câu, SPEC-5)
src/lib/                  hàm thuần: schema (kiểm dữ liệu), canonical (hash), html, url, seo, site, render/*
src/assets/               style.css, mock.css, js/core.mjs (logic thuần), js/app.mjs (DOM), js/sets.mjs (bộ đề, tải lười), js/icons.mjs, og.png, favicon.svg
src/assets/img/           ảnh đã chọn: icon/, icon/level/, scene/, hero/
scripts/                  validate, review-export, review-apply, gen-art (tạo hình), og (ảnh chia sẻ), imgtool.py
tools/art/                manifest.json (sha256, model, prompt của từng ảnh), ref/ (ảnh mẫu nhân vật, không xuất bản)
docs/specs/               spec và tiêu chí chấp nhận
docs/research/            nghiên cứu về BJT (có link nguồn)
docs/content-review/      kết quả của 2 reviewer, gắn với hash nội dung
tests/                    node:test cho lib, logic, dữ liệu và dist/
```

## Quy trình nội dung (bắt buộc)

Xem chi tiết ở [`docs/content-guide.md`](docs/content-guide.md).

1. Soạn hoặc sửa mục trong `src/content/levels/<level>.json`, rồi chạy `node scripts/validate.mjs --level <level>`.
2. Chạy `npm run review:export` để tạo hàng đợi kèm hash của từng mục.
3. Hai reviewer độc lập (khác người soạn) ghi kết quả vào `docs/content-review/<reviewer>.json`.
4. Chạy `npm run review:apply`: chỉ mục được **cả hai** đánh `pass` đúng hash hiện tại mới được đánh dấu đã kiểm định.
5. Sửa một chữ thì hash đổi, nên mục đó phải duyệt lại. `node build.mjs` và test đều từ chối mục chưa kiểm định.

Sự kiện về kỳ thi chỉ được thêm vào `facts.json` khi có nguồn (`src`) và ngày đối chiếu (`checked`).

### Bộ đề thi thử 80 câu (SPEC-5)

- Mỗi bộ là `src/content/mock-sets/de-<n>.json` (80 câu, đúng cấu trúc và khung độ khó). Khi đang soạn để `"draft": true`:
  bộ nháp chỉ có trong `node build.mjs --draft`, build thường bỏ qua.
- Kiểm một bộ khi soạn: `node scripts/validate.mjs --set de-1` (nhận khoá hình chờ ảnh).
- Xuất duyệt theo lô 20 câu: `node scripts/review-export.mjs --set de-1 --batch 1`. Câu có hình chưa tạo ảnh được bỏ qua, duyệt khi đã có ảnh.
- `node build.mjs` chỉ dựng `/thi-thu/de-1/` … `/thi-thu/de-3/` khi **đủ 3 bộ và cả 240 câu đã kiểm định**; khi đó `/thi-thu/` bỏ chế độ
  "Thi giờ thật" dùng cả ngân hàng câu. Trước đó `/thi-thu/` giữ nguyên.
- `src/content/mock-sets/de-mau.json` là đề mẫu bản nháp 9 câu để thử máy thi theo bộ (không phát hành).

## Hình ảnh

Mọi hình là ảnh riêng do AI tạo bằng **Cloudflare Workers AI** (tài khoản Free: 10.000 neurons/ngày, reset 0h UTC).
Tạo hình là việc của người làm site, **không chạy khi build hay CI**, và khoá API không bao giờ vào bản build.

1. Sao chép `.env.example` thành `.env` (file này bị `.gitignore` chặn, không commit) rồi điền `CLOUDFLARE_ACCOUNT_ID`
   và `CLOUDFLARE_API_TOKEN` (token mẫu "Workers AI").
2. Tạo nháp vào `tools/art/out/` (bị gitignore), mỗi lệnh mặc định 1 hình:

   ```bash
   node scripts/gen-art.mjs scene meishi
   ```

   Các lệnh khác: `scene a,b,c` (nhiều cảnh), `icon <tên|all>`, `hero home`, `sheet <nhân vật>` (ảnh mẫu),
   `sheet extras` (ảnh mẫu 3 người phụ cùng phong cách, chọn bằng `pick <ảnh> extra-man-ref`). Thêm `--dry` để chỉ in prompt.
   Mỗi câu có một hình cảnh riêng (SPEC-6). Gói Free có 10.000 neurons/ngày: hết hạn mức thì script dừng, in
   `Chưa tạo được: …` (đủ các khoá chưa tạo) kèm lệnh chạy lại; ghi danh sách vào task và chạy lại sau 7h sáng giờ Việt Nam.
   Model mặc định `flux-2-klein-4b` (~80–105 neurons/ảnh); cảnh cần đúng số người dùng
   `--model @cf/black-forest-labs/flux-2-dev --steps 16` (~1.500–2.000 neurons/ảnh).
   Script gọi API bằng `fetch` của Node nên phải chạy ngoài sandbox mạng.
3. Chọn ảnh ưng ý: `node scripts/gen-art.mjs pick tools/art/out/scene/meishi-1.jpg scene-meishi`.
   Script thu nhỏ/nén bằng Pillow (`python3`), chép vào `src/assets/img/` và ghi sha256 + prompt vào `tools/art/manifest.json`.
4. Đổi ảnh cảnh thì hash của các câu dùng cảnh đó đổi theo: 2 reviewer phải duyệt lại câu đó với ảnh mới.
5. Đổi banner hay chữ của ảnh chia sẻ: chạy `node scripts/og.mjs` (cần Chrome) để sinh lại `tools/og.html`,
   `tools/og.sha256` và `src/assets/og.png`.

## Phiên bản

Số phiên bản theo SemVer nằm ở `package.json` (`version`) và hiện ở chân trang; lịch sử ở [`CHANGELOG.md`](CHANGELOG.md).

- **PATCH** (1.0.0 → 1.0.1): sửa lỗi nội dung, lỗi hiển thị, không thêm chức năng.
- **MINOR** (1.0.0 → 1.1.0): thêm chức năng hay nội dung mới mà không phá cái cũ (thêm câu, thêm trang).
- **MAJOR** (1.0.0 → 2.0.0): thay đổi làm hỏng thứ người dùng đang có (đổi địa chỉ trang, đổi cách lưu dữ liệu trên máy).

Mỗi lần phát hành: ghi các thay đổi vào mục `[Unreleased]` của `CHANGELOG.md` (nhóm Added/Changed/Fixed/Removed),
đổi tên mục thành `[X.Y.Z] - YYYY-MM-DD`, rồi sửa `version` trong `package.json` cho khớp. Test kiểm hai chỗ này trùng nhau.

## Triển khai

### GitHub Pages (mặc định)

1. Đẩy code lên nhánh `main` của repo `taitran12310/bjt-learn`.
2. Vào **Settings → Pages**, mục **Build and deployment**, chọn **Source: GitHub Actions**.
3. Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) sẽ chạy test, build với
   `SITE_URL=https://<owner>.github.io/<repo>/` rồi deploy.
   Nếu lần chạy đầu báo 404 vì Pages chưa bật, bật Pages xong thì bấm **Re-run jobs**.
4. Dùng tên miền riêng: tạo biến repo `SITE_URL` (**Settings → Secrets and variables → Actions → Variables**),
   ví dụ `https://bjt.example.com/`, và cấu hình custom domain trong Pages.

### Cloudflare Pages

1. **Workers & Pages → Create → Pages → Connect to Git**, chọn repo này.
2. Build command: `node build.mjs`. Build output directory: `dist`.
3. Thêm biến môi trường `SITE_URL` = địa chỉ trang, ví dụ `https://bjt-learn.pages.dev/`.
   Cần biến này để canonical, sitemap và `llms.txt` đúng tên miền.
4. Biến `NODE_VERSION` = `20` (hoặc mới hơn).

Sau khi deploy, nên gửi `sitemap.xml` lên Google Search Console và Bing Webmaster Tools.

## Nguồn tham khảo chính

- 日本漢字能力検定協会 — BJT: <https://www.kanken.or.jp/bjt/>
- Pearson VUE — BJT: <https://www.pearsonvue.com/jp/ja/bjt.html>
- 出入国在留管理庁 (mốc điểm BJT trong thủ tục lưu trú)

Danh sách đầy đủ nằm ở `facts.json` và `docs/research/`.

## Giấy phép

- Mã nguồn: [MIT](LICENSE).
- Nội dung học tập do dự án soạn (`src/content/`, `docs/`) và hình do AI tạo cho dự án: [CC BY 4.0](LICENSE).
- Tên "BJT", "ビジネス日本語能力テスト" và tài liệu chính thức thuộc về 日本漢字能力検定協会; dự án chỉ dẫn liên kết, không sao chép.
