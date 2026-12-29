// SPEC-11: điều phối một bộ đề bằng một lệnh, in ngắn (≤ 15 dòng). Thư mục làm việc tools/work/de-<n>/ (gitignore).
//   node scripts/set-pipe.mjs start <n>            phiếu giao việc + answers.json + 3 gói người soạn pack-p{1,2,3}.md (v12: phần vượt ngưỡng chia đôi → pack-p1…pK, parts.json)
//   node scripts/set-pipe.mjs check <n> [mảnh.json] máy kiểm một mảnh (người soạn tự chạy) hoặc cả de-<n>.json
//   node scripts/set-pipe.mjs merge <n>            frag-p1…pK.json (K từ parts.json, mặc định 3) → src/content/mock-sets/de-<n>.json (draft) + cảnh vào art-prompts.mjs
//   node scripts/set-pipe.mjs review <n> <k>       gói duyệt vòng k: review-r<k>.json (câu chưa đủ 2 pass đúng hash)
//   node scripts/set-pipe.mjs record <n> <k>       ghi r<k>-a.json, r<k>-b.json vào hồ sơ duyệt (từ chối cả lượt nếu sai)
//   node scripts/set-pipe.mjs status <n>           dòng set-status của bộ
//   node scripts/set-pipe.mjs next <n>             bước kế tiếp của bộ (AC-11-15; xem docs/pipeline/runbook.md)
//   v9 (chạy theo nhóm, AC-11-26…29; lệnh ở scripts/lib/batch-cmd.mjs):
//   node scripts/set-pipe.mjs start-batch <a>-<b>                          lập kế hoạch + gói cho 2–5 bộ, mã chung ≤ cap
//   node scripts/set-pipe.mjs frames-batch <a>-<b> [--active x-y]          lượt kiểm khung chéo cả nhóm, phân frames.json về từng bộ
//   node scripts/set-pipe.mjs next-batch <a>-<b> [--agents k] [--active x-y] bước kế tiếp cả nhóm (≤ k agent, ≤ 1 agent sửa)
//   node scripts/set-pipe.mjs land <n>                                     ghi kết quả duyệt staged + chỉ mục lọc + npm test trên chỉ mục
// Không đọc .env, không gọi Workers AI (tạo hình vẫn là gen-art.mjs).
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadContent } from './lib/load.mjs';
import { makeAnswers, compactQ, frameLine, frameCard, framesErrors, similarLines, nearestErrors, parsePlan, compareFor, mergeFragments, insertScenes, passedBoth, recordErrors, frameRel, relTypes, shardLines, situationErrors, groupFor, slotTypes } from './lib/pipe.mjs';
import { batchOf, isLanded, BATCH_CMDS } from './lib/batch-cmd.mjs';
import { lintQuestion, sceneTextRiskErrors } from './lib/lint.mjs';
import { itemHash, pendingScene } from '../src/lib/canonical.mjs';
import { sceneShas, CHARACTERS, EXTRAS } from '../src/lib/art.mjs';
import * as S from '../src/lib/schema.mjs';
import * as X from '../src/lib/scale.mjs';

const root = process.env.SET_PIPE_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, nArg, kArg] = process.argv.slice(2);
if (BATCH_CMDS.includes(cmd)) {
  const { runBatch } = await import('./lib/batch-cmd.mjs');
  await runBatch(root, process.argv.slice(2));
  process.exit(process.exitCode ?? 0);
}
const n = Number(nArg);
if (!cmd || !Number.isInteger(n) || n < 1) { console.error('Dùng: set-pipe <start|check|merge|review|record|status> <n> [...]'); process.exit(1); }
const W = join(root, 'tools', 'work', `de-${n}`);
mkdirSync(W, { recursive: true });
const rd = (p) => JSON.parse(readFileSync(p, 'utf8'));
const wr = (p, o) => writeFileSync(p, `${JSON.stringify(o, null, 2)}\n`);
const setFile = join(root, 'src/content/mock-sets', `de-${n}.json`);
const fail = (msg) => { console.error(msg); process.exit(1); };
const art = async () => import(join(root, 'scripts/art-prompts.mjs'));
// v9: bộ thuộc nhóm (tools/work/batch-<a>-<b>/batch.json) chưa land → kết quả duyệt ghi staged trong W, kiểm khung bằng lượt nhóm.
const batch = batchOf(root, n);
const inGroup = Boolean(batch) && !isLanded(root, n);
const STAGED = (f) => join(W, `staged-${f}`);

