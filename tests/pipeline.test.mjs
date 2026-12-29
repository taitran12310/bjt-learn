// SPEC-11: máy kiểm (lint) và set-pipe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { counterRubyErrors, weekdayErrors, quoteWarnings, sceneTextRiskErrors } from '../scripts/lib/lint.mjs';
import { makeAnswers, passedBoth, frameLine, similarLines, compareFor, mergeFragments, insertScenes, recordErrors, parsePlan, compactQ, nearestErrors, framesErrors, frameCard } from '../scripts/lib/pipe.mjs';
import { p2Errors, scenePrompt } from '../scripts/art-prompts.mjs';

const root = new URL('..', import.meta.url).pathname;
// Bộ đề kế tiếp chưa có file: các test start/next cần một bộ chưa tạo (trước đây ghi cứng 12, hỏng khi Đề 12 được soạn).
const NEW = (() => { let n = 1; while (existsSync(join(root, `src/content/mock-sets/de-${n}.json`))) n++; return n; })();
const Q = (text, extra = {}) => ({ id: 'd99-q01', stem: text, options: ['あ', 'い', 'う', 'え'], answer: 0, ...extra });

test('AC-11-1: ruby số đếm — số đổi âm ngoài ruby là lỗi, số đọc đều thì không', () => {
  const bad = ['30{分|ぷん}', '5{分|ぷん}', '4{時|じ}', '9{時|じ}', '3{日|か}', '20{日|か}', '7{月|がつ}', '2{人|り}', '14{人|にん}', '4{年|ねん}',
    '1{回|かい}', '6{個|こ}', '50{個|こ}', '3{本|ほん}', '3{階|かい}', '8{冊|さつ}', '3{泊|はく}', '4{泊|はく}', '3{足|そく}', '20{歳|さい}',
    '1{週|しゅう}', '6{か月|かげつ}', '4{円|えん}', '4{時間|じかん}'];
  for (const s of bad) assert.equal(counterRubyErrors(Q(s)).length, 1, s);
  const ok = ['5{分|ふん}', '10{枚|まい}', '11{時|じ}', '25{日|にち}', '5{月|がつ}', '3{人|にん}', '3{回|かい}', '6{冊|さつ}', '6{歳|さい}',
    '6{週|しゅう}', '6{足|そく}', '3{年|ねん}', '{30分|さんじゅっぷん}', '{3階|さんがい}', '500{円|えん}', '2{時間|じかん}'];
  for (const s of ok) assert.deepEqual(counterRubyErrors(Q(s)), [], s);
  // reading khác gốc dù số đọc đều cũng là lỗi
  assert.equal(counterRubyErrors(Q('3{階|がい}')).length, 1);
  // audio/options/document cũng được quét, explanation thì không
  assert.equal(counterRubyErrors(Q('x', { audio: [{ speaker: '男', text: '10{分|ぷん}' }] })).length, 1);
  assert.deepEqual(counterRubyErrors(Q('x', { explanation: { correct: '10{分|ぷん}' } })), []);
});

test('AC-11-2: thứ trong tuần phải khớp lịch một năm 2024–2030', () => {
  assert.deepEqual(weekdayErrors(Q('{12月|じゅうにがつ}{18日|じゅうはちにち}（{金|きん}）')), []); // 2026-12-18 thứ Sáu
  assert.deepEqual(weekdayErrors(Q('5月12日（月）と5月13日（火）')), []); // 2025
  assert.equal(weekdayErrors(Q('12月18日（金）と12月19日（金）')).length, 1);
  assert.equal(weekdayErrors(Q('2月30日（月）')).length, 1);
  assert.deepEqual(weekdayErrors(Q('会議は午後です')), []);
});

test('AC-11-3: lời giải trích 「…」 phải có trong câu (cảnh báo), bỏ qua đoạn có 〜', () => {
  const q = Q('{資料|しりょう}を{送|おく}ります', { explanation: { correct: 'Câu nói 「資料を送ります」, mẫu 「〜ます」.', options: ['Sai: 「会議室」'] } });
  const w = quoteWarnings(q);
  assert.equal(w.length, 1);
  assert.match(w[0], /会議室/);
});

test('AC-11-4: cảnh mới không có đồ vật hay sinh chữ; có câu tay áo và câu plain', () => {
  const A = { p2Errors, scenePrompt };
  const good = { cast: ['kaito'], text: 't', p2: 'Exactly one person. A man in a grey suit (reference image 1) holds a plain white sheet. Every jacket cuff shows only two small plain round buttons in the same colour as the jacket.' };
  assert.deepEqual(sceneTextRiskErrors('d99-a', good, A), []);
  const cal = { ...good, p2: `${good.p2} A calendar hangs on the wall.` };
  assert.match(sceneTextRiskErrors('d99-a', cal, A).join(), /calendar/);
  assert.deepEqual(sceneTextRiskErrors('d99-a', { ...good, p2: `${good.p2} A blank calendar hangs on the wall.` }, A), []);
  const noCuff = { ...good, p2: 'Exactly one person. A man in a grey suit (reference image 1) stands.' };
  assert.match(sceneTextRiskErrors('d99-a', noCuff, A).join(), /nút tay áo/);
  const box = { ...good, p2: `${good.p2} He carries a box.` };
  assert.match(sceneTextRiskErrors('d99-a', box, A).join(), /box/);
  assert.match(sceneTextRiskErrors('d99-a', { cast: ['kaito'], text: 't' }, A).join(), /phải có p2/);
  assert.match(sceneTextRiskErrors('d99-a', { ...good, p2: 'A man (reference image 1).' }, A).join(), /Exactly/);
});

test('AC-11-5: answers đúng luật và lặp lại được; gói có câu cùng tình huống', () => {
  const a = makeAnswers(11);
  assert.equal(a.length, 80);
  for (const i of [0, 1, 2, 3]) assert.equal(a.filter((x) => x === i).length, 20);
  for (let i = 3; i < 80; i += 1) assert.ok(new Set(a.slice(i - 3, i + 1)).size > 1, `4 câu liền ở ${i}`);
  assert.deepEqual(makeAnswers(11), a);
  assert.notDeepEqual(makeAnswers(12), a);
  const plan = parsePlan('| d11-q01 | 1 | 場面把握 | J4 | Chào hỏi | Tiệc (`welcome-party`) | văn phòng | chào | đồng nghiệp |');
  assert.equal(plan[0].situationId, 'welcome-party');
  assert.equal(plan[0].part, 1);
  assert.match(compactQ({ id: 'x', type: 't', stem: '{会議|かいぎ}', options: ['a', 'b'], answer: 1 }), /会議.*đáp án 1/);
});

test('AC-11-5/AC-11-8: compareFor đặt câu cùng tình huống trước, tối đa 4', () => {
  const mk = (id, stem) => ({ id, stem, options: ['x'], answer: 0 });
  const bank = [mk('a', '会議の資料を明日までに送ってください'), mk('b', '全然ちがう話題です今日は'), mk('c', '会議の資料を明日までに送ります'),
    mk('d', 'x1'), mk('e', 'x2'), mk('f', 'x3')];
  const q = mk('q', '会議の資料を明日までに送ってください');
  const out = compareFor(q, { bank, assign: { q: 's1', b: 's1' } });
  assert.equal(out.length, 4);
  assert.equal(out[0].id, 'b');
  assert.equal(out[1].id, 'a');
});

test('AC-11-7: mergeFragments đủ 80 câu đúng thứ tự; insertScenes chạy lại cho cùng kết quả', () => {
  const qs = Array.from({ length: 80 }, (_, i) => ({ id: `d11-q${String(i + 1).padStart(2, '0')}`, ...(i === 0 ? { scene: { art: 'd11-a' } } : {}) }));
  const frags = [{ questions: qs.slice(0, 25), scenes: { 'd11-a': { cast: ['kaito'], text: 't' }, 'd11-unused': {} } }, { questions: qs.slice(25, 50) }, { questions: qs.slice(50) }];
  const out = mergeFragments(frags, 11, { id: 'de-11' });
  assert.equal(out.set.draft, true);
  assert.equal(out.set.questions.length, 80);
  assert.deepEqual(Object.keys(out.scenes), ['d11-a']);
  assert.throws(() => mergeFragments([frags[0], frags[2]], 11, {}), /thiếu d11-q26/);
  assert.throws(() => mergeFragments([{ questions: qs.slice(0, 25) }, frags[1], frags[2]], 11, {}), /thiếu prompt cảnh/);
  const src = ['x = {', '  // Đề 10 (SPEC-7): 30 cảnh.', '  "d10-a": {},', '};'].join('\n');
  const once = insertScenes(src, 11, out.scenes);
  assert.equal(insertScenes(once, 11, out.scenes), once);
  assert.match(once, /\/\/ Đề 11 \(SPEC-7\): 30 cảnh\.\n {2}"d11-a": \{"cast":\["kaito"\],"text":"t"\},\n\};/);
});

test('AC-11-9: recordErrors từ chối thiếu mục, hash sai, reviewer sai, result lạ', () => {
  const pack = { items: [{ itemId: 'q1', hash: 'h1' }, { itemId: 'q2', hash: 'h2' }] };
  const row = (itemId, hash, extra = {}) => ({ itemId, hash, reviewer: 'reviewer-a', result: 'pass', notes: 'ok', date: '2026-12-18', ...extra });
  assert.deepEqual(recordErrors(pack, [row('q1', 'h1'), row('q2', 'h2')], 'reviewer-a'), []);
  assert.match(recordErrors(pack, [row('q1', 'h1')], 'reviewer-a').join(), /q2: thiếu kết quả/);
  assert.match(recordErrors(pack, [row('q1', 'hX'), row('q2', 'h2')], 'reviewer-a').join(), /hash khác gói/);
  assert.match(recordErrors(pack, [row('q1', 'h1'), row('q2', 'h2')], 'reviewer-b').join(), /reviewer phải là reviewer-b/);
  assert.match(recordErrors(pack, [row('q1', 'h1', { result: 'unclear' }), row('q2', 'h2')], 'reviewer-a').join(), /pass\/fail/);
});

