// Bộ đề thi thử 80 câu (SPEC-5): kết quả theo 9 dạng (trang thi thử, bộ đề). Trang chọn ở sets-ui.mjs, lịch sử ở history.mjs.
// Tải lười (chỉ trang thi thử và lịch sử) để giữ ngân sách AC-1-18; hàm thuần kiểm bằng tests/core.test.mjs.
import { TYPE_ORDER } from './core.mjs';

/** Đúng/tổng theo dạng câu (thứ tự 9 dạng chính thức, bỏ dạng không có trong bài). typeOf[id] = dạng của câu. */
export function mockByType(state, answerKey, typeOf) {
  const ids = state.parts.flatMap((p) => p.ids);
  return TYPE_ORDER.map((type) => {
    const of = ids.filter((id) => typeOf[id] === type);
    return { type, correct: of.filter((id) => state.answers[id] != null && state.answers[id] === answerKey[id]).length, total: of.length };
  }).filter((r) => r.total);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Bảng kết quả theo dạng (AC-5-9); names[type] = tên tiếng Việt. */
export function byTypeTable(byType, names = {}) {
  if (!Array.isArray(byType) || !byType.length) return '';
  const rows = byType.map((r) => `<tr><th scope="row"><span lang="ja">${esc(r.type)}</span>${names[r.type] ? ` <small>${esc(names[r.type])}</small>` : ''}</th><td>${r.correct}/${r.total}</td></tr>`).join('');
  return `<div class="table-scroll"><table class="by-type"><caption>Theo dạng câu</caption><thead><tr><th scope="col">Dạng câu</th><th scope="col">Đúng</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
