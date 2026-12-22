// SPEC-3: Knowledge Graph hội thoại (AC-3-1, AC-3-2) và engine chấm (AC-3-3, AC-3-4). Thuần, chạy bằng `node --test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateChatKg } from '../src/lib/schema.mjs';
import { chatItemHash, chatReviewNodes, publicKg } from '../src/lib/chat-kg.mjs';
import { BJTChatEngine, normalize, dice, gradeText, indexKg, turnItems, hasKw, sentences, impolite, kwAny, DICE_MIN } from '../src/assets/js/chat.mjs';
import { createHash } from 'node:crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const KG = JSON.parse(readFileSync(join(root, 'src/content/chat/bjt-kg.json'), 'utf8'));
const clone = () => structuredClone(KG);
const nodeOf = (kg, id) => kg.nodes.find((n) => n.id === id);
const has = (errors, re) => errors.some((e) => re.test(e));
const PARA = join(root, 'tests/fixtures/chat-paraphrases.json');

/* ---------------- AC-3-1: validateChatKg ---------------- */

test('AC-3-1: dữ liệu thật hợp lệ', () => {
  assert.deepEqual(validateChatKg(KG), []);
});

test('AC-3-1: bắt mọi lỗi cấu trúc', () => {
  const cases = [
    ['id trùng', (k) => k.nodes.push({ ...nodeOf(k, 'role-boss') }), /bị trùng/],
    ['cạnh trỏ node không có', (k) => k.edges.push({ from: 's-delay-t1', type: 'requires_keigo', to: 'keigo-x' }), /không có/],
    ['sai cặp type', (k) => k.edges.push({ from: 's-delay-t1', type: 'requires_keigo', to: 'role-boss' }), /phải nối/],
    ['lượt thiếu Expression', (k) => { k.edges = k.edges.filter((e) => !(e.from === 's-delay-t1' && e.type === 'has_valid_expression')); }, /s-delay-t1: cần ≥ 1 câu đúng/],
    ['lượt thiếu wrong-role', (k) => { for (const id of ['mi-delay-1a', 'mi-delay-1c']) nodeOf(k, id).kind = 'too-casual'; }, /cần ≥ 1 câu sai wrong-role/],
    ['lượt thiếu wrong-keigo', (k) => { nodeOf(k, 'mi-delay-1b').kind = 'too-casual'; }, /cần ≥ 1 câu sai wrong-keigo/],
    ['next_step vòng', (k) => k.edges.push({ from: 's-delay-t3', type: 'next_step', to: 's-delay-t1' }), /vòng/],
    ['next_step đứt', (k) => { k.edges = k.edges.filter((e) => !(e.from === 's-delay-t1' && e.type === 'next_step')); }, /next_step phải đi/],
    ['chuỗi không bắt đầu ở lượt 1', (k) => {
      k.edges = k.edges.filter((e) => !(e.type === 'next_step' && e.from.startsWith('s-delay')));
      k.edges.push({ from: 's-delay-t2', type: 'next_step', to: 's-delay-t1' }, { from: 's-delay-t1', type: 'next_step', to: 's-delay-t3' });
    }, /next_step phải đi/],
    ['Mistake không có better_alternative', (k) => { k.edges = k.edges.filter((e) => !(e.from === 'mi-delay-1a' && e.type === 'better_alternative')); }, /mi-delay-1a: cần đúng 1 better_alternative/],
    ['Mistake 2 better_alternative', (k) => k.edges.push({ from: 'mi-delay-1a', type: 'better_alternative', to: 'ex-delay-1' }), /mi-delay-1a: cần đúng 1 better_alternative/],
    ['better_alternative khác lượt', (k) => { k.edges.find((e) => e.from === 'mi-delay-1a' && e.type === 'better_alternative').to = 'ex-delay-2'; }, /better_alternative phải là câu đúng của cùng lượt/],
    ['từ khoá bắt buộc không nằm trong câu', (k) => { nodeOf(k, 'ex-delay-1').requiredKeywords.push('ありがとう'); }, /không nằm trong câu/],
    ['Mistake không có từ khoá cấm', (k) => { nodeOf(k, 'mi-delay-1a').forbiddenKeywords = []; }, /forbiddenKeywords: cần ≥ 1/],
    ['từ khoá cấm không nằm trong câu sai', (k) => { nodeOf(k, 'mi-delay-1a').forbiddenKeywords = ['ごめんね']; }, /không nằm trong chính câu sai/],
    ['câu đúng chứa từ khoá cấm của Mistake', (k) => { nodeOf(k, 'mi-delay-1a').ja += 'いつもお世話になっております'; nodeOf(k, 'mi-delay-1a').forbiddenKeywords.push('お世話になって'); }, /câu đúng chứa từ khoá cấm/],
    ['furigana sai', (k) => { nodeOf(k, 'ex-delay-1').ja = '{田中|たなか'; }, /furigana/],
    ['Situation không có suitable_for_role', (k) => { k.edges = k.edges.filter((e) => !(e.from === 's-delay' && e.type === 'suitable_for_role')); }, /s-delay: cần ≥ 1 suitable_for_role/],
    ['số lượt ngoài 2–6', (k) => { nodeOf(k, 's-delay').turns.splice(1); }, /cần 2–6 lượt/],
    ['id lượt sai dạng', (k) => { nodeOf(k, 's-delay').turns[0].id = 's-delay-x1'; }, /turns\[0\]\.id: phải là/],
    ['id lượt sai dạng (trùng id node)', (k) => { const s = nodeOf(k, 's-decline'); s.turns[0].id = 'role-boss'; }, /phải là/],
    ['id lượt đúng dạng nhưng trùng id node', (k) => { k.nodes.push({ ...nodeOf(k, 'role-boss'), id: nodeOf(k, 's-decline').turns[0].id }); }, /lượt "s-decline-t1" trùng id khác/],
    ['từ khoá cấm của Expression nằm trong câu', (k) => { nodeOf(k, 'ex-delay-1').forbiddenKeywords = ['お世話']; }, /từ khoá cấm "お世話" nằm trong chính câu/],
    ['từ khoá cấm của Mistake nằm trong Mistake khác cùng lượt', (k) => { nodeOf(k, 'mi-delay-1b').ja += 'お疲れ様です'; }, /nằm trong câu sai mi-delay-1b cùng lượt/],
    ['emoji', (k) => { nodeOf(k, 'ex-delay-1').note += ' \u{1F600}'; }, /emoji/],
    ['lượt không có requires_keigo', (k) => { k.edges = k.edges.filter((e) => !(e.from === 's-delay-t1' && e.type === 'requires_keigo')); }, /s-delay-t1: cần ≥ 1 requires_keigo/],
    ['từ khoá dưới 2 ký tự', (k) => { nodeOf(k, 'ex-delay-1').requiredKeywords.push('お'); }, /phải ≥ 2 ký tự/],
    ['(v7) `$` ở giữa từ khoá cấm', (k) => { nodeOf(k, 'ex-delay-1').forbiddenKeywords.push('だ$よ'); }, /chỉ được ở cuối từ khoá cấm/],
    ['(v7) `$` trong từ khoá bắt buộc', (k) => { nodeOf(k, 'ex-delay-1').requiredKeywords.push('ございます$'); }, /chỉ được ở cuối từ khoá cấm/],
    ['(v7) từ khoá `$` của Mistake mà câu sai không kết thúc bằng nó', (k) => { nodeOf(k, 'mi-delay-1a').forbiddenKeywords.push('お疲れ様$'); }, /không nằm trong chính câu sai/],
    ['từ khoá không phải chuỗi (Mistake) → báo lỗi, không ném', (k) => { nodeOf(k, 'mi-delay-1a').forbiddenKeywords.push(123); }, /phải ≥ 2 ký tự/],
    ['từ khoá không phải chuỗi (Expression) → báo lỗi, không ném', (k) => { nodeOf(k, 'ex-delay-1').forbiddenKeywords.push(null); }, /phải ≥ 2 ký tự/],
    ['(v7) từ khoá `$` dưới 2 ký tự', (k) => { nodeOf(k, 'ex-delay-1').forbiddenKeywords.push('よ$'); }, /phải ≥ 2 ký tự/],
    ['(v13) lượt thiếu polite', (k) => { delete nodeOf(k, 's-delay').turns[0].polite; }, /s-delay-t1\.polite: cần/],
    ['(v13) polite.stems không phải mảng', (k) => { nodeOf(k, 's-delay').turns[0].polite.stems = 'です'; }, /s-delay-t1\.polite: cần/],
    ['(v13) polite.stems rỗng', (k) => { nodeOf(k, 's-delay').turns[0].polite.stems = []; }, /s-delay-t1\.polite: cần/],
    ['(v13) gốc dưới 2 ký tự', (k) => { nodeOf(k, 's-delay').turns[0].polite.stems.push('た'); }, /polite\.stems: "た" phải là chuỗi ≥ 2/],
    ['(v13) mục chưa chuẩn hoá', (k) => { nodeOf(k, 's-delay').turns[0].polite.stems.push('デス'); }, /"デス" chưa chuẩn hoá/],
    ['(v13) trợ từ trùng', (k) => { nodeOf(k, 's-delay').turns[0].polite.particles.push('か'); }, /polite\.particles: "か" bị trùng/],
    ['(v13) polite.particles không phải mảng', (k) => { nodeOf(k, 's-delay').turns[0].polite.particles = 'か'; }, /s-delay-t1\.polite: cần/],
    ['(v13) polite.particles thiếu', (k) => { delete nodeOf(k, 's-delay').turns[0].polite.particles; }, /s-delay-t1\.polite: cần/],
    ['(v13) trợ từ rỗng', (k) => { nodeOf(k, 's-delay').turns[0].polite.particles.push(''); }, /polite\.particles: "" phải là chuỗi ≥ 1/],
    ['(v13) trợ từ không phải chuỗi', (k) => { nodeOf(k, 's-delay').turns[0].polite.particles.push(5); }, /polite\.particles: "5" phải là chuỗi/],
    ['(v13) câu mẫu có câu không lịch sự', (k) => { nodeOf(k, 'ex-delay-1').ja += '遅れる。'; }, /ex-delay-1: câu mẫu có câu không kết thúc bằng đuôi lịch sự của lượt s-delay-t1/],
    ['(v6) từ khoá cấm của Expression nằm trong câu đúng khác cùng lượt', (k) => { nodeOf(k, 'ex-delay-2').forbiddenKeywords.push('遅延'); }, /ex-delay-2: từ khoá cấm "遅延" nằm trong câu đúng ex-delay-2b cùng lượt/],
  ];
  for (const [name, mutate, re] of cases) {
    const k = clone();
    mutate(k);
    const errors = validateChatKg(k);
    assert.ok(has(errors, re), `${name}: ${JSON.stringify(errors)}`);
  }
});

