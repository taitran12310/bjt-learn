// SPEC-19: hiển thị responsive, tương phản, font Nhật. Trang dựng trong bộ nhớ (không ghi dist/) và luật CSS/JS tương ứng.
// Bố cục thật ở 375 px / 1280 px và cây accessibility (read_page) ghi trong bằng chứng cổng test; chưa thử VoiceOver.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../scripts/lib/load.mjs';
import { buildSite } from '../src/lib/site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SUB = 'https://example.github.io/bjt-learn/';
const src = (p) => readFileSync(join(root, p), 'utf8');
const content = loadContent(root);
const files = Object.fromEntries(buildSite(content, { siteUrl: SUB }).map((f) => [f.path, f.content]));
const html = Object.entries(files).filter(([p]) => p.endsWith('.html'));
const style = src('src/assets/style.css');
const home = src('src/assets/home.css');
const mock = src('src/assets/mock.css');

/** Tỉ lệ tương phản WCAG giữa hai màu sRGB [r, g, b]. */
function contrast(a, b) {
  const lin = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const L = ([r, g, bl]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl);
  const [x, y] = [L(a), L(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

test('AC-19-1: ô bảng bẻ dòng theo từ (break-word thay anywhere), không keep-all/min-width, cột số kết quả không xuống dòng', () => {
  assert.match(style, /\nth, td \{ overflow-wrap: break-word; \}/);
  // v4: keep-all + min-width 20rem làm bảng tài liệu tiếng Nhật trong thẻ câu (khung 279 px) tràn ngang (cổng code)
  assert.doesNotMatch(style, /word-break: keep-all|\.table-scroll > table \{ min-width/);
  assert.match(mock, /\.mock-result :is\(td, thead th\) \{ white-space: nowrap; \}/);
  // bảng cấu trúc đề vừa khung ở 320–375 px (đo trên trình duyệt: 351/351 và 296/296)
  assert.match(home, /@media \(max-width: 480px\) \{ \.structure :is\(th, td\) \{ padding: \.5em \.4em; \} \}/);
  assert.match(home, /@media \(max-width: 380px\) \{\n {2}\.structure \{ font-size: \.9rem; \}/);
  assert.match(files['bjt-la-gi/index.html'], /assets\/home\.css"/, '/bjt-la-gi/ tải home.css');
  assert.doesNotMatch(style, /word-break: break-all/);
  // v6: bảng tài liệu nhiều cột số vừa khung ở 375 px (đo 17 trang: 0 bảng tràn; trước đó 14 bảng tràn)
  const narrow = [...style.matchAll(/\n@media \(max-width: 720px\) \{\n[\s\S]*?\n\}\n/g)].map((m) => m[0]).find((b) => b.includes('.main-nav'));
  assert.match(narrow, /\n {2}\.document :is\(th, td\) \{ padding: \.3em 3px; font-size: \.85rem; \}\n/);
  assert.match(home, /\.score-table td:nth-child\(2\) \{ white-space: nowrap; \}/, 'cột điểm 600–800 không ngắt ở dấu gạch nối');
  assert.match(files['bjt-la-gi/index.html'], /<th scope="col">Level<\/th><th scope="col">Điểm<\/th>/, 'cột thứ 2 của bảng thang điểm là Điểm');
});

test('AC-19-2: phương án đúng/sai có dấu tích/chéo vẽ bằng CSS (không chỉ màu), không thêm chữ ẩn', () => {
  assert.match(style, /\.opt:is\(\.right, \.wrong\)::after \{ content: ""; flex: none;[^}]*margin: 0 4px 0 auto; \}/);
  assert.match(style, /\.opt\.right::after \{[^}]*border-width: 0 3px 3px 0; rotate: 45deg;/);
  assert.match(style, /\.opt\.wrong::after \{ background: linear-gradient\(45deg,[^}]*linear-gradient\(-45deg,/);
  assert.doesNotMatch(src('src/assets/js/core.mjs'), /visually-hidden|sr-only/, 'không thêm chữ ẩn');
});

test('AC-19-3: summary của đáp án và lời thoại có dấu mở/đóng xoay khi mở', () => {
  assert.match(style, /:is\(\.transcript, \.answer\) > summary::before \{ content: "";[^}]*border-left: 8px solid currentColor;/);
  assert.match(style, /:is\(\.transcript, \.answer\)\[open\] > summary::before \{ transform: rotate\(90deg\); \}/);
  assert.match(style, /:is\(\.transcript, \.answer\) > summary::-webkit-details-marker, \.lv-menu summary::-webkit-details-marker \{ display: none; \}/, 'Safari không hiện hai dấu');
});

test('AC-19-4: nav thu gọn ở 721–1160 px (SPEC-20: đo j1-plus tràn 1 mục ở 1121 px), mặt nạ chỉ khi is-scroll, mục đang mở cuộn vào tầm nhìn bằng scrollLeft', () => {
  assert.match(style, /@media \(min-width: 721px\) and \(max-width: 1160px\) \{ \.main-nav a \{ padding: 0 8px; \} \.header-row \{ gap: 4px 10px; \} \}/);
  const app = src('src/assets/js/app.mjs');
  // bỏ lớp trước khi đo: padding-right của is-scroll làm scrollWidth tăng
  assert.match(app, /nav\.classList\.remove\('is-scroll'\);\n\s+nav\.classList\.toggle\('is-scroll', nav\.scrollWidth > nav\.clientWidth \+ 1\);/);
  assert.match(app, /const cur = nav\.querySelector\('\[aria-current\]'\);\n\s+if \(cur\) nav\.scrollLeft \+= /);
  assert.doesNotMatch(app.slice(app.indexOf("const nav = document.querySelector('.main-nav')")).split('\n}')[0], /scrollIntoView/, 'không cuộn trang');
});

test('AC-19-5: nút trên banner nền tối mờ, chữ trắng ≥ 4.5:1 kể cả trên nền trắng; vòng focus sáng ≥ 3:1 so với nền tím', () => {
  const [, r, g, b, a] = home.match(/summary\) \{ background: rgba\((\d+), (\d+), (\d+), (\.\d+)\); color: var\(--on-accent\)/).map(Number);
  const over = (bg) => bg.map((v, i) => Number(a) * [r, g, b][i] + (1 - Number(a)) * v);
  assert.ok(contrast([255, 255, 255], over([255, 255, 255])) >= 4.5, `alpha ${a}`);
  const focus = home.match(/\.hero-banner, \.on-hero:not\(\.is-solid\) \{ --focus: #([0-9a-f]{6}); \}/)[1];
  const rgb = [0, 2, 4].map((i) => parseInt(focus.slice(i, i + 2), 16));
  assert.ok(contrast(rgb, [76, 29, 149]) >= 3 && contrast(rgb, [30, 12, 64]) >= 3, focus);
});

test('AC-19-6: placeholder ô tìm đủ tương phản ở cả hai theme (--muted trên --card)', () => {
  const hex = (name, scope) => scope.match(new RegExp(`${name}: #([0-9a-f]{6})`))[1];
  const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const light = style.slice(style.indexOf(':root'), style.indexOf('}', style.indexOf(':root')));
  const darkAt = style.indexOf('[data-theme="dark"]');
  const dark = style.slice(darkAt, style.indexOf('}', darkAt));
  for (const [n, sc] of [['sáng', light], ['tối', dark]]) {
    const c = contrast(rgb(hex('--muted', sc)), rgb(hex('--card', sc)));
    assert.ok(c >= 4.5, `${n}: ${c.toFixed(2)}`);
  }
});

test('AC-19-7: :lang(ja) dùng font Nhật; ふりがな trong span lang=ja (HTML và JS); nguồn và lưu ý tiếng Nhật có lang=ja', () => {
  assert.match(style, /:lang\(ja\) \{ font-family: "Hiragino Sans", "Yu Gothic UI", "Noto Sans JP", Meiryo, var\(--font\); \}/);
  assert.match(src('src/assets/js/app.mjs'), /b\.innerHTML = `<span><span lang="ja">ふりがな<\/span>: \$\{on \? 'Bật' : 'Tắt'\}<\/span>`;/);
  for (const [p, h] of html.filter(([, x]) => x.includes('class="site-header'))) {
    assert.ok(!/>ふりがな:/.test(h), `${p}: ふりがな chưa có lang`);
    // nhãn bọc trong một span: .furi-toggle là inline-flex có gap, tách đôi sẽ hở trước dấu hai chấm
    assert.ok(h.includes('<span><span lang="ja">ふりがな</span>: Bật</span></button>'), `${p}: nhãn ふりがな chưa bọc một span`);
    for (const m of h.matchAll(/<p class="disclaimer">[\s\S]*?<\/p>/g)) {
      const bare = m[0].replace(/<span lang="ja">[^<]*<\/span>/g, '');
      assert.doesNotMatch(bare, /[\u3040-\u30ff\u3400-\u9fff]/, `${p}: chữ Nhật trong lưu ý thiếu lang`);
    }
    for (const a of h.matchAll(/<a href="[^"]*" rel="noopener"( lang="ja")?>([^<]*)<\/a>/g)) {
      if (/[\u3040-\u30ff\u3400-\u9fff]/.test(a[2])) assert.ok(a[1], `${p}: nguồn "${a[2]}" thiếu lang`);
    }
  }
});

test('AC-19-8, AC-19-9: ghi chú thang điểm cách dải nhãn, donut chữ nhỏ ở ≤ 380 px; hero level 70ch', () => {
  assert.match(home, /\.lv-note \{ margin: 14px 0 0;/);
  assert.match(home, /@media \(max-width: 380px\) \{[^@]*\.donut-hole span \{ font-size: \.68rem; \}/);
  assert.match(src('src/assets/level.css'), /\.level-hero :is\(\.lead, \.note\) \{ max-width: 70ch; \}/);
});

test('AC-19-10: footer không khe rộng, 404 đẩy footer xuống đáy, ngày nguồn không ngắt', () => {
  assert.match(style, /\.foot-meta li:not\(:has\(a\)\) \{ gap: \.3em; \}/);
  assert.match(style, /\.src time \{ white-space: nowrap; \}/);
  const extra = src('src/assets/extra.css');
  assert.match(extra, /body:has\(\.not-found, \.history\) \{ min-height: 100dvh; display: flex; flex-direction: column; \}/);
  assert.match(extra, /body:has\(\.not-found, \.history\) > main \{ flex: 1 0 auto; \}/);
  assert.match(files['404.html'], /assets\/extra\.css"/, '404 tải extra.css');
  const withSrc = html.find(([, h]) => h.includes('class="src'));
  assert.ok(withSrc && /<time datetime="\d{4}-\d{2}-\d{2}">/.test(withSrc[1]), 'ngày nguồn trong <time>');
});

test('AC-19-11: vùng chạm ≥ 44 px cho link lịch sử gần đây và nút phân trang', () => {
  assert.match(home, /\.recent-h a \{ display: inline-flex; align-items: center; min-height: 44px;/);
  assert.match(mock, /\.set-pager \.btn \{ min-width: 44px; justify-content: center; \}/);
});

test('AC-19-12: FAQ thu gọn dùng span role=heading aria-level=3, chữ khớp JSON-LD; không còn <summary><h3', () => {
  const h = files['index.html'];
  assert.ok(!h.includes('<summary><h3'), 'không còn h3 trong summary');
  const qs = [...h.matchAll(/<summary><span class="faq-q" role="heading" aria-level="3">([^<]*)<\/span><\/summary>/g)].map((m) => m[1]);
  assert.equal(qs.length, 4);
  const ld = JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((s) => s.replace(/<\/?script[^>]*>/g, '')).find((s) => s.includes('FAQPage')));
  const faq = (ld['@graph'] || [ld]).find((x) => x['@type'] === 'FAQPage');
  const unesc = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  assert.deepEqual(qs.map(unesc), faq.mainEntity.slice(0, 4).map((e) => e.name));
  assert.match(home, /details\.faq-item summary \.faq-q \{ margin: 0; font-size: 1\.12rem; font-weight: 700; line-height: 1\.3; \}/);
});

test('AC-19-13: ô chat có gợi ý Ctrl/⌘ + Enter và aria-describedby trỏ vùng phản hồi', () => {
  const ui = src('src/assets/js/chat-ui.mjs');
  assert.match(ui, /<label for="chat-input">Câu trả lời của bạn \(tiếng Nhật\) <small>Ctrl\/⌘ \+ Enter để gửi<\/small><\/label>/);
  assert.match(ui, /<textarea id="chat-input"[^>]* aria-describedby="chat-fb"/);
  assert.match(ui, /<div class="chat-fb\$\{fbClass\}" id="chat-fb" data-fb>/);
});

test('AC-19-14: luật CSS chỉ trang lịch sử/mẹo/404 nằm ở extra.css, chỉ trang cần mới tải', () => {
  for (const [p, h] of html) {
    const need = / data-history[ >]|class="(?:[^"]* )?(?:tip|not-found)[" ]/.test(h);
    assert.equal(h.includes('assets/extra.css"'), need, p);
  }
  assert.doesNotMatch(style, /\.not-found|\.tip[ .{-]/);
});
