// SPEC-11 v9 (AC-11-26 … AC-11-29): chạy bộ đề theo nhóm — start-batch, frames-batch, record staged + land, next-batch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, cpSync, existsSync, readdirSync, rmSync, renameSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { planSet, planAhead } from '../src/lib/scale.mjs';
import * as S from '../src/lib/schema.mjs';
import { slotTypes, batchCap, groupUses, groupFor, situationErrors, sharedPairs, distributeFrames, frameCard, typeUses } from '../scripts/lib/pipe.mjs';

const root = new URL('..', import.meta.url).pathname;
// Bộ đang soạn dở (de-n.json chưa commit) không thuộc kho của test: bản sao chỉ giữ bộ đã có trong git (khi chạy trong repo git).
const TRACKED = (() => {
  try { return new Set(execFileSync('git', ['ls-files', 'src/content/mock-sets'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter((f) => /de-\d+\.json$/.test(f)).map((f) => f.split('/').pop())); } catch { return null; }
})();
const NEW = (() => { let n = 1; while (TRACKED ? TRACKED.has(`de-${n}.json`) : existsSync(join(root, `src/content/mock-sets/de-${n}.json`))) n++; return n; })();
const TYPES = slotTypes(S.QUESTION_TYPES, S.SET_FRAME, S.SET_BANDS);
const rd = (p) => JSON.parse(readFileSync(p, 'utf8'));

const tmpRoot = () => {
  const tmp = mkdtempSync(join(tmpdir(), 'batch-'));
  for (const d of ['scripts', 'src', 'tools/art', 'docs/content-review', 'docs/pipeline', 'package.json']) {
    if (existsSync(join(root, d))) cpSync(join(root, d), join(tmp, d), { recursive: true, filter: (p) => !p.includes('/out/') && !p.includes('/_parts') && !p.includes('/vast') });
  }
  if (TRACKED) for (const f of readdirSync(join(tmp, 'src/content/mock-sets'))) if (/^de-\d+\.json$/.test(f) && !TRACKED.has(f)) rmSync(join(tmp, 'src/content/mock-sets', f));
  const tp = join(tmp, 'src/content/mock-sets/_topics.json');
  const t = rd(tp);
  const sets = new Set(readdirSync(join(tmp, 'src/content/mock-sets')).filter((f) => /^de-\d+\.json$/.test(f)).map((f) => `d${f.slice(3, -5)}-`));
  t.assign = Object.fromEntries(Object.entries(t.assign).filter(([k]) => sets.has(k.replace(/q\d+$/, ''))));
  writeFileSync(tp, `${JSON.stringify(t, null, 2)}\n`);
  return tmp;
};
const run = (tmp, args, env = {}) => {
  const r = spawnSync('node', [join(tmp, 'scripts/set-pipe.mjs'), ...args.map(String)], { env: { ...process.env, SET_PIPE_ROOT: tmp, ...env }, encoding: 'utf8', cwd: tmp });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
};
const ok = (tmp, args, env) => { const r = run(tmp, args, env); assert.equal(r.status, 0, `${args.join(' ')}:\n${r.out}`); return r.out; };
const bad = (tmp, args, re, env) => { const r = run(tmp, args, env); assert.notEqual(r.status, 0, `${args.join(' ')} phải lỗi:\n${r.out}`); if (re) assert.match(r.out, re); return r.out; };
const writeBatch = (tmp, sets, cap) => {
  const d = join(tmp, `tools/work/batch-${sets[0]}-${sets.at(-1)}`);
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, 'batch.json'), JSON.stringify({ sets, cap, classSize: 190 }));
  return d;
};
const W = (tmp, n) => { const d = join(tmp, `tools/work/de-${n}`); mkdirSync(d, { recursive: true }); return d; };
const REV = ['reviewer-a', 'reviewer-b', 'prepass-a', 'prepass-b'];
const dropReviews = (tmp, sets) => {
  for (const f of REV) {
    const p = join(tmp, `docs/content-review/${f}.json`);
    writeFileSync(p, JSON.stringify(rd(p).filter((x) => !sets.some((n) => x.itemId.startsWith(`d${n}-`))), null, 2));
  }
};
// Bộ thật dựng thành nhóm giả: đổi mã các câu vi phạm luật nhóm (cùng mã cùng dạng / quá cap) sang mã lớp 21 chưa ai dùng (chỉ trên bản sao).
const fixGroup = (tmp, sets, cap) => {
  const tp = join(tmp, 'src/content/mock-sets/_topics.json');
  const t = rd(tp);
  const used = new Set(Object.values(t.assign));
  const free = t.situations.filter((s) => s.since === 21 && !used.has(s.id)).map((s) => s.id);
  for (let i = 0; i < 20; i++) {
    const g = groupFor(sets, cap, t.assign, TYPES);
    const errs = situationErrors(g.ids, { assign: t.assign, situations: t.situations, group: g }).filter((e) => /trong nhóm/.test(e));
    if (!errs.length) break;
    const id = /^(d\d+-q\d+)/.exec(errs[0])[1];
    // danh mục có thể đã dùng hết mã (các bộ mới lấy hết lớp 21): khi đó nhân bản mã hiện tại của ô
    // thành mã mới cùng chủ đề — số câu/chủ đề không đổi, mã chưa ai dùng
    if (!free.length) {
      const orig = t.situations.find((s) => s.id === t.assign[id]);
      const fresh = { ...orig, id: `${orig.id}-fx${i}` };
      t.situations.push(fresh);
      free.push(fresh.id);
    }
    t.assign[id] = free.shift();
  }
  writeFileSync(tp, `${JSON.stringify(t, null, 2)}\n`);
};
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const tree = (dir, skip) => {
  const out = {};
  const walk = (d) => { for (const f of readdirSync(d, { withFileTypes: true })) { const p = join(d, f.name); if (f.isDirectory()) walk(p); else if (!skip(p)) out[p] = sha(p); } };
  walk(dir);
  return out;
};