/* ---------------- AC-3-2: dữ liệu mẫu và hash ---------------- */

test('AC-3-2: 2 tình huống mẫu, mỗi tình huống 3 lượt, vai đúng', () => {
  const s = KG.nodes.filter((n) => n.type === 'Situation');
  assert.deepEqual(s.map((x) => x.id), ['s-delay', 's-decline']);
  for (const x of s) assert.equal(x.turns.length, 3);
  const role = (sid) => KG.edges.find((e) => e.from === sid && e.type === 'suitable_for_role').to;
  assert.equal(nodeOf(KG, role('s-delay')).relation, 'outside');
  assert.equal(nodeOf(KG, role('s-decline')).relation, 'superior');
});

test('AC-3-2: mục kiểm định gồm Situation/Expression/Mistake/Role/KeigoType', () => {
  const types = new Set(chatReviewNodes(KG).map((n) => n.type));
  assert.deepEqual([...types].sort(), ['Expression', 'KeigoType', 'Mistake', 'Role', 'Situation']);
  assert.equal(chatReviewNodes(KG).length, KG.nodes.length);
});

test('AC-3-2: mỗi thay đổi làm hash của mục tương ứng đổi; review không vào hash', () => {
  const h = (k, id) => chatItemHash(k, nodeOf(k, id));
  const cases = [
    ['từ khoá', 'ex-delay-1', (k) => { nodeOf(k, 'ex-delay-1').requiredKeywords = ['世話になっております']; }],
    ['better_alternative', 'mi-delay-1a', (k) => { k.edges.find((e) => e.from === 'mi-delay-1a' && e.type === 'better_alternative').to = 'ex-delay-2'; }],
    ['vai đích', 's-delay', (k) => { k.edges.find((e) => e.from === 's-delay' && e.type === 'suitable_for_role').to = 'role-boss'; }],
    ['loại kính ngữ', 's-delay', (k) => { k.edges.find((e) => e.from === 's-delay-t1' && e.type === 'requires_keigo').to = 'keigo-sonkei'; }],
    ['thứ tự next_step', 's-delay', (k) => { k.edges.find((e) => e.from === 's-delay-t1' && e.type === 'next_step').to = 's-delay-t3'; }],
    ['nhãn Role', 'role-client', (k) => { nodeOf(k, 'role-client').label = 'Khách'; }],
    ['nhãn KeigoType', 'keigo-kenjo', (k) => { nodeOf(k, 'keigo-kenjo').label = 'Khiêm nhường'; }],
    ['chuyển Expression sang lượt khác', 'ex-delay-1', (k) => { k.edges.find((e) => e.to === 'ex-delay-1' && e.type === 'has_valid_expression').from = 's-delay-t2'; }],
    ['chuyển Mistake sang lượt khác (Situation)', 's-delay', (k) => { k.edges.find((e) => e.to === 'mi-delay-1a' && e.type === 'triggers_mistake').from = 's-delay-t2'; }],
    ['chuyển Mistake sang lượt khác (Mistake)', 'mi-delay-1a', (k) => { k.edges.find((e) => e.to === 'mi-delay-1a' && e.type === 'triggers_mistake').from = 's-delay-t2'; }],
  ];
  for (const [name, id, mutate] of cases) {
    const k = clone();
    mutate(k);
    assert.notEqual(h(k, id), h(KG, id), name);
  }
  const k = clone();
  nodeOf(k, 'ex-delay-1').review = { status: 'verified', by: ['a', 'b'], date: '2026-12-13', hash: 'x' };
  assert.equal(h(k, 'ex-delay-1'), h(KG, 'ex-delay-1'));
});

