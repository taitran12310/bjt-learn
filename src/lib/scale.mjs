// Công cụ quy mô 30–50 bộ đề (SPEC-7, giai đoạn 1a). Thuần, không I/O: nhận dữ liệu đã đọc, trả lỗi / kết quả.
//   - Ma trận tình huống (_topics.json): danh mục tình huống → chủ đề, bảng `assign` câu → tình huống (AC-7-1).
//   - Trùng chéo trường (AC-7-9) với danh sách cụm cố định _phrases.json; trùng gần Jaccard 4-gram (AC-7-2).
//   - Vị trí đáp án và mẹo "phương án dài nhất" (AC-7-10).
//   - Trạng thái bộ (xong chữ), hash pre-pass câu có hình, chặn giai đoạn hình (AC-7-12).
import { createHash } from 'node:crypto';
import { canonicalJson } from './canonical.mjs';
import { plain } from './html.mjs';

const isArr = Array.isArray;
const isStr = (x) => typeof x === 'string' && x.trim() !== '';
/** Chuẩn hoá để so (như schema normText): bỏ furigana và mọi khoảng trắng. */
export const norm = (text) => plain(String(text ?? '')).replace(/\s+/g, '');

const SET_RE = /^de-(\d+)$/;
/** Bộ đề đánh số (de-1, de-2, …); đề mẫu de-mau không thuộc ngân hàng. */
export const numberedSets = (sets) => (isArr(sets) ? sets : []).filter((st) => SET_RE.test(st?.id ?? ''));
export const setNumber = (id) => Number(SET_RE.exec(id ?? '')?.[1] ?? NaN);
const qsOf = (st) => (isArr(st?.questions) ? st.questions.filter((q) => q && typeof q === 'object') : []);

/* ---------------- ma trận tình huống (AC-7-1) ---------------- */

/**
 * _topics.json: { topics: [{id, name}], situations: [{id, topic, field, task, role, name}], assign: {"d1-q01": "<id tình huống>"} }.
 * Trong một bộ: mỗi tình huống ≤ 1 lần, mỗi chủ đề ≤ 3 câu. Toàn ngân hàng: lần dùng (nhiều nhất − ít nhất) ≤ 3.
 */