// ---- AC-11-26 ----
test('AC-11-26: mô phỏng kho thật nhóm 22–26 (cap 3) rồi 27–30 (cap 2) — mã ≤ cap, khác dạng, không mã tránh, ≤ maxSituationUses, planAhead xanh', () => {
  const t = rd(join(root, 'src/content/mock-sets/_topics.json'));
  const plan = rd(join(root, 'src/content/mock-sets/_plan.json'));
  const have = new Set([...(TRACKED ?? readdirSync(join(root, 'src/content/mock-sets')))].filter((f) => /^de-\d+\.json$/.test(f)).map((f) => Number(f.slice(3, -5))));
  // mô phỏng luôn từ kho trước nhóm 22 (bỏ mọi mã của Đề ≥ 22, kể cả bộ đã land): test không phụ thuộc
  // bộ nào đã có file, nên vẫn chạy khi cả hai nhóm đã land
  const sim = { ...t, assign: Object.fromEntries(Object.entries(t.assign).filter(([k]) => { const n = Number(/^d(\d+)-/.exec(k)[1]); return have.has(n) && n < 22; })) };
  const groups = [[22, 23, 24, 25, 26], [27, 28, 29, 30]];
  for (const g of groups) {
    const { cap } = batchCap(g.length, t.situations);
    assert.equal(cap, Math.ceil((80 * g.length) / 190));
    for (const n of g) {
      const slots = TYPES.map((type, i) => ({ type, id: `d${n}-q${String(i + 1).padStart(2, '0')}` }));
      const avoid = plan.avoidSituations.filter((c) => (plan.avoidSince?.[c] ?? 0) <= n);
      const typeUsed = n >= (plan.distinctTypeSince ?? Infinity) ? typeUses(sim.assign, n, TYPES) : null;
      const res = planSet(slots, sim, { avoid, maxUses: plan.maxSituationUses, group: { cap, uses: groupUses(g, n, sim.assign, TYPES) }, typeUsed });
      assert.equal(res.filter((p) => !p.situation).length, 0, `de-${n} thiếu mã`);
      for (const p of res) sim.assign[p.id] = p.situation.id;
      const errs = situationErrors(res.map((p) => p.id), { assign: sim.assign, situations: sim.situations, avoid, avoidSince: plan.avoidSince, maxUses: plan.maxSituationUses, exceptions: plan.situationExceptions, group: groupFor(g, cap, sim.assign, TYPES), distinct: { since: plan.distinctTypeSince, typeOf: (x) => TYPES[Number(x.split('-q')[1]) - 1] } });
      assert.deepEqual(errs, [], `de-${n}`);
      assert.deepEqual(planAhead(sim, { from: n + 1, to: 30 }), [], `planAhead sau de-${n}`);
    }
    const ids = Object.keys(sim.assign).filter((k) => g.includes(Number(/^d(\d+)-/.exec(k)[1])));
    const by = new Map();
    for (const id of ids) by.set(sim.assign[id], [...(by.get(sim.assign[id]) || []), id]);
    for (const [code, xs] of by) {
      assert.ok(xs.length <= cap, `${code} ${xs.length} > ${cap}`);
      const tys = xs.map((x) => TYPES[Number(x.split('-q')[1]) - 1]);
      assert.equal(new Set(tys).size, tys.length, `${code} cùng dạng: ${xs.join(', ')}`);
    }
  }
});

test('AC-11-26: start-batch chạy thật ghi đủ phiếu/gói mọi bộ + batch.json; nhóm 1 hoặc 6 bộ, bộ đã có → lỗi', () => {
  const tmp = tmpRoot();
  bad(tmp, ['start-batch', `${NEW}-${NEW}`], /2–5 bộ/);
  bad(tmp, ['start-batch', `${NEW}-${NEW + 5}`], /2–5 bộ/);
  bad(tmp, ['start-batch', `${NEW - 1}-${NEW + 1}`], /đã có de-<n>\.json/);
  const out = ok(tmp, ['start-batch', `${NEW}-${NEW + 2}`]);
  assert.match(out, /cap 2 \(classSize 190\)/);
  assert.deepEqual(rd(join(tmp, `tools/work/batch-${NEW}-${NEW + 2}/batch.json`)), { sets: [NEW, NEW + 1, NEW + 2], cap: 2, classSize: 190 });
  const t = rd(join(tmp, 'src/content/mock-sets/_topics.json'));
  for (const n of [NEW, NEW + 1, NEW + 2]) {
    for (const f of ['plan.md', 'answers.json', 'pack-p1.md', 'pack-p2.md', 'pack-p3.md']) assert.ok(existsSync(join(tmp, `tools/work/de-${n}/${f}`)), `de-${n}/${f}`);
    assert.equal(Object.keys(t.assign).filter((k) => k.startsWith(`d${n}-`)).length, 80);
  }
  const g = groupFor([NEW, NEW + 1, NEW + 2], 2, t.assign, TYPES);
  assert.deepEqual(situationErrors(g.ids, { assign: t.assign, situations: t.situations, group: g }).filter((e) => /trong nhóm/.test(e)), []);
  for (const n of [NEW, NEW + 1, NEW + 2]) assert.doesNotMatch(ok(tmp, ['next', n]), /start-batch/);
  bad(tmp, ['start-batch', `${NEW}-${NEW + 2}`], /đã có thư mục|đã có/);
});