test('AC-3-5: KG nhúng trang không có review/author', () => {
  const k = clone();
  nodeOf(k, 'ex-delay-1').review = { status: 'verified' };
  const pub = JSON.stringify(publicKg(k));
  assert.ok(!pub.includes('"review"') && !pub.includes('"author"'));
});

/* ---------------- AC-3-3: engine ---------------- */

const fresh = (sid = 's-delay', role = 'role-client', seed = 7) => {
  const e = new BJTChatEngine(KG, { seed });
  e.start(sid, role);
  return e;
};
const items = (e) => turnItems(e.ix, e.turn().id);

test('AC-3-3: start từ chối vai không phù hợp và tình huống không có', () => {
  const e = new BJTChatEngine(KG);
  assert.throws(() => e.start('s-delay', 'role-boss'), /Vai/);
  assert.throws(() => e.start('s-none', 'role-client'), /Không có tình huống/);
  assert.deepEqual(e.start('s-delay', 'role-client'), { currentSituation: 's-delay', targetRole: 'role-client', currentStep: 0, score: 0, done: false, attempts: 0 });
});

test('AC-3-3: options trộn cố định theo seed, đúng các câu của lượt', () => {
  const a = fresh('s-decline', 'role-boss', 3);
  const ids = a.options().map((o) => o.id);
  const { expressions, mistakes } = items(a);
  assert.deepEqual([...ids].sort(), [...expressions, ...mistakes].map((x) => x.id).sort());
  assert.deepEqual(a.options().map((o) => o.id), ids, 'cố định trong một lượt');
  assert.deepEqual(fresh('s-decline', 'role-boss', 3).options().map((o) => o.id), ids, 'cùng seed cùng thứ tự');
  const other = [1, 2, 4, 5, 6, 8, 9].map((s) => fresh('s-decline', 'role-boss', s).options().map((o) => o.id).join());
  assert.ok(other.some((o) => o !== ids.join()), 'seed khác cho thứ tự khác');
});

test('AC-3-3: choose đúng/sai trả kind, explain, better, keigo', () => {
  const e = fresh();
  const r = e.choose('mi-delay-1a');
  assert.equal(r.ok, false);
  assert.equal(r.kind, 'wrong-role');
  assert.equal(r.label, 'Sai vai vế');
  assert.equal(r.explain, nodeOf(KG, 'mi-delay-1a').explain);
  assert.equal(r.better.id, 'ex-delay-1');
  const ok = e.choose('ex-delay-1');
  assert.equal(ok.ok, true);
  assert.equal(ok.kind, 'correct');
  assert.ok(ok.explain && ok.keigo.length >= 1);
  assert.throws(() => fresh().choose('ex-delay-2'), /không thuộc lượt/);
});

test('AC-3-3: next chỉ đi khi đúng/skip; done sau lượt cuối; điểm 2/1/0', () => {
  const e = fresh();
  assert.equal(e.next(), false);
  assert.equal(e.state.currentStep, 0);
  e.choose('ex-delay-1'); // đúng ngay: 2
  assert.equal(e.state.score, 2);
  assert.equal(e.next(), true);
  e.answer('全然違うことを言います'); // unknown: tính lần thử
  assert.equal(e.state.attempts, 1);
  e.choose('ex-delay-2'); // sau unknown: 1
  assert.equal(e.state.score, 3);
  e.next();
  e.skip(); // 0
  assert.equal(e.state.score, 3);
  assert.equal(e.next(), false);
  assert.equal(e.state.done, true);
  assert.equal(e.maxScore, 6);
});

test('AC-3-3: 1 điểm sau một Mistake và sau hint; empty không tính lần thử', () => {
  const a = fresh();
  a.choose('mi-delay-1b');
  a.choose('ex-delay-1');
  assert.equal(a.state.score, 1);
  const b = fresh();
  assert.equal(b.hint().id, 'ex-delay-1');
  b.choose('ex-delay-1');
  assert.equal(b.state.score, 1);
  const c = fresh();
  assert.equal(c.answer('  。、 ').kind, 'empty');
  assert.equal(c.state.attempts, 0);
  c.choose('ex-delay-1');
  assert.equal(c.state.score, 2);
});

test('AC-3-3: trả lời hay gợi ý sau khi lượt xong không đổi điểm', () => {
  const e = fresh();
  e.choose('ex-delay-1');
  assert.equal(e.choose('ex-delay-1').ignored, true);
  assert.equal(e.choose('mi-delay-1a').ignored, true);
  assert.equal(e.answer('お疲れさまです').ignored, true);
  e.hint();
  assert.equal(e.state.score, 2);
  assert.equal(e.state.attempts, 0);
  const s = fresh();
  s.skip();
  s.hint();
  s.choose('ex-delay-1');
  assert.equal(s.state.score, 0);
  assert.equal(s.skip(), null);
});

/* ---------------- AC-3-4: chấm câu gõ ---------------- */

const ix = indexKg(KG);
// v16 (chấm chặt): câu đúng diễn đạt khác không bị báo sai — `correct` hoặc `unknown` không kèm `forbidden`, không bao giờ là Mistake
const notWrong = (g) => g.kind === 'correct' || (g.kind === 'unknown' && !g.forbidden);
const allTurns = KG.nodes.filter((n) => n.type === 'Situation').flatMap((s) => s.turns.map((t) => t.id));

test('AC-3-4: câu mẫu đúng → đúng; mọi Mistake gõ lại → đúng Mistake đó', () => {
  for (const t of allTurns) {
    const it = turnItems(ix, t);
    for (const e of it.expressions) assert.equal(gradeText(e.ja, it).kind, 'correct', `${t} ${e.id}`);
    for (const m of it.mistakes) {
      const g = gradeText(m.ja, it);
      assert.equal(g.item.id, m.id, `${t} ${m.id}`);
      assert.equal(g.kind, m.kind);
    }
  }
});

test('AC-3-4 (v16): câu đúng diễn đạt khác (fixture của reviewer) → không bị báo sai', { skip: !existsSync(PARA) && 'chưa có fixture của reviewer' }, () => {
  const para = JSON.parse(readFileSync(PARA, 'utf8'));
  for (const t of allTurns) {
    const list = para[t] || [];
    assert.ok(list.length >= 2, `${t}: cần ≥ 2 câu diễn đạt khác`);
    for (const p of list) { const g = gradeText(p.text, turnItems(ix, t)); assert.ok(notWrong(g), `${t} (${p.by}): ${p.text} → ${g.kind}`); }
  }
});

test('AC-3-4: câu ghép hai câu sai → Mistake có Dice cao hơn (hoà: đứng trước)', () => {
  const it = turnItems(ix, 's-delay-t1');
  const [a, b] = it.mistakes;
  const combo = `${a.ja}${b.ja}`;
  const want = dice(combo, b.ja) > dice(combo, a.ja) ? b : a;
  assert.equal(gradeText(combo, it).item.id, want.id);
  // câu dài hơn nghiêng về Mistake chiếm phần lớn câu gõ
  const long = `${b.ja}${b.ja}お疲れさまです`;
  assert.equal(gradeText(long, it).item.id, dice(long, b.ja) > dice(long, a.ja) ? b.id : a.id);
});

