// Test SPEC-7 giai đoạn 1a: ma trận tình huống (AC-7-1), trùng gần (AC-7-2), trùng chéo trường (AC-7-9),
// vị trí đáp án (AC-7-10), xong chữ / pre-pass / chặn giai đoạn hình (AC-7-12), phiếu giao việc.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  validateTopics, validatePhrases, crossFieldDups, nearDupPairs, jaccard, grams, fullText, answerBalance, isUniqueLongest,
  prepassHash, sceneKeyErrors, prepassErrors, setStatus, imageGate, waveOf, waveSets, waveSample, validateSamples, planSet, planAhead, scaleErrors,
  NEAR_DUP,
} from '../src/lib/scale.mjs';
import { fakeSet } from './fixtures/mock-sets.mjs';

const fx = JSON.parse(readFileSync(new URL('./fixtures/scale-regression.json', import.meta.url), 'utf8'));
const clone = (x) => JSON.parse(JSON.stringify(x));

/* ---------- AC-7-1 ---------- */
const catalogue = () => ({
  topics: [{ id: 't1', name: 'Công tác' }, { id: 't2', name: 'Tuyển dụng' }],
  situations: [
    { id: 's1', topic: 't1', field: 'văn phòng', task: 'email', role: 'cấp trên', name: 'A' },
    { id: 's2', topic: 't1', field: 'văn phòng', task: 'họp', role: 'đồng nghiệp', name: 'B' },
    { id: 's3', topic: 't1', field: 'bán hàng', task: 'điện thoại', role: 'khách', name: 'C' },
    { id: 's4', topic: 't1', field: 'bán hàng', task: 'báo cáo', role: 'khách', name: 'D' },
    { id: 's5', topic: 't2', field: 'nhân sự', task: 'họp', role: 'cấp trên', name: 'E' },
  ],
  assign: {},
});
const mini = (id, n) => ({ id, questions: Array.from({ length: n }, (_, i) => ({ id: `d${id.slice(3)}-q0${i + 1}` })) });

test('AC-7-1: bảng assign hợp lệ không có lỗi; thiếu dòng, dòng thừa, tình huống không có, trường topic trong câu là lỗi', () => {
  const t = catalogue();
  const st = mini('de-1', 3);
  t.assign = { 'd1-q01': 's1', 'd1-q02': 's2', 'd1-q03': 's5' };
  assert.deepEqual(validateTopics(t, [st]), []);
  const missing = clone(t); delete missing.assign['d1-q03'];
  assert.match(validateTopics(missing, [st]).join('\n'), /d1-q03: chưa có dòng/);
  const extra = clone(t); extra.assign['d9-q01'] = 's1';
  assert.match(validateTopics(extra, [st]).join('\n'), /dòng thừa "d9-q01"/);
  const bad = clone(t); bad.assign['d1-q01'] = 'zz';
  assert.match(validateTopics(bad, [st]).join('\n'), /tình huống "zz" không có/);
  const inQ = clone(st); inQ.questions[0].topic = 't1';
  assert.match(validateTopics(t, [inQ]).join('\n'), /không ghi chủ đề trong câu/);
  const badTopic = clone(t); badTopic.situations[0].topic = 'nope';
  assert.match(validateTopics(badTopic, [st]).join('\n'), /"nope" không có trong topics/);
});