test('AC-11-26: lỗi ở bộ thứ 2 (cạn mã sau bộ đầu) hoặc kế hoạch vi phạm luật mã → hoàn tác: _topics.json như trước, không còn tools/work/de-<n>/, không batch.json', () => {
  const tmp = tmpRoot();
  const tp = join(tmp, 'src/content/mock-sets/_topics.json');
  const before = readFileSync(tp, 'utf8');
  const clean = () => {
    assert.equal(readFileSync(tp, 'utf8'), before);
    for (const n of [NEW, NEW + 1]) assert.ok(!existsSync(join(tmp, `tools/work/de-${n}`)), `còn de-${n}/`);
    assert.ok(!existsSync(join(tmp, `tools/work/batch-${NEW}-${NEW + 1}`, 'batch.json')));
  };
  // bộ đầu lập được, bộ thứ 2 cạn mã: chỉ để lại đúng các mã bộ đầu nhận ở lần chạy thử (không phụ thuộc cỡ gói)
  const pp = join(tmp, 'src/content/mock-sets/_plan.json');
  const plan = rd(pp);
  run(tmp, ['start-batch', `${NEW}-${NEW + 1}`]);
  const keep = new Set(Object.entries(rd(tp).assign || {}).filter(([k]) => k.startsWith(`d${NEW}-`)).map(([, v]) => v));
  assert.ok(keep.size > 0, 'lần chạy thử không lập được bộ đầu');
  rmSync(join(tmp, 'tools/work'), { recursive: true, force: true });
  // cạn mã thật: bỏ khỏi bản sao các mã chưa bộ nào dùng (vd lớp mới since 27) trừ keep, còn mã đã dùng thì đưa vào avoid
  const t0 = JSON.parse(before);
  const used = new Set(Object.values(t0.assign || {}));
  const drained = `${JSON.stringify({ ...t0, situations: t0.situations.filter((s) => keep.has(s.id) || used.has(s.id)) }, null, 2)}\n`;
  writeFileSync(tp, drained);
  writeFileSync(pp, JSON.stringify({ ...plan, avoidSituations: rd(tp).situations.map((s) => s.id).filter((id) => !keep.has(id)), avoidSince: {} }, null, 2));
  const hit = bad(tmp, ['start-batch', `${NEW}-${NEW + 1}`], /đã hoàn tác/);
  assert.match(hit, new RegExp(`start ${NEW + 1}:`));
  assert.equal(readFileSync(tp, 'utf8'), drained);
  for (const n of [NEW, NEW + 1]) assert.ok(!existsSync(join(tmp, `tools/work/de-${n}`)), `còn de-${n}/`);
  assert.ok(!existsSync(join(tmp, `tools/work/batch-${NEW}-${NEW + 1}`, 'batch.json')));
  writeFileSync(tp, before);
  writeFileSync(pp, JSON.stringify(plan, null, 2));
  // danh mục chỉ còn mã tránh → luật mã lỗi → hoàn tác (tắt distinctTypeSince để lỗi là luật mã tránh, không phải cạn mã khác dạng)
  writeFileSync(pp, JSON.stringify({ ...plan, avoidSituations: rd(tp).situations.map((s) => s.id), avoidSince: {}, distinctTypeSince: undefined }, null, 2));
  const out = bad(tmp, ['start-batch', `${NEW}-${NEW + 1}`], /đã hoàn tác/);
  assert.match(out, /avoidSituations|luật mã/);
  clean();
});

test('AC-11-26: situationErrors bắt vượt cap và cùng mã cùng dạng; bộ đã land vẫn được đếm ở check', () => {
  const assign = { 'd40-q01': 'x', 'd41-q02': 'x', 'd42-q03': 'x', 'd40-q60': 'y', 'd41-q60': 'y' };
  const situations = [{ id: 'x' }, { id: 'y' }];
  const typeOf = (id) => (Number(id.split('-q')[1]) >= 60 ? 'B' : `A${id.split('-q')[1]}`);
  const g = { cap: 2, ids: Object.keys(assign), typeOf };
  const e = situationErrors(Object.keys(assign), { assign, situations, group: g });
  assert.equal(e.filter((x) => /3 lần trong nhóm \(> 2\)/.test(x)).length, 3);
  assert.equal(e.filter((x) => /cùng dạng/.test(x)).length, 2);
  assert.deepEqual(situationErrors(['d40-q01'], { assign, situations }), []);
  // check: nhóm giả 19–20 cap 1, Đề 19 đã land; đổi mã một câu Đề 20 sang mã của Đề 19 (khác dạng) → lỗi nhóm
  const tmp = tmpRoot();
  const tp = join(tmp, 'src/content/mock-sets/_topics.json');
  const t = rd(tp);
  const d20 = new Set(Object.entries(t.assign).filter(([k]) => k.startsWith('d20-')).map(([, v]) => v));
  const [src] = Object.entries(t.assign).filter(([k, v]) => k.startsWith('d19-') && !d20.has(v) && Object.values(t.assign).filter((x) => x === v).length < 8);
  assert.ok(src, 'không có mã Đề 19 để thử');
  const ty = (id) => TYPES[Number(id.split('-q')[1]) - 1];
  const dst = Object.keys(t.assign).find((k) => k.startsWith('d20-') && ty(k) !== ty(src[0]));
  t.assign[dst] = src[1];
  writeFileSync(tp, `${JSON.stringify(t, null, 2)}\n`);
  const plain = run(tmp, ['check', 20]).out;
  assert.doesNotMatch(plain, /trong nhóm/);
  writeBatch(tmp, [19, 20], 1);
  writeFileSync(join(W(tmp, 19), 'landed.txt'), 'x');
  assert.match(run(tmp, ['check', 20]).out, new RegExp(`${dst}: mã tình huống "${src[1]}" dùng 2 lần trong nhóm \\(> 1\\)`));
});

// ---- AC-11-27 ----
const oldShards = (dir, sfx = '') => readdirSync(dir).filter((f) => new RegExp(`^frames-old${sfx}-s\\d+\\.md$`).test(f)).map((f) => readFileSync(join(dir, f), 'utf8'));
const idsIn = (txt) => new Set([...txt.matchAll(/^- (?:\[[^\]]+\] )?([a-z0-9]+-q\d+): /gm)].map((m) => m[1]));
const emptyOuts = (dir, out) => { for (const m of out.matchAll(/ghi (tools\/work\/batch-[\d-]+\/(frames[^ ]*?\.json))/g)) writeFileSync(join(dir, m[2]), '[]'); };