test('AC-3-4: Dice ≥ 0,75 chấp nhận khác nhỏ; bằng điểm Mistake thắng; còn lại unknown + từ khoá thiếu', () => {
  const it = turnItems(ix, 's-delay-t3');
  // bỏ 「の」 trong câu mẫu: thiếu chữ nhưng vẫn rất giống; chỉ bước Dice cho được đúng
  const near = { expressions: [{ ...it.expressions[0], requiredKeywords: ['見込みです'] }], mistakes: it.mistakes };
  assert.equal(gradeText('来週水曜日には納品できる見込みです。ご都合はいかがでしょうか', near).kind, 'correct');
  // hoà Dice: Mistake thắng
  const tie = {
    expressions: [{ id: 'e', ja: 'あいうえお', requiredKeywords: ['かきくけ'], forbiddenKeywords: [] }],
    mistakes: [{ id: 'm', kind: 'wrong-role', ja: 'あいうえお', forbiddenKeywords: ['さしすせ'] }],
  };
  assert.equal(gradeText('あいうえお', tie).item.id, 'm');
  const u = gradeText('来週になります', it);
  assert.equal(u.kind, 'unknown');
  // Expression gần nhất = Dice cao nhất trong các câu đúng của lượt; missing = từ khoá bắt buộc của nó còn thiếu
  const nearest = it.expressions.reduce((a, e) => (dice('来週になります', e.ja) > dice('来週になります', a.ja) ? e : a));
  assert.equal(u.item.id, nearest.id);
  assert.deepEqual(u.missing, nearest.requiredKeywords);
  assert.ok(u.missing.length >= 1);
  // mọi Dice = 0: Expression đứng trước
  assert.equal(gradeText('xyz', it).item.id, it.expressions[0].id);
});

test('AC-3-4: chuỗi 1 ký tự → unknown; Dice của chuỗi < 2 ký tự = 0', () => {
  for (const t of allTurns) assert.equal(gradeText('は', turnItems(ix, t)).kind, 'unknown', t);
  assert.equal(dice('あ', 'あ'), 0);
});

test('AC-3-4: furigana, khoảng trắng, dấu câu, katakana/hiragana, toàn/nửa độ rộng → cùng kết quả', () => {
  assert.equal(normalize('{田中|たなか}　でゴザイマス。'), '田中でございます');
  assert.equal(normalize('ＡＢＣ 商事!'), 'abc商事');
  const it = turnItems(ix, 's-delay-t1');
  const variants = [
    'ABC{商事|しょうじ}の{田中|たなか}でございます。いつもお{世話|せわ}になっております。',
    'ＡＢＣ商事の田中でございます　いつもお世話になっております',
    'abc商事の田中でゴザイマス、イツモお世話ニナッテオリマス！',
  ];
  for (const v of variants) assert.equal(gradeText(v, it).kind, 'correct', v);
  const m = ['お疲れ様です', 'オ疲レ様デス', 'お{疲|つか}れ {様|さま} です。']; // chữ Hán giữ nguyên nên chỉ phần kana đổi được
  for (const v of m) assert.equal(gradeText(v, it).kind, 'wrong-role', v);
});

test('AC-3-4: câu thử của reviewer (vòng 1) — dạng chia khác của từ khoá cấm, chữ 様, cách nói lần đầu', () => {
  const cases = [
    ['s-delay-t2', '大変申し訳ございません。納品が遅れることをお伝えになるためにお電話しました。', 'wrong-keigo'],
    ['s-decline-t2', '申し訳ありません。今日は見積書をお作りになりますので、難しいです。', 'wrong-keigo'],
    ['s-delay-t1', 'お疲れ様です。田中です。', 'wrong-role'],
    ['s-delay-t1', 'ABC商事の田中です。いつもお世話様です。', 'wrong-role'],
    ['s-decline-t2', '無理。今日は忙しい。', 'too-casual'],
  ];
  for (const [t, s, want] of cases) assert.equal(gradeText(s, turnItems(ix, t)).kind, want, `${t}: ${s}`);
  // cách nói lần đầu: không bị báo sai (v16: correct hoặc unknown không forbidden)
  assert.ok(notWrong(gradeText('お世話になります。ABC商事の田中と申します。', turnItems(ix, 's-delay-t1'))));
});

test('AC-3-4: câu thử của reviewer (vòng 2) — câu sai/suồng sã không được chấm đúng', () => {
  const notCorrect = [
    ['s-delay-t1', '田中だけど、お世話になってるね。'],
    ['s-delay-t2', '申し訳ないけど、遅れるよ。'],
    ['s-delay-t2', '申し訳ありません、遅れちゃいます'],
    ['s-decline-t1', 'はい、部長が申した資料ですね'],
    ['s-decline-t1', 'はい、資料をおまとめになるんですね。'],
    ['s-decline-t1', 'うん、資料ですね。'],
    ['s-decline-t2', '申し訳ないけど、今日は難しいね。'],
    ['s-decline-t2', '申し訳ありません、見積書を作成なさるので難しいです。'],
    ['s-decline-t3', '今日中にできないでしょうか'],
    ['s-decline-t3', '明日の朝に拝見していただけますでしょうか。'],
    ['s-decline-t3', '明日の朝まででもよろしいでございますでしょうか'],
    ['s-decline-t3', '明日の朝まででもよろしかったでしょうか。'],
    ['s-decline-t3', '明日の朝までにお仕上げになってもよろしいでしょうか。'],
    ['s-decline-t3', '明日の朝までに仕上げるけど、いいでしょうか？'],
  ];
  for (const [t, s] of notCorrect) assert.notEqual(gradeText(s, turnItems(ix, t)).kind, 'correct', `${t}: ${s}`);
  const want = [
    ['s-decline-t1', 'はい、部長が申した資料ですね', 'wrong-keigo'],
    ['s-decline-t3', '明日の朝まででもよろしいでございますでしょうか', 'wrong-keigo'],
    ['s-delay-t2', '申し訳ないけど、納品が遅れちゃうよ。', 'too-casual'],
    ['s-decline-t2', '申し訳ないけど、今日は難しいね。', 'too-casual'],
    ['s-delay-t1', 'あ、山田さん、お疲れ様です。田中です。', 'wrong-role'],
  ];
  for (const [t, s, k] of want) assert.equal(gradeText(s, turnItems(ix, t)).kind, k, `${t}: ${s}`);
});

/* ---------------- AC-3-4 v5/v6: từ khoá cấm của lượt ---------------- */
test('AC-3-4 (v5/v6): câu mẫu nối thêm một từ khoá cấm của lượt → không đúng, kể cả khi Dice ≥ 0,75', () => {
  let n = 0;
  for (const t of allTurns) {
    const it = turnItems(ix, t);
    const forb = [...new Set(it.expressions.flatMap((e) => e.forbiddenKeywords || []))];
    for (const e of it.expressions) {
      for (const k of forb) {
        const text = e.ja + k.replace(/\$$/, ''); // v8: nối phần trước `$`
        assert.ok(dice(text, e.ja) >= 0.75, `${e.id} + ${k}: Dice ${dice(text, e.ja)} < 0,75 — test không đi qua bước 4`);
        const r = gradeText(text, it);
        assert.notEqual(r.kind, 'correct', `${t} ${e.id} + ${k}`);
        if (r.kind === 'unknown') assert.equal(r.forbidden, true, `${e.id} + ${k}: thiếu forbidden`);
        n++;
      }
    }
  }
  assert.ok(n >= 50, `chỉ ${n} ca`);
});

