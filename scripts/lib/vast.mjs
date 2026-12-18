// Tạo hình trên GPU thuê Vast.ai (SPEC-10): hàm thuần dựng gói việc từ hàng đợi và nhập ảnh về. I/O ở scripts/gen-art.mjs (lệnh `vast`).
import { createHash } from 'node:crypto';

import { sceneJob, nextBatch, markGenerated, queueSecretErrors, scrubSecrets } from './queue.mjs';

const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const VAST_MODEL = 'flux-2-klein-4b (diffusers, vast)';
export const VAST_STEPS = 4;
export const VAST_GUIDANCE = 1.0;
/** Cạnh dài ảnh mẫu gửi kèm (như đường Workers AI: sips -Z 500). */
export const REF_MAX = 500;
/** File của gói lấy từ scripts/vast/. */
export const BUNDLE_SCRIPTS = Object.freeze(['gen.py', 'setup.sh', 'run.sh', 'README.txt']);

/** Số ứng viên tối đa mỗi khoá một lần tạo (SPEC-8 v5 mục 10). */
export const MAX_SEEDS = 5;
/** Tên file ứng viên i (1 = như `--seeds 1`). */
export const candidateFile = (key, attempt, i) => (i === 1 ? `${key}-${attempt}.png` : `${key}-${attempt}c${i}.png`);

/** Seed xác định từ khoá + lần tạo (ghi lại được, khác nhau giữa các khoá/lần). 31 bit cho torch.Generator. */
export const vastSeed = (key, attempt) => createHash('sha256').update(`${key}#${attempt}`).digest().readUInt32BE(0) & 0x7fffffff;

/**
 * Việc của gói (AC-10-1): khoá và thứ tự của nextBatch (todo + rejected chưa hết lượt klein), lọc theo bộ nếu có `sets`.
 * Mỗi việc: prompt + refs của sceneJob, file `<khoá>-<attempts+1>.png`, seed, 4 bước, guidance 1.0.
 */
export function buildVastJobs(queue, { limit = Infinity, sets = null, tables, seeds = 1 } = {}) {
  if (!(Number.isInteger(seeds) && seeds >= 1 && seeds <= MAX_SEEDS)) throw new Error(`--seeds cần số nguyên 1–${MAX_SEEDS}`);
  const want = sets && sets.length ? new Set(sets) : null;
  const items = nextBatch(queue, { limit: Infinity }).filter((it) => !want || want.has(it.set)).slice(0, limit);
  return items.flatMap((it) => {
    const job = sceneJob(it.key, tables);
    if (!job) throw new Error(`khoá ${it.key} không còn trong SCENES/MOCK_SCENES`);
    const attempt = (it.attempts || 0) + 1;
    return Array.from({ length: seeds }, (_, i) => ({
      key: it.key, set: it.set, file: candidateFile(it.key, attempt, i + 1), prompt: job.text, refs: job.refIds,
      width: job.width, height: job.height, seed: vastSeed(it.key, i ? `${attempt}c${i + 1}` : attempt), steps: VAST_STEPS, guidance: VAST_GUIDANCE,
    }));
  });
}

/** Lỗi bí mật trong nội dung một file của gói (AC-10-2): như hàng đợi + không nhắc tới Cloudflare. */
export function bundleSecretErrors(text, secrets = []) {
  const errors = queueSecretErrors(text, secrets);
  if (/cloudflare/i.test(text)) errors.push('có chữ Cloudflare');
  return errors;
}

/**
 * Nhập ảnh từ máy thuê (AC-10-5). jobs: jobs.json của lượt. files: Map tên file → { size: {type,width,height}|null, meta: object|null }.
 * Ảnh hợp lệ (PNG đúng cỡ, .json khớp khoá + prompt hiện tại, file đúng lần tạo kế tiếp) → markGenerated với file
 * `tools/art/out/scene/<file>`. Chỉ nhập khi khoá còn todo/rejected, số lần tạo như lúc pack và `existing` (tên file đã có ở
 * tools/art/out/scene/) chưa có file đó: hàng đợi có thể đổi sau pack (queue run song song), không bao giờ ghi đè. Trả về { queue, imported: [{ key, file }], skipped: [{ key, file, reason }] }.
 */
export function importVastResults(queue, jobs, files, { date, tables, existing = new Set() } = {}) {
  let q = queue;
  const imported = [];
  const skipped = [];
  const skip = (job, reason) => skipped.push({ key: job.key, file: job.file, reason });
  const items = new Map((queue?.items || []).map((it) => [it.key, it]));
  const got = new Map();
  for (const job of jobs) {
    const it = items.get(job.key);
    const dest = `tools/art/out/scene/${job.file}`;
    if (!it) { skip(job, 'khoá không có trong hàng đợi'); continue; }
    if (it.state === 'generated' && (it.file === dest || (it.candidates || []).includes(dest))) { skip(job, 'đã nhập'); continue; }
    if (it.state !== 'todo' && it.state !== 'rejected') { skip(job, `khoá đã ${it.state} sau lúc pack`); continue; }
    const next = (it.attempts || 0) + 1;
    if (!new RegExp(`^${esc(job.key)}-${next}(c[2-${MAX_SEEDS}])?\\.png$`).test(job.file)) { skip(job, `không phải lần tạo kế tiếp (hàng đợi đã ${it.attempts || 0} lần)`); continue; }
    if (existing.has(job.file)) { skip(job, 'đã có file cùng tên ở tools/art/out/scene/, không ghi đè'); continue; }
    const f = files.get(job.file);
    if (!f) { skip(job, 'không có ảnh'); continue; }
    if (f.size?.type !== 'png') { skip(job, 'không phải PNG'); continue; }
    if (f.size.width !== job.width || f.size.height !== job.height) { skip(job, `sai cỡ ${f.size.width}×${f.size.height}`); continue; }
    if (!f.meta) { skip(job, 'thiếu .json'); continue; }
    if (f.meta.key !== job.key) { skip(job, '.json khác khoá'); continue; }
    const current = sceneJob(job.key, tables)?.text;
    if (f.meta.prompt !== job.prompt || f.meta.prompt !== current) { skip(job, 'prompt đã đổi từ lúc pack'); continue; }
    if (!got.has(job.key)) got.set(job.key, { files: [] });
    got.get(job.key).files.push(dest);
    imported.push({ key: job.key, file: job.file });
  }
  // Mỗi khoá một lần markGenerated (một lần tạo = N ứng viên): file = ứng viên đầu hợp lệ, candidates = tất cả.
  for (const [key, { files: list }] of got) q = markGenerated(q, key, { file: list[0], model: VAST_MODEL, date, candidates: list });
  // Tên file lạ (không thuộc jobs.json) chỉ báo, không nhập.
  const known = new Set(jobs.map((j) => j.file));
  for (const name of files.keys()) if (!known.has(name)) skipped.push({ key: null, file: scrubSecrets(name), reason: 'không có trong jobs.json' });
  return { queue: q, imported, skipped };
}
