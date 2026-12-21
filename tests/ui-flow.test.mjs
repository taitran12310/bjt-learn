// SPEC-18: luồng làm bài — focus, thông báo, xác nhận. Trang dựng trong bộ nhớ (không ghi dist/) và luật trong mã nguồn.
// Hành vi trên trình duyệt (focus thật, hết giờ phần khi tua Date.now, beforeunload) ghi trong bằng chứng cổng test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { loadContent } from '../scripts/lib/load.mjs';
import { buildSite } from '../src/lib/site.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SUB = 'https://example.github.io/bjt-learn/';
const src = (p) => readFileSync(join(root, p), 'utf8');
const content = loadContent(root);
const files = Object.fromEntries(buildSite(content, { siteUrl: SUB }).map((f) => [f.path, f.content]));
const quiz = src('src/assets/js/quiz.mjs');
const study = src('src/assets/js/study.mjs');
/** Thân hàm `name` trong study.mjs (từ khai báo tới khai báo function kế tiếp cùng mức). */
const fnBody = (code, name) => code.slice(code.indexOf(`function ${name}(`), code.indexOf('\n  function ', code.indexOf(`function ${name}(`) + 1));

test('AC-18-1: chấm xong một câu (chưa hết bài) thì focus dòng phản hồi, sau khi markCard đã ghi chữ', () => {
  const mark = quiz.indexOf('markCard(');
  const focus = quiz.indexOf("fb.focus({ preventScroll: true })");
  assert.ok(mark > 0 && focus > mark, 'focus sau markCard');
  assert.match(quiz, /const fb = card\.querySelector\('\.feedback'\);\n\s+if \(answered < total && fb\) \{ fb\.tabIndex = -1; fb\.focus\(\{ preventScroll: true \}\); \}/);
});

test('AC-18-2: xong câu cuối thì hộp hoàn thành nhận focus và cuộn vào giữa', () => {
  assert.match(quiz, /doneEl\.tabIndex = -1;\n\s+doneEl\.scrollIntoView\(\{ behavior: 'instant', block: 'center' \}\);\n\s+doneEl\.focus\(\{ preventScroll: true \}\);/);
});

test('AC-18-3: thanh điểm trang level ghi "Đã làm 0/n · Đúng 0" trong một span (không tách bởi gap), JS cập nhật data-answered', () => {
  for (const l of content.levels) {
    const html = files[`${l.id}/index.html`];
    const n = l.questions.length;
    assert.ok(html.includes(`<span>Đã làm <span data-answered>0</span>/${n} · Đúng <span data-score>0</span></span>`), `${l.id}: thanh điểm`);
  }
  assert.match(quiz, /const doneCountEl = quiz\.querySelector\('\[data-answered\]'\);/);
  assert.match(quiz, /if \(doneCountEl\) doneCountEl\.textContent = String\(answered\);/);
});

test('AC-18-4: Làm lại từ đầu hỏi confirm khi đang làm dở, sau khi xoá focus #qz-h', () => {
  assert.match(quiz, /if \(answered > 0 && answered < total && !window\.confirm\('Xoá các câu đã làm và làm lại từ đầu\?'\)\) return;/);
  assert.match(quiz, /const h = quiz\.querySelector\('#qz-h'\);\n\s+if \(h\) \{ h\.tabIndex = -1; h\.focus\(\{ preventScroll: true \}\); \}/);
  for (const l of content.levels) assert.match(files[`${l.id}/index.html`], /id="qz-h"/, l.id);
});

test('AC-18-5: khối kết quả nằm trước .mock-parts và ghi chú nhắc xem lại bên dưới (bộ đề và /thi-thu/)', () => {
  const pages = Object.keys(files).filter((p) => /^thi-thu\/(de-\d+\/)?index\.html$/.test(p));
  assert.ok(pages.length >= 2, pages.join());
  for (const p of pages) {
    const html = files[p];
    const r = html.indexOf('class="mock-result"');
    const parts = html.indexOf('class="mock-parts"');
    assert.ok(r > 0 && parts > 0 && r < parts, `${p}: kết quả trước .mock-parts`);
    assert.ok(html.includes('Xem lại đáp án từng câu ở bên dưới.'), `${p}: ghi chú`);
  }
});

test('AC-18-6: thẻ thi thử không có role=status trên .feedback; thẻ luyện tập vẫn có', () => {
  const fbs = (html) => [...html.matchAll(/<p class="feedback"[^>]*>/g)].map((m) => m[0]);
  const level = fbs(files['j4/index.html']);
  assert.ok(level.length > 0 && level.every((t) => t === '<p class="feedback" role="status" aria-live="polite">'), 'trang level giữ vùng live');
  const mockPage = fbs(files['thi-thu/de-1/index.html']);
  assert.ok(mockPage.length >= 80 && mockPage.every((t) => t === '<p class="feedback">'), 'thẻ thi không có vùng live');
  const html = files['thi-thu/de-1/index.html'];
  assert.ok(html && !/class="feedback" role="status"/.test(html), 'trang bộ đề không có feedback live');
});

