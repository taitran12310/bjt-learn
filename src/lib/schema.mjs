// Kiểm tra dữ liệu nội dung. Hàm thuần: nhận dữ liệu đã đọc, trả về danh sách lỗi (rỗng = hợp lệ).
// Quy tắc lấy từ SPEC-1: AC-1-2, AC-1-3, AC-1-4, AC-1-6.
import { itemHash, canonicalJson } from './canonical.mjs';
import { scaleErrors, numberedSets, setNumber, waveSample, waveOf, SAMPLE_FAIL_MAX, WAVE_SIZE } from './scale.mjs';
import { validateChatKg, chatReviewNodes, chatItemHash } from './chat-kg.mjs';

export { validateChatKg };
import { hasBrokenRuby, plain } from './html.mjs';
import { SCENE_KEYS, SCENES, CHARACTERS, scenePath, sceneShas, sceneKeys, sceneFiles, HERO_PATH } from './art.mjs';
import { ICON_NAMES } from '../assets/js/icons.mjs';

/** 9 dạng câu chính thức và phần thi của từng dạng (nghiên cứu 01, mục 1). */
export const QUESTION_TYPES = Object.freeze({
  場面把握: 1,
  発言聴解: 1,
  総合聴解: 1,
  状況把握: 2,
  資料聴読解: 2,
  総合聴読解: 2,
  '語彙・文法': 3,
  表現読解: 3,
  総合読解: 3,
});

/** Các dạng mà đề thật dùng ảnh/tranh → bắt buộc có mô tả bối cảnh. */
export const SCENE_TYPES = Object.freeze(['場面把握', '発言聴解', '総合聴解', '状況把握']);
/** Các dạng xem tài liệu khi nghe → bắt buộc có tài liệu. */
export const DOCUMENT_TYPES = Object.freeze(['資料聴読解', '総合聴読解']);

export const LEVEL_IDS = Object.freeze(['j4', 'j3', 'j2', 'j1', 'j1-plus']);
export const MIN_VOCAB = 12;
export const MIN_QUESTIONS = 9;

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HEX64_RE = /^[0-9a-f]{64}$/;

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isArr = (v) => Array.isArray(v);

function checkJa(errors, where, text) {
  if (!isStr(text)) errors.push(`${where}: thiếu nội dung`);
  else if (hasBrokenRuby(text)) errors.push(`${where}: cú pháp furigana {chữ|cách đọc} bị lỗi`);
}

function checkDocument(errors, where, doc) {
  if (!doc || typeof doc !== 'object') return errors.push(`${where}: thiếu tài liệu`);
  if (!isStr(doc.title)) errors.push(`${where}.title: thiếu tiêu đề`);
  if (doc.kind === 'table') {
    if (!isArr(doc.headers) || doc.headers.length < 2) errors.push(`${where}.headers: cần ≥ 2 cột`);
    if (!isArr(doc.rows) || doc.rows.length < 1) errors.push(`${where}.rows: cần ≥ 1 dòng`);
    else doc.rows.forEach((r, i) => {
      if (!isArr(r) || r.length !== (doc.headers || []).length) errors.push(`${where}.rows[${i}]: số ô khác số cột`);
    });
  } else if (doc.kind === 'bar') {
    if (!isArr(doc.labels) || doc.labels.length < 2) errors.push(`${where}.labels: cần ≥ 2 cột`);
    if (!isArr(doc.values) || doc.values.length !== (doc.labels || []).length
      || !doc.values.every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0)) {
      errors.push(`${where}.values: phải là số ≥ 0, cùng số lượng với labels`);
    }
    if (!isStr(doc.unit)) errors.push(`${where}.unit: thiếu đơn vị`);
  } else if (doc.kind === 'text') {
    if (!isArr(doc.lines) || doc.lines.length < 1) errors.push(`${where}.lines: cần ≥ 1 dòng`);
  } else {
    errors.push(`${where}.kind: phải là table | bar | text`);
  }
}

/**
 * Kiểm cấu trúc một câu hỏi (không kiểm review).
 * opts.pendingScenes: khoá chờ ảnh (SPEC-5) được nhận cho `scene.art` — chỉ truyền khi build/validate `--draft`.
 * opts.sceneFiles: ảnh cảnh theo manifest (art.sceneFiles): khoá bộ đề có ảnh pick là khoá hợp lệ (SPEC-8 AC-8-4).
 */
