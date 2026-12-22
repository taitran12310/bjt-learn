// SPEC-14: trải nghiệm thi giống đề thật. Hàm thuần (câu dẫn), thẻ câu dựng trong bộ nhớ, luật CSS và mã máy thi.
// Đo bố cục một màn hình, khoảng cách ruby và tự phát được kiểm trên trình duyệt pane (bằng chứng cổng test, docs/screenshots/spec14).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { typeIntros } from '../src/lib/render/pages.mjs';
import { questionCard } from '../src/lib/render/components.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(root, p), 'utf8');
const INTRO = '{写真|しゃしん}を{見|み}てください。';
const q = (id, type, part, first, extra = []) => ({
  id, type, part, stem: '{何|なに}ですか。', options: ['あ', 'い', 'う', 'え'], answer: 0,
  explanation: { correct: 'Vì…', options: ['a', 'b', 'c', 'd'] }, audio: [first, ...extra],
});
const N = (text) => ({ speaker: 'ナレーター', text });

test('AC-14-5: typeIntros chỉ nhận lời ナレーター giống nhau ở mọi câu (≥ 2 câu) của một dạng', () => {
  const qs = [
    q('a', '場面把握', 1, N(INTRO)), q('b', '場面把握', 1, N(INTRO)),
    q('c', '発言聴解', 1, N('{会議|かいぎ}です。')), q('d', '発言聴解', 1, N('{電話|でんわ}です。')),
    q('e', '総合聴解', 1, { speaker: '男', text: INTRO }), q('f', '総合聴解', 1, { speaker: '男', text: INTRO }),
    q('g', '状況把握', 2, N(INTRO)),
  ];
  assert.deepEqual(typeIntros(qs), { 場面把握: INTRO }, 'khác lời / không phải ナレーター / chỉ 1 câu: không có câu dẫn');
  assert.deepEqual(typeIntros([{ type: '語彙', part: 3 }, { type: '語彙', part: 3 }]), {}, 'câu đọc không có audio');
});

test('AC-14-3, AC-14-5: thẻ câu thi — phần 1 chỉ nghe, câu dẫn tách sang data-intro; trang luyện giữ nguyên', () => {
  const names = { 場面把握: 'Nắm bắt tình huống', 状況把握: 'Nắm bắt tình trạng' };
  const ctx = { sceneFiles: {}, urls: { path: (p) => `/${p}` } };
  const scene = q('s1', '場面把握', 1, N(INTRO), [N('{次|つぎ}です。')]);
  const mock = questionCard(ctx, scene, { index: 1, names, mode: 'mock', intro: INTRO });
  assert.match(mock, /data-mode="mock" data-listen-only>/);
  assert.ok(mock.includes(' data-intro="しゃしんをみてください。"'));
  const speak = JSON.parse(/data-speak="([^"]*)"/.exec(mock)[1].replace(/&quot;/g, '"'));
  assert.deepEqual(speak, ['つぎです。', '1。あ', '2。い', '3。う', '4。え'], 'bỏ câu dẫn, giữ lời riêng và 4 lựa chọn');
  assert.match(mock, /class="transcript"[\s\S]*写真<rt>しゃしん<\/rt>/, 'lời thoại sau khi nộp vẫn có câu dẫn');
  // câu có lời đầu khác câu dẫn: không tách
  const other = questionCard(ctx, q('s2', '場面把握', 1, N('{別|べつ}です。')), { index: 2, names, mode: 'mock', intro: INTRO });
  assert.ok(!other.includes('data-intro'));
  // trang luyện: không chỉ nghe, không tách câu dẫn
  const practice = questionCard(ctx, scene, { index: 1, names, intro: INTRO });
  assert.ok(!practice.includes('data-listen-only') && !practice.includes('data-intro') && practice.includes('しゃしんをみてください。'));
  // phần 2 khi thi: giữ chữ
  const p2 = questionCard(ctx, q('s3', '状況把握', 2, N(INTRO)), { index: 3, names, mode: 'mock' });
  assert.ok(!p2.includes('data-listen-only'));
});