export const TOPIC_CAP = 3;
export const SITUATION_SPREAD = 3;
export function validateTopics(topics, sets, { knownIds } = {}) {
  const errors = [];
  const w = 'mock-sets/_topics.json';
  if (!topics || typeof topics !== 'object') return [`${w}: thiếu hoặc không phải object`];
  const topicIds = new Set();
  for (const [i, t] of (isArr(topics.topics) ? topics.topics : []).entries()) {
    if (!isStr(t?.id) || !isStr(t?.name)) errors.push(`${w}.topics[${i}]: cần id và name`);
    else if (topicIds.has(t.id)) errors.push(`${w}.topics: id "${t.id}" bị trùng`);
    else topicIds.add(t.id);
  }
  if (!topicIds.size) errors.push(`${w}.topics: cần ≥ 1 chủ đề`);
  const sit = new Map();
  for (const [i, s] of (isArr(topics.situations) ? topics.situations : []).entries()) {
    const sw = `${w}.situations[${i}]`;
    if (!isStr(s?.id)) { errors.push(`${sw}.id: thiếu`); continue; }
    if (sit.has(s.id)) errors.push(`${w}.situations: id "${s.id}" bị trùng`);
    for (const k of ['field', 'task', 'role', 'name']) if (!isStr(s[k])) errors.push(`${sw}.${k}: thiếu`);
    if (!topicIds.has(s.topic)) errors.push(`${sw}.topic: "${s.topic}" không có trong topics`);
    sit.set(s.id, s);
  }
  if (!sit.size) errors.push(`${w}.situations: cần ≥ 1 tình huống`);
  const assign = topics.assign && typeof topics.assign === 'object' && !isArr(topics.assign) ? topics.assign : null;
  if (!assign) return [...errors, `${w}.assign: cần object câu → tình huống`];

  const bank = numberedSets(sets);
  const allIds = new Set();
  const uses = new Map([...sit.keys()].map((k) => [k, 0]));
  for (const st of bank) {
    const perSit = new Map();
    const perTopic = new Map();
    for (const q of qsOf(st)) {
      allIds.add(q.id);
      if ('topic' in q) errors.push(`${q.id}.topic: không ghi chủ đề trong câu, dùng bảng assign của _topics.json (SPEC-7 v6)`);
      const sid = assign[q.id];
      if (sid === undefined) { errors.push(`${q.id}: chưa có dòng trong ${w}.assign`); continue; }
      const s = sit.get(sid);
      if (!s) { errors.push(`${q.id}: assign trỏ tới tình huống "${sid}" không có`); continue; }
      uses.set(sid, uses.get(sid) + 1);
      perSit.set(sid, [...(perSit.get(sid) || []), q.id]);
      perTopic.set(s.topic, [...(perTopic.get(s.topic) || []), q.id]);
    }
    for (const [sid, ids] of perSit) if (ids.length > 1) errors.push(`${st.id}: tình huống "${sid}" dùng ${ids.length} lần (${ids.join(', ')}), tối đa 1`);
    for (const [tid, ids] of perTopic) {
      if (ids.length > TOPIC_CAP) errors.push(`${st.id}: chủ đề "${tid}" có ${ids.length} câu (${ids.join(', ')}), tối đa ${TOPIC_CAP}`);
    }
  }
  // Build thường bỏ bộ nháp: dòng assign của câu thuộc bộ nháp (knownIds) không phải dòng thừa (BL-13).
  for (const id of Object.keys(assign)) if (!allIds.has(id) && !knownIds?.has(id)) errors.push(`${w}.assign: dòng thừa "${id}" (không có câu này trong bộ đề)`);
  // SPEC-11 v8 AC-11-23: lệch lần dùng tính trong từng lớp (mã cùng `since`; không ghi = lớp 1) — mã mới thêm sau không bị so với mã đã mòn.
  const cohorts = new Map();
  for (const [k, n] of uses) { const c = Number(sit.get(k)?.since ?? 1); cohorts.set(c, [...(cohorts.get(c) || []), [k, n]]); }
  for (const [c, list] of cohorts) {
    const counts = list.map(([, n]) => n);
    const spread = Math.max(...counts) - Math.min(...counts);
    if (spread > SITUATION_SPREAD) {
      const max = Math.max(...counts);
      const top = list.filter(([, n]) => n === max).map(([k]) => k);
      errors.push(`${w}: lần dùng tình huống${c === 1 ? '' : ` (lớp since ${c})`} lệch ${spread} (> ${SITUATION_SPREAD}); dùng nhiều nhất: ${top.join(', ')} (${max} lần)`);
    }
  }
  return errors;
}

/* ---------------- trùng chéo trường (AC-7-9) ---------------- */

export const SENTENCE_MIN = 8;
export const PHRASE_MAX = 30;
const DIGIT_RE = /[0-9０-９〇一二三四五六七八九十百千万]/u;
const ARABIC_RE = /[0-9０-９]/u;

/** Phương án ngắn hơn mức này là một từ/dạng được chọn (vd いらっしゃいます), không tính trùng chéo trường (SPEC-7 v9). */
export const OPTION_MIN = 12;
/**
 * Văn bản đem tách câu: đề, phương án, lời thoại (trừ ナレーター), đoạn văn, ô bảng / dòng tài liệu.
 * forDup: bỏ phương án < 12 ký tự (dùng cho trùng chéo trường; trùng gần dùng toàn bộ).
 */
export function textFields(q, { forDup = false } = {}) {
  const opts = isArr(q?.options) ? q.options : [];
  const out = [q?.stem, ...(forDup ? opts.filter((o) => norm(o).length >= OPTION_MIN) : opts)];
  for (const a of isArr(q?.audio) ? q.audio : []) if (a?.speaker !== 'ナレーター') out.push(a?.text);
  if (q?.passage) out.push(q.passage.title, ...(isArr(q.passage.lines) ? q.passage.lines : []));
  const d = q?.document;
  if (d && typeof d === 'object') {
    out.push(d.title, ...(isArr(d.headers) ? d.headers : []), ...(isArr(d.lines) ? d.lines : []));
    for (const row of isArr(d.rows) ? d.rows : []) out.push(...(isArr(row) ? row : [row?.label, row?.value]));
  }
  return out.filter((x) => typeof x === 'string');
}

