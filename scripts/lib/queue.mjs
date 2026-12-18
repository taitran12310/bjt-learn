// Hàng đợi tạo hình nhiều ngày (SPEC-8 mục 3, AC-8-1, AC-8-2): hàm thuần + vòng chạy nhận hàm tạo ảnh từ ngoài (test dùng API giả).
// File tools/art/gen-queue.json chỉ chứa khoá, trạng thái, đường dẫn ảnh nháp, model, ngày, số lần, lý do — KHÔNG chứa account id,
// token hay URL API (AC-8-7): mọi chuỗi ghi vào đều qua scrubSecrets, và queueSecretErrors chặn trước khi ghi file.
import { createHash } from 'node:crypto';
import { isQuotaError } from './gen.mjs';
import { SCENES, MOCK_SCENES, scenePrompt, sceneRefs } from '../art-prompts.mjs';

export const QUEUE_STATES = Object.freeze(['todo', 'generated', 'picked', 'rejected']);
/** Số lần tạo tối đa với klein cho một khoá bị loại; sau đó dùng flux-2-dev (≤ 2 ảnh/bộ) hoặc sửa prompt (SPEC-8 mục 6). */
export const MAX_KLEIN = 4; // SPEC-8 v7: thêm một lượt klein (người dùng 2026-12-18)
/** Lỗi bộ lọc 3030: thử lại tối đa 3 lần cho mỗi ảnh như lệnh scene. */
export const FILTER_TRIES = 3;
export const SCENE_SIZE = Object.freeze({ width: 1024, height: 640 });

/**
 * Việc tạo một hình cảnh (AC-8-1): prompt + nhân vật/người phụ làm ảnh tham chiếu, cho khoá câu luyện (SCENES) hoặc bộ đề (MOCK_SCENES).
 * Cùng hàm cho `scene <khoá>`, `scene --dry` và `queue run`, nên --dry in đúng cái được gửi đi. null nếu không có khoá.
 */
export function sceneJob(key, tables = { SCENES, MOCK_SCENES }) {
  const spec = tables.SCENES?.[key] ?? tables.MOCK_SCENES?.[key];
  if (!spec) return null;
  return { key, text: scenePrompt(spec), refIds: sceneRefs(spec), ...SCENE_SIZE };
}

const setNum = (id) => Number(/^de-(\d+)$/.exec(id ?? '')?.[1]) || 0;

/**
 * Danh sách khoá ban đầu: khoá MOCK_SCENES của các bộ de-1..de-maxSet (bỏ dmau-*), theo bộ rồi theo thứ tự câu; sau đó khoá SCENES
 * (câu luyện) chưa có dòng `scene-<khoá>` trong manifest. Khoá bộ đề đã có ảnh trong manifest vào thẳng `picked`.
 */
export function buildQueueItems({ sets = [], mockScenes = MOCK_SCENES, practiceKeys = Object.keys(SCENES), manifest = {}, maxSet = 10 }) {
  const items = [];
  const seen = new Set();
  const ordered = sets.filter((st) => setNum(st?.id) >= 1 && setNum(st.id) <= maxSet).sort((a, b) => setNum(a.id) - setNum(b.id));
  for (const st of ordered) {
    for (const q of st.questions || []) {
      const key = q?.scene?.art;
      if (!key || key.startsWith('dmau-') || !mockScenes[key] || seen.has(key)) continue;
      seen.add(key);
      items.push(newItem(key, st.id, q.id, manifest));
    }
  }
  for (const key of practiceKeys) {
    if (seen.has(key) || manifest[`scene-${key}`]) continue;
    seen.add(key);
    items.push(newItem(key, 'practice', null, manifest));
  }
  return items;
}

function newItem(key, set, question, manifest) {
  const m = manifest[`scene-${key}`];
  return {
    key, set, question, state: m ? 'picked' : 'todo', attempts: 0, kleinAttempts: 0,
    file: m?.file ?? null, model: m?.model ?? null, date: m?.date ?? null, reason: null, lastError: null,
  };
}

/** `queue init` chạy lại không mất tiến độ: khoá đã có trong hàng đợi giữ trạng thái/lần tạo, khoá mới thêm vào, thứ tự theo danh sách mới. */
export function mergeQueue(fresh, existing) {
  const old = new Map((existing?.items || []).map((it) => [it.key, it]));
  return { version: 1, items: fresh.map((it) => (old.has(it.key) ? { ...it, ...old.get(it.key), set: it.set, question: it.question } : it)) };
}