test('AC-14-2, AC-14-4: show() chỉ focus, cuộn và tự bấm Nghe khi đổi câu; bắt đầu lần thi xoá câu dẫn đã nghe', () => {
  const js = src('src/assets/js/study.mjs');
  const show = js.slice(js.indexOf('function show()'), js.indexOf('function finish()'));
  assert.match(show, /const changed = id !== shownId;\n\s*if \(changed\) stopSpeech\(\);/);
  const tail = show.slice(show.indexOf('if (!changed) return;'));
  assert.ok(show.indexOf('if (!changed) return;') > 0 && show.indexOf('if (!changed) return;') < show.indexOf('.focus('), 'focus sau chốt changed');
  for (const s of ['head.focus({ preventScroll: true })', "card.scrollIntoView({ behavior: 'instant', block: 'start' })", "card.querySelector('[data-speak]')?.click()"]) assert.ok(tail.includes(s), s);
  assert.equal((show.match(/scrollIntoView|\.focus\(|\.click\(\)/g) || []).length, 3, 'không có focus/cuộn/phát nào trước chốt');
  // SPEC-20 AC-20-10: cuộn theo thẻ câu; thanh trạng thái đang dính nên cuộn theo nó thì trang đứng yên
  assert.doesNotMatch(show, /barEl\.scrollIntoView/);
  // chọn đáp án gọi show() với cùng câu
  assert.match(js, /state = mockAnswer\(state, opt\.closest\('\.q-card'\)\.dataset\.id, Number\(opt\.dataset\.i\)\);\n\s*return show\(\);/);
  const start = js.slice(js.indexOf('function start(m)'), js.indexOf("mock.addEventListener('click'"));
  assert.match(start, /mock\.dataset\.heard = '';/);
});

test('AC-14-5: nút Nghe đọc câu dẫn ở lần nghe đầu của dạng trong lần thi (tự phát hay bấm tay)', () => {
  const app = src('src/assets/js/app.mjs');
  const h = app.slice(app.indexOf("document.addEventListener('click', async (e) => {\n  const btn = e.target.closest('[data-speak]');"), app.indexOf('let playerMod'));
  assert.match(h, /const m = btn\.closest\('\[data-mock\]'\), t = btn\.dataset\.intro;/);
  assert.match(h, /if \(t && m && !\(m\.dataset\.heard \|\| ''\)\.includes\(t\)\) \{ lines\.unshift\(t\); if \(navigator\.userActivation\?\.isActive !== false\) m\.dataset\.heard = \(m\.dataset\.heard \|\| ''\) \+ t; \}/, 'không có thao tác người dùng (có thể bị chặn) thì chưa tính đã nghe');
  assert.ok(h.indexOf('lines.unshift(t)') > h.indexOf('if (!btn.offsetParent) return;') && h.indexOf('lines.unshift(t)') < h.indexOf('mod.play('), 'chỉ đánh dấu đã nghe khi thật sự phát');
});

test('AC-14-7: phím tắt mũi tên phải / trái / 1–4 chỉ khi đang thi, bỏ qua ô nhập và phím bổ trợ', () => {
  const js = src('src/assets/js/study.mjs');
  const k = js.slice(js.indexOf("document.addEventListener('keydown'"), js.indexOf('visibleOnly([]);\n}'));
  assert.match(k, /if \(!state \|\| state\.finished \|\| barEl\.hidden \|\| e\.ctrlKey \|\| e\.altKey \|\| e\.metaKey \|\| e\.target\.closest\?\.\('input, textarea, select, \[contenteditable\]'\)\) return;/);
  assert.match(k, /k === 'ArrowRight' \? nextBtn/);
  assert.match(k, /k === 'ArrowLeft' \? !prevBtn\.hidden && !prevBtn\.disabled && prevBtn/);
  assert.match(k, /\/\^\[1-4\]\$\/\.test\(k\) && \$\$\('\.opt', cards\[mockCurrentId\(state\)\]\)\[k - 1\]/);
  assert.match(k, /if \(b\) \{ e\.preventDefault\(\); b\.click\(\); \}/, 'đi qua nút thật: giữ hỏi xác nhận khi nộp');
});

test('AC-14-1, AC-14-6: ruby căn giữa; khi đang thi ẩn giới thiệu, hình theo màn hình, 4 số một hàng, điều hướng dính đáy', () => {
  assert.match(src('src/assets/style.css'), /^ruby \{ ruby-position: over; ruby-align: center; \}$/m);
  const css = src('src/assets/mock.css');
  assert.ok(css.includes('main:has(.mock-bar:not([hidden])) > :not(.mock), .mock:has(.mock-bar:not([hidden])) .mock-part > h3 { display: none; }'));
  assert.ok(css.includes('.mock-js .q-card[data-mode="mock"] .scene-img { width: auto; max-width: 100%; max-height: 30vh; }'));
  assert.ok(css.includes('.mock-js .q-card[data-listen-only]:not(.is-correct, .is-wrong) .options { grid-template-columns: repeat(4, minmax(0, 1fr)); }'));
  assert.ok(css.includes('.mock-nav:not([hidden]) { position: sticky; bottom: 0; z-index: 3;'), 'dính đáy ở mọi bề rộng (ngoài @media)');
  const narrow = css.slice(css.indexOf('@media (max-width: 999px)'));
  assert.ok(narrow.includes(':not([hidden], .is-correct, .is-wrong) { display: flex; flex-direction: column; }'), 'flex không đè thuộc tính hidden');
  assert.ok(narrow.includes('> .player { order: 1; }'));
});

test('AC-14-4, AC-14-7: luật thi ghi tự phát, nghe lại, câu dẫn một lần và phím tắt', () => {
  const pages = src('src/lib/render/pages.mjs');
  assert.ok(pages.includes('Câu nghe tự phát khi hiện câu; bấm ${icon(\'listen\')} Nghe để nghe lại. Câu dẫn của một dạng chỉ đọc ở lần nghe đầu.'));
  assert.ok(pages.includes('<li>Phím tắt: mũi tên phải sang câu tiếp, mũi tên trái về câu trước (phần 3), phím 1–4 chọn đáp án.</li>'));
  assert.ok(!pages.includes('trang không giới hạn số lần nghe'));
});
