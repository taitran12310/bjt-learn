// SPEC-17: kết quả đúng/sai theo mức J5–J1+ sau khi nộp bài. Hàm thuần (sets.mjs), thẻ câu và trang dựng từ nội dung thật.
// Số liệu bảng sau khi nộp được ghi trên trình duyệt pane (bằng chứng cổng test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mockByLevel, mockByType, levelTable } from '../src/assets/js/sets.mjs';
import { mockInit } from '../src/assets/js/core.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(root, p), 'utf8');
const SUB = 'https://example.github.io/bjt-learn/';

let built;
async function site() {
  if (built) return built;
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const { buildSite } = await import('../src/lib/site.mjs');
  const c = loadContent(root);
  built = { c, files: Object.fromEntries(buildSite(c, { siteUrl: SUB }).map((f) => [f.path, f.content])) };
  return built;
}
const cards = (html) => [...html.matchAll(/<article class="q-card"[^>]*>/g)].map((m) => m[0]);
const attr = (tag, n) => (new RegExp(` data-${n}="([^"]*)"`).exec(tag) || [])[1];

test('AC-17-1: data-level trên thẻ thi thử: bộ đề lấy q.level, /thi-thu/ lấy level ngân hàng, trang luyện không có', async () => {
  const { c, files } = await site();
  const set = c.sets.find((s) => s.id === 'de-1');
  const html = files['thi-thu/de-1/index.html'];
  const byId = Object.fromEntries(cards(html).map((t) => [attr(t, 'id'), attr(t, 'level')]));
  assert.equal(Object.keys(byId).length, set.questions.length);
  for (const q of set.questions) assert.equal(byId[q.id], q.level, q.id);
  // /thi-thu/: câu ngân hàng mang name của level chứa câu, không thêm nhãn "Độ khó ước lượng"
  const bankOf = Object.fromEntries(c.levels.flatMap((l) => l.questions.map((q) => [q.id, l.name])));
  const mock = files['thi-thu/index.html'];
  const mc = cards(mock);
  assert.ok(mc.length > 0);
  for (const t of mc) assert.equal(attr(t, 'level'), bankOf[attr(t, 'id')], attr(t, 'id'));
  assert.ok(!mock.includes('class="q-level"'), 'không hiện nhãn độ khó cho câu ngân hàng');
  // trang luyện level: không có data-level trên thẻ
  for (const l of c.levels) for (const t of cards(files[`${l.id}/index.html`])) assert.equal(attr(t, 'level'), undefined);
});

test('AC-17-2: mockByLevel theo J5..J1+, bỏ mức 0 câu, chưa trả lời tính sai; mockByType giữ nguyên', () => {
  const s = { ...mockInit([{ part: 1, ids: ['a', 'b', 'c'] }, { part: 3, ids: ['d', 'e', 'f'] }]), answers: { a: 1, b: 0, d: 2, e: 3 } };
  const key = { a: 1, b: 1, c: 0, d: 2, e: 3, f: 1 };
  const levelOf = { a: 'J1+', b: 'J3', c: 'J3', d: 'J5', e: 'J1+', f: 'J2' };
  assert.deepEqual(mockByLevel(s, key, levelOf), [
    { level: 'J5', correct: 1, total: 1 },
    { level: 'J3', correct: 0, total: 2 },
    { level: 'J2', correct: 0, total: 1 },
    { level: 'J1+', correct: 2, total: 2 },
  ]);
  assert.deepEqual(mockByLevel(s, key, {}), [], 'không có nhãn mức: không có dòng');
  const typeOf = { a: '場面把握', b: '発言聴解', c: '発言聴解', d: '総合読解', e: '総合読解', f: '語彙・文法' };
  assert.deepEqual(mockByType(s, key, typeOf), [
    { type: '場面把握', correct: 1, total: 1 },
    { type: '発言聴解', correct: 0, total: 2 },
    { type: '語彙・文法', correct: 0, total: 1 },
    { type: '総合読解', correct: 2, total: 2 },
  ]);
});