/** Khoá được tạo ở lượt này: `todo`/`rejected` theo thứ tự, bỏ `generated`/`picked` và khoá bị loại đã đủ MAX_KLEIN lần klein. */
export function nextBatch(queue, { limit = Infinity, maxKlein = MAX_KLEIN } = {}) {
  return (queue?.items || [])
    .filter((it) => it.state === 'todo' || (it.state === 'rejected' && (it.kleinAttempts || 0) < maxKlein))
    .slice(0, limit);
}

/** Khoá bị loại đã hết lượt klein: cần flux-2-dev (≤ 2/bộ) hoặc sửa prompt, rồi báo người dùng nếu vẫn không được. */
export const exhaustedKeys = (queue, maxKlein = MAX_KLEIN) => (queue?.items || [])
  .filter((it) => it.state === 'rejected' && (it.kleinAttempts || 0) >= maxKlein).map((it) => it.key);

const update = (queue, key, fn) => {
  if (!(queue?.items || []).some((it) => it.key === key)) throw new Error(`Khoá "${key}" không có trong hàng đợi`);
  return { ...queue, items: queue.items.map((it) => (it.key === key ? fn(it) : it)) };
};

export const isKlein = (model) => /klein/.test(String(model ?? ''));

/** (SPEC-8 v5) `candidates`: mọi ứng viên của lần tạo này (vast --seeds N); không có thì bỏ danh sách cũ. */
export const markGenerated = (queue, key, { file, model, date, candidates }) => update(queue, key, ({ candidates: _old, ...it }) => ({
  ...it, state: 'generated', file: scrubSecrets(file), model: scrubSecrets(model), date,
  ...(candidates ? { candidates: candidates.map(scrubSecrets) } : {}),
  attempts: (it.attempts || 0) + 1, kleinAttempts: (it.kleinAttempts || 0) + (isKlein(model) ? 1 : 0), lastError: null,
}));
export const markRejected = (queue, key, reason, date) => update(queue, key, (it) => ({ ...it, state: 'rejected', reason: scrubSecrets(reason), date }));
/** (SPEC-8 v9) Đổi cảnh: khoá `rejected` đã viết lại `scene.vi` + `p2` (bỏ đồ vật hay bị vẽ chữ) được đếm lại lần klein từ 0, tối đa 1 lần mỗi khoá. */
export const MAX_RESCENE = 1;
/** Hash phần câu hỏi không được đổi khi đổi cảnh: stem, options, answer, audio. */
export const questionCoreHash = (q) => createHash('sha256').update(JSON.stringify([q.stem ?? null, q.options, q.answer, q.audio ?? null])).digest('hex');
export const markRescene = (queue, key, reason, date, { core } = {}) => update(queue, key, (it) => {
  if (it.state !== 'rejected') throw new Error(`${key}: chỉ đổi cảnh khoá đang rejected (đang ${it.state})`);
  if ((it.rescenes || 0) >= MAX_RESCENE) throw new Error(`${key}: đã đổi cảnh ${MAX_RESCENE} lần`);
  if (!reason) throw new Error(`${key}: cần lý do đổi cảnh`);
  if (!/^[0-9a-f]{64}$/.test(core || '')) throw new Error(`${key}: cần questionCoreHash của câu lúc đổi cảnh`);
  return { ...it, kleinAttempts: 0, rescenes: (it.rescenes || 0) + 1, core, resceneReason: scrubSecrets(reason),
    reason: scrubSecrets(`${reason} (lý do trước: ${it.reason || '—'})`), date };
});
export const markPicked = (queue, key, { file, date, model }) => update(queue, key, (it) => ({
  ...it, state: 'picked', file: scrubSecrets(file), date, model: scrubSecrets(model ?? it.model), reason: null,
}));
export const markError = (queue, key, message, date) => update(queue, key, (it) => ({ ...it, lastError: scrubSecrets(message), date }));

/** Số khoá theo trạng thái và theo bộ (`queue status`). */
export function queueStatus(queue) {
  const blank = () => Object.fromEntries([...QUEUE_STATES.map((s) => [s, 0]), ['total', 0]]);
  const byState = blank();
  const bySet = {};
  for (const it of queue?.items || []) {
    byState[it.state] += 1;
    byState.total += 1;
    bySet[it.set] ??= blank();
    bySet[it.set][it.state] += 1;
    bySet[it.set].total += 1;
  }
  return { byState, bySet, exhausted: exhaustedKeys(queue) };
}