/** Có chữ (kana/kanji/latin), không chỉ số và ký hiệu: ô bảng kiểu "10:30〜12:00" không phải câu. */
const WORD_RE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}A-Za-z]/u;
/** Câu đã chuẩn hoá (tách theo 。？！?! và xuống dòng), dài ≥ 8 ký tự, có chữ. */
export function sentences(q) {
  const out = new Set();
  for (const t of textFields(q, { forDup: true })) {
    for (const s of norm(t.replace(/\r?\n/g, '。')).split(/[。？！?!]/)) if (s.length >= SENTENCE_MIN && WORD_RE.test(s)) out.add(s);
  }
  return out;
}

/** _phrases.json: [{text, reviewer, note}] — cụm cố định được lặp; khớp NGUYÊN câu sau chuẩn hoá. */
export function validatePhrases(phrases) {
  const w = 'mock-sets/_phrases.json';
  if (!isArr(phrases)) return [`${w}: phải là mảng`];
  const errors = [];
  const seen = new Set();
  phrases.forEach((p, i) => {
    const pw = `${w}[${i}]`;
    if (!isStr(p?.text)) return errors.push(`${pw}.text: thiếu`);
    for (const k of ['reviewer', 'note']) if (!isStr(p[k])) errors.push(`${pw}.${k}: thiếu`);
    const t = norm(p.text);
    if (t.length > PHRASE_MAX) errors.push(`${pw}.text: dài ${t.length} ký tự (tối đa ${PHRASE_MAX})`);
    if (ARABIC_RE.test(t)) errors.push(`${pw}.text: không được có chữ số`);
    if (seen.has(t)) errors.push(`${pw}.text: bị trùng`);
    seen.add(t);
  });
  return errors;
}
export const phraseSet = (phrases) => new Set((isArr(phrases) ? phrases : []).map((p) => norm(p?.text)).filter(Boolean));

/**
 * Câu ≥ 8 ký tự xuất hiện ở hai câu hỏi khác nhau (ít nhất một là câu bộ đề), trừ cụm trong _phrases.json.
 * "Xuất hiện" = bằng một câu của câu hỏi kia hoặc nằm trong một câu của nó (SPEC-7 v10: d1-q17 「切符は私がまとめて買っておきます」
 * nằm trong câu 「…買っておきますので、田村さんは…」 của d1-q72).
 */
export function crossFieldDups(sets, { practice = [], phrases = [] } = {}) {
  const skip = phraseSet(phrases);
  const setQs = numberedSets(sets).flatMap(qsOf);
  const entries = [...practice.map((q) => ({ q, set: false })), ...setQs.map((q) => ({ q, set: true }))]
    .map((e) => ({ ...e, ss: [...sentences(e.q)] }));
  // chỉ mục: mọi đoạn 8 ký tự → câu hỏi chứa nó (để không phải so mọi cặp)
  const index = new Map();
  entries.forEach((e, i) => {
    for (const t of e.ss) for (let k = 0; k + SENTENCE_MIN <= t.length; k++) {
      const g = t.slice(k, k + SENTENCE_MIN);
      const list = index.get(g);
      if (!list) index.set(g, [i]); else if (list[list.length - 1] !== i) list.push(i);
    }
  });
  const errors = [];
  const seen = new Set();
  entries.forEach((e, i) => {
    for (const s of e.ss) {
      if (skip.has(s)) continue;
      for (const j of index.get(s.slice(0, SENTENCE_MIN)) ?? []) {
        if (j === i) continue;
        const o = entries[j];
        if (o.q.id === e.q.id || !(o.set || e.set) || !o.ss.some((t) => t.includes(s))) continue;
        const [x, y] = i < j ? [e, o] : [o, e];
        const key = `${x.q.id}|${y.q.id}|${s}`;
        if (seen.has(key)) continue;
        seen.add(key);
        errors.push(`${y.q.id}: câu "${s.slice(0, 24)}…" trùng với ${x.q.id} (trùng chéo trường)`);
      }
    }
  });
  return errors;
}

/* ---------------- trùng gần (AC-7-2) ---------------- */

export const NEAR_DUP = 0.45;
export const fullText = (q) => norm(textFields(q).join(''));
export function grams(text, n = 4) {
  const g = new Set();
  for (let i = 0; i + n <= text.length; i++) g.add(text.slice(i, i + n));
  return g;
}
export function jaccard(a, b) {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter += 1;
  const union = a.size + b.size - inter;
  return union ? inter / union : 0;
}

