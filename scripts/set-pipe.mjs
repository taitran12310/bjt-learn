// SPEC-11: điều phối một bộ đề bằng một lệnh, in ngắn (≤ 15 dòng). Thư mục làm việc tools/work/de-<n>/ (gitignore).
//   node scripts/set-pipe.mjs start <n>            phiếu giao việc + answers.json + 3 gói người soạn pack-p{1,2,3}.md
//   node scripts/set-pipe.mjs check <n> [mảnh.json] máy kiểm một mảnh (người soạn tự chạy) hoặc cả de-<n>.json
//   node scripts/set-pipe.mjs merge <n>            frag-p{1,2,3}.json → src/content/mock-sets/de-<n>.json (draft) + cảnh vào art-prompts.mjs
//   node scripts/set-pipe.mjs review <n> <k>       gói duyệt vòng k: review-r<k>.json (câu chưa đủ 2 pass đúng hash)
//   node scripts/set-pipe.mjs record <n> <k>       ghi r<k>-a.json, r<k>-b.json vào hồ sơ duyệt (từ chối cả lượt nếu sai)
//   node scripts/set-pipe.mjs status <n>           dòng set-status của bộ
// Không đọc .env, không gọi Workers AI (tạo hình vẫn là gen-art.mjs).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadContent } from './lib/load.mjs';
import { makeAnswers, compactQ, parsePlan, compareFor, mergeFragments, insertScenes, passedBoth, recordErrors } from './lib/pipe.mjs';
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
  for (const part of [1, 2, 3]) {
    const rows = plan.filter((r) => r.part === part);
    const L = [`# Gói người soạn Đề ${n}, phần ${part} (SPEC-11)`, '',
      `Đọc kèm docs/pipeline/author-brief.md. Ghi kết quả vào tools/work/de-${n}/frag-p${part}.json, tự chạy`,
      `\`node scripts/set-pipe.mjs check ${n} tools/work/de-${n}/frag-p${part}.json\` tới khi in "✓ không lỗi".`, '',
      '## Ô được giao (đáp án đúng phải ở đúng vị trí `answer`)', '', '| Câu | Dạng | Level | Chủ đề | Tình huống | Lĩnh vực | Việc | Vai | answer |', '|---|---|---|---|---|---|---|---|---|',
      ...rows.map((r) => `| ${r.id} | ${r.type} | ${r.level} | ${r.topic} | ${r.situation} | ${r.field} | ${r.task} | ${r.role} | ${answers[Number(r.id.split('-q')[1]) - 1]} |`), '',
      '## Câu cũ cùng tình huống (phải khác: việc xảy ra, điểm kiểm, bố cục hình)', ''];
    for (const r of rows) {
      const prev = Object.entries(assign).filter(([k, v]) => v === r.situationId && !k.startsWith(`d${n}-`)).map(([k]) => byId.get(k)).filter(Boolean);
      L.push(`### ${r.id} \`${r.situationId}\``, ...(prev.length ? prev.map((q) => `- ${compactQ(q, 600)}`) : ['- (chưa có)']), '');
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
    writeFileSync(join(W, `pack-p${part}.md`), text);
    sizes.push(text.length);
  }
  console.log(`de-${n}: phiếu ${plan.length} ô, answers 0..3 = ${[0, 1, 2, 3].map((i) => answers.filter((a) => a === i).length).join('/')}, gói p1/p2/p3 = ${sizes.join('/')} ký tự → tools/work/de-${n}/`);
  if (sizes.some((x) => x > 80000)) fail('Gói vượt 80 000 ký tự (AC-11-5)');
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
  console.log(`de-${n}: ghép ${out.set.questions.length} câu, ${Object.keys(out.scenes).length} cảnh`);
} else if (cmd === 'review') {
  const k = Number(kArg);
  if (!Number.isInteger(k) || k < 1) fail('Cần số vòng');
  const c = loadContent(root);
  const shas = sceneShas(c.images, c.sceneFiles);
  const set = c.sets.find((s) => s.id === `de-${n}`);
  if (!set) fail(`Không có de-${n}.json`);
  const R = (f) => (existsSync(join(root, 'docs/content-review', f)) ? rd(join(root, 'docs/content-review', f)) : []);
  const [ra, rb, pa, pb] = ['reviewer-a.json', 'reviewer-b.json', 'prepass-a.json', 'prepass-b.json'].map(R);
  const assign = c.scale.topics?.assign ?? {};
  const bank = [...c.sets.flatMap((s) => s.questions.filter((q) => !(s.id === set.id))), ...c.levels.flatMap((l) => l.questions)];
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
    entry.compare = compareFor(q, { bank: [...bank, ...set.questions.filter((x) => x.id !== q.id)], assign }).map((b) => compactQ(b, 500));
    const w = lintQuestion(q).warnings;
    if (w.length) entry.lint = w;
    items.push(entry);
  }
  const pack = { set: set.id, round: k, items };
  wr(join(W, `review-r${k}.json`), pack);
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
  for (const x of fails) console.log(`${x.id}: ${x.f.map((y) => `${y.reviewer.slice(-1)}: ${y.notes.slice(0, 160)}`).join(' || ')}`);
  console.log(`de-${n} vòng ${k}: ghi ${pack.items.length}×2 dòng; fail ${fails.length} câu`);
} else if (cmd === 'status') {
  const out = execFileSync('node', [join(root, 'scripts/set-status.mjs')], { cwd: root, encoding: 'utf8' });
  console.log(out.split('\n').find((l) => l.startsWith(`de-${n} `)) ?? `de-${n}: chưa có`);
} else fail(`Lệnh lạ: ${cmd}`);
