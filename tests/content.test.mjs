// Đối chiếu dữ liệu thật với spec và nghiên cứu 01 (AC-1-1 → AC-1-6).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadContent } from '../scripts/lib/load.mjs';
import { validateContent, QUESTION_TYPES, LEVEL_IDS } from '../src/lib/schema.mjs';
import { itemHash } from '../src/lib/canonical.mjs';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SCENES, SCENE_KEYS, CHARACTERS, CHARACTER_IDS, sceneShas, scenePath, sceneKeys, HERO_PATH, ogHtml } from '../src/lib/art.mjs';
import { validateImages } from '../src/lib/schema.mjs';
import { imageSize } from '../src/lib/images.mjs';
import { ICON_NAMES } from '../src/assets/js/icons.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const content = loadContent(root);
const { facts, levels, reports, images, manifest, sceneFiles } = content;
// SPEC-8: khoá bộ đề có ảnh pick (manifest) cũng có sha; khoá câu luyện giữ đường dẫn cũ nên hash câu luyện không đổi.
const shas = sceneShas(images, sceneFiles);

test('toàn bộ dữ liệu hợp lệ và mọi mục đã qua 2 reviewer (AC-1-3, AC-1-6)', () => {
  assert.deepEqual(validateContent(content, { requireReview: true }), []);
});

test('mọi mục được cả 2 reviewer pass đúng hash tính lại, không mục nào fail/unclear còn hiệu lực', () => {
  for (const l of levels) {
    for (const item of [...l.vocab, ...l.questions]) {
      const hash = itemHash(item, shas);
      assert.equal(item.review.hash, hash, item.id);
      assert.equal(new Set(item.review.by).size, 2, item.id);
      assert.ok(!item.review.by.includes(item.author), item.id);
      for (const r of item.review.by) {
        const rows = reports[r].filter((x) => x.itemId === item.id);
        const last = rows.at(-1);
        assert.equal(last.result, 'pass', `${item.id} ${r}`);
        assert.equal(last.hash, hash, `${item.id} ${r}`);
      }
    }
  }
});

test('5 level, đúng khoảng điểm, ≥12 từ vựng, ≥9 câu, đủ 9 dạng (AC-1-1, AC-1-2)', () => {
  const expected = { j4: [200, 319], j3: [320, 419], j2: [420, 529], j1: [530, 599], 'j1-plus': [600, 800] };
  assert.deepEqual(levels.map((l) => l.id).sort(), [...LEVEL_IDS].sort());
  const colors = new Set();
  for (const l of levels) {
    const f = facts.levels.items.find((x) => x.id === l.factLevel);
    assert.deepEqual([f.min, f.max], expected[l.id], l.id);
    assert.ok(l.vocab.length >= 12, l.id);
    assert.ok(l.questions.length >= 9, l.id);
    for (const t of Object.keys(QUESTION_TYPES)) assert.ok(l.questions.some((q) => q.type === t), `${l.id} ${t}`);
    colors.add(l.color);
    assert.ok(!('character' in l), `${l.id}: nhân vật chỉ dùng trong hình cảnh`);
  }
  assert.equal(colors.size, 5);
});

