// Trang chọn bộ đề /thi-thu/: trạng thái, gợi ý, lọc Chưa làm/Đã làm (SPEC-5 AC-5-8, SPEC-7 AC-7-5). Tải lười chỉ khi trang có thẻ
// bộ đề, để trang bộ đề giữ ngân sách AC-1-18; hàm thuần kiểm ở tests/core.test.mjs.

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

/** Bộ hiện theo bộ lọc (SPEC-7 AC-7-5): all = mọi bộ, todo = chưa làm, done = đã làm ít nhất một lần. */
export const filterSets = (setIds, statuses, f) => setIds.filter((id) => f === 'all' || (f === 'done') === Boolean(statuses[id]?.count));

/** Điền trạng thái, nhãn "Gợi ý làm tiếp" và bộ lọc Chưa làm/Đã làm vào thẻ bộ đề ([data-set-card]) trên /thi-thu/. */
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
  const bar = root.querySelector?.('[data-set-filter]');
  if (bar) {
    const apply = (f) => {
      const show = new Set(filterSets(ids, st, f));
      for (const c of cards) c.hidden = !show.has(c.dataset.setCard);
      for (const b of bar.querySelectorAll('[data-f]')) b.setAttribute('aria-pressed', String(b.dataset.f === f));
      bar.querySelector('[data-set-count]').textContent = `${show.size}/${ids.length} bộ`;
    };
    bar.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) apply(b.dataset.f); });
    bar.hidden = false;
    apply('all');
  }
  return pick;
}
