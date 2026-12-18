// SPEC-8: giai đoạn hình Đề 1–10 bằng Workers AI — tạo hình khoá bộ đề, hàng đợi nhiều ngày, WebP, đăng ký khoá, duyệt, phát hành.
// Không gọi mạng, không đọc .env: hàm tạo ảnh là hàm giả, ảnh là dữ liệu giả.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { SCENES as PROMPT_SCENES, MOCK_SCENES, scenePrompt, sceneRefs, p2Errors } from '../scripts/art-prompts.mjs';
import {
  sceneJob, buildQueueItems, mergeQueue, nextBatch, runQueue, markGenerated, markRejected, markPicked, queueStatus, formatStatus,
  exhaustedKeys, queueSecretErrors, scrubSecrets, MAX_KLEIN, markRescene, MAX_RESCENE, questionCoreHash,
} from '../scripts/lib/queue.mjs';
import { SCENE_KEYS, sceneFiles, scenePath, sceneShas, sceneKeys, questionSceneAlt } from '../src/lib/art.mjs';
import { imageSize } from '../src/lib/images.mjs';
import { itemHash } from '../src/lib/canonical.mjs';
import { MOCK_SCENE_ALT } from '../src/lib/render/components.mjs';
import { validateQuestion, validateMockSets, validateReview, validateImages, releasableSets } from '../src/lib/schema.mjs';
import { prepassHash } from '../src/lib/scale.mjs';
import { questionCard } from '../src/lib/render/components.mjs';
import { createUrls } from '../src/lib/url.mjs';
import { fakeSet, fakeQuestion } from './fixtures/mock-sets.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const QUOTA_4006 = 'API 400: 4006: AiError: you have used up your daily free allocation of 10,000 neurons, please upgrade to Cloudflare\'s Workers Paid plan';
const setKey = Object.keys(MOCK_SCENES).find((k) => k.startsWith('d1-'));

/* ---------------- AC-8-1: tạo hình cho khoá bộ đề ---------------- */

test('AC-8-1: sceneJob dựng prompt + ảnh tham chiếu cho khoá MOCK_SCENES giống scenePrompt/sceneRefs; khoá câu luyện vẫn được', () => {
  const job = sceneJob(setKey);
  assert.equal(job.text, scenePrompt(MOCK_SCENES[setKey]));
  assert.deepEqual(job.refIds, sceneRefs(MOCK_SCENES[setKey]));
  assert.deepEqual([job.width, job.height], [1024, 640]);
  const practice = Object.keys(PROMPT_SCENES)[0];
  assert.equal(sceneJob(practice).text, scenePrompt(PROMPT_SCENES[practice]));
  assert.equal(sceneJob('khong-co'), null);
});

test('AC-8-1: `scene <khoá bộ đề> --dry` in đúng prompt, không gọi API (không cần .env)', () => {
  const env = { PATH: process.env.PATH, HOME: process.env.HOME };
  const out = execFileSync(process.execPath, ['scripts/gen-art.mjs', 'scene', setKey, '--dry'], { cwd: root, env, encoding: 'utf8' });
  assert.ok(out.includes(`--- scene/${setKey}`));
  assert.ok(out.includes(scenePrompt(MOCK_SCENES[setKey])));
  const bad = spawnSync(process.execPath, ['scripts/gen-art.mjs', 'scene', 'khong-co-khoa', '--dry'], { cwd: root, env, encoding: 'utf8' });
  assert.match(bad.stderr, /không có trong SCENES\/MOCK_SCENES/);
});

/* ---------------- AC-8-2: hàng đợi nhiều ngày ---------------- */

const q = (key, set, state = 'todo', extra = {}) => ({ key, set, question: null, state, attempts: 0, kleinAttempts: 0, file: null, model: null, date: null, reason: null, lastError: null, ...extra });
const KLEIN = '@cf/black-forest-labs/flux-2-klein-4b';

test('AC-8-2: queue init — khoá Đề 1–10 theo bộ rồi theo câu, bỏ dmau-* và bộ ngoài phạm vi, rồi khoá câu luyện chưa có ảnh', () => {
  const mk = (id, keys) => ({ id, questions: keys.map((k, i) => ({ id: `${id}-q${i}`, scene: k ? { art: k } : undefined })) });
  const mockScenes = { a1: {}, a2: {}, b1: {}, k1: {}, 'dmau-x': {} };
  const sets = [mk('de-2', ['b1']), mk('de-1', ['a2', null, 'a1']), mk('de-mau', ['dmau-x']), mk('de-11', ['k1'])];
  const items = buildQueueItems({ sets, mockScenes, practiceKeys: ['p1', 'p2', 'p3'], manifest: { 'scene-p2': { file: 'x' }, 'scene-a1': { file: 'src/assets/img/scene/a1.webp', model: KLEIN, date: '2026-12-16' } }, maxSet: 10 });
  assert.deepEqual(items.map((it) => it.key), ['a2', 'a1', 'b1', 'p1', 'p3']);
  assert.deepEqual(items.map((it) => it.set), ['de-1', 'de-1', 'de-2', 'practice', 'practice']);
  assert.equal(items.find((it) => it.key === 'a1').state, 'picked', 'khoá đã có ảnh trong manifest');
  assert.equal(items[0].question, 'de-1-q0');
  // chạy lại init không mất tiến độ
  const merged = mergeQueue(items, { items: [q('a2', 'de-1', 'generated', { attempts: 1, kleinAttempts: 1, file: 'tools/art/out/scene/a2-1.png' })] });
  assert.equal(merged.items[0].state, 'generated');
  assert.equal(merged.items[0].attempts, 1);
  assert.equal(merged.items.length, 5);
});