/** Cặp câu có Jaccard 4-gram ≥ ngưỡng (ít nhất một là câu bộ đề), trừ cặp trong _similar-ok.json. Trả [{a, b, score}]. */
export function nearDupPairs(sets, { practice = [], ok = [], threshold = NEAR_DUP } = {}) {
  const okSet = new Set((isArr(ok) ? ok : []).map((p) => [p?.a, p?.b].sort().join('\u0000')));
  const setQs = numberedSets(sets).flatMap(qsOf);
  const items = [...practice.map((q) => ({ q, set: false })), ...setQs.map((q) => ({ q, set: true }))]
    .map((e) => ({ ...e, g: grams(fullText(e.q)) }));
  // Chỉ số ngược: 4-gram → các câu có nó, để không so mọi cặp.
  const index = new Map();
  const pairs = [];
  items.forEach((e, i) => {
    const shared = new Map();
    for (const g of e.g) for (const j of index.get(g) || []) shared.set(j, (shared.get(j) || 0) + 1);
    for (const [j, inter] of shared) {
      const o = items[j];
      if (!(o.set || e.set) || o.q.id === e.q.id) continue;
      const score = inter / (e.g.size + o.g.size - inter);
      if (score >= threshold && !okSet.has([o.q.id, e.q.id].sort().join('\u0000'))) pairs.push({ a: o.q.id, b: e.q.id, score });
    }
    for (const g of e.g) index.set(g, [...(index.get(g) || []), i]);
  });
  return pairs;
}
export function validateSimilarOk(ok) {
  const w = 'mock-sets/_similar-ok.json';
  if (!isArr(ok)) return [`${w}: phải là mảng`];
  return ok.flatMap((p, i) => ['a', 'b', 'reviewer', 'note'].filter((k) => !isStr(p?.[k])).map((k) => `${w}[${i}].${k}: thiếu`));
}
export const nearDupErrors = (sets, opts) => nearDupPairs(sets, opts)
  .map(({ a, b, score }) => `${b}: gần giống ${a} (Jaccard 4-gram ${score.toFixed(2)} ≥ ${NEAR_DUP}); sửa hoặc ghi vào _similar-ok.json`);

/* ---------------- vị trí đáp án, mẹo độ dài (AC-7-10) ---------------- */

export const ANSWER_RANGE = [15, 25];
export const LONGEST_MAX = 22;
/** Phương án đúng là phương án dài nhất duy nhất (đếm ký tự sau khi bỏ furigana). */
export const isUniqueLongest = (q) => {
  if (!isArr(q?.options) || !Number.isInteger(q?.answer)) return false;
  const len = q.options.map((o) => norm(o).length);
  const max = Math.max(...len);
  return len[q.answer] === max && len.filter((x) => x === max).length === 1;
};
/** Chỉ kiểm bộ đủ 80 câu (bộ đang soạn chưa đủ thì chưa tính). */
export function answerBalance(set, size = 80) {
  const qs = qsOf(set);
  if (qs.length !== size) return [];
  const errors = [];
  const count = [0, 0, 0, 0];
  for (const q of qs) if (Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3) count[q.answer] += 1;
  count.forEach((n, i) => {
    if (n < ANSWER_RANGE[0] || n > ANSWER_RANGE[1]) errors.push(`${set.id}: đáp án ở vị trí ${i + 1} có ${n} câu (cần ${ANSWER_RANGE[0]}–${ANSWER_RANGE[1]})`);
  });
  const longest = qs.filter(isUniqueLongest).length;
  if (longest > LONGEST_MAX) errors.push(`${set.id}: ${longest} câu có đáp án là phương án dài nhất duy nhất (tối đa ${LONGEST_MAX})`);
  return errors;
}

/* ---------------- xong chữ, pre-pass, chặn giai đoạn hình (AC-7-12) ---------------- */

/** Hash pre-pass câu có hình: sha256(canonicalJson({item: câu bỏ review (scene.art là khoá trần), prompt: mục MOCK_SCENES})). */
export function prepassHash(item, prompt) {
  const { review, ...content } = item || {};
  return createHash('sha256').update(canonicalJson({ item: content, prompt: prompt ?? null }), 'utf8').digest('hex');
}

