// Engine chatbot luyện hội thoại (SPEC-3): thuần, không DOM, không đụng bộ nhớ trình duyệt. Dùng chung cho trình duyệt (chat-ui.mjs),
// kiểm dữ liệu khi build (src/lib/chat-kg.mjs) và test (`node --test`).

const RUBY_RE = /\{([^{}|]+)\|[^{}|]+\}/g;
/** Bỏ furigana, NFKC, katakana → hiragana, bỏ khoảng trắng và dấu câu, bỏ mọi 「ー」 cuối (v8), Latin về chữ thường (SPEC-3 mục 3). */
export function normalize(text) {
  return String(text ?? '')
    .replace(RUBY_RE, '$1')
    .normalize('NFKC')
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s。、！？!?,.「」『』()・…〜~]+/gu, '')
    .replace(/ー+$/u, '')
    .toLowerCase();
}

const bigrams = (s) => {
  const out = new Map();
  for (let i = 0; i + 1 < s.length; i++) {
    const g = s.slice(i, i + 2);
    out.set(g, (out.get(g) || 0) + 1);
  }
  return out;
};
/** Độ giống Dice của bigram ký tự trên chuỗi đã chuẩn hoá; chuỗi dưới 2 ký tự không có bigram → 0. */
export function dice(a, b) {
  const x = bigrams(normalize(a));
  const y = bigrams(normalize(b));
  let nx = 0;
  let ny = 0;
  let both = 0;
  for (const v of x.values()) nx += v;
  for (const v of y.values()) ny += v;
  if (!nx || !ny) return 0;
  for (const [g, v] of x) both += Math.min(v, y.get(g) || 0);
  return (2 * both) / (nx + ny);
}

export const DICE_MIN = 0.75;
export const KIND_LABEL = Object.freeze({ 'wrong-role': 'Sai vai vế', 'wrong-keigo': 'Sai kính ngữ', 'too-casual': 'Quá suồng sã' });

