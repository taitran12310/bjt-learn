// Kiểm validator: cấu trúc câu, từ vựng, kiểm định 2 reviewer gắn hash (AC-1-3, AC-1-6).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateQuestion, validateVocab, validateReview, validateReport, validateMock, validateFacts, latestRow,
} from '../src/lib/schema.mjs';
import { itemHash } from '../src/lib/canonical.mjs';

const explanation = { correct: 'Vì…', options: ['Sai', 'Đúng', 'Sai', 'Sai'] };
const q3 = () => ({
  id: 't-q1', part: 3, type: '語彙・文法', stem: '{会議|かいぎ}は（　　）', options: ['a', 'b', 'c', 'd'], answer: 1, explanation, author: 'au',
});
const q1 = () => ({
  ...q3(), id: 't-q2', part: 1, type: '発言聴解', scene: { art: 'phone', vi: 'Một người phụ nữ gọi điện thoại' }, audio: [{ speaker: '男', text: 'もしもし' }],
});

test('câu hợp lệ không có lỗi', () => {
  assert.deepEqual(validateQuestion(q3()), []);
  assert.deepEqual(validateQuestion(q1()), []);
});

test('bắt lỗi: sai phần, thiếu 4 lựa chọn, đáp án ngoài 0–3, thiếu giải thích, trùng lựa chọn', () => {
  const join = (q) => validateQuestion(q).join('\n');
  assert.match(join({ ...q3(), part: 2 }), /thuộc phần 3/);
  assert.match(join({ ...q3(), options: ['a', 'b', 'c'] }), /đúng 4 lựa chọn/);
  assert.match(join({ ...q3(), options: ['a', 'a', 'c', 'd'] }), /bị trùng/);
  assert.match(join({ ...q3(), answer: 4 }), /0–3/);
  assert.match(join({ ...q3(), explanation: { correct: 'x', options: ['a'] } }), /cả 4 lựa chọn/);
  assert.match(join({ ...q3(), type: 'xyz' }), /type/);
  assert.match(join({ ...q3(), stem: '{会議かいぎ}' }), /furigana/);
  assert.match(join({ ...q3(), author: '' }), /author/);
});

test('bắt lỗi theo dạng: scene, audio, document, passage; phần 3 không có audio', () => {
  const join = (q) => validateQuestion(q).join('\n');
  assert.match(join({ ...q1(), scene: undefined }), /scene/);
  assert.match(join({ ...q1(), audio: [] }), /lời thoại/);
  assert.match(join({ ...q3(), audio: [{ text: 'x' }] }), /không có âm thanh/);
  const doc = { ...q1(), type: '資料聴読解', part: 2, scene: undefined };
  assert.match(join(doc), /thiếu tài liệu/);
  assert.match(join({ ...doc, document: { kind: 'bar', title: 't', unit: '件', labels: ['a', 'b'], values: [1] } }), /values/);
  assert.match(join({ ...doc, document: { kind: 'table', title: 't', headers: ['a', 'b'], rows: [['x']] } }), /số ô/);
  assert.deepEqual(validateQuestion({ ...doc, document: { kind: 'text', title: 't', lines: ['x'] } }), []);
  assert.match(join({ ...q3(), type: '総合読解' }), /passage/);
});

test('từ vựng: cách đọc phải là kana', () => {
  const v = { id: 't-v1', word: '会議', reading: 'かいぎ', meaning: 'cuộc họp', example: { ja: '{会議|かいぎ}です。', vi: 'Là cuộc họp.' }, author: 'au' };
  assert.deepEqual(validateVocab(v), []);
  assert.match(validateVocab({ ...v, reading: 'kaigi' }).join(), /kana/);
  assert.match(validateVocab({ ...v, example: { ja: 'x' } }).join(), /dịch/);
});

function verified(item, by = ['ra', 'rb']) {
  const hash = itemHash(item);
  const withReview = { ...item, review: { status: 'verified', by, date: '2026-12-13', hash } };
  const reports = Object.fromEntries(by.map((r) => [r, [{ itemId: item.id, hash, reviewer: r, result: 'pass', date: '2026-12-13' }]]));
  return { item: withReview, reports, hash };
}