// v8: `legacy` bỏ các mã tình huống lớp mới (since ≥ 21) để test gói người soạn vẫn có câu cũ cùng tình huống (mã cũ).
// Mã lớp mới đã có câu dùng (Đề ≥ 21 đã commit) được giữ, vì `assign` trỏ tới chúng; mã chưa dùng vẫn bỏ.
const tmpRoot = ({ legacy = false } = {}) => {
  const tmp = mkdtempSync(join(tmpdir(), 'pipe-'));
  for (const d of ['scripts', 'src', 'tools/art', 'docs/content-review', 'package.json']) {
    if (existsSync(join(root, d))) cpSync(join(root, d), join(tmp, d), { recursive: true, filter: (p) => !p.includes('/out/') && !p.includes('/_parts') && !p.includes('/vast') });
  }
  // Bỏ dòng assign của bộ chưa ghép (đang soạn) để kho tạm sạch như sau commit.
  const tp = join(tmp, 'src/content/mock-sets/_topics.json');
  const t = JSON.parse(readFileSync(tp, 'utf8'));
  const sets = new Set(readdirSync(join(tmp, 'src/content/mock-sets')).filter((f) => /^de-\d+\.json$/.test(f)).map((f) => `d${f.slice(3, -5)}-`));
  t.assign = Object.fromEntries(Object.entries(t.assign).filter(([k]) => sets.has(k.replace(/q\d+$/, ''))));
  if (legacy) {
    const used = new Set(Object.values(t.assign));
    t.situations = t.situations.filter((x) => !(x.since >= 21) || used.has(x.id));
  }
  writeFileSync(tp, JSON.stringify(t, null, 2));
  return tmp;
};
const pipe = (tmp, ...args) => execFileSync('node', [join(tmp, 'scripts/set-pipe.mjs'), ...args], { env: { ...process.env, SET_PIPE_ROOT: tmp }, encoding: 'utf8', stdio: 'pipe', cwd: tmp });
// v8 AC-11-25: các test v5–v7 chạy nhánh một file câu cũ (k = 1); nhánh chia mảnh có test riêng.
const pipe1 = (tmp, ...args) => execFileSync('node', [join(tmp, 'scripts/set-pipe.mjs'), ...args], { env: { ...process.env, SET_PIPE_ROOT: tmp, SET_PIPE_FRAMES_MAX: '100000000' }, encoding: 'utf8', stdio: 'pipe', cwd: tmp });

test('AC-11-9: set-pipe record sai hash thì không đổi file hồ sơ; prepass vào prepass-*.json', () => {
  const tmp = tmpRoot();
  const W = join(tmp, 'tools/work/de-99');
  mkdirSync(W, { recursive: true });
  writeFileSync(join(W, 'review-r1.json'), JSON.stringify({ items: [{ itemId: 'd99-q01', hash: 'h', kind: 'question' }] }));
  const r = (h) => [{ itemId: 'd99-q01', hash: h, reviewer: 'reviewer-a', result: 'pass', notes: '', date: 'x' }];
  writeFileSync(join(W, 'r1-a.json'), JSON.stringify(r('WRONG')));
  writeFileSync(join(W, 'r1-b.json'), JSON.stringify(r('h').map((x) => ({ ...x, reviewer: 'reviewer-b' }))));
  const before = readFileSync(join(tmp, 'docs/content-review/reviewer-a.json'), 'utf8');
  assert.throws(() => pipe(tmp, 'record', '99', '1'));
  assert.equal(readFileSync(join(tmp, 'docs/content-review/reviewer-a.json'), 'utf8'), before);
  writeFileSync(join(W, 'r1-a.json'), JSON.stringify(r('h')));
  pipe(tmp, 'record', '99', '1');
  const after = JSON.parse(readFileSync(join(tmp, 'docs/content-review/reviewer-a.json'), 'utf8'));
  assert.equal(after.length, JSON.parse(before).length + 1);
  const preBefore = JSON.parse(readFileSync(join(tmp, 'docs/content-review/prepass-b.json'), 'utf8')).length;
  writeFileSync(join(W, 'review-r2.json'), JSON.stringify({ items: [{ itemId: 'd99-q02', hash: 'p', kind: 'prepass' }] }));
  writeFileSync(join(W, 'r2-a.json'), JSON.stringify([{ itemId: 'd99-q02', hash: 'p', reviewer: 'reviewer-a', result: 'fail', notes: 'x', date: 'x' }]));
  writeFileSync(join(W, 'r2-b.json'), JSON.stringify([{ itemId: 'd99-q02', hash: 'p', reviewer: 'reviewer-b', result: 'pass', notes: '', date: 'x' }]));
  assert.match(pipe(tmp, 'record', '99', '2'), /fail 1 câu/);
  assert.equal(JSON.parse(readFileSync(join(tmp, 'docs/content-review/prepass-b.json'), 'utf8')).length, preBefore + 1);
  assert.equal(JSON.parse(readFileSync(join(tmp, 'docs/content-review/reviewer-a.json'), 'utf8')).length, after.length);
});

test('AC-11-8: passedBoth theo dòng mới nhất của từng reviewer', () => {
  const r = (reviewer, hash, result) => ({ itemId: 'q', reviewer, hash, result });
  assert.ok(passedBoth([r('reviewer-a', 'h', 'pass')], [r('reviewer-b', 'h', 'pass')], 'q', 'h'));
  assert.ok(!passedBoth([r('reviewer-a', 'h', 'pass'), r('reviewer-a', 'h', 'fail')], [r('reviewer-b', 'h', 'pass')], 'q', 'h'));
  assert.ok(!passedBoth([r('reviewer-a', 'old', 'pass')], [r('reviewer-b', 'h', 'pass')], 'q', 'h'));
  assert.ok(!passedBoth([r('reviewer-a', 'h', 'pass')], [], 'q', 'h'));
});

test('AC-11-8: set-pipe review — mục đủ 2 pass không vào, mục fail mới nhất vào; câu chưa ảnh là prepass có prompt', () => {
  const tmp = tmpRoot();
  assert.match(pipe(tmp, 'review', '10', '1'), /: 0 mục/);
  const ra = join(tmp, 'docs/content-review/reviewer-a.json');
  const rows = JSON.parse(readFileSync(ra, 'utf8'));
  const last = rows.filter((x) => x.itemId === 'd10-q56').at(-1);
  writeFileSync(ra, JSON.stringify([...rows, { ...last, result: 'fail' }]));
  const mp = join(tmp, 'tools/art/manifest.json');
  const man = JSON.parse(readFileSync(mp, 'utf8'));
  const key = Object.keys(man).find((k) => k.includes('d10-lunch-duty-onigiri'));
  delete man[key];
  writeFileSync(mp, JSON.stringify(man));
  pipe(tmp, 'review', '10', '2');
  const pack = JSON.parse(readFileSync(join(tmp, 'tools/work/de-10/review-r2.json'), 'utf8'));
  assert.deepEqual(pack.items.map((x) => [x.itemId, x.kind]), [['d10-q01', 'prepass'], ['d10-q56', 'question']]);
  assert.ok(pack.items[0].prompt?.cast);
  assert.ok(pack.items.every((x) => x.compare.length > 0 && x.compare.length <= 4));
});

test('AC-11-6: set-pipe check — cả bộ đã có ảnh sạch; mảnh có lỗi ruby và sai vị trí đáp án thì báo', () => {
  const tmp = tmpRoot();
  assert.match(pipe(tmp, 'check', '10'), /✓ không lỗi/);
  const W = join(tmp, 'tools/work/de-99');
  mkdirSync(W, { recursive: true });
  writeFileSync(join(W, 'answers.json'), JSON.stringify(Array(80).fill(3)));
  const set = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/de-10.json'), 'utf8'));
  const { review, ...q } = set.questions.find((x) => x.id === 'd10-q56');
  const frag = { questions: [{ ...q, id: 'd99-q01', stem: `{会議|かいぎ}は30{分|ぷん}${q.stem}` }] };
  writeFileSync(join(W, 'f.json'), JSON.stringify(frag));
  let out = '';
  try { pipe(tmp, 'check', '99', 'tools/work/de-99/f.json'); } catch (e) { out = e.stdout; }
  assert.match(out, /số ngoài ruby đổi âm "30\{分\|ぷん\}"/);
  assert.match(out, /answer phải là 3/);
});

test('AC-11-5: set-pipe start — gói đủ ô, có mọi câu cũ cùng tình huống, ≤ 100 000 ký tự (v3)', () => {
  const tmp = tmpRoot({ legacy: true });
  assert.match(pipe(tmp, 'start', '11'), /phiếu 80 ô, answers 0..3 = 20\/20\/20\/20/);
  const assign = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/_topics.json'), 'utf8')).assign;
  let all = '';
  // v12 AC-11-31: đọc mọi gói p1…pK (K từ parts.json), không chỉ p1–p3.
  const K = JSON.parse(readFileSync(join(tmp, 'tools/work/de-11/parts.json'), 'utf8')).parts;
  assert.ok(K >= 3 && K <= 6, `K = ${K}`);
  for (let p = 1; p <= K; p += 1) {
    const t = readFileSync(join(tmp, `tools/work/de-11/pack-p${p}.md`), 'utf8');
    assert.ok(t.length <= 100000, `p${p} ${t.length}`);
    all += t;
  }
  for (let i = 1; i <= 80; i += 1) {
    const id = `d11-q${String(i).padStart(2, '0')}`;
    assert.match(all, new RegExp(`### ${id} `));
    for (const [k, v] of Object.entries(assign)) if (v === assign[id] && !k.startsWith('d11-')) assert.ok(all.includes(`- ${k} [`), `${id} thiếu ${k}`);
  }
});

test('AC-11-12: targetSets = 30', () => {
  assert.equal(JSON.parse(readFileSync(join(root, 'src/content/mock-sets/_plan.json'), 'utf8')).targetSets, 30);
});

test('AC-11-1: số vi phạm cũ ở Đề 1–10 (chỉ báo, không chặn)', async (t) => {
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const c = loadContent(root);
  const old = c.sets.flatMap((s) => s.questions).flatMap((q) => [...counterRubyErrors(q), ...weekdayErrors(q)]);
  t.diagnostic(`vi phạm cũ AC-11-1/2: ${old.length} (${[...new Set(old.map((e) => e.split(':')[0]))].join(', ')})`);
  assert.ok(Array.isArray(old));
});

// ---- SPEC-11 v3 ----
const dropReviews = (tmp, prefix) => {
  for (const f of ['reviewer-a', 'reviewer-b', 'prepass-a', 'prepass-b']) {
    const p = join(tmp, `docs/content-review/${f}.json`);
    writeFileSync(p, JSON.stringify(JSON.parse(readFileSync(p, 'utf8')).filter((x) => !x.itemId.startsWith(prefix))));
  }
};
const dropD11Reviews = (tmp) => dropReviews(tmp, 'd11-');

