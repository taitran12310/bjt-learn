// SPEC-13: thanh tiến độ trình phát, nhóm chọn tốc độ, nút level ≤ 380 px, menu chính mobile, level.css.
// Hàm thuần + HTML dựng trong bộ nhớ + luật CSS; căn giữa nút kéo, kích thước chạm và bàn phím còn được kiểm trên trình duyệt
// pane (bằng chứng cổng test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../scripts/lib/load.mjs';
import { buildSite } from '../src/lib/site.mjs';
import { LEVEL_IDS } from '../src/lib/schema.mjs';
import { clonedSet } from './fixtures/mock-sets.mjs';
import { playerInit, playerPlay, playerSeek, playerLineEnd, playerSeekPct, playerSetRate, speedGroup, SPEECH_RATES } from '../src/assets/js/player.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(root, p), 'utf8');
const noComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
/** Khối @media (cân ngoặc) bắt đầu bằng đầu đề cho trước. */
const mediaBlock = (css, head) => {
  const i = css.indexOf(head);
  assert.ok(i >= 0, head);
  let d = 0, j = css.indexOf('{', i);
  for (; j < css.length; j++) { d += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0; if (!d) break; }
  return css.slice(i, j + 1);
};

test('AC-13-1: .pseek appearance none, rãnh 6px gradient --p chung cho webkit/moz, nút kéo 16px căn giữa', () => {
  const css = noComments(src('src/assets/player.css'));
  const rule = (sel) => css.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`))?.[1] ?? assert.fail(`thiếu ${sel}`);
  const seek = rule('.pseek');
  assert.match(seek, /-webkit-appearance: none; appearance: none/);
  assert.match(seek, /--t: linear-gradient\(90deg, var\(--accent\) var\(--p, 0%\), color-mix\(in srgb, var\(--ink\) 18%, transparent\) 0\)/);
  assert.doesNotMatch(seek, /accent-color/, 'không trộn accent-color gốc với rãnh tự vẽ');
  for (const t of ['.pseek::-webkit-slider-runnable-track', '.pseek::-moz-range-track']) {
    assert.match(rule(t), /height: 6px;.*background: var\(--t\)/, t);
  }
  const wk = rule('.pseek::-webkit-slider-thumb');
  assert.match(wk, /-webkit-appearance: none; width: 16px; height: 16px; margin-top: -5px/, '(6 − 16) / 2 = −5');
  const moz = rule('.pseek::-moz-range-thumb');
  assert.match(moz, /width: 16px; height: 16px; border: 0/);
  // luật webkit và moz tách riêng (gộp một selector thì trình duyệt bỏ cả luật)
  assert.doesNotMatch(css, /-webkit-[^{]*,[^{]*-moz-|-moz-[^{]*,[^{]*-webkit-/);
});

test('AC-13-2: phần tô = vị trí nút kéo (index / (n − 1)); n = 1 → 0 hoặc 100 khi hết', () => {
  let s = playerPlay(playerInit(6));
  assert.equal(playerSeekPct(s), 0);
  assert.equal(playerSeekPct(playerSeek(s, 3)), 60); // ảnh người dùng "Lời 4/6": nút 60 %, tô phải 60 %
  assert.equal(playerSeekPct(playerSeek(s, 5)), 100);
  s = playerSeek(s, 5);
  assert.equal(playerSeekPct(playerLineEnd(playerPlay(s))), 100);
  const one = playerPlay(playerInit(1));
  assert.equal(playerSeekPct(one), 0);
  assert.equal(playerSeekPct(playerLineEnd(one)), 100);
  assert.equal(playerSeekPct(playerInit(0)), 0);
  // render dùng playerSeekPct cho --p
  assert.match(src('src/assets/js/player.mjs'), /setProperty\('--p', `\$\{playerSeekPct\(s\)\.toFixed\(1\)\}%`\)/);
});

test('AC-13-3: nhóm radio tốc độ — radiogroup có nhãn, 4 radio cùng tên riêng, mặc định 1× (SPEC-15 AC-15-1), không còn <select>', () => {
  const html = speedGroup(7);
  assert.match(html, /^<div class="pspeed" role="radiogroup" aria-label="Tốc độ đọc">/);
  const radios = [...html.matchAll(/<input type="radio" name="([^"]+)" value="([^"]+)"( checked)?>/g)];
  assert.deepEqual(radios.map((m) => Number(m[2])), [...SPEECH_RATES]);
  assert.deepEqual(new Set(radios.map((m) => m[1])), new Set(['pr7']));
  assert.deepEqual(radios.filter((m) => m[3]).map((m) => m[2]), ['1']);
  assert.deepEqual([...html.matchAll(/<span>([^<]+)<\/span>/g)].map((m) => m[1]), ['0,7×', '0,9×', '1×', '1,2×']);
  assert.notEqual(speedGroup(1).match(/name="([^"]+)"/)[1], speedGroup(2).match(/name="([^"]+)"/)[1], 'mỗi trình phát một nhóm');
  const js = src('src/assets/js/player.mjs');
  assert.doesNotMatch(js, /<select|<option/);
  assert.match(js, /speedGroup\(uid\+\+\)/);
  assert.match(js, /querySelector\(`\.pspeed \[value="\$\{s\.rate\}"\]`\)\.checked = true/, 'render đánh dấu radio theo s.rate');
  assert.match(js, /querySelector\('\.pspeed'\)\.addEventListener\('change', \(ev\) => setState\(p, playerSetRate\(p\.s, Number\(ev\.target\.value\)\)\)\)/);
  assert.equal(playerSetRate(playerInit(2), 1.2).rate, 1.2);
});

test('AC-13-4: radio ẩn bằng opacity (vẫn focus được), nhãn ≥ 44×44, mục chọn nền --grad, focus thấy được', () => {
  const css = noComments(src('src/assets/player.css'));
  assert.match(css, /\.pspeed input \{ position: absolute; opacity: 0;/);
  assert.doesNotMatch(css, /\.pspeed input \{[^}]*(display: none|visibility: hidden)/);
  assert.match(css, /\.pspeed span \{[^}]*min-width: 44px; height: 44px;/);
  assert.match(css, /\.pspeed :checked \+ span \{ background: var\(--grad\); color: var\(--on-accent\); \}/);
  assert.match(css, /\.pspeed :focus-visible \+ span \{ outline: 3px solid var\(--focus\)/);
  assert.doesNotMatch(css, /select/);
});

test('AC-13-5: bản in vẫn ẩn trình phát; player.css vẫn tải cùng player.mjs', () => {
  assert.match(src('src/assets/player.css'), /@media print \{ \.player \{ display: none; \} \}/);
  assert.match(src('src/assets/js/player.mjs'), /new URL\('\.\.\/player\.css', import\.meta\.url\)/);
});

const content = loadContent(root);
const practice = content.levels.flatMap((l) => l.questions);
const site = Object.fromEntries(buildSite({ ...content, sets: [clonedSet('de-1', practice)] }, { siteUrl: 'https://example.github.io/bjt-learn/' })
  .map((f) => [f.path, f.content]));

test('AC-13-6: ≤ 380 px chỉ ẩn chữ "Level" khi có chấm + tên level đi kèm; trang khác giữ "Level ▾"', () => {
  const block = mediaBlock(noComments(src('src/assets/style.css')), '@media (max-width: 380px)');
  assert.match(block, /\.lv-word:has\(~ \.dot\) \{ position: absolute;/);
  assert.doesNotMatch(block, /\.lv-word \{/, 'không ẩn chữ ở mọi trang');
  const summary = (html) => html.match(/<summary>([\s\S]*?)<ul>/)[1];
  assert.doesNotMatch(summary(site['index.html']), /class="dot"/, 'trang chủ: không có chấm → chữ Level hiện');
  for (const id of LEVEL_IDS) assert.match(summary(site[`${id}/index.html`]), /<span class="lv-word">Level<\/span> <span class="dot"/, id);
});

test('AC-13-7 (SPEC-19 AC-19-4 thay một phần): ≤ 720 px menu chính mờ mép phải + đệm phải; ngoài media chỉ .main-nav.is-scroll có mask', () => {
  const css = noComments(src('src/assets/style.css'));
  const blocks = [...css.matchAll(/@media \(max-width: 720px\)/g)].map((m) => mediaBlock(css.slice(m.index), '@media (max-width: 720px)'));
  assert.ok(blocks.some((b) => /\.main-nav \{[^}]*padding-right: 16px; mask-image: linear-gradient\(90deg, #000 calc\(100% - 24px\), transparent\)/.test(b)));
  const outside = blocks.reduce((c, b) => c.replace(b, ''), css);
  // SPEC-19 AC-19-4: ngoài media ≤ 720 px, mặt nạ chỉ được phép ở đúng luật .main-nav.is-scroll (app.mjs đặt khi nav tràn)
  const masks = [...outside.matchAll(/([^{}]+)\{[^}]*mask-image/g)].map((m) => m[1].trim());
  assert.deepEqual(masks, ['.main-nav.is-scroll'], 'không có mask-image nào khác ngoài media');
  assert.match(outside, /\.main-nav\.is-scroll \{ padding-right: 16px; mask-image: linear-gradient\(90deg, #000 calc\(100% - 24px\), transparent\); \}/);
  const app = src('src/assets/js/app.mjs');
  assert.match(app, /nav\.classList\.toggle\('is-scroll', nav\.scrollWidth > nav\.clientWidth \+ 1\)/);
  assert.match(app, /window\.addEventListener\('resize', fit\)/);
});

test('AC-13-8: level.css chỉ gắn ở 5 trang level; luật trang level không còn trong style.css', () => {
  const pages = Object.entries(site).filter(([p]) => p.endsWith('.html'));
  const withLevel = pages.filter(([, html]) => html.includes('assets/level.css"')).map(([p]) => p).sort();
  assert.deepEqual(withLevel, LEVEL_IDS.map((id) => `${id}/index.html`).sort());
  const style = noComments(src('src/assets/style.css'));
  const level = noComments(src('src/assets/level.css'));
  for (const sel of ['.level-hero {', '.score-bar {', '.quiz-done {', '.vocab-grid {', '.stage-pill {', '.praise-icon {', '.eyebrow {']) {
    assert.ok(!style.includes(sel), `style.css còn ${sel}`);
    assert.ok(level.includes(sel), `level.css thiếu ${sel}`);
  }
  // trang không tải level.css thì không dùng lớp nào chỉ có trong level.css
  const only = [...new Set([...level.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]))].filter((c) => !new RegExp(`\\.${c}\\b`).test(style));
  for (const [p, html] of pages.filter(([, h]) => !h.includes('assets/level.css"'))) {
    const used = only.filter((c) => new RegExp(`class="(?:[^"]* )?${c}(?: [^"]*)?"`).test(html));
    assert.deepEqual(used, [], `${p} dùng lớp của level.css`);
  }
});

test('AC-13-9: tài liệu phân tích + kế hoạch hình đủ mục; không thêm hình mới', () => {
  const doc = src('docs/ui-ux-phan-tich-va-ke-hoach-hinh.md');
  for (const h of ['## 1. Người dùng và thói quen', '## 2. Gu thẩm mĩ hiện tại', '## 3. Nguyên tắc thiết kế', '## 4. Kế hoạch hình']) assert.ok(doc.includes(h), h);
  assert.match(doc, /\| # \| File \(đích\) \| Dùng ở đâu \| Kích thước xuất \| Prompt/);
  assert.match(doc, /FLUX\.2 \[klein\] 4B/);
  const rows = doc.split('\n').filter((l) => /^\| [A-D]\d \|/.test(l));
  assert.ok(rows.length >= 10, `số hình ${rows.length}`);
  for (const r of rows) assert.equal(r.split('|').length - 2, 6, r.slice(0, 40));
});