test('AC-7-1: trong một bộ tình huống ≤ 1 lần, chủ đề ≤ 3 câu; toàn ngân hàng lệch lần dùng ≤ 3; de-mau không tính', () => {
  const t = catalogue();
  const st = mini('de-1', 4);
  t.assign = { 'd1-q01': 's1', 'd1-q02': 's1', 'd1-q03': 's5', 'd1-q04': 's5' };
  const e = validateTopics(t, [st]).join('\n');
  assert.match(e, /tình huống "s1" dùng 2 lần/);
  const cap = catalogue();
  cap.assign = { 'd1-q01': 's1', 'd1-q02': 's2', 'd1-q03': 's3', 'd1-q04': 's4' };
  assert.match(validateTopics(cap, [st]).join('\n'), /chủ đề "t1" có 4 câu/);
  // 5 bộ dùng s1 → s1 = 5 lần, các tình huống khác ít nhất 0 → lệch 5 > 3
  const sets = [1, 2, 3, 4, 5].map((n) => mini(`de-${n}`, 1));
  const spread = catalogue();
  spread.assign = Object.fromEntries(sets.map((s) => [s.questions[0].id, 's1']));
  assert.match(validateTopics(spread, sets).join('\n'), /lệch 5/);
  // đề mẫu không thuộc ngân hàng
  const demo = { id: 'de-mau', questions: [{ id: 'dmau-q01' }] };
  const ok = catalogue(); ok.assign = { 'd1-q01': 's1', 'd1-q02': 's2', 'd1-q03': 's5' };
  assert.deepEqual(validateTopics(ok, [mini('de-1', 3), demo]), []);
});

/* ---------- AC-7-9 ---------- */
test('AC-7-9: hồi quy d1-q72/d1-q17 Đề 1 vòng 1 bị bắt (trùng chéo trường)', () => {
  const [a, b] = fx.crossField;
  const errs = crossFieldDups([{ id: 'de-1', questions: [a, b] }]);
  assert.ok(errs.some((e) => /d1-q(17|72).*切符は私がまとめて買っておきます/.test(e) || /切符は私がまとめて買っておきます/.test(e)), errs.join('\n'));
});

test('AC-7-9: cụm trong _phrases.json khớp nguyên câu thì không bị báo; câu dài hơn chứa cụm vẫn bị báo', () => {
  const q = (id, line) => ({ id, stem: 'x', options: [], audio: [{ speaker: '男', text: line }] });
  const pair = [q('d1-q01', 'いつも大変お世話になっております。'), q('d1-q02', 'いつも大変お世話になっております。')];
  const phrases = [{ text: 'いつも大変お世話になっております', reviewer: 'r', note: 'n' }];
  assert.equal(crossFieldDups([{ id: 'de-1', questions: pair }]).length, 1);
  assert.deepEqual(crossFieldDups([{ id: 'de-1', questions: pair }], { phrases }), []);
  const longer = [q('d1-q01', 'いつも大変お世話になっております山田です。'), q('d1-q02', 'いつも大変お世話になっております山田です。')];
  assert.equal(crossFieldDups([{ id: 'de-1', questions: longer }], { phrases }).length, 1);
});

test('AC-7-9: phương án < 12 ký tự và ô bảng chỉ có số không bị báo; câu luyện trùng câu luyện không báo', () => {
  const a = { id: 'd1-q01', stem: '{部長|ぶちょう}は（　）。', options: ['いらっしゃいます', 'まいります'], document: { kind: 'table', rows: [['10:30〜12:00']] } };
  const b = { id: 'd2-q01', stem: '{社長|しゃちょう}は（　）。', options: ['いらっしゃいます', 'おります'], document: { kind: 'table', rows: [['10:30〜12:00']] } };
  assert.deepEqual(crossFieldDups([{ id: 'de-1', questions: [a] }, { id: 'de-2', questions: [b] }]), []);
  const p1 = { id: 'j4-q01', stem: '{同|おな}じ{文|ぶん}がここにあります。', options: [] };
  const p2 = { ...p1, id: 'j4-q02' };
  assert.deepEqual(crossFieldDups([], { practice: [p1, p2] }), []);
  assert.equal(crossFieldDups([{ id: 'de-1', questions: [{ ...p1, id: 'd1-q01' }] }], { practice: [p1] }).length, 1);
});

test('AC-7-9: _phrases.json dài quá 30 ký tự, có chữ số, thiếu reviewer là lỗi', () => {
  assert.deepEqual(validatePhrases([{ text: 'おはようございます', reviewer: 'r', note: 'n' }]), []);
  const e = validatePhrases([
    { text: 'あ'.repeat(31), reviewer: 'r', note: 'n' }, { text: '3時に会いましょう', reviewer: 'r', note: 'n' }, { text: 'こんにちは', reviewer: '', note: 'n' },
  ]).join('\n');
  assert.match(e, /tối đa 30/);
  assert.match(e, /chữ số/);
  assert.match(e, /reviewer: thiếu/);
});

