// Logic tương tác thuần (AC-1-7, AC-1-9, AC-1-20).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveTheme,
  localDay, nextStreak, createStore, mockInit, mockCurrentId, canGoBack,
  mockAnswer, partTicks, mockNext, mockPrev, mockFinish, mockScore, formatClock, pickJapaneseVoice,
  mockSkipPart, historyRecord, historyAdd, historyRemove, historyList,
  HISTORY_MAX, formatDuration, TYPE_ORDER,
} from '../src/assets/js/core.mjs';
import { stars, starLabel, recordBest } from '../src/assets/js/stars.mjs';
import { buildRealExam, partSeconds, secondsPerQuestion } from '../src/lib/exam.mjs';

test('stars: 0–3 sao theo tỉ lệ đúng', () => {
  assert.equal(stars(0, 10), 0);
  assert.equal(stars(4, 10), 0);
  assert.equal(stars(5, 10), 1);
  assert.equal(stars(8, 10), 2);
  assert.equal(stars(10, 10), 3);
  assert.equal(stars(0, 0), 0);
  assert.equal(starLabel(2), '2/3 sao');
});

test('streak: cùng ngày giữ, ngày kế +1, cách quãng về 1, qua tháng/năm', () => {
  assert.deepEqual(nextStreak(null, '2026-12-13'), { count: 1, last: '2026-12-13' });
  assert.deepEqual(nextStreak({ count: 3, last: '2026-12-13' }, '2026-12-13'), { count: 3, last: '2026-12-13' });
  assert.deepEqual(nextStreak({ count: 3, last: '2026-12-31' }, '2027-01-01'), { count: 4, last: '2027-01-01' });
  assert.deepEqual(nextStreak({ count: 3, last: '2026-12-10' }, '2026-12-13'), { count: 1, last: '2026-12-13' });
  assert.equal(localDay(new Date(2026, 0, 5)), '2026-01-05');
});

test('store chịu lỗi localStorage (riêng tư, đầy, dữ liệu hỏng, không có)', () => {
  const throwing = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('quota'); } };
  const s = createStore(throwing);
  assert.equal(s.get('x', 7), 7);
  assert.equal(s.set('x', 1), false);
  assert.equal(createStore(null).get('x', 'd'), 'd');
  const bad = createStore({ getItem: () => '{oops', setItem() {} });
  assert.equal(bad.get('x', 0), 0);
  const mem = new Map();
  const ok = createStore({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) });
  assert.equal(ok.set('best', { a: 1 }), true);
  assert.deepEqual(ok.get('best'), { a: 1 });
});

test('recordBest giữ kết quả tốt nhất', () => {
  const a = recordBest(null, 5, 10);
  assert.deepEqual(a, { correct: 5, total: 10, stars: 1 });
  assert.equal(recordBest(a, 4, 10), a);
  assert.deepEqual(recordBest(a, 9, 10), { correct: 9, total: 10, stars: 2 });
});

const PARTS = [
  { part: 1, ids: ['a1', 'a2'] },
  { part: 2, ids: ['b1'] },
  { part: 3, ids: ['c1', 'c2', 'c3'] },
];

test('thi thử: phần 1–2 đi tuần tự, không quay lại, không sửa câu đã qua', () => {
  let s = mockInit(PARTS);
  assert.equal(mockCurrentId(s), 'a1');
  assert.equal(canGoBack(s), false);
  s = mockAnswer(s, 'a1', 2);
  s = mockNext(s);
  assert.equal(mockCurrentId(s), 'a2');
  assert.equal(mockPrev(s), s, 'không quay lại ở phần 1');
  assert.equal(mockAnswer(s, 'a1', 0).answers.a1, 2, 'không sửa câu đã qua');
  s = mockNext(mockNext(s));
  assert.equal(mockCurrentId(s), 'c1');
  assert.equal(mockPrev(s), s, 'câu đầu phần 3 không có câu trước');
});

