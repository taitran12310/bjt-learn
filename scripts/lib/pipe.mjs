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
// v8 AC-11-25 (a): phần mở đầu không mang khung — ngoặc chỉ người nhận thuần (（課長に）, （取引先へのメール）, （社内通知）…; ngoặc có nội dung như （お歳暮のお礼の手紙）, （自主回収を話し合う会議で） giữ), lời chào, もしもし, lời gọi tên + さん;
// lời chào / tên chỉ bỏ khi có dấu câu ngay sau (là lời gọi, không phải chủ ngữ: 坂本さんが… giữ nguyên).
const OPENER = /^(?:[（(][^）)、,をのでてが]{1,6}(?:へ|に)(?:の(?:メール|お知らせ|文書|報告))?[）)]|[（(](?:社内通知|伝言メモ)[）)]|(?:はい|ええ|あの[うー]?|すみません(?:が)?|失礼します|失礼いたします|お疲れ様です|お疲れさまです|おつかれさまです|いつも(?:大変)?お世話になっております|お世話になっております|平素より(?:格別の(?:お引き立て|ご高配|ご協力|ご愛顧)を賜り|大変お世話になっております)|もしもし|ちょっと(?:いい|よろしい)ですか|今よろしいですか|[\u4e00-\u9faf]{1,3}さん|皆さん|ねえ)(?=[、,。.！!？?\s\u3000])|[、。,.！!？?\s\u3000])+/u;
export function frameCard(q) {
  const p = (x) => plain(String(x ?? '')).replace(/\s+/g, ' ').trim();
  const ans = p(q.options?.[q.answer]);
  // 場面把握: đề chung "写真の様子を…" không mang khung → thẻ chỉ có đáp án đúng.
  if (q.type === '場面把握') return `${q.id}: ⟶ ${cut(ans, CARD_ANS)}`;
  const src = q.audio?.find((a) => a.speaker !== 'ナレーター')?.text ?? q.passage?.lines?.[1] ?? q.passage?.title ?? q.document?.title ?? q.stem ?? '';
  const raw = p(src);
  const gist = raw.replace(OPENER, '') || raw;
  return `${cut(`${q.id}: ${gist}`, CARD_GIST - 1)} ⟶ ${cut(ans, CARD_ANS)}`;
}

/**
 * v8 AC-11-25 (b): dạng liên quan — với mỗi dạng, mọi dạng có cặp trùng khung đã biết với nó (đối xứng), dựng từ frame-pairs.json.
 * `typeOf(id)` trả dạng của câu; cặp có câu không còn trong kho thì bỏ.
 */
export function frameRel(pairs, typeOf) {
  const R = new Map();
  const add = (a, b) => { if (!R.has(a)) R.set(a, new Set([a])); R.get(a).add(b); };
  for (const { id, old } of pairs ?? []) {
    const a = typeOf(id); const b = typeOf(old);
    if (!a || !b) continue;
    add(a, b); add(b, a);
  }
  return R;
}
/** Dạng câu cũ cần đọc khi kiểm lại các câu dạng `types`; dạng chưa có dữ liệu trong bảng → không lọc (null). */
export function relTypes(rel, types) {
  const out = new Set();
  for (const t of types) { if (!rel.has(t)) return null; for (const x of rel.get(t)) out.add(x); }
  return out;
}

/** v8 AC-11-25 (c): chia dòng thẻ (đã xếp theo dạng) thành k = ⌈độ dài / max⌉ mảnh liền nhau, độ dài gần đều; giữ tiêu đề dạng trong mỗi mảnh. */
export function shardLines(groups, max) {
  const items = groups.flatMap((g) => g.lines.map((line) => ({ type: g.type, line })));
  const headLen = (t) => `## ${t}`.length + 2;
  const total = groups.reduce((n, g) => n + headLen(g.type) + g.lines.reduce((m, l) => m + l.length + 1, 0), 0);
  const k = Math.max(1, Math.ceil(total / max));
  // Gom tham lam tới `limit` (tính cả tiêu đề dạng); chia đều total/k trước, nếu ra nhiều hơn k mảnh thì gom sát `max`.
  const pack = (limit) => {
    const out = []; let cur = []; let len = 0; let t = null;
    for (const it of items) {
      const add = it.line.length + 1 + (it.type !== t ? headLen(it.type) : 0);
      if (cur.length && len + add > limit) { out.push(cur); cur = []; len = 0; t = null; }
      const add2 = it.line.length + 1 + (it.type !== t ? headLen(it.type) : 0);
      cur.push(it); len += add2; t = it.type;
    }
    if (cur.length) out.push(cur);
    return out;
  };
  let shards = pack(Math.ceil(total / k));
  if (shards.length > k) shards = pack(max);
  return shards.map((sh) => {
    const out = [];
    let t = null;
    for (const { type, line } of sh) { if (type !== t) { if (t !== null) out.push(''); out.push(`## ${type}`); t = type; } out.push(line); }
    return out.join('\n');
  });
}