test('AC-8-2: thật — hàng đợi lập từ nội dung hiện có gồm 300 khoá Đề 1–10 + 9 khoá câu luyện, không dmau-*', async () => {
  const { loadContent } = await import('../scripts/lib/load.mjs');
  const c = loadContent(root);
  const items = buildQueueItems({ sets: c.sets, mockScenes: MOCK_SCENES, practiceKeys: Object.keys(PROMPT_SCENES), manifest: c.manifest, maxSet: 10 });
  const num = (st) => Number(st.id.slice(3));
  const setKeys = c.sets.filter((st) => /^de-([1-9]|10)$/.test(st.id)).sort((x, y) => num(x) - num(y)).flatMap((st) => st.questions.filter((x) => x.scene).map((x) => x.scene.art));
  assert.deepEqual(items.filter((it) => it.set !== 'practice').map((it) => it.key), setKeys, 'đúng thứ tự bộ → câu');
  assert.equal(items.filter((it) => it.set === 'practice').length, Object.keys(PROMPT_SCENES).filter((k) => !c.manifest[`scene-${k}`]).length);
  assert.ok(!items.some((it) => it.key.startsWith('dmau-')));
  assert.equal(new Set(items.map((it) => it.key)).size, items.length);
  const practice = items.filter((it) => it.set === 'practice').map((it) => it.key);
  for (const k of practice) assert.ok(!c.manifest[`scene-${k}`], k);
  // Còn câu luyện chờ ảnh thì chúng xếp sau bộ đề (khi cả 9 khoá đã có ảnh thì không còn câu luyện trong hàng đợi).
  if (practice.length) assert.equal(items.at(-1).set, 'practice', 'câu luyện xếp sau bộ đề');
});

test('AC-8-2: nextBatch — todo/rejected theo thứ tự, bỏ generated/picked và khoá rejected đã đủ 3 lần klein; --limit', () => {
  const queue = { items: [q('a', 'de-1', 'generated'), q('b', 'de-1'), q('c', 'de-1', 'picked'), q('d', 'de-1', 'rejected', { kleinAttempts: 1 }),
    q('e', 'de-2', 'rejected', { kleinAttempts: MAX_KLEIN }), q('f', 'de-2')] };
  assert.deepEqual(nextBatch(queue).map((it) => it.key), ['b', 'd', 'f']);
  assert.deepEqual(nextBatch(queue, { limit: 2 }).map((it) => it.key), ['b', 'd']);
  assert.deepEqual(exhaustedKeys(queue), ['e']);
  const st = queueStatus(queue);
  assert.deepEqual(st.byState, { todo: 2, generated: 1, picked: 1, rejected: 2, total: 6 });
  assert.equal(st.bySet['de-2'].total, 2);
  assert.match(formatStatus(queue), /de-1.*\n.*de-2/);
});

test('AC-8-2: hết hạn mức ở ảnh thứ k → dừng, trạng thái ghi sau mỗi ảnh; chạy lại hôm sau tiếp đúng từ k, không tạo trùng', async () => {
  let queue = { version: 1, items: ['k1', 'k2', 'k3', 'k4', 'k5'].map((k) => q(k, 'de-1')) };
  const calls = [];
  const saved = [];
  const fake = (quotaAt) => async (item) => {
    calls.push(item.key);
    if (calls.length === quotaAt) throw Object.assign(new Error(QUOTA_4006), { status: 400 });
    return { file: `tools/art/out/scene/${item.key}-1.png`, model: KLEIN };
  };
  const r1 = await runQueue(queue, { generate: fake(3), save: (x) => saved.push(structuredClone(x)), date: '2026-12-16' });
  assert.equal(r1.quotaKey, 'k3');
  assert.deepEqual(r1.generated, ['k1', 'k2']);
  assert.equal(saved.length, 2, 'ghi trạng thái sau mỗi ảnh');
  assert.deepEqual(saved[0].items.map((it) => it.state), ['generated', 'todo', 'todo', 'todo', 'todo']);
  assert.equal(r1.queue.items[2].state, 'todo', 'khoá hết hạn mức vẫn todo');
  assert.deepEqual(r1.queue.items[0], { ...q('k1', 'de-1'), state: 'generated', attempts: 1, kleinAttempts: 1, file: 'tools/art/out/scene/k1-1.png', model: KLEIN, date: '2026-12-16' });
  // hôm sau: tiếp từ k3, không gọi lại k1, k2
  queue = saved.at(-1);
  calls.length = 0;
  const r2 = await runQueue(queue, { generate: fake(0), save: () => {}, date: '2026-12-17' });
  assert.deepEqual(calls, ['k3', 'k4', 'k5']);
  assert.equal(r2.quotaKey, null);
  assert.ok(r2.queue.items.every((it) => it.state === 'generated' && it.attempts === 1));
  // lượt thứ ba không còn gì để tạo
  calls.length = 0;
  await runQueue(r2.queue, { generate: fake(0), date: '2026-12-18' });
  assert.deepEqual(calls, []);
});

