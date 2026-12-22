// Sao và kết quả tốt nhất của level: chỉ trang level (quiz.mjs) và trang chủ (home.mjs) tải, để trang thi thử giữ ngân sách (SPEC-20 AC-20-20).
import { icon } from './icons.mjs';

/** Số sao 0–3 theo tỉ lệ đúng: <50% -> 0, ≥50% -> 1, ≥80% -> 2, 100% -> 3. */
export function stars(correct, total) {
  if (!total) return 0;
  const r = correct / total;
  if (r >= 1) return 3;
  if (r >= 0.8) return 2;
  if (r >= 0.5) return 1;
  return 0;
}

/** Nhãn chữ cho số sao (icon sao ở starRow). */
export const starLabel = (n) => `${n}/3 sao`;

/** Lưu kết quả tốt nhất của một level. */
export function recordBest(prev, correct, total) {
  const s = stars(correct, total);
  if (prev && prev.correct >= correct && prev.total === total) return prev;
  return { correct, total, stars: s };
}

/** Hàng 3 ngôi sao, kèm nhãn chữ cho trình đọc màn hình. */
export function starRow(n) {
  const k = Math.max(0, Math.min(3, n | 0));
  const s = [0, 1, 2].map((i) => icon(i < k ? 'star' : 'starEmpty', { cls: i < k ? 'star on' : 'star' })).join('');
  return `<span class="stars" role="img" aria-label="${k}/3 sao">${s}</span>`;
}