test('AC-17-3: levelTable có caption, meter value/max + aria-label, chữ đúng/tổng; rỗng trả chuỗi rỗng', () => {
  const html = levelTable([{ level: 'J3', correct: 5, total: 8 }, { level: 'J1+', correct: 0, total: 2 }]);
  assert.match(html, /<caption>Theo mức độ khó của câu<\/caption>/);
  assert.match(html, /<th scope="row">J3<\/th><td><meter value="5" max="8" aria-label="J3: 5\/8 câu đúng"><\/meter><\/td><td>5\/8<\/td>/);
  assert.match(html, /<meter value="0" max="2" aria-label="J1\+: 0\/2 câu đúng">/);
  assert.equal((html.match(/<tr><th scope="row">/g) || []).length, 2);
  assert.ok(html.includes('<thead><tr><th scope="col">Mức</th><th scope="col">Tỉ lệ</th><th scope="col">Đúng</th></tr></thead>'), 'SPEC-20 AC-20-12');
  assert.doesNotMatch(html, /0\/0/);
  assert.equal(levelTable([]), '');
  assert.equal(levelTable(undefined), '');
});

test('AC-17-4: bảng cuối kết quả, ghi chú ngay dưới nói không phải điểm BJT và mức là ước lượng (khác nhau theo trang)', async () => {
  const js = src('src/assets/js/study.mjs');
  const saved = js.indexOf('Đã lưu vào lịch sử');
  const table = js.indexOf('sx.levelTable(sx.mockByLevel(');
  assert.ok(saved > 0 && table > saved, 'ghi chú lưu lịch sử đứng trước bảng theo mức');
  assert.match(js.slice(table), /^sx\.levelTable\(sx\.mockByLevel\(state, answerKey, of\('level'\)\)\) : ''\);/, 'bảng là phần cuối của nội dung kết quả');
  const { files } = await site();
  const note = (html) => html.match(/<div data-result-body><\/div>\s*<p class="note">([\s\S]*?)<\/p>/)[1];
  const setNote = note(files['thi-thu/de-1/index.html']);
  const bankNote = note(files['thi-thu/index.html']);
  for (const n of [setNote, bankNote]) {
    assert.match(n, /<b>không phải điểm BJT<\/b>/);
    assert.match(n, /không quy ra level BJT/);
    assert.match(n, /0–800 tính theo IRT/);
  }
  assert.match(setNote, /độ khó người soạn gắn cho từng câu, là ước lượng/);
  assert.match(bankNote, /<b>level của ngân hàng chứa câu \(ước lượng\)<\/b>/);
  const all = js + src('src/assets/js/sets.mjs') + setNote + bankNote;
  assert.doesNotMatch(all, /điểm ước tính|bạn đạt J/i);
});

test('AC-17-5: khung kết quả của bộ đề và Thi nhanh dùng cùng mã finish, tải sets.mjs', async () => {
  const js = src('src/assets/js/study.mjs');
  assert.ok(js.includes("import('./sets.mjs')"));
  assert.match(js, /const of = \(k\) => Object\.fromEntries\(Object\.entries\(cards\)\.map\(\(\[id, c\]\) => \[id, c\.dataset\[k\]\]\)\);/);
  const { files } = await site();
  for (const p of ['thi-thu/index.html', 'thi-thu/de-1/index.html']) {
    assert.ok(files[p].includes('data-mock'), p);
    assert.ok(files[p].includes('data-result-body'), p);
  }
  // Thi nhanh: chỉ các mức ngân hàng có câu, không có J5
  const quick = cards(files['thi-thu/index.html']).map((t) => attr(t, 'level'));
  assert.ok(!quick.includes('J5'));
});

test('AC-17-6: luyện tập trang level tách sang quiz.mjs tải lười; study.mjs không còn mã luyện tập', () => {
  const study = src('src/assets/js/study.mjs');
  const quiz = src('src/assets/js/quiz.mjs');
  assert.ok(study.includes("import('./quiz.mjs')"));
  assert.ok(!study.includes('recordBest') && !study.includes('starRow'), 'mã luyện tập không nằm trong study.mjs');
  assert.match(quiz, /export function mountQuiz\(quiz, \{ store, \$\$, markCard, resetCard, touchStreak \}\)/);
  assert.ok(quiz.includes('store.set(`best:${level}`, recordBest('));
  // ngân sách từng trang kiểm ở tests/build.test.mjs (tính cả quiz.mjs, sets.mjs, sets-ui.mjs)
  const b = src('tests/build.test.mjs');
  assert.ok(b.includes("files.push('assets/js/quiz.mjs')"));
});