test('AC-11-13: gói duyệt gọn — compare ≤ 2 (≤ 401 ký tự), similar ≤ 5 dòng; Đề 11 vòng 1 ≤ 85 % của 275 605; giữ được 4 câu trùng khung', async () => {
  const tmp = tmpRoot();
  dropD11Reviews(tmp);
  const out = pipe(tmp, 'review', '11', '1');
  const size = Number(/(\d+) ký tự/.exec(out)[1]);
  const pack = JSON.parse(readFileSync(join(tmp, 'tools/work/de-11/review-r1.json'), 'utf8'));
  assert.equal(pack.items.length, 80);
  for (const x of pack.items) {
    assert.ok(x.compare.length >= 1 && x.compare.length <= 2, x.itemId);
    for (const c of x.compare) assert.ok(c.length <= 401, `${x.itemId} ${c.length}`);
    assert.ok(x.similar.length <= 5 && x.similar.every((l) => l.length <= 90), x.itemId);
  }
  assert.ok(size <= 275605 * 0.85, `gói ${size} ký tự`);
  // Bản vòng 1 gốc của 4 câu trùng khung (trước khi sửa) phải gặp câu cũ bị trùng trong compare/similar.
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const c = loadContent(root);
  const bank = [...c.sets.flatMap((s) => (s.id === 'de-11' ? [] : s.questions)), ...c.levels.flatMap((l) => l.questions)];
  const assign = c.scale.topics.assign;
  const v1 = JSON.parse(readFileSync(join(root, 'tests/fixtures/de11-r1-frame-dups.json'), 'utf8'));
  for (const [id, dup] of [['d11-q41', 'd9-q34'], ['d11-q45', 'd4-q50'], ['d11-q75', 'd6-q71'], ['d11-q76', 'd6-q72']]) {
    const q = v1[id];
    const ids = [...compareFor(q, { bank, assign, limit: 2 }).map((x) => x.id), ...similarLines(q, { bank, assign, skip: 2, limit: 5 }).map((l) => l.split(':')[0])];
    assert.ok(ids.includes(dup), `${id} không thấy ${dup}`);
  }
});

test('AC-11-14: gói người soạn có mọi câu cùng dạng của bộ khác, ≤ 100 000 ký tự', async () => {
  const tmp = tmpRoot({ legacy: true });
  pipe(tmp, 'start', String(NEW));
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const c = loadContent(tmp);
  const bank = [...c.sets.flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)];
  for (const p of [1, 2, 3]) {
    const t = readFileSync(join(tmp, `tools/work/de-${NEW}/pack-p${p}.md`), 'utf8');
    assert.ok(t.length <= 100000, `p${p} ${t.length}`);
    const types = [...t.matchAll(new RegExp(`^\\| d${NEW}-q\\d+ \\| ([^|]+) \\|`, 'gm'))].map((m) => m[1].trim());
    for (const q of bank.filter((x) => types.includes(x.type))) assert.ok(t.includes(`- ${q.id}: `), `p${p} thiếu ${q.id}`);
  }
  assert.ok(frameLine({ id: 'x', stem: 'あ'.repeat(200) }).length <= 90);
});

test('AC-11-15: set-pipe next theo trạng thái', () => {
  const tmp = tmpRoot();
  assert.match(pipe(tmp, 'next', String(NEW)), new RegExp(`start ${NEW}`));
  pipe(tmp, 'start', String(NEW));
  assert.match(pipe(tmp, 'next', String(NEW)), /người soạn .*phần 1, 2, 3/);
  // Đề 11 với hồ sơ duyệt bỏ trống: chưa có gói → check + review 1
  dropD11Reviews(tmp);
  assert.match(pipe(tmp, 'next', '11'), /review 11 1/);
  pipe(tmp, 'review', '11', '1');
  assert.match(pipe(tmp, 'next', '11'), /reviewer-a, reviewer-b/);
  const W = join(tmp, 'tools/work/de-11');
  const pack = JSON.parse(readFileSync(join(W, 'review-r1.json'), 'utf8'));
  for (const r of ['a', 'b']) {
    writeFileSync(join(W, `r1-${r}.json`), JSON.stringify(pack.items.map((x, i) => ({ itemId: x.itemId, hash: x.hash, reviewer: `reviewer-${r}`, result: i === 0 ? 'fail' : 'pass', notes: 'n', date: '2026-12-18' }))));
  }
  assert.match(pipe(tmp, 'next', '11'), /record 11 1/);
  pipe(tmp, 'record', '11', '1');
  assert.ok(existsSync(join(W, 'fails-r1.md')));
  assert.match(pipe(tmp, 'next', '11'), /Sửa 1 câu fail \(d11-q01\)/);
  const sp = join(tmp, 'src/content/mock-sets/de-11.json');
  const set = JSON.parse(readFileSync(sp, 'utf8'));
  set.questions[0].explanation.correct += ' ';
  writeFileSync(sp, JSON.stringify(set, null, 2));
  assert.match(pipe(tmp, 'next', '11'), /review 11 2/);
});

test('AC-11-14: vượt ngưỡng thì rút dòng khung còn 60 ký tự; vẫn vượt thì start báo lỗi', () => {
  const tmp = tmpRoot({ legacy: true });
  pipe(tmp, 'start', String(NEW));
  const full = readFileSync(join(tmp, `tools/work/de-${NEW}/pack-p3.md`), 'utf8');
  const lines = full.split('\n').filter((l) => /^- [a-z0-9]+-q\d+: /.test(l));
  const save = lines.reduce((s, l) => s + Math.max(0, l.length - 62), 0);
  const cap = full.length - Math.floor(save / 2); // 90 → vượt, 60 → vừa
  const t2 = tmpRoot({ legacy: true });
  execFileSync('node', [join(t2, 'scripts/set-pipe.mjs'), 'start', String(NEW)], { cwd: t2, env: { ...process.env, SET_PIPE_ROOT: t2, SET_PIPE_PACK_MAX: String(cap) } });
  const p3 = readFileSync(join(t2, `tools/work/de-${NEW}/pack-p3.md`), 'utf8');
  assert.ok(p3.length <= cap);
  assert.ok(p3.split('\n').filter((l) => /^- [a-z0-9]+-q\d+: /.test(l)).every((l) => l.length <= 62));
  const t3 = tmpRoot({ legacy: true });
  assert.throws(() => execFileSync('node', [join(t3, 'scripts/set-pipe.mjs'), 'start', String(NEW)], { cwd: t3, stdio: 'pipe', env: { ...process.env, SET_PIPE_ROOT: t3, SET_PIPE_PACK_MAX: '20000' } }), /vượt 20000/);
});