// Câu của bộ chưa có 2 pass (dòng mới nhất của từng reviewer) đúng hash hiện tại; câu chờ ảnh là prepass (AC-11-8, AC-11-13).
function pendingItems(c) {
  const shas = sceneShas(c.images, c.sceneFiles);
  const set = c.sets.find((s) => s.id === `de-${n}`);
  if (!set) fail(`Không có de-${n}.json`);
  const R = (f) => (existsSync(join(root, 'docs/content-review', f)) ? rd(join(root, 'docs/content-review', f)) : []);
  // v9 AC-11-28: + dòng staged của bộ (chưa land).
  const [ra, rb, pa, pb] = ['reviewer-a.json', 'reviewer-b.json', 'prepass-a.json', 'prepass-b.json'].map((f) => [...R(f), ...(existsSync(STAGED(f)) ? rd(STAGED(f)) : [])]);
  const assign = c.scale.topics?.assign ?? {};
  const bank = [...c.sets.flatMap((s) => (s.id === set.id ? [] : s.questions)), ...c.levels.flatMap((l) => l.questions)];
  const nearest = existsSync(join(W, 'nearest.json')) ? rd(join(W, 'nearest.json')) : {};
  const frames = allFrames();
  const items = [];
  for (const q of set.questions) {
    const { review, ...item } = q;
    const pend = pendingScene(q, shas);
    const prompt = q.scene ? c.mockScenes[q.scene.art] : undefined;
    const kind = pend ? 'prepass' : 'question';
    const hash = pend ? X.prepassHash(q, prompt) : itemHash(q, shas);
    if (pend ? passedBoth(pa, pb, q.id, hash) : passedBoth(ra, rb, q.id, hash)) continue;
    const entry = { itemId: q.id, hash, kind, item };
    if (prompt) entry.prompt = prompt;
    if (!pend && q.scene) entry.image = `src/assets/${c.sceneFiles[q.scene.art]}`;
    const pool = [...bank, ...set.questions.filter((x) => x.id !== q.id)];
    const cmp = compareFor(q, { bank: pool, assign, limit: COMPARE_LIMIT });
    // AC-11-16: câu cũ gần khung nhất do người soạn khai luôn có mặt đầy đủ trong compare, kèm lời khai.
    const claim = nearest[q.id];
    const nid = claim && /^([a-z0-9]+-q\d+):/.exec(claim)?.[1];
    const nq = nid ? pool.find((x) => x.id === nid) : null;
    // AC-11-17: câu cũ agent kiểm khung nghi trùng (tối đa 2) cũng đứng đầu; compare ≤ 4 câu khác nhau.
    const sus = frames.filter((f) => f?.id === q.id && pool.some((x) => x.id === f.old) && f.old !== nid).slice(0, 2);
    const head = [...(nq ? [nq] : []), ...sus.map((f) => pool.find((x) => x.id === f.old))];
    const uniq = [...new Map([...head, ...cmp].map((x) => [x.id, x])).values()];
    entry.compare = uniq.slice(0, Math.min(4, head.length + COMPARE_LIMIT)).map((x) => compactQ(x, COMPARE_CHARS));
    if (sus.length) entry.frameSuspect = sus.map((f) => `${f.old}: ${f.why}`);
    if (claim) entry.nearest = claim;
    entry.similar = similarLines(q, { bank: pool, assign, skip: COMPARE_LIMIT, limit: 5 });
    const w = lintQuestion(q).warnings;
    if (w.length) entry.lint = w;
    items.push(entry);
  }
  return { set, items, pending: set.questions.filter((q) => pendingScene(q, shas)).length };
}
const COMPARE_LIMIT = 2;
// frames.json do agent ghi: JSON hỏng → [] khi dựng gói, còn `next` (strict) báo "giao lại" thay vì crash.
function readFrames({ strict = false, file = 'frames.json' } = {}) {
  const f = join(W, file);
  if (!existsSync(f)) return [];
  try { const v = JSON.parse(readFileSync(f, 'utf8')); return Array.isArray(v) || strict ? v : []; } catch (e) { return strict ? { bad: e.message } : []; }
}
// frameSuspect lấy từ mọi lượt kiểm khung (frames.json, frames-pre.json, frames-r<k>.json).
function allFrames() {
  if (!existsSync(W)) return [];
  return readdirSync(W).filter((f) => /^frames(-pre|-r\d+)?(-s\d+)?\.json$/.test(f)).flatMap((f) => readFrames({ file: f }));
}
// Câu ghi "viết lại" trong file sửa khung (mỗi dòng "- <id>: viết lại" hoặc "- <id>: giữ: <lý do>").
function rewrittenAfter(file) {
  const f = join(W, file);
  if (!existsSync(f)) return [];
  return [...new Set([...readFileSync(f, 'utf8').matchAll(/(d\d+-q\d+)\s*:\s*viết lại/gi)].map((m) => m[1]))];
}
// AC-11-17/19: một lượt kiểm khung (tag '' = cả bộ trước vòng 1; 'pre' / 'r<k>' = kiểm lại câu vừa viết lại, một lần).
// v8 AC-11-25: file câu cũ > FRAMES_MAX ký tự chia k mảnh → k agent song song, mỗi agent ghi frames[-tag]-s<i>.json; đủ k file mới xong lượt.
function frameStage(tag, items, cmdline, w, ids = null, { group = false } = {}) {
  const sfx = tag ? `-${tag}` : '';
  const fixed = `frames${sfx}-fixed.md`;
  const newf = tag ? `frames-new-${tag}.md` : 'frames-new.md';
  const fr = tag ? `frames ${n} ${tag} ${ids.join(',')}` : `frames ${n}`;
  const c = loadContent(root);
  // v9 AC-11-27: sau lượt nhóm, kết quả đã phân về đúng một file frames.json của bộ.
  const k = group ? 1 : frameFiles(c, tag, ids).olds.length;
  const outs = k === 1 ? [`frames${sfx}.json`] : Array.from({ length: k }, (_, i) => `frames${sfx}-s${i + 1}.json`);
  const olds = k === 1 ? [tag ? `frames-old-${tag}.md` : 'frames-old.md'] : Array.from({ length: k }, (_, i) => `frames-old${sfx}-s${i + 1}.md`);
  const miss = outs.map((o, i) => [o, olds[i]]).filter(([o]) => !existsSync(join(W, o)));
  const prompt = ([o, od]) => `  prompt: "Bạn là người kiểm trùng khung Đề ${n}. Repo: ${root}. Làm đúng docs/pipeline/frame-check-brief.md với ${w(newf)} và ${w(od)}; ghi ${w(o)}."`;
  if (miss.length === outs.length) return [`${tag ? `Kiểm lại khung ${ids.length} câu vừa viết lại (${ids.join(', ')})` : 'Kiểm khung cả bộ'}: chạy ${cmdline(`check ${n}`)} rồi ${cmdline(fr)}; giao ${k} agent kiểm khung (Opus, agent riêng${k > 1 ? ', song song, mỗi agent một mảnh' : ''}):`, ...miss.map(prompt)];
  if (miss.length) return [`Còn ${miss.length}/${k} mảnh kiểm khung chưa có kết quả: giao agent kiểm khung (Opus, agent riêng):`, ...miss.map(prompt)];
  const newIds = new Set(c.sets.find((s) => s.id === `de-${n}`).questions.map((q) => q.id));
  const oldIds = new Set([...c.sets.filter((s) => s.id !== `de-${n}`).flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)].map((q) => q.id));
  const fl = [];
  for (const out of outs) {
    const one = readFrames({ strict: true, file: out });
    const fe = framesErrors(one, newIds, oldIds);
    if (fe.length) return [`${out} sai định dạng — giao lại agent kiểm khung:`, ...fe.slice(0, 4).map((e) => `  ${e}`)];
    fl.push(...one);
  }
  const sus = [...new Set(fl.map((x) => x.id))];
  const shown = outs.length === 1 ? w(outs[0]) : outs.map(w).join(', ');
  if (fl.length && !existsSync(join(W, fixed))) return [`Agent kiểm khung nghi ${sus.length} câu, ${fl.length} cặp (${sus.join(', ')}): giao 1 người soạn (Opus, agent riêng),`, `  prompt: "Bạn là người soạn. Repo: ${root}. Đọc docs/pipeline/author-brief.md và ${shown}; với mỗi câu bị nghi: so với câu bị nghi trùng (grep id trong src/content), viết lại nếu cùng việc + cùng điểm kiểm (hoặc cùng dữ kiện với câu khác cùng bộ), giữ thì nêu lý do. Sửa trong src/content/mock-sets/de-${n}.json (giữ id/type/level/answer), chạy ${cmdline(`check ${n}`)} tới ✓, ghi ${w(fixed)} (mỗi câu một dòng: '- <id>: viết lại' hoặc '- <id>: giữ: <lý do>'). Câu nào viết lại thì cập nhật dòng của nó trong ${w('nearest.json')} ('<id cũ>: <khác ở đâu>') và kiểm mã tình huống trong src/content/mock-sets/_topics.json (lệch nội dung thì đổi sang mã khớp, ≤ 3 câu/chủ đề, không dùng mã trong avoidSituations hay mã đã dùng đủ maxSituationUses lần của _plan.json, nêu trong câu trả lời). Trả lời ≤ 8 dòng."`];
  return null;
}
// v8 AC-11-25: thẻ câu cũ cho một lượt — lượt kiểm lại chỉ gồm dạng liên quan (FRAME_REL), rồi chia mảnh theo FRAMES_MAX.
function frameFiles(c, tag, ids) {
  const set = c.sets.find((s) => s.id === `de-${n}`);
  const old = [...c.sets.filter((s) => s.id !== set.id).flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)];
  let keep = null;
  if (tag) {
    const all = [...c.sets.flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)];
    const typeOf = new Map(all.map((q) => [q.id, q.type]));
    const rel = frameRel(rd(join(root, 'scripts/lib/frame-pairs.json')), (id) => typeOf.get(id));
    keep = relTypes(rel, [...new Set(set.questions.filter((q) => ids.includes(q.id)).map((q) => q.type))]);
  }
  const types = [...new Set(old.map((q) => q.type))].filter((t) => !keep || keep.has(t));
  const groups = types.map((t) => ({ type: t, lines: old.filter((q) => q.type === t).map((q) => `- ${frameCard(q)}`) }));
  return { set, old: old.filter((q) => types.includes(q.type)), olds: shardLines(groups, FRAMES_MAX) };
}
const FRAMES_MAX = Number(process.env.SET_PIPE_FRAMES_MAX ?? 80000);
// Chỉ test hạ ngưỡng qua biến môi trường để chạy nhánh rút 60 ký tự / báo lỗi.
const PACK_MAX = Number(process.env.SET_PIPE_PACK_MAX ?? 100000);
const COMPARE_CHARS = 400;