test('AC-3-4 (v6): từ khoá cấm của Expression A chặn cả Expression B cùng lượt (bước Dice)', () => {
  const A = { id: 'a', ja: 'あいうえおかき', requiredKeywords: ['あいう'], forbiddenKeywords: ['さしす'] };
  const B = { id: 'b', ja: 'たちつてとなに', requiredKeywords: ['たちつ'], forbiddenKeywords: [] };
  const items = { expressions: [A, B], mistakes: [] };
  assert.equal(gradeText('たちつてとなに', items).kind, 'correct');
  const r3 = gradeText('たちつてとなにさしす', items); // đủ từ khoá bắt buộc của B
  assert.equal(r3.kind, 'unknown');
  assert.equal(r3.forbidden, true);
  assert.deepEqual(r3.missing, []);
  const B2 = { ...B, requiredKeywords: ['ぬねの'] }; // B chỉ còn đường Dice
  const r4 = gradeText('たちつてとなにさしす', { expressions: [A, B2], mistakes: [] });
  assert.ok(dice('たちつてとなにさしす', B2.ja) >= 0.75);
  assert.equal(r4.kind, 'unknown');
  assert.equal(r4.forbidden, true);
  // không có từ khoá cấm thì không có cờ forbidden
  assert.equal(gradeText('xyz', items).forbidden, undefined);
});

test('AC-3-4 (v5): câu sai do reviewer tìm ra (vòng 3, fixture) → không đúng', () => {
  const fx = JSON.parse(readFileSync(join(root, 'tests/fixtures/chat-negatives.json'), 'utf8')).items;
  assert.ok(fx.some((x) => x.text.startsWith('お疲れさまです')) && fx.some((x) => x.text.startsWith('おつかれさまです')), 'fixture có cả dạng kanji lẫn kana');
  for (const { turn, text } of fx) assert.notEqual(gradeText(text, turnItems(ix, turn)).kind, 'correct', `${turn}: ${text}`);
});

test('AC-3-4 (v6): engine.answer trả forbidden cho câu có từ khoá cấm của lượt', () => {
  const e = fresh();
  const ex = items(e).expressions[0];
  // chọn từ khoá cấm của lượt mà câu mẫu + từ khoá không khớp Mistake nào (để kết quả chắc là unknown)
  const k = ex.forbiddenKeywords.find((kw) => gradeText(ex.ja + kw, items(e)).kind === 'unknown');
  assert.ok(k, 'cần một từ khoá cấm cho kết quả unknown');
  const r = e.answer(ex.ja + k);
  assert.equal(r.ok, false);
  assert.equal(r.kind, 'unknown');
  assert.equal(r.forbidden, true);
  assert.deepEqual(r.missing, []);
});

/* ---------------- AC-3-4 v7/v8: từ khoá cấm đuôi câu `$` ---------------- */
test('AC-3-4 (v7/v8): từ khoá `$` chỉ khớp ở cuối câu; chuẩn hoá bỏ mọi 「ー」 cuối', () => {
  assert.equal(hasKw('納品が遅れるよ。', 'るよ$'), true);
  assert.equal(hasKw('納品が遅れるよ 。 ', 'るよ$'), true);
  assert.equal(hasKw('納品が遅れるよーーー', 'るよ$'), true);
  assert.equal(hasKw('納品が遅れるようです', 'るよ$'), false);
  assert.equal(hasKw('納品が遅れるようです', 'るよ'), true); // không `$`: khớp ở bất kỳ đâu như cũ
  assert.equal(normalize('よーーー'), 'よ');
  assert.equal(normalize('コーヒーを'), 'こーひーを'); // 「ー」 giữa chuỗi giữ nguyên
  // Mistake/Expression tổng hợp: đuôi câu chặn, giữa câu không
  const items = {
    expressions: [{ id: 'e', ja: 'のうひんがおくれるみこみです', requiredKeywords: ['おくれる'], forbiddenKeywords: ['るよ$'] }],
    mistakes: [{ id: 'm', kind: 'too-casual', ja: 'おくれちゃうね', forbiddenKeywords: ['うね$'] }],
  };
  assert.equal(gradeText('のうひんがおくれるよ', items).kind, 'unknown');
  assert.equal(gradeText('のうひんがおくれるよ', items).forbidden, true);
  assert.ok(notWrong(gradeText('のうひんがおくれるようです', items)), 'giữa câu: không bị chặn');
  assert.equal(gradeText('のうひんがおくれるみこみです', items).kind, 'correct');
  assert.equal(gradeText('おくれちゃうね。', items).kind, 'too-casual');
  assert.equal(hasKw('おくれちゃうねこ', 'うね$'), false); // giữa câu: từ khoá `$` không khớp (bước Dice vẫn có thể ra Mistake)
});

test('AC-3-4 (v7/v8): dữ liệu thật — lượt s-delay-t2 có từ khoá `$`; 「…遅れるよ。」 bị chặn, 「遅れるようです」 không', () => {
  const it = turnItems(ix, 's-delay-t2');
  assert.ok(it.expressions.some((e) => (e.forbiddenKeywords || []).some((k) => k.endsWith('$'))), 's-delay-t2 cần ≥ 1 từ khoá `$`');
  for (const t of ['大変申し訳ございません。納品が遅れるよ。', '大変申し訳ございません。納品が遅れるよー', '大変申し訳ございません。納品が遅延するよ 。', '大変申し訳ございません。納品が遅れるね。']) {
    assert.notEqual(gradeText(t, it).kind, 'correct', t);
  }
  assert.equal(gradeText('大変申し訳ございません。ご注文の部品の納品が遅れるようです。', it).kind, 'correct');
  // hạn chế đã nêu (v8): câu nhiều câu thoát `$` nhưng câu sai này vẫn không correct nhờ từ khoá khác
  assert.notEqual(gradeText('申し訳ない、納品が遅れるよ。よろしくお願いします。', it).kind, 'correct');
});