// v12 AC-11-31: hạ ngưỡng từng bước (mỗi lần dưới gói lớn nhất) tới khi đúng một phần thi bị chia → 4 gói.
test('AC-11-31: phần thi vượt ngưỡng ở bậc cuối thì chia 2 gói tại ranh giới dạng; merge/next đọc K gói; gói con vẫn vượt thì báo lỗi', () => {
  const run = (cap) => {
    const t = tmpRoot({ legacy: true });
    let out = '';
    try { out = execFileSync('node', [join(t, 'scripts/set-pipe.mjs'), 'start', String(NEW)], { cwd: t, stdio: 'pipe', encoding: 'utf8', env: { ...process.env, SET_PIPE_ROOT: t, SET_PIPE_PACK_MAX: String(cap) } }); } catch (e) { out = `${e.stdout}${e.stderr}`; }
    const W = join(t, `tools/work/de-${NEW}`);
    const K = JSON.parse(readFileSync(join(W, 'parts.json'), 'utf8')).parts;
    const packs = Array.from({ length: K }, (_, i) => readFileSync(join(W, `pack-p${i + 1}.md`), 'utf8'));
    return { t, W, K, packs, out };
  };
  let r = run(10_000_000);
  assert.equal(r.K, 3);
  let guard = 0;
  let cap = 10_000_000;
  while (r.K === 3 && guard < 40) { cap = Math.max(...r.packs.map((x) => x.length)) - 1; r = run(cap); guard += 1; }
  assert.equal(r.K, 4, `không chạm 4 gói sau ${guard} lượt`);
  assert.ok(!/Gói vượt/.test(r.out), r.out);
  assert.ok(r.packs.every((x) => x.length <= cap), 'mỗi gói ≤ ngưỡng');
  assert.match(r.out, /gói p1\/p2\/p3\/p4 = /);
  const plan = parsePlan(readFileSync(join(r.W, 'plan.md'), 'utf8'));
  const idsOf = (txt) => [...txt.split('## Ô được giao')[1].split('## Câu cũ cùng tình huống')[0].matchAll(/^\| (d\d+-q\d+) \|/gm)].map((m) => m[1]);
  const per = r.packs.map(idsOf);
  assert.deepEqual(per.flat(), plan.map((x) => x.id), 'ghép lại đúng 80 id theo thứ tự');
  const typeOf = new Map(plan.map((x) => [x.id, x.type]));
  const typesOf = per.map((ids) => new Set(ids.map((id) => typeOf.get(id))));
  for (let i = 0; i < typesOf.length; i += 1) for (let j = i + 1; j < typesOf.length; j += 1) {
    for (const ty of typesOf[i]) assert.ok(!typesOf[j].has(ty), `dạng ${ty} nằm ở 2 gói`);
  }
  r.packs.forEach((txt, i) => {
    const frame = txt.split('## Khung đã dùng')[1].split('## Câu mẫu định dạng')[0];
    const heads = [...frame.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
    assert.deepEqual(new Set(heads), typesOf[i], `khung gói p${i + 1} chỉ có dạng của gói`);
    assert.match(txt, new RegExp(`frag-p${i + 1}\\.json`));
  });
  // next đòi 4 người soạn; đủ 3 mảnh vẫn đòi phần 4
  assert.match(pipe(r.t, 'next', String(NEW)), /phần 1, 2, 3, 4:/);
  for (const k of [1, 2, 3]) writeFileSync(join(r.W, `frag-p${k}.json`), '[]');
  assert.match(pipe(r.t, 'next', String(NEW)), /phần 4:/);
  // merge đọc đủ 4 mảnh: chỉ frag-p4 có 1 câu → "có 1/80" (merge chỉ đọc 3 mảnh sẽ in "có 0/80")
  const out = (f) => { try { f(); return ''; } catch (e) { return `${e.stdout}${e.stderr}`; } };
  writeFileSync(join(r.W, 'frag-p4.json'), JSON.stringify({ questions: [{ id: per[3][0] }] }));
  assert.match(out(() => pipe(r.t, 'merge', String(NEW))), /có 1\/80/);
  // gói con vẫn vượt → start báo lỗi
  const tiny = run(20000);
  assert.match(tiny.out, /Gói vượt 20000/);
  // thư mục không có parts.json → merge đọc 3 mảnh (bỏ qua frag-p4 có 1 câu)
  rmSync(join(r.W, 'parts.json'));
  assert.match(out(() => pipe(r.t, 'merge', String(NEW))), /có 0\/80/);
  // start lại với ngưỡng rộng → 3 gói, pack-p4.md cũ bị xoá
  execFileSync('node', [join(r.t, 'scripts/set-pipe.mjs'), 'start', String(NEW)], { cwd: r.t, stdio: 'pipe', env: { ...process.env, SET_PIPE_ROOT: r.t, SET_PIPE_PACK_MAX: '10000000' } });
  assert.equal(JSON.parse(readFileSync(join(r.W, 'parts.json'), 'utf8')).parts, 3);
  assert.ok(!existsSync(join(r.W, 'pack-p4.md')), 'pack-p4.md thừa phải bị xoá');
});

test('AC-11-14 (v6): dòng khung 60 vẫn vượt thì trích câu cũ cùng tình huống còn ≤ 400 ký tự', () => {
  const sec = (txt) => txt.split('## Câu cũ cùng tình huống')[1].split('## Khung đã dùng')[0];
  const run = (max) => {
    const t = tmpRoot({ legacy: true });
    execFileSync('node', [join(t, 'scripts/set-pipe.mjs'), 'start', String(NEW)], { cwd: t, stdio: 'pipe', env: { ...process.env, SET_PIPE_ROOT: t, SET_PIPE_PACK_MAX: String(max) } });
    return readFileSync(join(t, `tools/work/de-${NEW}/pack-p3.md`), 'utf8');
  };
  const full = run(10_000_000);
  const at60 = run(full.length - 1); // bậc 2: khung 60, câu cũ vẫn 600
  assert.ok(at60.length < full.length);
  const at400 = run(at60.length - 1); // bậc 3: câu cũ ≤ 400
  assert.ok(at400.length <= at60.length - 1);
  const longest = (txt) => Math.max(...sec(txt).split('\n').filter((l) => l.startsWith('- ')).map((l) => l.length));
  assert.ok(longest(at60) > 403, 'bậc 2 còn trích 600');
  assert.ok(longest(at400) <= 403, 'bậc 3 trích ≤ 400 (+ "- " và "…")');
});

test('AC-11-15: next — đủ mảnh chưa merge; xong chữ → tạo hình; câu giữ nguyên có keep-r<k>.md không kẹt', () => {
  const tmp = tmpRoot();
  pipe(tmp, 'start', String(NEW));
  for (const p of [1, 2, 3]) writeFileSync(join(tmp, `tools/work/de-${NEW}/frag-p${p}.json`), '[]');
  assert.match(pipe(tmp, 'next', String(NEW)), new RegExp(`merge ${NEW}`));
  // Đề 11 thật: chữ đã đủ 2 pass, 30 câu chờ ảnh
  assert.match(pipe(tmp, 'next', '11'), /Chữ xong\. Tạo hình|Chữ \+ hình đủ 2 pass/); // vẫn đúng khi Đề 11 đã đủ hình
  // vòng có câu fail mà người soạn giữ nguyên
  dropD11Reviews(tmp);
  pipe(tmp, 'review', '11', '1');
  const W = join(tmp, 'tools/work/de-11');
  const pack = JSON.parse(readFileSync(join(W, 'review-r1.json'), 'utf8'));
  for (const r of ['a', 'b']) writeFileSync(join(W, `r1-${r}.json`), JSON.stringify(pack.items.map((x, i) => ({ itemId: x.itemId, hash: x.hash, reviewer: `reviewer-${r}`, result: i === 0 ? 'fail' : 'pass', notes: 'n', date: '2026-12-18' }))));
  assert.match(pipe(tmp, 'next', '11'), /record 11 1/);
  pipe(tmp, 'record', '11', '1');
  assert.match(pipe(tmp, 'next', '11'), /Sửa 1 câu fail/);
  writeFileSync(join(W, 'keep-r1.md'), '- d11-q01: giữ vì ...\n');
  assert.match(pipe(tmp, 'next', '11'), /review 11 2/);
});

// ---- SPEC-11 v4 ----
test('AC-11-16: nearestErrors bắt thiếu, id không phải câu cũ, lý do ngắn', () => {
  const qs = [{ id: 'd13-q01' }, { id: 'd13-q02' }, { id: 'd13-q03' }, { id: 'd13-q04' }];
  const ids = new Set(['d9-q24', 'j1-q07']);
  const e = nearestErrors(qs, { 'd13-q01': 'd9-q24: khác việc xảy ra: hủy đơn chứ không thêm đơn', 'd13-q02': 'd99-q01: khác hẳn điểm kiểm tra', 'd13-q03': 'j1-q07: khác' }, ids);
  assert.equal(e.length, 3);
  assert.match(e.join('\n'), /d13-q02: nearest d99-q01 không phải câu cũ/);
  assert.match(e.join('\n'), /d13-q03: lý do nearest quá ngắn/);
  assert.match(e.join('\n'), /d13-q04: thiếu nearest/);
});

test('AC-11-16: check mảnh Đề ≥ 13 thiếu nearest thì exit 1; merge ghi nearest.json; review đưa câu khai lên đầu compare', async () => {
  const tmp = tmpRoot();
  pipe(tmp, 'start', String(NEW));
  const q = JSON.parse(readFileSync(join(root, 'src/content/mock-sets/de-1.json'), 'utf8')).questions[0];
  const fp = join(tmp, `tools/work/de-${NEW}/frag-x.json`);
  writeFileSync(fp, JSON.stringify({ questions: [{ ...q, id: `d${NEW}-q01` }] }));
  assert.throws(() => pipe(tmp, "check", String(NEW), `tools/work/de-${NEW}/frag-x.json`), (e) => /d\d+-q01: thiếu nearest/.test(e.stdout));
  // lời khai id có thật nhưng xa → cảnh báo
  writeFileSync(fp, JSON.stringify({ questions: [{ ...q, id: `d${NEW}-q01` }], nearest: { [`d${NEW}-q01`]: 'j1-q07: khác hẳn việc xảy ra và điểm kiểm' } }));
  assert.throws(() => pipe(tmp, 'check', String(NEW), `tools/work/de-${NEW}/frag-x.json`), (e) => /! d\d+-q01: nearest j1-q07 không thuộc 10 câu gần nhất/.test(e.stdout) && !/thiếu nearest/.test(e.stdout));
  // merge Đề 12 từ mảnh thật, có nearest → nearest.json
  const W = join(tmp, 'tools/work/de-12');
  mkdirSync(W, { recursive: true });
  const { MOCK_SCENES } = await import(join(tmp, 'scripts/art-prompts.mjs'));
  const all12 = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/de-12.json'), 'utf8')).questions;
  [all12.slice(0, 25), all12.slice(25, 50), all12.slice(50)].forEach((qs, i) => {
    const scenes = Object.fromEntries(qs.filter((x) => x.scene).map((x) => [x.scene.art, MOCK_SCENES[x.scene.art]]));
    const nearest = Object.fromEntries(qs.map((x) => [x.id, 'd1-q38: khác điểm kiểm và việc xảy ra']));
    writeFileSync(join(W, `frag-p${i + 1}.json`), JSON.stringify({ questions: qs, scenes, nearest }));
  });
  pipe(tmp, 'merge', '12');
  const near = JSON.parse(readFileSync(join(W, 'nearest.json'), 'utf8'));
  assert.equal(Object.keys(near).length, 80);
  const set = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/de-12.json'), 'utf8'));
  assert.ok(!('nearest' in set) && set.questions.every((x) => !('nearest' in x)));
  dropReviews(tmp, 'd12-');
  pipe(tmp, 'review', '12', '1');
  const pack = JSON.parse(readFileSync(join(W, 'review-r1.json'), 'utf8'));
  for (const x of pack.items) {
    assert.equal(x.nearest, 'd1-q38: khác điểm kiểm và việc xảy ra');
    assert.ok(x.compare[0].startsWith('d1-q38 '), x.itemId);
    assert.equal(x.compare.filter((c) => c.startsWith('d1-q38 ')).length, 1);
    assert.ok(x.compare.length <= 3);
  }
});

// ---- SPEC-11 v5: agent kiểm khung ----
test('AC-11-17: framesErrors bắt id lạ, câu cũ lạ, thiếu why; frameCard ≤ 135 ký tự', () => {
  const nw = new Set(['d13-q01']); const od = new Set(['d9-q24']);
  assert.deepEqual(framesErrors([{ id: 'd13-q01', old: 'd9-q24', why: 'cùng khung' }], nw, od), []);
  assert.equal(framesErrors([{ id: 'd13-q09', old: 'd9-q24', why: 'x' }, { id: 'd13-q01', old: 'd99-q1', why: 'x' }, { id: 'd13-q01', old: 'd9-q24', why: ' ' }], nw, od).length, 3);
  assert.match(framesErrors({}, nw, od)[0], /mảng/);
  assert.ok(frameCard({ id: 'x', stem: 'あ'.repeat(300), options: ['い'.repeat(100)], answer: 0 }).length <= 135);
});

test('AC-11-17: frames ghi thẻ đủ câu; next: kiểm khung → sửa câu bị nghi → review 1; review đưa câu nghi vào compare', async () => {
  const tmp = tmpRoot();
  // giả Đề NEW (≥ 13) đã ghép: chép de-12 đổi id
  const src = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/de-12.json'), 'utf8'));
  const ren = (s) => s.replace(/d12-q/g, `d${NEW}-q`);
  const set = JSON.parse(ren(JSON.stringify({ ...src, id: `de-${NEW}`, name: `Đề ${NEW}` })));
  writeFileSync(join(tmp, `src/content/mock-sets/de-${NEW}.json`), JSON.stringify(set));
  const W = join(tmp, `tools/work/de-${NEW}`);
  mkdirSync(W, { recursive: true });
  writeFileSync(join(W, 'plan.md'), '');
  assert.match(pipe1(tmp, 'next', String(NEW)), /frames \d+; giao 1 agent kiểm khung/);
  pipe1(tmp, 'frames', String(NEW));
  const nw = readFileSync(join(W, 'frames-new.md'), 'utf8');
  assert.ok(nw.split('\n').filter((l) => l.startsWith('- [')).every((l) => l.replace(/^- \[[^\]]+\] /, '').length <= 135));
  const od = readFileSync(join(W, 'frames-old.md'), 'utf8');
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const cc = loadContent(tmp);
  for (const q of [...cc.sets.filter((x) => x.id !== `de-${NEW}`).flatMap((x) => x.questions), ...cc.levels.flatMap((l) => l.questions)]) assert.ok(od.includes(`- ${q.id}: `), q.id);
  for (const q of set.questions) assert.ok(nw.includes(`] ${q.id}: `), q.id);
  assert.ok(readFileSync(join(W, 'frames-old.md'), 'utf8').includes('- d9-q24: '));
  writeFileSync(join(W, 'frames.json'), '[{"id": ');
  assert.match(pipe1(tmp, 'next', String(NEW)), /sai định dạng[\s\S]*không phải JSON hợp lệ/);
  writeFileSync(join(W, 'frames.json'), JSON.stringify([{ id: `d${NEW}-q17`, old: 'd99-q01', why: 'x' }]));
  assert.match(pipe1(tmp, 'next', String(NEW)), /sai định dạng/);
  writeFileSync(join(W, 'frames.json'), JSON.stringify([{ id: `d${NEW}-q17`, old: 'd9-q24', why: 'đơn gấp, làm thêm giờ' }]));
  assert.match(pipe1(tmp, 'next', String(NEW)), /nghi 1 câu, 1 cặp \(d\d+-q17\)/);
  // một câu nghi trùng 2 câu cũ: đếm 1 câu, 2 cặp
  writeFileSync(join(W, 'frames.json'), JSON.stringify([{ id: `d${NEW}-q17`, old: 'd9-q24', why: 'a' }, { id: `d${NEW}-q17`, old: 'd2-q23', why: 'b' }]));
  assert.match(pipe1(tmp, 'next', String(NEW)), /nghi 1 câu, 2 cặp \(d\d+-q17\)/);
  writeFileSync(join(W, 'frames.json'), JSON.stringify([{ id: `d${NEW}-q17`, old: 'd9-q24', why: 'đơn gấp, làm thêm giờ' }]));
  writeFileSync(join(W, 'frames-fixed.md'), `- d${NEW}-q17: giữ: khác điểm kiểm\n`);
  assert.match(pipe1(tmp, 'next', String(NEW)), new RegExp(`review ${NEW} 1`));
  pipe1(tmp, 'review', String(NEW), '1');
  const pack = JSON.parse(readFileSync(join(W, 'review-r1.json'), 'utf8'));
  const it = pack.items.find((x) => x.itemId === `d${NEW}-q17`);
  assert.ok(it.compare[0].startsWith('d9-q24 ') && it.compare.length === 3);
  assert.deepEqual(it.frameSuspect, ['d9-q24: đơn gấp, làm thêm giờ']);
  assert.ok(pack.items.filter((x) => x.itemId !== it.itemId).every((x) => x.compare.length <= 2 && !x.frameSuspect));
  // không có câu nghi: frames.json [] → thẳng review
  writeFileSync(join(W, 'frames.json'), '[]');
  rmSync(join(W, 'frames-fixed.md'));
  rmSync(join(W, 'review-r1.json'));
  assert.match(pipe1(tmp, 'next', String(NEW)), new RegExp(`review ${NEW} 1`));
});