/* ---------- AC-7-2 ---------- */
test('AC-7-2: cặp câu thật + bản diễn đạt lại ≥ 0,45 bị báo; cặp cũ d1-q72/d1-q17 chỉ ~0,08', () => {
  const [orig, para] = fx.paraphrase;
  const score = jaccard(grams(fullText(orig)), grams(fullText(para)));
  assert.ok(score >= 0.45, `score ${score}`);
  const pairs = nearDupPairs([{ id: 'de-1', questions: [orig] }, { id: 'de-2', questions: [{ ...para, id: 'd2-q71' }] }]);
  assert.equal(pairs.length, 1);
  const [a, b] = fx.crossField;
  assert.ok(jaccard(grams(fullText(a)), grams(fullText(b))) < 0.2);
});

test('AC-7-2: hai câu khác chủ đề không bị báo; cặp trong _similar-ok.json được bỏ qua', () => {
  const [orig, para] = fx.paraphrase;
  const [other] = fx.crossField; // câu đặt vé tàu, khác chủ đề nhà ăn
  assert.deepEqual(nearDupPairs([{ id: 'de-1', questions: [orig, { ...other, id: 'd1-q50' }] }]), []);
  const sets = [{ id: 'de-1', questions: [orig] }, { id: 'de-2', questions: [{ ...para, id: 'd2-q71' }] }];
  assert.deepEqual(nearDupPairs(sets, { ok: [{ a: 'd2-q71', b: 'd1-q71', reviewer: 'r', note: 'n' }] }), []);
});

/* ---------- AC-7-10 ---------- */
test('AC-7-10: vị trí đáp án 15–25 mỗi loại, phương án dài nhất duy nhất ≤ 22; bộ chưa đủ 80 không tính', () => {
  const st = fakeSet('de-1');
  st.questions.forEach((q, i) => { q.answer = i % 4; q.options = ['aa', 'aa', 'aa', 'aa']; });
  assert.deepEqual(answerBalance(st), []);
  const skew = clone(st);
  skew.questions.forEach((q, i) => { q.answer = i < 30 ? 0 : 1 + (i % 3); });
  assert.match(answerBalance(skew).join('\n'), /vị trí 1 có 30 câu/);
  const longest = clone(st);
  longest.questions.forEach((q, i) => { if (i < 23) q.options[q.answer] = 'aaaaaaaa'; });
  assert.match(answerBalance(longest).join('\n'), /23 câu có đáp án là phương án dài nhất/);
  assert.equal(isUniqueLongest({ options: ['{漢字|かんじ}', 'あい', 'う', 'え'], answer: 0 }), false, 'đếm sau khi bỏ furigana: 漢字 = 2 = あい');
  assert.deepEqual(answerBalance({ id: 'de-9', questions: skew.questions.slice(0, 40) }), []);
});

/* ---------- AC-7-12 ---------- */
const CH = { kaito: {}, hina: {} };
const EX = { 'extra-man': {} };
const sceneQ = (id, art, author = 'au') => ({ id, author, scene: { art, vi: 'Cảnh' }, stem: 's', options: ['a', 'b', 'c', 'd'], answer: 0 });

test('AC-7-12: hash pre-pass gồm câu (bỏ review, khoá trần) và toàn bộ mục prompt; đổi prompt thì đổi hash', () => {
  const q = sceneQ('d1-q01', 'k1');
  const p = { cast: ['kaito'], text: 'A' };
  const h = prepassHash(q, p);
  assert.equal(prepassHash({ ...q, review: { status: 'verified' } }, p), h, 'review không vào hash');
  assert.notEqual(prepassHash(q, { ...p, text: 'B' }), h);
  assert.notEqual(prepassHash(q, { ...p, crowd: 1 }), h, 'mọi trường của mục prompt');
  assert.notEqual(prepassHash({ ...q, stem: 't' }, p), h);
});