/** Lỗi của một khoá cảnh: có trong MOCK_SCENES, cast ≥ 1 nhân vật hợp lệ, extras hợp lệ, ≤ 4 ảnh tham chiếu. */
export function sceneKeyErrors(key, mockScenes, { characters = {}, extras = {} } = {}) {
  const s = mockScenes?.[key];
  if (!s) return [`khoá cảnh "${key}" không có trong MOCK_SCENES`];
  const errors = [];
  if (!isArr(s.cast) || s.cast.length < 1) errors.push(`khoá cảnh "${key}": cast cần ≥ 1 nhân vật`);
  for (const id of isArr(s.cast) ? s.cast : []) if (!characters[id]) errors.push(`khoá cảnh "${key}": nhân vật "${id}" không có`);
  for (const id of isArr(s.extras) ? s.extras : []) if (!extras[id]) errors.push(`khoá cảnh "${key}": người phụ "${id}" không có`);
  if ((isArr(s.cast) ? s.cast.length : 0) + (isArr(s.extras) ? s.extras.length : 0) > 4) errors.push(`khoá cảnh "${key}": quá 4 ảnh tham chiếu`);
  if (!isStr(s.text)) errors.push(`khoá cảnh "${key}": thiếu text`);
  return errors;
}

/** Dòng mới nhất của mỗi reviewer cho một câu (dòng sau thắng dòng trước). */
function latestByReviewer(rows, itemId) {
  const out = new Map();
  for (const r of isArr(rows) ? rows : []) if (r?.itemId === itemId && isStr(r.reviewer)) out.set(r.reviewer, r);
  return out;
}

/** Câu có hình đã pre-pass: 2 reviewer khác nhau, không phải người soạn, dòng mới nhất là pass đúng hash hiện tại. */
export function prepassErrors(q, prompt, rows) {
  const hash = prepassHash(q, prompt);
  const latest = latestByReviewer(rows, q.id);
  const ok = [...latest.values()].filter((r) => r.result === 'pass' && r.hash === hash && r.reviewer !== q.author);
  if (ok.length >= 2) return [];
  const stale = [...latest.values()].filter((r) => r.result === 'pass' && r.hash !== hash).length;
  return [`${q.id}: cần pre-pass của 2 reviewer khác nhau (có ${ok.length}${stale ? `, ${stale} dòng lệch hash` : ''})`];
}

/**
 * Trạng thái một bộ: released | images | text-done | writing, kèm lý do chưa xong chữ.
 * ctx: { validateReview(q) → lỗi[], validateSet(set) → lỗi[], prepass: dòng pre-pass (mọi reviewer), mockScenes, characters, extras,
 *        released: id bộ đang phát hành, isSceneQ(q) }.
 */
export function setStatus(set, ctx) {
  const qs = qsOf(set);
  const reasons = [...(ctx.validateSet ? ctx.validateSet(set) : [])];
  const isScene = ctx.isSceneQ || ((q) => Boolean(q?.scene?.art));
  let verified = 0;
  let prepassed = 0;
  let imaged = 0;
  for (const q of qs) {
    const reviewErr = ctx.validateReview(q);
    if (!reviewErr.length) verified += 1;
    if (!isScene(q)) {
      if (reviewErr.length) reasons.push(`${q.id}: chưa kiểm định chữ (${reviewErr[0]})`);
      continue;
    }
    if (!reviewErr.length) imaged += 1;
    const keyErr = sceneKeyErrors(q.scene.art, ctx.mockScenes, ctx);
    const passErr = keyErr.length ? keyErr.map((e) => `${q.id}: ${e}`) : prepassErrors(q, ctx.mockScenes[q.scene.art], ctx.prepass);
    if (!passErr.length) prepassed += 1;
    else if (reviewErr.length) reasons.push(...passErr);
  }
  const sceneCount = qs.filter(isScene).length;
  const counts = { questions: qs.length, verified, scenes: sceneCount, prepassed, imaged };
  if (qs.length !== 80) reasons.unshift(`${set.id}: có ${qs.length}/80 câu`);
  if (reasons.length) return { status: 'writing', reasons, counts };
  if (verified === qs.length) return { status: (ctx.released || []).includes(set.id) ? 'released' : 'images', reasons, counts };
  return { status: 'text-done', reasons, counts };
}