test('AC-3-1: validator luôn trả lỗi, không ném, với mọi trường hỏng (gate #285/#286)', () => {
  // {"toString":1}: JSON hợp lệ nhưng không ép thành chuỗi được (review #392)
  const TS = () => JSON.parse('{"toString":1,"valueOf":1}');
  const BAD = [undefined, null, 5, 'abc', {}, [], [null], [5], [{}], true, TS(), [TS()], '$', 'ー'];
  const sample = ['s-delay', 'role-client', 'keigo-teinei', 'ex-delay-1', 'mi-delay-1a'];
  let n = 0;
  for (const id of sample) {
    for (const key of Object.keys(nodeOf(KG, id))) {
      for (const bad of BAD) {
        const k = clone();
        nodeOf(k, id)[key] = bad;
        const errors = validateChatKg(k);
        assert.ok(Array.isArray(errors), `${id}.${key}=${JSON.stringify(bad)}`);
        n++;
      }
    }
  }
  for (const bad of BAD) {
    for (const mutate of [
      (k) => { k.nodes.push(bad); },
      (k) => { k.edges.push(bad); },
      (k) => { nodeOf(k, 's-delay').turns.push(bad); },
      (k) => { k.edges[0].from = bad; },
      (k) => { k.edges[0].type = bad; },
      (k) => { k.edges[0].to = bad; },
      (k) => { nodeOf(k, 's-delay').turns[0].id = bad; },
      (k) => { nodeOf(k, 's-delay').turns[0] = { ...nodeOf(k, 's-delay').turns[0], id: bad }; },
      // v13: mọi trường của polite (gate #298)
      (k) => { nodeOf(k, 's-delay').turns[0].polite = bad; },
      (k) => { nodeOf(k, 's-delay').turns[0].polite.stems = bad; },
      (k) => { nodeOf(k, 's-delay').turns[0].polite.particles = bad; },
      (k) => { nodeOf(k, 's-delay').turns[0].polite.stems.push(bad); },
      (k) => { nodeOf(k, 's-delay').turns[0].polite.particles.push(bad); },
    ]) {
      const k = clone();
      mutate(k);
      assert.ok(Array.isArray(validateChatKg(k)));
      n++;
    }
  }
  // phần tử không phải object được báo lỗi rõ
  const k = clone();
  k.nodes.push(null);
  k.edges.push(5);
  const errors = validateChatKg(k);
  assert.ok(has(errors, /nodes\[\d+\]: phải là object/) && has(errors, /edges\[\d+\]: phải là object/), JSON.stringify(errors));
  assert.ok(n > 200);
});

// SPEC-3 v13: đuôi câu lịch sự (gốc + tối đa một trợ từ), xét từng câu
const POLITE_OK = ['明日の朝までに仕上げましょうか。', '資料でしたね。', '少々お待ちくださいませ。', 'いかがでございましょうか。',
  '申し訳ございませんけれども、今日中は難しいです。', 'かしこまりました。', 'えっと...少々お待ちください。', '来週の水曜日〜木曜日には納品できる見込みです。',
  'あの…申し訳ございません。', '1.5日ほど遅れる見込みです。', 'お待ち下さい。', 'はい！承知しました！', '本当ですか？', '恐れ入りますが、よろしくお願いいたします。'];
const USER_CASUAL = ['申し訳ございません。納品が遅れる。', '申し訳ないです、今日中は難しい。', '大変申し訳ございません。納品が遅延するんだ。'];

test('AC-3-1 (v13): mọi lượt thật có polite; validator dùng chung sentences/impolite của chat.mjs', () => {
  for (const s of KG.nodes.filter((n) => n.type === 'Situation')) for (const t of s.turns) {
    assert.ok(t.polite && t.polite.stems.length && Array.isArray(t.polite.particles), t.id);
    for (const g of ['です', 'ます', 'ません', 'ました', 'でした', 'ましょう', 'でしょう', 'ください', '下さい', 'ませ']) assert.ok(t.polite.stems.includes(g), `${t.id}: ${g}`);
    for (const q of ['か', 'ね', 'が', 'ので', 'けれども']) assert.ok(t.polite.particles.includes(q), `${t.id}: ${q}`);
  }
  const src = readFileSync(join(root, 'src/lib/chat-kg.mjs'), 'utf8');
  assert.match(src, /import \{[^}]*\bimpolite\b[^}]*\} from '\.\.\/assets\/js\/chat\.mjs'/);
  assert.ok(!/function (sentences|impolite)|const (sentences|impolite) =/.test(src), 'validator không tự cài lại hàm tách câu');
  for (const f of ['src/assets/js/chat.mjs', 'src/assets/js/chat-ui.mjs', 'src/lib/chat-kg.mjs']) {
    assert.ok(!readFileSync(join(root, f), 'utf8').includes('(?<'), `${f}: không dùng lookbehind (Safari < 16.4)`);
  }
});

test('AC-3-4 (v13): sentences tách đúng, không tách ở số thập phân, ..., 〜, 、', () => {
  const seg = (t) => sentences(t).map(normalize).filter(Boolean);
  assert.deepEqual(seg('遅れる。よろしくお願いします。'), ['遅れる', 'よろしくお願いします']);
  assert.deepEqual(seg('遅れる！よろしく？はい\nです'), ['遅れる', 'よろしく', 'はい', 'です']);
  assert.deepEqual(seg('遅れる．です'), ['遅れる', 'です'], '． toàn hình');
  // normalize bỏ cả . … 〜 、 nên chỉ so số đoạn: không tách ở các ký tự này
  assert.equal(seg('1.5日です').length, 1, 'số thập phân');
  assert.equal(seg('えっと...です').length, 1, '...');
  assert.equal(seg('あの…です').length, 1, '…');
  assert.equal(seg('水曜日〜木曜日です、はい').length, 1, '〜 và 、');
});

test('AC-3-4 (v13): câu đúng tự nhiên thoả đuôi lịch sự; câu thể thường bị chặn', () => {
  for (const s of KG.nodes.filter((n) => n.type === 'Situation')) for (const t of s.turns) {
    for (const x of POLITE_OK) assert.equal(impolite(x, t.polite), false, `${t.id}: ${x}`);
    for (const x of [...USER_CASUAL, '遅れる！よろしくお願いします。', '遅れるの。', '資料だね。', '了解。', 'ですよ。']) assert.equal(impolite(x, t.polite), true, `${t.id}: ${x}`);
  }
  const boss = nodeOf(KG, 's-decline').turns[0].polite;
  assert.equal(impolite('はい、部長。明日の会議の資料ですよね。', boss), false, 'lượt với trưởng phòng: 部長 / よね');
  assert.equal(impolite('はい、部長。', nodeOf(KG, 's-delay').turns[0].polite), true, 'lượt với khách không có 部長');
  // v14: 部長 chỉ là gốc ghép — câu thân mật + 「、部長」 không thoả; câu lịch sự + 「、部長」 vẫn thoả
  for (const t of nodeOf(KG, 's-decline').turns) {
    assert.ok(!t.polite.stems.includes('部長'), `${t.id}: 部長 không đứng riêng`);
    for (const x of ['やっとく、部長。', '今日中は難しい、部長。', 'ごめん、部長。', '頑張るよ部長。']) assert.equal(impolite(x, t.polite), true, `${t.id}: ${x}`);
    for (const x of ['はい、部長。', 'よろしいでしょうか、部長。', '資料ですね、部長。', '難しいです、部長。']) assert.equal(impolite(x, t.polite), false, `${t.id}: ${x}`);
  }
});

