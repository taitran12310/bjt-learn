// Bộ icon riêng của BJT-Learn (AC-1-24): ảnh PNG nền trong suốt ở assets/img/icon/<tên>.png (tạo bằng scripts/gen-art.mjs).
// Một nguồn duy nhất cho build (render/*.mjs) và trình duyệt (app.mjs). Không chứa emoji hay ký tự biểu tượng.

export const ICON_NAMES = Object.freeze([
  'listen', 'flame', 'star', 'starEmpty', 'doc', 'bug', 'clock', 'trophy', 'check', 'cross',
  'history', 'trash', 'arrowLeft', 'arrowRight', 'skip', 'warning', 'sparkle', 'lock', 'send', 'play',
]);

// Thư mục icon: trên trình duyệt suy từ vị trí file này (assets/js/ -> assets/img/icon/); khi build, site.mjs đặt bằng setIconBase.
let base = typeof document !== 'undefined' ? new URL('../img/icon/', import.meta.url).pathname : 'assets/img/icon/';

/** Đặt thư mục chứa icon (đường dẫn URL kết thúc bằng /). Gọi một lần trước khi render. */
export function setIconBase(path) {
  base = path.endsWith('/') ? path : `${path}/`;
}

const escAttr = (s) => String(s).replace(/[&"<>]/g, (c) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c]);

/**
 * Thẻ <img> của icon, hiển thị 24×24 (CSS có thể phóng to theo cỡ chữ).
 * label rỗng -> trang trí (alt="" + aria-hidden); có label -> alt là nhãn chữ.
 */
export function icon(name, { label = '', cls = '' } = {}) {
  if (!ICON_NAMES.includes(name)) throw new Error(`Icon không tồn tại: ${name}`);
  const a11y = label ? `alt="${escAttr(label)}"` : 'alt="" aria-hidden="true"';
  return `<img class="icon${cls ? ` ${cls}` : ''}" src="${base}${name}.png" width="24" height="24" ${a11y} decoding="async">`;
}

/** Hàng 3 ngôi sao, kèm nhãn chữ cho trình đọc màn hình. */
export function starRow(n) {
  const k = Math.max(0, Math.min(3, n | 0));
  const s = [0, 1, 2].map((i) => icon(i < k ? 'star' : 'starEmpty', { cls: i < k ? 'star on' : 'star' })).join('');
  return `<span class="stars" role="img" aria-label="${k}/3 sao">${s}</span>`;
}