/** Đợt phát hành (SPEC-7 v9, người dùng chốt): mỗi đợt 5 bộ — đợt 1 = Đề 1–5, đợt 2 = Đề 6–10, … */
export const WAVE_SIZE = 5;
export const waveOf = (n) => 1 + Math.floor((n - 1) / WAVE_SIZE);
export const waveSets = (wave) => Array.from({ length: WAVE_SIZE }, (_, i) => (wave - 1) * WAVE_SIZE + i + 1);
export const SAMPLE_RATE = 0.1;
export const SAMPLE_FAIL_MAX = 0.05;

/** samples.json: [{wave, seed, items: [id], fails: [id], date}]. */
export function validateSamples(samples) {
  const w = 'docs/content-review/samples.json';
  if (!isArr(samples)) return [`${w}: phải là mảng`];
  const errors = [];
  samples.forEach((s, i) => {
    const sw = `${w}[${i}]`;
    if (!Number.isInteger(s?.wave) || s.wave < 1) errors.push(`${sw}.wave: số nguyên ≥ 1`);
    if (s?.seed === undefined || s.seed === null || s.seed === '') errors.push(`${sw}.seed: thiếu`);
    if (!isArr(s?.items) || !s.items.length) errors.push(`${sw}.items: cần danh sách câu`);
    if (!isArr(s?.fails)) errors.push(`${sw}.fails: cần mảng (rỗng nếu không có lỗi)`);
    else if (isArr(s?.items)) for (const f of s.fails) if (!s.items.includes(f)) errors.push(`${sw}.fails: "${f}" không nằm trong items`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s?.date ?? '')) errors.push(`${sw}.date: dạng YYYY-MM-DD`);
  });
  return errors;
}

const QID_WAVE_RE = /^d(\d+)-q\d+$/;
/**
 * Mẫu mới nhất của đợt và kết quả: {sample, rate, enough} hoặc null. Chỉ đếm id câu thuộc đúng đợt đó, mỗi id một lần
 * (code gate #320: mẫu lặp "x0" hay id của đợt khác không được tính là đủ 10 %); fails chỉ tính trong các id hợp lệ đó.
 */
export function waveSample(samples, wave, questionCount) {
  const list = (isArr(samples) ? samples : []).filter((s) => s?.wave === wave);
  const sample = list[list.length - 1];
  if (!sample) return null;
  const inWave = (id) => { const m = QID_WAVE_RE.exec(String(id)); return Boolean(m) && waveOf(Number(m[1])) === wave; };
  const items = new Set((isArr(sample.items) ? sample.items : []).filter(inWave));
  const fails = new Set((isArr(sample.fails) ? sample.fails : []).filter((id) => items.has(id)));
  const rate = items.size ? fails.size / items.size : 1;
  return { sample, rate, enough: items.size >= Math.ceil(questionCount * SAMPLE_RATE) };
}

/**
 * Lý do chưa đủ (rỗng = đủ), chỉ là thông tin (SPEC-7 v19, SPEC-11 AC-11-12): hình làm theo từng bộ và không bị hàm này chặn;
 * chặn phát hành do releasableSets. statuses: [{id, status}] của các bộ đánh số; plan: {targetSets}.
 * Đủ khi targetSets bộ đầu tiên (Đề 1…n) ở trạng thái text-done trở lên, và mỗi đợt của chúng có mẫu đủ 10 % với tỉ lệ lỗi ≤ 5 %.
 */
export function imageGate(statuses, samples, plan) {
  const target = Number(plan?.targetSets);
  if (!Number.isInteger(target) || target < WAVE_SIZE || target % WAVE_SIZE) return [`_plan.json: targetSets phải là bội của ${WAVE_SIZE}`];
  const reasons = [];
  const done = new Set((statuses || []).filter((s) => s.status !== 'writing').map((s) => setNumber(s.id)));
  const missing = [];
  for (let n = 1; n <= target; n++) if (!done.has(n)) missing.push(`de-${n}`);
  if (missing.length) reasons.push(`còn ${missing.length}/${target} bộ chưa xong chữ: ${missing.slice(0, 8).join(', ')}${missing.length > 8 ? ', …' : ''}`);
  for (let wave = 1; wave <= waveOf(target); wave++) {
    const ids = waveSets(wave).filter((n) => n <= target);
    const s = waveSample(samples, wave, ids.length * 80);
    if (!s) reasons.push(`đợt ${wave} (Đề ${ids[0]}–${ids[ids.length - 1]}) chưa lấy mẫu reviewer 3`);
    else if (!s.enough) reasons.push(`đợt ${wave}: mẫu chưa đủ 10 % số câu`);
    else if (s.rate > SAMPLE_FAIL_MAX) reasons.push(`đợt ${wave}: tỉ lệ lỗi mẫu ${(s.rate * 100).toFixed(1)} % > 5 %`);
  }
  return reasons;
}