export function validateQuestion(q, where = q?.id ?? 'question', { pendingScenes = [], sceneFiles: files = {} } = {}) {
  const errors = [];
  if (!q || typeof q !== 'object') return [`${where}: không phải object`];
  if (!isStr(q.id) || !ID_RE.test(q.id)) errors.push(`${where}.id: chỉ dùng a-z, 0-9, dấu gạch`);
  const expectedPart = QUESTION_TYPES[q.type];
  if (!expectedPart) errors.push(`${where}.type: phải là một trong ${Object.keys(QUESTION_TYPES).join(', ')}`);
  else if (q.part !== expectedPart) errors.push(`${where}.part: dạng ${q.type} thuộc phần ${expectedPart}`);
  if (SCENE_TYPES.includes(q.type)) {
    if (!q.scene || !isStr(q.scene.vi)) errors.push(`${where}.scene: cần mô tả bối cảnh (vi)`);
    else if (!sceneKeys(files).includes(q.scene.art) && !pendingScenes.includes(q.scene.art)) {
      errors.push(`${where}.scene.art: phải là một trong ${SCENE_KEYS.join(', ')} (khoá chờ ảnh chỉ được nhận khi --draft)`);
    } else if ('icon' in q.scene) errors.push(`${where}.scene.icon: không dùng emoji, chỉ dùng scene.art`);
  }
  if (q.part === 1 || q.part === 2) {
    if (!isArr(q.audio) || q.audio.length < 1) errors.push(`${where}.audio: câu phần 1–2 cần lời thoại`);
    else q.audio.forEach((line, i) => checkJa(errors, `${where}.audio[${i}].text`, line?.text));
  } else if (q.audio !== undefined) {
    errors.push(`${where}.audio: phần 3 (読解) không có âm thanh`);
  }
  if (DOCUMENT_TYPES.includes(q.type)) checkDocument(errors, `${where}.document`, q.document);
  if (q.type === '総合読解') {
    if (!q.passage || !isArr(q.passage.lines) || q.passage.lines.length < 2) errors.push(`${where}.passage: 総合読解 cần văn bản ≥ 2 dòng`);
    else q.passage.lines.forEach((l, i) => checkJa(errors, `${where}.passage.lines[${i}]`, l));
  }
  checkJa(errors, `${where}.stem`, q.stem);
  if (!isArr(q.options) || q.options.length !== 4) errors.push(`${where}.options: cần đúng 4 lựa chọn`);
  else {
    q.options.forEach((o, i) => checkJa(errors, `${where}.options[${i}]`, o));
    if (new Set(q.options).size !== 4) errors.push(`${where}.options: các lựa chọn bị trùng`);
  }
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) errors.push(`${where}.answer: phải là số nguyên 0–3`);
  const ex = q.explanation;
  if (!ex || !isStr(ex.correct)) errors.push(`${where}.explanation.correct: thiếu giải thích vì sao đúng`);
  if (!ex || !isArr(ex.options) || ex.options.length !== 4 || !ex.options.every(isStr)) {
    errors.push(`${where}.explanation.options: cần giải thích cho cả 4 lựa chọn`);
  }
  if (!isStr(q.author)) errors.push(`${where}.author: thiếu người soạn`);
  return errors;
}

/** Kiểm cấu trúc một mục từ vựng (không kiểm review). */
export function validateVocab(v, where = v?.id ?? 'vocab') {
  const errors = [];
  if (!v || typeof v !== 'object') return [`${where}: không phải object`];
  if (!isStr(v.id) || !ID_RE.test(v.id)) errors.push(`${where}.id: chỉ dùng a-z, 0-9, dấu gạch`);
  if (!isStr(v.word)) errors.push(`${where}.word: thiếu từ`);
  if (!isStr(v.reading) || !/^[぀-ヿー・ 　〜～]+$/.test(v.reading)) errors.push(`${where}.reading: cách đọc phải viết bằng kana`);
  if (!isStr(v.meaning)) errors.push(`${where}.meaning: thiếu nghĩa tiếng Việt`);
  if (!v.example || typeof v.example !== 'object') errors.push(`${where}.example: thiếu ví dụ`);
  else {
    checkJa(errors, `${where}.example.ja`, v.example.ja);
    if (!isStr(v.example.vi)) errors.push(`${where}.example.vi: thiếu dịch ví dụ`);
  }
  if (!isStr(v.author)) errors.push(`${where}.author: thiếu người soạn`);
  return errors;
}

