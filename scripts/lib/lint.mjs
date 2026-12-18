// SPEC-11: luật máy kiểm cho câu và cảnh, chạy trước khi Opus duyệt (bắt chắc các lỗi đã lặp ở Đề 1–10).
import { plain } from '../../src/lib/html.mjs';

// Trường chữ tiếng Nhật của câu (không gồm explanation, scene, review).
const SKIP = new Set(['explanation', 'scene', 'review', 'id', 'author', 'part', 'type', 'level', 'answer']);
export const jaStrings = (o) => (typeof o === 'string' ? [o]
  : Array.isArray(o) ? o.flatMap(jaStrings)
    : o && typeof o === 'object' ? Object.entries(o).filter(([k]) => !SKIP.has(k)).flatMap(([, v]) => jaStrings(v)) : []);

// AC-11-1: đơn vị đếm → cách đọc gốc và số nào đổi âm (khi số nằm ngoài ruby).
const lastDigit = (n) => n % 10;
const D = (...ds) => (n) => ds.includes(lastDigit(n));
export const COUNTERS = Object.freeze({
  分: { base: 'ふん', special: D(1, 3, 4, 6, 8, 0) },
  時: { base: 'じ', special: D(4, 7, 9) },
  日: { base: 'にち', special: (n) => (n >= 1 && n <= 10) || n === 14 || n === 20 || n === 24 },
  月: { base: 'がつ', special: (n) => [4, 7, 9].includes(n) },
  人: { base: 'にん', special: (n) => n === 1 || n === 2 || lastDigit(n) === 4 },
  年: { base: 'ねん', special: D(4) },
  回: { base: 'かい', special: D(1, 6, 8, 0) }, 個: { base: 'こ', special: D(1, 6, 8, 0) }, 件: { base: 'けん', special: D(1, 6, 8, 0) },
  か月: { base: 'かげつ', special: D(1, 6, 8, 0) }, ヶ月: { base: 'かげつ', special: D(1, 6, 8, 0) },
  本: { base: 'ほん', special: D(1, 3, 6, 8, 0) }, 杯: { base: 'はい', special: D(1, 3, 6, 8, 0) }, 匹: { base: 'ひき', special: D(1, 3, 6, 8, 0) },
  階: { base: 'かい', special: D(1, 3, 6, 8, 0) },
  泊: { base: 'はく', special: D(1, 3, 4, 6, 8, 0) },
  足: { base: 'そく', special: D(1, 3, 8, 0) },
  冊: { base: 'さつ', special: D(1, 8, 0) }, 歳: { base: 'さい', special: D(1, 8, 0) }, 週: { base: 'しゅう', special: D(1, 8, 0) },
  円: { base: 'えん', special: D(4) },
});
export function counterRubyErrors(q) {
  const errs = [];
  for (const s of jaStrings(q)) {
    for (const m of s.matchAll(/([0-9]+)\{([^|{}]+)\|([^{}]+)\}/g)) {
      const [whole, num, base, reading] = m;
      const unit = Object.keys(COUNTERS).sort((a, b) => b.length - a.length).find((u) => base.startsWith(u));
      if (!unit) continue;
      const c = COUNTERS[unit];
      if (c.special(Number(num)) || !reading.startsWith(c.base)) errs.push(`${q.id}: số ngoài ruby đổi âm "${whole}" → viết {${num}${base}|…}`);
    }
  }
  return errs;
}

// AC-11-2: mọi cặp M月D日（曜） của câu phải khớp lịch của ít nhất một năm 2024–2030.
const WEEK = '日月火水木金土';
export function weekdayErrors(q) {
  const pairs = [...plain(jaStrings(q).join('\n')).matchAll(/(\d{1,2})月(\d{1,2})日\s*[（(]([月火水木金土日])(?:曜日?)?[）)]/g)];
  if (!pairs.length) return [];
  const fits = (y, m) => { const d = new Date(y, m[1] - 1, m[2]); return d.getMonth() === m[1] - 1 && WEEK[d.getDay()] === m[3]; };
  for (let y = 2024; y <= 2030; y += 1) if (pairs.every((m) => fits(y, m))) return [];
  return [`${q.id}: thứ trong tuần không khớp năm nào 2024–2030: ${pairs.map((m) => m[0]).join(', ')}`];
}

// AC-11-3: đoạn 「…」 trong lời giải phải có trong chữ của câu (cảnh báo).
export function quoteWarnings(q) {
  const src = plain(jaStrings(q).join('')).replace(/\s/g, '');
  const out = [];
  for (const m of JSON.stringify(q.explanation ?? '').matchAll(/「([^」]+)」/g)) {
    const t = plain(m[1]).replace(/\s/g, '');
    if (!t || /[〜～…]/.test(t) || src.includes(t)) continue;
    out.push(`${q.id}: lời giải trích 「${t}」 không thấy trong câu`);
  }
  return [...new Set(out)];
}

// AC-11-4 (và AC-8-12): cảnh mới không chứa đồ vật hay bị vẽ chữ; có câu tay áo, câu mặt trước trơn.
export const TEXT_PRONE = ['catalog', 'catalogue', 'menu', 'newsletter', 'leaflet', 'flyer', 'brochure', 'poster', 'sign', 'signboard',
  'whiteboard', 'blackboard', 'calendar', 'clock', 'notice', 'label', 'name tag', 'banner', 'magazine', 'newspaper'];
export const PLAIN_FRONT = ['printer', 'copier', 'photocopier', 'laptop', 'truck', 'van', 'car', 'bus', 'box'];
const sentencesOf = (t) => String(t).split(/(?<=\.)\s+/);
const wordRe = (w) => new RegExp(`(?<!')\\b${w.replace(' ', '\\s+')}(e?s)?\\b`, 'i');
export function sceneTextRiskErrors(key, spec, { p2Errors, scenePrompt }) {
  if (!spec?.p2) return [`${key}: cảnh mới phải có p2 (SPEC-8 kiểu B)`];
  const errs = p2Errors(spec).map((e) => `${key}: ${e}`);
  if (scenePrompt(spec).length > 2048) errs.push(`${key}: prompt dài quá 2048`);
  for (const w of TEXT_PRONE) {
    for (const s of sentencesOf(spec.p2).filter((x) => wordRe(w).test(x))) {
      if (!/\b(blank|plain)\b/i.test(s)) errs.push(`${key}: "${w}" hay bị vẽ chữ — bỏ, hoặc tả là blank/plain trong cùng câu`);
    }
  }
  if (/\b(suit|blazer|jacket)s?\b/i.test(spec.p2) && !/plain round buttons/i.test(spec.p2)) errs.push(`${key}: có vest → cần câu nút tay áo (AC-8-12)`);
  for (const obj of PLAIN_FRONT) {
    const ss = sentencesOf(spec.p2).filter((x) => wordRe(obj).test(x));
    if (ss.length && !ss.some((x) => /\bplain\b/i.test(x))) errs.push(`${key}: có ${obj} → cần câu mặt trước "plain" (AC-8-12)`);
  }
  return [...new Set(errs)];
}

export const lintQuestion = (q) => ({ errors: [...counterRubyErrors(q), ...weekdayErrors(q)], warnings: quoteWarnings(q) });