/* ---------------- phiếu giao việc (plan-set) ---------------- */

/**
 * Gán tình huống cho các ô (dạng × level) của một bộ mới: mỗi tình huống ≤ 1 lần, mỗi chủ đề ≤ 3 câu, ưu tiên tình huống ít dùng nhất
 * trên toàn ngân hàng; hoà thì theo thứ tự trong danh mục (xác định, chạy lại ra cùng kết quả).
 */
// v9 AC-11-26: group = { cap, uses: Map(mã → [dạng, …]) } của các bộ khác cùng nhóm — chỉ chọn mã dùng < cap lần trong nhóm và chưa có ô cùng dạng.
export function planSet(slots, topics, { exclude = [], avoid = [], maxUses = Infinity, group = null, typeUsed = null, seedTopics = null } = {}) {
  const sits = isArr(topics?.situations) ? topics.situations : [];
  const uses = new Map(sits.map((s) => [s.id, 0]));
  const skip = new Set(exclude);
  // avoid: tình huống tạm tránh (khung đã mòn, _plan.json avoidSituations) — xếp sau mọi tình huống khác, chỉ chọn khi hết lựa chọn.
  const shun = new Set(avoid);
  for (const [qid, sid] of Object.entries(topics?.assign || {})) if (!skip.has(qid) && uses.has(sid)) uses.set(sid, uses.get(sid) + 1);
  const order = sits.map((s, i) => ({ s, i }));
  const usedSit = new Set();
  // seedTopics: số câu/chủ đề của các ô giữ nguyên trong bộ (scripts/reassign-codes.mjs đổi mã một phần bộ).
  const perTopic = new Map(seedTopics || []);
  // v11 AC-11-30: ưu tiên lớp `since` mới nhất mà bộ đã tới (since ≤ số bộ), rồi mới tới số lần dùng — không thì mã lớp cũ ít dùng
  // (vd lớp 21 mới 1 lần) chen vào khi mã lớp mới đã có 1 lần. Mã lớp chưa tới (since > số bộ) xếp sau mọi lớp đã tới.
  const rank = (s, slot) => { const n = Number(QID_RE.exec(slot.id ?? '')?.[1]); const c = Number(s.since ?? 1); return Number.isFinite(n) && c > n ? 1 : -c; };
  return slots.map((slot) => {
    const pick = order
      .filter(({ s }) => !usedSit.has(s.id) && (perTopic.get(s.topic) || 0) < TOPIC_CAP)
      .filter(({ s }) => !group || ((group.uses.get(s.id) || []).length < group.cap && !(group.uses.get(s.id) || []).includes(slot.type)))
      // v8 AC-11-24: mã đã đủ maxUses lần cũng xếp sau cùng như mã tránh.
      // BL-18 (sau Đề 26): typeUsed = Map(mã → Set(dạng)) của các bộ khác — mã đã dùng cùng dạng ở bộ khác xếp sau cùng (chỉ chọn khi cạn mã;
      // set-pipe check báo lỗi khi đó). Thiếu luật này, bộ cuối nhóm nhận lại đúng mã của Đề 21 theo cùng thứ tự ô (54/80 ô Đề 26).
      .sort((a, b) => (shun.has(a.s.id) || uses.get(a.s.id) >= maxUses || Boolean(typeUsed?.get(a.s.id)?.has(slot.type))) - (shun.has(b.s.id) || uses.get(b.s.id) >= maxUses || Boolean(typeUsed?.get(b.s.id)?.has(slot.type))) || rank(a.s, slot) - rank(b.s, slot) || uses.get(a.s.id) - uses.get(b.s.id) || (perTopic.get(a.s.topic) || 0) - (perTopic.get(b.s.topic) || 0) || a.i - b.i)[0];
    if (!pick) return { ...slot, situation: null };
    usedSit.add(pick.s.id);
    perTopic.set(pick.s.topic, (perTopic.get(pick.s.topic) || 0) + 1);
    uses.set(pick.s.id, uses.get(pick.s.id) + 1);
    return { ...slot, situation: pick.s };
  });
}