test('facts khớp nghiên cứu 01 (AC-1-4)', () => {
  const s = facts.structure;
  assert.equal(s.total, 80);
  assert.deepEqual(s.parts.map((p) => p.count), [25, 25, 30]);
  assert.deepEqual(s.parts.map((p) => p.time), ['khoảng 45 phút', 'khoảng 30 phút', '30 phút']);
  assert.deepEqual(s.parts.map((p) => p.types.reduce((n, t) => n + t.count, 0)), [25, 25, 30]);
  assert.deepEqual(s.parts.flatMap((p) => p.types.map((t) => t.ja)), Object.keys(QUESTION_TYPES));
  assert.deepEqual(facts.levels.items.map((l) => [l.id, l.min, l.max]), [
    ['J1+', 600, 800], ['J1', 530, 599], ['J2', 420, 529], ['J3', 320, 419], ['J4', 200, 319], ['J5', 0, 199],
  ]);
  assert.match(facts.levels.note, /IRT/);
  assert.match(facts.levels.note, /không có đậu\/rớt/);
  const rules = facts.rules.map((r) => r.text).join('\n');
  assert.match(rules, /Phần 1 và phần 2[^\n]*không quay lại[^\n]*Phần 3 được quay lại/);
  assert.match(rules, /cách lần trước 3 tháng/);
  const fees = facts.fees.map((r) => r.text).join('\n');
  assert.match(fees, /8\.000 yên/);
  assert.match(fees, /33 USD[^\n]*1\/4\/2026/);
  const imm = facts.immigration.items.map((r) => r.score).join(' ');
  for (const n of ['300', '400', '480']) assert.ok(imm.includes(n), n);
  assert.match(facts.immigration.note, /出入国在留管理庁/);
  // Không hiển thị điều chưa xác minh.
  const all = JSON.stringify(facts);
  assert.doesNotMatch(all, /chỉ (phát|nghe) một lần/);
  // "Trừ điểm" chỉ được nhắc trong đoạn suy luận, và đoạn đó phải nói rõ là chưa có nguồn chính thức.
  const { inference, ...strategyRest } = facts.strategy;
  const { strategy, ...factsRest } = facts;
  assert.doesNotMatch(JSON.stringify({ factsRest, strategyRest }), /trừ điểm/);
  assert.match(inference.text, /chưa thấy nguồn chính thức nói có hay không trừ điểm/);
});

