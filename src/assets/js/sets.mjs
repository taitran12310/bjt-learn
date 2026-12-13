// Bộ đề thi thử 80 câu (SPEC-5): kết quả theo 9 dạng, nhãn lịch sử, trạng thái và gợi ý bộ đề trên /thi-thu/.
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

/**
 * Tên hiển thị của một lần thi trong lịch sử. Bản ghi mới có `set` ("quick" | "de-n"); bản ghi cũ không có `set`
 * hiện theo `mode`: quick là "Thi nhanh", real là chế độ dùng cả ngân hàng (AC-1-22): khi chưa phát hành bộ đề nào (`setNames` rỗng)
 * chế độ này vẫn còn nên hiện "Thi giờ thật"; sau khi có bộ đề thì là "Thi giờ thật (ngân hàng cũ)".
 */
export function recordLabel(rec, setNames = {}) {
  const set = rec?.set;
  if (set === 'quick') return 'Thi nhanh';
  if (set) return setNames[set] || (/^de-(\d+)$/.test(set) ? `Đề ${set.slice(3)}` : String(set));
  if (rec?.mode === 'quick') return 'Thi nhanh';
  if (rec?.mode === 'real') return Object.keys(setNames).length ? 'Thi giờ thật (ngân hàng cũ)' : 'Thi giờ thật';
  return String(rec?.mode ?? '');
}

/** Trạng thái từng bộ từ lịch sử: số lần làm và lần gần nhất (đúng/tổng, thời điểm). */
export function setStatuses(history, setIds) {
  const list = Array.isArray(history) ? history.filter((r) => r && typeof r.finishedAt === 'number') : [];
  return Object.fromEntries(setIds.map((id) => {
    const done = list.filter((r) => r.set === id).sort((a, b) => b.finishedAt - a.finishedAt);
    return [id, { count: done.length, last: done[0] ? { correct: done[0].correct, total: done[0].total, finishedAt: done[0].finishedAt } : null }];
  }));
}

/** "Chưa làm" hoặc "Đã làm n lần · lần gần nhất x/80". */
export const statusText = (st) => (st && st.count ? `Đã làm ${st.count} lần · lần gần nhất ${st.last.correct}/${st.last.total}` : 'Chưa làm');

/** Bộ nên làm tiếp (AC-5-8): bộ chưa làm đầu tiên theo thứ tự; làm hết rồi thì bộ có lần làm gần nhất cũ nhất. */
export function suggestSet(setIds, statuses) {
  if (!setIds.length) return null;
  const fresh = setIds.find((id) => !statuses[id]?.count);
  if (fresh) return fresh;
  return setIds.reduce((a, b) => (statuses[b].last.finishedAt < statuses[a].last.finishedAt ? b : a));
}

/** Điền trạng thái và nhãn "Gợi ý làm tiếp" vào thẻ bộ đề ([data-set-card]) trên /thi-thu/. */
export function mountChooser(root, history) {
  const cards = [...root.querySelectorAll('[data-set-card]')];
  const ids = cards.map((c) => c.dataset.setCard);
  const st = setStatuses(history, ids);
  const pick = suggestSet(ids, st);
  for (const c of cards) {
    const s = c.querySelector('[data-set-status]');
    if (s) { s.textContent = statusText(st[c.dataset.setCard]); s.hidden = false; }
    const tag = c.querySelector('[data-set-suggest]');
    if (tag) tag.hidden = c.dataset.setCard !== pick;
  }
  return pick;
}