test('AC-3-4 (v13/v16): mọi Expression — nối câu thể thường → không correct; nối câu lịch sự → không bị báo sai; lượt không có polite chấm như v16 bỏ luật đuôi', () => {
  let n = 0;
  for (const turn of allTurns) {
    const its = turnItems(ix, turn);
    for (const e of its.expressions) {
      const plain = e.ja.replace(/\{([^{}|]+)\|[^{}|]+\}/g, '$1');
      for (const tail of ['遅れる。', '遅れる！', '遅れる？', '遅れる!', '遅れる?', '遅れる．', '\n遅れる']) {
        const g = gradeText(`${plain}${tail}`, its);
        assert.notEqual(g.kind, 'correct', `${turn}: ${plain}${tail}`);
        if (g.kind === 'unknown') assert.equal(g.forbidden, true);
        n++;
      }
      assert.ok(notWrong(gradeText(`${plain}よろしくお願いいたします。`, its)), `${turn}: nối câu lịch sự`);
      // câu thể thường đứng TRƯỚC câu mẫu (luật xét mọi câu, không chỉ câu cuối)
      for (const head of ['遅れる！', '遅れる。', 'ごめん。']) {
        assert.notEqual(gradeText(`${head}${plain}`, its).kind, 'correct', `${turn}: ${head}${plain}`);
      }
      // hai trợ từ nối nhau không thoả (chỉ tối đa một)
      assert.notEqual(gradeText(`${plain.replace(/[。]?$/, '')}かね。`, its).kind, 'correct', `${turn}: hai trợ từ`);
      // lượt không có polite: chấm như v16 bỏ luật đuôi — câu thể thường gần câu mẫu (thêm 「ぞ」) đúng khi bỏ polite, bị chặn khi có
      const near = `${plain.replace(/。$/, '')}ぞ。`;
      assert.equal(gradeText(near, { ...its, polite: undefined }).kind, 'correct', `${turn}: không polite`);
      assert.notEqual(gradeText(near, its).kind, 'correct', `${turn}: v13`);
    }
  }
  assert.ok(n >= 50);
  for (const [turn, x] of [['s-delay-t2', USER_CASUAL[0]], ['s-decline-t2', USER_CASUAL[1]], ['s-delay-t2', USER_CASUAL[2]]]) {
    assert.notEqual(gradeText(x, turnItems(ix, turn)).kind, 'correct', x);
  }
});

test('AC-3-4 (v15): từ khoá cấm xét trong từng câu — `$` là cuối mỗi câu, không khớp vắt qua hai câu', () => {
  assert.equal(kwAny('遅れますね。申し訳ございません。', 'ますね$'), true, '`$` ở câu giữa');
  assert.equal(hasKw('遅れますね。申し訳ございません。', 'ますね$'), false, 'hasKw (cả câu gõ) vẫn như v7');
  assert.equal(kwAny('申し訳ございません。ねじの納品が遅れます。', 'ませんね'), false, 'không vắt qua dấu 。');
  assert.equal(kwAny('申し訳ございませんね、納品が遅れます。', 'ませんね'), true, 'trong cùng câu (、 không tách)');
  const its = turnItems(ix, 's-delay-t2');
  for (const x of ['納品が遅れることになりますね。大変申し訳ございません。', '遅延する見込みでしたね。大変申し訳ございません。']) {
    const g = gradeText(x, its);
    assert.notEqual(g.kind, 'correct', x);
  }
  assert.ok(notWrong(gradeText('大変申し訳ございません。ネジの納品が遅れることになりました。', its)), 'câu sau bắt đầu bằng ね không bị chặn');
  // Mistake cũng xét từng câu (dữ liệu thật chưa có từ khoá `$` ở Mistake nên dùng Mistake tổng hợp)
  const synth = { ...its, mistakes: [...its.mistakes, { id: 'mi-x', kind: 'too-casual', ja: '遅れるよ', forbiddenKeywords: ['るよ$'] }] };
  assert.equal(gradeText('遅れるよ。大変申し訳ございません。', synth).kind, 'too-casual', 'bước 2 bắt Mistake `$` ở câu giữa');
  assert.equal(kwAny('遅れるよ。よろしくお願いいたします。', 'るよ$'), true);
  // validator: từ khoá cấm của Mistake chỉ khớp khi vắt qua 。 thì báo lỗi "không nằm trong chính câu sai"
  const kg = clone();
  const m = nodeOf(kg, 'mi-delay-1a');
  m.ja = 'おつかれさまです。たなかです。';
  m.forbiddenKeywords = ['ですたなか'];
  assert.ok(has(validateChatKg(kg), /mi-delay-1a.*không nằm trong chính câu sai/), 'vắt qua 。');
  // ca dương: từ khoá `$` của Mistake khớp ở câu giữa của câu sai → không báo (không chỉ xét câu cuối)
  const kg2 = clone();
  const m2 = nodeOf(kg2, 'mi-delay-1a');
  m2.forbiddenKeywords = [...m2.forbiddenKeywords, `${normalize(m2.ja.replace(/\{([^{}|]+)\|[^{}|]+\}/g, '$1')).slice(-3)}$`];
  m2.ja += 'よろしくお願いいたします。';
  assert.ok(!has(validateChatKg(kg2), /mi-delay-1a.*không nằm trong chính câu sai/), JSON.stringify(validateChatKg(kg2)));
  // requiredKeywords vẫn xét cả câu: từ khoá bắt buộc vắt qua 。 của câu mẫu vẫn hợp lệ
  const kg3 = clone();
  const e3 = nodeOf(kg3, 'ex-delay-1');
  const tail = normalize(e3.ja.replace(/\{([^{}|]+)\|[^{}|]+\}/g, '$1')).slice(-2);
  e3.ja += 'よろしくお願いいたします。';
  e3.requiredKeywords = [...e3.requiredKeywords, `${tail}よろ`];
  assert.ok(!has(validateChatKg(kg3), /ex-delay-1: từ khoá bắt buộc/), JSON.stringify(validateChatKg(kg3)));
  // fixture: câu nối bằng 、 với ね hay gặp bị chặn ở lượt báo trễ
  assert.notEqual(gradeText('遅れますね、申し訳ございません。', its).kind, 'correct');
  // validator dùng chung kwAny (không tự cài lại)
  const src = readFileSync(join(root, 'src/lib/chat-kg.mjs'), 'utf8');
  assert.match(src, /import \{[^}]*\bkwAny\b[^}]*\} from '\.\.\/assets\/js\/chat\.mjs'/);
});

test('AC-3-4 (v16): không còn bước "đủ requiredKeywords → đúng"; requiredKeywords chỉ để gợi ý, xét trên cả câu gõ', () => {
  // Expression tổng hợp, lượt không có polite, không từ khoá cấm: câu gõ chứa đủ từ khoá bắt buộc (vắt qua 。) nhưng khác hẳn câu mẫu
  const items = { expressions: [{ id: 'ex-x', ja: 'あああああ', requiredKeywords: ['したよろしく'], forbiddenKeywords: [] }], mistakes: [] };
  const full = gradeText('承知いたしました。よろしくお願いいたします。', items);
  assert.equal(full.kind, 'unknown', 'đủ từ khoá bắt buộc nhưng Dice thấp → unknown');
  assert.ok(!full.forbidden);
  assert.deepEqual(full.missing, [], 'đủ từ khoá (xét cả câu, vắt qua 。) → không thiếu');
  assert.equal(full.item.id, 'ex-x', 'unknown mang câu mẫu gần nhất');
  const g = gradeText('ちがう。', items);
  assert.equal(g.kind, 'unknown');
  assert.deepEqual(g.missing, ['したよろしく'], 'missing tính trên cả câu');
});