test('thi thử: phần 3 quay lại sửa được, hết giờ tự nộp, chấm theo phần', () => {
  let s = mockInit(PARTS);
  s = mockAnswer(s, 'a1', 1); s = mockNext(s);
  s = mockAnswer(s, 'a2', 0); s = mockNext(s);
  s = mockAnswer(s, 'b1', 3); s = mockNext(s);
  s = mockAnswer(s, 'c1', 0); s = mockNext(s);
  s = mockAnswer(s, 'c2', 1);
  assert.equal(canGoBack(s), true);
  s = mockPrev(s);
  assert.equal(mockCurrentId(s), 'c1');
  s = mockAnswer(s, 'c1', 2);
  s = mockAnswer(s, 'c3', 1); // phần 3 trả lời câu bất kỳ
  s = mockFinish(s);
  assert.equal(s.finished, true);
  assert.equal(mockAnswer(s, 'c2', 3), s, 'đã nộp thì không đổi');
  const key = { a1: 1, a2: 1, b1: 3, c1: 2, c2: 1, c3: 0 };
  assert.deepEqual(mockScore(s, key), [
    { part: 1, total: 2, correct: 1, answered: 2 },
    { part: 2, total: 1, correct: 1, answered: 1 },
    { part: 3, total: 3, correct: 2, answered: 3 },
  ]);
});

test('thi thử: đi hết câu cuối thì nộp', () => {
  let s = mockInit([{ part: 3, ids: ['x'] }]);
  s = mockNext(s);
  assert.equal(s.finished, true);
});

test('formatClock và chọn giọng ja-JP', () => {
  assert.equal(formatClock(360), '06:00');
  assert.equal(formatClock(59.2), '01:00');
  assert.equal(formatClock(-3), '00:00');
  const v = [{ lang: 'en-US' }, { lang: 'ja-JP', localService: false, name: 'r' }, { lang: 'ja_JP', localService: true, name: 'l' }];
  assert.equal(pickJapaneseVoice(v).name, 'l');
  assert.equal(pickJapaneseVoice([{ lang: 'en-US' }]), null);
  assert.equal(pickJapaneseVoice(undefined), null);
  const mac = [{ lang: 'ja-JP', name: 'Eddy (Japanese (Japan))', localService: true }, { lang: 'ja-JP', name: 'Kyoko', localService: true }];
  assert.equal(pickJapaneseVoice(mac).name, 'Kyoko');
});

test('thi giờ thật: tỉ lệ thời gian từng phần theo đề thật (AC-1-22)', () => {
  assert.equal(secondsPerQuestion(1), 108); // 45 phút / 25 câu = 1,8 phút
  assert.equal(secondsPerQuestion(2), 72); // 30 / 25 = 1,2 phút
  assert.equal(secondsPerQuestion(3), 60); // 30 / 30 = 1 phút
  assert.equal(partSeconds(1, 25), 45 * 60);
  assert.equal(partSeconds(2, 25), 30 * 60);
  assert.equal(partSeconds(3, 30), 30 * 60);
  assert.equal(partSeconds(1, 20), 36 * 60);
});

test('thi giờ thật: mọi câu, xếp theo dạng chính thức rồi level J4→J1+, bỏ phần rỗng (AC-1-22)', () => {
  const qs = [
    { id: 'j1-a', part: 1, type: '発言聴解', level: 'j1' },
    { id: 'j4-a', part: 1, type: '発言聴解', level: 'j4' },
    { id: 'j3-b', part: 1, type: '場面把握', level: 'j3' },
    { id: 'j2-c', part: 3, type: '総合読解', level: 'j2' },
    { id: 'j1p-c', part: 3, type: '語彙・文法', level: 'j1-plus' },
  ];
  const exam = buildRealExam(qs);
  assert.deepEqual(exam.map((p) => p.part), [1, 3]);
  assert.deepEqual(exam[0].ids, ['j3-b', 'j4-a', 'j1-a']);
  assert.deepEqual(exam[1].ids, ['j1p-c', 'j2-c']);
  assert.equal(exam[0].seconds, partSeconds(1, 3));
  assert.equal(exam[1].seconds, 120);
  assert.equal(TYPE_ORDER.length, 9);
});

test('hết giờ một phần: sang phần sau, câu chưa làm là chưa trả lời; hết phần cuối thì nộp (AC-1-22)', () => {
  let s = mockInit([{ part: 1, ids: ['a1', 'a2'] }, { part: 3, ids: ['c1'] }]);
  s = mockAnswer(s, 'a1', 0);
  s = mockSkipPart(s);
  assert.equal(mockCurrentId(s), 'c1');
  assert.equal(s.finished, false);
  s = mockSkipPart(s);
  assert.equal(s.finished, true);
  assert.equal(mockSkipPart(s), s);
  assert.deepEqual(mockScore(s, { a1: 0, a2: 1, c1: 2 }), [
    { part: 1, total: 2, correct: 1, answered: 1 },
    { part: 3, total: 1, correct: 0, answered: 0 },
  ]);
});