/** Kiểm kết quả kiểm định 2 reviewer gắn với hash nội dung (AC-1-3, AC-1-6). */
export function validateReview(item, reports, where = item?.id ?? 'item', shas = {}, hashOf = (it) => itemHash(it, shas)) {
  const errors = [];
  const r = item?.review;
  if (!r || typeof r !== 'object') return [`${where}.review: chưa được kiểm định`];
  if (r.status !== 'verified') errors.push(`${where}.review.status: phải là "verified"`);
  if (!isArr(r.by) || r.by.length !== 2 || !r.by.every(isStr)) return [...errors, `${where}.review.by: cần đúng 2 reviewer`];
  if (r.by[0] === r.by[1]) errors.push(`${where}.review.by: 2 reviewer phải khác nhau`);
  if (r.by.includes(item.author)) errors.push(`${where}.review.by: reviewer không được là người soạn`);
  if (!isStr(r.date) || !DATE_RE.test(r.date)) errors.push(`${where}.review.date: dạng YYYY-MM-DD`);
  let hash;
  try { hash = hashOf(item); } catch (e) { return [...errors, `${where}: ${e.message}`]; }
  if (r.hash !== hash) errors.push(`${where}.review.hash: nội dung đã đổi sau khi duyệt, cần duyệt lại`);
  for (const reviewer of r.by) {
    const row = latestRow(reports?.[reviewer], item.id);
    if (!row) errors.push(`${where}: không có kết quả của ${reviewer} trong docs/content-review/${reviewer}.json`);
    else if (row.result !== 'pass') errors.push(`${where}: ${reviewer} đánh "${row.result}" — không được xuất bản`);
    else if (row.hash !== hash) errors.push(`${where}: ${reviewer} duyệt bản khác (hash lệch)`);
  }
  return errors;
}

/** Dòng mới nhất của một mục trong báo cáo của một reviewer (dòng sau thắng dòng trước). */
export function latestRow(rows, itemId) {
  if (!isArr(rows)) return undefined;
  let found;
  for (const row of rows) if (row && row.itemId === itemId) found = row;
  return found;
}

/** Kiểm định dạng một file báo cáo reviewer. */
export function validateReport(reviewer, rows) {
  const errors = [];
  if (!isArr(rows)) return [`docs/content-review/${reviewer}.json: phải là mảng`];
  rows.forEach((row, i) => {
    const w = `docs/content-review/${reviewer}.json[${i}]`;
    if (!row || typeof row !== 'object') return errors.push(`${w}: không phải object`);
    if (row.reviewer !== reviewer) errors.push(`${w}.reviewer: phải trùng tên file (${reviewer})`);
    if (!isStr(row.itemId)) errors.push(`${w}.itemId: thiếu`);
    if (!isStr(row.hash) || !HEX64_RE.test(row.hash)) errors.push(`${w}.hash: phải là sha256 hex`);
    if (!['pass', 'fail', 'unclear'].includes(row.result)) errors.push(`${w}.result: pass | fail | unclear`);
    if (!isStr(row.date) || !DATE_RE.test(row.date)) errors.push(`${w}.date: dạng YYYY-MM-DD`);
    if (row.result !== 'pass' && !isStr(row.notes)) errors.push(`${w}.notes: cần ghi lý do khi không pass`);
  });
  return errors;
}