test('kiểm định: 2 reviewer khác nhau, khác người soạn, cùng pass đúng hash', () => {
  const { item, reports } = verified(q3());
  assert.deepEqual(validateReview(item, reports), []);
});

test('kiểm định: từ chối khi thiếu review, 1 reviewer, trùng reviewer, reviewer là người soạn', () => {
  assert.match(validateReview(q3(), {}).join(), /chưa được kiểm định/);
  const one = verified(q3(), ['ra']);
  assert.match(validateReview(one.item, one.reports).join(), /đúng 2 reviewer/);
  const same = verified(q3(), ['ra', 'ra']);
  assert.match(validateReview(same.item, same.reports).join(), /khác nhau/);
  const self = verified(q3(), ['au', 'rb']);
  assert.match(validateReview(self.item, self.reports).join(), /người soạn/);
});

test('kiểm định: sửa nội dung sau khi duyệt → hash lệch → từ chối', () => {
  const { item, reports } = verified(q3());
  const edited = { ...item, stem: '{会議|かいぎ}が（　　）' };
  assert.match(validateReview(edited, reports).join(), /cần duyệt lại/);
});

test('kiểm định: reviewer đánh fail/unclear hoặc duyệt bản khác → từ chối; dòng sau thắng', () => {
  const { item, reports, hash } = verified(q3());
  const failed = { ...reports, rb: [...reports.rb, { itemId: item.id, hash, reviewer: 'rb', result: 'fail', notes: 'x', date: '2026-12-14' }] };
  assert.match(validateReview(item, failed).join(), /"fail"/);
  const unclear = { ...reports, ra: [{ itemId: item.id, hash, reviewer: 'ra', result: 'unclear', notes: 'x', date: '2026-12-13' }] };
  assert.match(validateReview(item, unclear).join(), /"unclear"/);
  const old = { ...reports, ra: [{ itemId: item.id, hash: '0'.repeat(64), reviewer: 'ra', result: 'pass', date: '2026-12-13' }] };
  assert.match(validateReview(item, old).join(), /hash lệch/);
  const missing = { ra: reports.ra };
  assert.match(validateReview(item, missing).join(), /không có kết quả của rb/);
  const rows = [{ itemId: 'a', result: 'fail' }, { itemId: 'a', result: 'pass' }];
  assert.equal(latestRow(rows, 'a').result, 'pass');
});

test('báo cáo reviewer: tên trùng file, hash sha256, lý do khi không pass', () => {
  const ok = [{ itemId: 'a', hash: 'a'.repeat(64), reviewer: 'ra', result: 'pass', date: '2026-12-13' }];
  assert.deepEqual(validateReport('ra', ok), []);
  assert.match(validateReport('rb', ok).join(), /trùng tên file/);
  assert.match(validateReport('ra', [{ ...ok[0], result: 'fail' }]).join(), /lý do/);
  assert.match(validateReport('ra', [{ ...ok[0], hash: 'x' }]).join(), /sha256/);
});

test('mock: đúng 3 phần, câu tồn tại và đúng phần', () => {
  const byId = new Map([['t-q1', q3()], ['t-q2', q1()]]);
  const good = { parts: [{ part: 1, items: ['t-q2'] }, { part: 2, items: [] }, { part: 3, items: ['t-q1'] }] };
  assert.match(validateMock(good, byId).join(), /parts\[1\].items/);
  assert.match(validateMock({ parts: [{ part: 1, items: ['t-q1'] }, { part: 2, items: ['x'] }, { part: 3, items: ['t-q1'] }] }, byId).join(), /thuộc phần 3[\s\S]*không có/);
  assert.match(validateMock({ parts: [] }, byId).join(), /đúng 3 phần/);
});

test('facts: nguồn phải tồn tại và có ngày đối chiếu', () => {
  const facts = {
    sources: { a: { title: 'A', url: 'https://a' } },
    x: { text: 't', src: ['a', 'b'] },
    levels: { items: [1, 2, 3, 4, 5, 6] },
  };
  const errs = validateFacts(facts).join('\n');
  assert.match(errs, /"b" không có/);
  assert.match(errs, /checked/);
});