test('AC-8-2: lỗi bộ lọc 3030 thử lại tối đa 3 lần; lỗi khác ghi lastError và sang khoá sau; err.quota cũng dừng', async () => {
  const queue = { items: [q('a', 'de-1'), q('b', 'de-1'), q('c', 'de-1'), q('d', 'de-1')] };
  const tries = {};
  const generate = async (item) => {
    tries[item.key] = (tries[item.key] || 0) + 1;
    if (item.key === 'a') {
      if (tries.a < 3) throw new Error('API 400: 3030: Your output has been flagged');
      return { file: 'tools/art/out/scene/a-1.png', model: KLEIN };
    }
    if (item.key === 'b') throw new Error('API 400: 3030: Your output has been flagged');
    if (item.key === 'c') throw new Error('API 500: Internal error');
    throw Object.assign(new Error('Hết hạn mức Workers AI hôm nay'), { quota: true });
  };
  const saves = [];
  const r = await runQueue(queue, { generate, save: (x) => saves.push(x), date: '2026-12-16' });
  assert.equal(tries.a, 3);
  assert.equal(r.queue.items[0].state, 'generated');
  assert.equal(tries.b, 3, '3030 ba lần thì bỏ khoá này ở lượt này');
  assert.equal(r.queue.items[1].state, 'todo');
  assert.match(r.queue.items[1].lastError, /3030/);
  assert.equal(tries.c, 1, 'lỗi khác không thử lại');
  assert.deepEqual(r.failed, ['b', 'c']);
  assert.equal(r.quotaKey, 'd');
  assert.equal(saves.length, 3);
});

test('AC-8-2: reject → tạo lại ở lượt sau; đếm lần klein (dev không tính); pick → picked', () => {
  let queue = { items: [q('a', 'de-1')] };
  for (let i = 1; i <= MAX_KLEIN; i++) {
    queue = markGenerated(queue, 'a', { file: `tools/art/out/scene/a-${i}.png`, model: KLEIN, date: '2026-12-16' });
    queue = markRejected(queue, 'a', 'sai số người', '2026-12-16');
    assert.equal(nextBatch(queue).length, i < MAX_KLEIN ? 1 : 0);
  }
  assert.equal(queue.items[0].kleinAttempts, MAX_KLEIN);
  assert.equal(queue.items[0].reason, 'sai số người');
  queue = markGenerated(queue, 'a', { file: `tools/art/out/scene/a-${MAX_KLEIN + 1}.png`, model: '@cf/black-forest-labs/flux-2-dev', date: '2026-12-17' });
  assert.equal(queue.items[0].attempts, MAX_KLEIN + 1);
  assert.equal(queue.items[0].kleinAttempts, MAX_KLEIN);
  queue = markPicked(queue, 'a', { file: 'src/assets/img/scene/a.webp', date: '2026-12-17' });
  assert.equal(queue.items[0].state, 'picked');
  assert.equal(queue.items[0].reason, null);
  assert.throws(() => markRejected(queue, 'khong-co', 'x'), /không có trong hàng đợi/);
});

test('AC-8-2/AC-8-7: hàng đợi không chứa URL API, header hay account id; chuỗi lỗi được lọc trước khi ghi', async () => {
  const acct = 'abcdef0123456789abcdef0123456789';
  const msg = `API 400: lỗi tại https://api.cloudflare.com/client/v4/accounts/${acct}/ai/run/x với Bearer tok_123456789`;
  assert.ok(!scrubSecrets(msg).includes(acct));
  assert.ok(!/api\.cloudflare\.com|tok_123/.test(scrubSecrets(msg)));
  const r = await runQueue({ items: [q('a', 'de-1')] }, { generate: async () => { throw new Error(msg); }, date: '2026-12-16' });
  assert.deepEqual(queueSecretErrors(r.queue), []);
  assert.ok(queueSecretErrors({ x: `https://api.cloudflare.com/client/v4/accounts/${acct}` }).length >= 2);
  assert.deepEqual(queueSecretErrors({ x: 'có giá trị sieu-bi-mat-123' }, ['sieu-bi-mat-123']), ['có giá trị bí mật trong .env']);
  // sha256 (64 hex) không bị coi là account id
  assert.deepEqual(queueSecretErrors({ sha256: 'a'.repeat(64) }), []);
});