if (cmd === 'start') {
  // v9 AC-11-26: `start <n> --group a-b` (start-batch gọi) — plan-set chọn mã theo cap của nhóm.
  const gi = process.argv.indexOf('--group');
  let md;
  try {
    md = execFileSync('node', [join(root, 'scripts/plan-set.mjs'), '--set', `de-${n}`, '--write', ...(gi > 0 ? ['--group', process.argv[gi + 1]] : [])], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    // lỗi của plan-set (cạn mã, mã tránh…) phải hiện ra cho start-batch, không phải vết ngăn xếp của execFileSync
    console.error(`✗ plan-set de-${n}: ${`${e.stderr || ''}`.trim() || e.message}`);
    process.exit(1);
  }
  writeFileSync(join(W, 'plan.md'), md);
  const answers = makeAnswers(n);
  wr(join(W, 'answers.json'), answers);
  const plan = parsePlan(md);
  const c = loadContent(root);
  const assign = c.scale.topics?.assign ?? {};
  const bank = [...c.sets.filter((s) => s.id !== `de-${n}`).flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)];
  const byId = new Map(bank.map((q) => [q.id, q]));
  const example = (type) => [...c.sets].filter((s) => s.draft !== true).flatMap((s) => s.questions).reverse().find((q) => q.type === type);
  const { MOCK_SCENES } = await art();
  const p2Samples = Object.entries(MOCK_SCENES).filter(([, v]) => v.p2).slice(-2);
  const sizes = [];
  // AC-11-14 (v6): bậc rút gọn khi gói vượt ngưỡng — dòng khung 90 → 60 ký tự, rồi trích câu cũ cùng tình huống 600 → 400 ký tự.
  // AC-11-14 (v6/v7): bậc rút dần; v7 thêm [60, 300] và [45, 300] trước khi báo lỗi chia phần.
  const TIERS = [[90, 600], [60, 600], [60, 400], [60, 300], [45, 300]];
  // Gói người soạn cho một nhóm ô (một phần thi, hoặc một nửa phần thi theo v12), bậc rút từ bậc 1.
  const build = (rows, k) => {
    let text = '';
    for (const [frameWidth, prevChars] of TIERS) {
      const L = [`# Gói người soạn Đề ${n}, phần ${k} (SPEC-11)`, '',
        `Đọc kèm docs/pipeline/author-brief.md. Ghi kết quả vào tools/work/de-${n}/frag-p${k}.json, tự chạy`,
        `\`node scripts/set-pipe.mjs check ${n} tools/work/de-${n}/frag-p${k}.json\` tới khi in "✓ không lỗi".`, '',
        '## Ô được giao (đáp án đúng phải ở đúng vị trí `answer`)', '', '| Câu | Dạng | Level | Chủ đề | Tình huống | Lĩnh vực | Việc | Vai | answer |', '|---|---|---|---|---|---|---|---|---|',
        ...rows.map((r) => `| ${r.id} | ${r.type} | ${r.level} | ${r.topic} | ${r.situation} | ${r.field} | ${r.task} | ${r.role} | ${answers[Number(r.id.split('-q')[1]) - 1]} |`), '',
        '## Câu cũ cùng tình huống (phải khác: việc xảy ra, điểm kiểm, bố cục hình)', ''];
      for (const r of rows) {
        const prev = Object.entries(assign).filter(([key, v]) => v === r.situationId && !key.startsWith(`d${n}-`)).map(([key]) => byId.get(key)).filter(Boolean);
        L.push(`### ${r.id} \`${r.situationId}\``, ...(prev.length ? prev.map((q) => `- ${compactQ(q, prevChars)}`) : ['- (chưa có)']), '');
      }
      // AC-11-14: mọi câu cùng dạng ở bộ khác và câu luyện, mỗi câu một dòng ý chính — tránh trùng khung khác mã tình huống.
      L.push('## Khung đã dùng (mọi câu cùng dạng ở bộ khác; câu mới phải khác khung và điểm kiểm)', '');
      for (const t of [...new Set(rows.map((r) => r.type))]) {
        L.push(`### ${t}`, ...bank.filter((q) => q.type === t).map((q) => `- ${frameLine(q, frameWidth)}`), '');
      }
      L.push('## Câu mẫu định dạng (một câu đã phát hành cho mỗi dạng)', '');
      for (const t of [...new Set(rows.map((r) => r.type))]) {
        const q = example(t);
        if (q) { const { review, ...rest } = q; L.push(`### ${t}`, '```json', JSON.stringify(rest), '```', ''); }
      }
      if (rows.some((r) => S.SCENE_TYPES.includes(r.type))) {
        L.push('## Nhân vật và người phụ (cast / extras)', '', '```json', JSON.stringify({ CHARACTERS, EXTRAS }), '```', '',
          '## Prompt cảnh mẫu (kiểu B, trường p2)', '', ...p2Samples.map(([key, v]) => `- \`${key}\`: ${JSON.stringify(v)}`), '');
      }
      text = L.join('\n');
      if (text.length <= PACK_MAX) break; // AC-11-14: vượt thì rút bậc kế tiếp
    }
    return text;
  };
  // v12 AC-11-31: phần thi vẫn vượt ở bậc cuối → chia 2 gói tại ranh giới dạng (ô cùng dạng cùng gói), chọn ranh giới làm gói lớn hơn nhỏ nhất.
  // Số gói tạm (chưa đánh số lại) không ảnh hưởng độ dài quá vài ký tự; độ dài cuối được đo lại sau khi đánh số.
  const groups = [];
  for (const part of [1, 2, 3]) {
    const rows = plan.filter((r) => r.part === part);
    if (build(rows, part).length <= PACK_MAX) { groups.push(rows); continue; }
    const types = [...new Set(rows.map((r) => r.type))];
    let best = null;
    for (let i = 1; i < types.length; i += 1) {
      const a = rows.filter((r) => types.indexOf(r.type) < i);
      const b = rows.filter((r) => types.indexOf(r.type) >= i);
      const size = Math.max(build(a, part).length, build(b, part).length);
      if (!best || size < best.size) best = { size, a, b };
    }
    if (best) groups.push(best.a, best.b); else groups.push(rows);
  }
  const ids = groups.flat().map((r) => r.id);
  if (ids.join() !== plan.map((r) => r.id).join()) fail('✗ chia gói làm đổi thứ tự câu (AC-11-31)');
  for (const [i, rows] of groups.entries()) {
    const text = build(rows, i + 1);
    writeFileSync(join(W, `pack-p${i + 1}.md`), text);
    sizes.push(text.length);
  }
  for (let i = groups.length + 1; i <= 9; i += 1) rmSync(join(W, `pack-p${i}.md`), { force: true });
  wr(join(W, 'parts.json'), { parts: groups.length });
  console.log(`de-${n}: phiếu ${plan.length} ô, answers 0..3 = ${[0, 1, 2, 3].map((i) => answers.filter((a) => a === i).length).join('/')}, gói ${sizes.map((_, i) => `p${i + 1}`).join('/')} = ${sizes.join('/')} ký tự → tools/work/de-${n}/`);
  if (sizes.some((x) => x > PACK_MAX)) fail(`Gói vượt ${PACK_MAX} ký tự (AC-11-14/31): chia đôi phần thi vẫn vượt, cần cách khác`);
} else if (cmd === 'check') {
  const c = loadContent(root);
  const { MOCK_SCENES, p2Errors, scenePrompt } = await art();
  const frag = kArg ? rd(join(process.cwd(), kArg)) : { questions: rd(setFile).questions, scenes: {} };
  const qs = frag.questions ?? [];
  const scenes = { ...MOCK_SCENES, ...(frag.scenes ?? {}) };
  const pending = [...c.pendingScenes, ...Object.keys(frag.scenes ?? {})];
  const errs = [];
  const warns = [];
  const answers = existsSync(join(W, 'answers.json')) ? rd(join(W, 'answers.json')) : null;
  for (const q of qs) {
    errs.push(...S.validateQuestion(q, q.id, { pendingScenes: pending, sceneFiles: c.sceneFiles }));
    if (!S.SET_LEVELS.includes(q.level)) errs.push(`${q.id}: level ${q.level}`);
    const idx = Number(String(q.id).split('-q')[1]) - 1;
    if (answers && q.answer !== answers[idx]) errs.push(`${q.id}: answer phải là ${answers[idx]} (answers.json)`);
    for (const [k, v] of Object.entries({ stem: q.stem, options: (q.options ?? []).join(''), audio: (q.audio ?? []).map((a) => a.text).join('') })) {
      const b = S.bareKanji(v); if (b.length) errs.push(`${q.id}.${k}: chữ Hán thiếu furigana ${b.join('')}`);
    }
    if (q.scene) {
      errs.push(...X.sceneKeyErrors(q.scene.art, scenes, { characters: CHARACTERS, extras: EXTRAS }));
      if (!q.scene.art.startsWith(`d${n}-`)) errs.push(`${q.id}: khoá cảnh phải bắt đầu d${n}-`);
      if (n >= 11) errs.push(...sceneTextRiskErrors(q.scene.art, scenes[q.scene.art], { p2Errors, scenePrompt }));
    }
    const l = lintQuestion(q);
    errs.push(...l.errors);
    warns.push(...l.warnings);
  }
  const others = c.sets.filter((s) => s.id !== `de-${n}` && s.id !== 'de-mau');
  const practice = c.levels.flatMap((l) => l.questions);
  const mine = { id: `de-${n}`, name: `Đề ${n}`, draft: true, questions: qs };
  const all = [...others, mine];
  const re = new RegExp(`d${n}-`);
  errs.push(...S.validateMockSets(all, { practice, pendingScenes: pending, shas: sceneShas(c.images, c.sceneFiles), sceneFiles: c.sceneFiles }).filter((e) => re.test(e) && (!kArg || !/phải có id d\d+-q/.test(e))));
  errs.push(...X.crossFieldDups(all, { practice, phrases: c.scale?.phrases }).filter((e) => re.test(e)));
  errs.push(...X.nearDupErrors(all, { practice, ok: c.scale?.similarOk }).filter((e) => re.test(e)));
  // AC-11-20: cả bộ (Đề ≥ 13, đã merge): mọi câu phải có dòng hợp lệ trong nearest.json (người sửa cập nhật khi viết lại).
  if (!kArg && n >= 13 && existsSync(join(W, 'nearest.json'))) {
    const ids = new Set([...others.flatMap((s) => s.questions), ...practice].map((q) => q.id));
    errs.push(...nearestErrors(qs, rd(join(W, 'nearest.json')), ids));
  }
  if (kArg && n >= 13) {
    const ids = new Set([...others.flatMap((s) => s.questions), ...practice].map((q) => q.id));
    errs.push(...nearestErrors(qs, frag.nearest, ids));
    // Lời khai không thuộc 10 câu gần nhất máy tìm → cảnh báo (có thể khai đối phó).
    const pool = [...others.flatMap((s) => s.questions), ...practice];
    for (const q of qs) {
      const nid = /^([a-z0-9]+-q\d+):/.exec(String(frag.nearest?.[q.id] ?? ''))?.[1];
      if (nid && ids.has(nid) && !compareFor(q, { bank: pool, assign: c.scale.topics?.assign ?? {}, limit: 10 }).some((x) => x.id === nid)) warns.push(`${q.id}: nearest ${nid} không thuộc 10 câu gần nhất máy tìm — chắc chắn đó là khung gần nhất?`);
    }
  }
  // v8 AC-11-24: mã tránh / mã vượt số lần cho phép (đọc assign hiện tại — người sửa có thể đổi mã).
  const plan = c.scale.plan ?? {};
  // v9 AC-11-26: bộ thuộc nhóm (kể cả đã land) — mã chung ≤ cap, khác dạng; đếm assign của mọi bộ trong batch.json.
  const group = batch ? groupFor(batch.sets, batch.cap, c.scale.topics?.assign ?? {}, slotTypes(S.QUESTION_TYPES, S.SET_FRAME, S.SET_BANDS)) : null;
  errs.push(...situationErrors(qs.map((q) => q.id), { assign: c.scale.topics?.assign ?? {}, situations: c.scale.topics?.situations ?? [], avoid: plan.avoidSituations ?? [], avoidSince: plan.avoidSince ?? {}, maxUses: plan.maxSituationUses ?? Infinity, exceptions: plan.situationExceptions ?? {}, group, distinct: plan.distinctTypeSince ? { since: plan.distinctTypeSince, typeOf: (x) => slotTypes(S.QUESTION_TYPES, S.SET_FRAME, S.SET_BANDS)[Number(x.split('-q')[1]) - 1] } : null }));
  const longest = qs.filter((q) => X.isUniqueLongest(q)).length;
  const uniq = [...new Set(errs)];
  console.log(uniq.length ? uniq.map((e) => `✗ ${e}`).join('\n') : '✓ không lỗi');
  if (warns.length) console.log(warns.map((w) => `! ${w}`).join('\n'));
  console.log(`câu: ${qs.length}; đáp án đúng dài nhất duy nhất: ${longest}; cảnh báo: ${warns.length}`);
  if (uniq.length) process.exitCode = 1; // không process.exit: stdout qua pipe sẽ bị cắt
} else if (cmd === 'merge') {
  // v9: merge ghi art-prompts.mjs — không chạy khi agent sửa của nhóm đang ghi file chung.
  if (batch && existsSync(join(batch.dir, 'fixer.json'))) fail(`✗ đang có agent sửa (${join('tools/work', batch.name, 'fixer.json')}): chờ xong rồi merge`);
  const frags = packParts().map((p) => rd(join(W, `frag-p${p}.json`)));
  const head = existsSync(setFile) ? Object.fromEntries(Object.entries(rd(setFile)).filter(([k]) => k !== 'questions')) : {
    id: `de-${n}`, name: `Đề ${n}`, title: `Đề thi thử BJT số ${n}: 80 câu có giải thích`,
    metaDescription: `Đề thi thử BJT số ${n} của BJT-Learn: 80 câu tự soạn theo đúng cấu trúc đề thật (nghe, nghe-đọc, đọc), đồng hồ từng phần, giải thích bằng tiếng Việt.`,
    intro: `Đề ${n} gồm 80 câu tự soạn theo cấu trúc đề BJT hiện hành: phần nghe 25 câu (45 phút), phần nghe-đọc 25 câu (30 phút), phần đọc 30 câu (30 phút). Độ khó trải từ J5–J4 đến J1+ theo khung ước lượng của BJT-Learn.`,
  };
  let out;
  try { out = mergeFragments(frags, n, head); } catch (e) { fail(`✗ ${e.message}`); }
  const ap = join(root, 'scripts/art-prompts.mjs');
  let apText;
  try { apText = insertScenes(readFileSync(ap, 'utf8'), n, out.scenes); } catch (e) { fail(`✗ ${e.message}`); }
  const { id, draft, ...rest } = out.set;
  wr(setFile, { id, draft, ...rest });
  writeFileSync(ap, apText);
  wr(join(W, 'nearest.json'), Object.assign({}, ...frags.map((f) => f.nearest ?? {})));
  console.log(`de-${n}: ghép ${out.set.questions.length} câu, ${Object.keys(out.scenes).length} cảnh`);
} else if (cmd === 'review') {
  const k = Number(kArg);
  if (!Number.isInteger(k) || k < 1) fail('Cần số vòng');
  const { set, items } = pendingItems(loadContent(root));
  const pack = { set: set.id, round: k, items };
  // AC-11-13: JSON không thụt lề để gói gọn.
  writeFileSync(join(W, `review-r${k}.json`), `${JSON.stringify(pack)}\n`);
  const cnt = (t) => items.filter((x) => x.kind === t).length;
  console.log(`de-${n} vòng ${k}: ${items.length} mục (question ${cnt('question')}, có ảnh ${items.filter((x) => x.image).length}, prepass ${cnt('prepass')}), ${JSON.stringify(pack).length} ký tự → tools/work/de-${n}/review-r${k}.json`);
} else if (cmd === 'record') {
  const k = Number(kArg);
  const pack = rd(join(W, `review-r${k}.json`));
  const res = { a: rd(join(W, `r${k}-a.json`)), b: rd(join(W, `r${k}-b.json`)) };
  const errs = [...recordErrors(pack, res.a, 'reviewer-a').map((e) => `a ${e}`), ...recordErrors(pack, res.b, 'reviewer-b').map((e) => `b ${e}`)];
  if (errs.length) fail(`✗ không ghi gì:\n${errs.slice(0, 12).join('\n')}`);
  const kindOf = new Map(pack.items.map((x) => [x.itemId, x.kind]));
  const pick = ({ itemId, hash, reviewer, result, notes, date }) => ({ itemId, hash, reviewer, result, notes, date });
  for (const r of ['a', 'b']) {
    for (const [kind, file] of [['question', `reviewer-${r}.json`], ['prepass', `prepass-${r}.json`]]) {
      const rows = res[r].filter((x) => kindOf.get(x.itemId) === kind).map(pick);
      if (!rows.length) continue;
      // v9 AC-11-28: bộ trong nhóm chưa land → staged trong W, file chung chỉ ghi ở `land`.
      const p = inGroup ? STAGED(file) : join(root, 'docs/content-review', file);
      wr(p, [...(existsSync(p) ? rd(p) : []), ...rows]);
    }
  }
  const fails = pack.items.map((x) => ({ id: x.itemId, f: ['a', 'b'].map((r) => res[r].find((y) => y.itemId === x.itemId)).filter((y) => y.result !== 'pass') }))
    .filter((x) => x.f.length);
  writeFileSync(join(W, `recorded-r${k}.txt`), `${new Date().toISOString()}\n`);
  writeFileSync(join(W, `fails-r${k}.md`), `# Câu fail vòng ${k} Đề ${n}\n\n${fails.flatMap((x) => x.f.map((y) => `- ${x.id} (${y.reviewer}): ${y.notes}`)).join('\n')}\n`);
  for (const x of fails) console.log(`${x.id}: ${x.f.map((y) => `${y.reviewer.slice(-1)}: ${y.notes.slice(0, 160)}`).join(' || ')}`);
  console.log(`de-${n} vòng ${k}: ghi ${pack.items.length}×2 dòng; fail ${fails.length} câu`);
} else if (cmd === 'frames') {
  // AC-11-17: thẻ khung cho agent kiểm (câu mới của bộ / mọi câu cũ theo dạng).
  // AC-11-19: `frames <n> <tag> <id,id,…>` ghi frames-new-<tag>.md cho các câu vừa viết lại (kiểm lại).
  // v8 AC-11-25: lượt kiểm lại đọc frames-old-<tag>.md (chỉ dạng liên quan); file câu cũ > FRAMES_MAX chia mảnh -s<i>.
  const c = loadContent(root);
  const set = c.sets.find((s) => s.id === `de-${n}`);
  if (!set) fail(`Không có de-${n}.json`);
  const tag = kArg;
  const only = tag ? new Set(String(process.argv[5] ?? '').split(',').filter(Boolean)) : null;
  if (tag && !/^(pre|r\d+)$/.test(tag)) fail('tag phải là pre hoặc r<k>');
  if (only && ![...only].every((id) => set.questions.some((q) => q.id === id))) fail('id không thuộc bộ');
  const { old, olds } = frameFiles(c, tag, only ? [...only] : null);
  const sfx = tag ? `-${tag}` : '';
  const names = olds.length === 1 ? [tag ? `frames-old-${tag}.md` : 'frames-old.md'] : olds.map((_, i) => `frames-old${sfx}-s${i + 1}.md`);
  // Mảnh cũ của cùng lượt từ lần chạy trước (k khác) không được nằm lại.
  for (const f of readdirSync(W)) if (new RegExp(`^frames-old${tag ? `-${tag}` : ''}(-s\\d+)?\\.md$`).test(f) && !names.includes(f)) rmSync(join(W, f));
  olds.forEach((txt, i) => writeFileSync(join(W, names[i]), [`# Câu cũ (theo dạng${tag ? ', chỉ dạng liên quan' : ''})${olds.length > 1 ? ` — mảnh ${i + 1}/${olds.length}` : ''}`, '', txt, ''].join('\n')));
  const mine = set.questions.filter((q) => !only || only.has(q.id));
  const head = only ? [`# Câu vừa viết lại Đề ${n} (kiểm lại, ${tag})`, '', `So với câu cũ VÀ mọi câu khác của bộ (danh sách đầy đủ ở cuối).`, ''] : [`# Câu mới Đề ${n}`, ''];
  const rest = only ? ['', '# Các câu khác của bộ', '', ...set.questions.filter((q) => !only.has(q.id)).map((q) => `- [${q.type}] ${frameCard(q)}`)] : [];
  writeFileSync(join(W, tag ? `frames-new-${tag}.md` : 'frames-new.md'), [...head, ...mine.map((q) => `- [${q.type}] ${frameCard(q)}`), ...rest].join('\n'));
  console.log(`frames${tag ? ` ${tag}` : ''}: ${mine.length} câu mới, ${old.length} câu cũ, ${olds.length} mảnh (${olds.map((x) => x.length).join('/')} ký tự) → tools/work/de-${n}/${tag ? `frames-new-${tag}.md` : 'frames-new.md'} + ${names.join(', ')}`);
} else if (cmd === 'next') {
  console.log(nextStep().join('\n'));
} else if (cmd === 'status') {
  const out = execFileSync('node', [join(root, 'scripts/set-status.mjs')], { cwd: root, encoding: 'utf8' });
  console.log(out.split('\n').find((l) => l.startsWith(`de-${n} `)) ?? `de-${n}: chưa có`);
} else fail(`Lệnh lạ: ${cmd}`);