/**
 * v8 AC-11-24: câu dùng mã tránh (từ bộ avoidSince), là lần dùng thứ > maxUses của mã (đếm theo số bộ rồi số câu, mọi dòng assign),
 * hoặc trỏ tới mã không có — trừ câu trong exceptions (lý do ≥ 10 ký tự).
 */
// v9 AC-11-26: group = { cap, ids: [mọi câu của các bộ trong batch.json, kể cả bộ đã land], typeOf(id) } — vượt cap lần trong nhóm hoặc cùng mã cùng dạng → lỗi.
export function situationErrors(ids, { assign = {}, situations = [], avoid = [], avoidSince = {}, maxUses = Infinity, exceptions = {}, group = null, distinct = null } = {}) {
  const known = new Set(situations.map((s) => s.id));
  const num = (id) => { const m = /^d(\d+)-q(\d+)/.exec(id); return m ? [Number(m[1]), Number(m[2])] : [0, 0]; };
  const order = Object.keys(assign).sort((a, b) => { const [x1, y1] = num(a); const [x2, y2] = num(b); return x1 - x2 || y1 - y2 || a.localeCompare(b); });
  const nth = new Map(); const seen = new Map();
  for (const id of order) { const c = assign[id]; seen.set(c, (seen.get(c) || 0) + 1); nth.set(id, seen.get(c)); }
  const errs = [];
  for (const [id, why] of Object.entries(exceptions)) if (String(why ?? '').trim().length < 10) errs.push(`${id}: lý do ngoại lệ mã tình huống quá ngắn (_plan.json situationExceptions)`);
  for (const id of ids) {
    if (exceptions[id]) continue;
    const c = assign[id];
    if (c === undefined) { errs.push(`${id}: chưa có dòng assign trong _topics.json`); continue; }
    if (!known.has(c)) { errs.push(`${id}: mã tình huống "${c}" không có trong _topics.json`); continue; }
    if (avoid.includes(c) && num(id)[0] >= (avoidSince[c] ?? 0)) errs.push(`${id}: mã tình huống "${c}" nằm trong avoidSituations (_plan.json) — đổi sang mã khác cùng chủ đề`);
    if (nth.get(id) > maxUses) errs.push(`${id}: mã tình huống "${c}" là lần dùng thứ ${nth.get(id)} (> ${maxUses}) — đổi sang mã ít dùng hơn`);
    if (group && group.ids.includes(id)) {
      const same = group.ids.filter((x) => assign[x] === c);
      if (same.length > group.cap) errs.push(`${id}: mã tình huống "${c}" dùng ${same.length} lần trong nhóm (> ${group.cap}) — đổi sang mã khác`);
      const twin = same.find((x) => x !== id && group.typeOf(x) === group.typeOf(id));
      if (twin) errs.push(`${id}: mã tình huống "${c}" cùng dạng với ${twin} trong nhóm — đổi sang mã khác`);
    }
    // BL-18: bộ từ distinct.since trở đi không dùng mã đã có ở cùng dạng trong bộ khác (ngoài nhóm; trong nhóm đã báo ở trên).
    if (distinct && num(id)[0] >= distinct.since) {
      const old = order.find((x) => assign[x] === c && num(x)[0] !== num(id)[0] && !(group && group.ids.includes(x)) && distinct.typeOf(x) === distinct.typeOf(id));
      if (old) errs.push(`${id}: mã tình huống "${c}" đã dùng cùng dạng ở ${old} (bộ khác) — đổi sang mã khác`);
    }
  }
  return errs;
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

/* ---------------- v9: chạy theo nhóm (SPEC-11 AC-11-26 … AC-11-29) ---------------- */

/** Dạng của ô thứ i (q01…q80) — cùng thứ tự ô với plan-set (QUESTION_TYPES × SET_BANDS × SET_FRAME). */
export function slotTypes(QUESTION_TYPES, SET_FRAME, SET_BANDS) {
  return Object.keys(QUESTION_TYPES).flatMap((type) => SET_BANDS.flatMap((_, j) => Array(SET_FRAME[type][j]).fill(type)));
}
/** cap = ⌈80 × số bộ / classSize⌉; classSize = số mã của lớp `since` lớn nhất. */
export function batchCap(count, situations, size = 80) {
  const top = Math.max(...situations.map((s) => s.since ?? 1));
  const classSize = situations.filter((s) => (s.since ?? 1) === top).length;
  return { cap: Math.ceil((size * count) / classSize), classSize };
}
/** "22-26" → [22..26] hoặc null. */
export function parseRange(x) {
  const m = /^(\d+)-(\d+)$/.exec(String(x ?? ''));
  if (!m) return null;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a <= b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : null;
}
const setNum = (id) => Number(/^d(\d+)-q/.exec(id)?.[1]);
/** group cho situationErrors: mọi dòng assign của các bộ trong nhóm. */
export function groupFor(sets, cap, assign, types) {
  const ids = Object.keys(assign).filter((k) => sets.includes(setNum(k)));
  return { cap, ids, typeOf: (id) => types[Number(id.split('-q')[1]) - 1] };
}
/** typeUsed cho planSet: Map(mã → Set(dạng)) từ assign của mọi bộ khác `self` (BL-18, luật khác dạng với bộ cũ). */
export function typeUses(assign, self, types) {
  const out = new Map();
  for (const [k, v] of Object.entries(assign)) {
    if (setNum(k) === self) continue;
    out.set(v, (out.get(v) || new Set()).add(types[Number(k.split('-q')[1]) - 1]));
  }
  return out;
}
/** group cho planSet: Map(mã → [dạng, …]) từ assign của các bộ trong nhóm trừ bộ đang lập. */
export function groupUses(sets, self, assign, types) {
  const uses = new Map();
  for (const [k, v] of Object.entries(assign)) {
    const n = setNum(k);
    if (n === self || !sets.includes(n)) continue;
    uses.set(v, [...(uses.get(v) || []), types[Number(k.split('-q')[1]) - 1]]);
  }
  return uses;
}
/** Mọi cặp câu khác bộ cùng mã trong nhóm có ít nhất một câu thuộc T (AC-11-27). */
export function sharedPairs(assign, groupSets, T) {
  const by = new Map();
  for (const [k, v] of Object.entries(assign)) if (groupSets.includes(setNum(k))) by.set(v, [...(by.get(v) || []), k]);
  const out = [];
  for (const [code, ids] of by) {
    const s = [...ids].sort();
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
      if (setNum(s[i]) === setNum(s[j])) continue;
      if (T.includes(setNum(s[i])) || T.includes(setNum(s[j]))) out.push([s[i], s[j], code]);
    }
  }
  return out;
}
/** Phân kết quả lượt nhóm về từng bộ của T: cặp hai bộ cùng T → bộ số lớn hơn (đổi chiều); cặp với bộ ngoài T → bộ thuộc T. */
export function distributeFrames(rows, T) {
  const out = Object.fromEntries(T.map((n) => [n, []]));
  for (const r of rows) {
    let { id, old } = r;
    const [a, b] = [setNum(id), setNum(old)];
    if (T.includes(b) && (!T.includes(a) || b > a)) [id, old] = [old, id];
    const n = setNum(id);
    if (out[n]) out[n].push({ ...r, id, old });
  }
  return out;
}
/** Bản lọc _topics.json: bỏ dòng assign của các bộ trong `drop` (AC-11-28 bước 3). */
export function filterTopics(text, drop) {
  const t = JSON.parse(text);
  t.assign = Object.fromEntries(Object.entries(t.assign || {}).filter(([k]) => !drop.includes(setNum(k))));
  return `${JSON.stringify(t, null, 2)}\n`;
}
/** Bản lọc art-prompts.mjs: bỏ dòng mốc và khối cảnh của các bộ trong `drop`. */
export function filterScenes(src, drop) {
  return src.split('\n').filter((l) => !drop.some((m) => l === `  // Đề ${m} (SPEC-7): 30 cảnh.` || l.startsWith(`  "d${m}-`))).join('\n');
}
