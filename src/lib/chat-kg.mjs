// Knowledge Graph hội thoại (SPEC-3): kiểm cấu trúc (AC-3-1), mục kiểm định + hash (AC-3-2), dữ liệu nhúng trang (không có review).
import { createHash } from 'node:crypto';
import { canonicalJson } from './canonical.mjs';
import { hasBrokenRuby } from './html.mjs';
import { normalize, hasKw, kwAny, impolite } from '../assets/js/chat.mjs';

export const NODE_TYPES = Object.freeze(['Role', 'KeigoType', 'Situation', 'Expression', 'Mistake']);
export const ROLE_RELATIONS = Object.freeze(['outside', 'superior', 'colleague']);
export const KEIGO_JA = Object.freeze(['尊敬語', '謙譲語', '丁寧語']);
export const MISTAKE_KINDS = Object.freeze(['wrong-role', 'wrong-keigo', 'too-casual']);
/** Cặp type của từng loại cạnh (SPEC-3 mục 1). `Turn` = id lượt, chỉ dùng khi kiểm cạnh. */
export const EDGE_TYPES = Object.freeze({
  suitable_for_role: ['Situation', 'Role'],
  requires_keigo: ['Turn', 'KeigoType'],
  has_valid_expression: ['Turn', 'Expression'],
  triggers_mistake: ['Turn', 'Mistake'],
  better_alternative: ['Mistake', 'Expression'],
  next_step: ['Turn', 'Turn'],
});
const REVIEW_TYPES = new Set(NODE_TYPES);
const KW_MIN = 2;
const EMOJI_RE = /\p{Extended_Pictographic}/u;
const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const isArr = Array.isArray;
/** Giá trị đem in vào thông báo lỗi: chuỗi giữ nguyên, còn lại JSON (không bao giờ ném). */
const show = (v) => {
  if (typeof v === 'string') return v;
  try { return JSON.stringify(v) ?? typeof v; } catch { return typeof v; }
};
/** So khớp từ khoá chỉ khi cả câu lẫn từ khoá là chuỗi. */
const kwIn = (text, k) => typeof text === 'string' && isStr(k) && kwAny(text, k);

