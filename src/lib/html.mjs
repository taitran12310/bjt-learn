// Tiện ích HTML thuần: escape và furigana.
// Cú pháp furigana trong dữ liệu: {漢字|かんじ} → <ruby>漢字<rt>かんじ</rt></ruby>.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RUBY_RE = /\{([^{}|]+)\|([^{}|]+)\}/g;

/** Văn bản có cú pháp furigana → HTML an toàn có thẻ ruby. */
export function ruby(text) {
  let out = '';
  let last = 0;
  for (const m of String(text ?? '').matchAll(RUBY_RE)) {
    out += esc(text.slice(last, m.index));
    out += `<ruby>${esc(m[1])}<rt>${esc(m[2])}</rt></ruby>`;
    last = m.index + m[0].length;
  }
  return out + esc(String(text ?? '').slice(last));
}

/** Bỏ cú pháp furigana, giữ chữ gốc (dùng cho giọng đọc, meta, JSON-LD). */
export function plain(text) {
  return String(text ?? '').replace(RUBY_RE, '$1');
}

/** Thay chữ Hán bằng cách đọc đã duyệt (dùng cho giọng đọc để không đọc sai chữ Hán). */
export function reading(text) {
  return String(text ?? '').replace(RUBY_RE, '$2');
}

/** Kiểm cú pháp furigana (dùng để kiểm cú pháp: không còn ngoặc lẻ). */
export function hasBrokenRuby(text) {
  return /[{}|]/.test(String(text ?? '').replace(RUBY_RE, ''));
}

/** Ghép mảng chuỗi HTML, bỏ giá trị rỗng. */
export function join(parts, sep = '') {
  return parts.filter((p) => p !== undefined && p !== null && p !== false && p !== '').join(sep);
}
