// Build thật vào thư mục tạm rồi kiểm dist/ (AC-1-11 → AC-1-16, AC-1-18, AC-1-21).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, statSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SUB = 'https://example.github.io/bjt-learn/';
const ROOT_URL = 'https://bjt.example.org/';
const PAGES = ['index.html', 'bjt-la-gi/index.html', 'chien-luoc/index.html', 'thi-thu/index.html',
  'j4/index.html', 'j3/index.html', 'j2/index.html', 'j1/index.html', 'j1-plus/index.html', 'quyen-rieng-tu/index.html',
  'hoi-thoai/index.html'];
const NOINDEX = ['lich-su/index.html'];
// Lệnh build; tests/.draft-build.test.mjs thay thành ['build.mjs', '--draft'] (sed) để chạy cùng test ở chế độ nháp.
const BUILD_ARGS = ['build.mjs', '--draft'];
const DRAFT = BUILD_ARGS.includes('--draft');
let dir;
let dirRoot;

function build(siteUrl) {
  const out = mkdtempSync(join(tmpdir(), 'bjt-dist-'));
  execFileSync(process.execPath, BUILD_ARGS, { cwd: root, env: { ...process.env, SITE_URL: siteUrl, OUT_DIR: out }, stdio: 'pipe' });
  return out;
}
const read = (d, p) => readFileSync(join(d, p), 'utf8');
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
/** Bỏ thẻ <span lang="ja"> mà tagJa gắn quanh chữ Nhật (SPEC-21), giữ nguyên chữ, để so chuỗi như trước. */
const noJa = (html) => html.replace(/<span lang="ja">([^<]*)<\/span>/g, '$1');
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<rt>[\s\S]*?<\/rt>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');

before(() => {
  dir = build(SUB);
  dirRoot = build(ROOT_URL);
});
after(() => {
  rmSync(dir, { recursive: true, force: true });
  rmSync(dirRoot, { recursive: true, force: true });
});

test('build tạo đủ trang và file SEO/GEO, không cần gói ngoài (AC-1-11)', () => {
  for (const p of [...PAGES, ...NOINDEX, '404.html', 'sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt', 'manifest.webmanifest',
    'assets/style.css', 'assets/js/app.mjs', 'assets/js/core.mjs', 'assets/js/icons.mjs', 'assets/og.png', 'assets/favicon.svg']) {
    assert.ok(existsSync(join(dir, p)), p);
  }
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.ok(!pkg.dependencies && !pkg.devDependencies);
});

test('câu hỏi, đáp án, giải thích và lời thoại có sẵn trong HTML (AC-1-8, AC-1-11)', () => {
  const html = read(dir, 'j4/index.html');
  assert.ok((html.match(/class="q-card"/g) || []).length >= 9);
  assert.ok(html.includes('Đáp án &amp; giải thích'));
  assert.ok(html.includes('class="transcript"'));
  assert.ok(html.includes('<ruby>'));
  assert.ok(!/\{[^{}|<>]+\|[^{}|<>]+\}/.test(html), 'không còn cú pháp furigana thô');
});

test('mỗi trang: title/description riêng, canonical tuyệt đối, lang vi, OG/Twitter, 1 h1 (AC-1-12)', () => {
  const titles = new Set();
  const descs = new Set();
  for (const p of PAGES) {
    const html = read(dir, p);
    assert.match(html, /<html lang="vi">/, p); // SPEC-16: bỏ lớp snap-home (không còn cuộn bắt dính)
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    const desc = html.match(/<meta name="description" content="([^"]+)"/)[1];
    titles.add(title);
    descs.add(desc);
    const page = p.replace(/index\.html$/, '');
    assert.ok(html.includes(`<link rel="canonical" href="${SUB}${page}">`), p);
    assert.ok(html.includes(`<meta property="og:image" content="${SUB}assets/og.png">`), p);
    assert.ok(html.includes('twitter:card'), p);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, p);
    assert.match(html, /class="lead answer"/, `${p}: đoạn trả lời trực tiếp`);
  }
  assert.equal(titles.size, PAGES.length);
  assert.equal(descs.size, PAGES.length);
  const png = readFileSync(join(dir, 'assets/og.png'));
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
});

test('JSON-LD đúng loại cho từng trang, FAQ trùng nội dung hiển thị (AC-1-13)', () => {
  const types = (p) => jsonLd(read(dir, p)).map((d) => d['@type']);
  for (const p of PAGES) for (const d of jsonLd(read(dir, p))) assert.equal(d['@context'], 'https://schema.org', p);
  assert.ok(types('index.html').includes('WebSite'));
  assert.ok(types('index.html').includes('FAQPage'));
  for (const id of ['j4', 'j3', 'j2', 'j1', 'j1-plus']) {
    const ld = jsonLd(read(dir, `${id}/index.html`));
    const course = ld.find((d) => d['@type'] === 'Course');
    for (const k of ['name', 'description', 'provider']) assert.ok(course[k], `${id} Course.${k}`);
    const quiz = ld.find((d) => d['@type'] === 'Quiz');
    assert.ok(quiz.hasPart.length >= 9);
    for (const q of quiz.hasPart) assert.ok(q.acceptedAnswer.text && q.name, id);
    assert.ok(ld.some((d) => d['@type'] === 'BreadcrumbList'), id);
  }
  assert.ok(types('thi-thu/index.html').includes('Quiz'));
  // FAQ trong JSON-LD phải khớp chữ hiển thị ở cả trang BJT là gì và trang chủ (v16: trang chủ chỉ hiện 4 câu, JSON-LD cũng 4 câu)
  for (const p of ['bjt-la-gi/index.html', 'index.html']) {
    const html = read(dir, p);
    const faq = jsonLd(html).find((d) => d['@type'] === 'FAQPage');
    const visible = text(noJa(html));
    assert.ok(faq.mainEntity.length > 0, p);
    for (const e of faq.mainEntity) {
      assert.ok(visible.includes(e.name), `${p}: ${e.name}`);
      assert.ok(visible.includes(e.acceptedAnswer.text), `${p}: ${e.name}`);
    }
  }
  assert.equal(jsonLd(read(dir, 'index.html')).find((d) => d['@type'] === 'FAQPage').mainEntity.length,
    (read(dir, 'index.html').match(/<details class="faq-item"(?: open)?>/g) || []).length, 'trang chủ: số câu JSON-LD = số câu hiện');
});