test('AC-3-4 (v16): bộ đo cố định chat-bench.json — 0 câu sai được đúng, báo sai ≤ 2 %/lượt, đúng ≥ 10 %/lượt và ≥ 15 % gộp', () => {
  assert.equal(DICE_MIN, 0.75);
  const bench = JSON.parse(readFileSync(join(root, 'tests/fixtures/chat-bench.json'), 'utf8'));
  const lock = JSON.parse(readFileSync(join(root, 'tests/fixtures/chat-bench.lock.json'), 'utf8'));
  const have = new Set();
  let good = 0;
  let ok = 0;
  const report = [];
  for (const [t, v] of Object.entries(bench)) {
    const its = turnItems(ix, t);
    assert.ok(its.expressions.length, `${t}: lượt có thật`);
    const min = lock.counts[t];
    assert.ok(min, `${t}: có trong khoá`);
    const norm = { good: new Set(), bad: new Set() };
    for (const k of ['good', 'bad']) {
      for (const x of v[k]) {
        assert.ok(typeof x.by === 'string' && x.by.trim(), `${t}: câu thiếu by: ${x.text}`);
        const n = normalize(x.text);
        assert.ok(!norm[k].has(n), `${t}/${k}: trùng sau normalize: ${x.text}`);
        norm[k].add(n);
        have.add(createHash('sha256').update(`${t}|${k}|${n}`).digest('hex'));
      }
      assert.ok(norm[k].size >= min[k], `${t}/${k}: ${norm[k].size} < ${min[k]} câu lúc chốt v16`);
    }
    for (const n of norm.good) assert.ok(!norm.bad.has(n), `${t}: câu ở cả good và bad: ${n}`);
    let c = 0;
    let wrong = 0;
    for (const x of v.good) {
      const g = gradeText(x.text, its);
      if (g.kind === 'correct') c++;
      else if (!notWrong(g)) wrong++;
    }
    const leaks = v.bad.filter((x) => gradeText(x.text, its).kind === 'correct').map((x) => x.text);
    assert.deepEqual(leaks, [], `${t}: câu sai được chấm đúng`);
    assert.ok(wrong / v.good.length <= 0.02, `${t}: câu đúng bị báo sai ${wrong}/${v.good.length}`);
    assert.ok(c / v.good.length >= 0.1, `${t}: câu đúng được correct ${c}/${v.good.length} < 10 %`);
    good += v.good.length;
    ok += c;
    report.push(`${t}: correct ${c}/${v.good.length}, báo sai ${wrong}, bad ${v.bad.length} lọt 0`);
  }
  assert.ok(ok / good >= 0.15, `gộp: ${ok}/${good} < 15 %`);
  for (const h of lock.hashes) assert.ok(have.has(h), `câu trong khoá v16 bị xoá hoặc đổi nhãn: ${h}`);
  console.log(`bộ đo v16: ${report.join('; ')}; gộp ${ok}/${good}`);
});

test('AC-3-4 (v16): giao diện — unknown hiện "Chưa nhận ra" (không bị chặn) và câu mẫu gần nhất cho mọi unknown', () => {
  const ui = readFileSync(join(root, 'src/assets/js/chat-ui.mjs'), 'utf8');
  assert.match(ui, /r\.forbidden \? 'Chưa đúng' : 'Chưa nhận ra'/);
  assert.match(ui, /Trang chưa nhận ra câu này là cách nói phù hợp/);
  assert.match(ui, /\$\{say\('Câu mẫu', r\.item\)\}/, 'mọi unknown (kể cả forbidden) kèm câu mẫu');
  assert.match(ui, /const say = \(l, e\) => \(e \? `<p>\$\{l\}: \$\{ja\(e\.ja\)\}<\/p><p class="vi">\$\{vi\(e\.vi\)\}<\/p>`/, 'câu mẫu có furigana (ja) và nghĩa vi theo nút Nghĩa');
  // engine: unknown của answer mang item = Expression gần nhất
  const eng = new BJTChatEngine(KG);
  eng.start('s-delay', 'role-client');
  const r = eng.answer('来週の件で少しご相談がございます。');
  assert.equal(r.kind, 'unknown');
  assert.ok(r.item && typeof r.item.ja === 'string' && typeof r.item.vi === 'string');
});

test('AC-3-4 (v16) / AC-3-6: nghĩa (class vi) ở bong bóng và khung kết quả (Câu mẫu, Câu nên nói, Gợi ý, Bỏ qua) chỉ hiện khi bật nút Nghĩa', () => {
  const css = readFileSync(join(root, 'src/assets/chat.css'), 'utf8');
  const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.split(',').map((s) => s.trim()), body }));
  const hide = rules.filter((r) => /display:\s*none/.test(r.body)).flatMap((r) => r.sel);
  const show = rules.filter((r) => /display:\s*block/.test(r.body)).flatMap((r) => r.sel);
  for (const s of ['.bubble .vi', '.chat-fb .vi']) {
    assert.ok(hide.includes(s), `${s} phải ẩn mặc định (gate #311)`);
    assert.ok(show.includes(`.show-vi ${s}`), `${s} hiện khi có .show-vi`);
    assert.ok(!show.includes(s), `${s} không được hiện vô điều kiện`);
  }
  // chat-ui gắn/bỏ show-vi trên khung bao cả log và khung kết quả
  const ui = readFileSync(join(root, 'src/assets/js/chat-ui.mjs'), 'utf8');
  assert.match(ui, /classList\.toggle\('show-vi', showVi\)/);
});

test('AC-3-7: vùng aria-live cố định ngoài khung vẽ lại (gate #312) — kết quả chấm được chép vào sau mỗi lần vẽ; focus không rơi về body', () => {
  const page = readFileSync(join(root, 'src/lib/render/chat.mjs'), 'utf8');
  // vùng live nằm trong HTML tĩnh, sau khung data-chat-box (không bị innerHTML của khung thay thế)
  assert.match(page, /<div class="chat-box" data-chat-box hidden><\/div>\n<p data-live aria-live="polite" style="[^"]*position:absolute[^"]*clip:rect\(0 0 0 0\)[^"]*"><\/p>/);
  const ui = readFileSync(join(root, 'src/assets/js/chat-ui.mjs'), 'utf8');
  assert.match(ui, /const live = root\.querySelector\('\[data-live\]'\)/);
  // SPEC-19 AC-19-13: chép bản sao đã bỏ <rt> (và .vi khi nghĩa đang tắt), nối các đoạn bằng dấu cách
  assert.match(ui, /const c = q\('\[data-fb\]'\)\.cloneNode\(true\);\n {2}c\.querySelectorAll\(showVi \? 'rt' : 'rt, \.vi'\)\.forEach\(\(r\) => r\.remove\(\)\);\n {2}\/\/ [^\n]*\n {2}live\.innerHTML = \[\.\.\.c\.children\]\.map\(\(e\) => e\.innerHTML\)\.join\(' '\);\n\}/, 'cuối render() chép nội dung khung kết quả vào vùng live');
  assert.ok(!/aria-live=/.test(ui), 'khung vẽ lại không tự mang aria-live (tránh đọc hai lần / vùng live tạo mới)');
  // sau trả lời sai (chọn câu) và sau Gợi ý: focus về khung kết quả
  assert.match(ui, /if \(eng\.turnDone\) focusNext\(\);\n {2}else focusIn\('\[data-fb\]'\);/);
  assert.match(ui, /render\(\{ kind: 'hint', item \}\);\n {4}focusIn\('\[data-fb\]'\);/);
});