// ---- SPEC-5: bộ đề 80 câu (AC-5-1 → AC-5-6) ----
import {
  validateMockSet, validateMockSets, releasableSets, isFullRelease, setsFor, validateContent, bareKanji, normText,
  SET_FRAME, SET_BANDS, SET_LEVELS, bandOf, QUESTION_TYPES,
} from '../src/lib/schema.mjs';
import { pendingSceneKeys, SCENE_KEYS } from '../src/lib/art.mjs';
import { pendingScene } from '../src/lib/canonical.mjs';
import { fakeSet, fakeQuestion, sceneKeysOf, setMeta } from './fixtures/mock-sets.mjs';

const setErrs = (st, opts = {}) => validateMockSet(st, { pendingScenes: sceneKeysOf(st), ...opts }).join('\n');
const withQ = (st, i, patch) => ({ ...st, questions: st.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) });

test('khung độ khó: 9 dạng, tổng 80, cột 12/24/24/12/8 đúng bảng SPEC-5 (AC-5-4)', () => {
  const sum = (a) => a.reduce((n, x) => n + x, 0);
  assert.deepEqual(Object.keys(SET_FRAME), Object.keys(QUESTION_TYPES));
  assert.deepEqual(Object.values(SET_FRAME).map(sum), [5, 10, 10, 5, 10, 10, 10, 10, 10]);
  assert.deepEqual(SET_BANDS.map((_, j) => sum(Object.values(SET_FRAME).map((r) => r[j]))), [12, 24, 24, 12, 8]);
  assert.deepEqual(SET_LEVELS, ['J5', 'J4', 'J3', 'J2', 'J1', 'J1+']);
  assert.equal(bandOf('J5'), 'J5–J4');
  assert.equal(bandOf('J4'), 'J5–J4');
  assert.equal(bandOf('J1+'), 'J1+');
});

test('bộ đề hoàn chỉnh hợp lệ: 80 câu, thứ tự phần/dạng, id d1-q01…q80, khung khớp (AC-5-1, AC-5-2, AC-5-4)', () => {
  const st = fakeSet('de-1');
  assert.equal(st.questions.length, 80);
  assert.deepEqual(validateMockSet(st, { pendingScenes: sceneKeysOf(st) }), []);
  assert.deepEqual(st.questions.slice(0, 25).map((q) => q.part), Array(25).fill(1));
  assert.equal(st.questions[79].id, 'd1-q80');
});

test('bộ đề: bắt sai số câu, id, thứ tự dạng, level, khung, level giảm, furigana, meta (AC-5-1, AC-5-2, AC-5-4)', () => {
  const st = fakeSet('de-1');
  assert.match(setErrs({ ...st, questions: st.questions.slice(0, 79) }), /đúng 80 câu[\s\S]*総合読解 cần đúng 10/);
  assert.match(setErrs(withQ(st, 4, { id: 'd1-q99' })), /câu thứ 5 phải có id d1-q05/);
  assert.match(setErrs(withQ(st, 0, { level: 'J6' })), /level: phải là một trong J5, J4, J3, J2, J1, J1\+/);
  assert.match(setErrs(withQ(st, 0, { level: undefined })), /level/);
  // đổi chỗ câu cuối phần 1 (総合聴解) với câu đầu phần 2 (状況把握): sai thứ tự dạng
  const swapped = { ...st, questions: [...st.questions] };
  [swapped.questions[24], swapped.questions[25]] = [swapped.questions[25], swapped.questions[24]];
  assert.match(setErrs(swapped), /sai thứ tự dạng/);
  // câu J3 cuối của 発言聴解 (q09) nâng lên J2: thứ tự vẫn không giảm nhưng ô khung lệch
  assert.equal(st.questions[8].level, 'J3');
  assert.match(setErrs(withQ(st, 8, { level: 'J2' })), /khung độ khó 発言聴解 × J3 cần đúng 3 câu \(đang 2\)[\s\S]*発言聴解 × J2 cần đúng 3 câu \(đang 4\)/);
  // J4 đứng sau J3 trong cùng dạng: level giảm
  assert.match(setErrs(withQ(st, 3, { level: 'J4' })), /d1-q04: level giảm trong dạng 場面把握 \(J3 → J4\)/);
  assert.match(setErrs(withQ(st, 70, { stem: '{会議|かいぎ}は来週です。' })), /chữ Hán chưa có furigana: 来 週/);
  assert.match(setErrs(withQ(st, 0, { audio: [{ speaker: '男', text: '資料' }] })), /chưa có furigana: 資 料/);
  assert.match(setErrs({ ...st, metaDescription: 'ngắn' }), /120–160/);
  assert.match(setErrs({ ...st, title: 'x'.repeat(50) }), /quá 60 ký tự/);
  assert.match(setErrs({ ...st, id: 'de 1' }), /dạng de-<số>/);
  assert.match(setErrs({ ...st, file: 'de-2.json' }), /trùng tên file/);
  assert.deepEqual(bareKanji('{会議|かいぎ}の{資料|しりょう}'), []);
  assert.deepEqual(bareKanji('{会議|かいぎ}の資料々'), ['資', '料', '々']);
});