test('mọi nguồn được dùng đều tồn tại, nguồn chính thức là trang kanken / Pearson VUE / ISA', () => {
  for (const [k, s] of Object.entries(facts.sources)) {
    if (s.official) assert.match(s.url, /^https:\/\/(www\.)?(kanken\.or\.jp|pearsonvue\.com|moj\.go\.jp)\//, k);
  }
});

test('chiến lược: tách chính thức / kinh nghiệm, suy luận ghi rõ, không có số giờ học (AC-1-5)', () => {
  const st = facts.strategy;
  assert.ok(st.official.length >= 3);
  assert.ok(st.experience.length >= 2);
  for (const r of st.official) assert.ok(r.src.every((k) => facts.sources[k].official), r.title);
  for (const r of st.experience) assert.ok(r.src.every((k) => !facts.sources[k].official), r.title);
  assert.match(st.inference.text, /suy luận/);
  assert.doesNotMatch(JSON.stringify(st), /\d+\s*(giờ học|tiếng học|hours)/);
});

test('FAQ có nguồn và khớp bảng điểm', () => {
  const faq = facts.faq.map((f) => f.a).join('\n');
  assert.match(faq, /J1\+ từ 600 đến 800, J1 từ 530 đến 599, J2 từ 420 đến 529, J3 từ 320 đến 419, J4 từ 200 đến 319, J5 từ 0 đến 199/);
  for (const f of facts.faq) assert.ok(f.src.length > 0, f.q);
});

test('ảnh: mỗi icon/cảnh/banner có file, dòng manifest khớp sha256, trong giới hạn dung lượng (AC-1-24)', () => {
  assert.deepEqual(validateImages(images, manifest), []);
  const size = (p) => [images[p].width, images[p].height];
  for (const n of ICON_NAMES) assert.deepEqual(size(`img/icon/${n}.png`), [256, 256], n);
  for (const k of sceneKeys(sceneFiles)) assert.deepEqual(size(scenePath(k, sceneFiles)), [1024, 640], k);
  assert.equal(images[HERO_PATH].width, 1600);
  // Mọi ảnh trong thư mục đều được dùng (không có ảnh mồ côi, không còn thư mục ảnh nhân vật riêng).
  const used = new Set([...ICON_NAMES.map((n) => `img/icon/${n}.png`), ...sceneKeys(sceneFiles).map((k) => scenePath(k, sceneFiles)), HERO_PATH]);
  assert.deepEqual(Object.keys(images).filter((p) => !used.has(p)), []);
  assert.ok(!existsSync(join(root, 'src', 'assets', 'img', 'char')));
  for (const m of Object.values(manifest)) for (const k of ['model', 'prompt', 'date']) assert.ok(m[k], `${m.file} ${k}`);
});

test('validateImages bắt ảnh thiếu, lệch sha256, quá dung lượng', () => {
  const broken = { ...images };
  delete broken['img/icon/clock.png'];
  broken[scenePath('phone', sceneFiles)] = { ...broken[scenePath('phone', sceneFiles)], sha256: '0'.repeat(64) };
  broken[HERO_PATH] = { ...broken[HERO_PATH], bytes: 300 * 1024 };
  const errs = validateImages(broken, manifest).join('\n');
  assert.match(errs, /thiếu img\/icon\/clock\.png/);
  assert.match(errs, /phone\.(jpg|webp): sha256 lệch/);
  assert.match(errs, /home\.jpg: 300 KB > 260 KB/);
});

test('5 nhân vật gốc, chỉ có trong hình cảnh; mọi cảnh có nhân vật và alt; mọi cảnh được dùng (AC-1-25)', () => {
  assert.deepEqual(CHARACTER_IDS, ['hina', 'sora', 'rin', 'kaito', 'ouka']);
  assert.equal(new Set(Object.values(CHARACTERS).map((c) => c.look)).size, 5);
  for (const k of SCENE_KEYS) {
    assert.ok(SCENES[k].cast.length >= 1 && SCENES[k].cast.every((c) => CHARACTERS[c]), k);
    assert.ok(SCENES[k].alt.length > 30, k);
  }
  const usedScenes = new Set(levels.flatMap((l) => l.questions).filter((q) => q.scene).map((q) => q.scene.art));
  assert.deepEqual(SCENE_KEYS.filter((k) => !usedScenes.has(k)), []);
  // Prompt tạo ảnh và trang không nhắc tác phẩm có sẵn.
  const prompts = readFileSync(join(root, 'scripts', 'art-prompts.mjs'), 'utf8') + JSON.stringify(manifest);
  assert.doesNotMatch(prompts, /slime|tensura|rimuru|tensei/i);
});

test('og.html sinh lại khớp tools/og.sha256, og.png 1200×630, không ảnh nhân vật (AC-1-24, AC-1-25)', () => {
  const site = JSON.parse(readFileSync(join(root, 'src', 'content', 'site.json'), 'utf8'));
  const html = ogHtml({ heroSrc: `../src/assets/${HERO_PATH}`, siteName: site.name });
  assert.equal(readFileSync(join(root, 'tools', 'og.html'), 'utf8'), html);
  assert.equal(createHash('sha256').update(html).digest('hex'), readFileSync(join(root, 'tools', 'og.sha256'), 'utf8').trim());
  assert.ok(html.includes('Luyện thi BJT'));
  assert.doesNotMatch(html, /img\/scene|img\/char/);
  const png = imageSize(readFileSync(join(root, 'src', 'assets', 'og.png')));
  assert.deepEqual([png.width, png.height], [1200, 630]);
});

test('phiên bản SemVer và CHANGELOG có mục đúng phiên bản (AC-1-26)', () => {
  assert.match(content.version, /^\d+\.\d+\.\d+$/);
  const log = readFileSync(join(root, 'CHANGELOG.md'), 'utf8');
  const m = log.match(/^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})$/m);
  assert.ok(m, 'có mục phiên bản');
  assert.equal(m[1], content.version, 'mục mới nhất = package.json');
  assert.ok(!Number.isNaN(Date.parse(m[2])));
  assert.match(log, /### Added/);
  assert.match(readFileSync(join(root, 'README.md'), 'utf8'), /MAJOR|PATCH/);
});

test('repo: LICENSE ghi hình AI, .gitignore chặn dist/ và .env (AC-1-16, AC-1-24)', () => {
  const lic = readFileSync(join(root, 'LICENSE'), 'utf8');
  assert.match(lic, /CC BY 4\.0|CC-BY-4\.0/);
  assert.match(lic, /Cloudflare Workers AI/);
  const gi = readFileSync(join(root, '.gitignore'), 'utf8').split('\n');
  assert.ok(gi.includes('dist/') || gi.includes('/dist/'), 'dist/');
  assert.ok(gi.includes('.env'), '.env');
  assert.ok(readdirSync(root).includes('.env.example'));
});

