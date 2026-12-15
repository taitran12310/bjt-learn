// Build site tĩnh: kiểm dữ liệu → render → ghi dist/. Dừng nếu dữ liệu sai hoặc chưa kiểm định.
//   node build.mjs                    dùng site.defaultSiteUrl
//   SITE_URL=https://bjt.example/ node build.mjs
//   OUT_DIR=/tmp/x node build.mjs     ghi ra thư mục khác (dùng trong test)
//   node build.mjs --draft            cho phép mục chưa kiểm định, khoá chờ ảnh, bộ đề nháp (chỉ để xem thử ở máy, không deploy)
// Bộ đề thi thử (SPEC-5): build thường chỉ dựng /thi-thu/de-1..3/ khi đủ 3 bộ và cả 240 câu đã kiểm định; bản nháp dựng mọi bộ có.
import { rmSync, mkdirSync, writeFileSync, cpSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './scripts/lib/load.mjs';
import { validateContent, releasableSets } from './src/lib/schema.mjs';
import { sceneShas } from './src/lib/art.mjs';
import { buildSite } from './src/lib/site.mjs';
import { minifyCss, minifyJs } from './src/lib/minify.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const draft = process.argv.includes('--draft');
const content = loadContent(root);

const errors = validateContent(content, { requireReview: !draft, draft, pendingScenes: content.pendingScenes });
if (errors.length) {
  console.error(`✗ Build dừng: ${errors.length} lỗi dữ liệu\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}

const out = process.env.OUT_DIR || join(root, 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const release = releasableSets(content.sets, { draft, reports: content.reports, shas: sceneShas(content.images, content.sceneFiles), samples: content.scale?.samples });
if (!draft && release.reasons.length && content.sets.some((st) => st.draft !== true)) {
  console.log(`- Chưa dựng trang bộ đề: ${release.reasons.join('; ')}`);
}
const files = buildSite({ ...content, sets: release.sets }, { siteUrl: process.env.SITE_URL });
for (const f of files) {
  const target = join(out, f.path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, f.content);
}
cpSync(join(root, 'src', 'assets'), join(out, 'assets'), { recursive: true });
// Thu gọn CSS/JS đã chép (AC-1-18: tổng CSS + JS mỗi trang < 60 KB).
for (const f of readdirSync(join(out, 'assets')).filter((x) => x.endsWith('.css'))) {
  const p = join(out, 'assets', f);
  writeFileSync(p, minifyCss(readFileSync(p, 'utf8')));
}
for (const f of readdirSync(join(out, 'assets', 'js')).filter((x) => x.endsWith('.mjs'))) {
  const p = join(out, 'assets', 'js', f);
  writeFileSync(p, minifyJs(readFileSync(p, 'utf8')));
}
console.log(`✓ Đã build ${files.length} file vào dist/${draft ? ' (BẢN NHÁP — không deploy)' : ''}`);