// ---- SPEC-11 v7 ----
const startWith = (max) => {
  const t = tmpRoot({ legacy: true });
  execFileSync('node', [join(t, 'scripts/set-pipe.mjs'), 'start', String(NEW)], { cwd: t, stdio: 'pipe', env: { ...process.env, SET_PIPE_ROOT: t, SET_PIPE_PACK_MAX: String(max) } });
  return readFileSync(join(t, `tools/work/de-${NEW}/pack-p3.md`), 'utf8');
};

test('AC-11-22: bậc rút 4 (trích câu cũ ≤ 300) và bậc 5 (dòng khung ≤ 45) trước khi báo lỗi', () => {
  const sec = (txt) => txt.split('## Câu cũ cùng tình huống')[1].split('## Khung đã dùng')[0];
  const longestOld = (txt) => Math.max(...sec(txt).split('\n').filter((l) => l.startsWith('- ')).map((l) => l.length));
  const frameLines = (txt) => txt.split('## Khung đã dùng')[1].split('\n').filter((l) => /^- [a-z0-9]+-q\d+: /.test(l));
  const full = startWith(10_000_000);
  const at60 = startWith(full.length - 1);
  const at400 = startWith(at60.length - 1);
  const at300 = startWith(at400.length - 1);
  assert.ok(at300.length < at400.length && longestOld(at300) <= 303, `bậc 4 ${longestOld(at300)}`);
  const at45 = startWith(at300.length - 1);
  assert.ok(at45.length < at300.length);
  assert.ok(frameLines(at45).every((l) => l.length <= 47), 'bậc 5 dòng khung ≤ 45 (+ "- ")');
});

test('AC-11-18: thẻ khung ≤ 70 + 28; frames-old nhỏ hơn ≥ 5 % so với thẻ 90 + 40', async () => {
  assert.ok(frameCard({ id: 'x', stem: 'あ'.repeat(300), options: ['い'.repeat(100)], answer: 0 }).length <= 102);
  const tmp = tmpRoot();
  const src = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/de-12.json'), 'utf8'));
  writeFileSync(join(tmp, `src/content/mock-sets/de-${NEW}.json`), JSON.stringify(JSON.parse(JSON.stringify({ ...src, id: `de-${NEW}`, name: `Đề ${NEW}` }).replace(/d12-q/g, `d${NEW}-q`))));
  mkdirSync(join(tmp, `tools/work/de-${NEW}`), { recursive: true });
  pipe1(tmp, 'frames', String(NEW));
  const od = readFileSync(join(tmp, `tools/work/de-${NEW}/frames-old.md`), 'utf8');
  const { plain } = await import('../src/lib/html.mjs');
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const c = loadContent(tmp);
  const olds = [...c.sets.filter((x) => x.id !== `de-${NEW}`).flatMap((x) => x.questions), ...c.levels.flatMap((l) => l.questions)];
  const wide = olds.map((q) => `- ${frameLine(q, 90)} ⟶ ${plain(String(q.options?.[q.answer] ?? '')).replace(/\s+/g, ' ').trim().slice(0, 40)}`).join('\n').length;
  const lines = od.split('\n').filter((l) => /^- [a-z0-9]+-q\d+: /.test(l)).join('\n').length;
  assert.ok(lines <= wide * 0.95, `${lines} vs ${wide}`);
});

test('AC-11-19/20/21: kiểm lại khung câu vừa viết lại (pre và r<k>), prompt sửa có nearest + mã tình huống, old được là câu cùng bộ', () => {
  const tmp = tmpRoot();
  const src = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/de-12.json'), 'utf8'));
  const set = JSON.parse(JSON.stringify({ ...src, id: `de-${NEW}`, name: `Đề ${NEW}` }).replace(/d12-q/g, `d${NEW}-q`));
  const sp = join(tmp, `src/content/mock-sets/de-${NEW}.json`);
  writeFileSync(sp, JSON.stringify(set));
  const W = join(tmp, `tools/work/de-${NEW}`);
  mkdirSync(W, { recursive: true });
  writeFileSync(join(W, 'plan.md'), '');
  const q = (i) => `d${NEW}-q${String(i).padStart(2, '0')}`;
  // AC-11-21: old là câu khác cùng bộ → hợp lệ; chính nó → lỗi
  writeFileSync(join(W, 'frames.json'), JSON.stringify([{ id: q(47), old: q(39), why: 'cùng mốc thứ Sáu' }, { id: q(17), old: 'd9-q24', why: 'đơn gấp' }]));
  const out = pipe1(tmp, 'next', String(NEW));
  assert.match(out, /nghi 2 câu, 2 cặp/);
  assert.match(out, /nearest\.json/);
  assert.match(out, /_topics\.json/);
  assert.deepEqual(framesErrors([{ id: q(1), old: q(1), why: 'x' }], new Set([q(1)]), new Set()).length, 1);
  assert.deepEqual(framesErrors([{ id: q(1), old: q(2), why: 'cùng dữ kiện' }], new Set([q(1), q(2)]), new Set()), []);
  assert.match(out, /cùng dữ kiện với câu khác cùng bộ/);
  // sửa xong: 1 câu viết lại, 1 câu giữ → kiểm lại đúng câu viết lại (pre)
  writeFileSync(join(W, 'frames-fixed.md'), `- ${q(47)}: viết lại\n- ${q(17)}: giữ: khác điểm kiểm\n`);
  const pre = pipe1(tmp, 'next', String(NEW));
  assert.match(pre, new RegExp(`Kiểm lại khung 1 câu vừa viết lại \\(${q(47)}\\)`));
  assert.match(pre, new RegExp(`frames ${NEW} pre ${q(47)};`));
  pipe1(tmp, 'frames', String(NEW), 'pre', q(47));
  const nf = readFileSync(join(W, 'frames-new-pre.md'), 'utf8');
  assert.ok(nf.includes(`] ${q(47)}: `) && nf.includes('# Các câu khác của bộ') && nf.includes(`] ${q(1)}: `));
  assert.throws(() => pipe1(tmp, 'frames', String(NEW), 'pre', 'd9-q24'), /không thuộc bộ/);
  writeFileSync(join(W, 'frames-pre.json'), JSON.stringify([{ id: q(47), old: 'd13-q19', why: 'nhờ dịch tài liệu' }].filter(() => false)));
  assert.match(pipe1(tmp, 'next', String(NEW)), new RegExp(`review ${NEW} 1`));
  // vòng 1: q47 fail, sửa (đổi hash) → kiểm lại r1 trước vòng 2; câu đổi hash mà không fail thì không kiểm lại
  dropReviews(tmp, `d${NEW}-`);
  pipe1(tmp, 'review', String(NEW), '1');
  const pack = JSON.parse(readFileSync(join(W, 'review-r1.json'), 'utf8'));
  const it47 = pack.items.find((x) => x.itemId === q(47));
  assert.deepEqual(it47.frameSuspect, [`${q(39)}: cùng mốc thứ Sáu`]);
  assert.ok(it47.compare[0].startsWith(`${q(39)} `));
  assert.ok(pack.items.find((x) => x.itemId === q(17)).frameSuspect);
  for (const r of ['a', 'b']) writeFileSync(join(W, `r1-${r}.json`), JSON.stringify(pack.items.map((x) => ({ itemId: x.itemId, hash: x.hash, reviewer: `reviewer-${r}`, result: x.itemId === q(47) ? 'fail' : 'pass', notes: 'trùng', date: '2026-12-19' }))));
  pipe1(tmp, 'record', String(NEW), '1');
  const fix1 = pipe1(tmp, 'next', String(NEW));
  assert.match(fix1, new RegExp(`Sửa 1 câu fail \\(${q(47)}\\)`));
  assert.match(fix1, /nearest\.json/);
  assert.match(fix1, /_topics\.json/);
  const s2 = JSON.parse(readFileSync(sp, 'utf8'));
  s2.questions[46].explanation.correct += ' (sửa)';
  s2.questions[0].explanation.correct += ' (đổi khác)';
  writeFileSync(sp, JSON.stringify(s2));
  const r1 = pipe1(tmp, 'next', String(NEW));
  assert.match(r1, new RegExp(`Kiểm lại khung 1 câu vừa viết lại \\(${q(47)}\\)`));
  assert.match(r1, new RegExp(`frames ${NEW} r1 ${q(47)};`));
  writeFileSync(join(W, 'frames-r1.json'), JSON.stringify([{ id: q(47), old: 'd9-q24', why: 'vẫn cùng khung' }]));
  assert.match(pipe1(tmp, 'next', String(NEW)), /nghi 1 câu, 1 cặp/);
  writeFileSync(join(W, 'frames-r1-fixed.md'), `- ${q(47)}: giữ: khác điểm kiểm\n`);
  assert.match(pipe1(tmp, 'next', String(NEW)), new RegExp(`review ${NEW} 2`));
  pipe1(tmp, 'review', String(NEW), '2');
  const p2 = JSON.parse(readFileSync(join(W, 'review-r2.json'), 'utf8'));
  // frameSuspect gộp mọi lượt kiểm (frames.json + frames-r1.json), tối đa 2
  assert.deepEqual([...p2.items.find((x) => x.itemId === q(47)).frameSuspect].sort(), [`${q(39)}: cùng mốc thứ Sáu`, 'd9-q24: vẫn cùng khung'].sort());
});