test('lịch sử: bản ghi đủ trường, mới nhất trước, giữ 100, xoá từng lần, dữ liệu hỏng không lỗi (AC-1-23)', () => {
  const scores = [{ part: 1, total: 2, correct: 1, answered: 2 }, { part: 3, total: 3, correct: 3, answered: 3 }];
  const r = historyRecord({ mode: 'real', startedAt: 1000, finishedAt: 126_400, timedOut: true, scores });
  assert.deepEqual(Object.keys(r).sort(), ['correct', 'durationSec', 'finishedAt', 'id', 'mode', 'parts', 'startedAt', 'timedOut', 'total'].sort());
  assert.equal(r.durationSec, 125);
  assert.equal(r.correct, 4);
  assert.equal(r.total, 5);
  assert.equal(r.timedOut, true);
  assert.deepEqual(r.parts[0], { part: 1, correct: 1, answered: 2, total: 2 });

  let h = [];
  for (let i = 0; i < HISTORY_MAX + 5; i += 1) h = historyAdd(h, { ...r, id: `r${i}`, finishedAt: i });
  assert.equal(h.length, 100);
  assert.equal(h[0].id, `r${HISTORY_MAX + 4}`);
  assert.equal(historyList([{ id: 'a', finishedAt: 1 }, { id: 'b', finishedAt: 3 }])[0].id, 'b');
  assert.deepEqual(historyRemove(h, 'r104').map((x) => x.id).includes('r104'), false);
  assert.equal(historyRemove(h, 'r104').length, 99);
  assert.deepEqual(historyList('hỏng'), []);
  assert.deepEqual(historyAdd(null, r), [r]);
  assert.deepEqual(historyList([null, { id: 1 }, r]), [r]);
});

test('formatDuration', () => {
  assert.equal(formatDuration(5), '5 giây');
  assert.equal(formatDuration(125), '2 phút 05 giây');
  assert.equal(formatDuration(-3), '0 giây');
});

test('resolveTheme: lựa chọn đã lưu thắng, không thì theo hệ điều hành; giá trị lạ bị bỏ (AC-1-31)', () => {
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme(null, true), 'dark');
  assert.equal(resolveTheme(undefined, false), 'light');
  assert.equal(resolveTheme('blue', true), 'dark');
  assert.equal(resolveTheme({}, undefined), 'light');
});

