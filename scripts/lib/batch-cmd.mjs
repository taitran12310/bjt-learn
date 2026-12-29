// SPEC-11 v9 (AC-11-26 … AC-11-29): chạy 2–5 bộ đề theo nhóm. Mọi trạng thái nằm trong file (tools/work/), chạy lại được sau khi ngắt.
//   start-batch <a>-<b>                            start lần lượt (plan-set --group), luật mã sau mỗi bộ, lỗi thì hoàn tác
//   frames-batch <a>-<b> [--active x-y] [--agents k] lượt kiểm khung chéo cả nhóm → phân frames.json về từng bộ của T
//   next-batch <a>-<b> [--agents k] [--active x-y]   bước kế tiếp cả nhóm: ≤ k prompt agent, ≤ 1 agent sửa (fixer.json)
//   land <n>                                       staged → file chung, review-apply --only, chỉ mục lọc, npm test trên chỉ mục
// Không đọc .env.
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync, mkdtempSync, mkdirSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { loadContent } from './load.mjs';
import { parseRange, batchCap, groupFor, slotTypes, situationErrors, sharedPairs, distributeFrames, framesErrors, frameCard, shardLines, filterTopics, filterScenes } from './pipe.mjs';
import * as S from '../../src/lib/schema.mjs';

export const BATCH_CMDS = ['start-batch', 'frames-batch', 'next-batch', 'land'];
const rd = (p) => JSON.parse(readFileSync(p, 'utf8'));
const work = (root, ...p) => join(root, 'tools', 'work', ...p);

/** Nhóm chứa bộ n: {sets, cap, classSize, dir, name} hoặc null. */
export function batchOf(root, n) {
  const w = work(root);
  if (!existsSync(w)) return null;
  for (const name of readdirSync(w).filter((f) => /^batch-\d+-\d+$/.test(f)).sort()) {
    const f = join(w, name, 'batch.json');
    if (!existsSync(f)) continue;
    const b = rd(f);
    if (b.sets?.includes(n)) return { ...b, dir: join(w, name), name };
  }
  return null;
}
export const isLanded = (root, n) => existsSync(work(root, `de-${n}`, 'landed.txt'));
const passed = (root, n) => existsSync(work(root, `de-${n}`, 'group-frames.txt'));
const types = () => slotTypes(S.QUESTION_TYPES, S.SET_FRAME, S.SET_BANDS);