/** Kiểm facts.json: mọi sự kiện có nguồn tồn tại và ngày đối chiếu (AC-1-4). */
export function validateFacts(facts) {
  const errors = [];
  if (!facts || typeof facts !== 'object') return ['facts.json: không đọc được'];
  const sources = facts.sources || {};
  for (const [key, s] of Object.entries(sources)) {
    if (!isStr(s?.title) || !isStr(s?.url) || !/^https:\/\//.test(s.url)) errors.push(`facts.sources.${key}: cần title và url https`);
  }
  const walk = (node, path) => {
    if (isArr(node)) return node.forEach((n, i) => walk(n, `${path}[${i}]`));
    if (!node || typeof node !== 'object') return;
    if ('src' in node) {
      if (!isArr(node.src) || node.src.length === 0) errors.push(`${path}.src: cần ít nhất 1 nguồn`);
      else node.src.forEach((k) => { if (!sources[k]) errors.push(`${path}.src: nguồn "${k}" không có trong facts.sources`); });
      if (!isStr(node.checked) || !DATE_RE.test(node.checked)) errors.push(`${path}.checked: cần ngày đối chiếu YYYY-MM-DD`);
    }
    for (const [k, v] of Object.entries(node)) if (k !== 'sources' && typeof v === 'object') walk(v, `${path}.${k}`);
  };
  walk(facts, 'facts');
  const levels = facts.levels?.items;
  if (!isArr(levels) || levels.length !== 6) errors.push('facts.levels.items: cần đủ 6 level J1+…J5');
  return errors;
}

/** Kiểm một level (cấu trúc + độ phủ). */
export function validateLevel(level, facts, opts = {}) {
  const errors = [];
  const w = `levels/${level?.id ?? '?'}.json`;
  if (!LEVEL_IDS.includes(level?.id)) return [`${w}: id phải là một trong ${LEVEL_IDS.join(', ')}`];
  for (const k of ['name', 'factLevel', 'color', 'title', 'metaDescription', 'intro']) {
    if (!isStr(level[k])) errors.push(`${w}.${k}: thiếu`);
  }
  if ('character' in level) errors.push(`${w}.character: bỏ trường này — nhân vật chỉ xuất hiện trong hình cảnh (SPEC-1 v10)`);
  if (!facts?.levels?.items?.some((l) => l.id === level.factLevel)) errors.push(`${w}.factLevel: không có trong facts.levels`);
  if (!isArr(level.focus) || level.focus.length < 3) errors.push(`${w}.focus: cần ≥ 3 trọng tâm học`);
  if (typeof level.cardLine !== 'string' || level.cardLine.length < 10 || level.cardLine.length > 80) errors.push(`${w}.cardLine: cần chuỗi 10–80 ký tự (AC-1-35)`);
  if (!isArr(level.vocab) || level.vocab.length < MIN_VOCAB) errors.push(`${w}.vocab: cần ≥ ${MIN_VOCAB} mục`);
  else level.vocab.forEach((v) => errors.push(...validateVocab(v, `${w} ${v?.id}`)));
  if (!isArr(level.questions) || level.questions.length < MIN_QUESTIONS) errors.push(`${w}.questions: cần ≥ ${MIN_QUESTIONS} câu`);
  else {
    level.questions.forEach((q) => errors.push(...validateQuestion(q, `${w} ${q?.id}`, opts)));
    const missing = Object.keys(QUESTION_TYPES).filter((t) => !level.questions.some((q) => q.type === t));
    if (missing.length) errors.push(`${w}.questions: thiếu dạng ${missing.join(', ')}`);
  }
  return errors;
}

/** Kiểm mock.json: chỉ tham chiếu câu đã có, đúng phần thi. */
export function validateMock(mock, questionsById) {
  const errors = [];
  if (!mock || !isArr(mock.parts) || mock.parts.length !== 3) return ['mock.json: cần đúng 3 phần'];
  mock.parts.forEach((p, i) => {
    const w = `mock.parts[${i}]`;
    if (p.part !== i + 1) errors.push(`${w}.part: phải là ${i + 1}`);
    if (!isArr(p.items) || p.items.length < 1) errors.push(`${w}.items: cần ≥ 1 câu`);
    else {
      if (new Set(p.items).size !== p.items.length) errors.push(`${w}.items: câu bị lặp`);
      p.items.forEach((id) => {
        const q = questionsById.get(id);
        if (!q) errors.push(`${w}: câu "${id}" không có trong levels`);
        else if (q.part !== p.part) errors.push(`${w}: câu "${id}" thuộc phần ${q.part}`);
      });
    }
  });
  return errors;
}

/** Tất cả mục cần kiểm định (câu hỏi + từ vựng) của các level. */
export function reviewableItems(levels) {
  return levels.flatMap((l) => [...(l.vocab || []), ...(l.questions || [])]);
}

/**
 * Kiểm toàn bộ nội dung.
 * @param {{site, facts, levels, mock, reports}} content
 * @param {{requireReview?: boolean}} opts requireReview=false cho bản nháp của người soạn.
 */
/**
 * Kiểm ảnh (AC-1-24, AC-1-25): mỗi icon, icon level, hình cảnh và banner mà mã dùng có file; mỗi cảnh có nhân vật hợp lệ và alt;
 * mỗi ảnh có dòng manifest với sha256 trùng file. images: {'img/...': {sha256, width, height, bytes}}.
 */
export const IMAGE_LIMITS = Object.freeze({ 'img/icon/': 40 * 1024, 'img/scene/': 220 * 1024, 'img/hero/': 260 * 1024 });
export function validateImages(images, manifest) {
  const errors = [];
  if (!images || typeof images !== 'object') return ['ảnh: không đọc được src/assets/img'];
  const files = sceneFiles(manifest);
  const need = [
    ...ICON_NAMES.map((n) => `img/icon/${n}.png`),
    // SCENE_KEYS + mọi ảnh cảnh có dòng manifest (SPEC-8: dòng manifest mà thiếu file là lỗi).
    ...sceneKeys(files).map((k) => scenePath(k, files)),
    HERO_PATH,
  ];
  for (const p of need) if (!images[p]) errors.push(`ảnh: thiếu ${p}`);
  for (const k of SCENE_KEYS) {
    const s = SCENES[k];
    if (!isArr(s.cast) || !s.cast.length || !s.cast.every((c) => CHARACTERS[c])) errors.push(`art.SCENES.${k}.cast: cần ít nhất 1 nhân vật hợp lệ`);
    if (!isStr(s.alt)) errors.push(`art.SCENES.${k}.alt: thiếu`);
  }
  const byFile = new Map(Object.values(manifest || {}).map((m) => [m?.file, m]));
  for (const [p, img] of Object.entries(images)) {
    if (!img.width || !img.height) errors.push(`ảnh ${p}: không đọc được kích thước`);
    const limit = Object.entries(IMAGE_LIMITS).find(([dir]) => p.startsWith(dir))?.[1];
    if (limit && img.bytes > limit) errors.push(`ảnh ${p}: ${Math.round(img.bytes / 1024)} KB > ${limit / 1024} KB`);
    const m = byFile.get(`src/assets/${p}`);
    if (!m) errors.push(`ảnh ${p}: không có trong tools/art/manifest.json`);
    else {
      if (m.sha256 !== img.sha256) errors.push(`ảnh ${p}: sha256 lệch manifest (thay ảnh mà chưa pick lại?)`);
      for (const k of ['model', 'prompt', 'date']) if (!isStr(m[k])) errors.push(`manifest ${p}: thiếu ${k}`);
    }
  }
  return errors;
}

export function validateContent(
  { site, facts, levels, mock, reports = {}, images, manifest, sets = [], scale, chat },
  { requireReview = true, draft = false, pendingScenes = [] } = {},
) {
  const errors = [];
  const files = sceneFiles(manifest);
  const shas = sceneShas(images, files);
  // Khoá chờ ảnh và bộ đề nháp chỉ có hiệu lực ở chế độ nháp (SPEC-5).
  const pending = draft ? pendingScenes : [];
  for (const k of ['name', 'tagline', 'repo', 'lastUpdated', 'defaultSiteUrl']) if (!isStr(site?.[k])) errors.push(`site.json.${k}: thiếu`);
  errors.push(...validateFacts(facts));
  const ids = (levels || []).map((l) => l?.id);
  for (const id of LEVEL_IDS) if (!ids.includes(id)) errors.push(`levels: thiếu ${id}.json`);
  (levels || []).forEach((l) => errors.push(...validateLevel(l, facts, { pendingScenes: pending, sceneFiles: files })));

  const usedSets = setsFor(sets, { draft });
  const all = [...reviewableItems(levels || []), ...usedSets.flatMap((st) => (isArr(st?.questions) ? st.questions : []))];
  const seen = new Set();
  for (const item of all) {
    if (seen.has(item?.id)) errors.push(`id "${item?.id}" bị trùng`);
    seen.add(item?.id);
  }
  const questionsById = new Map((levels || []).flatMap((l) => l.questions || []).map((q) => [q.id, q]));
  errors.push(...validateMock(mock, questionsById));
  errors.push(...validateImages(images, manifest));
  errors.push(...validateMockSets(usedSets, {
    practice: (levels || []).flatMap((l) => l.questions || []), siteName: site?.name, pendingScenes: pending, shas, sceneFiles: files,
  }));
  // SPEC-7 (1a): chỉ khi loader đưa dữ liệu quy mô (test đơn vị không truyền thì bỏ qua).
  if (scale) errors.push(...scaleErrors(usedSets, scale, { practice: (levels || []).flatMap((l) => l.questions || []), allSets: sets }));
  // SPEC-3: Knowledge Graph hội thoại (loader đưa vào khi có src/content/chat/bjt-kg.json).
  if (chat) {
    errors.push(...validateChatKg(chat));
    for (const n of chatReviewNodes(chat)) if (seen.has(n.id)) errors.push(`id "${n.id}" bị trùng (chat)`);
  }

  if (requireReview) {
    for (const [reviewer, rows] of Object.entries(reports)) errors.push(...validateReport(reviewer, rows));
    for (const item of reviewableItems(levels || [])) errors.push(...validateReview(item, reports, item?.id, shas));
    if (chat) for (const n of chatReviewNodes(chat)) errors.push(...validateReview(n, reports, n.id, shas, (x) => chatItemHash(chat, x)));
  }
  return errors;
}

/* ---------------- bộ đề thi thử 80 câu (SPEC-5) ---------------- */

/** Mức `level` của câu trong bộ đề (ước lượng của trang, dễ → khó) và 5 nhóm của khung độ khó. */
export const SET_LEVELS = Object.freeze(['J5', 'J4', 'J3', 'J2', 'J1', 'J1+']);
export const SET_BANDS = Object.freeze(['J5–J4', 'J3', 'J2', 'J1', 'J1+']);
export const bandOf = (level) => (level === 'J5' || level === 'J4' ? 'J5–J4' : level);
/** Khung độ khó chung cho cả 3 bộ (SPEC-5 mục Thiết kế): số câu theo dạng × nhóm [J5–J4, J3, J2, J1, J1+]. */
export const SET_FRAME = Object.freeze({
  場面把握: [2, 2, 1, 0, 0],
  発言聴解: [2, 3, 3, 1, 1],
  総合聴解: [1, 3, 3, 2, 1],
  状況把握: [2, 2, 1, 0, 0],
  資料聴読解: [1, 3, 3, 2, 1],
  総合聴読解: [1, 3, 3, 2, 1],
  '語彙・文法': [2, 3, 3, 1, 1],
  表現読解: [1, 3, 3, 2, 1],
  総合読解: [0, 2, 4, 2, 2],
});
export const SET_SIZE = 80;
const SET_ID_RE = /^de-([a-z0-9]+)$/;
const TYPES = Object.keys(QUESTION_TYPES);

/** Tiền tố id câu của bộ đề: de-1 thành d1-q, de-mau thành dmau-q. */
export const setQuestionPrefix = (setId) => `d${SET_ID_RE.exec(setId)?.[1] ?? '?'}-q`;

/** Bộ đề dùng ở chế độ này: build thường bỏ bộ nháp (`"draft": true`), bản nháp dùng mọi bộ. */
export function setsFor(sets, { draft = false } = {}) {
  return (isArr(sets) ? sets : []).filter((st) => draft || st?.draft !== true);
}

/** Chữ Hán nằm ngoài cú pháp furigana {chữ|cách đọc} (AC-5-2: mọi chữ Hán trong câu bộ đề có furigana). */
export const bareKanji = (text) => String(text ?? '').replace(/\{[^{}|]+\|[^{}|]+\}/g, '').match(/\p{Script=Han}/gu) || [];

/** Chuẩn hoá để so trùng (AC-5-3): bỏ furigana và mọi khoảng trắng. */
export const normText = (text) => plain(text).replace(/\s+/g, '');

/**
 * Kiểm một bộ đề. Bộ hoàn chỉnh: đúng 80 câu, số câu từng dạng, thứ tự phần/dạng, id d<n>-q01…q80 liên tục,
 * `level` hợp lệ, khung độ khó khớp từng ô, `level` không giảm trong mỗi dạng (AC-5-1, 5-2, 5-4).
 * Bộ nháp (`"draft": true`, đang soạn hoặc đề mẫu): cùng kiểm định dạng, thứ tự, id liên tục, `level`; số câu và khung chỉ là trần
 * (không ô nào vượt khung), vì bộ chưa đủ câu.
 */
export function validateMockSet(set, { siteName = 'BJT-Learn', pendingScenes = [], sceneFiles: files = {} } = {}) {
  const errors = [];
  const w = `mock-sets/${set?.file ?? `${set?.id ?? '?'}.json`}`;
  if (!set || typeof set !== 'object') return [`${w}: không phải object`];
  if (!isStr(set.id) || !SET_ID_RE.test(set.id)) return [`${w}.id: dạng de-<số> (vd de-1)`];
  if (set.file && set.file !== `${set.id}.json`) errors.push(`${w}.id: phải trùng tên file (${set.id}.json)`);
  if ('draft' in set && typeof set.draft !== 'boolean') errors.push(`${w}.draft: true | false`);
  for (const k of ['name', 'title', 'metaDescription', 'intro']) if (!isStr(set[k])) errors.push(`${w}.${k}: thiếu`);
  if (isStr(set.title) && `${set.title} | ${siteName}`.length > 60) errors.push(`${w}.title: tiêu đề trang "${set.title} | ${siteName}" quá 60 ký tự`);
  if (isStr(set.metaDescription) && (set.metaDescription.length < 120 || set.metaDescription.length > 160)) {
    errors.push(`${w}.metaDescription: cần 120–160 ký tự (đang ${set.metaDescription.length})`);
  }
  const qs = set.questions;
  if (!isArr(qs) || qs.length < 1) return [...errors, `${w}.questions: cần ≥ 1 câu`];
  const complete = set.draft !== true;
  const prefix = setQuestionPrefix(set.id);
  qs.forEach((q, i) => {
    const qw = `${w} ${q?.id ?? `#${i + 1}`}`;
    errors.push(...validateQuestion(q, qw, { pendingScenes, sceneFiles: files }));
    const id = `${prefix}${String(i + 1).padStart(2, '0')}`;
    if (q?.id !== id) errors.push(`${qw}.id: câu thứ ${i + 1} phải có id ${id}`);
    if (!SET_LEVELS.includes(q?.level)) errors.push(`${qw}.level: phải là một trong ${SET_LEVELS.join(', ')}`);
    const fields = [q?.stem, ...(isArr(q?.options) ? q.options : []), ...(isArr(q?.audio) ? q.audio.map((a) => a?.text) : []),
      ...(q?.passage ? [q.passage.title, ...(isArr(q.passage.lines) ? q.passage.lines : [])] : [])];
    const bare = [...new Set(fields.flatMap(bareKanji))];
    if (bare.length) errors.push(`${qw}: chữ Hán chưa có furigana: ${bare.join(' ')}`);
  });
  // Thứ tự thi: phần 1 → 3, trong phần theo thứ tự dạng chính thức; trong mỗi dạng level không giảm.
  for (let i = 1; i < qs.length; i++) {
    const a = TYPES.indexOf(qs[i - 1]?.type);
    const b = TYPES.indexOf(qs[i]?.type);
    if (a >= 0 && b >= 0 && b < a) errors.push(`${w} ${qs[i].id}: sai thứ tự dạng (${qs[i].type} đứng sau ${qs[i - 1].type})`);
    if (a >= 0 && a === b && SET_LEVELS.indexOf(qs[i].level) >= 0 && SET_LEVELS.indexOf(qs[i].level) < SET_LEVELS.indexOf(qs[i - 1].level)) {
      errors.push(`${w} ${qs[i].id}: level giảm trong dạng ${qs[i].type} (${qs[i - 1].level} → ${qs[i].level}), xếp dễ → khó`);
    }
  }
  if (complete && qs.length !== SET_SIZE) errors.push(`${w}.questions: cần đúng ${SET_SIZE} câu (đang ${qs.length})`);
  if (!complete && qs.length > SET_SIZE) errors.push(`${w}.questions: tối đa ${SET_SIZE} câu`);
  for (const t of TYPES) {
    const ofType = qs.filter((q) => q?.type === t);
    const need = SET_FRAME[t].reduce((n, x) => n + x, 0);
    if (complete ? ofType.length !== need : ofType.length > need) errors.push(`${w}: dạng ${t} cần ${complete ? 'đúng' : 'tối đa'} ${need} câu (đang ${ofType.length})`);
    SET_BANDS.forEach((band, j) => {
      const n = ofType.filter((q) => bandOf(q.level) === band).length;
      if (complete ? n !== SET_FRAME[t][j] : n > SET_FRAME[t][j]) {
        errors.push(`${w}: khung độ khó ${t} × ${band} cần ${complete ? 'đúng' : 'tối đa'} ${SET_FRAME[t][j]} câu (đang ${n})`);
      }
    });
  }
  return errors;
}

/** Lời thoại tính trùng (AC-5-3): mọi lời không phải ナレーター dài ≥ 8 ký tự sau chuẩn hoá (câu dẫn ナレーター và câu chào ngắn được lặp). */
const DIALOGUE_MIN = 8;
const dialogueLines = (q) => (isArr(q?.audio) ? q.audio : [])
  .filter((a) => a?.speaker !== 'ナレーター').map((a) => normText(a?.text)).filter((t) => t.length >= DIALOGUE_MIN);

/**
 * Kiểm các bộ đề cùng nhau và với câu luyện (AC-5-3, AC-5-6): id bộ không trùng; không hai câu (bộ đề + câu luyện) trùng stem + options
 * đã chuẩn hoá; câu bộ đề không dùng lại passage, document, lời thoại của câu khác; mỗi câu bộ đề có hình dùng một khoá riêng
 * (không câu nào khác dùng khoá đó) và ảnh không trùng sha256 với ảnh của câu khác.
 */
export function validateMockSets(sets, { practice = [], siteName, pendingScenes = [], shas = {}, sceneFiles: files = {} } = {}) {
  const errors = [];
  const ids = new Set();
  for (const st of sets) {
    if (ids.has(st?.id)) errors.push(`mock-sets: id bộ "${st?.id}" bị trùng`);
    ids.add(st?.id);
    errors.push(...validateMockSet(st, { siteName, pendingScenes, sceneFiles: files }));
  }
  const setQs = sets.flatMap((st) => (isArr(st?.questions) ? st.questions.filter((q) => q && typeof q === 'object') : []));
  const all = [...practice.map((q) => ({ q, set: false })), ...setQs.map((q) => ({ q, set: true }))];
  const seen = { item: new Map(), passage: new Map(), document: new Map(), line: new Map() };
  const check = (kind, key, entry, label) => {
    if (!key) return;
    const prev = seen[kind].get(key);
    if (!prev) seen[kind].set(key, entry);
    else if ((prev.set || entry.set) && prev.q.id !== entry.q.id) errors.push(`${entry.q.id}: ${label} trùng với ${prev.q.id}`);
  };
  for (const e of all) {
    const { q } = e;
    check('item', `${normText(q.stem)}\u0000${(isArr(q.options) ? q.options : []).map(normText).join('\u0001')}`, e, 'stem + options');
    if (q.passage && isArr(q.passage.lines)) check('passage', q.passage.lines.map(normText).join('\u0001'), e, 'passage');
    if (q.document) check('document', canonicalJson(q.document), e, 'document');
    for (const line of new Set(dialogueLines(q))) check('line', line, e, `lời thoại "${line.slice(0, 20)}…"`);
  }
  // Khoá hình: câu luyện còn dùng chung khoá cũ (SPEC-6, trạng thái trung gian), nên chỉ bắt câu bộ đề.
  const artUsers = new Map();
  for (const { q } of all) if (q.scene?.art) artUsers.set(q.scene.art, [...(artUsers.get(q.scene.art) || []), q.id]);
  for (const q of setQs) {
    if (!q.scene?.art) continue;
    const users = artUsers.get(q.scene.art);
    if (users.length > 1) errors.push(`${q.id}: khoá hình "${q.scene.art}" dùng chung với ${users.filter((x) => x !== q.id).join(', ')} (mỗi câu một hình, SPEC-6)`);
    const sha = shas[q.scene.art];
    const same = sha ? [...artUsers.keys()].filter((k) => k !== q.scene.art && shas[k] === sha) : [];
    if (same.length) errors.push(`${q.id}: ảnh "${q.scene.art}" trùng sha256 với ảnh ${same.join(', ')}`);
  }
  return errors;
}

/**
 * Bộ đề được dựng (SPEC-5 AC-5-5 v5, SPEC-7 AC-7-4 v13). Bản nháp: mọi bộ (kể cả bộ nháp, câu chưa duyệt).
 * Build thường: phát hành TỪNG BỘ đánh số thoả (1) không nháp, (2) đủ 80 câu và mọi câu verified đúng hash (gồm ảnh),
 * (3) đợt của bộ (waveOf, 5 bộ) có mẫu reviewer 3 mới nhất ≥ 10 % số câu của cả đợt (5 × 80) và lỗi ≤ 5 %.
 * Không cần đủ đợt, không cần dãy liên tiếp. Bộ chưa đạt không làm hỏng build, chỉ không được dựng.
 * Trả về { sets (theo số bộ tăng dần), reasons } (reasons: vì sao từng bộ/đợt chưa phát hành; rỗng khi mọi bộ đánh số đều được dựng).
 */
export function releasableSets(sets, { draft = false, reports = {}, shas = {}, samples = [] } = {}) {
  const usable = setsFor(sets, { draft });
  // bản nháp: sắp theo số bộ (de-2 trước de-10), bộ không đánh số (de-mau) xuống cuối (BL-25, H-4/M-4)
  if (draft) return { sets: [...usable].sort((x, y) => (setNumber(x.id) || Infinity) - (setNumber(y.id) || Infinity)), reasons: [] };
  const numbered = numberedSets(usable).sort((x, y) => setNumber(x.id) - setNumber(y.id));
  const reasons = numberedSets(sets).filter((st) => st?.draft === true).sort((x, y) => setNumber(x.id) - setNumber(y.id))
    .map((st) => `${st.id}: còn là bản nháp`);
  if (!numbered.length) reasons.push('chưa có bộ đề đánh số nào ngoài bản nháp');
  const waveOk = new Map();
  const waveCheck = (wave) => {
    if (waveOk.has(wave)) return waveOk.get(wave);
    const first = (wave - 1) * WAVE_SIZE + 1;
    const label = `đợt ${wave} (de-${first}…de-${first + WAVE_SIZE - 1})`;
    const s = waveSample(samples, wave, WAVE_SIZE * SET_SIZE);
    const why = !s ? `${label} chưa lấy mẫu reviewer 3`
      : !s.enough ? `${label}: mẫu chưa đủ 10 % số câu`
        : s.rate > SAMPLE_FAIL_MAX ? `${label}: tỉ lệ lỗi mẫu ${(s.rate * 100).toFixed(1)} % > 5 %` : '';
    if (why) reasons.push(why);
    waveOk.set(wave, !why);
    return !why;
  };
  const released = [];
  for (const st of numbered) {
    const qs = isArr(st.questions) ? st.questions : [];
    if (qs.length !== SET_SIZE) { reasons.push(`${st.id}: có ${qs.length}/${SET_SIZE} câu`); continue; }
    const bad = qs.filter((q) => validateReview(q, reports, q.id, shas).length).length;
    if (bad) { reasons.push(`${st.id}: ${bad} câu chưa kiểm định đúng hash`); continue; }
    if (waveCheck(waveOf(setNumber(st.id)))) released.push(st);
  }
  return { sets: released, reasons };
}

/** Có bộ đề phát hành (≥ 1 bộ đánh số không nháp, SPEC-7 v13) → /thi-thu/ bỏ "Thi giờ thật" dùng ngân hàng (SPEC-5 AC-5-11). */
export const isFullRelease = (sets) => numberedSets((sets || []).filter((st) => st?.draft !== true)).length > 0;