// v12 AC-11-31: số gói người soạn của bộ (parts.json do start ghi; thư mục cũ không có file → 3).
function packParts() {
  const f = join(W, 'parts.json');
  const k = existsSync(f) ? Number(rd(f).parts) : 3;
  return Array.from({ length: k }, (_, i) => i + 1);
}

// AC-11-15: bước kế tiếp suy từ trạng thái file (đọc lại được ở phiên mới, không cần ngữ cảnh cũ).
function nextStep() {
  const cmdline = (x) => `node scripts/set-pipe.mjs ${x}`;
  const w = (f) => `tools/work/de-${n}/${f}`;
  if (!existsSync(setFile) && !existsSync(join(W, 'plan.md'))) return [`Chạy: ${cmdline(`start ${n}`)}`];
  if (!existsSync(setFile)) {
    const miss = packParts().filter((p) => !existsSync(join(W, `frag-p${p}.json`)));
    if (miss.length) return [`Giao người soạn (Opus, agent riêng, song song) phần ${miss.join(', ')}:`, `  prompt: "Bạn là người soạn phần <k> của Đề ${n}. Repo: ${root}. Làm đúng docs/pipeline/author-brief.md với gói ${w('pack-p<k>.md')}; kết quả ${w('frag-p<k>.json')}."`];
    return [`Chạy: ${cmdline(`merge ${n}`)} rồi ${cmdline(`check ${n}`)}`];
  }
  let k = 0;
  while (existsSync(join(W, `review-r${k + 1}.json`))) k += 1;
  const { items, pending } = pendingItems(loadContent(root));
  if (k === 0 && items.length && n >= 13) {
    // v9 AC-11-27: bộ trong nhóm chờ lượt kiểm khung nhóm, không có lượt riêng.
    if (batch && !existsSync(join(W, 'group-frames.txt'))) return [`Chờ lượt kiểm khung nhóm (${batch.name}): node scripts/set-pipe.mjs next-batch ${batch.sets[0]}-${batch.sets.at(-1)}`];
    const st = frameStage('', items, cmdline, w, null, { group: Boolean(batch) });
    if (st) return st;
    // AC-11-19: câu viết lại sau kiểm khung → kiểm lại một lần (tag pre).
    const re = rewrittenAfter('frames-fixed.md');
    if (re.length) { const st2 = frameStage('pre', items, cmdline, w, re); if (st2) return st2; }
  }
  if (k === 0 && items.length) return [`Chạy: ${cmdline(`check ${n}`)} rồi ${cmdline(`review ${n} 1`)}`];
  const miss = k ? ['a', 'b'].filter((r) => !existsSync(join(W, `r${k}-${r}.json`))) : [];
  if (miss.length) return [`Giao reviewer ${miss.map((r) => `reviewer-${r}`).join(', ')} (Opus, agent riêng, độc lập):`, `  prompt: "Bạn là reviewer-<x>. Repo: ${root}. Làm đúng docs/pipeline/review-brief.md. Gói: ${w(`review-r${k}.json`)}. Ghi: ${w(`r${k}-<x>.json`)}. Ngày: <ngày>."`];
  // Dấu ghi do `record` tạo sau khi ghi đủ cả hai reviewer (không suy từ nội dung file duyệt).
  const recorded = !k || existsSync(join(W, `recorded-r${k}.txt`));
  if (!recorded) return [`Chạy: ${cmdline(`record ${n} ${k}`)}`];
  const last = new Map(k ? rd(join(W, `review-r${k}.json`)).items.map((x) => [x.itemId, x.hash]) : []);
  // Người soạn giữ nguyên câu có lý do → ghi keep-r<k>.md, vòng sau reviewer xem lý do đó (không kẹt vòng sửa).
  const unfixed = existsSync(join(W, `keep-r${k}.md`)) ? [] : items.filter((x) => last.get(x.itemId) === x.hash);
  if (unfixed.length) return [`Sửa ${unfixed.length} câu fail (${unfixed.map((x) => x.itemId).join(', ')}): giao 1 người soạn (Opus, agent riêng),`, `  prompt: "Bạn là người soạn. Repo: ${root}. Đọc docs/pipeline/author-brief.md và ${w(`fails-r${k}.md`)}; sửa đúng các câu đó trong src/content/mock-sets/de-${n}.json (giữ id/type/level/answer), chạy ${cmdline(`check ${n}`)} tới ✓. Câu nào giữ nguyên có lý do thì ghi id + lý do vào ${w(`keep-r${k}.md`)}. Câu nào viết lại thì cập nhật dòng của nó trong ${w('nearest.json')} (\"<id cũ>: <khác ở đâu>\") và kiểm mã tình huống của nó trong src/content/mock-sets/_topics.json (lệch nội dung thì đổi sang mã khớp, ≤ 3 câu/chủ đề, không dùng mã trong avoidSituations hay mã đã dùng đủ maxSituationUses lần của _plan.json, nêu trong câu trả lời). Trả lời ≤ 10 dòng."`];
  if (items.length && n >= 13 && k >= 1) {
    // AC-11-19: câu fail vòng k đã viết lại → kiểm lại khung một lần trước vòng k+1.
    // Chỉ câu đã fail ở vòng k (fails-r<k>.md) và đã đổi hash — không tính câu đổi hash vì có ảnh mới.
    const failed = existsSync(join(W, `fails-r${k}.md`)) ? new Set([...readFileSync(join(W, `fails-r${k}.md`), 'utf8').matchAll(/^- (d\d+-q\d+) /gm)].map((m) => m[1])) : new Set();
    const re = [...failed].filter((id) => items.some((x) => x.itemId === id && last.get(id) !== x.hash));
    if (re.length) { const st = frameStage(`r${k}`, items, cmdline, w, re); if (st) return st; }
  }
  if (items.length) return [`Chạy: ${cmdline(`check ${n}`)} rồi ${cmdline(`review ${n} ${k + 1}`)}`];
  if (inGroup) return [`Chữ xong (nhóm ${batch.name}): thêm dòng README/usage của de-${n} rồi ${cmdline(`land ${n}`)} theo thứ tự số bộ`];
  if (pending) return [`Chữ xong. Tạo hình: node scripts/gen-art.mjs queue init && node scripts/gen-art.mjs queue run (hết hạn mức → chạy lại sau 7h VN)`, `Rồi pick từng ảnh "generated" (gen-art pick <file> scene-<khoá>) và ${cmdline(`review ${n} ${k + 1}`)}.`];
  return ['Chữ + hình đủ 2 pass. Còn: mẫu reviewer 3 của đợt (samples.json, ≥ 10 % câu đợt, lỗi ≤ 5 %), bỏ draft, README, npm test + build nháp + build, commit.'];
}