export async function runBatch(root, argv) {
  const [cmd, arg] = argv;
  const flag = (f) => (argv.includes(f) ? argv[argv.indexOf(f) + 1] : undefined);
  const out = [];
  const fail = (msg) => { console.error(msg); process.exitCode = 1; };
  const pipe = (...a) => spawnSync('node', [join(root, 'scripts/set-pipe.mjs'), ...a.map(String)], { cwd: root, env: { ...process.env, SET_PIPE_ROOT: root }, encoding: 'utf8' });
  const topicsPath = join(root, 'src/content/mock-sets/_topics.json');
  const setPath = (n) => join(root, 'src/content/mock-sets', `de-${n}.json`);
  const readBatch = (sets) => { const d = work(root, `batch-${sets[0]}-${sets.at(-1)}`); return existsSync(join(d, 'batch.json')) ? { ...rd(join(d, 'batch.json')), dir: d, name: `batch-${sets[0]}-${sets.at(-1)}` } : null; };
  const activeOf = (b) => {
    if (!flag('--active')) return { act: b.sets.filter((m) => !isLanded(root, m)), narrowed: false };
    const act = parseRange(flag('--active'));
    if (!act || !act.every((m) => b.sets.includes(m))) return { err: `--active ${flag('--active')} phải là đoạn con của nhóm ${b.sets[0]}-${b.sets.at(-1)}` };
    return { act, narrowed: act[0] !== b.sets[0] || act.at(-1) !== b.sets.at(-1) };
  };

  if (cmd === 'start-batch') {
    // AC-11-26
    const sets = parseRange(arg);
    if (!sets || sets.length < 2 || sets.length > 5) return fail('✗ nhóm phải có 2–5 bộ: start-batch <a>-<b>');
    const have = readdirSync(join(root, 'src/content/mock-sets')).filter((f) => /^de-\d+\.json$/.test(f)).map((f) => Number(f.slice(3, -5)));
    const next = Math.max(0, ...have) + 1;
    if (sets.some((m) => have.includes(m))) return fail(`✗ bộ đã có de-<n>.json: ${sets.filter((m) => have.includes(m)).join(', ')}`);
    if (sets[0] !== next) return fail(`✗ a phải là bộ kế tiếp sau bộ lớn nhất đang có (${next})`);
    const used = sets.filter((m) => existsSync(work(root, `de-${m}`)) && readdirSync(work(root, `de-${m}`)).length);
    if (used.length) return fail(`✗ bộ đã có thư mục tools/work/de-<n>/: ${used.join(', ')} — xoá thư mục đó và \`git checkout src/content/mock-sets/_topics.json\` rồi chạy lại`);
    const dir = work(root, `batch-${sets[0]}-${sets.at(-1)}`);
    if (existsSync(join(dir, 'batch.json'))) return fail(`✗ nhóm đã có ${dir}/batch.json`);
    const backup = readFileSync(topicsPath, 'utf8');
    const { cap, classSize } = batchCap(sets.length, JSON.parse(backup).situations || []);
    const created = [];
    const undo = (msg) => {
      writeFileSync(topicsPath, backup);
      for (const m of created) rmSync(work(root, `de-${m}`), { recursive: true, force: true });
      fail(`${msg}\n✗ đã hoàn tác: _topics.json như trước, xoá tools/work/de-{${created.join(',')}}/, không ghi batch.json`);
    };
    const planCfg = rd(join(root, 'src/content/mock-sets/_plan.json'));
    for (const m of sets) {
      created.push(m);
      const r = pipe('start', m, '--group', `${sets[0]}-${sets.at(-1)}`);
      if (r.status !== 0) return undo(`✗ start ${m}: ${`${r.stdout}${r.stderr}`.trim().split('\n').slice(-3).join(' | ')}`);
      out.push(r.stdout.trim());
      const t = JSON.parse(readFileSync(topicsPath, 'utf8'));
      const ids = Object.keys(t.assign || {}).filter((k) => k.startsWith(`d${m}-`));
      const errs = situationErrors(ids, { assign: t.assign, situations: t.situations, avoid: planCfg.avoidSituations ?? [], avoidSince: planCfg.avoidSince ?? {}, maxUses: planCfg.maxSituationUses ?? Infinity, exceptions: planCfg.situationExceptions ?? {}, group: groupFor(sets, cap, t.assign, types()), distinct: planCfg.distinctTypeSince ? { since: planCfg.distinctTypeSince, typeOf: (x) => types()[Number(x.split('-q')[1]) - 1] } : null });
      if (errs.length) return undo(`✗ kế hoạch de-${m} vi phạm luật mã (${errs.length}): ${errs.slice(0, 3).join(' | ')}`);
    }
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'batch.json'), `${JSON.stringify({ sets, cap, classSize }, null, 2)}\n`);
    out.push(`nhóm ${sets[0]}–${sets.at(-1)}: ${sets.length} bộ, cap ${cap} (classSize ${classSize}) → tools/work/batch-${sets[0]}-${sets.at(-1)}/batch.json`);
    return console.log(out.join('\n'));
  }

  if (cmd === 'frames-batch') {
    // AC-11-27
    const sets = parseRange(arg);
    const b = sets && readBatch(sets);
    if (!b) return fail(`✗ chưa có nhóm ${arg} (start-batch trước)`);
    const { act, err } = activeOf(b);
    if (err) return fail(`✗ ${err}`);
    const x = act[0];
    const behind = b.sets.filter((m) => m < x && !passed(root, m));
    if (behind.length) return fail(`✗ bộ nhỏ hơn ${x} chưa có lượt nhóm: ${behind.join(', ')} — --active phải bắt đầu từ bộ đó`);
    const T = act.filter((m) => !passed(root, m));
    if (!T.length) return console.log(`frames-batch: không còn bộ nào trong ${act[0]}–${act.at(-1)} cần lượt nhóm`);
    const unmerged = T.filter((m) => !existsSync(setPath(m)));
    if (unmerged.length) return fail(`✗ bộ trong tập lượt chưa merge: ${unmerged.join(', ')}`);
    for (const m of T) { const r = pipe('check', m); if (r.status !== 0) return fail(`✗ check ${m} chưa ✓ — sửa trước khi kiểm khung nhóm`); }
    const c = loadContent(root);
    // Tên file theo --active; không --active mà T hẹp hơn nhóm (vd soạn lại một bộ sau lượt đầu) thì theo T — không dùng lại kết quả lượt trước.
    const sfx = flag('--active') ? `-${act[0]}-${act.at(-1)}` : T.length !== b.sets.length ? `-${T[0]}-${T.at(-1)}` : '';
    const rel = (f) => `tools/work/${b.name}/${f}`;
    const tset = new Set(T.map((m) => `de-${m}`));
    const newQs = c.sets.filter((s) => tset.has(s.id)).flatMap((s) => s.questions);
    // Câu cũ = bộ ngoài nhóm + bộ cùng nhóm đã qua lượt (bộ cùng nhóm tạm dừng chưa qua lượt so với T ở lượt của nó, AC-11-27).
    const paused = new Set(b.sets.filter((m) => !T.includes(m) && !passed(root, m)).map((m) => `de-${m}`));
    const old = [...c.sets.filter((s) => !tset.has(s.id) && !paused.has(s.id)).flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)];
    const byId = new Map([...newQs, ...old].map((q) => [q.id, q]));
    const assign = c.scale.topics?.assign ?? {};
    const pairs = sharedPairs(assign, b.sets, T).filter(([p, q]) => byId.has(p) && byId.has(q));
    const newMd = [`# Câu mới nhóm ${b.sets[0]}–${b.sets.at(-1)} (lượt: Đề ${T.join(', ')})`, '',
      ...T.flatMap((m) => [`## Đề ${m}`, ...c.sets.find((s) => s.id === `de-${m}`).questions.map((q) => `- [${q.type}] ${frameCard(q)}`), '']),
      `# Cặp chung mã trong nhóm (${pairs.length} cặp — xem từng cặp, ghi cặp nào giữ/nghi vào file -pairs.md)`, '',
      ...pairs.flatMap(([p, q, code]) => [`- ${p} ↔ ${q} (\`${code}\`)`, `  - ${frameCard(byId.get(p))}`, `  - ${frameCard(byId.get(q))}`]), ''].join('\n');
    const max = Math.max(40000, 100000 - newMd.length);
    const tps = [...new Set(old.map((q) => q.type))];
    const shards = shardLines(tps.map((t) => ({ type: t, lines: old.filter((q) => q.type === t).map((q) => `- ${frameCard(q)}`) })), max);
    const oldNames = shards.map((_, i) => `frames-old${sfx}-s${i + 1}.md`);
    for (const f of readdirSync(b.dir)) if (new RegExp(`^frames-old${sfx}-s\\d+\\.md$`).test(f) && !oldNames.includes(f)) rmSync(join(b.dir, f));
    writeFileSync(join(b.dir, `frames-new${sfx}.md`), newMd);
    shards.forEach((txt, i) => writeFileSync(join(b.dir, oldNames[i]), [`# Câu cũ (bộ ngoài lượt + câu luyện) — mảnh ${i + 1}/${shards.length}`, '', txt, ''].join('\n')));
    const outs = [`frames-in${sfx}.json`, ...shards.map((_, i) => `frames${sfx}-s${i + 1}.json`)];
    const miss = outs.filter((o) => !existsSync(join(b.dir, o)));
    if (miss.length) {
      const k = Number(flag('--agents') ?? 6);
      const prompt = (o) => (o.startsWith('frames-in')
        ? `  prompt: "Bạn là người kiểm trùng khung nhóm ${b.sets[0]}–${b.sets.at(-1)}. Repo: ${root}. Làm đúng docs/pipeline/frame-check-brief.md (mục Lượt nhóm, file câu mới) với ${rel(`frames-new${sfx}.md`)}: so các câu mới với NHAU và xem mọi cặp chung mã; ghi ${rel(o)} và ${rel(o.replace('.json', '-pairs.md'))}."`
        : `  prompt: "Bạn là người kiểm trùng khung nhóm ${b.sets[0]}–${b.sets.at(-1)}. Repo: ${root}. Làm đúng docs/pipeline/frame-check-brief.md (mục Lượt nhóm, mảnh câu cũ) với ${rel(`frames-new${sfx}.md`)} và ${rel(oldNames[Number(/-s(\d+)\.json$/.exec(o)[1]) - 1])}; ghi ${rel(o)}."`);
      out.push(`frames-batch: T = Đề ${T.join(', ')}; ${newQs.length} câu mới, ${pairs.length} cặp chung mã, ${old.length} câu cũ, ${shards.length} mảnh (${shards.map((s) => s.length).join('/')} ký tự; ngưỡng ${max}).`,
        `Giao ${Math.min(k, miss.length)} agent kiểm khung (Opus, agent riêng, song song):`, ...miss.slice(0, k).map(prompt));
      if (miss.length > k) out.push(`còn ${miss.length - k} agent chờ (chạy lại frames-batch khi có agent xong)`);
      return console.log(out.join('\n'));
    }
    const newIds = new Set(newQs.map((q) => q.id));
    const oldIds = new Set(old.map((q) => q.id));
    const rows = [];
    for (const o of outs) {
      let v;
      try { v = JSON.parse(readFileSync(join(b.dir, o), 'utf8')); } catch (e) { v = { bad: e.message }; }
      const fe = framesErrors(v, newIds, oldIds);
      if (fe.length) return fail(`✗ ${rel(o)} sai định dạng — xoá file và giao lại agent:\n${fe.slice(0, 4).map((e) => `  ${e}`).join('\n')}`);
      rows.push(...v);
    }
    const dist = distributeFrames(rows, T);
    for (const m of T) {
      writeFileSync(work(root, `de-${m}`, 'frames.json'), `${JSON.stringify(dist[m], null, 2)}\n`);
      writeFileSync(work(root, `de-${m}`, 'group-frames.txt'), `${new Date().toISOString()} ${b.name}${sfx}\n`);
    }
    const inGroup = rows.filter((r) => b.sets.includes(Number(/^d(\d+)-/.exec(r.old)?.[1]))).length;
    return console.log(`frames-batch: phân ${rows.length} cặp về ${T.map((m) => `de-${m} ${dist[m].length}`).join(', ')}; trùng chéo trong nhóm ${inGroup} cặp. Tiếp: next-batch.`);
  }

  if (cmd === 'next-batch') {
    // AC-11-29
    const sets = parseRange(arg);
    if (!sets) return fail('✗ next-batch <a>-<b>');
    const b = readBatch(sets);
    if (!b) return console.log(`Chạy: node scripts/set-pipe.mjs start-batch ${arg}`);
    const k = Number(flag('--agents') ?? 6);
    const first = b.sets.find((m) => !isLanded(root, m));
    if (first === undefined) return console.log(`Cả nhóm ${arg} đã land. Tiếp: giai đoạn hình từng bộ (next <n>).`);
    const { act, narrowed, err } = activeOf(b);
    if (err) return fail(`✗ ${err}`);
    if (act[0] !== first) return fail(`✗ --active phải bắt đầu từ bộ nhỏ nhất chưa land của nhóm (${first})`);
    if (narrowed) out.push(`Đang chạy ${act[0]}–${act.at(-1)} của nhóm ${b.sets[0]}–${b.sets.at(-1)} (đã hạ nhóm: báo người dùng)`);
    const step = (m) => {
      const L = pipe('next', m).stdout.trim().split('\n');
      const head = L[0] ?? '';
      const prompts = L.filter((l) => l.startsWith('  prompt:'));
      let kind = 'info';
      let agents = [];
      if (/^Giao người soạn/.test(head)) { kind = 'agent'; const parts = (/phần ([\d, ]+):/.exec(head)?.[1] ?? '').split(',').map((x) => x.trim()).filter(Boolean); agents = parts.map((p) => prompts[0].replaceAll('<k>', p)); }
      else if (/^Giao reviewer/.test(head)) { kind = 'agent'; agents = [...head.matchAll(/reviewer-([ab])/g)].map((x) => prompts[0].replaceAll('<x>', x[1])); }
      else if (/giao 1 người soạn/.test(head)) { kind = 'fixer'; agents = prompts; }
      else if (/agent kiểm khung/.test(head) && prompts.length) { kind = 'agent'; agents = prompts; }
      else if (/^Chờ lượt kiểm khung nhóm/.test(head)) kind = 'wait';
      else if (/^Chữ xong \(nhóm/.test(head)) kind = 'done';
      else if (/^Chạy: .*merge /.test(head)) kind = 'merge';
      else if (/^Chạy:/.test(head)) kind = 'cmd';
      return { m, head, lines: L, kind, agents };
    };
    const st = new Map(act.map((m) => [m, step(m)]));
    // Agent sửa: tối đa 1 trong cả nhóm (fixer.json). Chỉ xoá khi bước kế tiếp của bộ đó không còn là bước sửa
    // (dòng đầu đổi khi agent đang sửa xong từng câu — vẫn giữ); còn là bước sửa thì in lại prompt sửa của bộ đó,
    // kể cả khi bộ đó nằm ngoài --active (agent sửa dở trước lúc hạ nhóm), để không kẹt.
    const fx = join(b.dir, 'fixer.json');
    let fixer = existsSync(fx) ? rd(fx) : null;
    const given = [];
    let left = 0;
    let budget = k;
    if (fixer) {
      const s = st.get(fixer.set) ?? step(fixer.set);
      if (s.kind !== 'fixer') { rmSync(fx); fixer = null; }
      else if (!st.has(fixer.set)) {
        given.push(`[de-${fixer.set}] (ngoài --active: agent sửa dở, giao lại cho xong trước) ${s.head}`, ...s.agents.slice(0, 1));
        budget -= 1;
      }
    }
    const cmds = [];
    const U = act.filter((m) => !passed(root, m));
    const merged = (m) => existsSync(setPath(m));
    for (const m of act) {
      const s = st.get(m);
      // merge lần lượt: merge Đề m cần khối cảnh của bộ trước (insertScenes) → chỉ in khi mọi bộ nhỏ hơn của nhóm đã merge.
      if (s.kind === 'merge') {
        const wait = b.sets.filter((x) => x < m && !merged(x));
        cmds.push(wait.length ? `[de-${m}] đủ mảnh soạn; chờ merge Đề ${wait.join(', ')} trước (merge lần lượt)` : `[de-${m}] ${s.head}`);
      } else if (s.kind === 'cmd') cmds.push(`[de-${m}] ${s.head}`);
      else if (s.kind === 'info') cmds.push(...s.lines.map((l, i) => (i ? l : `[de-${m}] ${l}`)));
    }
    if (U.some((m) => st.get(m).kind === 'wait') && !U.every((m) => st.get(m).kind === 'wait')) cmds.push(`Chờ merge Đề ${U.filter((m) => st.get(m).kind !== 'wait').join(', ')} trước lượt kiểm khung nhóm`);
    for (const m of act) {
      const s = st.get(m);
      if (s.kind === 'fixer') {
        if (fixer && fixer.set !== m) { left += 1; continue; }
        if (budget < 1) { left += 1; continue; }
        if (!fixer) { fixer = { set: m, step: s.head }; writeFileSync(fx, `${JSON.stringify(fixer)}\n`); }
        given.push(`[de-${m}] ${s.head}`, ...s.agents.slice(0, 1));
        budget -= 1;
        continue;
      }
      if (s.kind !== 'agent') continue;
      const take = Math.min(3, budget, s.agents.length);
      if (take) given.push(`[de-${m}] ${s.head}`, ...s.agents.slice(0, take));
      budget -= take;
      left += s.agents.length - take;
    }
    // land lần lượt: chỉ bộ nhỏ nhất chưa land; không in lệnh land khi agent sửa đang chạy (land sẽ từ chối).
    if (st.get(first)?.kind === 'done') {
      cmds.push(fixer ? `[de-${first}] Chữ xong: chờ agent sửa (Đề ${fixer.set}) xong rồi land ${first}` : `[de-${first}] Chữ xong: thêm dòng docs/content-review/README.md (| de-${first} |) + usage.md rồi chạy: node scripts/set-pipe.mjs land ${first}`);
    }
    // Lượt kiểm khung nhóm: frames-batch in prompt agent theo phần giới hạn k còn lại.
    if (U.length && U.every((m) => st.get(m).kind === 'wait')) cmds.push(`Chạy: node scripts/set-pipe.mjs frames-batch ${b.sets[0]}-${b.sets.at(-1)}${flag('--active') ? ` --active ${act[0]}-${act.at(-1)}` : ''} --agents ${Math.max(1, budget)} (in prompt agent kiểm khung nhóm; chạy lại sau khi agent xong để phân về từng bộ)`);
    out.push(...cmds, ...given);
    if (left) out.push(`còn ${left} agent chờ (giới hạn ${k} agent; chạy lại next-batch khi có agent xong)`);
    if (!cmds.length && !given.length) out.push('Đang chờ agent đã giao (chưa có file kết quả). Chạy lại next-batch khi agent xong.');
    return console.log(out.join('\n'));
  }

  if (cmd === 'land') {
    // AC-11-28
    const n = Number(arg);
    const b = batchOf(root, n);
    if (!b) return fail(`✗ de-${n} không thuộc nhóm nào`);
    if (existsSync(join(b.dir, 'fixer.json'))) return fail(`✗ đang có agent sửa (tools/work/${b.name}/fixer.json): chờ xong rồi land`);
    const before = b.sets.filter((m) => m < n && !isLanded(root, m));
    if (before.length) return fail(`✗ land theo thứ tự: Đề ${before.join(', ')} chưa land`);
    const git = (a, o = {}) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...o });
    // Một commit mỗi bộ: bộ trước đã land phải đã commit (HEAD có de-m.json), và land lần đầu cần chỉ mục sạch.
    const uncommitted = b.sets.filter((m) => m < n && spawnSync('git', ['cat-file', '-e', `HEAD:src/content/mock-sets/de-${m}.json`], { cwd: root }).status !== 0);
    if (uncommitted.length) return fail(`✗ Đề ${uncommitted.join(', ')} đã land nhưng chưa commit: chạy lệnh commit land đã in (hoặc land lại bộ đó) trước`);
    if (!isLanded(root, n) && spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: root }).status !== 0) return fail('✗ chỉ mục git đang có thay đổi chưa commit: commit hoặc bỏ khỏi chỉ mục trước khi land');
    const W = work(root, `de-${n}`);
    const STAGED = ['reviewer-a.json', 'reviewer-b.json', 'prepass-a.json', 'prepass-b.json'];
    if (!isLanded(root, n)) {
      const head = pipe('next', n).stdout.trim().split('\n')[0] ?? '';
      if (!/^Chữ xong \(nhóm/.test(head)) return fail(`✗ de-${n} chưa xong chữ: ${head}`);
    }
    const readme = join(root, 'docs/content-review/README.md');
    if (!existsSync(readme) || !readFileSync(readme, 'utf8').includes(`| de-${n} |`)) return fail(`✗ docs/content-review/README.md chưa có dòng | de-${n} |: thêm dòng của bộ trước khi land`);
    // (1) staged → file chung, dấu landed.txt (chạy lại land thì bỏ qua bước này).
    for (const f of STAGED) {
      const sp = join(W, `staged-${f}`);
      if (!existsSync(sp)) continue;
      const p = join(root, 'docs/content-review', f);
      writeFileSync(p, `${JSON.stringify([...(existsSync(p) ? rd(p) : []), ...rd(sp)], null, 2)}\n`);
      rmSync(sp);
    }
    if (!isLanded(root, n)) writeFileSync(join(W, 'landed.txt'), `${new Date().toISOString()}\n`);
    // (2) review-apply chỉ cho de-n.
    const ra = spawnSync('node', [join(root, 'scripts/review-apply.mjs'), '--only', `de-${n}`], { cwd: root, encoding: 'utf8' });
    if (ra.status !== 0) return fail(`✗ review-apply --only de-${n}:\n${`${ra.stdout}${ra.stderr}`.trim().split('\n').slice(-6).join('\n')}`);
    // (3) chỉ mục: file của bộ + bản lọc _topics.json / art-prompts.mjs (bỏ assign/cảnh của bộ cùng nhóm chưa land).
    const files = [`src/content/mock-sets/de-${n}.json`, ...STAGED.map((f) => `docs/content-review/${f}`), 'docs/content-review/README.md', 'docs/content-review/usage.md'].filter((f) => existsSync(join(root, f)));
    git(['add', '--', ...files]);
    const drop = b.sets.filter((m) => m !== n && !isLanded(root, m));
    for (const [p, f] of [['src/content/mock-sets/_topics.json', filterTopics], ['scripts/art-prompts.mjs', filterScenes]]) {
      // Băm qua file tạm, không qua stdin: `git hash-object --stdin` dưới execFileSync({ input }) có lúc treo vĩnh viễn (land 19/20/28, 2026-12-30).
      const tf = join(mkdtempSync(join(tmpdir(), 'land-blob-')), 'blob');
      writeFileSync(tf, f(readFileSync(join(root, p), 'utf8'), drop));
      let sha;
      try { sha = git(['hash-object', '-w', '--no-filters', '--', tf]).trim(); } finally { rmSync(dirname(tf), { recursive: true, force: true }); }
      git(['update-index', '--add', '--cacheinfo', `100644,${sha},${p}`]);
    }
    // (4) npm test trên cây của chỉ mục (worktree tạm), rồi mới in lệnh commit.
    const tree = git(['write-tree']).trim();
    const wt = mkdtempSync(join(tmpdir(), `land-de-${n}-`));
    let r;
    try {
      git(['worktree', 'add', '--detach', '--force', wt, 'HEAD']);
      execFileSync('git', ['read-tree', tree], { cwd: wt });
      execFileSync('git', ['checkout-index', '-a', '-f'], { cwd: wt });
      r = spawnSync(process.env.SET_PIPE_VERIFY ?? 'npm test', { cwd: wt, shell: true, encoding: 'utf8', env: { ...process.env, SET_PIPE_ROOT: '' } });
    } catch (e) {
      console.error(`git worktree: ${String(e.stderr || e.message).trim().split('\n')[0]}`);
    } finally {
      try { git(['worktree', 'remove', '--force', wt]); } catch { rmSync(wt, { recursive: true, force: true }); }
    }
    console.log(`land de-${n}: chỉ mục có ${files.length} file + _topics.json/art-prompts.mjs đã lọc (bỏ Đề ${drop.join(', ') || '—'}).`);
    if (!r) return fail('✗ không dựng được worktree tạm để chạy test trên chỉ mục');
    if (r.status !== 0) return fail(`✗ test trên chỉ mục đỏ — không commit (chỉ mục giữ nguyên để sửa):\n${`${r.stdout}${r.stderr}`.trim().split('\n').slice(-8).join('\n')}`);
    return console.log(`✓ test trên chỉ mục xanh. Commit: git commit -m "BL-18: Đề ${n} — xong chữ (SPEC-11 v9), chờ hình"`);
  }
}