test('AC-11-20: check cả bộ (Đề ≥ 13) báo câu thiếu dòng trong nearest.json', () => {
  const tmp = tmpRoot();
  const src = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/de-12.json'), 'utf8'));
  writeFileSync(join(tmp, `src/content/mock-sets/de-${NEW}.json`), JSON.stringify(JSON.parse(JSON.stringify({ ...src, id: `de-${NEW}`, name: `Đề ${NEW}` }).replace(/d12-q/g, `d${NEW}-q`))));
  const W = join(tmp, `tools/work/de-${NEW}`);
  mkdirSync(W, { recursive: true });
  writeFileSync(join(W, 'nearest.json'), JSON.stringify({ [`d${NEW}-q01`]: 'd1-q38: khác điểm kiểm và việc xảy ra' }));
  assert.throws(() => pipe(tmp, "check", String(NEW)), (e) => new RegExp(`d${NEW}-q02: thiếu nearest`).test(e.stdout) && /câu: 80;/.test(e.stdout));
});

// ---- SPEC-11 v8 ----
test('AC-11-30: ≥ 190 mã lớp since 27, ≥ 5/chủ đề, id/tên không trùng, field/task/role hợp lệ; mô phỏng tới Đề 30 chỉ dùng lớp 27 cho Đề ≥ 27, ≤ 2 lần, không mã tránh, không tăng số lần dùng nhiều nhất', async () => {
  const { planSet, validateTopics } = await import('../src/lib/scale.mjs');
  const { QUESTION_TYPES, SET_FRAME, SET_BANDS } = await import('../src/lib/schema.mjs');
  const t = JSON.parse(readFileSync(join(root, 'src/content/mock-sets/_topics.json'), 'utf8'));
  const plan = JSON.parse(readFileSync(join(root, 'src/content/mock-sets/_plan.json'), 'utf8'));
  const c27 = t.situations.filter((s) => s.since === 27);
  const prior = t.situations.filter((s) => (s.since ?? 1) < 27);
  assert.ok(c27.length >= 190, `${c27.length}`);
  for (const tp of t.topics) assert.ok(c27.filter((s) => s.topic === tp.id).length >= 5, tp.id);
  const norm = (x) => x.toLowerCase().replace(/\s+/g, '');
  assert.equal(new Set(t.situations.map((s) => s.id)).size, t.situations.length);
  assert.equal(new Set(t.situations.map((s) => norm(s.name))).size, t.situations.length);
  for (const k of ['field', 'task', 'role']) { const ok = new Set(prior.map((s) => s[k])); for (const s of c27) assert.ok(ok.has(s[k]), `${s.id}.${k}=${s[k]}`); }
  const topicIds = new Set(t.topics.map((x) => x.id));
  for (const s of c27) assert.ok(topicIds.has(s.topic), `${s.id}.topic`);
  const sets = readdirSync(join(root, 'src/content/mock-sets')).filter((f) => /^de-\d+\.json$/.test(f));
  const last = Math.max(...sets.map((f) => Number(f.slice(3, -5))));
  const count = (a) => { const u = {}; for (const v of Object.values(a)) u[v] = (u[v] || 0) + 1; return u; };
  const maxBefore = Math.max(...Object.values(count(t.assign)));
  const sim = { ...t, assign: { ...t.assign } };
  const since = new Map(t.situations.map((s) => [s.id, s.since ?? 1]));
  for (let n = last + 1; n <= 30; n++) {
    const slots = Object.keys(QUESTION_TYPES).flatMap((type) => SET_BANDS.flatMap((_, j) => Array(SET_FRAME[type][j]).fill({ type }))).map((s, i) => ({ ...s, id: `d${n}-q${String(i + 1).padStart(2, '0')}` }));
    const avoid = plan.avoidSituations.filter((c) => (plan.avoidSince?.[c] ?? 0) <= n);
    for (const p of planSet(slots, sim, { avoid, maxUses: plan.maxSituationUses })) {
      assert.ok(p.situation, `${p.id} thiếu mã`);
      if (n >= 27) assert.equal(since.get(p.situation.id), 27, `${p.id}: ${p.situation.id}`);
      assert.ok(!avoid.includes(p.situation.id));
      sim.assign[p.id] = p.situation.id;
    }
  }
  const uses = count(sim.assign);
  assert.ok(c27.every((s) => (uses[s.id] || 0) <= 2), 'mỗi mã lớp 27 ≤ 2 lần tới Đề 30');
  assert.ok(Math.max(...Object.values(uses)) <= maxBefore, 'số lần dùng nhiều nhất không tăng');
});
test('AC-11-23: ≥ 190 mã lớp since 21, ≥ 5/chủ đề, không trùng id/tên; mô phỏng Đề 21–30 chỉ dùng mã lớp 21, ≤ 5 lần, không mã tránh', async () => {
  const { planSet, validateTopics } = await import('../src/lib/scale.mjs');
  const { QUESTION_TYPES, SET_FRAME, SET_BANDS } = await import('../src/lib/schema.mjs');
  const t = JSON.parse(readFileSync(join(root, 'src/content/mock-sets/_topics.json'), 'utf8'));
  const plan = JSON.parse(readFileSync(join(root, 'src/content/mock-sets/_plan.json'), 'utf8'));
  const fresh = t.situations.filter((s) => s.since === 21);
  const legacy = t.situations.filter((s) => !s.since);
  assert.ok(fresh.length >= 190, `${fresh.length}`);
  for (const tp of t.topics) assert.ok(fresh.filter((s) => s.topic === tp.id).length >= 5, tp.id);
  const norm = (x) => x.toLowerCase().replace(/\s+/g, '');
  assert.equal(new Set(t.situations.map((s) => s.id)).size, t.situations.length);
  assert.equal(new Set(t.situations.map((s) => norm(s.name))).size, t.situations.length);
  for (const k of ['field', 'task', 'role']) { const ok = new Set(legacy.map((s) => s[k])); for (const s of fresh) assert.ok(ok.has(s[k]), `${s.id}.${k}=${s[k]}`); }
  // mô phỏng plan-set từ bộ kế tiếp tới 30 (cùng tham số plan-set.mjs)
  const last = Math.max(...readdirSync(join(root, 'src/content/mock-sets')).filter((f) => /^de-\d+\.json$/.test(f)).map((f) => Number(f.slice(3, -5))));
  const sim = { ...t, assign: { ...t.assign } };
  const since = new Map(t.situations.map((s) => [s.id, s.since ?? 1]));
  const before = new Set(Object.values(t.assign));
  for (let n = last + 1; n <= 30; n++) {
    const slots = Object.keys(QUESTION_TYPES).flatMap((type) => SET_BANDS.flatMap((_, j) => Array(SET_FRAME[type][j]).fill({ type }))).map((s, i) => ({ ...s, id: `d${n}-q${String(i + 1).padStart(2, '0')}` }));
    const avoid = plan.avoidSituations.filter((c) => (plan.avoidSince?.[c] ?? 0) <= n);
    for (const p of planSet(slots, sim, { avoid, maxUses: plan.maxSituationUses })) {
      assert.ok(p.situation, `${p.id} thiếu mã`);
      // v11 AC-11-30: lớp 21 cho Đề 21–26, lớp 27 cho Đề ≥ 27
      assert.ok(n < 21 || since.get(p.situation.id) === (n >= 27 ? 27 : 21), `${p.id}: ${p.situation.id} không thuộc lớp ${n >= 27 ? 27 : 21}`);
      assert.ok(!avoid.includes(p.situation.id));
      sim.assign[p.id] = p.situation.id;
    }
  }
  const uses = {}; for (const v of Object.values(sim.assign)) uses[v] = (uses[v] || 0) + 1;
  assert.ok(fresh.every((s) => (uses[s.id] || 0) <= 5), 'mỗi mã lớp 21 ≤ 5 lần tới Đề 30');
  assert.ok(fresh.every((s) => !before.has(s.id) || last >= 21));
  // validateTopics: lệch tính theo lớp
  const mk = (sits, assign) => ({ topics: [{ id: 'a', name: 'A' }], situations: sits, assign });
  const sets = [{ id: 'de-1', questions: [{ id: 'd1-q01' }] }, { id: 'de-2', questions: [{ id: 'd2-q01' }] }, { id: 'de-3', questions: [{ id: 'd3-q01' }] }, { id: 'de-4', questions: [{ id: 'd4-q01' }] }];
  const A = { 'd1-q01': 's1', 'd2-q01': 's1', 'd3-q01': 's1', 'd4-q01': 's1' };
  const sit = (id, extra = {}) => ({ id, topic: 'a', field: 'f', task: 't', role: 'r', name: id, ...extra });
  assert.match(validateTopics(mk([sit('s1'), sit('s2')], A), sets).join(), /lệch 4/);
  assert.doesNotMatch(validateTopics(mk([sit('s1'), sit('s2', { since: 21 })], A), sets).join(), /lệch/);
  assert.match(validateTopics(mk([sit('s1'), sit('s2', { since: 21 }), sit('s3', { since: 21 })], { 'd1-q01': 's2', 'd2-q01': 's2', 'd3-q01': 's2', 'd4-q01': 's2' }), sets).join(), /lớp since 21\) lệch 4/);
});