/* ---------------- AC-8-3: WebP ---------------- */

/** Đầu file WebP VP8X tối thiểu (đủ cho imageSize). */
const webpHeader = (w, h) => {
  const b = Buffer.alloc(30);
  b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(22, 4); b.write('WEBP', 8, 'latin1'); b.write('VP8X', 12, 'latin1');
  b.writeUInt32LE(10, 16); b.writeUIntLE(w - 1, 24, 3); b.writeUIntLE(h - 1, 27, 3);
  return b;
};

test('AC-8-3: imageSize đọc WebP (VP8X); scenePath theo manifest (.webp), mặc định .jpg cho ảnh cũ', () => {
  assert.deepEqual(imageSize(webpHeader(1024, 640)), { type: 'webp', width: 1024, height: 640 });
  const files = sceneFiles({ 'scene-x1': { file: 'src/assets/img/scene/x1.webp' }, 'scene-meishi': { file: 'src/assets/img/scene/meishi.jpg' }, 'icon-star': { file: 'src/assets/img/icon/star.png' } });
  assert.deepEqual(files, { x1: 'img/scene/x1.webp', meishi: 'img/scene/meishi.jpg' });
  assert.equal(scenePath('x1', files), 'img/scene/x1.webp');
  assert.equal(scenePath('meishi'), 'img/scene/meishi.jpg');
  assert.equal(scenePath('meishi', files), 'img/scene/meishi.jpg');
});

test('AC-8-3: validateImages — ảnh WebP có dòng manifest đúng sha, quá 220 KB hoặc dòng manifest thiếu file là lỗi', () => {
  const sha = 'b'.repeat(64);
  const manifest = { 'scene-x1': { file: 'src/assets/img/scene/x1.webp', sha256: sha, model: KLEIN, prompt: 'p', date: '2026-12-16' } };
  const img = { 'img/scene/x1.webp': { sha256: sha, width: 1024, height: 640, bytes: 60 * 1024 } };
  const relevant = (errs) => errs.filter((e) => e.includes('x1'));
  assert.deepEqual(relevant(validateImages(img, manifest)), []);
  assert.match(relevant(validateImages({ 'img/scene/x1.webp': { ...img['img/scene/x1.webp'], bytes: 221 * 1024 } }, manifest)).join(), /> 220 KB/);
  assert.match(relevant(validateImages({}, manifest)).join(), /thiếu img\/scene\/x1\.webp/);
});