test('bộ icon v3 "Tranh 2D anime – nét Nhật": mọi icon giao diện tạo bằng phong cách chung (AC-1-24, v21; icon level là SVG từ v16)', () => {
  const icons = Object.entries(manifest).filter(([k]) => /^icon-/.test(k));
  assert.equal(icons.length, ICON_NAMES.length);
  assert.ok(!Object.keys(manifest).some((k) => k.startsWith('level-')), 'icon level không còn là ảnh trong manifest (v16)');
  for (const [k, m] of icons) assert.ok(m.prompt.includes('flat 2D anime cel-shaded'), `${k}: chưa tạo lại theo bộ v3`);
});

// ---- SPEC-6: mỗi câu một hình cảnh, Kaito không áo choàng, Sora băng đô, người phụ cùng phong cách ----
const OLD_SCENE_KEYS = ['meishi', 'reception', 'leaving', 'desk-pen', 'mentor-talk', 'whiteboard-talk', 'phone', 'phone-memo', 'phone-calendar',
  'phone-man', 'presentation-man', 'chart-line', 'chart-bar', 'client-meeting', 'apology', 'boss-talk'];
const NEW_SCENE_KEYS = ['phone-complaint', 'phone-deadline', 'phone-request', 'phone-reception', 'phone-name', 'proposal-feedback',
  'price-negotiation', 'boss-report', 'boss-schedule'];
const sceneQuestions = () => levels.flatMap((l) => l.questions).filter((q) => q.scene);
const allNewKeysIn = () => NEW_SCENE_KEYS.every((k) => SCENE_KEYS.includes(k));

test('mỗi câu một hình cảnh: sha256 khác nhau, khoá mới chỉ một câu dùng (AC-6-1, trạng thái trung gian)', () => {
  const shaList = SCENE_KEYS.map((k) => shas[k]);
  assert.equal(new Set(shaList).size, shaList.length, 'hai khoá có cùng file ảnh');
  for (const k of SCENE_KEYS) assert.ok([...OLD_SCENE_KEYS, ...NEW_SCENE_KEYS].includes(k), `khoá lạ ${k}`);
  for (const k of NEW_SCENE_KEYS.filter((x) => SCENE_KEYS.includes(x))) {
    assert.equal(sceneQuestions().filter((q) => q.scene.art === k).length, 1, k);
  }
});

test('mỗi câu một hình cảnh: 25 câu ↔ 25 khoá (AC-6-1, trạng thái cuối)', { todo: allNewKeysIn() ? false : 'chờ ảnh 9 khoá mới (BL-7, hạn mức Workers AI)' }, () => {
  const qs = sceneQuestions();
  assert.equal(qs.length, 25);
  assert.equal(SCENE_KEYS.length, 25);
  assert.deepEqual([...new Set(qs.map((q) => q.scene.art))].sort(), [...SCENE_KEYS].sort());
});

const BAN = (text) => text.replace(/\bno (cape|cloak|headset|headphones?)\b/gi, '');
test('Kaito không áo choàng, Sora không tai nghe trong mô tả, alt, scene.vi và prompt (AC-6-2, AC-6-3)', async () => {
  assert.match(CHARACTERS.sora.look, /băng đô/);
  const vi = [...Object.values(CHARACTERS).map((c) => c.look), ...Object.values(SCENES).map((s) => s.alt), ...sceneQuestions().map((q) => q.scene.vi)].join('\n');
  assert.doesNotMatch(vi, /áo choàng|tai nghe/i);
  for (const f of ['scripts/gen-art.mjs', 'scripts/art-prompts.mjs']) {
    const src = BAN(readFileSync(join(root, f), 'utf8'));
    assert.doesNotMatch(src, /\bcape\b|half-cape|sora-plain/i, f);
    if (f.endsWith('gen-art.mjs')) assert.doesNotMatch(src, /headset|headphone/i, f);
  }
  // Tai nghe chỉ cấm với Sora: cảnh bộ đề có thể cho nhân vật khác đeo tai nghe (tổng đài, phỏng vấn) — SPEC-7 cảnh mới.
  const P = await import('../scripts/art-prompts.mjs');
  for (const [k, sc] of Object.entries({ ...P.SCENES, ...P.MOCK_SCENES })) {
    if (!sc.cast?.includes('sora')) continue;
    for (const sentence of BAN(sc.text).split(/(?<=[.;])\s+/)) if (/\bSora\b/.test(sentence)) assert.doesNotMatch(sentence, /headset|headphone/i, k);
  }
  assert.ok(!existsSync(join(root, 'tools', 'art', 'ref', 'sora-plain.png')) || !allNewKeysIn(), 'bỏ ảnh mẫu sora-plain khi xong');
});