test('AC-7-12: khoá cảnh kiểm từng khoá (thiếu, cast rỗng, nhân vật lạ, > 4 ảnh tham chiếu)', () => {
  const ms = { ok: { cast: ['kaito'], text: 'x' }, empty: { cast: [], text: 'x' }, odd: { cast: ['zed'], text: 'x' },
    many: { cast: ['kaito', 'hina'], extras: ['extra-man', 'extra-man', 'extra-man'], text: 'x' } };
  assert.deepEqual(sceneKeyErrors('ok', ms, { characters: CH, extras: EX }), []);
  assert.match(sceneKeyErrors('none', ms, { characters: CH, extras: EX }).join(), /không có trong MOCK_SCENES/);
  assert.match(sceneKeyErrors('empty', ms, { characters: CH, extras: EX }).join(), /cast cần ≥ 1/);
  assert.match(sceneKeyErrors('odd', ms, { characters: CH, extras: EX }).join(), /"zed" không có/);
  assert.match(sceneKeyErrors('many', ms, { characters: CH, extras: EX }).join(), /quá 4/);
});

test('AC-7-12: pre-pass cần 2 reviewer khác nhau, không phải người soạn, đúng hash mới nhất', () => {
  const q = sceneQ('d1-q01', 'k1');
  const p = { cast: ['kaito'], text: 'A' };
  const h = prepassHash(q, p);
  const row = (reviewer, hash = h, result = 'pass') => ({ itemId: 'd1-q01', reviewer, hash, result });
  assert.deepEqual(prepassErrors(q, p, [row('reviewer-a'), row('reviewer-b')]), []);
  assert.equal(prepassErrors(q, p, [row('reviewer-a'), row('reviewer-a')]).length, 1, 'cùng một reviewer');
  assert.equal(prepassErrors(q, p, [row('reviewer-a'), row('au')]).length, 1, 'người soạn');
  assert.match(prepassErrors(q, { ...p, text: 'B' }, [row('reviewer-a'), row('reviewer-b')]).join(), /lệch hash/, 'sửa prompt sau khi duyệt');
  assert.equal(prepassErrors(q, p, [row('reviewer-a'), row('reviewer-b'), row('reviewer-b', h, 'fail')]).length, 1, 'dòng sau thắng');
});

const statusCtx = (overrides = {}) => ({
  validateReview: (q) => (q.scene ? ['chưa có ảnh'] : []), validateSet: () => [], prepass: [], mockScenes: {}, characters: CH, extras: EX, released: [],
  ...overrides,
});
function sceneSet() {
  const st = fakeSet('de-1');
  const mockScenes = {};
  for (const q of st.questions) if (q.scene) mockScenes[q.scene.art] = { cast: ['kaito'], text: `Scene ${q.id}` };
  const prepass = st.questions.filter((q) => q.scene).flatMap((q) => ['reviewer-a', 'reviewer-b']
    .map((reviewer) => ({ itemId: q.id, reviewer, result: 'pass', hash: prepassHash(q, mockScenes[q.scene.art]) })));
  return { st, mockScenes, prepass };
}

test('AC-7-12: setStatus — đủ thì text-done; thiếu pre-pass, prompt sửa sau khi duyệt, khoá cảnh thiếu thì writing', () => {
  const { st, mockScenes, prepass } = sceneSet();
  assert.equal(setStatus(st, statusCtx({ mockScenes, prepass })).status, 'text-done');
  const r1 = setStatus(st, statusCtx({ mockScenes, prepass: prepass.slice(2) }));
  assert.equal(r1.status, 'writing');
  assert.match(r1.reasons.join('\n'), /cần pre-pass/);
  const key = st.questions.find((q) => q.scene).scene.art;
  const edited = { ...mockScenes, [key]: { ...mockScenes[key], text: 'Đã sửa' } };
  assert.match(setStatus(st, statusCtx({ mockScenes: edited, prepass })).reasons.join('\n'), /lệch hash/);
  const { [key]: _drop, ...noKey } = mockScenes;
  assert.match(setStatus(st, statusCtx({ mockScenes: noKey, prepass })).reasons.join('\n'), /không có trong MOCK_SCENES/);
  const textFail = setStatus(st, statusCtx({ mockScenes, prepass, validateReview: () => ['chưa duyệt'] }));
  assert.equal(textFail.status, 'writing');
  assert.equal(setStatus({ ...st, questions: st.questions.slice(0, 40) }, statusCtx({ mockScenes, prepass })).status, 'writing');
  const all = setStatus(st, statusCtx({ mockScenes, prepass, validateReview: () => [] }));
  assert.equal(all.status, 'images');
  assert.equal(setStatus(st, statusCtx({ mockScenes, prepass, validateReview: () => [], released: ['de-1'] })).status, 'released');
});