test('trình phát lời thoại: phát, tạm dừng, phát tiếp từ đầu câu, dừng, tua, hết bài (AC-1-32)', async () => {
  const P = await import('../src/assets/js/player.mjs');
  let s = P.playerInit(3);
  assert.deepEqual([s.status, s.index, s.rate, P.playerProgress(s)], ['stopped', 0, 1, 0]); // SPEC-15 AC-15-1: mặc định 1×
  s = P.playerPlay(s);
  assert.equal(s.status, 'playing');
  s = P.playerBoundary(s, 5, 10);
  assert.equal(s.frac, 0.5);
  assert.equal(P.playerProgress(s), 0.5 / 3);
  s = P.playerLineEnd(s);
  assert.deepEqual([s.index, s.frac], [1, 0]);
  s = P.playerBoundary(s, 3, 6);
  s = P.playerPause(s);
  assert.deepEqual([s.status, s.index, s.frac], ['paused', 1, 0]); // phát tiếp đọc lại từ đầu câu 2
  assert.equal(P.playerBoundary(s, 4, 6).frac, 0); // tạm dừng thì không tiến
  s = P.playerToggle(s);
  assert.deepEqual([s.status, s.index], ['playing', 1]);
  s = P.playerNext(s);
  assert.deepEqual([s.status, s.index], ['playing', 2]);
  assert.equal(P.playerNext(s).index, 2); // câu sau ở câu cuối: đứng yên
  s = P.playerLineEnd(s);
  assert.deepEqual([s.status, P.playerProgress(s)], ['ended', 1]);
  assert.deepEqual([P.playerPlay(s).index, P.playerPlay(s).status], [0, 'playing']); // hết bài phát lại từ đầu
  assert.deepEqual([P.playerSeek(s, 1).status, P.playerSeek(s, 1).index], ['paused', 1]);
  assert.equal(P.playerPrev(P.playerSeek(s, 0)).index, 0);
  assert.equal(P.playerSeek(s, 99).index, 2);
  assert.equal(P.playerSeek(s, -4).index, 0);
  s = P.playerStop(P.playerPlay(P.playerSeek(s, 2)));
  assert.deepEqual([s.status, s.index], ['stopped', 0]);
  assert.equal(P.playerSetRate(s, 1.2).rate, 1.2);
  assert.equal(P.playerSetRate(s, 3).rate, 1); // tốc độ lạ bị bỏ
  assert.equal(P.playerSetRate(s, 0.9).rate, 0.9);
  // Sự kiện của lượt đọc đã huỷ (cancel vẫn bắn end/error) bị bỏ qua; lỗi thật thì tạm dừng + failed.
  let r = P.playerRun(P.playerPlay(P.playerInit(3)));
  const old = r.run;
  r = P.playerRun(P.playerSeek(r, 1)); // tua: lượt mới
  assert.strictEqual(P.playerEvent(r, old, { type: 'end', i: 2 }), r);
  assert.strictEqual(P.playerEvent(r, old, { type: 'start', i: 0 }), r);
  assert.strictEqual(P.playerEvent(r, old, { type: 'error', error: 'synthesis-failed' }), r);
  assert.equal(P.playerEvent(r, r.run, { type: 'start', i: 2 }).index, 2);
  assert.equal(P.playerEvent(r, r.run, { type: 'boundary', i: 1, charIndex: 2, length: 4 }).frac, 0.5);
  assert.equal(P.playerEvent(r, r.run, { type: 'boundary', i: 0, charIndex: 2, length: 4 }).frac, 0); // lời khác: bỏ qua
  assert.equal(P.playerEvent(r, r.run, { type: 'end', i: 1 }).status, 'playing'); // lời giữa: đợi start của lời sau
  assert.strictEqual(P.playerEvent(r, r.run, { type: 'end', i: 1 }), r); // bỏ qua = trả đúng đối tượng cũ (giao diện không vẽ lại)
  assert.equal(P.playerEvent(r, r.run, { type: 'end', i: 2 }).status, 'ended');
  assert.strictEqual(P.playerEvent(r, r.run, { type: 'error', error: 'interrupted' }), r);
  const failed = P.playerEvent(r, r.run, { type: 'error', error: 'synthesis-failed' });
  assert.deepEqual([failed.status, failed.failed, failed.index], ['paused', true, 1]);
  const paused = P.playerRun(P.playerPause(r));
  assert.strictEqual(P.playerEvent(paused, paused.run, { type: 'end', i: 2 }), paused); // không phát thì không nhận sự kiện
  const empty = P.playerInit(0);
  assert.equal(P.playerPlay(empty).status, 'stopped');
  assert.equal(P.playerProgress(empty), 0);
});

test('partTicks: vạch tiến độ của phần (AC-1-34)', () => {
  assert.deepEqual(partTicks(4, 0), ['cur', 'todo', 'todo', 'todo']);
  assert.deepEqual(partTicks(4, 2), ['done', 'done', 'cur', 'todo']);
  assert.deepEqual(partTicks(3, 2), ['done', 'done', 'cur']);
  assert.deepEqual(partTicks(0, 0), []);
});

// ---- SPEC-5: bộ đề — kết quả theo dạng, lịch sử có `set`, trang chọn (AC-5-8, AC-5-9) ----
import { mockByType, byTypeTable } from '../src/assets/js/sets.mjs';
import { setStatuses, statusText, suggestSet, mountChooser, filterSets } from '../src/assets/js/sets-ui.mjs';
import { recordLabel, typeStats } from '../src/assets/js/history.mjs';

test('kết quả theo 9 dạng: đúng/tổng theo thứ tự dạng chính thức, bỏ dạng không có (AC-5-9)', () => {
  const s = { ...mockInit([{ part: 1, ids: ['a', 'b'] }, { part: 3, ids: ['c', 'd', 'e'] }]), answers: { a: 1, b: 0, c: 2, e: 3 } };
  const key = { a: 1, b: 1, c: 2, d: 0, e: 3 };
  const typeOf = { a: '場面把握', b: '発言聴解', c: '総合読解', d: '語彙・文法', e: '総合読解' };
  assert.deepEqual(mockByType(s, key, typeOf), [
    { type: '場面把握', correct: 1, total: 1 },
    { type: '発言聴解', correct: 0, total: 1 },
    { type: '語彙・文法', correct: 0, total: 1 },
    { type: '総合読解', correct: 2, total: 2 },
  ]);
  const all = TYPE_ORDER.map((t, i) => [`q${i}`, t]);
  const full = mockByType(mockInit([{ part: 1, ids: all.map(([id]) => id) }]), {}, Object.fromEntries(all));
  assert.deepEqual(full.map((r) => r.type), [...TYPE_ORDER]);
  assert.ok(full.every((r) => r.correct === 0 && r.total === 1), 'câu chưa trả lời tính là sai');
  const html = byTypeTable(mockByType(s, key, typeOf), { 場面把握: 'Nắm bắt <tình huống>' });
  assert.match(html, /<caption>Theo dạng câu<\/caption>/);
  assert.match(html, /<span lang="ja">総合読解<\/span><\/th><td>2\/2<\/td>/);
  assert.ok(html.includes('Nắm bắt &lt;tình huống&gt;'));
  assert.doesNotMatch(html, /điểm|\b[0-8]\d\d\b/i, 'không quy ra điểm 0–800');
  assert.equal(byTypeTable([]), '');
});

