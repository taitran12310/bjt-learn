// SPEC-11: máy kiểm (lint) và set-pipe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { counterRubyErrors, weekdayErrors, quoteWarnings, sceneTextRiskErrors } from '../scripts/lib/lint.mjs';
import { makeAnswers, passedBoth, compareFor, mergeFragments, insertScenes, recordErrors, parsePlan, compactQ } from '../scripts/lib/pipe.mjs';
import { p2Errors, scenePrompt } from '../scripts/art-prompts.mjs';

const root = new URL('..', import.meta.url).pathname;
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

const tmpRoot = () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pipe-'));
  for (const d of ['scripts', 'src', 'tools/art', 'docs/content-review', 'package.json']) {
    if (existsSync(join(root, d))) cpSync(join(root, d), join(tmp, d), { recursive: true, filter: (p) => !p.includes('/out/') && !p.includes('/_parts') && !p.includes('/vast') });
  }
  // Bỏ dòng assign của bộ chưa ghép (đang soạn) để kho tạm sạch như sau commit.
  const tp = join(tmp, 'src/content/mock-sets/_topics.json');
  const t = JSON.parse(readFileSync(tp, 'utf8'));
  const sets = new Set(readdirSync(join(tmp, 'src/content/mock-sets')).filter((f) => /^de-\d+\.json$/.test(f)).map((f) => `d${f.slice(3, -5)}-`));
  t.assign = Object.fromEntries(Object.entries(t.assign).filter(([k]) => sets.has(k.replace(/q\d+$/, ''))));
  writeFileSync(tp, JSON.stringify(t, null, 2));
  return tmp;
};
const pipe = (tmp, ...args) => execFileSync('node', [join(tmp, 'scripts/set-pipe.mjs'), ...args], { env: { ...process.env, SET_PIPE_ROOT: tmp }, encoding: 'utf8', stdio: 'pipe', cwd: tmp });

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

test('AC-11-5: set-pipe start — gói đủ ô, có mọi câu cũ cùng tình huống, ≤ 80 000 ký tự', () => {
  const tmp = tmpRoot();
  assert.match(pipe(tmp, 'start', '11'), /phiếu 80 ô, answers 0..3 = 20\/20\/20\/20/);
  const assign = JSON.parse(readFileSync(join(tmp, 'src/content/mock-sets/_topics.json'), 'utf8')).assign;
  let all = '';
  for (const p of [1, 2, 3]) {
    const t = readFileSync(join(tmp, `tools/work/de-11/pack-p${p}.md`), 'utf8');
    assert.ok(t.length <= 80000, `p${p} ${t.length}`);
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