test('AC-11-27: giả Đề 19–20 là một nhóm — 0 cặp đã biết lọt, mảnh câu cũ không có câu 19/20, mục chung mã đúng tập từ assign, ngưỡng mảnh', () => {
  const tmp = tmpRoot();
  fixGroup(tmp, [19, 20], 3);
  const dir = writeBatch(tmp, [19, 20], 3);
  const out = ok(tmp, ['frames-batch', '19-20']);
  assert.match(out, /T = Đề 19, 20/);
  const nw = readFileSync(join(dir, 'frames-new.md'), 'utf8');
  const shards = oldShards(dir);
  assert.ok(shards.length >= 1);
  const max = Math.max(40000, 100000 - nw.length);
  assert.match(out, new RegExp(`ngưỡng ${max}`));
  const sets = shards.map(idsIn);
  const newIds = idsIn(nw.split('# Cặp chung mã')[0]);
  assert.equal(newIds.size, 160);
  for (const s of sets) for (const id of s) assert.ok(!/^d(19|20)-/.test(id), `${id} trong mảnh câu cũ`);
  const pairs = rd(join(root, 'scripts/lib/frame-pairs.json')).filter((p) => /^d(19|20)-/.test(p.id) || /^d(19|20)-/.test(p.old));
  assert.ok(pairs.length > 10);
  for (const p of pairs) {
    const other = /^d(19|20)-/.test(p.id) ? p.old : p.id;
    if (/^d(19|20)-/.test(other)) assert.ok(newIds.has(other), `${p.id}~${p.old}`);
    else assert.equal(sets.filter((s) => s.has(other)).length, 1, `${p.id}~${p.old}: ${other}`);
  }
  const t = rd(join(tmp, 'src/content/mock-sets/_topics.json'));
  const want = sharedPairs(t.assign, [19, 20], [19, 20]).map(([a, b]) => `${a} ↔ ${b}`).sort();
  const got = [...nw.split('# Cặp chung mã')[1].matchAll(/^- (d\d+-q\d+ ↔ d\d+-q\d+) /gm)].map((m) => m[1]).sort();
  assert.deepEqual(got, want);
  // phân về bộ: cặp trong nhóm vào bộ số lớn hơn (đổi chiều), cặp với câu cũ vào bộ của câu mới
  writeFileSync(join(dir, 'frames-in.json'), JSON.stringify([{ id: 'd19-q05', old: 'd20-q07', why: 'cùng khung' }]));
  shards.forEach((_, i) => writeFileSync(join(dir, `frames-s${i + 1}.json`), JSON.stringify(i ? [] : [{ id: 'd19-q10', old: 'd3-q10', why: 'cùng khung' }])));
  assert.match(ok(tmp, ['frames-batch', '19-20']), /phân 2 cặp về de-19 1, de-20 1; trùng chéo trong nhóm 1 cặp/);
  assert.deepEqual(rd(join(tmp, 'tools/work/de-20/frames.json')), [{ id: 'd20-q07', old: 'd19-q05', why: 'cùng khung' }]);
  assert.deepEqual(rd(join(tmp, 'tools/work/de-19/frames.json')), [{ id: 'd19-q10', old: 'd3-q10', why: 'cùng khung' }]);
  for (const n of [19, 20]) assert.ok(existsSync(join(tmp, `tools/work/de-${n}/group-frames.txt`)));
  assert.match(ok(tmp, ['frames-batch', '19-20']), /không còn bộ nào/);
  assert.deepEqual(distributeFrames([{ id: 'd26-q01', old: 'd23-q02', why: 'w' }, { id: 'd23-q03', old: 'd22-q04', why: 'w' }], [25, 26]), { 25: [], 26: [{ id: 'd26-q01', old: 'd23-q02', why: 'w' }] });
});

test('AC-11-27: hạ nhóm — giả nhóm 18–20, lượt 1 --active 18-19 (Đề 20 chưa merge), lượt 2 --active 20-20: hợp hai lượt 0 cặp lọt; luật T và từ chối', () => {
  const tmp = tmpRoot();
  fixGroup(tmp, [18, 19, 20], 3);
  const dir = writeBatch(tmp, [18, 19, 20], 3);
  const d20 = join(tmp, 'src/content/mock-sets/de-20.json');
  renameSync(d20, `${d20}.off`);
  bad(tmp, ['frames-batch', '18-20'], /chưa merge: 20/);
  bad(tmp, ['frames-batch', '18-20', '--active', '19-20'], /nhỏ hơn 19 chưa có lượt nhóm: 18/);
  const o1 = ok(tmp, ['frames-batch', '18-20', '--active', '18-19']);
  assert.match(o1, /T = Đề 18, 19/);
  const pass = [];
  const grab = (sfx, T) => {
    const nw = readFileSync(join(dir, `frames-new${sfx}.md`), 'utf8');
    pass.push({ T, nw: idsIn(nw.split('# Cặp chung mã')[0]), shared: nw.split('# Cặp chung mã')[1], old: oldShards(dir, sfx).map(idsIn) });
  };
  grab('-18-19', [18, 19]);
  for (const s of pass[0].old) for (const id of s) assert.ok(!/^d(18|19|20)-/.test(id), `${id} trong mảnh lượt 1`);
  emptyOuts(dir, o1);
  assert.match(ok(tmp, ['frames-batch', '18-20', '--active', '18-19']), /de-18 0, de-19 0/);
  renameSync(`${d20}.off`, d20);
  // bộ trong x..y đã có lượt không thuộc T: --active 19-20 khi 19 đã qua lượt → T = {20}
  const o2 = ok(tmp, ['frames-batch', '18-20', '--active', '19-20']);
  assert.match(o2, /T = Đề 20;/);
  grab('-19-20', [20]);
  for (const s of pass[1].old) for (const id of s) assert.ok(!/^d20-/.test(id));
  assert.ok(pass[1].old.some((s) => [...s].some((id) => id.startsWith('d18-'))), 'lượt 2 phải so với câu Đề 18');
  const pairs = rd(join(root, 'scripts/lib/frame-pairs.json')).filter((p) => /^d(18|19|20)-/.test(p.id));
  assert.ok(pairs.length > 10);
  for (const p of pairs) {
    const covered = pass.some(({ T, nw, old, shared }) => {
      const a = [p.id, p.old].find((x) => T.includes(Number(/^d(\d+)-/.exec(x)?.[1])));
      if (!a) return false;
      const b = a === p.id ? p.old : p.id;
      return nw.has(b) || old.filter((s) => s.has(b)).length === 1 || shared.includes(`${b} ↔`) || shared.includes(`↔ ${b}`);
    });
    assert.ok(covered, `${p.id}~${p.old} lọt`);
  }
});

test('AC-11-27: --active hẹp — bộ cùng nhóm tạm dừng (đã merge, chưa qua lượt) không vào mảnh câu cũ', () => {
  const tmp = tmpRoot();
  fixGroup(tmp, [19, 20], 3);
  const dir = writeBatch(tmp, [19, 20], 3);
  assert.match(ok(tmp, ['frames-batch', '19-20', '--active', '19-19']), /T = Đề 19;/);
  const ids = oldShards(dir, '-19-19').map(idsIn);
  assert.ok(ids.length && ids.every((x) => ![...x].some((id) => /^d(19|20)-/.test(id))));
});

