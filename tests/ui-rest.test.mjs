// SPEC-20: các lỗi UI/UX còn lại. Trang dựng trong bộ nhớ, DOM giả cho JS, và luật CSS tương ứng.
// Số đo bố cục thật (iframe 320–1300 px) và ảnh trước/sau ghi trong bằng chứng cổng test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../scripts/lib/load.mjs';
import { buildSite } from '../src/lib/site.mjs';
import { documentBlock } from '../src/lib/render/components.mjs';
import { mockInit, mockGoto, mockAnswer } from '../src/assets/js/core.mjs';
import { levelTable } from '../src/assets/js/sets.mjs';
import { mountChooser } from '../src/assets/js/sets-ui.mjs';
import { mountQuiz } from '../src/assets/js/quiz.mjs';
import { init as initHome } from '../src/assets/js/home.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(root, p), 'utf8');
const files = Object.fromEntries(buildSite(loadContent(root), { siteUrl: 'https://example.github.io/bjt-learn/' }).map((f) => [f.path, f.content]));
const style = src('src/assets/style.css');
const mock = src('src/assets/mock.css');
const level = src('src/assets/level.css');
const LEVELS = ['j4', 'j3', 'j2', 'j1', 'j1-plus'];
const sets = Object.keys(files).filter((p) => /^thi-thu\/de-\d+\/index\.html$/.test(p));
const rule = (css, sel) => { const i = css.indexOf(`${sel} {`); assert.ok(i >= 0, sel); return css.slice(i, css.indexOf('}', i) + 1); };