/** Trộn cố định theo hạt giống (mulberry32 + Fisher–Yates). */
export function seededShuffle(list, seed) {
  let t = seed >>> 0;
  const rnd = () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Chỉ mục đọc nhanh của KG: node theo id, cạnh theo from/type. */
export function indexKg(kg) {
  const nodes = new Map((kg?.nodes || []).map((n) => [n.id, n]));
  const out = (from, type) => (kg?.edges || []).filter((e) => e.from === from && e.type === type).map((e) => e.to);
  const turnOf = new Map();
  for (const n of kg?.nodes || []) if (n.type === 'Situation') for (const t of n.turns || []) turnOf.set(t.id, { situation: n, turn: t });
  return { nodes, out, turnOf };
}

/** Câu đúng, câu sai và đuôi lịch sự (`polite`, v13) của một lượt, theo thứ tự trong `edges`. */
export function turnItems(ix, turnId) {
  const expressions = ix.out(turnId, 'has_valid_expression').map((id) => ix.nodes.get(id)).filter(Boolean);
  const mistakes = ix.out(turnId, 'triggers_mistake').map((id) => ix.nodes.get(id)).filter(Boolean);
  return { expressions, mistakes, polite: ix.turnOf.get(turnId)?.turn.polite };
}

/** Tách câu (SPEC-3 v13): NFKC trước, chuỗi ≥ 2 dấu chấm thành …, tách ở 。!? xuống dòng và . không đứng trước chữ số; không lookbehind. */
export const sentences = (text) => String(text ?? '').normalize('NFKC').replace(/\.{2,}/g, '…').split(/[。!?\n]|\.(?!\d)/);

/** Có đoạn câu không kết thúc bằng gốc lịch sự (+ tối đa một trợ từ) của lượt (v13). */
export const impolite = (text, p) => !!p && sentences(text).some((x) => (x = normalize(x)) && !p.stems.some((g) => x.endsWith(g) || p.particles.some((q) => x.endsWith(g + q))));

/** Câu có chứa từ khoá: từ khoá kết thúc bằng `$` chỉ khớp ở cuối câu đã chuẩn hoá (SPEC-3 v7). */
export const hasKw = (text, kw) => {
  const t = normalize(text);
  return kw.endsWith('$') ? t.endsWith(normalize(kw.slice(0, -1))) : t.includes(normalize(kw));
};

/** v15: từ khoá cấm xét trong từng câu (cùng cách tách với luật đuôi): `$` là cuối mỗi câu, không khớp vắt qua hai câu. */
export const kwAny = (text, k) => sentences(text).some((x) => hasKw(x, k));

/**
 * Chấm câu gõ tự do của một lượt (SPEC-3 mục 3): rỗng → từ khoá cấm của Mistake → Dice cao nhất ≥ 0,75 (hoà thì Mistake thắng)
 * → unknown kèm từ khoá còn thiếu của Expression gần nhất (item). v16: chấm chặt — đủ từ khoá bắt buộc không còn tự cho đúng.
 * v6: từ khoá cấm của lượt (hợp forbiddenKeywords mọi Expression) có trong câu gõ, hoặc (v13) có câu không kết thúc bằng đuôi lịch sự
 * của lượt → không Expression nào được tính đúng ở bước Dice; unknown khi đó kèm forbidden: true.
 * Trả { kind: 'empty' | 'correct' | 'unknown' | <kind của Mistake>, item, missing?, forbidden? }.
 */
export function gradeText(text, { expressions, mistakes, polite }) {
  const t = normalize(text);
  if (!t) return { kind: 'empty' };
  const hit = mistakes.filter((m) => (m.forbiddenKeywords || []).some((k) => kwAny(text, k)));
  if (hit.length) {
    let best = hit[0];
    for (const m of hit) if (dice(t, m.ja) > dice(t, best.ja)) best = m;
    return { kind: best.kind, item: best };
  }
  const forbidden = impolite(text, polite) || expressions.some((e) => (e.forbiddenKeywords || []).some((k) => kwAny(text, k)));
  let top = null;
  let topScore = -1;
  for (const [item, isMistake] of [...(forbidden ? [] : expressions.map((e) => [e, false])), ...mistakes.map((m) => [m, true])]) {
    const sc = dice(t, item.ja);
    if (sc > topScore || (sc === topScore && isMistake && top && !top.isMistake)) { top = { item, isMistake }; topScore = sc; }
  }
  if (top && topScore >= DICE_MIN) return top.isMistake ? { kind: top.item.kind, item: top.item } : { kind: 'correct', item: top.item };
  let near = expressions[0];
  let nearScore = -1;
  for (const e of expressions) {
    const sc = dice(t, e.ja);
    if (sc > nearScore) { near = e; nearScore = sc; }
  }
  const res = { kind: 'unknown', item: near, missing: (near?.requiredKeywords || []).filter((k) => !hasKw(t, k)) };
  if (forbidden) res.forbidden = true;
  return res;
}

/** Engine hội thoại: trạng thái currentSituation / targetRole / currentStep / score (SPEC-3). */
export class BJTChatEngine {
  constructor(kg, { seed = 1 } = {}) {
    this.kg = kg;
    this.ix = indexKg(kg);
    this.seed = seed;
    this.state = { currentSituation: null, targetRole: null, currentStep: 0, score: 0, done: false, attempts: 0 };
  }

  start(situationId, roleId) {
    const s = this.ix.nodes.get(situationId);
    if (!s || s.type !== 'Situation') throw new Error(`Không có tình huống ${situationId}`);
    if (!this.ix.out(situationId, 'suitable_for_role').includes(roleId)) throw new Error(`Vai ${roleId} không thuộc tình huống ${situationId}`);
    this.situation = s;
    this.state = { currentSituation: situationId, targetRole: roleId, currentStep: 0, score: 0, done: false, attempts: 0 };
    this._resetTurn();
    return this.state;
  }

  _resetTurn() {
    this.turnDone = false;
    this.hinted = false;
    this.state.attempts = 0;
  }

  turn() {
    const t = this.situation?.turns?.[this.state.currentStep];
    if (!t) return null;
    const keigo = this.ix.out(t.id, 'requires_keigo').map((id) => this.ix.nodes.get(id)).filter(Boolean);
    return { id: t.id, partner: t.partner || '', partnerVi: t.partnerVi || '', goal: t.goal, keigo, index: this.state.currentStep, total: this.situation.turns.length };
  }

  _items() {
    return turnItems(this.ix, this.turn().id);
  }

  options() {
    const { expressions, mistakes } = this._items();
    return seededShuffle([...expressions, ...mistakes], this.seed + this.state.currentStep * 7919);
  }

  _better(m) {
    const id = this.ix.out(m.id, 'better_alternative')[0];
    return this.ix.nodes.get(id) || null;
  }

  _result(kind, item, extra = {}) {
    const turn = this.turn();
    if (this.turnDone || this.state.done) return { kind, item, ignored: true, ...extra };
    if (kind === 'empty') return { kind, ...extra };
    if (kind === 'correct') {
      this.state.score += this.state.attempts === 0 && !this.hinted ? 2 : 1;
      this.turnDone = true;
      return { kind, ok: true, item, explain: item.note, keigo: turn.keigo, ...extra };
    }
    this.state.attempts += 1;
    if (kind === 'unknown') return { kind, ok: false, item, ...extra };
    return { kind, ok: false, item, explain: item.explain, better: this._better(item), label: KIND_LABEL[kind], ...extra };
  }

  choose(id) {
    const { expressions, mistakes } = this._items();
    const e = expressions.find((x) => x.id === id);
    if (e) return this._result('correct', e);
    const m = mistakes.find((x) => x.id === id);
    if (!m) throw new Error(`Phương án ${id} không thuộc lượt này`);
    return this._result(m.kind, m);
  }

  answer(text) {
    const g = gradeText(text, this._items());
    return this._result(g.kind, g.item, g.kind === 'unknown' ? { missing: g.missing, ...(g.forbidden ? { forbidden: true } : {}) } : {});
  }

  hint() {
    const e = this._items().expressions[0];
    if (!this.turnDone && !this.state.done) this.hinted = true;
    return e;
  }

  skip() {
    if (this.turnDone || this.state.done) return null;
    this.turnDone = true;
    return this._items().expressions[0];
  }

  next() {
    if (!this.turnDone || this.state.done) return false;
    if (this.state.currentStep + 1 >= this.situation.turns.length) {
      this.state.done = true;
      return false;
    }
    this.state.currentStep += 1;
    this._resetTurn();
    return true;
  }

  get maxScore() {
    return 2 * (this.situation?.turns?.length || 0);
  }
}