test('AC-11-27: bộ trong nhóm chưa có lượt nhóm thì next không cho review ("Chờ lượt kiểm khung nhóm")', () => {
  const tmp = tmpRoot();
  dropReviews(tmp, [19, 20]);
  const before = ok(tmp, ['next', 20]);
  assert.match(before, /Kiểm khung cả bộ/);
  writeBatch(tmp, [19, 20], 3);
  const o = ok(tmp, ['next', 20]);
  assert.match(o, /^Chờ lượt kiểm khung nhóm \(batch-19-20\)/);
  assert.doesNotMatch(o, /reviewer/);
});

// ---- AC-11-28 ----
test('AC-11-28: record của bộ trong nhóm chưa land ghi staged, không đổi docs/content-review/', () => {
  const tmp = tmpRoot();
  writeBatch(tmp, [98, 99], 1);
  const w = W(tmp, 99);
  writeFileSync(join(w, 'review-r1.json'), JSON.stringify({ items: [{ itemId: 'd99-q01', hash: 'h', kind: 'question' }, { itemId: 'd99-q02', hash: 'g', kind: 'prepass' }] }));
  const r = (x) => [{ itemId: 'd99-q01', hash: 'h', reviewer: `reviewer-${x}`, result: 'pass', notes: '', date: 'x' }, { itemId: 'd99-q02', hash: 'g', reviewer: `reviewer-${x}`, result: 'pass', notes: '', date: 'x' }];
  writeFileSync(join(w, 'r1-a.json'), JSON.stringify(r('a')));
  writeFileSync(join(w, 'r1-b.json'), JSON.stringify(r('b')));
  const before = tree(join(tmp, 'docs/content-review'), () => false);
  ok(tmp, ['record', 99, 1]);
  assert.deepEqual(tree(join(tmp, 'docs/content-review'), () => false), before);
  assert.deepEqual(rd(join(w, 'staged-reviewer-a.json')).map((x) => x.itemId), ['d99-q01']);
  assert.deepEqual(rd(join(w, 'staged-prepass-b.json')).map((x) => x.itemId), ['d99-q02']);
});

