// Gắn lang="ja" cho chữ Nhật trong nội dung tiếng Việt (SPEC-21): chạy một lần trên HTML hoàn chỉnh của mỗi trang.

/** Chữ Nhật: kana, chữ Hán, 々 và 〆 (không tính dấu câu đứng một mình). */
export const JA_CHARS = '\\u3005-\\u3007\\u3040-\\u30fa\\u30fc-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff\\uff66-\\uff9f';

// Một cụm bắt đầu và kết thúc bằng chữ Nhật; giữa cụm được có số, dấu câu Nhật, dấu chấm giữa và từng dấu cách đơn.
const J = `[${JA_CHARS}]`;
const MID = `[${JA_CHARS}0-9\\uff01-\\uff5e\\u3001-\\u3004\\u3008-\\u301f\\u30fb\\u2026]`;
const RUN_RE = new RegExp(`[〜～]?${J}(?:(?:${MID}| (?=${MID}))*${J})?`, 'g');

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
/** Nội dung giữ nguyên từng byte: không phải chữ của trang, hoặc không chứa được <span>. */
const RAW = new Set(['script', 'style', 'svg', 'title', 'option', 'textarea']);
const TOKEN_RE = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|[^<]+/gi;

/** Bọc mọi cụm chữ Nhật chưa nằm trong phần tử lang="ja" bằng <span lang="ja">; chữ và thuộc tính không đổi. */
export function tagJa(html) {
  const stack = [];
  let raw = '';
  return html.replace(TOKEN_RE, (tok, close, name, attrs) => {
    if (name) {
      const t = name.toLowerCase();
      if (raw) {
        if (close && t === raw) raw = '';
      } else if (close) {
        while (stack.length && stack.pop().t !== t);
      } else if (RAW.has(t)) {
        if (!attrs.endsWith('/')) raw = t;
      } else if (!VOID.has(t) && !attrs.endsWith('/')) {
        const lang = /\slang="([^"]*)"/.exec(attrs)?.[1] ?? stack.at(-1)?.lang ?? '';
        stack.push({ t, lang });
      }
      return tok;
    }
    if (raw || tok[0] === '<' || stack.at(-1)?.lang === 'ja') return tok;
    return tok.replace(RUN_RE, (m) => `<span lang="ja">${m}</span>`);
  });
}