test('AC-11-24: situationErrors — mã tránh từ avoidSince, lần dùng vượt maxUses, mã lạ, ngoại lệ và lý do ngắn; kho thật sạch; check mảnh dùng mã tránh → exit 1', async () => {
  const { situationErrors } = await import('../scripts/lib/pipe.mjs');
  const situations = [{ id: 'a' }, { id: 'b' }];
  const assign = { 'd1-q01': 'a', 'd2-q01': 'a', 'd3-q01': 'a', 'd3-q02': 'b', 'd4-q01': 'b', 'd5-q01': 'zz' };
  const o = { assign, situations, avoid: ['b'], avoidSince: { b: 4 }, maxUses: 2 };
  assert.deepEqual(situationErrors(['d1-q01', 'd2-q01', 'd3-q02'], o), [], 'lần 1–2 được; mã tránh trước avoidSince được');
  assert.match(situationErrors(['d3-q01'], o).join(), /lần dùng thứ 3 \(> 2\)/);
  assert.match(situationErrors(['d4-q01'], o).join(), /avoidSituations/);
  assert.match(situationErrors(['d5-q01'], o).join(), /không có trong _topics/);
  assert.match(situationErrors(['d9-q01'], o).join(), /chưa có dòng assign/);
  assert.deepEqual(situationErrors(['d3-q01', 'd4-q01'], { ...o, exceptions: { 'd3-q01': 'đã duyệt trước v8, giữ', 'd4-q01': 'giữ lại vì đã duyệt' } }), []);
  assert.match(situationErrors(['d1-q01'], { ...o, exceptions: { 'd4-q01': 'ngắn' } }).join(), /lý do ngoại lệ .* quá ngắn/);
  assert.match(situationErrors(['d4-q01'], { ...o, avoidSince: {} }).join(), /avoidSituations/, 'không ghi avoidSince = luôn tránh');
  // thứ tự đếm: theo số bộ rồi số câu, không theo thứ tự khoá trong assign (d10 sau d9, q10 sau q02)
  const messy = { 'd10-q01': 'a', 'd9-q10': 'a', 'd9-q02': 'a', 'd2-q01': 'a' };
  const om = { assign: messy, situations, maxUses: 2 };
  assert.deepEqual(situationErrors(['d2-q01', 'd9-q02'], om), [], 'lần 1–2 là d2-q01, d9-q02');
  assert.match(situationErrors(['d9-q10'], om).join(), /lần dùng thứ 3 \(> 2\)/, 'd9-q10 là lần 3');
  assert.match(situationErrors(['d10-q01'], om).join(), /lần dùng thứ 4 \(> 2\)/, 'd10-q01 là lần 4');
  // planSet maxUses: mã đã đủ lần xếp chung nhóm cuối với mã tránh (rồi theo số lần dùng); không có maxUses thì mã nhiều lần vẫn đứng trước mã tránh
  const { planSet } = await import('../src/lib/scale.mjs');
  const ps = { situations: [{ id: 'full', topic: 't1' }, { id: 'shun', topic: 't2' }, { id: 'free', topic: 't3' }], assign: { 'd1-q01': 'full', 'd1-q02': 'full', 'd2-q01': 'free' } };
  const slots = (k) => Array.from({ length: k }, (_, i) => ({ id: `d9-q0${i + 1}` }));
  assert.deepEqual(planSet(slots(2), ps, { avoid: ['shun'] }).map((p) => p.situation?.id), ['free', 'full'], 'không maxUses: mã tránh sau cùng');
  assert.deepEqual(planSet(slots(2), ps, { avoid: ['shun'], maxUses: 2 }).map((p) => p.situation?.id), ['free', 'shun'], 'full đủ 2 lần → xếp cuối như mã tránh, mã tránh 0 lần đứng trước');
  assert.deepEqual(planSet(slots(2), ps, { avoid: ['shun'], maxUses: 3 }).map((p) => p.situation?.id), ['free', 'full'], 'chưa đủ maxUses: như cũ');
  assert.equal(planSet(slots(3), ps, { avoid: ['shun'], maxUses: 2 })[2].situation?.id, 'full', 'hết lựa chọn mới dùng mã đã đủ');
  // kho thật: mọi câu bộ đề sạch (ngoài ngoại lệ có lý do)
  const t = JSON.parse(readFileSync(join(root, 'src/content/mock-sets/_topics.json'), 'utf8'));
  const plan = JSON.parse(readFileSync(join(root, 'src/content/mock-sets/_plan.json'), 'utf8'));
  const ids = readdirSync(join(root, 'src/content/mock-sets')).filter((f) => /^de-\d+\.json$/.test(f)).flatMap((f) => JSON.parse(readFileSync(join(root, 'src/content/mock-sets', f), 'utf8')).questions.map((q) => q.id));
  assert.deepEqual(situationErrors(ids, { assign: t.assign, situations: t.situations, avoid: plan.avoidSituations, avoidSince: plan.avoidSince, maxUses: plan.maxSituationUses, exceptions: plan.situationExceptions }), []);
  assert.equal(plan.maxSituationUses, 8);
  assert.ok(Object.keys(plan.situationExceptions).length >= 5);
  for (const id of ['d18-q27', 'd19-q48', 'd19-q78', 'd20-q42', 'd20-q61']) {
    assert.ok(plan.situationExceptions[id].length >= 10, id);
    assert.match(situationErrors([id], { assign: t.assign, situations: t.situations, avoid: plan.avoidSituations, avoidSince: plan.avoidSince, maxUses: plan.maxSituationUses }).join(), /avoidSituations/, `${id} vi phạm khi bỏ ngoại lệ`);
  }
  // check mảnh: một câu dùng mã tránh → ✗ và exit 1
  const tmp = tmpRoot();
  const src = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/de-12.json'), 'utf8'));
  const frag = JSON.parse(JSON.stringify({ questions: src.questions.slice(0, 2) }).replace(/d12-q/g, `d${NEW}-q`));
  const tp = join(tmp, 'src/content/mock-sets/_topics.json');
  const tt = JSON.parse(readFileSync(tp, 'utf8'));
  tt.assign[`d${NEW}-q01`] = 'phone-absent-colleague';
  // mã lớp 21 hợp lệ cho q02: chưa dùng ở cùng dạng (theo vị trí ô) trong bộ khác — BL-18 distinctTypeSince báo lỗi khi trùng
  const { slotTypes } = await import('../scripts/lib/pipe.mjs');
  const S = await import('../src/lib/schema.mjs');
  const ty = slotTypes(S.QUESTION_TYPES, S.SET_FRAME, S.SET_BANDS);
  const at02 = new Set(Object.entries(tt.assign).filter(([k]) => ty[Number(k.split('-q')[1]) - 1] === ty[1]).map(([, v]) => v));
  tt.assign[`d${NEW}-q02`] = tt.situations.find((s) => s.since === 21 && !at02.has(s.id)).id;
  writeFileSync(tp, JSON.stringify(tt));
  mkdirSync(join(tmp, `tools/work/de-${NEW}`), { recursive: true });
  writeFileSync(join(tmp, 'frag.json'), JSON.stringify(frag));
  assert.throws(() => pipe(tmp, 'check', String(NEW), 'frag.json'), (e) => new RegExp(`d${NEW}-q01: mã tình huống "phone-absent-colleague" nằm trong avoidSituations`).test(e.stdout) && !new RegExp(`d${NEW}-q02: mã tình huống`).test(e.stdout));
});

test('AC-11-25 (a): thẻ gọn — 場面把握 không có đề chung, bỏ phần mở; ≤ 96 % độ dài thẻ v7 trên kho cố định Đề 1–21 + level, không thẻ nào mất nội dung so với v7 (cả kho)', async () => {
  const { plain } = await import('../src/lib/html.mjs');
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const pic = frameCard({ id: 'd1-q01', type: '場面把握', stem: '写真の様子を最もよく表しているものはどれですか。', options: ['男の人が箱を運んでいます。'], answer: 0 });
  assert.equal(pic, 'd1-q01: ⟶ 男の人が箱を運んでいます。');
  const op = frameCard({ id: 'x', type: '表現読解', stem: '（取引先へのメール）いつもお世話になっております。見積書を送ります。', options: ['あ'], answer: 0 });
  assert.equal(op, 'x: 見積書を送ります。 ⟶ あ');
  assert.equal(frameCard({ id: 'x', audio: [{ speaker: '男', text: 'もしもし、林さん、明日の会議ですが' }], options: ['い'], answer: 0 }), 'x: 明日の会議ですが ⟶ い');
  assert.equal(frameCard({ id: 'x', audio: [{ speaker: '女', text: '坂本さんが熱で休みです' }], options: ['う'], answer: 0 }), 'x: 坂本さんが熱で休みです ⟶ う', 'chủ ngữ さん giữ nguyên');
  assert.equal(frameCard({ id: 'x', stem: '（面接で、志望動機を聞かれて）御社の理念に', options: ['え'], answer: 0 }), 'x: （面接で、志望動機を聞かれて）御社の理念に ⟶ え', 'ngoặc tình huống giữ nguyên');
  const real = loadContent(root).sets.find((s) => s.id === 'de-15').questions.find((q) => q.id === 'd15-q35');
  assert.match(frameCard(real), /山下さん/, 'd15-q35 còn tên trong đáp án/ý chính');
  const byId = new Map(loadContent(root).sets.flatMap((s) => s.questions).map((q) => [q.id, q]));
  assert.match(frameCard(byId.get('d10-q54')), /出張を頼まれて/, 'd10-q54 giữ ngoặc tình huống');
  assert.match(frameCard(byId.get('d15-q60')), /自主回収を話し合う会議で/, 'd15-q60 giữ ngoặc tình huống');
  assert.match(frameCard(byId.get('d12-q60')), /熱っぽいと言う同僚に/, 'd12-q60 giữ ngoặc tình huống');
  assert.match(frameCard(byId.get('d9-q57')), /部長が部下に/, 'd9-q57 giữ ngoặc người nói → người nghe');
  assert.match(frameCard(byId.get('d5-q79')), /廃棄物処理/, 'd5-q79 giữ nội dung sau 平素より');
  assert.match(frameCard(byId.get('d12-q75')), /弊社製品をお取り扱い/, 'd12-q75 giữ nội dung sau 平素より');
  const c = loadContent(root);
  const old = [...c.sets.flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)];
  const p = (x) => plain(String(x ?? '')).replace(/\s+/g, ' ').trim();
  const cut = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);
  // tỉ lệ đo trên kho lúc chốt v8 (SPEC-11 v10, người dùng chọn A 2026-12-29): danh sách bộ cố định, không suy ra từ kho hiện tại
  const V8_SETS = new Set(Array.from({ length: 21 }, (_, i) => `de-${i + 1}`));
  const base = [...c.sets.filter((s) => V8_SETS.has(s.id)).flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)];
  assert.equal(c.sets.filter((s) => V8_SETS.has(s.id)).length, 21, 'kho phải còn đủ Đề 1–21');
  const v7 = base.map((q) => `- ${frameLine(q, 70)} ⟶ ${cut(p(q.options?.[q.answer]), 28)}`).join('\n').length;
  const v8 = base.map((q) => `- ${frameCard(q)}`).join('\n').length;
  assert.ok(v8 <= v7 * 0.96, `${v8} / ${v7}`);
  // không mất nội dung: phần thẻ v7 sau phần mở (vị trí o) phải là đầu của thẻ v8
  for (const q of old.filter((x) => x.type !== '場面把握')) {
    const a = frameLine(q, 70).replace(/…$/, '').slice(q.id.length + 2);
    const b = frameCard(q).split(' ⟶ ')[0].replace(/…$/, '').slice(q.id.length + 2);
    const o = a.indexOf(b.slice(0, 8));
    if (o >= 0) assert.ok(b.startsWith(a.slice(o)), `${q.id} mất nội dung`);
    // phần đầu bị bỏ chỉ là phần mở: tên + さん chỉ bỏ khi là lời gọi (có dấu câu ngay sau), ngoặc bị bỏ không có dấu phẩy
    const cut0 = o >= 0 ? a.slice(0, o) : '';
    assert.ok(!/さん(?![、,。！？!?\s　])/.test(cut0), `${q.id} bỏ mất tên: ${cut0}`);
    assert.ok(!/[（(][^）)]*[、,][^）)]*[）)]/.test(cut0) && !/[（(][^）)]*(を|て[）)])/.test(cut0) && [...cut0.matchAll(/[（(]([^）)]*)[）)]/g)].every((m) => /(へ|に)(の(メール|お知らせ|文書|報告))?$|^(社内通知|伝言メモ)$/.test(m[1])), `${q.id} bỏ ngoặc tình huống: ${cut0}`);
  }
});