test('đợt: 6 đợt × 5 bộ (đợt 1 = Đề 1–5)', () => {
  assert.deepEqual(waveSets(1), [1, 2, 3, 4, 5]);
  assert.deepEqual(waveSets(6), [26, 27, 28, 29, 30]);
  assert.equal(waveOf(5), 1);
  assert.equal(waveOf(6), 2);
  assert.equal(waveOf(30), 6);
});

test('AC-7-12: imageGate — thiếu bộ, đợt chưa lấy mẫu, mẫu thiếu 10 %, lỗi 6 % bị chặn; đúng 5 % và đủ mọi thứ thì được', () => {
  const plan = { targetSets: 10 };
  const statuses = (n) => Array.from({ length: n }, (_, i) => ({ id: `de-${i + 1}`, status: 'text-done' }));
  // id câu thật của đợt: đợt w gồm Đề 5w-4 … 5w (code gate #320: waveSample chỉ đếm id thuộc đợt, mỗi id một lần)
  const items = (k, wave = 1) => Array.from({ length: k }, (_, i) => `d${(wave - 1) * 5 + 1 + (i % 5)}-q${String(1 + Math.floor(i / 5)).padStart(2, '0')}`);
  const sample = (wave, k, fails = 0) => ({ wave, seed: 1, items: items(k, wave), fails: items(k, wave).slice(0, fails), date: '2026-12-13' });
  const good = [sample(1, 40), sample(2, 40)];
  assert.deepEqual(imageGate(statuses(10), good, plan), []);
  assert.match(imageGate(statuses(9), good, plan).join(), /còn 1\/10 bộ chưa xong chữ: de-10/);
  assert.match(imageGate(statuses(10), [sample(1, 40)], plan).join(), /đợt 2 .*chưa lấy mẫu/);
  assert.match(imageGate(statuses(10), [sample(1, 39), sample(2, 40)], plan).join(), /đợt 1: mẫu chưa đủ 10 %/);
  const sixPct = [sample(1, 50, 3), sample(2, 40)];
  assert.match(imageGate(statuses(10), sixPct, plan).join(), /6\.0 % > 5 %/);
  assert.deepEqual(imageGate(statuses(10), [sample(1, 40, 2), sample(2, 40)], plan), [], 'đúng 5 % vẫn được');
  assert.deepEqual(imageGate(statuses(10), [sample(1, 40, 10), sample(1, 40), sample(2, 40)], plan), [], 'mẫu mới nhất của đợt thắng');
  assert.match(imageGate(statuses(10), good, { targetSets: 28 }).join(), /bội của 5/);
  const writing = statuses(10); writing[3].status = 'writing';
  assert.match(imageGate(writing, good, plan).join(), /de-4/);
});

test('samples.json: định dạng {wave, seed, items, fails ⊆ items, date}', () => {
  assert.deepEqual(validateSamples([{ wave: 1, seed: 7, items: ['a'], fails: [], date: '2026-12-13' }]), []);
  const e = validateSamples([{ wave: 0, items: [], fails: ['z'], date: 'x' }]).join('\n');
  for (const re of [/wave/, /seed/, /items/, /date/]) assert.match(e, re);
  assert.match(validateSamples([{ wave: 1, seed: 1, items: ['a'], fails: ['b'], date: '2026-12-13' }]).join(), /không nằm trong items/);
});