test('sitemap, robots, llms.txt (AC-1-14)', () => {
  const sm = read(dir, 'sitemap.xml');
  for (const p of PAGES) assert.ok(sm.includes(`<loc>${SUB}${p.replace(/index\.html$/, '')}</loc>`), p);
  assert.match(sm, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
  const robots = read(dir, 'robots.txt');
  for (const bot of ['*', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) assert.ok(robots.includes(`User-agent: ${bot}\nAllow: /`));
  assert.ok(robots.includes(`Sitemap: ${SUB}sitemap.xml`));
  const llms = read(dir, 'llms.txt');
  assert.match(llms, /^# BJT-Learn/);
  for (const p of PAGES) assert.ok(llms.includes(`(${SUB}${p.replace(/index\.html$/, '')})`), p);
  const full = read(dir, 'llms-full.txt');
  for (const s of ['80 câu', 'J1+: 600–800', 'J5: 0–199', 'Nguồn: ', 'kanken.or.jp']) assert.ok(full.includes(s), s);
});

test('đường dẫn con: mọi link nội bộ, CSS/JS, canonical đều có /bjt-learn/ (AC-1-15)', () => {
  for (const p of [...PAGES, ...NOINDEX, '404.html']) {
    const html = read(dir, p);
    for (const m of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) assert.ok(m[1].startsWith('/bjt-learn/'), `${p}: ${m[1]}`);
  }
  const html = read(dirRoot, 'j4/index.html');
  assert.ok(html.includes('href="/assets/style.css"'));
  assert.ok(html.includes(`<link rel="canonical" href="${ROOT_URL}j4/">`));
  assert.ok(read(dirRoot, 'sitemap.xml').includes(`<loc>${ROOT_URL}j4/</loc>`));
  assert.ok(read(dirRoot, 'llms.txt').includes(`(${ROOT_URL}j4/)`));
});

test('không tải tài nguyên ngoài, CSS+JS < 60 KB (AC-1-18)', () => {
  for (const f of walk(dir).filter((x) => /\.(html|css|mjs)$/.test(x))) {
    const s = readFileSync(f, 'utf8');
    const rel = relative(dir, f);
    for (const m of s.matchAll(/<(?:link|script)[^>]+(?:href|src)="(https?:)?\/\/[^"]*"/g)) {
      assert.match(m[0], /rel="canonical"/, `${rel}: tải tài nguyên ngoài ${m[0]}`);
    }
    assert.doesNotMatch(s, /@import|url\(\s*['"]?(https?:)?\/\//, rel);
  }
  // Mỗi trang: phần luôn tải + module tải lười trang đó có thể dùng (trình phát ở trang có câu nghe; v16 bỏ infographic).
  const bytes = (p) => statSync(join(dir, p)).size;
  const base = ['assets/style.css', 'assets/js/app.mjs', 'assets/js/core.mjs', 'assets/js/icons.mjs'];
  const classesOf = (f) => new Set([...readFileSync(join(dir, f), 'utf8').matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));
  // lớp chỉ có ở home.css (lớp dùng chung như site-footer cũng có trong style.css thì không tính)
  const common = classesOf('assets/style.css');
  const homeClasses = [...classesOf('assets/home.css')].filter((c) => !common.has(c));
  const app = readFileSync(join(dir, 'assets/js/app.mjs'), 'utf8');
  assert.ok(app.includes("import('./player.mjs')") && !app.includes('infographic'), 'tên module tải lười đổi: cập nhật test');
  assert.ok(app.includes("import('./home.mjs')"), 'home.mjs (SPEC-16) tải lười ở trang chủ: cập nhật test nếu đổi tên');
  assert.ok(app.includes("import('./study.mjs')"), 'study.mjs (luyện tập, thi thử, lịch sử) tải lười, trang chủ không tải (AC-1-35 v18): cập nhật test nếu đổi tên');
  const study = readFileSync(join(dir, 'assets/js/study.mjs'), 'utf8');
  assert.ok(study.includes("import('./quiz.mjs')"), 'quiz.mjs (luyện tập trang level, SPEC-17) tải lười: cập nhật test nếu đổi tên');
  assert.ok(study.includes("import('./sets.mjs')"), 'sets.mjs (SPEC-5) tải lười ở trang thi thử và lịch sử: cập nhật test nếu đổi tên');
  assert.ok(study.includes("import('./sets-ui.mjs')") && study.includes("import('./history.mjs')"), 'sets-ui.mjs (trang chọn bộ đề) và history.mjs (lịch sử) tải lười: cập nhật test nếu đổi tên');
  assert.ok(!existsSync(join(dir, 'assets/js/infographic.mjs')), 'v16 bỏ infographic.mjs');
  const pagesHtml = walk(dir).filter((x) => x.endsWith('.html'));
  let seenSpeak = false;
  for (const f of pagesHtml) {
    const html = readFileSync(f, 'utf8');
    const files = [...base];
    if (html.includes('assets/home.css"')) files.push('assets/home.css');
    else {
      // trang không tải home.css thì không được dùng lớp nào của home.css (v15: tách CSS trang chủ)
      const used = homeClasses.filter((c) => new RegExp(`class="(?:[^"]* )?${c}(?: [^"]*)?"`).test(html));
      assert.deepEqual(used, [], `${relative(dir, f)} dùng lớp của home.css mà không tải home.css`);
    }
    assert.ok(!html.includes('info30'), `${relative(dir, f)} còn infographic`);
    // SPEC-16: trang chủ tải lười home.mjs (kiểm tra âm thanh, lịch sử gần đây) khi có [data-home]
    if (/ data-home[ >]/.test(html)) files.push('assets/js/home.mjs');
    if (html.includes('assets/mock.css"')) files.push('assets/mock.css');
    // SPEC-13: trang level tải level.css (lớp chỉ trang level dùng)
    if (html.includes('assets/level.css"')) files.push('assets/level.css');
    // BL-25: trang lịch sử, /chien-luoc/, 404 tải extra.css (luật chỉ các trang đó dùng)
    if (html.includes('assets/extra.css"')) files.push('assets/extra.css');
    if (html.includes('data-speak=')) { files.push('assets/js/player.mjs', 'assets/player.css'); seenSpeak = true; }
    if (/class="(?:[^"]* )?quiz[ "]| data-(?:mock|history)[ >]/.test(html)) files.push('assets/js/study.mjs');
    // SPEC-17: luyện tập trang level tách ra quiz.mjs (study.mjs tải lười khi có .quiz)
    if (/class="(?:[^"]* )?quiz[ "]/.test(html)) files.push('assets/js/quiz.mjs');
    // SPEC-20: sao và kết quả tốt nhất ở stars.mjs (trang level và trang chủ)
    if (/class="(?:[^"]* )?quiz[ "]| data-home[ >]/.test(html)) files.push('assets/js/stars.mjs');
    if (/ data-(?:mock|history)[ >]/.test(html)) files.push('assets/js/sets.mjs');
    // SPEC-7: trang chọn bộ đề (có thẻ bộ đề) tải thêm sets-ui.mjs, trang lịch sử tải history.mjs
    if (/ data-set-card=/.test(html)) files.push('assets/js/sets-ui.mjs');
    if (/ data-history[ >]/.test(html)) files.push('assets/js/history.mjs');
    // SPEC-3 AC-3-8: trang hội thoại tính cả phần tải lười (giao diện, engine, CSS riêng, trình phát của nút Nghe)
    if (/ data-chat[ >]/.test(html)) files.push('assets/js/chat-ui.mjs', 'assets/js/chat.mjs', 'assets/chat.css', 'assets/js/player.mjs', 'assets/player.css');
    else assert.ok(!html.includes('assets/chat.css'), `${relative(dir, f)} không có [data-chat] mà tải chat.css`);
    const size = files.reduce((n, p) => n + bytes(p), 0);
    assert.ok(size < 60 * 1024, `${relative(dir, f)}: ${size} bytes`);
  }
  assert.ok(seenSpeak, 'phải kiểm cả trang có câu nghe');
});

test('mọi trang có miễn trừ và link báo lỗi GitHub Issues (AC-1-21)', () => {
  for (const p of [...PAGES, ...NOINDEX, '404.html']) {
    const html = read(dir, p);
    assert.ok(html.includes('Nội dung (câu hỏi, từ vựng, giải thích) do AI soạn'), p);
    assert.ok(html.includes('2 lượt kiểm định AI độc lập'), p);
    assert.ok(html.includes('chưa qua giáo viên bản xứ'), p);
    assert.ok(html.includes('không phải đề thi chính thức'), p);
    assert.ok(html.includes('日本漢字能力検定協会'), p);
    assert.ok(html.includes('https://github.com/taitran12310/bjt-learn/issues/new'), p);
  }
});

test('trang level ghi mức mục tiêu, khoảng điểm và nguồn (AC-1-1)', () => {
  const expect = { j4: '200–319', j3: '320–419', j2: '420–529', j1: '530–599', 'j1-plus': '600–800' };
  for (const [id, range] of Object.entries(expect)) {
    const html = read(dir, `${id}/index.html`);
    assert.ok(html.includes(range), id);
    assert.ok(html.includes('mức mục tiêu'), id);
    assert.ok(html.includes('BJT dùng chung một đề'), id);
    assert.ok(html.includes('kanken.or.jp/bjt/about/level_sample'), id);
  }
});

test('trang thi thử ghi tỉ lệ rút gọn, không phải điểm BJT, không nói chỉ nghe một lần (AC-1-9)', () => {
  const html = read(dir, 'thi-thu/index.html');
  assert.ok(html.includes('tỉ lệ rút gọn từ 30 phút/30 câu'));
  assert.ok(html.includes('không phải điểm BJT'));
  assert.ok(html.includes('không quay lại'));
  assert.doesNotMatch(text(html), /chỉ (phát|nghe) một lần/);
  for (const part of [1, 2, 3]) assert.ok(html.includes(`data-part="${part}"`));
});

test('chiến lược: 2 mục tách biệt và có suy luận (AC-1-5)', () => {
  const html = read(dir, 'chien-luoc/index.html');
  assert.ok(html.includes('Theo hướng dẫn chính thức'));
  assert.ok(html.includes('Kinh nghiệm của thí sinh'));
  assert.ok(html.includes('Suy luận của BJT-Learn'));
});

test('build từ chối mục chưa kiểm định (AC-1-3)', () => {
  // Không cần sửa dữ liệu thật: kiểm bằng hàm thuần trên bản sao.
  return import('../scripts/lib/load.mjs').then(async ({ loadContent }) => {
    const { validateContent } = await import('../src/lib/schema.mjs');
    const c = loadContent(root);
    c.levels[0].questions[0] = { ...c.levels[0].questions[0], stem: `${c.levels[0].questions[0].stem}。` };
    assert.ok(validateContent(c).some((e) => e.includes('cần duyệt lại')));
  });
});

test('workflow Pages và README (AC-1-16, phần kiểm được trước khi deploy)', () => {
  const wf = readFileSync(join(root, '.github/workflows/deploy.yml'), 'utf8');
  for (const s of ['npm test', 'node build.mjs', 'actions/upload-pages-artifact', 'actions/deploy-pages', 'SITE_URL']) assert.ok(wf.includes(s), s);
  // BL-14: repo SHA-256 — lấy mã bằng git init --object-format=sha256, không dùng actions/checkout (tạo repo SHA-1),
  // fetch đúng commit, đủ lịch sử (không --depth) để test quét git log không bị thu hẹp.
  assert.doesNotMatch(wf, /uses:\s*actions\/checkout/, 'không dùng actions/checkout với repo SHA-256');
  assert.match(wf, /git init --object-format=sha256/);
  assert.match(wf, /git fetch [^\n]*"\$GITHUB_SHA"/);
  assert.doesNotMatch(wf, /git fetch[^\n]*--depth/);
  assert.match(wf, /test "\$\(git rev-parse HEAD\)" = "\$GITHUB_SHA"/);
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  assert.ok(readme.includes('GitHub Pages'));
  assert.ok(readme.includes('Cloudflare Pages'));
});

const ALL_HTML = () => [...PAGES, ...NOINDEX, '404.html'];

test('trang chủ: banner, h1 "Luyện thi BJT", 2 nút, 5 thẻ level SVG, ảnh ưu tiên có kích thước (AC-1-28)', () => {
  const html = read(dir, 'index.html');
  assert.match(html, /<h1 id="hero-h" class="hero-title">Luyện thi BJT<\/h1>/);
  assert.match(html, /<header class="site-header on-hero">/);
  assert.match(html, /<img class="hero-bg" src="\/bjt-learn\/assets\/img\/hero\/home\.jpg" width="1600" height="896" alt="" aria-hidden="true" fetchpriority="high"/);
  assert.match(html, /href="#levels">Bắt đầu luyện <span class="chev chev-right" aria-hidden="true"><\/span><\/a>/);
  assert.match(html, /href="\/bjt-learn\/thi-thu\/">[^<]*<img[^>]*clock\.png[^>]*> Thi thử tính giờ<\/a>/);
  // v16: nhãn nhỏ, 3 điểm nổi bật
  assert.ok(html.includes('<p class="hero-kicker">Tiếng Nhật thương mại · J4 đến J1+</p>'));
  assert.equal((html.match(/<ul class="hero-points">(.*?)<\/ul>/)[1].match(/<li>/g) || []).length, 3);
  assert.doesNotMatch(html, /hero-down/, 'SPEC-16 AC-16-1: bỏ mũi tên xuống, mục 01 thấy ngay dưới banner');
  assert.equal((html.match(/class="level-card"/g) || []).length, 5);
  const stages = [...html.matchAll(/<span class="level-stage">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(stages, ['Nhập môn', 'Cơ bản', 'Trung cấp', 'Nâng cao', 'Tinh thông']);
  for (const id of ['j4', 'j3', 'j2', 'j1', 'j1-plus']) {
    assert.ok(html.includes(`<span class="level-bar" aria-hidden="true"><span data-bar-level="${id}"></span></span>`), `thanh tiến độ ${id}`);
  }
  assert.ok(!html.includes('img/icon/level/'), 'không còn ảnh PNG icon level');
  assert.doesNotMatch(html, /Nảy mầm|Cây non|Vươn cành|Trưởng thành|Nở hoa/);
  assert.doesNotMatch(html, /carousel|slider/i);
});

test('icon level SVG: 5 icon khác nhau, trang trí, không thẻ cấm, ≤ 4 KB, id không trùng trên trang (AC-1-24, v16)', async () => {
  const { levelArt, LEVEL_ART_IDS } = await import('../src/lib/level-art.mjs');
  assert.deepEqual(LEVEL_ART_IDS, ['j4', 'j3', 'j2', 'j1', 'j1-plus']);
  const svgs = LEVEL_ART_IDS.map((id) => levelArt(id));
  assert.equal(new Set(svgs.map((x) => x.replace(/la-[\w-]+-g/g, ''))).size, 5, 'mỗi level một hình riêng');
  for (const [i, svg] of svgs.entries()) {
    assert.match(svg, /^<svg class="level-icon" width="112" height="112" viewBox="0 0 120 120" aria-hidden="true" focusable="false">/);
    assert.doesNotMatch(svg, /<(text|image|script|foreignObject)\b|href=|https?:/i, LEVEL_ART_IDS[i]);
    assert.ok(Buffer.byteLength(svg) <= 4096, `${LEVEL_ART_IDS[i]}: ${Buffer.byteLength(svg)} byte`);
  }
  assert.equal((read(dir, 'index.html').match(/<svg class="level-icon" /g) || []).length, 5, 'trang chủ có đủ 5 icon level SVG');
  for (const p of ['index.html', 'j4/index.html', 'j1-plus/index.html']) {
    const html = read(dir, p);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(ids.length, new Set(ids).size, `${p}: id trùng`);
    for (const m of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(m[1]), `${p}: thiếu #${m[1]}`);
  }
  assert.match(read(dir, 'j3/index.html'), /<svg class="level-hero-icon" width="160" height="160"/);
  assert.ok(!existsSync(join(root, 'src/assets/img/icon/level')), 'bỏ thư mục ảnh icon level');
});

test('BL-6 (AC-1-24 v21–v22): icon level phong cách v3 — không gradient, mọi stroke khác none là #2e1065, không style', async () => {
  const { levelArt, LEVEL_ART_IDS } = await import('../src/lib/level-art.mjs');
  for (const id of LEVEL_ART_IDS) {
    const svg = levelArt(id);
    assert.doesNotMatch(svg, /<(linearGradient|radialGradient|style)\b|url\(#| id="/, `${id}: không gradient/style/id`);
    assert.doesNotMatch(svg, /\sstyle=/, `${id}: không đặt nét qua style=`);
    const strokes = [...svg.matchAll(/\sstroke="([^"]*)"/g)].map((m) => m[1]);
    assert.ok(strokes.some((v) => v === '#2e1065'), `${id}: có nét viền`);
    assert.deepEqual(strokes.filter((v) => v !== 'none' && v !== '#2e1065'), [], `${id}: mọi stroke khác none là #2e1065`);
  }
  for (const f of ['src/assets/style.css', 'src/assets/home.css', 'src/assets/level.css']) {
    assert.doesNotMatch(readFileSync(join(root, f), 'utf8'), /level-(hero-)?icon[^{]*\{[^}]*stroke/, `${f}: không đặt stroke cho icon level bằng CSS`);
  }
});

test('BL-6 (v22): giao diện tối có đĩa kem trăng mờ 18–25 % sau img.icon, .level-art, .level-hero-art::before; chỉ màn hình', () => {
  const style = readFileSync(join(root, 'src/assets/style.css'), 'utf8');
  const home = readFileSync(join(root, 'src/assets/home.css'), 'utf8');
  const level = readFileSync(join(root, 'src/assets/level.css'), 'utf8'); // SPEC-13: luật trang level tách sang level.css
  // khối @media screen { ... } (cân ngoặc) của mỗi file
  const screenBlocks = (css) => {
    const out = [];
    for (const m of css.matchAll(/@media screen \{/g)) {
      let d = 1, i = m.index + m[0].length;
      for (; i < css.length && d; i++) d += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
      out.push(css.slice(m.index, i));
    }
    return out.join('\n');
  };
  const rules = [[style, 'img.icon'], [home, '.level-art'], [level, '.level-hero-art::before']];
  for (const [css, sel] of rules) {
    const inScreen = screenBlocks(css);
    const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = inScreen.match(new RegExp(`:root\\[data-theme="dark"\\] ${esc} \\{([^}]*)\\}`));
    assert.ok(m, `${sel}: có luật giao diện tối trong @media screen`);
    const pct = [...m[1].matchAll(/color-mix\(in srgb, #fef3c7 (\d+)%/g)].map((x) => Number(x[1]));
    assert.ok(pct.length && pct.every((n) => n >= 18 && n <= 25), `${sel}: kem 18–25 % (${pct})`);
    assert.doesNotMatch(m[1], /\b(width|height|padding|margin)\s*:/, `${sel}: không đổi kích thước`);
    // ngoài khối tối, luật của bộ chọn này không có màu kem (giao diện sáng và bản in không đổi)
    const outside = css.replace(m[0], '');
    for (const r of outside.matchAll(new RegExp(`(^|[},])\\s*${esc}\\s*\\{([^}]*)\\}`, 'gm'))) assert.ok(!r[2].includes('#fef3c7'), `${sel}: ngoài khối tối không có kem`);
  }
  assert.match(style, /:root\[data-theme="dark"\] img\.icon \{[^}]*border-radius: 50%/);
  assert.match(home, /:root\[data-theme="dark"\] \.level-art \{[^}]*color-mix\(in srgb, #fef3c7 \d+%, color-mix\(in srgb, var\(--c\) 14%, var\(--card\)\)\)/, 'giữ màu level');
});

test('BL-6 (AC-1-24 v21): mọi icon giao diện trong manifest thuộc bộ v3 — prompt có "flat 2D anime cel-shaded"', async () => {
  const { ICONS } = await import('../scripts/art-prompts.mjs');
  const manifest = JSON.parse(readFileSync(join(root, 'tools/art/manifest.json'), 'utf8'));
  for (const name of Object.keys(ICONS)) {
    const e = manifest[`icon-${name}`];
    assert.ok(e, `icon-${name}: có dòng manifest`);
    assert.match(e.prompt, /flat 2D anime cel-shaded/, `icon-${name}: prompt bộ v3`);
  }
});

test('trang chủ theo ảnh mẫu (SPEC-16; thay bố cục AC-1-33, giữ kiểm dữ liệu AC-1-33/AC-1-35): mục đánh số, dải level, thẻ cấu trúc/chiến lược, thi thử, level, FAQ, in', async () => {
  const html = read(dir, 'index.html');
  const facts = JSON.parse(readFileSync(join(root, 'src/content/facts.json'), 'utf8'));
  const css = readFileSync(join(root, 'src/assets/home.css'), 'utf8');
  // AC-16-2: thứ tự mục, tiêu đề đánh số 01–04 (số chỉ trang trí), in hoa bằng CSS, không còn nhãn nhỏ
  const order = [...html.matchAll(/<(?:section|nav) id="(top|about|mock|levels|faq)"/g)].map((m) => m[1]);
  assert.deepEqual(order, ['top', 'about', 'mock', 'levels', 'faq']);
  for (const [id, n, h] of [['about', 1, 'BJT là gì &amp; chiến lược ôn luyện'], ['mock', 2, 'Đề thi thử chuẩn format BJT'], ['levels', 3, 'Luyện theo level'], ['faq', 4, 'Câu hỏi thường gặp']]) {
    assert.ok(html.includes(`<h2 id="${id}-h"><span class="sec-no" aria-hidden="true">0${n}.</span> ${h}</h2>`), id);
  }
  assert.doesNotMatch(html, /sec-kicker|level-ability|q-grid|q-box|scale-card|mock-points/);
  assert.match(css, /\.home-sec h2 \{[^}]*text-transform: uppercase;/);
  assert.match(html, /href="#levels">Bắt đầu luyện /, 'nút banner vẫn tới #levels');
  assert.equal((html.match(/<details class="src-more"><summary>Nguồn<\/summary>/g) || []).length, 2);
  const sec = (id, next) => html.slice(html.indexOf(`id="${id}"`), next ? html.indexOf(`id="${next}"`) : undefined);
  // AC-16-3: dải level 6 mốc đúng min/800, nhãn khoảng điểm, J4…J1+ liên kết, J5 là chữ
  const about = sec('about', 'mock');
  const scale = [...facts.levels.items].sort((a, b) => a.min - b.min);
  const pct = (n) => `${+(n / 800 * 100).toFixed(3)}%`;
  const pts = [...about.matchAll(/<li style="left:([\d.]+%);--c:(#[0-9a-f]{6})">(?:<a href="([^"]+)" aria-label="([^"]+)">|<span class="lv-pt">)<b>([^<]+)<\/b><span>([^<]+)<\/span>/g)].map((m) => [m[0], m[1], m[3], m[4], m[5], m[6], m[2]]);
  assert.deepEqual(pts.map((m) => [m[4], m[1], m[5]]), scale.map((l, i) => [l.id, pct(l.min), i === 0 || l.max >= 800 ? `${l.min}–${l.max}` : `${l.min}+`]), 'mốc, vị trí, nhãn điểm theo facts');
  assert.equal(pts[0][2], undefined, 'J5 không có trang level nên không là liên kết');
  for (const m of pts.slice(1)) {
    const l = scale.find((x) => x.id === m[4]);
    assert.equal(m[3], `Luyện ${l.id} (${l.min}–${l.max} điểm)`);
    assert.match(m[2], /^\/bjt-learn\/(j4|j3|j2|j1|j1-plus)\/$/);
  }
  assert.ok(about.includes('Level trên trang là mức mục tiêu để luyện, không phải điểm ước lượng'));
  // màu mốc và đoạn tô theo màu level (J5 không có trang level: màu xám mặc định)
  const lvColor = Object.fromEntries(['j4', 'j3', 'j2', 'j1', 'j1-plus'].map((id) => JSON.parse(readFileSync(join(root, `src/content/levels/${id}.json`), 'utf8'))).map((l) => [l.factLevel, l.color]));
  const colors = scale.map((l) => lvColor[l.id] || '#6b7280');
  assert.deepEqual(pts.map((m) => m[6]), colors, 'màu mốc theo level');
  assert.ok(about.includes(`<ol class="lv-track" style="--g:linear-gradient(90deg, ${scale.map((l, i) => `${colors[i]} ${pct(l.min)}`).join(', ')})">`), 'đoạn tô theo màu level, đúng mốc');
  // AC-16-4: thẻ cấu trúc đề, mọi số từ facts.structure
  const parts = facts.structure.parts;
  const sum = parts.reduce((n, p) => n + p.minutes, 0);
  assert.ok(about.includes(`<h3>Cấu trúc đề thi BJT <span class="hc-meta">${facts.structure.total} câu · ${parts.length} phần · khoảng ${sum} phút</span></h3>`));
  for (const p of parts) assert.ok(about.includes(`<b lang="ja">${p.ja}</b><span>${p.vi}</span><small>${p.count} câu · ${p.time}</small>`), `ô phần ${p.part}`);
  assert.ok(about.includes(`Thang điểm 0–800, không có đậu/rớt · chỉ phần ${parts.filter((p) => p.canReturn).map((p) => p.part).join(', ')} được quay lại sửa`));
  assert.match(about, /href="\/bjt-learn\/bjt-la-gi\/">BJT là gì /);
  // AC-16-5: chip là tiêu đề hướng dẫn chính thức; liên kết chiến lược
  assert.deepEqual([...about.matchAll(/<ul class="chips">(.*?)<\/ul>/g)].flatMap((m) => [...m[1].matchAll(/<li>([^<]+)<\/li>/g)].map((x) => x[1])), facts.strategy.official.map((r) => r.title));
  assert.match(about, /href="\/bjt-learn\/chien-luoc\/">Chiến lược làm bài /);
  // AC-16-6/7/8: mục thi thử
  const mock = sec('mock', 'levels');
  assert.match(mock, /data-home>/, 'home.mjs tải theo [data-home]');
  assert.ok(mock.includes('Không cần đăng nhập · Lưu kết quả trên trình duyệt này'));
  assert.match(mock, /<p class="audio-check" hidden>Kiểm tra âm thanh: <span data-audio-status aria-live="polite">[^<]+<\/span> <button type="button" class="btn small" data-audio-check>Nghe thử<\/button><\/p>/);
  const tiles = [...mock.matchAll(/<li class="set-tile([^"]*)">(.*?)<\/li>/g)];
  assert.deepEqual(tiles.map((t) => /<b class="set-name">([^<]+)</.exec(t[2])[1]), ['Đề 1', 'Đề 2', 'Đề 3', 'Thi nhanh']);
  const types = parts.reduce((n, p) => n + p.types.length, 0);
  for (const [, cls, body] of tiles.slice(0, 3)) {
    const n = /Đề (\d)/.exec(body)[1];
    const released = existsSync(join(dir, `thi-thu/de-${n}/index.html`));
    assert.ok(body.includes(`${facts.structure.total} câu · ${parts.map((p) => p.minutes).join(' + ')} phút`), `Đề ${n}: phút từng phần`);
    assert.ok(body.includes(`<span class="set-tags"><span>${types} dạng câu</span><span>Có giải thích</span></span>`), `Đề ${n}: nhãn`);
    if (released) assert.match(body, new RegExp(`href="/bjt-learn/thi-thu/de-${n}/">Bắt đầu Đề ${n}</a>`));
    else { assert.equal(cls, ' is-soon'); assert.doesNotMatch(body, /href=/); assert.ok(body.includes('<span class="set-soon">Sắp phát hành</span>')); }
  }
  assert.match(tiles[3][2], /href="\/bjt-learn\/thi-thu\/#m-quick">Chọn thi nhanh<\/a>/);
  assert.match(mock, /href="\/bjt-learn\/lich-su\/">Xem lịch sử<\/a>/);
  assert.match(mock, /<div class="recent" data-recent hidden>.*href="\/bjt-learn\/lich-su\/">Xem chi tiết<\/a>.*<ol class="recent-list" data-recent-list><\/ol><\/div>/);
  assert.ok(mock.includes('data-streak'));
  assert.doesNotMatch(mock, /Sắp có|điểm ước lượng|\d+\/800/);
  // AC-16-9: dải chặng + 5 thẻ level với dữ liệu khớp
  const levelsSec = sec('levels', 'faq');
  assert.deepEqual([...levelsSec.matchAll(/<li style="--c:[^"]+">(Chặng \d)<\/li>/g)].map((m) => m[1]), ['Chặng 1', 'Chặng 2', 'Chặng 3', 'Chặng 4', 'Chặng 5']);
  assert.match(levelsSec, /<ol class="stage-strip" style="--g:linear-gradient\(90deg, (#[0-9a-f]{6}(, )?){5}\)" aria-hidden="true">/);
  for (const id of ['j4', 'j3', 'j2', 'j1', 'j1-plus']) {
    const lv = JSON.parse(readFileSync(join(root, `src/content/levels/${id}.json`), 'utf8'));
    const card = levelsSec.slice(levelsSec.indexOf(`data-level="${id}"`), levelsSec.indexOf('</a>', levelsSec.indexOf(`data-level="${id}"`)));
    assert.ok(noJa(card).includes(`<span class="level-line">${lv.cardLine.replace(/&/g, '&amp;')}</span>`), `${id} cardLine`);
    assert.ok(card.includes(`<span>${lv.questions.length} câu hỏi</span> <span>${lv.vocab.length} từ vựng</span>`), `${id} số câu/từ`);
  }
  // FAQ 4 câu, câu đầu mở sẵn; liên kết xem tất cả
  const faq = html.slice(html.indexOf('<section id="faq"'));
  assert.deepEqual([...faq.matchAll(/<details class="faq-item"( open)?>/g)].map((m) => Boolean(m[1])), [true, false, false, false]);
  assert.match(faq, /href="\/bjt-learn\/bjt-la-gi\/#faq">Xem tất cả câu hỏi/);
  // footer (AC-1-33 cũ, giữ)
  const site = JSON.parse(readFileSync(join(root, 'src/content/site.json'), 'utf8'));
  for (const p of ['index.html', 'j4/index.html', 'thi-thu/index.html']) {
    const foot = read(dir, p).slice(read(dir, p).indexOf('<footer'));
    assert.match(foot, new RegExp(`<a class="foot-gh" href="https://github.com/${site.repo}" rel="noopener" aria-label="Mã nguồn BJT-Learn trên GitHub"`), p);
    assert.doesNotMatch(foot, /target=/, `${p}: mở cùng thẻ`);
    assert.match(foot, /<ul class="foot-links"><li><a [^>]*>[^<]*<img[^>]*bug\.png[^>]*> Báo lỗi nội dung trên GitHub<\/a><\/li><li>/, p);
    assert.ok(foot.includes('Mã nguồn MIT · Nội dung và hình CC BY 4.0'), p);
    assert.doesNotMatch(foot, /<\/a>[^<]*·[^<]*<a /, `${p}: không dấu "·" ngăn hai liên kết`);
  }
  assert.doesNotMatch(text(html), /[←→↑↓]/);
  // dải chấm 5 liên kết theo thứ tự mới; chỉ hiện ở màn ≥ 1240 px; AC-16-10: không còn cuộn bắt dính / mục toàn màn hình
  const dots = html.match(/<nav class="sec-dots" aria-label="Các mục trang chủ">(.*?)<\/nav>/)[1];
  assert.deepEqual([...dots.matchAll(/href="#([\w-]+)" aria-label="[^"]+"/g)].map((m) => m[1]), ['top', 'about', 'mock', 'levels', 'faq']);
  const wide = css.indexOf('@media screen and (min-width: 1240px) {');
  assert.ok(wide > 0);
  assert.match(css.slice(wide), /\.sec-dots a \{[^}]*width: 44px; height: 44px/);
  assert.doesNotMatch(css, /scroll-snap|100svh|100vh/);
  assert.match(css, /\.has-hero #main \{ width: min\(1040px, 100% - 32px\); \}/);
  assert.match(css, /\.home-card \{[^}]*border: 1px solid var\(--line\); border-radius: 14px;/);
  assert.match(css, /:root\[data-theme="dark"\] \.band \{ --band-bg:/, 'dải nền có màu riêng cho giao diện tối');
  // AC-16-11: ≤ 560 px dải level thành lưới 2 cột; ≤ 760 px hai thẻ xếp chồng
  assert.match(css, /@media screen and \(max-width: 560px\) \{[\s\S]*?\.lv-track \{ height: auto; display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(css, /@media \(max-width: 760px\) \{ \.home-cards, \.sec-head \{ grid-template-columns: 1fr; \} \}/);
  // in: home.mjs mở rồi đóng lại details; bản in ẩn dải chấm và nút kiểm tra âm thanh
  const app = readFileSync(join(root, 'src/assets/js/app.mjs'), 'utf8');
  // SPEC-20 AC-20-20: phần chỉ trang chủ dùng nằm ở home.mjs
  const homeJs = readFileSync(join(root, 'src/assets/js/home.mjs'), 'utf8');
  assert.match(homeJs, /addEventListener\('beforeprint'/);
  assert.match(homeJs, /addEventListener\('afterprint'/);
  assert.match(css, /@media print \{\n {2}\.sec-dots, \.audio-check \{ display: none; \}/);
  // bản in: chữ tối trên nền trắng (thay kiểm .mock-sec cũ) — banner, kicker, điểm nổi bật dùng --ink, bỏ dải nền
  assert.match(css, /@media print \{\n {2}\.hero-banner \{ color: var\(--ink\); min-height: 0; background: none; \}/);
  assert.match(css, /@media print \{[^@]*\.hero-kicker, \.hero-points \{ color: var\(--ink\); \}[^@]*\.band::before \{ display: none; \}/);
  assert.match(app, /if \(document\.querySelector\('\[data-home\]'\)\) import\('\.\/home\.mjs'\)/, 'AC-16-12: home.mjs tải lười theo [data-home]');
});

test('màn thi thử: thanh trạng thái, vạch tiến độ, đồng hồ, ghi chú không quay lại, CSS 2 cột và hàng nút dính (AC-1-34)', () => {
  const html = read(dir, 'thi-thu/index.html');
  assert.ok(html.includes('assets/mock.css"'), 'trang thi thử tải mock.css');
  for (const p of ['index.html', 'j3/index.html', 'bjt-la-gi/index.html']) assert.ok(!read(dir, p).includes('mock.css'), p);
  const bar = html.match(/<div class="mock-bar" data-bar hidden>([\s\S]*?)<\/div>/)[1];
  assert.match(bar, /<span class="mock-progress" data-progress role="status"/);
  assert.match(bar, /<span class="mock-ticks" data-ticks aria-hidden="true"><\/span>/);
  assert.match(bar, /<span class="mock-timer" data-timer role="timer"/);
  assert.match(bar, /data-submit/);
  assert.match(html, /<div class="mock-nav" data-nav hidden>\s*<span class="mock-noback" data-noback><\/span>/);
  const css = readFileSync(join(root, 'src/assets/mock.css'), 'utf8');
  assert.match(css, /@media \(min-width: 1000px\) \{[\s\S]*?\.q-card\[data-mode="mock"\]:not\(\[hidden\]\):has\(> \.scene\) \{ display: grid; grid-template-columns:/);
  assert.doesNotMatch(css, /:has\(\.scene, \.listen-row\)/, 'câu có tài liệu đọc giữ 1 cột');
  // v17: câu có tài liệu/đoạn đọc không có hình cảnh nên không khớp lưới 2 cột (tài liệu đứng trước câu hỏi)
  const cardsHtml = html.split('<article class="q-card"').slice(1);
  const withDoc = cardsHtml.filter((c) => /class="(?:document|passage)"/.test(c));
  assert.ok(withDoc.length > 0, 'đề thi thử có câu kèm tài liệu đọc');
  for (const c of withDoc) {
    assert.doesNotMatch(c, /<figure class="scene"/, 'câu kèm tài liệu không có hình cảnh');
    assert.ok(c.indexOf('class="stem"') > c.search(/class="(?:document|passage)"/), 'tài liệu đứng trước câu hỏi');
  }
  const grids = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*grid-template-columns:/g)].map((m) => m[1].trim());
  // SPEC-14 AC-14-6: hàng 4 nút số của câu chỉ nghe là lưới của danh sách phương án, không phải lưới thẻ câu
  // SPEC-20 AC-20-10: lưới số câu của danh sách câu phần 3 cũng không phải thẻ câu
  assert.deepEqual(grids.filter((g) => !/ \.options$/.test(g) && g !== '.q-list div'), ['.q-card[data-mode="mock"]:not([hidden]):has(> .scene)'], 'chỉ câu có hình cảnh mới xếp lưới 2 cột');
  assert.deepEqual(grids.filter((g) => / \.options$/.test(g)), ['.mock-js .q-card[data-listen-only]:not(.is-correct, .is-wrong) .options']);
  assert.match(css, /\.q-card\[data-mode="mock"\]:has\(> \.scene\) > :is\(\.document, \.passage\) \{ grid-column: 1;/);
  assert.doesNotMatch(css, /> :is\([^)]*\.transcript/, 'lời thoại nằm trong phần đáp án, không có ô lưới riêng (SPEC-9 AC-9-5)');
  // SPEC-14 AC-14-6: hàng nút dính đáy ở mọi bề rộng (luật ngoài @media), màn hẹp chỉ thêm lề âm
  assert.match(css.slice(0, css.indexOf('@media')), /\.mock-nav:not\(\[hidden\]\) \{ position: sticky; bottom: 0;/);
  assert.match(css, /@media \(max-width: 719px\) \{[\s\S]*?\.mock-nav:not\(\[hidden\]\) \{ margin: 0 -12px;/);
  assert.match(css, /\.opt \{[^}]*min-height: 56px/);
  const app = readFileSync(join(root, 'src/assets/js/study.mjs'), 'utf8'); // v18: màn thi thử ở study.mjs (tải lười)
  assert.match(app, /partTicks\(cur\.ids\.length, state\.q\)/);
  assert.match(app, /const back = cur\.part === 3;\n {4}prevBtn\.hidden = !back;/);
  assert.match(app, /không quay lại câu trước/);
});

test('dist không có emoji, ký tự biểu tượng hay ©; mã giao diện không có ký tự biểu tượng (AC-1-24)', () => {
  for (const f of walk(dir).filter((x) => /\.(html|mjs|css|txt|xml|webmanifest|json)$/.test(x))) {
    const s = readFileSync(f, 'utf8');
    assert.doesNotMatch(s, /[\p{Extended_Pictographic}️▶▷◀◁‖□■⏮⏯⏸⏹]/u, relative(dir, f));
    assert.ok(!s.includes('©'), `${relative(dir, f)}: có ©`);
  }
  const src = [...walk(join(root, 'src/lib/render')), join(root, 'src/lib/art.mjs'), join(root, 'src/lib/level-art.mjs'),
    ...['app.mjs', 'study.mjs', 'quiz.mjs', 'core.mjs', 'icons.mjs', 'player.mjs', 'sets.mjs', 'stars.mjs'].map((f) => join(root, 'src/assets/js', f)), join(root, 'src/assets/player.css'), join(root, 'src/assets/mock.css'), join(root, 'src/assets/home.css'), join(root, 'src/assets/level.css')];
  for (const f of src) assert.doesNotMatch(readFileSync(f, 'utf8'), /[★☆✓✔✗✕✖⚠☎⏱⏭⏮⏯⏸⏹←→▶▷◀◁‖□■\p{Extended_Pictographic}]/u, relative(root, f));
});

test('mọi <img> có width/height và alt; hình cảnh lazy, có alt tả hình; icon có file (AC-1-24)', () => {
  for (const p of ALL_HTML()) {
    const html = read(dir, p);
    for (const m of html.matchAll(/<img\b[^>]*>/g)) {
      const tag = m[0];
      assert.match(tag, / width="\d+" height="\d+"/, `${p}: ${tag}`);
      assert.match(tag, / alt="/, `${p}: ${tag}`);
      if (/ alt=""/.test(tag)) assert.ok(tag.includes('aria-hidden="true"') || tag.includes('favicon.svg'), `${p}: ${tag}`);
      const src = tag.match(/src="\/bjt-learn\/([^"]+)"/)[1];
      assert.ok(existsSync(join(dir, src)), `${p}: thiếu ${src}`);
    }
    for (const m of html.matchAll(/<img class="scene-img"[^>]*>/g)) {
      assert.ok(m[0].includes('loading="lazy"'), p);
      assert.match(m[0], /alt="[^"]{30,}"/, p);
    }
  }
});

test('nhân vật chỉ có trong hình cảnh: không trang nào dùng ảnh nhân vật ngoài img/scene (AC-1-25)', () => {
  assert.ok(!existsSync(join(dir, 'assets/img/char')));
  for (const p of ALL_HTML()) {
    for (const m of read(dir, p).matchAll(/src="\/bjt-learn\/assets\/img\/([^"]+)"/g)) {
      assert.match(m[1], /^(icon\/|icon\/level\/|hero\/|scene\/)/, `${p}: ${m[1]}`);
    }
  }
  for (const p of ['index.html', 'lich-su/index.html', '404.html']) assert.doesNotMatch(read(dir, p), /img\/scene\//, p);
});

test('chân trang có phiên bản từ package.json + link CHANGELOG; llms.txt ghi phiên bản (AC-1-26)', () => {
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  for (const p of ALL_HTML()) {
    const html = read(dir, p);
    assert.ok(html.includes(`Phiên bản ${version}</a>`), p);
    assert.ok(html.includes('https://github.com/taitran12310/bjt-learn/blob/main/CHANGELOG.md'), p);
  }
  assert.ok(read(dir, 'llms.txt').includes(`Phiên bản: ${version}`));
});

test('trang quyền riêng tư đủ ý (a)–(e), link ở chân trang, liệt kê đủ khoá localStorage (AC-1-27)', async () => {
  const html = read(dir, 'quyen-rieng-tu/index.html');
  const t = text(html);
  for (const s of ['không có tài khoản', 'không gửi', 'cookie', 'thống kê', 'quảng cáo', // (a)
    'bjt-learn:furigana', 'bjt-learn:streak', 'bjt-learn:best:', 'bjt-learn:mock-history', 'Lịch sử', // (b)
    'GitHub Pages', 'địa chỉ IP', 'speechSynthesis', // (c)
    'do AI soạn và tổng hợp', 'chưa qua giáo viên bản xứ', 'không chịu trách nhiệm', 'trang chính thức', '日本漢字能力検定協会', // (d)
    'cập nhật ngày', 'GitHub Issues']) assert.ok(t.includes(s), s); // (e)
  assert.match(html, /docs\.github\.com\/en\/site-policy\/privacy-policies/);
  for (const p of ALL_HTML()) assert.ok(read(dir, p).includes('href="/bjt-learn/quyen-rieng-tu/"'), p);
  // Mọi khoá app.mjs và study.mjs dùng (store.get/set/remove) phải có trong trang.
  const app = ['app.mjs', 'study.mjs', 'quiz.mjs'].map((f) => readFileSync(join(root, 'src/assets/js', f), 'utf8')).join('\n');
  const keys = new Set([...app.matchAll(/store\.(?:get|set|remove)\((?:'([^']+)'|`([^`:]+:)|HISTORY_KEY)/g)].map((m) => m[1] || m[2] || 'mock-history'));
  assert.ok(keys.size >= 4, [...keys].join());
  for (const k of keys) assert.ok(t.includes(`bjt-learn:${k}`), k);
  assert.ok(read(dir, 'sitemap.xml').includes(`${SUB}quyen-rieng-tu/`));
});

test('lịch sử: noindex, ngoài sitemap, có nút xoá hết và trạng thái (AC-1-23)', () => {
  const html = read(dir, 'lich-su/index.html');
  assert.ok(html.includes('<meta name="robots" content="noindex">'));
  assert.ok(!read(dir, 'sitemap.xml').includes('lich-su'));
  assert.ok(html.includes('data-clear-all'));
  assert.ok(html.includes('data-history-msg'));
  assert.ok(html.includes('data-key="mock-history"'));
});

test('thi thử 2 chế độ: số câu, thời gian từng phần, tỉ lệ theo đề thật, nộp sớm (AC-1-22)', async () => {
  // Thi giờ thật dùng ngân hàng chỉ còn khi chưa có bộ phát hành (SPEC-7 v13): dựng trong bộ nhớ với 0 bộ.
  const html = (await releaseBuild(0)).files['thi-thu/index.html'];
  const real = JSON.parse(html.match(/data-real="([^"]+)"/)[1].replace(/&quot;/g, '"'));
  const quick = JSON.parse(html.match(/data-quick="([^"]+)"/)[1].replace(/&quot;/g, '"'));
  const bank = ['j4', 'j3', 'j2', 'j1', 'j1-plus'].flatMap((id) => [...read(dir, `${id}/index.html`).matchAll(/class="q-card" id="([^"]+)"/g)].map((m) => m[1]));
  assert.deepEqual(real.flatMap((p) => p.ids).sort(), [...bank].sort(), 'giờ thật dùng mọi câu');
  for (const p of real) assert.equal(p.seconds, Math.round(p.ids.length * { 1: 108, 2: 72, 3: 60 }[p.part]), `phần ${p.part}`);
  assert.equal(quick.find((p) => p.part === 3).seconds, quick.find((p) => p.part === 3).ids.length * 60);
  const t = text(html);
  assert.ok(t.includes(`${real.reduce((n, p) => n + p.ids.length, 0)} câu`));
  assert.ok(t.includes(`tổng ${Math.round(real.reduce((n, p) => n + p.seconds, 0) / 60)} phút`));
  assert.ok(t.includes('tỉ lệ theo thời lượng thật'));
  assert.ok(t.includes('không phải quy định'));
  assert.ok(t.includes('chạy theo âm thanh'));
  assert.ok(html.includes('data-submit'));
  assert.ok(t.includes('Lịch sử'));
});

test('giao diện sáng/tối: script <head> trước stylesheet, nút giao diện trên mọi trang (AC-1-31)', () => {
  for (const p of [...PAGES, ...NOINDEX, '404.html']) {
    const html = read(dir, p);
    const boot = html.indexOf("localStorage.getItem('bjt-learn:theme')"), css = html.indexOf('assets/style.css');
    assert.ok(boot > 0 && boot < css, `${p}: script giao diện phải nằm trước stylesheet`);
    assert.match(html, /<button type="button" class="theme-toggle" data-theme-toggle aria-pressed="false" aria-label="Giao diện tối" data-tip="[^"]+"><span class="theme-ico" aria-hidden="true"><\/span><\/button>/, p);
  }
});

test('CSS (style, home, player): không gõ cứng màu trắng ngoài khối biến, có khối tối trong @media screen (AC-1-31)', () => {
  // v15: CSS tách thành style.css (chung) + home.css (trang chủ, BJT là gì) + player.css (trình phát) — quét cả ba.
  const css = ['style.css', 'home.css', 'player.css', 'mock.css', 'level.css'].map((f) => readFileSync(join(root, 'src/assets', f), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /:root\s*\{[^}]*color-scheme:\s*light/);
  assert.match(css, /@media screen\s*\{\s*:root\[data-theme="dark"\]\s*\{[^}]*color-scheme:\s*dark/);
  const outside = css.replace(/:root[^{]*\{[^}]*\}/g, '');
  const hits = [...outside.matchAll(/[^;{}]*(?:#fff\b|#ffffff\b|\bwhite\b(?!-))[^;{}]*/gi)].map((m) => m[0].trim());
  assert.deepEqual(hits, []);
  assert.match(css, /html:not\(\.app-ready\) \.theme-toggle\s*\{\s*display:\s*none/);
  assert.match(css, /\.hero-banner\s*\{[^}]*min-height:\s*clamp\(340px, 50vh, 440px\);/); // SPEC-16 AC-16-1: banner gọn (thay banner một màn hình v15)
  assert.match(css, /@media print\s*\{\s*\.player\s*\{\s*display:\s*none/); // bản in ẩn thanh trình phát (AC-1-32)
});

// ---- SPEC-5: bộ đề thi thử (AC-5-5, AC-5-7 → AC-5-11) ----
const HTML_GZ_MAX = 120 * 1024; // SPEC-9 v3: HTML trang bộ đề đo sau gzip mức 9
const gzBytes = (html) => gzipSync(Buffer.from(html), { level: 9 }).length;
const setPages = (d) => (existsSync(join(d, 'thi-thu')) ? readdirSync(join(d, 'thi-thu')).filter((f) => /^de-/.test(f)) : []);

test('chưa có bộ phát hành (dựng trong bộ nhớ): không có trang bộ đề, /thi-thu/ giữ Thi nhanh + Thi giờ thật ngân hàng; --draft dựng bộ đang có (AC-5-5, AC-5-11, AC-7-4 v13)', async () => {
  const { files } = await releaseBuild(0);
  const none = files['thi-thu/index.html'];
  const real = JSON.parse(none.match(/data-real="([^"]+)"/)[1].replace(/&quot;/g, '"'));
  assert.ok(real.length === 3 && none.includes('data-start="real"'), 'còn Thi giờ thật dùng ngân hàng');
  assert.ok(none.includes('data-start="quick"'));
  assert.deepEqual(Object.keys(files).filter((f) => /^thi-thu\/de-/.test(f)), []);
  assert.ok(!none.includes('data-set-card'), 'không có thẻ bộ đề');
  for (const f of ['sitemap.xml', 'llms.txt']) assert.ok(!files[f].includes('thi-thu/de-'), f);
  const html = read(dir, 'thi-thu/index.html');
  if (!DRAFT) {
    // dist thật: chỉ bộ đã phát hành có trang, mỗi bộ có thẻ (SPEC-7 v13: từng bộ)
    for (const id of setPages(dir)) assert.ok(html.includes(`data-set-card="${id}"`), id);
  } else {
    const built = setPages(dir);
    assert.ok(built.includes('de-mau'), 'bản nháp dựng đề mẫu');
    for (const id of built) {
      assert.ok(html.includes(`data-set-card="${id}"`), id);
      assert.ok(html.includes(`href="/bjt-learn/thi-thu/${id}/"`), id);
    }
    const mau = read(dir, 'thi-thu/de-mau/index.html');
    assert.ok(mau.includes('<p class="scene-ph">Hình đang chờ tạo (bản nháp)</p>'), 'khoá chờ ảnh: ô giữ chỗ thay ảnh');
    assert.doesNotMatch(mau, /img\/scene\/dmau-/);
    assert.ok(mau.includes('bản nháp'));
  }
});

/** Dựng site trong bộ nhớ với n bộ đề 80 câu (bản sao câu luyện thật, đủ dài như câu thật) để kiểm trạng thái phát hành. */
async function releaseBuild(n = 5) {
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const { buildSite } = await import('../src/lib/site.mjs');
  const { clonedSet } = await import('./fixtures/mock-sets.mjs');
  const c = loadContent(root);
  const practice = c.levels.flatMap((l) => l.questions);
  const sets = Array.from({ length: n }, (_, i) => clonedSet(`de-${i + 1}`, practice));
  const files = Object.fromEntries(buildSite({ ...c, sets }, { siteUrl: SUB }).map((f) => [f.path, f.content]));
  return { files, sets, c };
}

test('có đợt phát hành (5 bộ): /thi-thu/ chỉ còn Thi nhanh + 5 thẻ bộ đề và bộ lọc, bỏ Thi giờ thật dùng ngân hàng (AC-5-8, AC-5-11 v5, AC-7-5)', async () => {
  const { files, c } = await releaseBuild();
  const html = files['thi-thu/index.html'];
  for (const id of ['de-1', 'de-2', 'de-3', 'de-4', 'de-5']) {
    const card = html.match(new RegExp(`<section class="mode-card set-card" data-set-card="${id}"[\\s\\S]*?</section>`))[0];
    assert.ok(card.includes(`href="/bjt-learn/thi-thu/${id}/"`), id);
    assert.ok(card.includes('<b>80 câu</b> · 105 phút</p>'), id);
    assert.match(card, /<span class="badge" data-set-suggest hidden>Gợi ý làm tiếp<\/span> <span data-set-status hidden><\/span>/, `${id}: không JS chỉ có liên kết`);
  }
  assert.ok(html.includes('data-real="[]"'));
  assert.ok(!html.includes('data-start="real"') && !html.includes('toàn bộ ngân hàng'), 'không còn Thi giờ thật dùng ngân hàng');
  assert.ok(html.includes('data-start="quick"') && html.includes('tỉ lệ rút gọn từ 30 phút/30 câu'), 'Thi nhanh giữ nguyên');
  const quickIds = JSON.parse(c.mock.parts.length ? JSON.stringify(c.mock.parts.flatMap((p) => p.items)) : '[]');
  assert.deepEqual([...html.matchAll(/class="q-card" id="([^"]+)"/g)].map((m) => m[1]).sort(), [...quickIds].sort(), 'chỉ còn câu của Thi nhanh');
  assert.ok(text(html).includes('Mỗi bộ đề: 80 câu, 105 phút (phần 1: 45 phút, phần 2: 30 phút, phần 3: 30 phút)'), 'thời gian từng phần ghi một lần');
  assert.match(html, /<title>Thi thử BJT: 5 bộ đề 80 câu và thi nhanh \d+ câu \| BJT-Learn<\/title>/);
  assert.ok(text(html).includes('không phải điểm BJT'));
  // lịch sử biết tên bộ đề
  assert.ok(files['lich-su/index.html'].includes('data-sets="{&quot;de-1&quot;:&quot;Đề 1&quot;,&quot;de-2&quot;:&quot;Đề 2&quot;,&quot;de-3&quot;:&quot;Đề 3&quot;,&quot;de-4&quot;:&quot;Đề 4&quot;,&quot;de-5&quot;:&quot;Đề 5&quot;}"'));
  // bộ lọc Chưa làm / Đã làm (JS hiện), đứng trước các thẻ
  assert.match(html, /<p class="set-filter" data-set-filter role="group" aria-label="Lọc bộ đề" hidden><button type="button" class="btn small" data-f="all" aria-pressed="true">Tất cả<\/button> <button type="button" class="btn small" data-f="todo" aria-pressed="false">Chưa làm<\/button> <button type="button" class="btn small" data-f="done" aria-pressed="false">Đã làm<\/button> <span data-set-count role="status"><\/span><\/p>/);
  assert.ok(html.indexOf('data-set-filter') < html.indexOf('data-set-card'), 'bộ lọc trước thẻ');
  // lịch sử: lọc theo bộ và chỗ thống kê theo dạng
  assert.ok(files['lich-su/index.html'].includes('<select data-history-set><option value="">Tất cả</option></select>') && files['lich-su/index.html'].includes('<div data-history-stats></div>'));
});

test('trang bộ đề: 80 câu đọc được không cần JS, đồng hồ 45/30/30, chú thích ước lượng, luật AC-1-9 (AC-5-4, AC-5-7)', async () => {
  const { files, sets } = await releaseBuild();
  for (const st of sets) {
    const html = files[`thi-thu/${st.id}/index.html`];
    assert.ok(html, st.id);
    const cards = [...html.matchAll(/<article class="q-card" id="([^"]+)"[^>]*>/g)];
    assert.equal(cards.length, 80, st.id);
    assert.deepEqual(cards.map((m) => m[1]), st.questions.map((q) => q.id), 'thứ tự thi = thứ tự trong file');
    assert.ok(cards.every((m) => !/\shidden[\s>]/.test(m[0]) && m[0].includes('data-mode="mock"')), 'không JS: thẻ câu không bị ẩn');
    assert.ok(html.includes('assets/mock.css"'), 'cùng CSS máy thi thử');
    const real = JSON.parse(html.match(/data-real="([^"]+)"/)[1].replace(/&quot;/g, '"'));
    assert.deepEqual(real.map((p) => [p.part, p.ids.length, p.seconds]), [[1, 25, 2700], [2, 25, 1800], [3, 30, 1800]]);
    assert.ok(html.includes(`data-set="${st.id}"`) && html.includes(`data-name="${st.name}"`) && html.includes('data-quick="[]"'));
    assert.ok(html.includes('data-start="real"') && html.includes('data-submit') && html.includes('data-prev'));
    const t = text(html);
    for (const s of ['Phần 1: 25 câu, 45 phút', 'Phần 2: 25 câu, 30 phút', 'Phần 3: 30 câu, 30 phút', 'đồng hồ phần 1–2 là ước lượng',
      'ước lượng của BJT-Learn', 'không phải điểm BJT', 'không quay lại', 'được quay lại sửa', 'nộp bài sớm', 'hết giờ phần 3 thì tự nộp']) {
      assert.ok(t.includes(s), `${st.id}: ${s}`);
    }
    assert.equal((html.match(/<p class="q-level">Độ khó ước lượng: <b>J/g) || []).length, 80, 'nhãn level trong phần đáp án ghi là ước lượng');
    assert.doesNotMatch(t, /chỉ (phát|nghe) một lần/);
    assert.ok(html.includes('data-type="場面把握"'), 'thẻ câu có dạng để tính kết quả theo dạng');
    assert.ok(html.includes('data-furigana-toggle') && html.includes('data-theme-toggle') && html.includes('data-speak='), 'furigana, giao diện, trình phát');
    assert.match(html, /<html lang="vi">/);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
    assert.match(html, /class="lead answer"/);
  }
});

test('trang bộ đề: SEO/GEO, sitemap, llms.txt, HTML ≤ 120 KB gzip, CSS+JS < 61 440 byte (AC-5-10, SPEC-9 AC-9-6)', async () => {
  const { files, sets } = await releaseBuild();
  for (const st of sets) {
    const page = `thi-thu/${st.id}/`;
    const html = files[`${page}index.html`];
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    const desc = html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(title.length <= 60, title);
    assert.ok(desc.length >= 120 && desc.length <= 160, desc);
    assert.ok(html.includes(`<link rel="canonical" href="${SUB}${page}">`));
    assert.ok(html.includes(`<meta property="og:url" content="${SUB}${page}">`) && html.includes('twitter:card'));
    const ld = jsonLd(html);
    const quiz = ld.find((d) => d['@type'] === 'Quiz');
    assert.equal(quiz.inLanguage, 'ja');
    assert.equal(quiz.educationalLevel, 'J5–J1+');
    assert.equal(quiz.hasPart.length, 80);
    const crumbs = ld.find((d) => d['@type'] === 'BreadcrumbList').itemListElement.map((e) => [e.name, e.item]);
    assert.deepEqual(crumbs, [['Trang chủ', SUB], ['Thi thử', `${SUB}thi-thu/`], [st.name, `${SUB}${page}`]]);
    assert.ok(files['sitemap.xml'].includes(`<loc>${SUB}${page}</loc>`), page);
    assert.ok(files['llms.txt'].includes(`(${SUB}${page})`), page);
    const gz = gzBytes(html);
    assert.ok(gz <= HTML_GZ_MAX, `${page}: ${gz} byte HTML gzip`);
    // cùng tài nguyên với trang thi thử: CSS/JS luôn tải + mock.css + trình phát + sets.mjs (đo trên dist đã build)
    const assets = ['assets/style.css', 'assets/js/app.mjs', 'assets/js/core.mjs', 'assets/js/icons.mjs', 'assets/mock.css',
      'assets/js/player.mjs', 'assets/player.css', 'assets/js/sets.mjs', 'assets/js/study.mjs'];
    assert.ok(!html.includes('assets/home.css"'));
    const size = assets.reduce((n, p) => n + statSync(join(dir, p)).size, 0);
    assert.ok(size < 60 * 1024, `${page}: ${size} byte CSS+JS`);
    for (const m of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) assert.ok(m[1].startsWith('/bjt-learn/'), m[1]);
  }
});

/* ---------------- SPEC-3: trang luyện hội thoại ---------------- */

test('AC-3-5: /hoi-thoai/ trong NAV, sitemap, llms.txt; HTML tĩnh 2 tình huống; LearningResource; KG nhúng không có review', () => {
  const html = read(dir, 'hoi-thoai/index.html');
  for (const p of PAGES) assert.ok(read(dir, p).includes('<a href="/bjt-learn/hoi-thoai/"'), `NAV ở ${p}`);
  assert.match(html, /<a href="\/bjt-learn\/hoi-thoai\/" aria-current="page">Hội thoại<\/a>/);
  assert.ok(read(dir, 'sitemap.xml').includes(`<loc>${SUB}hoi-thoai/</loc>`));
  assert.ok(read(dir, 'llms.txt').includes(`(${SUB}hoi-thoai/)`));
  const t = text(html);
  const tj = t.replace(/\s+/g, '');
  for (const s of ['納期遅延の報告', '上司への丁寧な断り']) assert.ok(tj.includes(s), s);
  for (const s of ['Báo trễ hạn giao hàng', 'Từ chối khéo cấp trên', 'Khách hàng', 'Trưởng phòng', '3 lượt']) assert.ok(t.includes(s), s);
  assert.ok(/<p class="lead answer">[^<]*chấm theo vai vế/.test(html), 'giới thiệu trả lời "luyện gì, chấm thế nào"');
  const ld = jsonLd(html).find((d) => d['@type'] === 'LearningResource');
  assert.ok(ld && ld.url === `${SUB}hoi-thoai/` && ld.isAccessibleForFree === true);
  const kg = JSON.parse(html.match(/<script type="application\/json" id="chat-kg">([\s\S]*?)<\/script>/)[1]);
  assert.equal(kg.nodes.filter((n) => n.type === 'Situation').length, 2);
  assert.ok(!/"review"|"author"/.test(JSON.stringify(kg)));
  assert.equal((html.match(/data-chat-start="/g) || []).length, 2);
  assert.ok(html.includes('<noscript>'));
});

test('AC-3-5: chat-ui.mjs chỉ tải ở trang có [data-chat]; chat.mjs chỉ import trong xử lý nút Bắt đầu', () => {
  for (const f of walk(dir).filter((x) => x.endsWith('.html'))) {
    const html = readFileSync(f, 'utf8');
    assert.equal(/ data-chat[ >]/.test(html), relative(dir, f) === join('hoi-thoai', 'index.html'), relative(dir, f));
  }
  const appSrc = readFileSync(join(root, 'src/assets/js/app.mjs'), 'utf8');
  const hook = appSrc.split('\n').filter((l) => l.includes('chat'));
  assert.deepEqual(hook, ["if (document.querySelector('[data-chat]')) import('./chat-ui.mjs').catch(() => {});"], 'móc chỉ một dòng');
  const ui = readFileSync(join(root, 'src/assets/js/chat-ui.mjs'), 'utf8');
  assert.ok(!/^import .*chat\.mjs/m.test(ui), 'không import tĩnh engine');
  const at = [...ui.matchAll(/import\('\.\/chat\.mjs'\)/g)];
  assert.equal(at.length, 1);
  const handler = ui.slice(ui.indexOf("const start = e.target.closest('[data-chat-start]')"));
  assert.ok(handler.indexOf("import('./chat.mjs')") > 0 && handler.indexOf("import('./chat.mjs')") < handler.indexOf('return begin('), 'import nằm trong nhánh nút Bắt đầu');
});

test('AC-3-6: markup giao diện, khoá bjt-learn:chat ở Quyền riêng tư, miễn trừ AI nhắc hội thoại', () => {
  const ui = readFileSync(join(root, 'src/assets/js/chat-ui.mjs'), 'utf8');
  for (const s of ['Chọn câu', 'Tự gõ', 'Gợi ý mẫu câu', 'Bỏ qua', 'Lượt tiếp', 'Làm lại', 'Nghĩa: ', 'live.innerHTML = ', '<label for="chat-input">',
    "icon('check')", "icon('cross')", 'data-speak=', "const STORE_KEY = 'chat'", 'role="tablist"']) assert.ok(ui.includes(s), s);
  // vùng aria-live cố định nằm trong HTML tĩnh của trang (gate #312), không bị khung vẽ lại thay thế
  assert.match(read(dir, 'hoi-thoai/index.html'), /data-chat-box hidden><\/div>\s*<p data-live aria-live="polite"/);
  const engine = readFileSync(join(root, 'src/assets/js/chat.mjs'), 'utf8');
  for (const s of ['Sai vai vế', 'Sai kính ngữ', 'Quá suồng sã']) assert.ok(engine.includes(s), s);
  assert.ok(!/localStorage\s*[.[]|storage\.(?:get|set)Item/.test(engine), 'engine không đọc localStorage');
  const privacy = text(read(dir, 'quyen-rieng-tu/index.html'));
  assert.ok(privacy.includes('bjt-learn:chat'));
  assert.ok(/nội dung luyện hội thoại \(câu mẫu, câu sai, giải thích\)[^.]*do AI soạn/.test(privacy));
});

test('AC-3-8: không emoji, không ảnh nhân vật ở /hoi-thoai/; chat.css chỉ ở trang hội thoại', () => {
  const html = read(dir, 'hoi-thoai/index.html');
  assert.ok(!/\p{Extended_Pictographic}/u.test(text(html)));
  assert.ok(!/img\/(?:char|scene)\//.test(html));
  assert.ok(html.includes('assets/chat.css"'));
  const ui = readFileSync(join(root, 'src/assets/js/chat-ui.mjs'), 'utf8');
  assert.ok(!/<img(?![^>]*class="icon)/.test(ui), 'chỉ dùng icon, không ảnh khác');
});

test('BL-10: mở "Nguồn" không đổi chiều cao mục (hộp nổi, in thì trong luồng); thẻ level có padding dưới', () => {
  const css = readFileSync(join(root, 'src/assets/home.css'), 'utf8');
  assert.match(css, /\.src-more \{ position: relative;/);
  // hộp luôn mở xuống dưới nút: mở lên thì header dính (z-index 10, ngoài stacking context của mục) che hộp khi nút gần đầu màn (gate #295)
  assert.match(css, /\.src-more \.src \{ position: absolute;[^}]*top: 100%;[^}]*max-width: min\(64ch, calc\(100vw - 32px\)\);/);
  // SPEC-16 bỏ khối cuộn bắt dính (và luật mở lên trong khối đó): hộp chỉ mở xuống, không luật nào khác đặt top/bottom
  assert.doesNotMatch(css, /scroll-snap/);
  const srcRules = [...css.matchAll(/([^{}\n]*\.src-more \.src) \{([^}]*)\}/g)];
  assert.equal(srcRules.filter((m) => /bottom: 100%/.test(m[2])).length, 0, 'không luật mở lên');
  const tb = srcRules.filter((m) => /\b(top|bottom|inset):/.test(m[2])).map((m) => m[1].trim());
  assert.deepEqual(tb, ['.src-more .src'], `luật đặt top/bottom: ${tb}`);
  assert.match(css, /@media print \{ \.src-more \.src \{ position: static;/);
  // Hộp nguồn nằm trên mọi lớp trong mục (thanh tiến độ thẻ level từng thừa z-index 9 của thanh level dính đầu trang, test gate #292)
  const srcZ = Number(css.match(/\.src-more \.src \{ position: absolute; z-index: (\d+);/)[1]);
  assert.match(css, /\n\.level-bar \{ position: static; z-index: auto;/, 'thanh tiến độ trong thẻ không sticky, không z-index');
  const zs = [...readFileSync(join(root, 'src/assets/style.css'), 'utf8').matchAll(/([^{}]+)\{[^}]*z-index: (\d+)/g)]
    // bỏ đầu trang, link bỏ qua và chú thích nút (tooltip ::after): không nằm trong nội dung mục
    .filter((m) => !/header|skip|::after/.test(m[1])).map((m) => Number(m[2]));
  assert.ok(zs.every((z) => z < srcZ), `z-index hộp nguồn ${srcZ} phải lớn hơn mọi z-index trong nội dung: ${zs}`);
  assert.match(css, /--pad: 20px; padding: 22px var\(--pad\) (\d+)px;/);
  assert.match(css, /\.band::before \{[^}]*clip-path: inset\(0 -100vmax\);/, 'dải nền (SPEC-16 .band) cắt ở ::before, không cắt hộp nguồn');
  assert.ok(!/\.band \{[^}]*clip-path/.test(css), '.band không clip-path');
  assert.match(css, /justify-items: start; padding: 16px; min-height: 88px;/, 'thẻ dạng hàng ≤ 760 px: padding 16px');
  assert.ok(Number(css.match(/--pad: 20px; padding: 22px var\(--pad\) (\d+)px;/)[1]) >= 16, 'padding dưới thẻ level ≥ 16px');
  assert.ok(Number(css.match(/\.level-card \{ --pad: 12px; padding: 12px var\(--pad\) (\d+)px; \}/)[1]) >= 12, 'màn ≤ 380px: ≥ 12px');
});

test('BL-10: danh sách nguồn không lặp một nguồn', () => {
  for (const f of walk(dir).filter((x) => x.endsWith('.html'))) {
    for (const m of read(dir, relative(dir, f)).matchAll(/<p class="src">([\s\S]*?)<\/p>/g)) {
      const hrefs = [...m[1].matchAll(/href="([^"]+)"/g)].map((x) => x[1]);
      assert.equal(new Set(hrefs).size, hrefs.length, `${relative(dir, f)}: ${hrefs.join(' ')}`);
    }
  }
});

test('SPEC-7 AC-7-5, AC-7-7: 50 bộ — trang chọn ≤ 100 KB, mỗi trang bộ đề ≤ 120 KB gzip, Bộ trước/Bộ sau đúng, ghi chú AI soạn', async () => {
  const { files, sets } = await releaseBuild(50);
  const chooser = files['thi-thu/index.html'];
  assert.ok(Buffer.byteLength(chooser) <= 100 * 1024, `trang chọn ${Buffer.byteLength(chooser)} B`);
  assert.equal((chooser.match(/data-set-card="/g) || []).length, 50);
  // ngân sách AC-1-18 của trang chọn có thẻ bộ đề (code gate #320): phần luôn tải + mock.css + study + sets + sets-ui (+ trình phát nếu có)
  const assets = ['assets/style.css', 'assets/js/app.mjs', 'assets/js/core.mjs', 'assets/js/icons.mjs', 'assets/mock.css', 'assets/js/study.mjs', 'assets/js/sets.mjs', 'assets/js/sets-ui.mjs'];
  if (chooser.includes('data-speak=')) assets.push('assets/js/player.mjs', 'assets/player.css');
  assert.ok(chooser.includes('assets/mock.css"') && !chooser.includes('assets/home.css"'));
  const budget = assets.reduce((n, p) => n + statSync(join(dir, p)).size, 0);
  assert.ok(budget < 60 * 1024, `trang chọn 50 bộ: CSS+JS ${budget} B`);
  assert.ok(!chooser.includes('class="q-card"') || !chooser.includes('d1-q01'), 'trang chọn không chứa câu của bộ đề');
  sets.forEach((st, i) => {
    const html = files[`thi-thu/${st.id}/index.html`];
    assert.ok(gzBytes(html) <= HTML_GZ_MAX, `${st.id} ${gzBytes(html)} B gzip`);
    const prev = html.match(/<a class="btn" href="([^"]+)" rel="prev">/);
    const next = html.match(/<a class="btn" href="([^"]+)" rel="next">/);
    assert.equal(prev?.[1], i ? `/bjt-learn/thi-thu/${sets[i - 1].id}/` : undefined, `${st.id}: Bộ trước`);
    assert.equal(next?.[1], i < sets.length - 1 ? `/bjt-learn/thi-thu/${sets[i + 1].id}/` : undefined, `${st.id}: Bộ sau`);
    assert.ok(text(html).includes('Câu hỏi do AI soạn, 2 AI duyệt, chưa có người bản xứ duyệt.'), `${st.id}: ghi chú AI`);
  });
});

test('phát hành 2 bộ (SPEC-7 AC-7-4 v13): 2 trang bộ đề, /thi-thu/ có 2 thẻ, bỏ Thi giờ thật dùng ngân hàng, sitemap có 2 bộ', async () => {
  const { files } = await releaseBuild(2);
  assert.deepEqual(Object.keys(files).filter((f) => /^thi-thu\/de-[^/]+\/index\.html$/.test(f)).sort(), ['thi-thu/de-1/index.html', 'thi-thu/de-2/index.html']);
  const html = files['thi-thu/index.html'];
  assert.deepEqual([...html.matchAll(/data-set-card="([^"]+)"/g)].map((m) => m[1]), ['de-1', 'de-2']);
  assert.ok(html.includes('data-real="[]"') && !html.includes('data-start="real"'), 'bỏ Thi giờ thật dùng ngân hàng');
  assert.ok(html.includes('data-start="quick"'), 'Thi nhanh giữ nguyên');
  for (const id of ['de-1', 'de-2']) assert.ok(files['sitemap.xml'].includes(`thi-thu/${id}/`), id);
  const home = files['index.html'];
  assert.match(home, /href="\/bjt-learn\/thi-thu\/de-1\/">Bắt đầu Đề 1<\/a>/);
  assert.match(home, /href="\/bjt-learn\/thi-thu\/de-2\/">Bắt đầu Đề 2<\/a>/);
  assert.ok(home.includes('<span class="set-soon">Sắp phát hành</span>'), 'Đề 3 vẫn sắp phát hành');
});

// ---- SPEC-9: chế độ thi giống đề thật ----
test('mọi trang bộ đề trong dist (bộ phát hành thật, --draft: mọi bộ) ≤ 120 KB sau gzip (SPEC-9 AC-9-6 v3)', () => {
  const pages = setPages(dir).map((id) => `thi-thu/${id}/index.html`);
  if (!DRAFT) assert.ok(pages.length > 0, 'dist có bộ phát hành');
  for (const p of pages) {
    const html = read(dir, p);
    assert.ok(gzBytes(html) <= HTML_GZ_MAX, `${p}: ${gzBytes(html)} byte gzip (${Buffer.byteLength(html)} thô)`);
  }
});

test('TTS lỗi: chỉ báo "Đã mở lời thoại" khi lời thoại thấy được; chế độ thi (lời thoại trong đáp án ẩn) không báo (SPEC-9 AC-9-7 v4)', async () => {
  const app = readFileSync(join(root, 'src/assets/js/app.mjs'), 'utf8');
  const fb = app.match(/function fallback\(btn, text\) \{[\s\S]*?\n\}/)[0];
  assert.match(fb, /if \(transcript\) transcript\.open = true;/);
  assert.match(fb, /msg\.textContent = text \+ \(transcript\?\.offsetParent \? ' Đã mở lời thoại\.' : ''\);/);
  assert.equal((app.match(/Đã mở lời thoại/g) || []).length, 1, 'chỉ còn một chỗ ghi, có điều kiện');
  for (const m of ['Trình duyệt không hỗ trợ đọc.', 'Máy chưa có giọng tiếng Nhật.', 'Không tải được trình phát.', 'Không đọc được.']) assert.ok(app.includes(`'${m}'`), m);
  // chế độ thi: lời thoại chỉ nằm trong details.answer (máy thi ẩn khi đang làm) → offsetParent null → không báo
  const { files } = await releaseBuild(2);
  const listen = cardsOf(files['thi-thu/de-1/index.html']).filter((c) => c.includes('class="transcript"'));
  assert.ok(listen.length > 0);
  for (const c of listen) assert.ok(c.indexOf('class="transcript"') > c.indexOf('<details class="answer">'));
  // thẻ câu vẫn mang mảng kana đọc (v3 bỏ data-speak rỗng ở v4)
  assert.ok(listen.every((c) => /class="btn listen" data-speak="\[&quot;/.test(c)));
});

test('luật thi: lời thoại xem trong phần đáp án sau khi nộp, không còn "Xem lời thoại" (SPEC-9 AC-9-8 v3)', async () => {
  const { files } = await releaseBuild(2);
  for (const p of ['thi-thu/index.html', 'thi-thu/de-1/index.html']) {
    const rules = files[p].match(/<ul class="facts-list rules">([\s\S]*?)<\/ul>/)[1];
    assert.ok(!rules.includes('Xem lời thoại'), p);
    assert.ok(text(rules).includes('Lời thoại xem trong phần đáp án sau khi nộp bài'), p);
  }
});
const cardsOf = (html) => [...html.matchAll(/<article class="q-card"[\s\S]*?<\/article>/g)].map((m) => m[0]);
const beforeAnswer = (c) => c.split('<details class="answer">')[0];

test('chế độ thi: không có chú thích hình tiếng Việt và lời thoại trước phần đáp án; alt không tả cảnh (SPEC-9 AC-9-1, AC-9-2, AC-9-5)', async () => {
  const { MOCK_SCENE_ALT } = await import('../src/lib/render/components.mjs');
  const { files, sets } = await releaseBuild(2);
  const pages = [files['thi-thu/de-1/index.html'], (await releaseBuild(0)).files['thi-thu/index.html']];
  let withScene = 0, withAudio = 0;
  for (const html of pages) {
    for (const c of cardsOf(html)) {
      assert.match(c, /data-mode="mock"/);
      assert.ok(!c.includes('<figcaption><b>Hình minh hoạ'), 'không figcaption chú thích ở chế độ thi');
      const pre = beforeAnswer(c);
      assert.ok(!pre.includes('class="transcript"'), 'lời thoại không đứng trước phần đáp án');
      assert.ok(!pre.includes('scene-note'), 'chú thích không đứng trước phần đáp án');
      if (c.includes('<figure class="scene">')) {
        withScene += 1;
        const ans = c.slice(c.indexOf('<details class="answer">'));
        assert.match(noJa(ans), /<summary>Đáp án &amp; giải thích<\/summary>\s*<p class="scene-note"><b>Hình minh hoạ \(mô phỏng\):<\/b> [^<]+<\/p>/);
        assert.ok(ans.indexOf('scene-note') < ans.indexOf('Đáp án đúng'), 'chú thích trước dòng Đáp án đúng');
        const img = c.match(/<img class="scene-img"[^>]*>/);
        if (img) assert.ok(img[0].includes(`alt="${MOCK_SCENE_ALT}"`), 'alt cố định');
      }
      if (c.includes('class="listen-row"')) {
        withAudio += 1;
        assert.ok(c.slice(c.indexOf('<details class="answer">')).includes('class="transcript"'), 'lời thoại nằm trong phần đáp án');
      }
    }
  }
  assert.ok(withScene > 0 && withAudio > 0);
  assert.ok(MOCK_SCENE_ALT.length >= 30);
  // chú thích của câu thật nằm trong phần đáp án, alt không chứa scene.vi
  const q = sets[0].questions.find((x) => x.scene);
  const card = cardsOf(files['thi-thu/de-1/index.html']).find((c) => c.includes(`id="${q.id}"`));
  assert.ok(!(card.match(/<img class="scene-img"[^>]*>/)?.[0] ?? '').includes(q.scene.vi.slice(0, 20)));
  // chế độ luyện tập giữ nguyên: figcaption, alt tả cảnh, lời thoại ngoài đáp án, không scene-note
  const lv = read(dir, 'j4/index.html');
  const pc = cardsOf(lv);
  assert.ok(pc.some((c) => c.includes('<figcaption><b>Hình minh hoạ (mô phỏng):</b>')));
  assert.ok(pc.some((c) => beforeAnswer(c).includes('class="transcript"')));
  assert.ok(!lv.includes('scene-note') && !lv.includes(MOCK_SCENE_ALT) && !lv.includes('data-listen-only') && !lv.includes('listen-hint'));
});

test('chế độ thi: phần 1 (場面把握, 発言聴解, 総合聴解) chỉ nghe khi máy thi chạy, phần 2–3 giữ chữ; không JS chữ vẫn hiện (SPEC-9 AC-9-3, SPEC-14 AC-14-3)', async () => {
  const { files } = await releaseBuild(2);
  const cards = cardsOf(files['thi-thu/de-1/index.html']);
  const scene = cards.filter((c) => /data-part="1"/.test(c));
  const other = cards.filter((c) => !/data-part="1"/.test(c));
  assert.ok(scene.length > 0 && other.length > 0);
  assert.deepEqual([...new Set(scene.map((c) => /data-type="([^"]+)"/.exec(c)[1]))].sort(), ['場面把握', '発言聴解', '総合聴解'].sort(), 'đủ 3 dạng phần 1');
  for (const c of scene) {
    assert.match(c, /data-mode="mock" data-listen-only>/);
    assert.ok(c.includes('<p class="listen-hint">Nghe rồi chọn số 1–4.</p>'));
    assert.ok(!/<button[^>]*class="opt"[^>]*aria-label/.test(c), 'nút lựa chọn không có aria-label cố định');
    assert.ok(c.includes('class="stem"') && /class="opt"[^>]*><span class="num">/.test(c), 'chữ vẫn có trong HTML (không JS đọc được)');
  }
  for (const c of other) assert.ok(!c.includes('data-listen-only') && !c.includes('listen-hint'));
  const css = readFileSync(join(root, 'src/assets/mock.css'), 'utf8');
  assert.match(css, /\.q-card\[data-listen-only\] \.listen-hint \{ display: none;/);
  assert.match(css, /\.mock-js \.q-card\[data-listen-only\]:not\(\.is-correct, \.is-wrong\) \.listen-hint \{ display: block; \}/);
  assert.match(css, /\.mock-js \.q-card\[data-listen-only\]:not\(\.is-correct, \.is-wrong\) :is\(\.stem, \.opt \[lang="ja"\]\) \{ display: none; \}/);
  // chỉ ẩn khi có .mock-js: không luật ẩn stem nào thiếu tiền tố .mock-js
  for (const m of css.matchAll(/([^{}]*)\{[^}]*display: none[^}]*\}/g)) if (/\.stem/.test(m[1])) assert.match(m[1], /\.mock-js/);
  // máy thi gắn .mock-js và markCard thêm is-correct/is-wrong khi chấm
  const js = readFileSync(join(root, 'src/assets/js/study.mjs'), 'utf8');
  assert.match(js, /classList\.add\('mock-js'\)/);
  assert.match(js, /card\.classList\.add\(ok \? 'is-correct' : 'is-wrong'\)/);
});

test('chế độ thi: câu dẫn chung của 場面把握 tách khỏi từng câu, lời thoại sau khi nộp vẫn đủ (SPEC-14 AC-14-5)', async () => {
  // bộ đề thật (releaseBuild dùng bộ giả từ câu luyện, không có câu dẫn chung)
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const { buildSite } = await import('../src/lib/site.mjs');
  const c = loadContent(root);
  assert.ok(c.sets.some((st) => st.id === 'de-1'), 'có bộ đề thật de-1');
  const files = Object.fromEntries(buildSite(c, { siteUrl: SUB }).map((f) => [f.path, f.content]));
  const cards = cardsOf(files['thi-thu/de-1/index.html']);
  const attr = (c, n) => { const m = new RegExp(` ${n}="([^"]*)"`).exec(c); return m && m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'); };
  const scene = cards.filter((c) => /data-type="場面把握"/.test(c));
  const intros = new Set(scene.map((c) => attr(c, 'data-intro')));
  assert.equal(intros.size, 1, 'một câu dẫn chung cho mọi câu 場面把握');
  const intro = [...intros][0];
  assert.match(intro, /^しゃしんをみてください。/);
  for (const c of scene) {
    const speak = JSON.parse(attr(c, 'data-speak'));
    assert.ok(!speak.includes(intro), 'data-speak không còn câu dẫn');
    assert.match(speak[0], /^1。/, 'câu 場面把握 chỉ còn 4 lựa chọn');
    assert.ok(/class="transcript"[\s\S]*写真<rt>しゃしん<\/rt><\/ruby>を/.test(c), 'lời thoại sau khi nộp vẫn có câu dẫn');
  }
  for (const c of cards.filter((x) => /data-type="(発言聴解|総合聴解|状況把握|資料聴読解|総合聴読解)"/.test(x))) assert.equal(attr(c, 'data-intro'), null, 'dạng có lời đầu khác nhau: không có câu dẫn');
  // trang luyện level không có câu dẫn tách riêng
  assert.ok(!files['j4/index.html'].includes('data-intro'));
});