const QID_RE = /^d(\d+)-q/;
/**
 * Danh mục có đủ cho các bộ from..to không (AC-7-1): giữ dòng assign của các bộ < from, mô phỏng lập phiếu từng bộ bằng planSet
 * rồi chạy validateTopics sau mỗi bộ. Trả lỗi của bộ đầu tiên gãy, [] = đủ. Chủ đề nhiều tình huống (> 3·số tình huống/80)
 * không dùng đều được nên lần dùng toàn ngân hàng lệch dần (v11: danh mục 34 chủ đề gãy ở de-15).
 */
export function planAhead(topics, { from, to, size = 80 } = {}) {
  const assign = Object.fromEntries(Object.entries(topics?.assign || {}).filter(([k]) => Number(QID_RE.exec(k)?.[1]) < from));
  const t = { ...topics, assign };
  const byNum = new Map();
  for (const k of Object.keys(assign)) {
    const n = Number(QID_RE.exec(k)[1]);
    byNum.set(n, [...(byNum.get(n) || []), { id: k }]);
  }
  const bank = [...byNum].map(([n, questions]) => ({ id: `de-${n}`, questions }));
  const base = validateTopics(t, bank);
  if (base.length) return base;
  for (let n = from; n <= to; n++) {
    const slots = Array.from({ length: size }, (_, i) => ({ id: `d${n}-q${String(i + 1).padStart(2, '0')}` }));
    const plan = planSet(slots, t);
    const short = plan.filter((p) => !p.situation).length;
    if (short) return [`de-${n} (mô phỏng): thiếu tình huống cho ${short} ô; thêm tình huống vào _topics.json`];
    for (const p of plan) assign[p.id] = p.situation.id;
    bank.push({ id: `de-${n}`, questions: slots.map(({ id }) => ({ id })) });
    const errs = validateTopics(t, bank);
    if (errs.length) return errs.map((e) => `de-${n} (mô phỏng): ${e}`);
  }
  return [];
}

/* ---------------- gộp kiểm tra quy mô cho validate/build ---------------- */

/**
 * Mọi lỗi SPEC-7 giai đoạn 1a của các bộ đang dùng: ma trận tình huống, cụm cố định, trùng chéo trường, trùng gần, vị trí đáp án,
 * mục tiêu số bộ, định dạng samples.json. scale: {topics, phrases, similarOk, plan, samples} (loader đọc từ đĩa).
 */
export function scaleErrors(sets, scale, { practice = [], allSets } = {}) {
  const errors = [];
  const bank = numberedSets(sets);
  if (!scale) return errors;
  if (bank.length) {
    if (!scale.topics) errors.push('mock-sets/_topics.json: thiếu (SPEC-7 AC-7-1)');
    else {
      const knownIds = allSets ? new Set(allSets.flatMap((st) => (isArr(st?.questions) ? st.questions.map((q) => q?.id) : []))) : undefined;
      errors.push(...validateTopics(scale.topics, bank, { knownIds }));
    }
  }
  if (!scale.phrases) errors.push('mock-sets/_phrases.json: thiếu (SPEC-7 AC-7-9)');
  else errors.push(...validatePhrases(scale.phrases));
  if (!scale.similarOk) errors.push('mock-sets/_similar-ok.json: thiếu (SPEC-7 AC-7-2)');
  else errors.push(...validateSimilarOk(scale.similarOk));
  const target = scale.plan?.targetSets;
  if (!Number.isInteger(target) || target < WAVE_SIZE || target % WAVE_SIZE) {
    errors.push(`mock-sets/_plan.json: targetSets phải là bội của ${WAVE_SIZE} (vd 30)`);
  }
  errors.push(...validateSamples(scale.samples ?? []));
  errors.push(...crossFieldDups(bank, { practice, phrases: scale.phrases || [] }));
  errors.push(...nearDupErrors(bank, { practice, ok: scale.similarOk || [] }));
  for (const st of bank) errors.push(...answerBalance(st));
  return errors;
}
