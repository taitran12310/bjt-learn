// SPEC-11: điều phối một bộ đề bằng một lệnh, in ngắn (≤ 15 dòng). Thư mục làm việc tools/work/de-<n>/ (gitignore).
//   node scripts/set-pipe.mjs start <n>            phiếu giao việc + answers.json + 3 gói người soạn pack-p{1,2,3}.md
//   node scripts/set-pipe.mjs check <n> [mảnh.json] máy kiểm một mảnh (người soạn tự chạy) hoặc cả de-<n>.json
//   node scripts/set-pipe.mjs merge <n>            frag-p{1,2,3}.json → src/content/mock-sets/de-<n>.json (draft) + cảnh vào art-prompts.mjs
//   node scripts/set-pipe.mjs review <n> <k>       gói duyệt vòng k: review-r<k>.json (câu chưa đủ 2 pass đúng hash)
//   node scripts/set-pipe.mjs record <n> <k>       ghi r<k>-a.json, r<k>-b.json vào hồ sơ duyệt (từ chối cả lượt nếu sai)
//   node scripts/set-pipe.mjs status <n>           dòng set-status của bộ
//   node scripts/set-pipe.mjs next <n>             bước kế tiếp của bộ (AC-11-15; xem docs/pipeline/runbook.md)
// Không đọc .env, không gọi Workers AI (tạo hình vẫn là gen-art.mjs).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadContent } from './lib/load.mjs';
import { makeAnswers, compactQ, frameLine, frameCard, framesErrors, similarLines, nearestErrors, parsePlan, compareFor, mergeFragments, insertScenes, passedBoth, recordErrors } from './lib/pipe.mjs';
import { lintQuestion, sceneTextRiskErrors } from './lib/lint.mjs';
import { itemHash, pendingScene } from '../src/lib/canonical.mjs';
import { sceneShas, CHARACTERS, EXTRAS } from '../src/lib/art.mjs';
import * as S from '../src/lib/schema.mjs';
import * as X from '../src/lib/scale.mjs';

const root = process.env.SET_PIPE_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, nArg, kArg] = process.argv.slice(2);
const n = Number(nArg);
if (!cmd || !Number.isInteger(n) || n < 1) { console.error('Dùng: set-pipe <start|check|merge|review|record|status> <n> [...]'); process.exit(1); }
const W = join(root, 'tools', 'work', `de-${n}`);
mkdirSync(W, { recursive: true });
const rd = (p) => JSON.parse(readFileSync(p, 'utf8'));
const wr = (p, o) => writeFileSync(p, `${JSON.stringify(o, null, 2)}\n`);
const setFile = join(root, 'src/content/mock-sets', `de-${n}.json`);
const fail = (msg) => { console.error(msg); process.exit(1); };
const art = async () => import(join(root, 'scripts/art-prompts.mjs'));