test('lịch sử: bản ghi mới có set + byType; bản ghi cũ không có set vẫn đọc được (AC-5-9, AC-5-11)', () => {
  const scores = [{ part: 1, total: 25, correct: 20, answered: 25 }];
  const byType = [{ type: '場面把握', correct: 5, total: 5 }];
  const rec = historyRecord({ mode: 'real', set: 'de-2', startedAt: 0, finishedAt: 60_000, timedOut: false, scores, byType });
  assert.equal(rec.set, 'de-2');
  assert.deepEqual(rec.byType, byType);
  const old = historyRecord({ mode: 'real', startedAt: 0, finishedAt: 1000, scores });
  assert.ok(!('set' in old) && !('byType' in old), 'không có set/byType thì bản ghi giữ dạng cũ');
  assert.equal(historyRecord({ mode: 'real', set: '', startedAt: 0, finishedAt: 1, scores }).set, undefined);
  assert.equal(recordLabel({ mode: 'quick' }), 'Thi nhanh');
  assert.equal(recordLabel({ mode: 'real' }), 'Thi giờ thật', 'chưa phát hành bộ đề: chế độ ngân hàng vẫn đang dùng');
  assert.equal(recordLabel({ mode: 'real' }, { 'de-1': 'Đề 1' }), 'Thi giờ thật (ngân hàng cũ)');
  assert.equal(recordLabel({ mode: 'quick', set: 'quick' }), 'Thi nhanh');
  assert.equal(recordLabel({ mode: 'real', set: 'de-1' }, { 'de-1': 'Đề 1' }), 'Đề 1');
  assert.equal(recordLabel({ mode: 'real', set: 'de-3' }), 'Đề 3', 'bộ chưa có tên vẫn hiện từ id');
  assert.equal(recordLabel({ mode: 'x' }), 'x');
  assert.equal(recordLabel(null), '');
  // xoá từng bản ghi / xoá hết vẫn chạy với bản ghi cũ lẫn mới
  const h = historyAdd(historyAdd([], { ...old, id: 'old' }), { ...rec, id: 'new' });
  assert.deepEqual(historyRemove(h, 'old').map((r) => r.id), ['new']);
  assert.deepEqual(historyList(h).map((r) => recordLabel(r, { 'de-2': 'Đề 2' })), ['Đề 2', 'Thi giờ thật (ngân hàng cũ)']);
});

test('trang chọn: trạng thái từng bộ và gợi ý làm tiếp (AC-5-8)', () => {
  const ids = ['de-1', 'de-2', 'de-3'];
  const r = (set, finishedAt, correct) => ({ id: `${set}-${finishedAt}`, mode: 'real', set, finishedAt, correct, total: 80 });
  const none = setStatuses([], ids);
  assert.equal(statusText(none['de-1']), 'Chưa làm');
  assert.equal(suggestSet(ids, none), 'de-1', 'chưa làm bộ nào: gợi ý bộ đầu');
  const h1 = [r('de-1', 10, 40), r('de-1', 30, 52), r('quick', 40, 9), { mode: 'real', finishedAt: 50, correct: 1, total: 55 }];
  const st1 = setStatuses(h1, ids);
  assert.equal(statusText(st1['de-1']), 'Đã làm 2 lần · lần gần nhất 52/80');
  assert.equal(st1['de-2'].count, 0);
  assert.equal(suggestSet(ids, st1), 'de-2', 'bộ chưa làm đầu tiên');
  assert.equal(suggestSet(ids, setStatuses([r('de-2', 5, 1)], ids)), 'de-1');
  // làm hết: bộ có lần làm gần nhất cũ nhất
  const all = setStatuses([r('de-1', 300, 1), r('de-2', 100, 2), r('de-3', 200, 3), r('de-2', 50, 2)], ids);
  assert.equal(suggestSet(ids, all), 'de-2');
  assert.equal(suggestSet(ids, setStatuses([r('de-1', 300, 1), r('de-2', 400, 2), r('de-3', 200, 3)], ids)), 'de-3');
  assert.equal(suggestSet([], {}), null);
  assert.deepEqual(setStatuses('hỏng', ['de-1']), { 'de-1': { count: 0, last: null } });
  // mountChooser điền trạng thái và nhãn gợi ý (DOM giả)
  const node = (attrs) => ({ dataset: attrs, hidden: true, textContent: '' });
  const cards = ids.map((id) => {
    const status = node({});
    const tag = node({});
    return { dataset: { setCard: id }, status, tag, querySelector: (sel) => (sel === '[data-set-status]' ? status : tag) };
  });
  const pick = mountChooser({ querySelectorAll: () => cards }, h1);
  assert.equal(pick, 'de-2');
  assert.deepEqual(cards.map((c) => [c.status.textContent, c.status.hidden, c.tag.hidden]), [
    ['Đã làm 2 lần · lần gần nhất 52/80', false, true], ['Chưa làm', false, false], ['Chưa làm', false, true],
  ]);
});

