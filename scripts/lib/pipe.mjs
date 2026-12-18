// SPEC-11: phần thuần của set-pipe (không I/O) để test được.
import { plain } from '../../src/lib/html.mjs';
import { grams, jaccard, fullText } from '../../src/lib/scale.mjs';

/** AC-11-5: 80 vị trí đáp án, mỗi vị trí 20 lần, không 4 câu liền cùng vị trí; hạt giống = số bộ (lặp lại được). */
export function makeAnswers(n, size = 80) {
  let seed = (n * 2654435761) >>> 0;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (;;) {
    const a = Array.from({ length: size }, (_, i) => i % 4);
    for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (a.every((_, i) => i < 3 || new Set(a.slice(i - 3, i + 1)).size > 1)) return a;
  }
}

const cut = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);
/** Câu rút gọn cho gói: bỏ ruby, giữ ý chính để so trùng. */
export function compactQ(q, max = 700) {
  const p = (x) => plain(String(x ?? '')).replace(/\s+/g, ' ').trim();
  // Thứ tự ưu tiên khi cắt: câu hỏi + phương án + đáp án trước (đủ để nhận ra điểm kiểm), rồi cảnh/tài liệu/bài/lời thoại.
  const parts = [`${q.id} [${q.type ?? ''}${q.level ? ` ${q.level}` : ''}]`];
  if (q.stem) parts.push(`hỏi: ${p(q.stem)}`);
  parts.push(`chọn: ${(q.options ?? []).map((o, i) => `${i}) ${p(o)}`).join(' ')} | đáp án ${q.answer}`);
  if (q.scene?.vi) parts.push(`cảnh: ${q.scene.vi}`);
  if (q.document) parts.push(`tài liệu: ${p(q.document.title)} ${p(JSON.stringify(q.document.rows ?? q.document.lines ?? ''))}`);
  if (q.passage) parts.push(`bài: ${p(q.passage.title)} ${p((q.passage.lines ?? []).join(' '))}`);
  if (q.audio) parts.push(`audio: ${q.audio.map((a) => `${a.speaker}: ${p(a.text)}`).join(' / ')}`);
  return cut(parts.join(' | '), max);
}

/** Câu giống tiếp theo sau `compare` (Jaccard), chỉ một dòng ý chính mỗi câu — phủ rộng mà rẻ (AC-11-13). */
export function similarLines(q, { bank, assign = {}, skip = 2, limit = 5 }) {
  return compareFor(q, { bank, assign, limit: skip + limit }).slice(skip).map((b) => frameLine(b));
}

/** AC-11-14: một dòng ý chính của câu (≤ 90 ký tự): dòng audio/bài/tài liệu đầu hoặc stem, bỏ ruby. */
export function frameLine(q, max = 90) {
  const p = (x) => plain(String(x ?? '')).replace(/\s+/g, ' ').trim();
  const gist = q.audio?.find((a) => a.speaker !== 'ナレーター')?.text ?? q.passage?.lines?.[1] ?? q.passage?.title ?? q.document?.title ?? q.stem ?? '';
  return cut(`${q.id}: ${p(gist)}`, max - 1);
}