test('bộ nháp ("draft": true): kiểm định dạng và thứ tự, số câu/khung chỉ là trần; bị loại khỏi build thường', () => {
  const st = fakeSet('de-1');
  const draft = { ...st, draft: true, questions: st.questions.slice(0, 9) };
  assert.deepEqual(validateMockSet(draft, { pendingScenes: sceneKeysOf(draft) }), []);
  // 3 câu 場面把握 nhóm J5–J4 vượt khung (tối đa 2)
  const over = { ...draft, questions: draft.questions.slice(0, 3).map((q) => ({ ...q, level: 'J4' })) };
  assert.match(setErrs(over), /場面把握 × J5–J4 cần tối đa 2 câu \(đang 3\)/);
  assert.match(setErrs(withQ(draft, 1, { id: 'd1-q05' })), /phải có id d1-q02/);
  assert.match(setErrs({ ...draft, draft: 'yes' }), /draft: true \| false/);
  assert.deepEqual(setsFor([st, draft]).map((x) => x.questions.length), [80]);
  assert.deepEqual(setsFor([st, draft], { draft: true }).map((x) => x.questions.length), [80, 9]);
});

test('khoá chờ ảnh: chỉ nhận khi truyền pendingScenes (bản nháp), build thường từ chối (AC-5-6)', () => {
  const q = fakeQuestion('場面把握', 'd1-q01', 'J4', 1);
  assert.match(validateQuestion(q).join(), /scene\.art: phải là một trong .*khoá chờ ảnh chỉ được nhận khi --draft/);
  assert.deepEqual(validateQuestion(q, 'x', { pendingScenes: [q.scene.art] }), []);
  assert.deepEqual(validateQuestion({ ...q, scene: { ...q.scene, art: SCENE_KEYS[0] } }), []);
  // validateContent: pendingScenes chỉ có hiệu lực khi draft = true
  const st = { ...fakeSet('de-1'), draft: true };
  const content = { site: { name: 'BJT-Learn' }, facts: {}, levels: [], mock: {}, images: {}, manifest: {}, sets: [st] };
  const sceneErr = (opts) => validateContent(content, { requireReview: false, ...opts }).filter((e) => e.includes('scene.art'));
  assert.equal(sceneErr({ draft: true, pendingScenes: sceneKeysOf(st) }).length, 0);
  assert.equal(sceneErr({ draft: false, pendingScenes: sceneKeysOf(st) }).length, 0, 'bộ nháp bị bỏ khỏi build thường');
  const done = { ...content, sets: [{ ...st, draft: false }] };
  assert.equal(validateContent(done, { requireReview: false, draft: false, pendingScenes: sceneKeysOf(st) }).filter((e) => e.includes('scene.art')).length, 30);
  assert.equal(validateContent(done, { requireReview: false, draft: true, pendingScenes: sceneKeysOf(st) }).filter((e) => e.includes('scene.art')).length, 0);
  // danh sách khoá chờ ảnh: có prompt, chưa có ảnh trong manifest, chưa vào SCENE_KEYS
  assert.deepEqual(pendingSceneKeys([SCENE_KEYS[0], 'moi-a', 'moi-b', 'moi-a'], { 'scene-moi-b': { file: 'x' } }), ['moi-a']);
  // câu chờ ảnh không có hash: canonical báo khoá để review-export bỏ qua
  assert.equal(pendingScene(q, {}), q.scene.art);
  assert.equal(pendingScene({ ...q, scene: { ...q.scene, art: 'phone' } }, { phone: 'a'.repeat(64) }), null);
  assert.equal(pendingScene(q3(), {}), null);
});