test('AC-11-25 (b): FRAME_REL phủ 194 cặp đã biết; đo tách dữ liệu (≤ Đề 18 → Đề 19–20) ≥ 98 %; lượt kiểm lại lọc đúng dạng và vẫn có 3 cặp nêu tên; tỉ lệ độ dài', async () => {
  const { frameRel, relTypes } = await import('../scripts/lib/pipe.mjs');
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const { plain } = await import('../src/lib/html.mjs');
  const pairs = JSON.parse(readFileSync(join(root, 'scripts/lib/frame-pairs.json'), 'utf8'));
  assert.ok(pairs.length >= 194);
  const c = loadContent(root);
  const all = [...c.sets.flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)];
  const typeOf = new Map(all.map((q) => [q.id, q.type]));
  const ty = (id) => typeOf.get(id);
  for (const x of [['d18-q44', 'd4-q40'], ['d20-q61', 'd15-q53'], ['d19-q71', 'd6-q72'], ['d19-q80', 'd12-q36']]) assert.ok(pairs.some((p) => p.id === x[0] && p.old === x[1]), x.join('~'));
  const rel = frameRel(pairs, ty);
  for (const p of pairs) assert.ok(relTypes(rel, [ty(p.id)]).has(ty(p.old)), `${p.id}~${p.old}`);
  const setN = (id) => Number(/^d(\d+)/.exec(id)[1]);
  const train = frameRel(pairs.filter((p) => setN(p.id) <= 18), ty);
  const test = pairs.filter((p) => setN(p.id) >= 19);
  const hit = test.filter((p) => { const r = relTypes(train, [ty(p.id)]); return !r || r.has(ty(p.old)); }).length;
  assert.ok(hit / test.length >= 0.98, `${hit}/${test.length}`);
  // chạy thật: frames <n> r9 <id> lọc dạng liên quan, file câu cũ có câu của cặp nêu tên
  const tmp = tmpRoot();
  const read = (n, tag) => readdirSync(join(tmp, `tools/work/de-${n}`)).filter((f) => f.startsWith(`frames-old-${tag}`)).map((f) => readFileSync(join(tmp, `tools/work/de-${n}`, f), 'utf8')).join('\n');
  for (const [id, old] of [['d18-q44', 'd4-q40'], ['d20-q61', 'd15-q53'], ['d19-q71', 'd6-q72'], ['d19-q80', 'd12-q36']]) {
    const n = setN(id);
    pipe(tmp, 'frames', String(n), 'r9', id);
    const txt = read(n, 'r9');
    assert.ok(txt.includes(`- ${old}: `), `${id} ~ ${old}`);
    const keep = relTypes(rel, [ty(id)]);
    for (const m of txt.matchAll(/^- ([a-z0-9]+-q\d+): /gm)) assert.ok(keep.has(ty(m[1])), `${m[1]} ngoài dạng liên quan của ${id}`);
    rmSync(join(tmp, `tools/work/de-${n}`), { recursive: true });
  }
  // tỉ lệ độ dài file câu cũ lượt kiểm lại 1 câu so với frames-old v7 (cùng kho, Đề 20)
  const old20 = all.filter((q) => !q.id.startsWith('d20-'));
  const p = (x) => plain(String(x ?? '')).replace(/\s+/g, ' ').trim();
  const cut = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);
  const v7 = old20.map((q) => `- ${frameLine(q, 70)} ⟶ ${cut(p(q.options?.[q.answer]), 28)}`).join('\n').length;
  const cap = { 場面把握: 0.4, '語彙・文法': 0.4, 表現読解: 0.6 };
  const d20 = c.sets.find((s) => s.id === 'de-20').questions;
  for (const t of [...new Set(d20.map((q) => q.type))]) {
    const q = d20.find((x) => x.type === t);
    pipe(tmp, 'frames', '20', 'r9', q.id);
    const len = read(20, 'r9').split('\n').filter((l) => /^- [a-z0-9]+-q\d+: /.test(l)).join('\n').length;
    assert.ok(len <= v7 * (cap[t] ?? 0.85), `${t}: ${len} / ${v7}`);
    rmSync(join(tmp, 'tools/work/de-20'), { recursive: true });
  }
});

test('AC-11-25 (c): chia mảnh — hợp các mảnh = mọi câu cũ, không lặp, mỗi mảnh ≤ ngưỡng; next giao k agent, đủ mới xong; frameSuspect lấy cả -s2', async () => {
  const { shardLines } = await import('../scripts/lib/pipe.mjs');
  const g = [{ type: 'A', lines: Array.from({ length: 30 }, (_, i) => `- a${i}: ${'x'.repeat(20)}`) }, { type: 'B', lines: Array.from({ length: 30 }, (_, i) => `- b${i}: ${'y'.repeat(20)}`) }];
  const sh = shardLines(g, 600);
  assert.equal(sh.length, 3);
  assert.ok(sh.every((x) => x.length <= 600), sh.map((x) => x.length).join());
  // biên: 1 599 dòng × 100 ký tự với ngưỡng 80 000 — không mảnh nào vượt ngưỡng (kể cả tiêu đề dạng)
  const big = [{ type: 'A', lines: Array.from({ length: 1599 }, (_, i) => `- a${i}: ${'x'.repeat(100 - 6 - String(i).length)}`) }];
  const bs = shardLines(big, 80000);
  assert.ok(bs.every((x) => x.length <= 80000), bs.map((x) => x.length).join());
  assert.equal(bs.join('\n').split('\n').filter((l) => l.startsWith('- ')).length, 1599);
  const ids = sh.flatMap((x) => [...x.matchAll(/^- ([ab]\d+):/gm)].map((m) => m[1]));
  assert.equal(ids.length, 60); assert.equal(new Set(ids).size, 60);
  assert.ok(sh[1].includes('## A') || sh[1].includes('## B'), 'mỗi mảnh có tiêu đề dạng');
  assert.equal(shardLines(g, 1e9).length, 1);
  const tmp = tmpRoot();
  const src = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/de-12.json'), 'utf8'));
  const set = JSON.parse(JSON.stringify({ ...src, id: `de-${NEW}`, name: `Đề ${NEW}` }).replace(/d12-q/g, `d${NEW}-q`));
  writeFileSync(join(tmp, `src/content/mock-sets/de-${NEW}.json`), JSON.stringify(set));
  const W = join(tmp, `tools/work/de-${NEW}`);
  mkdirSync(W, { recursive: true });
  writeFileSync(join(W, 'plan.md'), '');
  const out = pipe(tmp, 'next', String(NEW));
  // k theo độ dài kho thật (k = số mảnh ≤ 80 000): kho lớn dần nên không ghim k, chỉ đòi k ≥ 2 và next/frames khớp nhau
  const K = Number(out.match(/giao (\d+) agent kiểm khung/)?.[1]);
  assert.ok(K >= 2, out.split('\n')[0]);
  for (let i = 1; i <= K; i++) assert.match(out, new RegExp(`frames-old-s${i}\\.md; ghi tools/work/de-\\d+/frames-s${i}\\.json`));
  assert.doesNotMatch(out, new RegExp(`frames-old-s${K + 1}\\.md`));
  pipe(tmp, 'frames', String(NEW));
  const files = readdirSync(W).filter((f) => /^frames-old-s\d+\.md$/.test(f));
  assert.equal(files.length, K);
  assert.ok(!existsSync(join(W, 'frames-old.md')));
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const cc = loadContent(tmp);
  const olds = [...cc.sets.filter((x) => x.id !== `de-${NEW}`).flatMap((x) => x.questions), ...cc.levels.flatMap((l) => l.questions)].map((q) => q.id);
  const got = files.flatMap((f) => { const t = readFileSync(join(W, f), 'utf8'); assert.ok(t.length <= 80000 + 60, `${f} ${t.length}`); return [...t.matchAll(/^- ([a-z0-9]+-q\d+): /gm)].map((m) => m[1]); });
  assert.equal(got.length, olds.length); assert.deepEqual(new Set(got), new Set(olds));
  for (let i = 1; i < K; i++) writeFileSync(join(W, `frames-s${i}.json`), '[]');
  const half = pipe(tmp, 'next', String(NEW));
  assert.match(half, new RegExp(`Còn 1/${K} mảnh`)); assert.match(half, new RegExp(`frames-s${K}\\.json`)); assert.doesNotMatch(half, /frames-s1\.json/);
  writeFileSync(join(W, `frames-s${K}.json`), JSON.stringify([{ id: `d${NEW}-q17`, old: 'd9-q24', why: 'đơn gấp' }]));
  assert.match(pipe(tmp, 'next', String(NEW)), /nghi 1 câu, 1 cặp/);
  writeFileSync(join(W, 'frames-fixed.md'), `- d${NEW}-q17: giữ: khác điểm kiểm\n`);
  assert.match(pipe(tmp, 'next', String(NEW)), new RegExp(`review ${NEW} 1`));
  pipe(tmp, 'review', String(NEW), '1');
  const it = JSON.parse(readFileSync(join(W, 'review-r1.json'), 'utf8')).items.find((x) => x.itemId === `d${NEW}-q17`);
  assert.deepEqual(it.frameSuspect, ['d9-q24: đơn gấp']);
});