export function formatStatus(queue) {
  const { byState, bySet, exhausted } = queueStatus(queue);
  const row = (name, c) => `${name.padEnd(10)} ${QUEUE_STATES.map((s) => String(c[s]).padStart(10)).join('')}${String(c.total).padStart(7)}`;
  return [
    `${'Bộ'.padEnd(10)} ${QUEUE_STATES.map((s) => s.padStart(10)).join('')}${'tổng'.padStart(7)}`,
    ...Object.entries(bySet).map(([set, c]) => row(set, c)),
    row('Tất cả', byState),
    ...(exhausted.length ? [`Đã ${MAX_KLEIN} lần klein (dùng flux-2-dev ≤ 2/bộ hoặc sửa prompt): ${exhausted.join(', ')}`] : []),
  ].join('\n');
}

/** Xoá giá trị dạng bí mật khỏi chuỗi trước khi ghi hàng đợi/log: URL API Cloudflare, "Bearer …", chuỗi hex 32 ký tự (account id). */
export function scrubSecrets(text) {
  if (text === null || text === undefined) return text;
  return String(text)
    .replace(/https?:\/\/api\.cloudflare\.com\/\S*/gi, '[cloudflare-api]')
    .replace(/Bearer\s+\S+/gi, '[ẩn]')
    .replace(/\b[0-9a-f]{32}\b/gi, '[ẩn]');
}

/** Lỗi nếu nội dung hàng đợi có URL API, header Authorization, account id hay giá trị bí mật đã biết (AC-8-7). */
export function queueSecretErrors(json, secrets = []) {
  const s = typeof json === 'string' ? json : JSON.stringify(json);
  const errors = [];
  if (/api\.cloudflare\.com|\/client\/v4\//i.test(s)) errors.push('có URL API Cloudflare');
  if (/authorization|bearer\s/i.test(s)) errors.push('có header Authorization');
  if (/\b[0-9a-f]{32}\b/i.test(s)) errors.push('có chuỗi hex 32 ký tự (dạng account id)');
  for (const v of secrets) if (v && String(v).length >= 8 && s.includes(String(v))) errors.push('có giá trị bí mật trong .env');
  return errors;
}

/**
 * Chạy một lượt (AC-8-2): mỗi khoá 1 ảnh. generate(item) → { file, model } (ảnh đã ghi ra đĩa); save(queue) được gọi sau MỖI ảnh
 * (và sau mỗi lỗi) để dừng giữa chừng không mất gì. Lỗi bộ lọc 3030 thử lại tới FILTER_TRIES lần; hết hạn mức (err.quota hoặc
 * isQuotaError) thì dừng ngay, khoá đó vẫn `todo`/`rejected` để hôm sau tạo tiếp đúng chỗ. Lỗi khác: ghi lastError, sang khoá sau.
 * Trả về { queue, generated: [khoá], failed: [khoá], quotaKey }.
 */
export async function runQueue(queue, { generate, save = () => {}, limit = Infinity, date, log = () => {} }) {
  let q = queue;
  const generated = [];
  const failed = [];
  let quotaKey = null;
  for (const item of nextBatch(q, { limit })) {
    let result;
    let error;
    for (let attempt = 1; attempt <= FILTER_TRIES; attempt += 1) {
      try {
        result = await generate(item);
        error = null;
        break;
      } catch (err) {
        error = err;
        if (attempt < FILTER_TRIES && /3030/.test(err?.message)) { log(`${item.key}: bị lọc (3030), thử lại`); continue; }
        break;
      }
    }
    if (error) {
      if (error.quota || isQuotaError(error.status, error.message)) {
        quotaKey = item.key;
        log(`${item.key}: hết hạn mức ngày, dừng lượt`);
        break;
      }
      q = markError(q, item.key, error.message, date);
      failed.push(item.key);
      log(`${item.key}: lỗi ${scrubSecrets(error.message)}`);
      save(q);
      continue;
    }
    q = markGenerated(q, item.key, { file: result.file, model: result.model, date });
    generated.push(item.key);
    log(`${item.key}: ${result.file}`);
    save(q);
  }
  return { queue: q, generated, failed, quotaKey };
}