test('người phụ cùng phong cách: EXTRAS, ảnh tham chiếu ≤ 4, cảnh đông người, bỏ câu "vẽ đơn giản" (AC-6-4)', async () => {
  const { EXTRAS } = await import('../src/lib/art.mjs');
  const P = await import('../scripts/art-prompts.mjs');
  assert.deepEqual(Object.keys(EXTRAS), ['extra-man', 'extra-senior', 'extra-woman']);
  for (const e of Object.values(EXTRAS)) assert.ok(e.gender && e.role && e.look);
  assert.equal(Object.keys(P.SCENES).length, 25);
  assert.ok(P.SCENE_CAST_OK);
  for (const [k, s] of Object.entries(P.SCENES)) {
    assert.ok(P.sceneRefs(s).length <= 4, k);
    const text = P.scenePrompt(s);
    if (s.extras?.length || s.crowd) assert.match(text, /same chibi anime style/, k);
    if (s.crowd) assert.match(text, /different face/, k);
  }
  for (const k of ['leaving', 'chart-line', 'chart-bar', 'presentation-man']) assert.ok(P.SCENES[k].extras?.length, k);
  assert.doesNotMatch(readFileSync(join(root, 'scripts', 'art-prompts.mjs'), 'utf8'), /drawn simply|clearly not the main characters/);
  // Cảnh trong art.mjs khớp prompt (cùng nhân vật chính); ảnh tạo theo prompt mới thì manifest ghi đủ ảnh tham chiếu (kể cả extra-…).
  for (const k of SCENE_KEYS) {
    assert.ok(P.SCENES[k], k);
    const m = manifest[`scene-${k}`];
    const fresh = m.prompt === P.scenePrompt(P.SCENES[k]);
    if (fresh) assert.deepEqual([...SCENES[k].cast].sort(), [...P.SCENES[k].cast].sort(), k);
    if (fresh) assert.deepEqual(Array.isArray(m.reference) ? m.reference : JSON.parse(String(m.reference).replace(/'/g, '"')), P.sceneRefs(P.SCENES[k]).map((id) => `tools/art/ref/${id}.png`), k);
    else if (allNewKeysIn()) assert.fail(`${k}: ảnh chưa tạo lại theo prompt SPEC-6`);
  }
});

// ---- SPEC-5: bộ đề thi thử (AC-5-1 → AC-5-6). Đề 1–3 chưa soạn (bước 2–3) thì test đủ bộ ghi todo. ----
import {
  validateMockSet, validateMockSets, validateReview, releasableSets, setsFor, SET_FRAME, SET_BANDS, SET_LEVELS, SET_SIZE, bandOf,
} from '../src/lib/schema.mjs';
import { pendingScene } from '../src/lib/canonical.mjs';

const { sets, pendingScenes, site } = content;
const practiceQs = levels.flatMap((l) => l.questions);
// Bộ phát hành (SPEC-7 AC-7-4 v13): từng bộ không nháp, 80 câu verified, đợt đạt lấy mẫu.
const realSets = () => releasableSets(sets, { reports, shas, samples: content.scale?.samples }).sets;
const allSetsDone = realSets().length > 0;

test('khoá chờ ảnh: có prompt trong art-prompts, chưa có ảnh/manifest, không nằm trong SCENE_KEYS (SPEC-5 thiết kế, AC-5-6)', async () => {
  const P = await import('../scripts/art-prompts.mjs');
  const promptKeys = [...Object.keys(P.SCENES), ...Object.keys(P.MOCK_SCENES)];
  assert.ok(pendingScenes.length > 0);
  for (const k of pendingScenes) {
    assert.ok(promptKeys.includes(k), k);
    assert.ok(!SCENE_KEYS.includes(k), k);
    assert.ok(!manifest[`scene-${k}`] && !images[scenePath(k)], `${k} đã có ảnh`);
  }
  for (const k of Object.keys(P.MOCK_SCENES)) assert.ok(!Object.hasOwn(P.SCENES, k), `${k}: khoá bộ đề tách khỏi 25 cảnh câu luyện`);
  assert.ok(P.SCENE_CAST_OK);
  for (const s of Object.values(P.MOCK_SCENES)) assert.ok(P.sceneRefs(s).length <= 4);
});

test('đề mẫu bản nháp: đúng định dạng ở --draft, bị loại khỏi build thường, mỗi dạng một câu (SPEC-5 kế hoạch bước 1)', () => {
  const mau = sets.find((st) => st.id === 'de-mau');
  assert.ok(mau, 'có src/content/mock-sets/de-mau.json');
  assert.equal(mau.draft, true);
  assert.deepEqual(validateMockSet(mau, { siteName: site.name, pendingScenes }), []);
  assert.deepEqual(validateContent(content, { requireReview: false, draft: true, pendingScenes }), []);
  assert.ok(!setsFor(sets).includes(mau), 'build thường không dùng bộ nháp');
  assert.deepEqual(mau.questions.map((q) => q.type), Object.keys(QUESTION_TYPES));
  for (const q of mau.questions) {
    assert.ok(SET_LEVELS.includes(q.level), q.id);
    assert.equal(new Set(q.explanation.options).size, 4, q.id);
    if (q.scene) assert.equal(pendingScene(q, shas), q.scene.art, `${q.id}: đề mẫu dùng khoá chờ ảnh`);
  }
  // build thường (không truyền pendingScenes) từ chối khoá chờ ảnh của đề mẫu nếu nó không còn là nháp
  const asFinal = { ...content, sets: [{ ...mau, draft: false }] };
  assert.ok(validateContent(asFinal, { requireReview: false }).some((e) => /dmau-q01\.scene\.art/.test(e)));
});

test('build thường dựng từng bộ đã xong (không nháp, 80 câu verified, đợt đạt mẫu); bộ chưa xong có lý do (AC-5-5 v5, AC-7-4 v13)', () => {
  const rel = releasableSets(sets, { reports, shas, samples: content.scale?.samples });
  const nums = rel.sets.map((st) => Number(st.id.slice(3)));
  assert.deepEqual(nums, [...nums].sort((a, b) => a - b), 'theo số bộ tăng dần');
  for (const st of rel.sets) {
    assert.notEqual(st.draft, true, st.id);
    assert.equal(st.questions.length, SET_SIZE, st.id);
    for (const q of st.questions) assert.deepEqual(validateReview(q, reports, q.id, shas), [], q.id);
  }
  const numbered = sets.filter((st) => /^de-\d+$/.test(st.id));
  if (rel.sets.length < numbered.length) assert.ok(rel.reasons.length > 0, 'bộ chưa phát hành phải có lý do');
  assert.ok(existsSync(join(root, 'docs', 'research', '04-do-kho-de-thi.md')), 'nghiên cứu 04 ghi nguồn và suy luận (AC-5-4)');
});

test('mọi bộ phát hành: 80 câu, đúng dạng/thứ tự/id, khung độ khó, không trùng, mỗi câu một hình, verified đúng hash (AC-5-1 → AC-5-6 v5, AC-7-3)',
  { todo: allSetsDone ? false : 'chờ bộ đầu tiên xong hình (SPEC-7 v13)' }, () => {
    const three = realSets();
    assert.ok(three.length >= 1);
    for (const st of three) {
      assert.deepEqual(validateMockSet(st, { siteName: site.name, sceneFiles }), [], st.id);
      assert.equal(st.questions.length, SET_SIZE);
      const n = st.id.replace(/^de-/, '');
      st.questions.forEach((q, i) => assert.equal(q.id, `d${n}-q${String(i + 1).padStart(2, '0')}`));
      for (const [t, row] of Object.entries(SET_FRAME)) {
        SET_BANDS.forEach((band, j) => assert.equal(st.questions.filter((q) => q.type === t && bandOf(q.level) === band).length, row[j], `${st.id} ${t} ${band}`));
      }
      for (const q of st.questions) {
        if (q.part === 1 || q.type === '状況把握') assert.ok(sceneKeys(sceneFiles).includes(q.scene?.art), `${q.id}: hình có trong manifest`);
        assert.equal(q.review?.hash, itemHash(q, shas), q.id);
      }
    }
    assert.deepEqual(validateMockSets(three, { practice: practiceQs, siteName: site.name, shas, sceneFiles }), []);
    // không trùng khoá hay sha256 với câu khác (mọi bộ phát hành + câu luyện)
    const keys = three.flatMap((st) => st.questions).filter((q) => q.scene).map((q) => q.scene.art);
    assert.equal(new Set(keys).size, 30 * three.length);
    const practiceShas = new Set(practiceQs.filter((q) => q.scene).map((q) => shas[q.scene.art]));
    for (const k of keys) assert.ok(!practiceShas.has(shas[k]), k);
  });

test('AC-7-1: danh mục tình huống đủ cho targetSets bộ (mô phỏng plan-set từ bộ kế tiếp tới bộ mục tiêu)', async () => {
  const { planAhead, numberedSets, setNumber } = await import('../src/lib/scale.mjs');
  const dirM = new URL('../src/content/mock-sets/', import.meta.url);
  const topics = JSON.parse(readFileSync(new URL('_topics.json', dirM), 'utf8'));
  const { targetSets } = JSON.parse(readFileSync(new URL('_plan.json', dirM), 'utf8'));
  const ids = readdirSync(dirM).filter((f) => /^de-\d+\.json$/.test(f)).map((f) => ({ id: f.slice(0, -5) }));
  const last = Math.max(...numberedSets(ids).map((st) => setNumber(st.id)));
  assert.deepEqual(planAhead(topics, { from: last + 1, to: targetSets }), []);
  // SPEC-11 v8 AC-11-23: lệch lần dùng tính theo lớp `since`, nên giới hạn ≤ 8 tình huống/chủ đề áp cho từng lớp (lớp 1 như cũ).
  for (const c of [...new Set(topics.situations.map((x) => x.since ?? 1))]) {
    const sizes = Object.values(topics.situations.filter((x) => (x.since ?? 1) === c).reduce((m, x) => ({ ...m, [x.topic]: (m[x.topic] || 0) + 1 }), {}));
    assert.ok(Math.max(...sizes) <= 8, `lớp ${c}: chủ đề lớn nhất ${Math.max(...sizes)} tình huống`);
  }
});

test('AC-7-11: README kiểm định có bảng lỗi theo bộ, mỗi bộ phát hành (và mỗi bộ đánh số đang có) một dòng', () => {
  const md = readFileSync(join(root, 'docs', 'content-review', 'README.md'), 'utf8');
  const sec = md.slice(md.indexOf('## Bộ đề thi thử: lỗi theo bộ'));
  assert.ok(sec.startsWith('## Bộ đề thi thử: lỗi theo bộ'), 'có mục bảng lỗi theo bộ');
  assert.match(sec, /\| Bộ \| Trạng thái \| Vòng duyệt chữ \| Câu fail \(reviewer-a \/ reviewer-b\) \| Loại lỗi \|/);
  const rows = [...sec.matchAll(/^\| (de-\d+) \|[^|]+\| (\d+) \| (\d+) \/ (\d+) \|([^|]+)\|$/gm)].map((m) => m[1]);
  assert.equal(new Set(rows).size, rows.length, 'mỗi bộ một dòng');
  const ids = [...realSets().map((st) => st.id), ...sets.filter((st) => /^de-\d+$/.test(st.id)).map((st) => st.id)];
  for (const id of new Set(ids)) assert.ok(rows.includes(id), `${id}: có dòng trong bảng lỗi theo bộ`);
});

/* ---------------- SPEC-8: giai đoạn hình Workers AI ---------------- */

test('AC-8-3: mọi hình cảnh trong manifest có file, sha256 khớp, 1024×640 (WebP mới, JPEG cũ), ≤ 220 KB, có model/prompt/ngày', () => {
  const scenes = Object.entries(manifest).filter(([name]) => name.startsWith('scene-'));
  assert.ok(scenes.length >= SCENE_KEYS.length);
  for (const [name, m] of scenes) {
    assert.match(m.file, /^src\/assets\/img\/scene\/[a-z0-9-]+\.(webp|jpg)$/, name);
    assert.equal(m.file, `src/assets/img/scene/${name.slice(6)}.${m.file.split('.').pop()}`, `${name}: tên file = khoá`);
    const p = join(root, m.file);
    assert.ok(existsSync(p), `${name}: thiếu ${m.file}`);
    const buf = readFileSync(p);
    assert.equal(createHash('sha256').update(buf).digest('hex'), m.sha256, `${name}: sha256 lệch file`);
    const dim = imageSize(buf);
    assert.equal(dim?.type, m.file.endsWith('.webp') ? 'webp' : 'jpeg', name);
    assert.deepEqual([dim.width, dim.height], [1024, 640], name);
    assert.ok(buf.length <= 220 * 1024, `${name}: ${Math.round(buf.length / 1024)} KB > 220 KB`);
    for (const k of ['model', 'prompt', 'date']) assert.ok(m[k], `${name}: thiếu ${k}`);
    // đường dẫn ảnh của khoá lấy theo manifest (đuôi gồm cả .webp)
    assert.equal(`src/assets/${scenePath(name.slice(6), sceneFiles)}`, m.file);
  }
});

test('AC-8-7: không tệp được theo dõi hay log commit nào chứa token/account id Cloudflare; hàng đợi hình không có URL/header', async () => {
  const { execFileSync } = await import('node:child_process');
  const { queueSecretErrors } = await import('../scripts/lib/queue.mjs');
  const PATTERNS = [
    [/CLOUDFLARE_(?:API_TOKEN|ACCOUNT_ID)[ \t]*[=:][ \t]*["']?[A-Za-z0-9_-]{20,}/, 'gán giá trị token/account id'],
    [/api\.cloudflare\.com\/client\/v4\/accounts\/[0-9a-f]{32}/i, 'URL API có account id'],
    [/(?:authorization|bearer)["':\s]+(?:Bearer\s+)?[A-Za-z0-9_-]{30,}/i, 'header Authorization có token'],
  ];
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean)
    .filter((f) => !/\.(png|jpe?g|webp|pdf|ico|woff2?)$/i.test(f) && existsSync(join(root, f)));
  assert.ok(files.length > 50);
  const hits = [];
  for (const f of files) {
    const text = readFileSync(join(root, f), 'utf8');
    for (const [re, label] of PATTERNS) if (re.test(text)) hits.push(`${f}: ${label}`);
  }
  const log = execFileSync('git', ['log', '--format=%B'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  for (const [re, label] of PATTERNS) if (re.test(log)) hits.push(`git log: ${label}`);
  const queuePath = join(root, 'tools', 'art', 'gen-queue.json');
  if (existsSync(queuePath)) hits.push(...queueSecretErrors(readFileSync(queuePath, 'utf8')).map((e) => `tools/art/gen-queue.json: ${e}`));
  assert.deepEqual(hits, []);
  // mẫu quét bắt được chuỗi giả (không phải giá trị thật)
  const fake = `CLOUDFLARE_API_TOKEN=${'x'.repeat(40)}\nfetch("https://api.cloudflare.com/client/v4/accounts/${'0'.repeat(32)}/ai")`;
  assert.equal(PATTERNS.filter(([re]) => re.test(fake)).length, 2);
});

test('BL-25 (H-4/M-4): bản nháp dựng bộ đề theo số (de-2 trước de-10), bộ không đánh số xuống cuối', () => {
  const ids = releasableSets(content.sets, { draft: true }).sets.map((s) => s.id);
  const nums = ids.map((id) => Number(id.match(/^de-(\d+)$/)?.[1]) || Infinity);
  assert.deepEqual(nums, [...nums].sort((a, b) => a - b), ids.join(' '));
  assert.ok(ids.indexOf('de-2') < ids.indexOf('de-10'), ids.join(' '));
});