test('AC-8-3: imgtool.py webp xuất đúng 1024×640 ≤ 220 KB (cần Python Pillow; bỏ qua nếu máy không có)', (t) => {
  const has = spawnSync('python3', ['-c', 'import PIL'], { encoding: 'utf8' });
  if (has.status !== 0) return t.skip('không có Python Pillow');
  const dir = mkdtempSync(join(tmpdir(), 'bjt-webp-'));
  try {
    const src = join(dir, 'in.png');
    execFileSync('python3', ['-c', `from PIL import Image\nImage.effect_noise((900, 1300), 60).convert("RGB").save(${JSON.stringify(src)})`]);
    const dest = join(dir, 'out.webp');
    execFileSync('python3', ['-I', join(root, 'scripts', 'imgtool.py'), 'webp', src, dest, '1024', '640', '220'], { stdio: 'pipe' });
    const buf = readFileSync(dest);
    assert.deepEqual([imageSize(buf).type, imageSize(buf).width, imageSize(buf).height], ['webp', 1024, 640]);
    assert.ok(statSync(dest).size <= 220 * 1024);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ---------------- AC-8-4: đăng ký khoá ---------------- */

const fakeImg = (seed) => ({ sha256: createHash('sha256').update(seed).digest('hex'), width: 1024, height: 640, bytes: 50000 });

test('AC-8-4: khoá bộ đề có ảnh pick là khoá hợp lệ khi build thường; khoá chưa có ảnh chỉ nhận khi --draft', () => {
  const qn = { ...fakeQuestion('場面把握', 'd1-q01', 'J4', 1), scene: { art: 'd1-moi', vi: 'Kaito cầm hộp' } };
  assert.match(validateQuestion(qn).join(), /scene\.art/, 'chưa có ảnh: build thường từ chối');
  assert.deepEqual(validateQuestion(qn, 'x', { pendingScenes: ['d1-moi'] }), [], 'bản nháp nhận khoá chờ ảnh');
  const files = { 'd1-moi': 'img/scene/d1-moi.webp' };
  assert.deepEqual(validateQuestion(qn, 'x', { sceneFiles: files }), [], 'có ảnh pick: hợp lệ không cần --draft');
  assert.deepEqual(sceneKeys(files), [...SCENE_KEYS, 'd1-moi']);
  assert.deepEqual(sceneKeys(), [...SCENE_KEYS]);
});

test('AC-8-4: hash canonical câu bộ đề gồm khoá@sha256(ảnh); đổi ảnh → hash đổi; câu luyện giữ nguyên hash', () => {
  const qn = { ...fakeQuestion('場面把握', 'd1-q01', 'J4', 1), scene: { art: 'd1-moi', vi: 'Kaito cầm hộp' } };
  const files = { 'd1-moi': 'img/scene/d1-moi.webp' };
  const images = { 'img/scene/d1-moi.webp': fakeImg('v1'), 'img/scene/meishi.jpg': fakeImg('meishi') };
  assert.throws(() => itemHash(qn, sceneShas(images)), /Thiếu ảnh cảnh/, 'không truyền files: khoá bộ đề chưa có hash');
  const h1 = itemHash(qn, sceneShas(images, files));
  const h2 = itemHash(qn, sceneShas({ ...images, 'img/scene/d1-moi.webp': fakeImg('v2') }, files));
  assert.notEqual(h1, h2);
  const practice = { id: 'j4-q99', scene: { art: 'meishi', vi: 'x' }, stem: 'a' };
  assert.equal(itemHash(practice, sceneShas(images, { ...files, meishi: 'img/scene/meishi.jpg' })), itemHash(practice, sceneShas(images)));
  assert.equal(sceneShas(images, files)['d1-moi'], fakeImg('v1').sha256);
});

test('AC-8-4: thẻ câu bộ đề hiện ảnh WebP theo manifest, alt = scene.vi; câu luyện giữ alt viết tay', () => {
  const qn = { ...fakeQuestion('場面把握', 'd1-q01', 'J4', 1), scene: { art: 'd1-moi', vi: 'Kaito cầm một thùng các-tông' } };
  const ctx = { urls: createUrls('https://example.test/bjt-learn/'), images: { 'img/scene/d1-moi.webp': fakeImg('v1') }, sceneFiles: { 'd1-moi': 'img/scene/d1-moi.webp' } };
  const html = questionCard(ctx, qn, { index: 1, names: {} });
  assert.match(html, /<img class="scene-img" src="\/bjt-learn\/assets\/img\/scene\/d1-moi\.webp" width="1024" height="640" alt="Kaito cầm một thùng các-tông"/);
  const pending = questionCard({ ...ctx, sceneFiles: {} }, qn, { index: 1, names: {} });
  assert.match(pending, /scene-ph/);
  assert.equal(questionSceneAlt({ scene: { art: 'meishi', vi: 'khác' } }), questionSceneAlt({ scene: { art: 'meishi' } }));
  assert.notEqual(questionSceneAlt({ scene: { art: 'meishi', vi: 'khác' } }), 'khác');
});

/* ---------------- AC-8-5, AC-8-6: duyệt theo hash gồm ảnh, phát hành 10 bộ (dữ liệu giả) ---------------- */

/** 10 bộ giả, mỗi câu có hình có ảnh WebP giả riêng + 2 reviewer pass theo hash gồm ảnh; mẫu reviewer 3 đợt 1–2 đạt. */
function tenImagedSets() {
  const sets = Array.from({ length: 10 }, (_, i) => fakeSet(`de-${i + 1}`, i * 100));
  const images = {};
  const files = {};
  for (const st of sets) for (const qn of st.questions) if (qn.scene) {
    qn.scene.vi = `Cảnh của câu ${qn.id}`;
    files[qn.scene.art] = `img/scene/${qn.scene.art}.webp`;
    images[files[qn.scene.art]] = fakeImg(qn.scene.art);
  }
  const shas = sceneShas(images, files);
  const reports = { 'reviewer-a': [], 'reviewer-b': [] };
  for (const st of sets) for (const qn of st.questions) {
    const hash = itemHash(qn, shas);
    for (const r of Object.keys(reports)) reports[r].push({ itemId: qn.id, reviewer: r, result: 'pass', hash, date: '2026-12-20' });
    qn.review = { status: 'verified', by: ['reviewer-a', 'reviewer-b'], hash, date: '2026-12-20' };
  }
  const sampleOf = (wave, from) => ({ wave, seed: 1, items: sets.slice(from, from + 5).flatMap((st) => st.questions.slice(0, 8).map((x) => x.id)), fails: [], date: '2026-12-20' });
  return { sets, images, files, shas, reports, samples: [sampleOf(1, 0), sampleOf(2, 5)] };
}

test('AC-8-5: câu có hình cần 2 dòng pass theo hash gồm ảnh; dòng pre-pass (hash không ảnh) không thay được; đổi ảnh thì phải duyệt lại', () => {
  const { sets, images, files, shas, reports } = tenImagedSets();
  const qn = sets[0].questions.find((x) => x.scene);
  assert.deepEqual(validateReview(qn, reports, qn.id, shas), []);
  const pre = prepassHash(qn, MOCK_SCENES[setKey]);
  const withPre = { ...reports, 'reviewer-b': reports['reviewer-b'].map((r) => (r.itemId === qn.id ? { ...r, hash: pre } : r)) };
  assert.match(validateReview(qn, withPre, qn.id, shas).join(), /hash lệch/);
  const changed = sceneShas({ ...images, [files[qn.scene.art]]: fakeImg('ảnh mới') }, files);
  assert.match(validateReview(qn, reports, qn.id, changed).join(), /cần duyệt lại/);
});

test('AC-8-6: Đề 1–10 có ảnh và verified → build thường phát hành 10 bộ (đợt 1–2), bộ draft không lên; trang bộ đề hiện WebP, alt không lộ cảnh (SPEC-9)', async () => {
  const { sets, images, files, shas, reports, samples } = tenImagedSets();
  const draft = { ...fakeSet('de-11', 2000), draft: true };
  const all = [...sets, draft];
  // build thường không cần pendingScenes: mọi khoá đều có ảnh pick
  const errs = validateMockSets(all.filter((st) => !st.draft), { siteName: 'BJT-Learn', shas, sceneFiles: files });
  assert.deepEqual(errs, []);
  const rel = releasableSets(all, { reports, shas, samples });
  assert.deepEqual(rel.sets.map((st) => st.id), sets.map((st) => st.id));
  // một ảnh bị thay sau khi duyệt → chỉ bộ đó không phát hành, các bộ khác vẫn lên (SPEC-7 v13)
  const k = sets[6].questions.find((x) => x.scene).scene.art;
  const rel2 = releasableSets(all, { reports, shas: sceneShas({ ...images, [files[k]]: fakeImg('thay') }, files), samples });
  assert.deepEqual(rel2.sets.map((st) => st.id), sets.filter((_, i) => i !== 6).map((st) => st.id));
  assert.match(rel2.reasons.join(), /de-7: 1 câu chưa kiểm định/);

  const { loadContent } = await import('../scripts/lib/load.mjs');
  const { buildSite } = await import('../src/lib/site.mjs');
  const c = loadContent(root);
  const site = buildSite({ ...c, sets: rel.sets, images: { ...c.images, ...images }, sceneFiles: { ...c.sceneFiles, ...files } }, { siteUrl: 'https://example.test/bjt-learn/' });
  const pages = Object.fromEntries(site.map((f) => [f.path, f.content]));
  assert.ok(pages['thi-thu/de-10/index.html']);
  assert.ok(!pages['thi-thu/de-11/index.html']);
  const html = pages['thi-thu/de-1/index.html'];
  const imgs = [...html.matchAll(/<img class="scene-img"[^>]*>/g)].map((m) => m[0]);
  assert.equal(imgs.length, sets[0].questions.filter((x) => x.scene).length);
  for (const qn of sets[0].questions.filter((x) => x.scene)) {
    assert.ok(imgs.some((tag) => tag.includes(`img/scene/${qn.scene.art}.webp`) && tag.includes(`alt="${MOCK_SCENE_ALT}"`)), qn.id);
    assert.ok(html.includes(`<p class="scene-note"><b>Hình minh hoạ (mô phỏng):</b> ${qn.scene.vi}</p>`), `${qn.id}: mô tả trong phần đáp án`);
  }
  assert.ok(!imgs.some((tag) => /alt="Cảnh của câu/.test(tag)), 'alt chế độ thi không tả cảnh');
  assert.ok(!html.includes('scene-ph'));
});

test('AC-8-9: cảnh Đề 2–10 có câu "đồ vật trống", Đề 1/đề mẫu/câu luyện giữ prompt cũ; prompt ≤ 2048 ký tự', async () => {
  const P = await import('../scripts/art-prompts.mjs');
  const keys = Object.keys(MOCK_SCENES);
  const late = keys.filter((k) => /^d([2-9]|10)-/.test(k));
  assert.equal(late.length, 270);
  for (const k of late.filter((k) => !MOCK_SCENES[k].p2)) assert.ok(scenePrompt(MOCK_SCENES[k]).endsWith(P.BLANK_PROPS), k);
  for (const k of keys.filter((k) => !/^d([2-9]|10)-/.test(k))) assert.ok(!scenePrompt(MOCK_SCENES[k]).includes(P.BLANK_PROPS), k);
  for (const k of Object.keys(PROMPT_SCENES)) assert.ok(!scenePrompt(PROMPT_SCENES[k]).includes(P.BLANK_PROPS), k);
  for (const re of [/no letters/, /no numbers/, /no logos/, /Clocks have no numerals/, /catalogues/, /calendars/, /cuffs/, /Plain walls: no clocks/, /one handset/]) assert.match(P.BLANK_PROPS, re);
  for (const k of keys) assert.ok(scenePrompt(MOCK_SCENES[k]).length <= 2048, `${k}: prompt dài quá 2048`);
});

test('AC-8-10: khoá có p2 dùng prompt kiểu B (không BLANK_PROPS, không "Image 1 is"), p2 đúng luật; khoá không p2 giữ prompt cũ', async () => {
  const P = await import('../scripts/art-prompts.mjs');
  const spec = { cast: ['hina'], extras: ['extra-man'], blank: true, text: 'cũ', p2: 'Office. Exactly two people. On the LEFT: a young woman (reference image 1) waves. On the RIGHT: a young man (reference image 2) sits.' };
  const p = scenePrompt(spec);
  assert.equal(p, `${P.SCENE_STYLE_B} ${spec.p2} ${P.SCENE_ENV_B}`);
  assert.ok(!p.includes(P.BLANK_PROPS) && !/Image 1 is/.test(p));
  assert.deepEqual(P.p2Errors(spec), []);
  assert.match(P.p2Errors({ ...spec, p2: `${spec.p2} Nobody else.` }).join(), /câu cấm/);
  assert.match(P.p2Errors({ ...spec, p2: spec.p2.replace(' (reference image 2)', '') }).join(), /thiếu \(reference image 2\)/);
  assert.match(P.p2Errors({ ...spec, p2: `${spec.p2} A woman (reference image 3).` }).join(), /reference image 3 ngoài/);
  assert.match(P.p2Errors({ ...spec, p2: spec.p2.replace('Exactly', 'Just') }).join(), /Exactly/);
  assert.match(P.p2Errors({ ...spec, p2: `${spec.p2} ${'x'.repeat(2048)}` }).join(), /2048/);
  assert.ok(!/\b(no|not|nobody|nothing)\b/i.test(P.SCENE_STYLE_B + P.SCENE_ENV_B), 'khuôn B không có câu cấm');
  const { p2: _p, ...old } = spec;
  assert.ok(scenePrompt(old).endsWith(P.BLANK_PROPS), 'không p2 → prompt cũ');
  assert.match(P.p2Errors({ ...spec, p2: spec.p2.replace('Exactly two', 'Exactly the') }).join(), /Exactly/);
  // Mọi p2 thật trong MOCK_SCENES đúng luật; khoá p2 đã picked thì manifest.prompt = prompt hiện tại
  const { readFileSync: rf, existsSync: ex } = await import('node:fs');
  const qf = new URL('../tools/art/gen-queue.json', import.meta.url);
  const queue = ex(qf) ? JSON.parse(rf(qf, 'utf8')) : { items: [] };
  const manifest = JSON.parse(rf(new URL('../tools/art/manifest.json', import.meta.url), 'utf8'));
  const state = new Map(queue.items.map((it) => [it.key, it.state]));
  assert.ok(Object.values(MOCK_SCENES).some((x) => x.p2), 'có ít nhất một khoá p2 (kiểm dữ liệu thật)');
  for (const [k, s] of Object.entries(MOCK_SCENES)) {
    if (!s.p2) continue;
    assert.deepEqual(P.p2Errors(s), [], k);
    if (state.get(k) === 'picked') assert.equal(manifest[`scene-${k}`]?.prompt, scenePrompt(s), `${k}: ảnh picked không phải ảnh prompt p2`);
  }
});

test('AC-8-12: MAX_KLEIN = 4 — khoá có 3 lần klein vẫn tạo lại, 4 lần thì hết; khoá rejected có p2 đã viết lại cho lượt 4', () => {
  assert.equal(MAX_KLEIN, 4);
  const queue = { items: [q('a', 'de-3', 'rejected', { kleinAttempts: 3 }), q('b', 'de-3', 'rejected', { kleinAttempts: 4 }), q('c', 'de-4', 'rejected', { kleinAttempts: 2 })] };
  assert.deepEqual(nextBatch(queue).map((it) => it.key), ['a', 'c']);
  assert.deepEqual(exhaustedKeys(queue), ['b']);
  const real = JSON.parse(readFileSync(join(root, 'tools/art/gen-queue.json'), 'utf8'));
  const rej = real.items.filter((it) => it.state === 'rejected' && MOCK_SCENES[it.key]?.p2);
  // AC-8-12 chỉ chặn trước lúc pack: khi hàng đợi không còn khoá rejected có p2 (đã pick hết) thì phần dữ liệu thật không có gì để kiểm.
  for (const it of rej) {
    const p2 = MOCK_SCENES[it.key].p2;
    if (/\b(suit|blazer|jacket)s?\b/i.test(p2)) assert.match(p2, /plain round buttons/i, `${it.key}: cảnh có vest cần câu nút tay áo`);
    for (const obj of ['printer', 'copier', 'photocopier', 'laptop', 'truck', 'van', 'car', 'bus', 'box']) {
      if (!new RegExp(`\\b${obj}(e?s)?\\b`, 'i').test(p2)) continue;
      const sentences = p2.split(/(?<=\.)\s+/).filter((x) => new RegExp(`\\b${obj}(e?s)?\\b`, 'i').test(x));
      assert.ok(sentences.some((x) => /\bplain\b/i.test(x)), `${it.key}: cần câu ${obj} mặt trước trơn`);
    }
    assert.deepEqual(p2Errors(MOCK_SCENES[it.key]), [], it.key);
    assert.ok(scenePrompt(MOCK_SCENES[it.key]).length <= 2048, it.key);
  }
});

test('AC-8-13: markRescene — khoá rejected đếm lại lần klein, 1 lần/khoá; khoá đổi cảnh không còn nhắc đồ vật đã bỏ', () => {
  assert.equal(MAX_RESCENE, 1);
  let queue = { items: [q('a', 'de-8', 'rejected', { attempts: 4, kleinAttempts: 4 }), q('b', 'de-8', 'picked'), q('c', 'de-8', 'generated')] };
  assert.deepEqual(nextBatch(queue).map((it) => it.key), []);
  const core = 'a'.repeat(64);
  assert.throws(() => markRescene(queue, 'a', 'bỏ thực đơn', 'x'), /cần questionCoreHash/);
  queue = markRescene(queue, 'a', 'bỏ thực đơn', '2026-12-18', { core });
  assert.deepEqual([queue.items[0].state, queue.items[0].kleinAttempts, queue.items[0].attempts, queue.items[0].rescenes, queue.items[0].core, queue.items[0].resceneReason, queue.items[0].reason], ['rejected', 0, 4, 1, core, 'bỏ thực đơn', 'bỏ thực đơn (lý do trước: —)']);
  const withOld = markRescene({ items: [q('e', 'de-8', 'rejected', { reason: 'chữ giả trên menu' })] }, 'e', 'bỏ menu', 'x', { core });
  assert.equal(withOld.items[0].reason, 'bỏ menu (lý do trước: chữ giả trên menu)');
  assert.deepEqual(nextBatch(queue).map((it) => it.key), ['a']);
  assert.throws(() => markRescene(queue, 'a', 'lần 2', 'x', { core }), /đã đổi cảnh 1 lần/);
  assert.throws(() => markRescene(queue, 'b', 'x', 'x', { core }), /chỉ đổi cảnh khoá đang rejected/);
  assert.throws(() => markRescene(queue, 'c', 'x', 'x', { core }), /chỉ đổi cảnh khoá đang rejected/);
  assert.throws(() => markRescene({ items: [q('d', 'de-8', 'rejected')] }, 'd', '', 'x', { core }), /cần lý do/);
  const base = { stem: 's', options: ['a', 'b'], answer: 1, audio: [{ text: 't' }], scene: { vi: 'x' }, explanation: { correct: 'e' } };
  assert.equal(questionCoreHash(base), questionCoreHash({ ...base, scene: { vi: 'khác' }, explanation: { correct: 'khác' } }), 'scene.vi/explanation không vào core');
  for (const ch of [{ stem: 's2' }, { options: ['a', 'c'] }, { answer: 0 }, { audio: [{ text: 'u' }] }]) assert.notEqual(questionCoreHash(base), questionCoreHash({ ...base, ...ch }));
  const real = JSON.parse(readFileSync(join(root, 'tools/art/gen-queue.json'), 'utf8'));
  const resc = real.items.filter((it) => it.rescenes);
  assert.ok(resc.length > 0, 'có khoá đã đổi cảnh');
  const banned = /\b(catalog(ue)?s?|menus?|newsletters?|leaflets?)\b|ca-ta-lô|thực đơn|bản tin/i;
  for (const it of resc) {
    const set = JSON.parse(readFileSync(join(root, `src/content/mock-sets/${it.set}.json`), 'utf8'));
    const qq = (set.questions || set.items).find((x) => x.scene?.art === it.key);
    assert.equal(questionCoreHash(qq), it.core, `${it.key}: đổi cảnh không được đổi stem/options/answer/audio`);
    assert.ok(!banned.test(qq.scene.vi), `${it.key}: scene.vi còn nhắc đồ vật đã bỏ`);
    assert.ok(!banned.test(MOCK_SCENES[it.key].p2), `${it.key}: p2 còn nhắc đồ vật đã bỏ`);
    assert.deepEqual(p2Errors(MOCK_SCENES[it.key]), [], it.key);
  }
});