test('không trùng: stem+options chuẩn hoá, passage, document, lời thoại (trừ ナレーター), khoá và sha256 hình (AC-5-3, AC-5-6)', () => {
  const a = fakeSet('de-1');
  const b = fakeSet('de-2', 1000);
  const opts = { pendingScenes: sceneKeysOf(a, b) };
  assert.deepEqual(validateMockSets([a, b], opts), []);
  assert.match(validateMockSets([a, { ...b, id: 'de-1' }], opts).join('\n'), /id bộ "de-1" bị trùng/);
  // trùng câu luyện sau khi bỏ furigana và khoảng trắng
  const practice = { ...q3(), stem: '会議は （　　）', options: ['a', 'b', 'c', 'd'] };
  const dupStem = withQ(b, 60, { stem: '{会議|かいぎ}は（　　）', options: [' a', 'b', 'c ', 'd'] });
  assert.equal(normText('{会議|かいぎ}は （　　）'), '会議は（）');
  assert.match(validateMockSets([a, dupStem], { ...opts, practice: [practice] }).join('\n'), /d2-q61: stem \+ options trùng với t-q1/);
  assert.match(validateMockSets([a, withQ(b, 79, { passage: a.questions[79].passage })], opts).join('\n'), /d2-q80: passage trùng với d1-q80/);
  assert.match(validateMockSets([a, withQ(b, 40, { document: a.questions[40].document })], opts).join('\n'), /d2-q41: document trùng với d1-q41/);
  assert.match(validateMockSets([a, withQ(b, 30, { audio: a.questions[30].audio })], opts).join('\n'), /d2-q31: lời thoại/);
  // câu dẫn ナレーター giống nhau ở mọi câu nhưng không tính trùng (fixture dùng chung một câu dẫn)
  assert.ok(a.questions[0].audio.some((x) => x.speaker === 'ナレーター' && x.text === b.questions[0].audio[1].text));
  // hai câu luyện trùng nhau không phải việc của SPEC-5
  assert.deepEqual(validateMockSets([], { practice: [practice, { ...practice, id: 't-q9' }] }), []);
  // khoá hình dùng chung với câu khác (bộ đề hoặc câu luyện), ảnh trùng sha256
  const shared = withQ(b, 0, { scene: a.questions[0].scene });
  assert.match(validateMockSets([a, shared], opts).join('\n'), /d2-q01: khoá hình "t-d1-q01" dùng chung với d1-q01/);
  const withPractice = validateMockSets([a], { ...opts, practice: [{ ...q1(), scene: { art: 't-d1-q02', vi: 'x' } }] }).join('\n');
  assert.match(withPractice, /d1-q02: khoá hình "t-d1-q02" dùng chung với t-q2/);
  const shas = { 't-d1-q01': 'a'.repeat(64), phone: 'a'.repeat(64) };
  assert.match(validateMockSets([a], { ...opts, practice: [q1()], shas }).join('\n'), /d1-q01: ảnh "t-d1-q01" trùng sha256 với ảnh phone/);
});