test('SPEC-7 AC-7-5: lọc bộ đề Tất cả / Chưa làm / Đã làm theo trạng thái lịch sử', () => {
  const ids = ['de-1', 'de-2', 'de-3'];
  const st = { 'de-1': { count: 2 }, 'de-2': { count: 0 }, 'de-3': undefined };
  assert.deepEqual(filterSets(ids, st, 'all'), ids);
  assert.deepEqual(filterSets(ids, st, 'todo'), ['de-2', 'de-3']);
  assert.deepEqual(filterSets(ids, st, 'done'), ['de-1']);
});

test('SPEC-7 AC-7-8: thống kê 9 dạng gộp mọi lần thi, lọc theo bộ, bỏ bản ghi cũ không có byType, thứ tự dạng chính thức', () => {
  const h = [
    { set: 'de-1', byType: [{ type: '総合読解', correct: 3, total: 10 }, { type: '場面把握', correct: 4, total: 5 }] },
    { set: 'de-2', byType: [{ type: '総合読解', correct: 5, total: 10 }] },
    { set: 'quick', mode: 'quick' },
    { mode: 'real' },
    null,
    { set: 'de-1', byType: [{ type: 'lạ', correct: 1, total: 1 }, { type: '場面把握', correct: 1, total: 5 }] },
  ];
  assert.deepEqual(typeStats(h), [{ type: '場面把握', correct: 5, total: 10 }, { type: '総合読解', correct: 8, total: 20 }]);
  assert.deepEqual(typeStats(h, 'de-2'), [{ type: '総合読解', correct: 5, total: 10 }]);
  assert.deepEqual(typeStats(h, 'de-9'), []);
  assert.deepEqual(typeStats(undefined), []);
});

test('SPEC-7 AC-7-5: mountChooser hiện bộ lọc, ẩn thẻ theo nút bấm, cập nhật aria-pressed và số bộ', () => {
  const mk = (id) => ({ dataset: { setCard: id }, hidden: false, querySelector: () => ({ hidden: true, textContent: '' }) });
  const cards = ['de-1', 'de-2', 'de-3'].map(mk);
  const btns = ['all', 'todo', 'done'].map((f) => ({ dataset: { f }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }));
  const count = { textContent: '' };
  let onClick;
  const bar = { hidden: true, querySelectorAll: () => btns, querySelector: () => count, addEventListener: (_, fn) => { onClick = fn; } };
  const root = { querySelectorAll: () => cards, querySelector: (sel) => (sel === '[data-set-filter]' ? bar : null) };
  mountChooser(root, [{ set: 'de-2', finishedAt: 1, correct: 1, total: 80 }]);
  assert.equal(bar.hidden, false);
  assert.equal(count.textContent, '3/3 bộ');
  onClick({ target: { closest: () => btns[1] } });
  assert.deepEqual(cards.map((c) => c.hidden), [false, true, false]);
  assert.deepEqual(btns.map((b) => b.attrs['aria-pressed']), ['false', 'true', 'false']);
  assert.equal(count.textContent, '2/3 bộ');
  onClick({ target: { closest: () => btns[2] } });
  assert.deepEqual(cards.map((c) => c.hidden), [true, false, true]);
});