/** Mọi chuỗi trong một giá trị (để quét emoji / furigana). */
const strings = (v) => (typeof v === 'string' ? [v] : isArr(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);

/** Cạnh gắn với một mục kiểm định (sắp xếp): Situation — mọi cạnh từ tình huống hoặc lượt của nó; Expression/Mistake — cạnh vào/ra. */
export function itemEdges(kg, node) {
  const edges = isArr(kg?.edges) ? kg.edges : [];
  let picked = [];
  if (node.type === 'Situation') {
    const from = new Set([node.id, ...(isArr(node.turns) ? node.turns.map((t) => t?.id) : [])]);
    picked = edges.filter((e) => from.has(e.from));
  } else if (node.type === 'Expression' || node.type === 'Mistake') {
    picked = edges.filter((e) => e.from === node.id || e.to === node.id);
  }
  return picked.map((e) => ({ from: e.from, type: e.type, to: e.to }))
    .sort((a, b) => canonicalJson(a).localeCompare(canonicalJson(b)));
}

/** Nội dung đem băm: các trường của node (bỏ `review`) cộng `edges` (SPEC-3 mục 2). */
export function chatHashContent(kg, node) {
  const { review, ...rest } = node;
  return { ...rest, edges: itemEdges(kg, node) };
}
export const chatItemHash = (kg, node) => createHash('sha256').update(canonicalJson(chatHashContent(kg, node)), 'utf8').digest('hex');

/** Mục kiểm định của KG: mọi node có type trong NODE_TYPES. */
export const chatReviewNodes = (kg) => (isArr(kg?.nodes) ? kg.nodes : []).filter((n) => REVIEW_TYPES.has(n?.type));

/** KG nhúng vào trang: bỏ `review` và `author` (AC-3-5). */
export function publicKg(kg) {
  return {
    version: kg.version,
    nodes: kg.nodes.map(({ review, author, ...n }) => n),
    edges: kg.edges.map(({ from, type, to }) => ({ from, type, to })),
  };
}

/** Kiểm cấu trúc KG (AC-3-1). Trả mảng lỗi. */
export function validateChatKg(kg) {
  const w = 'chat/bjt-kg.json';
  if (!kg || typeof kg !== 'object') return [`${w}: không đọc được`];
  if (!isArr(kg.nodes) || !isArr(kg.edges)) return [`${w}: cần nodes[] và edges[]`];
  const errors = [];
  // Phần tử không phải object bị báo lỗi rồi bỏ qua, để validator luôn trả lỗi thay vì ném (gate #286).
  const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  kg.nodes.forEach((n, i) => { if (!isObj(n)) errors.push(`${w}.nodes[${i}]: phải là object`); });
  kg.edges.forEach((e, i) => { if (!isObj(e)) errors.push(`${w}.edges[${i}]: phải là object`); });
  // Node không có id chuỗi và cạnh có from/type/to không phải chuỗi cũng bị báo rồi bỏ qua (review #392: object kiểu {"toString":1}
  // không ép thành chuỗi được, nên mọi giá trị in ra hay đem so khớp phải là chuỗi thật).
  const objs = kg.nodes.filter(isObj);
  const nodes = objs.filter((n) => isStr(n.id));
  const edges = kg.edges.filter((e, i) => {
    if (!isObj(e)) return false;
    const bad = ['from', 'type', 'to'].filter((k) => typeof e[k] !== 'string');
    if (bad.length) errors.push(`${w}.edges[${i}]: ${bad.join(', ')} phải là chuỗi`);
    return !bad.length;
  });
  const fk = (x) => (isArr(x.forbiddenKeywords) ? x.forbiddenKeywords : []);
  const typeOf = new Map();
  for (const n of objs) {
    if (!isStr(n.id)) { errors.push(`${w}: node thiếu id`); continue; }
    if (typeOf.has(n.id)) errors.push(`${w}: id "${n.id}" bị trùng`);
    if (!NODE_TYPES.includes(n.type)) errors.push(`${n.id}.type: phải là ${NODE_TYPES.join(' | ')}`);
    typeOf.set(n.id, n.type);
    for (const s of strings(n)) {
      if (EMOJI_RE.test(s)) errors.push(`${n.id}: có emoji`);
      if (hasBrokenRuby(s)) errors.push(`${n.id}: cú pháp furigana {chữ|cách đọc} bị lỗi`);
    }
    if (!isStr(n.author)) errors.push(`${n.id}.author: thiếu người soạn`);
  }
  // Lượt
  const turnSit = new Map();
  for (const s of nodes.filter((n) => n?.type === 'Situation')) {
    for (const k of ['title', 'titleVi', 'context']) if (!isStr(s[k])) errors.push(`${s.id}.${k}: thiếu`);
    const turns = isArr(s.turns) ? s.turns : [];
    if (turns.length < 2 || turns.length > 6) errors.push(`${s.id}.turns: cần 2–6 lượt (có ${turns.length})`);
    turns.forEach((t, i) => {
      const want = `${s.id}-t${i + 1}`;
      if (t?.id !== want) errors.push(`${s.id}.turns[${i}].id: phải là "${want}"`);
      if (!isStr(t?.goal)) errors.push(`${want}.goal: thiếu`);
      if (isStr(t?.partner) && !isStr(t?.partnerVi)) errors.push(`${want}.partnerVi: thiếu nghĩa lời người kia`);
      if (typeOf.has(t?.id) || turnSit.has(t?.id)) errors.push(`${w}: id lượt "${show(t?.id)}" trùng id khác`);
      if (isStr(t?.id)) turnSit.set(t.id, s);
      // v13: đuôi lịch sự của lượt — gốc ≥ 2 ký tự + trợ từ cuối, đã chuẩn hoá, không trùng
      const p = t?.polite;
      if (!isObj(p) || !isArr(p.stems) || !isArr(p.particles) || !p.stems.length) errors.push(`${want}.polite: cần { stems: [...] (≥ 1), particles: [...] }`);
      else for (const [k, min] of [['stems', 2], ['particles', 1]]) {
        const seen = new Set();
        for (const x of p[k]) {
          if (typeof x !== 'string' || x.length < min) errors.push(`${want}.polite.${k}: "${show(x)}" phải là chuỗi ≥ ${min} ký tự`);
          else if (normalize(x) !== x) errors.push(`${want}.polite.${k}: "${x}" chưa chuẩn hoá (${normalize(x)})`);
          else if (seen.has(x)) errors.push(`${want}.polite.${k}: "${x}" bị trùng`);
          seen.add(x);
        }
      }
    });
  }
  const kindOf = (id) => typeOf.get(id) ?? (turnSit.has(id) ? 'Turn' : undefined);
  for (const [i, e] of edges.entries()) {
    const pair = Object.hasOwn(EDGE_TYPES, e.type) ? EDGE_TYPES[e.type] : null;
    if (!pair) { errors.push(`${w}.edges[${i}]: loại cạnh "${show(e.type)}" không có`); continue; }
    const [a, b] = [kindOf(e.from), kindOf(e.to)];
    if (!a) errors.push(`${w}.edges[${i}]: "${e.from}" không có`);
    if (!b) errors.push(`${w}.edges[${i}]: "${e.to}" không có`);
    if (a && b && (a !== pair[0] || b !== pair[1])) errors.push(`${w}.edges[${i}]: ${e.type} phải nối ${pair[0]} → ${pair[1]} (đang ${show(a)} → ${show(b)})`);
  }
  const out = (from, type) => edges.filter((e) => e.from === from && e.type === type).map((e) => e.to);
  const node = new Map(nodes.map((n) => [n.id, n]));
  const kwErr = (id, list, label) => {
    for (const k of list) {
      if (!isStr(k) || normalize(k.replace(/\$$/, '')).length < KW_MIN) errors.push(`${id}.${label}: từ khoá "${show(k)}" phải ≥ ${KW_MIN} ký tự`);
      // v7: `$` (đuôi câu) chỉ ở cuối từ khoá cấm
      else if (k.slice(0, -1).includes('$') || (label === 'requiredKeywords' && k.includes('$'))) errors.push(`${id}.${label}: "${k}" — \`$\` chỉ được ở cuối từ khoá cấm`);
    }
  };
  for (const n of nodes) {
    if (n?.type === 'Role') {
      if (!isStr(n.label)) errors.push(`${n.id}.label: thiếu`);
      if (!ROLE_RELATIONS.includes(n.relation)) errors.push(`${n.id}.relation: ${ROLE_RELATIONS.join(' | ')}`);
    } else if (n?.type === 'KeigoType') {
      if (!isStr(n.label)) errors.push(`${n.id}.label: thiếu`);
      if (!KEIGO_JA.includes(n.ja)) errors.push(`${n.id}.ja: ${KEIGO_JA.join(' | ')}`);
    } else if (n?.type === 'Expression') {
      for (const k of ['ja', 'vi', 'note']) if (!isStr(n[k])) errors.push(`${n.id}.${k}: thiếu`);
      const req = isArr(n.requiredKeywords) ? n.requiredKeywords : [];
      const forb = fk(n);
      if (!req.length) errors.push(`${n.id}.requiredKeywords: cần ≥ 1`);
      kwErr(n.id, req, 'requiredKeywords');
      kwErr(n.id, forb, 'forbiddenKeywords');
      // requiredKeywords: như engine, xét cả câu (v15 chỉ đổi từ khoá cấm sang từng câu)
      for (const k of req) if (isStr(k) && isStr(n.ja) && !hasKw(n.ja, k)) errors.push(`${n.id}: từ khoá bắt buộc "${k}" không nằm trong câu`);
      for (const k of forb) if (kwIn(n.ja, k)) errors.push(`${n.id}: từ khoá cấm "${k}" nằm trong chính câu`);
    } else if (n?.type === 'Mistake') {
      for (const k of ['ja', 'vi', 'explain']) if (!isStr(n[k])) errors.push(`${n.id}.${k}: thiếu`);
      if (!MISTAKE_KINDS.includes(n.kind)) errors.push(`${n.id}.kind: ${MISTAKE_KINDS.join(' | ')}`);
      const forb = fk(n);
      if (!forb.length) errors.push(`${n.id}.forbiddenKeywords: cần ≥ 1`);
      kwErr(n.id, forb, 'forbiddenKeywords');
      for (const k of forb) if (isStr(k) && isStr(n.ja) && !kwIn(n.ja, k)) errors.push(`${n.id}: từ khoá cấm "${k}" không nằm trong chính câu sai`);
      if (out(n.id, 'better_alternative').length !== 1) errors.push(`${n.id}: cần đúng 1 better_alternative`);
    } else if (n?.type === 'Situation') {
      if (!out(n.id, 'suitable_for_role').length) errors.push(`${n.id}: cần ≥ 1 suitable_for_role`);
      const turns = isArr(n.turns) ? n.turns : [];
      // chuỗi next_step từ lượt 1, không vòng, đi qua mọi lượt theo thứ tự
      const ids = turns.map((t) => (typeof t?.id === 'string' ? t.id : null));
      const seen = new Set();
      let cur = ids[0];
      const path = [];
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        path.push(cur);
        const nx = out(cur, 'next_step');
        if (nx.length > 1) errors.push(`${show(cur)}: next_step chỉ được 1`);
        cur = nx[0];
      }
      if (cur && seen.has(cur)) errors.push(`${n.id}: next_step có vòng`);
      if (path.join() !== ids.join()) errors.push(`${n.id}: next_step phải đi lượt 1 → ${ids.length} theo thứ tự`);
      for (const t of turns) {
        if (!isStr(t?.id)) continue;
        if (!out(t.id, 'requires_keigo').length) errors.push(`${t.id}: cần ≥ 1 requires_keigo`);
        const exps = out(t.id, 'has_valid_expression').map((id) => node.get(id)).filter((x) => x?.type === 'Expression');
        const mis = out(t.id, 'triggers_mistake').map((id) => node.get(id)).filter((x) => x?.type === 'Mistake');
        if (!exps.length) errors.push(`${t.id}: cần ≥ 1 câu đúng (has_valid_expression)`);
        // v13: mọi câu mẫu đúng thoả đuôi lịch sự của lượt (cùng hàm sentences/impolite với engine)
        const p = t.polite;
        if (isObj(p) && isArr(p.stems) && isArr(p.particles) && [...p.stems, ...p.particles].every((x) => typeof x === 'string')) {
          for (const e of exps) if (isStr(e.ja) && impolite(e.ja, p)) errors.push(`${e.id}: câu mẫu có câu không kết thúc bằng đuôi lịch sự của lượt ${t.id}`);
        }
        // v6: từ khoá cấm của lượt (hợp mọi Expression) không nằm trong câu mẫu nào của lượt
        for (const e of exps) for (const k of fk(e)) {
          for (const o of exps) if (o !== e && kwIn(o.ja, k)) errors.push(`${e.id}: từ khoá cấm "${k}" nằm trong câu đúng ${o.id} cùng lượt`);
        }
        for (const kind of ['wrong-role', 'wrong-keigo']) if (!mis.some((m) => m.kind === kind)) errors.push(`${t.id}: cần ≥ 1 câu sai ${kind}`);
        for (const m of mis) {
          const better = out(m.id, 'better_alternative')[0];
          if (better && !exps.some((e) => e.id === better)) errors.push(`${m.id}: better_alternative phải là câu đúng của cùng lượt ${t.id}`);
          for (const k of fk(m)) {
            for (const e of exps) if (kwIn(e.ja, k)) errors.push(`${e.id}: câu đúng chứa từ khoá cấm "${k}" của ${m.id}`);
            for (const o of mis) if (o !== m && kwIn(o.ja, k)) errors.push(`${m.id}: từ khoá cấm "${k}" nằm trong câu sai ${o.id} cùng lượt`);
          }
        }
      }
    }
  }
  // Mỗi Expression/Mistake thuộc đúng một lượt
  for (const n of nodes.filter((x) => x?.type === 'Expression' || x?.type === 'Mistake')) {
    const t = n.type === 'Expression' ? 'has_valid_expression' : 'triggers_mistake';
    const owners = edges.filter((e) => e.type === t && e.to === n.id);
    if (owners.length !== 1) errors.push(`${n.id}: phải thuộc đúng 1 lượt (đang ${owners.length})`);
  }
  return errors;
}