// Câu của bộ chưa có 2 pass (dòng mới nhất của từng reviewer) đúng hash hiện tại; câu chờ ảnh là prepass (AC-11-8, AC-11-13).
function pendingItems(c) {
  const shas = sceneShas(c.images, c.sceneFiles);
  const set = c.sets.find((s) => s.id === `de-${n}`);
  if (!set) fail(`Không có de-${n}.json`);
  const R = (f) => (existsSync(join(root, 'docs/content-review', f)) ? rd(join(root, 'docs/content-review', f)) : []);
  const [ra, rb, pa, pb] = ['reviewer-a.json', 'reviewer-b.json', 'prepass-a.json', 'prepass-b.json'].map(R);
  const assign = c.scale.topics?.assign ?? {};
  const bank = [...c.sets.flatMap((s) => (s.id === set.id ? [] : s.questions)), ...c.levels.flatMap((l) => l.questions)];
  const nearest = existsSync(join(W, 'nearest.json')) ? rd(join(W, 'nearest.json')) : {};
  const frames = readFrames();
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
function readFrames({ strict = false } = {}) {
  const f = join(W, 'frames.json');
  if (!existsSync(f)) return [];
  try { const v = JSON.parse(readFileSync(f, 'utf8')); return Array.isArray(v) || strict ? v : []; } catch (e) { return strict ? { bad: e.message } : []; }
}
// Chỉ test hạ ngưỡng qua biến môi trường để chạy nhánh rút 60 ký tự / báo lỗi.
const PACK_MAX = Number(process.env.SET_PIPE_PACK_MAX ?? 100000);
const COMPARE_CHARS = 400;

if (cmd === 'start') {
  const md = execFileSync('node', [join(root, 'scripts/plan-set.mjs'), '--set', `de-${n}`, '--write'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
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
  const TIERS = [[90, 600], [60, 600], [60, 400]];
  for (const part of [1, 2, 3]) for (const [tier, [frameWidth, prevChars]] of TIERS.entries()) {
    const rows = plan.filter((r) => r.part === part);
    const L = [`# Gói người soạn Đề ${n}, phần ${part} (SPEC-11)`, '',
      `Đọc kèm docs/pipeline/author-brief.md. Ghi kết quả vào tools/work/de-${n}/frag-p${part}.json, tự chạy`,
      `\`node scripts/set-pipe.mjs check ${n} tools/work/de-${n}/frag-p${part}.json\` tới khi in "✓ không lỗi".`, '',
      '## Ô được giao (đáp án đúng phải ở đúng vị trí `answer`)', '', '| Câu | Dạng | Level | Chủ đề | Tình huống | Lĩnh vực | Việc | Vai | answer |', '|---|---|---|---|---|---|---|---|---|',
      ...rows.map((r) => `| ${r.id} | ${r.type} | ${r.level} | ${r.topic} | ${r.situation} | ${r.field} | ${r.task} | ${r.role} | ${answers[Number(r.id.split('-q')[1]) - 1]} |`), '',
      '## Câu cũ cùng tình huống (phải khác: việc xảy ra, điểm kiểm, bố cục hình)', ''];
    for (const r of rows) {
      const prev = Object.entries(assign).filter(([k, v]) => v === r.situationId && !k.startsWith(`d${n}-`)).map(([k]) => byId.get(k)).filter(Boolean);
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
        '## Prompt cảnh mẫu (kiểu B, trường p2)', '', ...p2Samples.map(([k, v]) => `- \`${k}\`: ${JSON.stringify(v)}`), '');
    }
    const text = L.join('\n');
    if (text.length > PACK_MAX && tier < TIERS.length - 1) continue; // AC-11-14: rút bậc kế tiếp
    writeFileSync(join(W, `pack-p${part}.md`), text);
    sizes.push(text.length);
    break;
  }
  console.log(`de-${n}: phiếu ${plan.length} ô, answers 0..3 = ${[0, 1, 2, 3].map((i) => answers.filter((a) => a === i).length).join('/')}, gói p1/p2/p3 = ${sizes.join('/')} ký tự → tools/work/de-${n}/`);
  if (sizes.some((x) => x > PACK_MAX)) fail(`Gói vượt ${PACK_MAX} ký tự (AC-11-14): chia phần cho nhiều người soạn hơn`);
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
  const longest = qs.filter((q) => X.isUniqueLongest(q)).length;
  const uniq = [...new Set(errs)];
  console.log(uniq.length ? uniq.map((e) => `✗ ${e}`).join('\n') : '✓ không lỗi');
  if (warns.length) console.log(warns.map((w) => `! ${w}`).join('\n'));
  console.log(`câu: ${qs.length}; đáp án đúng dài nhất duy nhất: ${longest}; cảnh báo: ${warns.length}`);
  if (uniq.length) process.exit(1);
} else if (cmd === 'merge') {
  const frags = [1, 2, 3].map((p) => rd(join(W, `frag-p${p}.json`)));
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
      const p = join(root, 'docs/content-review', file);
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
  const c = loadContent(root);
  const set = c.sets.find((s) => s.id === `de-${n}`);
  if (!set) fail(`Không có de-${n}.json`);
  const old = [...c.sets.filter((s) => s.id !== set.id).flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)];
  const O = ['# Câu cũ (theo dạng)', ''];
  for (const t of [...new Set(old.map((q) => q.type))]) O.push(`## ${t}`, ...old.filter((q) => q.type === t).map((q) => `- ${frameCard(q)}`), '');
  writeFileSync(join(W, 'frames-old.md'), O.join('\n'));
  writeFileSync(join(W, 'frames-new.md'), [`# Câu mới Đề ${n}`, '', ...set.questions.map((q) => `- [${q.type}] ${frameCard(q)}`)].join('\n'));
  console.log(`frames: ${set.questions.length} câu mới, ${old.length} câu cũ → tools/work/de-${n}/frames-{new,old}.md`);
} else if (cmd === 'next') {
  console.log(nextStep().join('\n'));
} else if (cmd === 'status') {
  const out = execFileSync('node', [join(root, 'scripts/set-status.mjs')], { cwd: root, encoding: 'utf8' });
  console.log(out.split('\n').find((l) => l.startsWith(`de-${n} `)) ?? `de-${n}: chưa có`);
} else fail(`Lệnh lạ: ${cmd}`);

// AC-11-15: bước kế tiếp suy từ trạng thái file (đọc lại được ở phiên mới, không cần ngữ cảnh cũ).
function nextStep() {
  const cmdline = (x) => `node scripts/set-pipe.mjs ${x}`;
  const w = (f) => `tools/work/de-${n}/${f}`;
  if (!existsSync(setFile) && !existsSync(join(W, 'plan.md'))) return [`Chạy: ${cmdline(`start ${n}`)}`];
  if (!existsSync(setFile)) {
    const miss = [1, 2, 3].filter((p) => !existsSync(join(W, `frag-p${p}.json`)));
    if (miss.length) return [`Giao người soạn (Opus, agent riêng, song song) phần ${miss.join(', ')}:`, `  prompt: "Bạn là người soạn phần <k> của Đề ${n}. Repo: ${root}. Làm đúng docs/pipeline/author-brief.md với gói ${w('pack-p<k>.md')}; kết quả ${w('frag-p<k>.json')}."`];
    return [`Chạy: ${cmdline(`merge ${n}`)} rồi ${cmdline(`check ${n}`)}`];
  }
  let k = 0;
  while (existsSync(join(W, `review-r${k + 1}.json`))) k += 1;
  const { items, pending } = pendingItems(loadContent(root));
  if (k === 0 && items.length && n >= 13) {
    if (!existsSync(join(W, 'frames.json'))) return [`Chạy: ${cmdline(`check ${n}`)} rồi ${cmdline(`frames ${n}`)}; giao 1 agent kiểm khung (Opus, agent riêng):`, `  prompt: "Bạn là người kiểm trùng khung Đề ${n}. Repo: ${root}. Làm đúng docs/pipeline/frame-check-brief.md với ${w('frames-new.md')} và ${w('frames-old.md')}; ghi ${w('frames.json')}."`];
    const c = loadContent(root);
    const fl = readFrames({ strict: true });
    const fe = framesErrors(fl, new Set(c.sets.find((s) => s.id === `de-${n}`).questions.map((q) => q.id)), new Set([...c.sets.filter((s) => s.id !== `de-${n}`).flatMap((s) => s.questions), ...c.levels.flatMap((l) => l.questions)].map((q) => q.id)));
    if (fe.length) return [`frames.json sai định dạng — giao lại agent kiểm khung:`, ...fe.slice(0, 4).map((e) => `  ${e}`)];
    if (fl.length && !existsSync(join(W, 'frames-fixed.md'))) return [`Agent kiểm khung nghi ${new Set(fl.map((x) => x.id)).size} câu, ${fl.length} cặp (${[...new Set(fl.map((x) => x.id))].join(', ')}): giao 1 người soạn (Opus, agent riêng),`, `  prompt: "Bạn là người soạn. Repo: ${root}. Đọc docs/pipeline/author-brief.md và ${w('frames.json')}; với mỗi câu bị nghi: so với câu cũ (grep id trong src/content), viết lại nếu cùng việc + cùng điểm kiểm, giữ thì nêu lý do. Sửa trong src/content/mock-sets/de-${n}.json (giữ id/type/level/answer), chạy ${cmdline(`check ${n}`)} tới ✓, ghi ${w('frames-fixed.md')} (mỗi câu một dòng: id: viết lại | giữ: lý do). Trả lời ≤ 8 dòng."`];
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
  if (unfixed.length) return [`Sửa ${unfixed.length} câu fail (${unfixed.map((x) => x.itemId).join(', ')}): giao 1 người soạn (Opus, agent riêng),`, `  prompt: "Bạn là người soạn. Repo: ${root}. Đọc docs/pipeline/author-brief.md và ${w(`fails-r${k}.md`)}; sửa đúng các câu đó trong src/content/mock-sets/de-${n}.json (giữ id/type/level/answer), chạy ${cmdline(`check ${n}`)} tới ✓. Câu nào giữ nguyên có lý do thì ghi id + lý do vào ${w(`keep-r${k}.md`)}. Trả lời ≤ 10 dòng."`];
  if (items.length) return [`Chạy: ${cmdline(`check ${n}`)} rồi ${cmdline(`review ${n} ${k + 1}`)}`];
  if (pending) return [`Chữ xong. Tạo hình: node scripts/gen-art.mjs queue init && node scripts/gen-art.mjs queue run (hết hạn mức → chạy lại sau 7h VN)`, `Rồi pick từng ảnh "generated" (gen-art pick <file> scene-<khoá>) và ${cmdline(`review ${n} ${k + 1}`)}.`];
  return ['Chữ + hình đủ 2 pass. Còn: mẫu reviewer 3 của đợt (samples.json, ≥ 10 % câu đợt, lỗi ≤ 5 %), bỏ draft, README, npm test + build nháp + build, commit.'];
}