test('AC-20-1: trạng thái tương tác dùng --brand, màu level (--accent) chỉ ở phần trang trí', () => {
  assert.match(style, /\.opt:hover:not\(:disabled\) \{ border-color: var\(--brand\);/);
  assert.match(style, /\.opt\[aria-pressed="true"\] \{ border-color: var\(--brand\);/);
  assert.match(style, /\.btn, \.furi-toggle, \.theme-toggle, \.lv-menu summary \{[^}]*border: 2px solid var\(--brand\);/);
  assert.match(rule(level, '.quiz-done'), /border: 3px solid var\(--brand\)/);
  assert.match(src('src/assets/player.css'), /\n\.player \{ --accent: var\(--brand\);/);
  // mọi chỗ còn dùng --accent trong CSS của trang level là trang trí
  const left = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{[^{}]*var\(--accent\)[^{}]*\}/g)].map((m) => m[1].trim());
  assert.deepEqual(left(style), ['.badge', '.chart .bar']);
  assert.deepEqual(left(level).sort(), ['.focus li::before', '.vocab']);
});

test('AC-20-2: hero có liên kết tới Từ vựng và Luyện tập với số đúng', () => {
  for (const id of LEVELS) {
    const h = files[`${id}/index.html`];
    const hero = h.slice(h.indexOf('class="level-hero"'), h.indexOf('id="fo-h"'));
    const words = (h.match(/<div class="vocab" /g) || []).length;
    const qs = (h.match(/<article class="q-card"/g) || []).length;
    assert.ok(hero.includes(`<a class="btn" href="#vo-h">Từ vựng (${words} từ)</a> <a class="btn" href="#qz-h">Luyện tập (${qs} câu)</a>`), id);
    assert.ok(h.includes('<h2 id="vo-h">') && h.includes('<h2 id="qz-h">'), id);
  }
});

/** DOM giả vừa đủ cho mountQuiz: n câu, 2 nút Làm lại, hộp hoàn thành. */
function fakeQuiz(n) {
  const node = (o = {}) => ({ hidden: false, textContent: '', innerHTML: '', ev: {}, addEventListener(t, f) { this.ev[t] = f; }, focus() { doc.focused = this; }, scrollIntoView() { doc.scrolled = this; }, ...o });
  const doc = {};
  const cards = Array.from({ length: n }, (_, i) => {
    const cls = new Set();
    const c = node({ id: `q${i}`, cls, classList: { contains: (x) => cls.has(x) } });
    c.head = node({ closest: () => c });
    c.fb = node();
    c.querySelector = () => c.fb;
    return c;
  });
  const wrong = node({ hidden: true });
  const resets = [node(), node()];
  const done = node({ hidden: true });
  const map = { '[data-wrong]': wrong, '[data-done]': done, '[data-done-body]': node(), '[data-score]': node(), '[data-answered]': node(), '[data-stars]': node(), '#qz-h': node() };
  const quiz = node({ dataset: { level: 'j4', total: String(n) } });
  quiz.querySelector = (s) => (s === '.q-card.is-wrong .q-head' ? cards.find((c) => c.cls.has('is-wrong'))?.head : map[s]);
  const store = { get: () => null, set() {} };
  mountQuiz(quiz, {
    store, $$: (s) => (s === '[data-reset]' ? resets : cards), touchStreak: () => ({ count: 1 }),
    markCard: (c, i) => { c.cls.add(i === 0 ? 'is-correct' : 'is-wrong'); return i === 0; }, resetCard: (c) => c.cls.clear(),
  });
  const answer = (i, choice) => quiz.ev.click({ target: { closest: () => ({ disabled: false, dataset: { i: String(choice) }, closest: () => cards[i] }) } });
  return { doc, cards, wrong, resets, done, answer };
}

test('AC-20-3: hộp hoàn thành có Xem câu sai (chỉ khi sai), Làm lại, bước tiếp; nút dưới ẩn khi hộp hiện', () => {
  const f = fakeQuiz(3);
  f.answer(0, 0); f.answer(1, 2);
  assert.equal(f.resets[1].hidden, false, 'đang làm dở: nút dưới vẫn có');
  f.answer(2, 1);
  assert.deepEqual([f.done.hidden, f.wrong.hidden, f.resets[1].hidden], [false, false, true]);
  f.wrong.ev.click();
  assert.equal(f.doc.focused, f.cards[1].head, 'focus thẻ sai đầu tiên');
  assert.equal(f.doc.scrolled, f.cards[1]);
  f.resets[0].ev.click();
  assert.deepEqual([f.done.hidden, f.resets[1].hidden, f.cards[1].cls.size], [true, false, 0], 'nút trong hộp làm lại được');
  for (let i = 0; i < 3; i++) f.answer(i, 0);
  assert.equal(f.wrong.hidden, true, 'đúng hết: không có Xem câu sai');
  LEVELS.forEach((id, i) => {
    const h = files[`${id}/index.html`];
    const box = h.slice(h.indexOf('data-done hidden'), h.indexOf('</section>', h.indexOf('data-done hidden')));
    const to = LEVELS[i + 1] ?? 'thi-thu';
    assert.match(box, /data-wrong hidden>Xem câu sai<\/button> <button type="button" class="btn" data-reset>Làm lại từ đầu<\/button>/, id);
    assert.ok(box.includes(`<a class="btn primary" href="/bjt-learn/${to}/">`), `${id} → ${to}`);
    assert.equal((h.match(/data-reset>/g) || []).length, 2, id);
  });
});

test('AC-20-3, AC-20-14: .btn có display riêng nên phải có luật ẩn khi mang hidden', () => {
  assert.match(style, /\.btn[^{]*\{[^}]*display: inline-flex/);
  assert.ok(style.includes(':is(.btn, .mock-nav *)[hidden] { display: none; }'));
  assert.match(level, /\n\.quiz \.q-card \{ scroll-margin-top: 48px; \}/, 'Xem câu sai: số câu không nằm dưới thanh điểm');
});

test('AC-20-4: chữ từ vựng không có ruby; cách đọc một dòng, ẩn bằng visibility khi tắt furigana', () => {
  for (const id of LEVELS) {
    const h = files[`${id}/index.html`];
    const words = [...h.matchAll(/<p class="vocab-word" lang="ja">([\s\S]*?)<\/p>/g)].map((m) => m[1]);
    assert.ok(words.length > 0 && words.every((w) => !w.includes('<')), id);
    assert.equal((h.match(/<p class="vocab-reading" lang="ja">[^<]+<\/p>/g) || []).length, words.length, id);
  }
  assert.match(level, /\n\.no-furigana \.vocab-reading \{ visibility: hidden; \}/);
});

test('AC-20-5, AC-20-7: ≤ 1100 px header hai hàng, thứ tự Tab theo thứ tự nhìn; màn ngang thấp một hàng', () => {
  const i = style.indexOf('@media (max-width: 1100px) {');
  const block = style.slice(i, style.indexOf('\n}\n', i));
  assert.match(block, /\.header-row \{ flex-wrap: wrap;[^}]*reading-flow: flex-visual; \}/);
  assert.match(block, /\.main-nav \{ order: 3; flex-basis: 100%; \}/);
  assert.match(block, /\.brand \{ margin-right: auto; \}/);
  assert.doesNotMatch(block, /mask-image/, 'mặt nạ chỉ ở ≤ 720 px hoặc khi is-scroll');
  const land = style.indexOf('@media (max-height: 500px) and (orientation: landscape) {');
  assert.ok(land > i, 'màn ngang thấp ghi đè sau');
  assert.match(style.slice(land), /^[^\n]*\n {2}\.header-row \{ flex-wrap: nowrap; \}\n {2}\.main-nav \{ order: 0; flex-basis: 0; \}/);
});

test('AC-20-6: nút furigana không có aria-pressed; trạng thái đọc từ lớp no-furigana', () => {
  for (const [p, h] of Object.entries(files)) if (p.endsWith('.html')) assert.doesNotMatch(h.match(/<button[^>]*data-furigana-toggle[^>]*>/)[0], /aria-pressed|aria-label/, p);
  const app = src('src/assets/js/app.mjs');
  const furi = app.slice(app.indexOf('function applyFurigana'), app.indexOf('/* ---------- đọc lời thoại'));
  assert.doesNotMatch(furi, /aria-pressed/);
  assert.match(furi, /classList\.toggle\('no-furigana', !on\);/);
  assert.match(furi, /\$\{on \? 'Bật' : 'Tắt'\}/);
  assert.match(furi, /const on = document\.documentElement\.classList\.contains\('no-furigana'\);\n\s+store\.set\('furigana', on\);\n\s+applyFurigana\(on\);/);
});

test('AC-20-8: đang thi trên màn cao ≤ 500 px thì header trôi, thanh trạng thái sát mép trên; chỉ khi đang thi', () => {
  const b = mock.slice(mock.indexOf('@media (max-height: 500px) {'));
  assert.match(b, /html:has\(\.mock-nav:not\(\[hidden\]\)\) \.site-header \{ position: relative; \}/, 'trôi theo trang mà menu Level vẫn nằm trên thanh trạng thái');
  assert.match(b, /\.mock-bar \{ top: 0; scroll-margin-top: -72px;/);
  assert.match(b, /html:has\(\.mock-nav:not\(\[hidden\]\)\) \{ scroll-padding: 72px 0 64px; \}/);
  assert.ok(mock.indexOf('@media (max-height: 500px) {') > mock.lastIndexOf('@media (max-width: 719px)'), 'đứng sau luật màn hẹp để ghi đè');
  assert.equal((mock.match(/\.site-header \{ position: relative; \}/g) || []).length, 1, 'màn dọc giữ header dính');
});

test('AC-20-9: lưới câu có hình: nghe và trình phát ngay dưới hình, phương án trải qua hàng 1fr', () => {
  const g = '.q-card[data-mode="mock"]:has(> .scene) > ';
  assert.match(mock, /grid-template-rows: auto minmax\(min-content, 0\) auto repeat\(2, minmax\(min-content, 0\)\) 1fr;/);
  for (const [s, r] of [['.scene', 'grid-column: 1; grid-row: 2 / 4;'], ['.listen-row', 'grid-column: 1; grid-row: 4;'], ['.player', 'grid-column: 1; grid-row: 5;'], ['.options', 'grid-row: 3 / 7;'], ['.feedback', 'grid-row: 7;'], ['.answer', 'grid-row: 8;']]) assert.ok(mock.includes(`${g}${s} { ${r} }`), s);
});

test('AC-20-10: mockGoto chỉ nhảy trong phần 3; danh sách câu có trạng thái bằng chữ, ẩn ở phần 1–2', () => {
  const s = mockInit([{ part: 1, ids: ['a', 'b'] }, { part: 3, ids: ['c', 'd', 'e'] }]);
  assert.equal(mockGoto(s, 1), s, 'phần 1: giữ nguyên');
  const p3 = { ...s, p: 1 };
  assert.equal(mockGoto(p3, 2).q, 2);
  assert.equal(mockGoto(mockGoto(p3, 2), 0).q, 0, 'lùi được');
  for (const bad of [3, -1, NaN, 1.5]) assert.equal(mockGoto(p3, bad), p3, String(bad));
  assert.equal(mockGoto({ ...p3, finished: true }, 1).q, 0);
  assert.deepEqual(mockGoto(mockAnswer(p3, 'c', 1), 1).answers, { c: 1 }, 'giữ câu trả lời');
  const js = src('src/assets/js/study.mjs');
  assert.match(js, /listEl\.hidden = !back;/);
  assert.match(js, /\$\{i === state\.q \? ' aria-current="true"' : ''\} aria-label="Câu \$\{i \+ 1\}, \$\{x in state\.answers \? 'đã' : 'chưa'\} trả lời"/);
  assert.ok(js.includes('`Danh sách câu · đã trả lời ${done}/${cur.ids.length}`'));
  assert.ok(js.includes("if (go && +go.dataset.go !== state.q) { state = mockGoto(state, +go.dataset.go); return show(); }"), 'bấm số thì đổi trạng thái và vẽ lại câu');
  for (const css of [style, mock]) assert.doesNotMatch(css, /\.q-list(?:, [^{]*)? \{[^}]*display:/, 'display riêng sẽ làm hidden mất tác dụng');
  const fin = js.slice(js.indexOf('function finish()'), js.indexOf('function start('));
  assert.match(fin, /listEl\.hidden = true;/);
  assert.match(rule(mock, '.q-list button'), /min-height: 44px; border: 2px dashed/);
  assert.match(rule(mock, '.q-list .done'), /border: 2px solid var\(--brand\); background: var\(--sel\)/);
  for (const p of ['thi-thu/index.html', ...sets]) {
    const h = files[p];
    assert.match(h, /<\/div>\n {2}<details class="q-list" data-list hidden><summary><\/summary><div><\/div><\/details>\n {2}<div class="mock-nav"/, p);
  }
});

test('AC-20-11: thẻ câu khi thi ghi "Câu n / tổng toàn bài", trang level ghi "Câu n"', () => {
  assert.ok(sets.length > 0);
  for (const p of ['thi-thu/index.html', ...sets]) {
    const nos = [...files[p].matchAll(/<span class="q-no">([^<]*)<\/span>/g)].map((m) => m[1]);
    assert.deepEqual(nos, nos.map((_, i) => `Câu ${i + 1} / ${nos.length} toàn bài`), p);
  }
  for (const id of LEVELS) assert.ok([...files[`${id}/index.html`].matchAll(/<span class="q-no">([^<]*)<\/span>/g)].every((m, i) => m[1] === `Câu ${i + 1}`), id);
  // thanh trạng thái: tên bộ đề/chế độ · phần, số câu trong phần kèm mẫu số
  assert.ok(src('src/assets/js/study.mjs').includes("<small><span class=\"m-lbl\">${mock.dataset.name || (mode === 'real' ? 'Thi giờ thật' : 'Thi nhanh')} · </span>Phần ${cur.part}</small> <b>Câu ${state.q + 1} / ${cur.ids.length}</b>"));
});

test('AC-20-12: bảng theo mức J có tiêu đề cột', () => {
  assert.ok(levelTable([{ level: 'J3', correct: 1, total: 2 }]).includes('<thead><tr><th scope="col">Mức</th><th scope="col">Tỉ lệ</th><th scope="col">Đúng</th></tr></thead><tbody>'));
});

test('AC-20-13: trang bộ đề: nút Bắt đầu ngay dưới dòng tổng thời gian; ghi chú đồng hồ ước lượng và ghi chú AI không bị thu gọn', () => {
  for (const p of sets) {
    const h = files[p];
    const s = h.slice(h.indexOf('<div class="mock-start">'), h.indexOf('<div class="mock-bar"'));
    assert.match(s, /phút\. Mỗi phần một đồng hồ\.<\/p>\n\s*<p><button type="button" class="btn primary" data-start="real">Bắt đầu Đề \d+<\/button><\/p>\n\s*<details class="set-time"><summary>Thời gian từng phần<\/summary><ul class="facts-list"><li>Phần 1/, p);
    const open = s.replace(/<details[\s\S]*?<\/details>/g, '');
    assert.ok(open.includes('<b>đồng hồ phần 1–2 là ước lượng</b>'), p);
    assert.ok(open.includes('Câu hỏi do AI soạn, 2 AI duyệt, chưa có người bản xứ duyệt.'), p);
    assert.equal((h.match(/Câu hỏi do AI soạn, 2 AI duyệt/g) || []).length, 1, p);
    assert.equal((s.match(/data-start=/g) || []).length, 1, 'một nút bắt đầu');
  }
});

/** DOM giả cho trang chọn: 3 thẻ, bộ lọc, ô tìm, dòng lý do. */
function chooser(history) {
  const el = (o = {}) => ({ hidden: true, textContent: '', ev: {}, addEventListener(t, f) { this.ev[t] = f; }, ...o });
  const cards = [1, 2, 3].map((n) => el({ dataset: { setCard: `de-${n}` }, querySelector: (s) => (s === 'h2' ? { textContent: `Đề ${n}` } : null) }));
  const btns = ['all', 'todo', 'done'].map((f) => ({ dataset: { f }, setAttribute() {} }));
  const count = el();
  const input = { value: '', focused: 0, focus() { this.focused += 1; } };
  const none = el({ firstChild: el(), lastChild: el() });
  const map = { '[data-set-filter]': el({ querySelectorAll: () => btns, querySelector: () => count }), '[data-set-search]': el({ querySelector: () => input }), '[data-set-empty]': none };
  mountChooser({ querySelectorAll: () => cards, querySelector: (s) => map[s] ?? null }, history);
  const filter = (i) => map['[data-set-filter]'].ev.click({ target: { closest: () => btns[i] } });
  const type = (v) => { input.value = v; map['[data-set-search]'].ev.input(); };
  return { cards, count, input, none, filter, type };
}

test('AC-20-14: không có bộ khớp thì nói rõ lý do, xoá tìm kiếm được, không chèn HTML', () => {
  const c = chooser([]);
  assert.equal(c.none.hidden, true);
  c.type(' <img src=x> 99 ');
  assert.deepEqual([c.none.hidden, c.none.firstChild.textContent.trim(), c.none.lastChild.hidden], [false, 'Không có bộ đề nào khớp “<img src=x> 99”.', false]);
  assert.equal(c.count.textContent, 'Không có bộ đề khớp', 'AC-12-6 giữ nguyên');
  c.none.lastChild.ev.click();
  assert.deepEqual([c.none.hidden, c.input.value, c.input.focused, c.cards.every((x) => !x.hidden)], [true, '', 1, true]);
  c.filter(2);
  assert.deepEqual([c.none.hidden, c.none.firstChild.textContent, c.none.lastChild.hidden], [false, 'Bạn chưa làm bộ đề nào.', true]);
  const all = chooser([1, 2, 3].map((n) => ({ set: `de-${n}`, finishedAt: n, correct: 1, total: 80 })));
  all.filter(1);
  assert.deepEqual([all.none.hidden, all.none.firstChild.textContent], [false, 'Bạn đã làm hết các bộ đề.']);
  assert.doesNotMatch(src('src/assets/js/sets-ui.mjs'), /none[^\n]*innerHTML/);
  assert.ok(files['thi-thu/index.html'].includes('<p class="note" data-set-empty hidden><span></span><button type="button" class="btn small">Xoá tìm kiếm</button></p>'), 'hidden khi không có JS');
});

test('AC-20-15: trang chủ có "Xem tất cả N bộ đề" đúng số phát hành; Thi nhanh trỏ tới thẻ Thi nhanh', () => {
  const h = files['index.html'];
  const n = (files['thi-thu/index.html'].match(/ data-set-card=/g) || []).length; // số thẻ bộ đề ở trang chọn
  assert.ok(n > 0);
  assert.match(h, new RegExp(`</ul>\\s*<p class="link-row"><a href="/bjt-learn/thi-thu/">Xem tất cả ${n} bộ đề <span`));
  assert.ok(h.includes('<a class="btn" href="/bjt-learn/thi-thu/#m-quick">Chọn thi nhanh</a>'));
  assert.ok(files['thi-thu/index.html'].includes('id="m-quick"'));
});

test('AC-20-16: nút Bắt đầu của hội thoại và nút Xoá lần này có tên riêng, mở đầu bằng chữ đang hiện', () => {
  const btns = [...files['hoi-thoai/index.html'].matchAll(/<button[^>]*data-chat-start[^>]*aria-label="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)];
  assert.ok(btns.length >= 2);
  for (const [, name, inner] of btns) assert.ok(name.startsWith(`${inner.replace(/<[^>]*>/g, '').trim()}: `), name);
  assert.equal(new Set(btns.map((b) => b[1])).size, btns.length, 'không trùng tên');
  assert.match(src('src/assets/js/history.mjs'), /del\.setAttribute\('aria-label', `Xoá lần này: \$\{fmtDate\(r\.finishedAt\)\}`\);/);
});

test('AC-20-17: /lich-su/ ngắn thì footer chạm đáy (cùng luật với 404)', () => {
  assert.match(src('src/assets/extra.css'), /body:has\(\.not-found, \.history\) \{ min-height: 100dvh; display: flex; flex-direction: column; \}/);
  assert.match(files['lich-su/index.html'], /<div class="history" data-history/);
});

test('AC-20-18, AC-20-19: bảng cuộn có bóng mép phải (lớp che trôi theo nội dung); ô mã không ngắt', () => {
  const r = rule(style, '.table-scroll');
  assert.match(r, /linear-gradient\(90deg, #0000, var\(--card\) 2px\) 100% \/ 20px 100% no-repeat local/, 'lớp che');
  assert.match(r, /linear-gradient\(270deg, color-mix\(in srgb, var\(--ink\) 45%, #0000\), #0000\) 100% \/ 18px 100% no-repeat, var\(--card\)/, 'bóng');
  assert.match(style, /\.table-scroll table \{ background: none; \}/, 'nền bảng không che bóng');
  assert.match(style, /\.nw \{ white-space: nowrap; \}/);
  const doc = (c) => documentBlock({ kind: 'table', title: 't', headers: ['a'], rows: [[c]] });
  for (const c of ['A-1021', 'FK-10-2']) assert.ok(doc(c).includes(`<td class="nw">${c}</td>`), c);
  for (const c of ['会議', '10', 'A 社', '3-4 日', '<b>-1']) assert.ok(!doc(c).includes('class="nw"'), c);
  const de3 = files['thi-thu/de-3/index.html'];
  if (de3) assert.ok(de3.includes('<td class="nw">A-1021</td>'));
});

test('AC-20-20: mã chỉ trang chủ dùng nằm ở home.mjs, sao ở stars.mjs; app.mjs và core.mjs không còn', () => {
  const app = src('src/assets/js/app.mjs');
  const home = src('src/assets/js/home.mjs');
  for (const s of ['on-hero', 'IntersectionObserver', '[data-streak]', 'data-progress-level', 'beforeprint']) { assert.ok(home.includes(s), s); assert.ok(!app.includes(s), s); }
  assert.match(app, /import\('\.\/home\.mjs'\)\.then\(\(m\) => m\.init\(\{ \$\$, header, store, txt, synth, voicesReady \}\)\)\.catch\(\(\) => header\?\.classList\.add\('is-solid'\)\);/, 'lỗi tải thì header có nền đặc');
  for (const f of ['core.mjs', 'icons.mjs', 'study.mjs', 'sets.mjs', 'sets-ui.mjs']) assert.doesNotMatch(src(`src/assets/js/${f}`), /stars\.mjs|starRow|recordBest/, f);
});

test('AC-20-20: hành vi trang chủ không đổi sau khi dời sang home.mjs (header, chấm mục, chuỗi ngày, tiến độ, in)', () => {
  const saved = {};
  const names = ['document', 'window', 'addEventListener', 'IntersectionObserver'];
  for (const k of names) saved[k] = Object.getOwnPropertyDescriptor(globalThis, k);
  const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  try {
    const cls = new Set(['on-hero']);
    const header = { classList: { contains: (c) => cls.has(c), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) } };
    const dots = ['#a', '#b'].map((hash) => ({ hash, attr: {}, setAttribute(k, v) { this.attr[k] = v; } }));
    const text = { textContent: '' };
    const streak = { hidden: true, querySelector: () => text };
    const prog = ['j4', 'j3'].map((id) => ({ dataset: { progressLevel: id }, innerHTML: '' }));
    const bars = { j4: { style: {} }, j3: { style: {} } };
    const more = [{ open: false }, { open: false }];
    const win = { scrollY: 0, ev: {}, addEventListener(t, f) { this.ev[t] = f; } };
    let observe = null;
    class IO { constructor(f) { observe = f; } observe() {} }
    win.IntersectionObserver = IO;
    set('window', win); set('IntersectionObserver', IO);
    set('addEventListener', (t, f) => { win.ev[t] = f; });
    set('document', {
      querySelectorAll: (s) => (s === '.sec-dots a' ? dots : []),
      getElementById: (id) => ({ id }),
      querySelector: (s) => {
        const bar = /data-bar-level="([^"]+)"/.exec(s);
        if (bar) return bars[bar[1]];
        return { '[data-streak]': streak, '.sec-dots': {} }[s] ?? null;
      },
    });
    const data = { streak: { count: 3 }, 'best:j4': { stars: 2, correct: 9, total: 12 } };
    initHome({ header, store: { get: (k) => data[k] ?? null, available: () => true }, $$: (s) => (s === '[data-progress-level]' ? prog : s.startsWith('details') ? more.filter((d) => !d.open) : []) });

    assert.equal(cls.has('is-solid'), false, 'đầu trang: trong suốt');
    win.scrollY = 25; win.ev.scroll();
    assert.equal(cls.has('is-solid'), true, 'cuộn quá 24 px: nền đặc');
    win.scrollY = 0; win.ev.scroll();
    assert.equal(cls.has('is-solid'), false);
    observe([{ isIntersecting: true, target: { id: 'b' } }]);
    assert.deepEqual(dots.map((d) => d.attr['aria-current']), ['false', 'true']);
    assert.deepEqual([streak.hidden, text.textContent], [false, 'Chuỗi học: 3 ngày']);
    assert.match(prog[0].innerHTML, /<span>tốt nhất 9\/12<\/span>/);
    assert.deepEqual([bars.j4.style.width, bars.j3.style.width, prog[1].innerHTML], ['75%', undefined, ''], 'level chưa làm giữ nguyên');
    win.ev.beforeprint();
    assert.ok(more.every((d) => d.open), 'in: mở hết');
    win.ev.afterprint();
    assert.ok(more.every((d) => !d.open), 'in xong: đóng lại');
  } finally {
    for (const k of names) { if (saved[k]) Object.defineProperty(globalThis, k, saved[k]); else delete globalThis[k]; }
  }
});