test('phát hành từng bộ (SPEC-7 AC-7-4 v13, SPEC-5 AC-5-5 v5): bộ xong là lên, không chờ đợt, không cần dãy liên tiếp; đợt chưa đạt mẫu chặn bộ của đợt đó', () => {
  const sets = Array.from({ length: 15 }, (_, i) => fakeSet(`de-${i + 1}`, i * 100));
  const shas = Object.fromEntries(sceneKeysOf(...sets).map((k, i) => [k, String(i).padStart(64, '0')]));
  const reports = { ra: [], rb: [] };
  const verify = (st) => ({
    ...st,
    questions: st.questions.map((q) => {
      const hash = itemHash(q, shas);
      for (const r of ['ra', 'rb']) reports[r].push({ itemId: q.id, hash, reviewer: r, result: 'pass', date: '2026-12-13' });
      return { ...q, review: { status: 'verified', by: ['ra', 'rb'], date: '2026-12-13', hash } };
    }),
  });
  const ok = sets.map(verify);
  const waveIds = (wave) => Array.from({ length: 40 }, (_, i) => `d${(wave - 1) * 5 + 1 + (i % 5)}-q${String(1 + Math.floor(i / 5)).padStart(2, '0')}`);
  const sample = (wave, fails = 0) => ({ wave, seed: 1, items: waveIds(wave), fails: waveIds(wave).slice(0, fails), date: '2026-12-14' });
  const samples = [sample(1), sample(2), sample(3)];
  const ids = (list, extra = {}) => releasableSets(list, { reports, shas, samples, ...extra }).sets.map((st) => st.id);
  const reasons = (list, extra = {}) => releasableSets(list, { reports, shas, samples, ...extra }).reasons.join(' | ');
  const pick = (...nums) => nums.map((n) => `de-${n}`);
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  // 0, 2, 3, 5, 10 bộ verified, đợt đạt mẫu → phát hành 0, 2, 3, 5, 10
  for (const n of [0, 2, 3, 5, 10]) assert.deepEqual(ids(ok.slice(0, n)), ok.slice(0, n).map((st) => st.id), `${n} bộ`);
  assert.deepEqual(releasableSets(ok.slice(0, 10), { reports, shas, samples }).reasons, [], 'phát hành hết thì không có lý do');
  // bộ có lỗ: Đề 6 chưa verified (sửa sau khi duyệt), Đề 1–5 và 7–11 verified → phát hành 1–5, 7–11
  const hole = ok.slice(0, 11).map((st, i) => (i === 5 ? withQ(st, 3, { stem: `${st.questions[3].stem}。` }) : st));
  assert.deepEqual(ids(hole), pick(...range(1, 5), ...range(7, 11)));
  assert.match(reasons(hole), /de-6: 1 câu chưa kiểm định/);
  // thiếu file Đề 6 → vẫn 1–5, 7–11
  assert.deepEqual(ids([...ok.slice(0, 5), ...ok.slice(6, 11)]), pick(...range(1, 5), ...range(7, 11)), 'thiếu file Đề 6');
  // thứ tự theo số bộ dù danh sách vào lộn xộn
  assert.deepEqual(ids([ok[2], ok[0], ok[1]]), pick(1, 2, 3));
  // bộ draft hoặc thiếu câu: chỉ bộ đó không phát hành
  assert.deepEqual(ids(ok.slice(0, 10).map((st, i) => (i === 7 ? { ...st, draft: true } : st))), pick(...range(1, 7), 9, 10));
  assert.match(reasons(ok.slice(0, 10).map((st, i) => (i === 7 ? { ...st, draft: true } : st))), /de-8: còn là bản nháp/);
  const short = ok.slice(0, 10).map((st, i) => (i === 7 ? { ...st, questions: st.questions.slice(0, 79) } : st));
  assert.deepEqual(ids(short), pick(...range(1, 7), 9, 10));
  assert.match(reasons(short), /de-8: có 79\/80 câu/);
  // bộ không nháp chưa verified không làm hỏng: trả về, không ném
  assert.deepEqual(ids(sets.slice(0, 5)), []);
  assert.deepEqual(ids([...sets.slice(0, 2), ...ok.slice(2, 4)]), pick(3, 4));
  // đợt 2 lỗi mẫu > 5 % hoặc chưa lấy mẫu, đợt 1 và 3 đạt → Đề 1–5 và 11–15, không có 6–10
  assert.deepEqual(ids(ok, { samples: [sample(1), sample(2, 3), sample(3)] }), pick(...range(1, 5), ...range(11, 15)));
  assert.match(reasons(ok, { samples: [sample(1), sample(2, 3), sample(3)] }), /đợt 2 \(de-6…de-10\): tỉ lệ lỗi mẫu 7\.5 % > 5 %/);
  assert.deepEqual(ids(ok, { samples: [sample(1), sample(3)] }), pick(...range(1, 5), ...range(11, 15)));
  assert.match(reasons(ok, { samples: [sample(1), sample(3)] }), /đợt 2 \(de-6…de-10\) chưa lấy mẫu reviewer 3/);
  assert.deepEqual(ids(ok, { samples: [sample(1), sample(2, 2), sample(3)] }), pick(...range(1, 15)), 'đúng 5 % vẫn đạt');
  assert.deepEqual(ids(ok.slice(0, 5), { samples: [] }), [], 'chưa lấy mẫu đợt 1');
  // mẫu tính trên cả đợt (5 × 80 câu): đợt mới có 2 bộ vẫn cần ≥ 40 câu mẫu
  assert.deepEqual(ids(ok.slice(0, 2), { samples: [{ ...sample(1), items: waveIds(1).slice(0, 16) }] }), [], 'mẫu 16 câu < 10 % của 400');
  assert.deepEqual(ids(ok, { samples: [{ ...sample(1), items: ['x0'] }, sample(2), sample(3)] }), pick(...range(6, 15)), 'mẫu đợt 1 chưa đủ 10 %');
  assert.deepEqual(ids(ok, { samples: [{ ...sample(1), items: Array(40).fill('d1-q01') }, sample(2), sample(3)] }), pick(...range(6, 15)), 'mẫu lặp một id không đủ 10 %');
  // mẫu mới nhất của đợt thắng mẫu cũ
  assert.deepEqual(ids(ok.slice(0, 5), { samples: [sample(1, 10), sample(1)] }), pick(...range(1, 5)));
  // SPEC-7 v19: lấy mẫu lại mà không đạt thì gỡ cả bộ đã phát hành của đợt (mẫu cũ đạt không cứu)
  assert.deepEqual(ids(ok.slice(0, 5), { samples: [sample(1), sample(1, 10)] }), [], 'mẫu mới nhất lỗi > 5 % gỡ bộ');
  assert.deepEqual(ids(ok.slice(0, 5), { samples: [sample(1), { ...sample(1), items: waveIds(1).slice(0, 16) }] }), [], 'mẫu mới nhất < 10 % gỡ bộ');
  assert.match(reasons(ok.slice(0, 5), { samples: [sample(1), sample(1, 10)] }), /đợt 1 \(de-1…de-5\): tỉ lệ lỗi mẫu/);
  // có ≥ 1 bộ phát hành (không nháp) thì bỏ Thi giờ thật dùng ngân hàng
  assert.ok(isFullRelease(ok.slice(0, 1)));
  assert.ok(isFullRelease(ok.slice(0, 2)));
  assert.ok(!isFullRelease([]));
  assert.ok(!isFullRelease([{ ...ok[0], draft: true }]));
  // bản nháp: mọi bộ có, kể cả câu chưa duyệt và bộ nháp
  const mau = { ...setMeta('de-mau'), draft: true, questions: [] };
  assert.deepEqual(releasableSets([...sets.slice(0, 3), mau], { draft: true }).sets.map((s) => s.id), ['de-1', 'de-2', 'de-3', 'de-mau']);
  assert.deepEqual(releasableSets([mau], {}).sets, []);
});

test('level.cardLine bắt buộc, 10–80 ký tự (SPEC-1 AC-1-35)', async () => {
  const { validateLevel } = await import('../src/lib/schema.mjs');
  const { readFileSync } = await import('node:fs');
  const facts = JSON.parse(readFileSync(new URL('../src/content/facts.json', import.meta.url), 'utf8'));
  const base = JSON.parse(readFileSync(new URL('../src/content/levels/j4.json', import.meta.url), 'utf8'));
  const card = (v) => validateLevel({ ...base, cardLine: v }, facts).filter((e) => e.includes('cardLine'));
  assert.deepEqual(card(base.cardLine), []);
  assert.equal(card(undefined).length, 1);
  assert.equal(card('Quá ngắn').length, 1, '< 10 ký tự');
  assert.deepEqual(card('a'.repeat(10)), [], 'biên 10');
  assert.deepEqual(card('a'.repeat(80)), [], 'biên 80');
  assert.equal(card('a'.repeat(81)).length, 1, '> 80 ký tự');
});
