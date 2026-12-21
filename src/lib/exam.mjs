// Dựng đề "Thi giờ thật" và thời lượng phần lúc build (pages.mjs). Tách khỏi assets/js/core.mjs vì trình duyệt không dùng,
// để không tính vào ngân sách CSS+JS mỗi trang (BL-25, AC-1-18).
import { TYPE_ORDER } from '../assets/js/core.mjs';

export const LEVEL_ORDER = Object.freeze(['j4', 'j3', 'j2', 'j1', 'j1-plus']);

/** Thời lượng đề thật (giây) và số câu mỗi phần -> tỉ lệ giây/câu (1,8 / 1,2 / 1 phút). */
export const REAL_PARTS = Object.freeze({ 1: { sec: 45 * 60, n: 25 }, 2: { sec: 30 * 60, n: 25 }, 3: { sec: 30 * 60, n: 30 } });
export const secondsPerQuestion = (part) => REAL_PARTS[part].sec / REAL_PARTS[part].n;
export const partSeconds = (part, count) => Math.round(count * secondsPerQuestion(part));

/**
 * Đề "Thi giờ thật": mọi câu của ngân hàng, xếp theo dạng câu chính thức rồi theo level.
 * questions: [{id, part, type, level}] -> [{part, ids, seconds}] (bỏ phần rỗng).
 */
export function buildRealExam(questions) {
  const rank = (q) => TYPE_ORDER.indexOf(q.type) * 10 + LEVEL_ORDER.indexOf(q.level);
  const sorted = [...questions].sort((a, b) => rank(a) - rank(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return [1, 2, 3]
    .map((part) => {
      const ids = sorted.filter((q) => q.part === part).map((q) => q.id);
      return { part, ids, seconds: partSeconds(part, ids.length) };
    })
    .filter((p) => p.ids.length);
}