/** Ô của phiếu giao việc, đọc từ bảng markdown của plan-set. */
export function parsePlan(md) {
  return md.split('\n').filter((l) => /^\| d\d+-q\d+ /.test(l)).map((l) => {
    const [id, part, type, level, topic, situation, field, task, role] = l.split('|').slice(1, -1).map((x) => x.trim());
    return { id, part: Number(part), type, level, topic, situation, situationId: /`([^`]+)`/.exec(situation)?.[1], field, task, role };
  });
}

/** Câu cũ để so: cùng mã tình huống trước (theo assign), rồi câu gần nhất theo Jaccard 4-gram; tối đa `limit`. */
export function compareFor(q, { bank, assign = {}, limit = 4 }) {
  const sit = assign[q.id];
  const same = sit ? bank.filter((b) => b.id !== q.id && assign[b.id] === sit) : [];
  const mine = grams(fullText(q));
  const near = bank.filter((b) => b.id !== q.id && !same.includes(b))
    .map((b) => ({ b, s: jaccard(mine, grams(fullText(b))) })).sort((x, y) => y.s - x.s).map((x) => x.b);
  return [...same, ...near].slice(0, limit);
}

/** AC-11-7: ghép mảnh thành bộ nháp; lỗi nếu thiếu/thừa/sai thứ tự id hoặc khoá cảnh trùng. */
export function mergeFragments(frags, n, head) {
  const questions = frags.flatMap((f) => f.questions ?? []);
  const want = Array.from({ length: 80 }, (_, i) => `d${n}-q${String(i + 1).padStart(2, '0')}`);
  const got = questions.map((q) => q.id);
  if (got.join() !== want.join()) {
    const miss = want.filter((x) => !got.includes(x));
    throw new Error(`mảnh đề chưa đủ/sai thứ tự: thiếu ${miss.slice(0, 8).join(', ') || '—'}; có ${got.length}/80`);
  }
  const used = questions.filter((q) => q.scene).map((q) => q.scene.art);
  if (new Set(used).size !== used.length) throw new Error('khoá cảnh bị dùng 2 lần');
  const pool = Object.assign({}, ...frags.map((f) => f.scenes ?? {}));
  const missing = used.filter((k) => !pool[k]);
  if (missing.length) throw new Error(`thiếu prompt cảnh: ${missing.join(', ')}`);
  const scenes = Object.fromEntries(used.map((k) => [k, pool[k]]));
  return { set: { ...head, draft: true, questions }, scenes };
}

/** Chèn/thay khối cảnh của bộ n trong MOCK_SCENES (sau khối bộ n-1), chạy lại cho cùng kết quả. */
export function insertScenes(src, n, scenes) {
  const L = src.split('\n');
  const mark = `  // Đề ${n} (SPEC-7): 30 cảnh.`;
  if (!L.includes(mark)) {
    const prev = L.indexOf(`  // Đề ${n - 1} (SPEC-7): 30 cảnh.`);
    if (prev < 0) throw new Error(`art-prompts.mjs: không thấy khối Đề ${n - 1}`);
    let i = prev + 1;
    while (L[i].startsWith(`  "d${n - 1}-`)) i += 1;
    L.splice(i, 0, mark);
  }
  const i = L.indexOf(mark);
  let j = i + 1;
  while (L[j].startsWith(`  "d${n}-`)) j += 1;
  L.splice(i + 1, j - i - 1, ...Object.entries(scenes).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`));
  return L.join('\n');
}

/** Dòng MỚI NHẤT của reviewer-a và của reviewer-b cho mục này đều là pass đúng hash (cùng luật review-apply). */
export function passedBoth(rowsA, rowsB, itemId, hash) {
  const ok = (rows, who) => { const r = rows.filter((x) => x.itemId === itemId && x.reviewer === who).at(-1); return Boolean(r) && r.hash === hash && r.result === 'pass'; };
  return ok(rowsA, 'reviewer-a') && ok(rowsB, 'reviewer-b');
}

/** AC-11-9: kiểm file kết quả của một reviewer so với gói; trả về danh sách lỗi (rỗng = ghi được). */
export function recordErrors(pack, rows, reviewer) {
  if (!Array.isArray(rows)) return ['kết quả phải là mảng JSON'];
  const errs = [];
  const want = new Map(pack.items.map((x) => [x.itemId, x.hash]));
  const seen = new Set();
  for (const r of rows) {
    if (!want.has(r.itemId)) { errs.push(`${r.itemId}: không có trong gói`); continue; }
    if (r.hash !== want.get(r.itemId)) errs.push(`${r.itemId}: hash khác gói`);
    if (r.reviewer !== reviewer) errs.push(`${r.itemId}: reviewer phải là ${reviewer}`);
    if (!['pass', 'fail'].includes(r.result)) errs.push(`${r.itemId}: result phải là pass/fail`);
    if (typeof r.notes !== 'string' || !r.date) errs.push(`${r.itemId}: thiếu notes/date`);
    seen.add(r.itemId);
  }
  for (const id of want.keys()) if (!seen.has(id)) errs.push(`${id}: thiếu kết quả`);
  return errs;
}

/**
 * AC-11-16: người soạn tự khai câu cũ gần khung nhất cho mỗi câu (từ mục "Khung đã dùng") và điểm khác.
 * `nearest` = { "d13-q01": "d9-q24: <khác ở đâu>" }. Trả lỗi cho câu thiếu, id cũ không có, hoặc lý do < 10 ký tự.
 */
export function nearestErrors(questions, nearest = {}, bankIds = new Set()) {
  const errs = [];
  for (const q of questions) {
    const v = nearest?.[q.id];
    const m = /^([a-z0-9]+-q\d+):\s*(.+)$/.exec(String(v ?? '').trim());
    if (!m) { errs.push(`${q.id}: thiếu nearest ("<id cũ>: <khác ở đâu>") — tìm trong mục Khung đã dùng`); continue; }
    if (!bankIds.has(m[1]) || m[1] === q.id) errs.push(`${q.id}: nearest ${m[1]} không phải câu cũ`);
    if (m[2].trim().length < 10) errs.push(`${q.id}: lý do nearest quá ngắn`);
  }
  return errs;
}

/** AC-11-17/18: thẻ khung một dòng cho agent kiểm: ý chính ≤ 70 + đáp án đúng ≤ 28 (v7, trước 90 + 40). */
export const CARD_GIST = 70;
export const CARD_ANS = 28;
export function frameCard(q) {
  const ans = plain(String(q.options?.[q.answer] ?? '')).replace(/\s+/g, ' ').trim();
  return `${frameLine(q, CARD_GIST)} ⟶ ${cut(ans, CARD_ANS)}`;
}

/** AC-11-17: kết quả agent kiểm khung `[{id, old, why}]`; trả lỗi định dạng. */
export function framesErrors(list, newIds, oldIds) {
  if (list?.bad) return [`frames.json không phải JSON hợp lệ: ${list.bad}`];
  if (!Array.isArray(list)) return ['frames.json phải là mảng'];
  const errs = [];
  for (const x of list) {
    if (!newIds.has(x?.id)) errs.push(`frames: id ${x?.id} không thuộc bộ`);
    // AC-11-21: `old` là câu cũ, hoặc câu khác cùng bộ (trùng dữ kiện/khung trong bộ).
    if (!(oldIds.has(x?.old) || (newIds.has(x?.old) && x?.old !== x?.id))) errs.push(`frames: ${x?.id} ~ ${x?.old} không phải câu cũ hay câu khác cùng bộ`);
    if (!String(x?.why ?? '').trim()) errs.push(`frames: ${x?.id} thiếu why`);
  }
  return errs;
}
