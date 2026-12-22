// Bộ đề thi thử 80 câu (SPEC-5): kết quả theo 9 dạng (trang thi thử, bộ đề). Trang chọn ở sets-ui.mjs, lịch sử ở history.mjs.
// Tải lười (chỉ trang thi thử và lịch sử) để giữ ngân sách AC-1-18; hàm thuần kiểm bằng tests/core.test.mjs.
import { TYPE_ORDER } from './core.mjs';

/** Đúng/tổng theo nhóm k (thứ tự order, bỏ nhóm không có câu; câu chưa trả lời tính sai). keyOf[id] = nhóm của câu. */
function mockBy(state, answerKey, keyOf, order, k) {
  const ids = state.parts.flatMap((p) => p.ids);
  return order.map((v) => {
    const of = ids.filter((id) => keyOf[id] === v);
    return { [k]: v, correct: of.filter((id) => state.answers[id] != null && state.answers[id] === answerKey[id]).length, total: of.length };
  }).filter((r) => r.total);
}
/** Theo 9 dạng chính thức (AC-5-9). */
export const mockByType = (s, a, typeOf) => mockBy(s, a, typeOf, TYPE_ORDER, 'type');
/** Theo mức J5..J1+ (SPEC-17 AC-17-2). */
export const mockByLevel = (s, a, levelOf) => mockBy(s, a, levelOf, ['J5', 'J4', 'J3', 'J2', 'J1', 'J1+'], 'level');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Bảng kết quả theo dạng (AC-5-9); names[type] = tên tiếng Việt. */
export function byTypeTable(byType, names = {}) {
  if (!Array.isArray(byType) || !byType.length) return '';
  const rows = byType.map((r) => `<tr><th scope="row"><span lang="ja">${esc(r.type)}</span>${names[r.type] ? ` <small>${esc(names[r.type])}</small>` : ''}</th><td>${r.correct}/${r.total}</td></tr>`).join('');
  return `<div class="table-scroll"><table class="by-type"><caption>Theo dạng câu</caption><thead><tr><th scope="col">Dạng câu</th><th scope="col">Đúng</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/** Bảng theo mức (SPEC-17 AC-17-3): meter có sẵn của trình duyệt, không thêm CSS. */
export function levelTable(rows) {
  if (!rows?.length) return '';
  return `<div class="table-scroll"><table><caption>Theo mức độ khó của câu</caption><thead><tr><th scope="col">Mức</th><th scope="col">Tỉ lệ</th><th scope="col">Đúng</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.level)}</th><td><meter value="${r.correct}" max="${r.total}" aria-label="${esc(r.level)}: ${r.correct}/${r.total} câu đúng"></meter></td><td>${r.correct}/${r.total}</td></tr>`).join('')}</tbody></table></div>`;
}