test('plan-set: mỗi tình huống ≤ 1 lần, chủ đề ≤ 3, ưu tiên tình huống ít dùng, chạy lại ra cùng kết quả', () => {
  const t = catalogue();
  t.assign = { 'd1-q01': 's1' };
  const slots = Array.from({ length: 4 }, (_, i) => ({ id: `d2-q0${i + 1}` }));
  const plan = planSet(slots, t);
  const ids = plan.map((p) => p.situation.id);
  assert.equal(new Set(ids).size, 4);
  assert.ok(!ids.includes('s1') || ids.indexOf('s1') === 3, 's1 đã dùng nên xếp sau');
  assert.ok(plan.filter((p) => p.situation.topic === 't1').length <= 3);
  assert.deepEqual(planSet(slots, t), plan);
  assert.equal(planSet(Array.from({ length: 6 }, (_, i) => ({ id: `q${i}` })), t).filter((p) => !p.situation).length, 2, 'hết tình huống hợp lệ');
});

test('plan-set: tình huống trong avoid xếp sau cùng, vẫn được chọn khi hết lựa chọn', () => {
  const t = catalogue();
  t.assign = {};
  const slots = Array.from({ length: 4 }, (_, i) => ({ id: `d2-q0${i + 1}` }));
  const first = planSet(slots, t)[0].situation.id;
  const ids = planSet(slots, t, { avoid: [first] }).map((p) => p.situation.id);
  assert.notEqual(ids[0], first);
  assert.ok(!ids.slice(0, 3).includes(first), 'tình huống tránh không chiếm ô đầu');
  // t1 tối đa 3 câu nên ô thứ 4 chỉ còn s5 (t2): tránh s5 vẫn phải chọn s5
  assert.deepEqual(planSet(slots, t, { avoid: ['s5'] }).map((p) => p.situation.id), ['s1', 's2', 's3', 's5']);
});

test('scaleErrors: thiếu tệp quy mô báo lỗi; targetSets phải là bội của 5', () => {
  const e = scaleErrors([mini('de-1', 1)], { topics: null, phrases: null, similarOk: null, plan: { targetSets: 33 }, samples: [] }).join('\n');
  assert.match(e, /_topics.json: thiếu/);
  assert.match(e, /_phrases.json: thiếu/);
  assert.match(e, /_similar-ok.json: thiếu/);
  assert.match(e, /bội của 5/);
  assert.deepEqual(scaleErrors([], undefined), []);
});

/* ---------- bổ sung sau code gate #314 ---------- */
test('AC-7-1: planAhead — chủ đề quá nhiều tình huống làm lệch lần dùng thì báo bộ gãy; tách chủ đề thì đủ', () => {
  // 1 chủ đề 9 tình huống + 1 chủ đề 1 tình huống, bộ 4 câu, tối đa 3 câu/chủ đề: t1 mỗi bộ chỉ dùng 3/9 nên lệch dần
  const big = { topics: [{ id: 't1', name: 'A' }, { id: 't2', name: 'B' }],
    situations: [...Array.from({ length: 9 }, (_, i) => ({ id: `a${i}`, topic: 't1' })), { id: 'b0', topic: 't2' }]
      .map((x) => ({ ...x, field: 'f', task: 'k', role: 'r', name: 'n' })), assign: {} };
  const e = planAhead(big, { from: 1, to: 10, size: 4 });
  assert.ok(e.length, 'phải gãy');
  assert.match(e[0], /^de-\d+ \(mô phỏng\): .*(lệch|thiếu tình huống)/);
  const split = clone(big);
  split.topics.push({ id: 't3', name: 'C' }, { id: 't4', name: 'D' });
  split.situations.forEach((x, i) => { if (i >= 3 && i < 6) x.topic = 't3'; else if (i >= 6 && i < 9) x.topic = 't4'; });
  assert.deepEqual(planAhead(split, { from: 1, to: 10, size: 4 }), []);
  // dòng assign của bộ ≥ from bị bỏ, không tính là dòng thừa
  split.assign = { 'd5-q01': 'a0', 'dmau-q01': 'a1' };
  assert.deepEqual(planAhead(split, { from: 1, to: 3, size: 4 }), []);
  // dòng assign của bộ < from được giữ và kiểm như ngân hàng
  const bad = clone(split); bad.assign = { 'd1-q01': 'a0', 'd1-q02': 'a0' };
  assert.match(planAhead(bad, { from: 2, to: 2, size: 4 }).join('\n'), /tình huống "a0" dùng 2 lần/);
});