test('AC-11-28: land — thứ tự, fixer.json, chỉ mục lọc (không assign/cảnh/duyệt bộ sau), cây làm việc giữ đủ, test đỏ thì không in lệnh commit; review-apply --only', () => {
  const tmp = tmpRoot();
  const dir = writeBatch(tmp, [19, 20], 3);
  for (const f of REV) {
    const p = join(tmp, `docs/content-review/${f}.json`);
    const all = rd(p);
    for (const n of [19, 20]) writeFileSync(join(W(tmp, n), `staged-${f}.json`), JSON.stringify(all.filter((x) => x.itemId.startsWith(`d${n}-`))));
    writeFileSync(p, `${JSON.stringify(all.filter((x) => !/^d(19|20)-/.test(x.itemId)), null, 2)}\n`);
  }
  writeFileSync(join(tmp, '.gitignore'), 'tools/work/\nnode_modules/\n');
  const git = (...a) => execFileSync('git', a, { cwd: tmp, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
  git('init', '-q');
  git('add', '-A');
  git('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'base');
  assert.match(ok(tmp, ['next', 20]), /^Chữ xong \(nhóm batch-19-20\)/);
  // land chạy review-apply --only de-19: không đổi byte nào của file bộ khác, câu luyện, chat (src/content trừ de-19.json)
  const skip = (p) => p.endsWith('/de-19.json');
  // lệnh test trên cây chỉ mục: đọc de-19.json + mọi file duyệt (JSON) và đỏ khi usage.md hỏng (có dấu HỎNG)
  const verify = { SET_PIPE_VERIFY: `node -e "const f=require('fs');JSON.parse(f.readFileSync('src/content/mock-sets/de-19.json','utf8'));for(const x of ['reviewer-a','reviewer-b','prepass-a','prepass-b'])JSON.parse(f.readFileSync('docs/content-review/'+x+'.json','utf8'));process.exit(f.readFileSync('docs/content-review/usage.md','utf8').includes('HỎNG')?1:0)"` };
  bad(tmp, ['land', 20], /theo thứ tự: Đề 19 chưa land/, verify);
  writeFileSync(join(dir, 'fixer.json'), '{"set":20,"step":"x"}');
  bad(tmp, ['land', 19], /fixer\.json/, verify);
  rmSync(join(dir, 'fixer.json'));
  // chỉ mục hỏng (usage.md đưa vào chỉ mục có dấu hỏng) → test đỏ, không in lệnh commit
  const usage = join(tmp, 'docs/content-review/usage.md');
  const good = readFileSync(usage, 'utf8');
  writeFileSync(usage, `${good}\nHỎNG\n`);
  const red = bad(tmp, ['land', 19], /test trên chỉ mục đỏ/, verify);
  assert.doesNotMatch(red, /git commit/);
  writeFileSync(usage, good);
  const snap = tree(join(tmp, 'src/content'), skip);
  const green = ok(tmp, ['land', 19], verify);
  assert.match(green, /✓ test trên chỉ mục xanh\. Commit: git commit -m "BL-18: Đề 19/);
  assert.ok(existsSync(join(tmp, 'tools/work/de-19/landed.txt')));
  assert.deepEqual(tree(join(tmp, 'src/content'), skip), snap);
  assert.ok(!existsSync(join(tmp, 'tools/work/de-19/staged-reviewer-a.json')));
  const idx = (p) => git('show', `:${p}`);
  const ti = JSON.parse(idx('src/content/mock-sets/_topics.json'));
  assert.ok(Object.keys(ti.assign).some((k) => k.startsWith('d19-')));
  assert.ok(!Object.keys(ti.assign).some((k) => k.startsWith('d20-')), 'chỉ mục còn assign Đề 20');
  assert.doesNotMatch(idx('scripts/art-prompts.mjs'), /^ {2}"d20-/m);
  assert.match(idx('scripts/art-prompts.mjs'), /^ {2}"d19-/m);
  for (const f of REV) {
    const rows = JSON.parse(idx(`docs/content-review/${f}.json`));
    assert.ok(!rows.some((x) => x.itemId.startsWith('d20-')), `${f} có dòng Đề 20`);
    if (!f.startsWith('prepass') || rows.length) assert.ok(rows.some((x) => x.itemId.startsWith('d19-')), `${f} thiếu dòng Đề 19`);
  }
  // cây làm việc vẫn có assign/cảnh của Đề 20, dòng duyệt Đề 20 vẫn staged
  assert.ok(Object.keys(rd(join(tmp, 'src/content/mock-sets/_topics.json')).assign).some((k) => k.startsWith('d20-')));
  assert.match(readFileSync(join(tmp, 'scripts/art-prompts.mjs'), 'utf8'), /^ {2}"d20-/m);
  assert.ok(existsSync(join(tmp, 'tools/work/de-20/staged-reviewer-a.json')));
  assert.equal(git('worktree', 'list').trim().split('\n').length, 1);
  // land bộ kế khi lệnh commit của bộ trước chưa chạy (chỉ mục còn file) → từ chối, không gộp commit
  bad(tmp, ['land', 20], /chỉ mục git đang có thay đổi chưa commit/, verify);
  assert.ok(!existsSync(join(tmp, 'tools/work/de-20/landed.txt')));
  git('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'de-19');
  assert.match(ok(tmp, ['land', 20], verify), /Commit: git commit -m "BL-18: Đề 20/);
});

// ---- AC-11-29 ----
const prompts = (out) => out.split('\n').filter((l) => l.startsWith('  prompt:'));

test('AC-11-29: next-batch — chưa start → start-batch; thiếu mảnh → prompt ≤ k (+ "còn"); đủ mảnh → merge theo thứ tự; merge khi có fixer.json → từ chối', () => {
  const tmp = tmpRoot();
  assert.match(ok(tmp, ['next-batch', `${NEW}-${NEW + 1}`]), new RegExp(`start-batch ${NEW}-${NEW + 1}`));
  ok(tmp, ['start-batch', `${NEW}-${NEW + 1}`]);
  const six = ok(tmp, ['next-batch', `${NEW}-${NEW + 1}`]);
  assert.equal(prompts(six).length, 6);
  for (const k of [1, 2, 3]) assert.ok(prompts(six).some((p) => p.includes(`phần ${k} của Đề ${NEW + 1}`) && p.includes(`pack-p${k}.md`) && !p.includes('<k>')));
  const two = ok(tmp, ['next-batch', `${NEW}-${NEW + 1}`, '--agents', 2]);
  assert.equal(prompts(two).length, 2);
  assert.match(two, /còn 4 agent chờ \(giới hạn 2 agent/);
  // bộ sau đủ mảnh trước: không in merge của bộ sau khi bộ trước chưa merge
  for (const k of [1, 2, 3]) writeFileSync(join(tmp, `tools/work/de-${NEW + 1}/frag-p${k}.json`), '[]');
  const early = ok(tmp, ['next-batch', `${NEW}-${NEW + 1}`]);
  assert.doesNotMatch(early, new RegExp(`merge ${NEW + 1}`));
  assert.match(early, new RegExp(`\\[de-${NEW + 1}\\] đủ mảnh soạn; chờ merge Đề ${NEW} trước`));
  for (const k of [1, 2, 3]) writeFileSync(join(tmp, `tools/work/de-${NEW}/frag-p${k}.json`), '[]');
  const m = ok(tmp, ['next-batch', `${NEW}-${NEW + 1}`]);
  // merge theo thứ tự: in merge bộ đầu, bộ sau chờ bộ đầu merge
  assert.match(m, new RegExp(`\\[de-${NEW}\\] Chạy: node scripts/set-pipe\\.mjs merge ${NEW} `));
  assert.doesNotMatch(m, new RegExp(`merge ${NEW + 1} `));
  assert.match(m, new RegExp(`\\[de-${NEW + 1}\\] đủ mảnh soạn; chờ merge Đề ${NEW} trước`));
  writeFileSync(join(tmp, `tools/work/batch-${NEW}-${NEW + 1}/fixer.json`), JSON.stringify({ set: NEW + 1, step: 'x' }));
  bad(tmp, ['merge', NEW], /đang có agent sửa/);
  assert.ok(!existsSync(join(tmp, `src/content/mock-sets/de-${NEW}.json`)));
});

test('AC-11-29: next-batch — đủ merge → frames-batch; lượt nhóm xong → bước từng bộ; một agent sửa cả nhóm (fixer.json); xong chữ → land theo thứ tự', () => {
  const tmp = tmpRoot();
  fixGroup(tmp, [19, 20], 3);
  dropReviews(tmp, [19, 20]);
  const dir = writeBatch(tmp, [19, 20], 3);
  const f = ok(tmp, ['next-batch', '19-20']);
  assert.match(f, /Chạy: node scripts\/set-pipe\.mjs frames-batch 19-20 --agents 6 \(/);
  assert.match(ok(tmp, ['next-batch', '19-20', '--agents', 2]), /frames-batch 19-20 --agents 2 /);
  assert.equal(prompts(ok(tmp, ['frames-batch', '19-20', '--agents', 2])).length, 2);
  const fo = ok(tmp, ['frames-batch', '19-20']);
  emptyOuts(dir, fo);
  writeFileSync(join(dir, 'frames-in.json'), JSON.stringify([{ id: 'd19-q05', old: 'd20-q07', why: 'cùng khung' }, { id: 'd19-q10', old: 'd3-q10', why: 'cùng khung' }]));
  ok(tmp, ['frames-batch', '19-20']);
  const a = ok(tmp, ['next-batch', '19-20']);
  assert.doesNotMatch(a, /frames-batch|Chờ lượt/);
  assert.equal(prompts(a).filter((p) => /người soạn sửa|frames-fixed/.test(p)).length, 1, a);
  assert.match(a, /\[de-19\].*giao 1 người soạn/);
  assert.doesNotMatch(a, /\[de-20\].*giao 1 người soạn/);
  assert.deepEqual(rd(join(dir, 'fixer.json')).set, 19);
  const again = ok(tmp, ['next-batch', '19-20']);
  assert.deepEqual(prompts(again), prompts(a));
  // dòng đầu bước sửa đổi (agent đang sửa dở) → vẫn giữ fixer.json, không giao agent sửa thứ hai
  writeFileSync(join(dir, 'fixer.json'), JSON.stringify({ set: 19, step: 'dòng đầu cũ' }));
  const kept = ok(tmp, ['next-batch', '19-20']);
  assert.equal(rd(join(dir, 'fixer.json')).set, 19);
  assert.deepEqual(prompts(kept), prompts(a));
  // agent sửa dở của bộ ngoài --active được in lại (không kẹt), bộ active không có agent sửa thứ hai
  writeFileSync(join(dir, 'fixer.json'), JSON.stringify({ set: 20, step: 'x' }));
  const out20 = ok(tmp, ['next-batch', '19-20', '--active', '19-19']);
  assert.match(out20, /\[de-20\] \(ngoài --active: agent sửa dở/);
  assert.doesNotMatch(out20, /\[de-19\].*giao 1 người soạn/);
  assert.equal(prompts(out20).length, 1);
  writeFileSync(join(dir, 'fixer.json'), JSON.stringify({ set: 19, step: 'x' }));
  writeFileSync(join(tmp, 'tools/work/de-19/frames-fixed.md'), '- d19-q10: giữ\n');
  const b = ok(tmp, ['next-batch', '19-20']);
  assert.match(b, /\[de-20\].*giao 1 người soạn/);
  assert.equal(rd(join(dir, 'fixer.json')).set, 20);
  writeFileSync(join(tmp, 'tools/work/de-20/frames-fixed.md'), '- d20-q07: giữ\n');
  // xong chữ (dòng duyệt có sẵn trong bản sao) → land theo thứ tự: chỉ in land 19
  const t2 = tmpRoot();
  writeBatch(t2, [19, 20], 3);
  for (const n of [19, 20]) writeFileSync(join(W(t2, n), 'group-frames.txt'), 'x');
  const d = ok(t2, ['next-batch', '19-20']);
  assert.match(d, /land 19/);
  assert.doesNotMatch(d, /land 20/);
});

test('AC-11-29: hạ nhóm — --active chỉ giao bộ active + dòng "đã hạ nhóm", frames-batch --active không kẹt; x phải là bộ nhỏ nhất chưa land', () => {
  const tmp = tmpRoot();
  fixGroup(tmp, [18, 19, 20], 3);
  dropReviews(tmp, [18, 19, 20]);
  const dir = writeBatch(tmp, [18, 19, 20], 3);
  const d20 = join(tmp, 'src/content/mock-sets/de-20.json');
  renameSync(d20, `${d20}.off`);
  const a = ok(tmp, ['next-batch', '18-20', '--active', '18-19']);
  assert.match(a.split('\n')[0], /^Đang chạy 18–19 của nhóm 18–20 \(đã hạ nhóm: báo người dùng\)/);
  assert.doesNotMatch(a, /\[de-20\]/);
  assert.match(a, /frames-batch 18-20 --active 18-19/);
  bad(tmp, ['next-batch', '18-20', '--active', '19-20'], /bộ nhỏ nhất chưa land của nhóm \(18\)/);
  emptyOuts(dir, ok(tmp, ['frames-batch', '18-20', '--active', '18-19']));
  ok(tmp, ['frames-batch', '18-20', '--active', '18-19']);
  renameSync(`${d20}.off`, d20);
  writeFileSync(join(W(tmp, 18), 'landed.txt'), 'x');
  const b = ok(tmp, ['next-batch', '18-20', '--active', '19-20']);
  assert.match(b, /Đang chạy 19–20 của nhóm 18–20/);
  assert.doesNotMatch(b, /\[de-18\]/);
  assert.match(b, /frames-batch 18-20 --active 19-20/);
  assert.match(ok(tmp, ['frames-batch', '18-20', '--active', '19-20']), /T = Đề 20;/);
});

// ---- BL-18 sau Đề 26: luật khác dạng với bộ khác (distinctTypeSince) ----
test('BL-18: tái hiện Đề 21/26 — planner cũ gán lại mã Đề 21 cùng ô; planner mới (typeUsed) không ô nào cùng mã cùng dạng với bộ khác', async () => {
  const { typeUses } = await import('../scripts/lib/pipe.mjs');
  const t = rd(join(root, 'src/content/mock-sets/_topics.json'));
  const plan = rd(join(root, 'src/content/mock-sets/_plan.json'));
  assert.equal(plan.distinctTypeSince, 22);
  const { assign } = rd(join(root, 'tests/fixtures/assign-d26-bug.json'));
  const topics = { ...t, assign };
  const g = [22, 23, 24, 25, 26];
  const slots = TYPES.map((type, i) => ({ type, id: `d26-q${String(i + 1).padStart(2, '0')}` }));
  const avoid = plan.avoidSituations.filter((c) => (plan.avoidSince?.[c] ?? 0) <= 26);
  const opt = { avoid, maxUses: plan.maxSituationUses, group: { cap: 3, uses: groupUses(g, 26, assign, TYPES) } };
  const sameSlot21 = (res) => res.filter((p) => p.situation && assign[p.id.replace('d26-', 'd21-')] === p.situation.id).length;
  const before = planSet(slots, topics, opt);
  assert.ok(sameSlot21(before) >= 50, `planner cũ: ${sameSlot21(before)} ô trùng Đề 21`);
  const used = typeUses(assign, 26, TYPES);
  const after = planSet(slots, topics, { ...opt, typeUsed: used });
  assert.equal(after.filter((p) => !p.situation).length, 0);
  assert.equal(sameSlot21(after), 0);
  assert.deepEqual(after.filter((p) => used.get(p.situation.id)?.has(p.type)).map((p) => p.id), []);
  const next = { ...assign, ...Object.fromEntries(after.map((p) => [p.id, p.situation.id])) };
  const errs = situationErrors(after.map((p) => p.id), { assign: next, situations: t.situations, avoid, avoidSince: plan.avoidSince, maxUses: plan.maxSituationUses, exceptions: plan.situationExceptions, group: groupFor(g, 3, next, TYPES), distinct: { since: 22, typeOf: (x) => TYPES[Number(x.split('-q')[1]) - 1] } });
  assert.deepEqual(errs, []);
  // check báo lỗi khi cùng mã cùng dạng với bộ khác (bộ ≥ since), không báo cho bộ < since
  const bad = { ...next, 'd26-q01': assign['d21-q01'] };
  const e = situationErrors(['d26-q01'], { assign: bad, situations: t.situations, distinct: { since: 22, typeOf: (x) => TYPES[Number(x.split('-q')[1]) - 1] } });
  assert.match(e.join(), /đã dùng cùng dạng ở d21-q01 \(bộ khác\)/);
  assert.deepEqual(situationErrors(['d21-q01'], { assign: bad, situations: t.situations, distinct: { since: 22, typeOf: (x) => TYPES[Number(x.split('-q')[1]) - 1] } }), []);
});

test('BL-18: reassign-codes đổi mã ô cùng dạng với bộ khác (--same-type) → check hết lỗi; frames-batch T hẹp không dùng lại file lượt trước', () => {
  const tmp = tmpRoot();
  const tp = join(tmp, 'src/content/mock-sets/_topics.json');
  const t = rd(tp);
  const ty = (id) => TYPES[Number(id.split('-q')[1]) - 1];
  // ép một bộ ≥ 22 giả: đổi số bộ 20 → kiểm qua reassign trên chính 20 với distinctTypeSince = 20
  const pp = join(tmp, 'src/content/mock-sets/_plan.json');
  writeFileSync(pp, JSON.stringify({ ...rd(pp), distinctTypeSince: 20 }, null, 2));
  const n20 = Object.keys(t.assign).filter((k) => k.startsWith('d20-'));
  const before = n20.filter((k) => Object.entries(t.assign).some(([x, v]) => !x.startsWith('d20-') && v === t.assign[k] && ty(x) === ty(k)));
  assert.ok(before.length > 0, 'Đề 20 phải có ô cùng mã cùng dạng với bộ khác');
  assert.match(run(tmp, ['check', 20]).out, /\(bộ khác\)/);
  const dry = execFileSync('node', [join(tmp, 'scripts/reassign-codes.mjs'), '20', '--same-type'], { env: { ...process.env, SET_PIPE_ROOT: tmp }, encoding: 'utf8' });
  assert.match(dry, /chưa ghi/);
  assert.equal(readFileSync(tp, 'utf8'), `${JSON.stringify(t, null, 2)}\n`);
  execFileSync('node', [join(tmp, 'scripts/reassign-codes.mjs'), '20', '--same-type', '--write'], { env: { ...process.env, SET_PIPE_ROOT: tmp }, encoding: 'utf8' });
  const after = rd(tp).assign;
  assert.equal(Object.keys(after).filter((k) => k.startsWith('d20-') && after[k] !== t.assign[k]).length, before.length);
  assert.doesNotMatch(run(tmp, ['check', 20]).out, /\(bộ khác\)|trong nhóm|avoidSituations|lần dùng thứ/);
  // frames-batch: 19 đã qua lượt, không --active → T = {20}, file -20-20 (không đọc frames-in.json cũ)
  fixGroup(tmp, [19, 20], 3);
  const dir = writeBatch(tmp, [19, 20], 3);
  writeFileSync(join(dir, 'frames-in.json'), JSON.stringify([{ id: 'd19-q01', old: 'd3-q01', why: 'cũ' }]));
  writeFileSync(join(W(tmp, 19), 'group-frames.txt'), 'x');
  const o = ok(tmp, ['frames-batch', '19-20']);
  assert.match(o, /T = Đề 20;/);
  assert.match(o, /frames-in-20-20\.json/);
  assert.ok(existsSync(join(dir, 'frames-new-20-20.md')));
});

test('BL-18: cạn mã khác dạng — planSet vẫn chọn (xếp sau cùng) nên plan-set phải chặn; ngoại lệ theo id câu thì cho qua', () => {
  const sits = [{ id: 'a', topic: 't1' }, { id: 'b', topic: 't2' }];
  const slots = [{ id: 'd30-q01', type: 'X' }, { id: 'd30-q02', type: 'X' }];
  const typeUsed = new Map([['a', new Set(['X'])], ['b', new Set(['Y'])]]);
  const res = planSet(slots, { situations: sits, assign: {} }, { typeUsed });
  assert.equal(res[0].situation.id, 'b');
  assert.equal(res[1].situation.id, 'a');
  // plan-set thật: 80 mã, mỗi mã đã dùng ở mọi dạng (80 bộ giả xoay vòng) → cạn mã khác dạng → exit 1, không ghi.
  const tmp = tmpRoot();
  const tp = join(tmp, 'src/content/mock-sets/_topics.json');
  const t = rd(tp);
  const codes = t.situations.slice(0, 80).map((x) => ({ ...x, topic: `t-${x.id}` })); // mỗi mã một chủ đề: tránh trần ≤ 3 câu/chủ đề
  const assign = {};
  for (let k = 1; k <= 80; k++) for (let i = 0; i < 80; i++) assign[`d${k}-q${String(i + 1).padStart(2, '0')}`] = codes[(i + k) % 80].id;
  writeFileSync(tp, JSON.stringify({ ...t, topics: [...t.topics, ...codes.map((x) => ({ id: x.topic, name: x.topic }))], situations: codes, assign }, null, 2));
  const pp = join(tmp, 'src/content/mock-sets/_plan.json');
  writeFileSync(pp, JSON.stringify({ ...rd(pp), distinctTypeSince: 1, avoidSituations: [], situationExceptions: {} }, null, 2));
  let err = '';
  try { execFileSync('node', [join(tmp, 'scripts/plan-set.mjs'), '--set', 'de-81'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { err = String(e.stderr); }
  assert.match(err, /Cạn mã khác dạng cho 80 ô/);
  // ngoại lệ theo id câu cho mọi ô → qua
  writeFileSync(pp, JSON.stringify({ ...rd(pp), situationExceptions: Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`d81-q${String(i + 1).padStart(2, '0')}`, 'test: cạn mã khác dạng, ghi ngoại lệ'])) }, null, 2));
  execFileSync('node', [join(tmp, 'scripts/plan-set.mjs'), '--set', 'de-81'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
});