test('AC-18-7, AC-18-8: vùng tiến độ chỉ ghi khi đổi câu; phần 3 tô vạch và --done theo đáp án', () => {
  const show = fnBody(study, 'show');
  assert.match(show, /if \(changed\) progressEl\.innerHTML = /);
  assert.doesNotMatch(show.replace(/if \(changed\) progressEl\.innerHTML/, ''), /progressEl\.(innerHTML|textContent) =/, 'không ghi vùng status ở nhánh khác');
  assert.match(show, /const back = cur\.part === 3;/);
  assert.match(show, /back && t !== 'cur' \? \(cur\.ids\[i\] in state\.answers \? 'done' : 'todo'\) : t/);
  assert.match(show, /const done = cur\.ids\.filter\(\(x\) => x in state\.answers\)\.length;/);
  assert.match(show, /--done', `\$\{Math\.round\(\(\(back \? done : state\.q \+ 1\) \/ cur\.ids\.length\) \* 100\)\}%`/);
});

test('AC-18-9: hết giờ phần thì câu đầu phần mới báo "Hết giờ phần N, đã sang phần N+1." ở noback và vùng status', () => {
  assert.match(study, /if \(!state\.finished\) skipId = mockCurrentId\(state\);/);
  const show = fnBody(study, 'show');
  assert.match(show, /const skip = id === skipId \? `Hết giờ phần \$\{plan\[state\.p - 1\]\.part\}, đã sang phần \$\{cur\.part\}\. ` : '';/);
  // vùng status đọc câu này nhưng ẩn khỏi màn hình (lớp .skip có sẵn) để thanh dính trên không cao thêm (đo ở 375 px: 159 px)
  assert.match(show, /progressEl\.innerHTML = `<span class="skip">\$\{skip\}<\/span><small>/);
  // rời câu đầu phần mới thì xoá, quay lại (phần 3) không báo lại
  assert.match(show, /if \(changed && !skip\) skipId = 0;/);
  assert.match(show, /noBackEl\.textContent = skip \|\| \(back \? '' : `Phần \$\{cur\.part\} không quay lại câu trước\.`\);/);
  assert.match(fnBody(study, 'start'), /skipId = null;/);
});

test('AC-18-10: cả hai đường nộp bài hỏi kèm số câu chưa trả lời', () => {
  assert.match(study, /return window\.confirm\(`\$\{k \? `Còn \$\{k\} câu chưa trả lời\. ` : ''\}Nộp bài\?`\);/);
  assert.match(study, /if \(e\.target\.closest\('\[data-submit\]'\)\) \{\n\s+if \(sure\(\)\) finish\(\);/);
  assert.match(study, /if \(last && !sure\(\)\) return undefined;/);
  assert.equal((study.match(/window\.confirm\(/g) || []).length, 1, 'chỉ một hộp xác nhận, dùng chung');
});

test('AC-18-11, AC-18-12: beforeunload chỉ khi đang thi; Làm lại focus nút bắt đầu', () => {
  assert.match(study, /window\.addEventListener\('beforeunload', \(e\) => \{ if \(state && !state\.finished\) \{ e\.preventDefault\(\); e\.returnValue = ''; \} \}\);/);
  assert.match(study, /startEl\.querySelector\('\[data-start\]'\)\?\.focus\(\{ preventScroll: true \}\);/);
});

test('AC-18-13, AC-18-14: scroll-padding khi đang thi; nút điều hướng không gãy dòng; noback rỗng ẩn', () => {
  const css = src('src/assets/mock.css');
  assert.match(css, /html:has\(\.mock-nav:not\(\[hidden\]\)\) \{ scroll-padding: calc\(var\(--hdr, 64px\) \+ 96px\) 0 96px; \}/);
  assert.match(css, /\.mock-nav \.btn \{ white-space: nowrap; \}/);
  assert.match(css, /\.mock-noback:empty \{ display: none; \}/);
});

test('AC-18-15: nút Nghe dừng rồi mới phát (đọc lại từ lời đầu)', () => {
  // gán dừng trước: setState so với p.s, nên đang đọc lời đầu vẫn thấy stopped → playing và đọc lại (review cổng code)
  assert.match(src('src/assets/js/player.mjs'), /p\.s = playerStop\(p\.s\);\n {2}setState\(p, playerPlay\(p\.s\)\);/);
});

test('AC-18-16: style.css không thêm z-index ≥ 20 nào so với bản đã commit (ngoài header)', () => {
  const high = (css) => [...css.matchAll(/([^{}]+)\{[^}]*z-index:\s*(\d+)/g)].filter((m) => Number(m[2]) >= 20 && !/header/.test(m[1])).map((m) => `${m[1].trim()}:${m[2]}`);
  const before = execSync('git show HEAD:src/assets/style.css', { cwd: root, encoding: 'utf8' });
  assert.deepEqual(high(src('src/assets/style.css')), high(before));
});