test('AC-7-2: cặp Jaccard trong vùng 0,45–0,6 vẫn bị báo; dưới 0,45 thì không', () => {
  const base = 'あいうえおかきくけこさしすせそたちつてと';
  const q = (id, stem) => ({ id, stem, options: [] });
  const near = base.slice(0, 15) + 'なにぬねの';
  const score = jaccard(grams(near), grams(base));
  assert.ok(score >= NEAR_DUP && score < 0.6, `score ${score}`);
  assert.equal(nearDupPairs([{ id: 'de-1', questions: [q('d1-q01', base)] }, { id: 'de-2', questions: [q('d2-q01', near)] }]).length, 1);
  const far = base.slice(0, 11) + 'なにぬねのはひふへ';
  assert.ok(jaccard(grams(far), grams(base)) < NEAR_DUP);
  assert.deepEqual(nearDupPairs([{ id: 'de-1', questions: [q('d1-q01', base)] }, { id: 'de-2', questions: [q('d2-q01', far)] }]), []);
});

test('AC-7-9: câu trùng trong ô bảng và câu sau xuống dòng vẫn bị báo', () => {
  const row = '会議室の予約は総務部にお願いします';
  const t = (id) => ({ id, stem: 'x', options: [], document: { kind: 'table', rows: [['予約', row]] } });
  assert.equal(crossFieldDups([{ id: 'de-1', questions: [t('d1-q01')] }, { id: 'de-2', questions: [t('d2-q01')] }]).length, 1);
  // không tách dòng thì hai câu ghép khác nhau, không câu nào chứa câu kia
  const a = { id: 'd1-q02', stem: `${row}\nよろしくお願いいたします`, options: [] };
  const b = { id: 'd2-q02', stem: `${row}\nありがとうございました`, options: [] };
  assert.equal(crossFieldDups([{ id: 'de-1', questions: [a] }, { id: 'de-2', questions: [b] }]).length, 1);
});

test('AC-7-10: biên — mỗi vị trí đúng 15 hoặc 25 câu và đúng 22 câu dài nhất thì đạt; 14, 26, 23 thì lỗi', () => {
  const make = (counts, longest = 0) => {
    const st = fakeSet('de-1');
    const ans = counts.flatMap((n, i) => Array(n).fill(i));
    st.questions.forEach((q, i) => { q.answer = ans[i]; q.options = ['aa', 'aa', 'aa', 'aa']; if (i < longest) q.options[q.answer] = 'aaaaaaaa'; });
    return answerBalance(st);
  };
  assert.deepEqual(make([15, 25, 20, 20], 22), []);
  assert.match(make([14, 26, 20, 20]).join('\n'), /vị trí 1 có 14 câu[\s\S]*vị trí 2 có 26 câu/);
  assert.match(make([20, 20, 20, 20], 23).join('\n'), /23 câu/);
});

test('AC-7-1: biên lệch lần dùng toàn ngân hàng — lệch 3 đạt, lệch 4 lỗi', () => {
  const run = (k) => {
    const sets = Array.from({ length: k }, (_, i) => mini(`de-${i + 1}`, 1));
    const t = catalogue();
    t.assign = Object.fromEntries(sets.map((s) => [s.questions[0].id, 's1']));
    return validateTopics(t, sets).join('\n');
  };
  assert.equal(run(3), '', 'lệch 3 = SITUATION_SPREAD vẫn đạt');
  assert.match(run(4), /lệch 4 \(> 3\)/);
});

test('AC-7-1: planAhead — thiếu tình huống cho ô thì báo; dòng của chính bộ from bị bỏ; ngân hàng gốc lỗi thì trả lỗi gốc', () => {
  const tiny = catalogue();
  // 5 tình huống, 2 chủ đề (t1 ≤ 3, t2 1 tình huống): bộ 5 câu chỉ xếp được 4 ô
  assert.match(planAhead(tiny, { from: 1, to: 1, size: 5 }).join('\n'), /^de-1 \(mô phỏng\): thiếu tình huống cho 1 ô/);
  const ok = catalogue();
  ok.assign = { 'd2-q01': 's1', 'd2-q02': 's1' };
  assert.deepEqual(planAhead(ok, { from: 2, to: 2, size: 4 }), [], 'dòng assign của bộ = from bị bỏ (sẽ xếp lại)');
  const bad = catalogue();
  bad.assign = { 'd1-q01': 'khong-co' };
  const e = planAhead(bad, { from: 2, to: 5, size: 4 });
  assert.ok(e.length && e.every((x) => !x.includes('mô phỏng')), 'lỗi ngân hàng gốc báo trước, không mô phỏng');
});

test('AC-7-2: đúng ngưỡng 0,45 vẫn bị báo (≥), ngay dưới thì không', () => {
  const q = (id, stem) => ({ id, stem, options: [] });
  const pair = (a, b, threshold) => nearDupPairs([{ id: 'de-1', questions: [q('d1-q01', a)] }, { id: 'de-2', questions: [q('d2-q01', b)] }], { threshold });
  const a = 'あいうえおかきくけこさしすせそたちつてと';
  const b = a.slice(0, 15) + 'なにぬねの';
  const s = jaccard(grams(a), grams(b));
  assert.equal(pair(a, b, s).length, 1, 'điểm = ngưỡng thì báo');
  assert.equal(pair(a, b, s + 1e-9).length, 0, 'điểm < ngưỡng thì không');
});

test('AC-7-7 (code gate #320): mẫu lấy mẫu chỉ đếm id câu thuộc đúng đợt, mỗi id một lần; fails ngoài items không tính', () => {
  const ids = (k, from = 1) => Array.from({ length: k }, (_, i) => `d${from + (i % 5)}-q${String(1 + Math.floor(i / 5)).padStart(2, '0')}`);
  const s = (items, fails = []) => [{ wave: 1, seed: 1, items, fails, date: '2026-12-14' }];
  assert.equal(waveSample(s(ids(40)), 1, 400).enough, true);
  assert.equal(waveSample(s(Array(40).fill('d1-q01')), 1, 400).enough, false, '40 bản sao một id không đủ');
  assert.equal(waveSample(s(ids(40, 6)), 1, 400).enough, false, 'id của đợt 2 không tính cho đợt 1');
  assert.equal(waveSample(s([...ids(39), 'x0']), 1, 400).enough, false, 'id lạ không tính');
  assert.equal(waveSample(s(ids(40), ['d9-q01', 'd1-q01', 'd1-q01']), 1, 400).rate, 1 / 40, 'fails ngoài items và trùng không tính');
  assert.equal(waveSample(s([]), 1, 400).rate, 1, 'mẫu rỗng coi như lỗi 100 %');
});

test('BL-13: build thường bỏ bộ nháp — dòng assign của câu bộ nháp không là dòng thừa, dòng thừa thật vẫn bị báo', () => {
  const t = catalogue();
  const st = mini('de-1', 3);
  const draft = { ...mini('de-2', 1), draft: true };
  t.assign = { 'd1-q01': 's1', 'd1-q02': 's2', 'd1-q03': 's5', 'd2-q01': 's3' };
  const scale = { topics: t, phrases: { phrases: [] }, similarOk: [], plan: null, samples: null };
  const extraRows = (errs) => errs.filter((e) => e.includes('dòng thừa'));
  // Không có danh sách mọi bộ: d2-q01 bị coi là thừa (hành vi cũ).
  assert.match(extraRows(scaleErrors([st], scale)).join('\n'), /dòng thừa "d2-q01"/);
  // Có allSets (gồm bộ nháp): không còn dòng thừa.
  assert.deepEqual(extraRows(scaleErrors([st], scale, { allSets: [st, draft] })), []);
  // Id không thuộc bộ nào vẫn là dòng thừa.
  t.assign['d9-q01'] = 's1';
  assert.match(extraRows(scaleErrors([st], scale, { allSets: [st, draft] })).join('\n'), /dòng thừa "d9-q01"/);
  assert.doesNotMatch(extraRows(scaleErrors([st], scale, { allSets: [st, draft] })).join('\n'), /d2-q01/);
});
