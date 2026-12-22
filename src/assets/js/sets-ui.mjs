// Trang chọn bộ đề /thi-thu/: trạng thái, gợi ý, lọc Chưa làm/Đã làm (SPEC-5 AC-5-8, SPEC-7 AC-7-5), tìm + phân trang (SPEC-12). Tải lười chỉ khi trang có thẻ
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
export const filterSets = (setIds, statuses, f) => setIds.filter((id) => f === 'all' || (f === 'done') === !!statuses[id]?.count);

const fold = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim();

/** Khớp câu tìm (SPEC-12 AC-12-5): chỉ số (có thể có "đề"/"bộ đề" trước) → đúng số bộ trong id "de-n"; chữ → tên bỏ dấu chứa câu tìm. */
export function matchSet(id, name, q) {
  const n = fold(q).match(/^(?:bo\s*)?(?:de\s*)?(\d+)$/);
  return n ? +id.split('-').pop() === +n[1] : fold(name).includes(fold(q));
}

/** Số bộ mỗi trang trên /thi-thu/ (SPEC-12 AC-12-6): ~30 bộ → 5 trang. */
export const PAGE_SIZE = 6;

/** Cắt một trang; số trang kẹp trong [1, pages]. */
export function pageOf(ids, page, size = PAGE_SIZE) {
  const pages = Math.ceil(ids.length / size) || 1;
  page = Math.min(Math.max(1, page), pages);
  return { page, pages, ids: ids.slice(page * size - size, page * size) };
}

/** Điền trạng thái, nhãn "Gợi ý làm tiếp", bộ lọc Chưa làm/Đã làm, ô tìm và phân trang (SPEC-12) vào thẻ bộ đề ([data-set-card]) trên /thi-thu/.
 *  Không JS: mọi thẻ hiện, ô tìm và thanh phân trang giữ hidden. */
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
    const sb = root.querySelector('[data-set-search]');
    const pager = root.querySelector('[data-set-pager]');
    const none = root.querySelector('[data-set-empty]');
    let f = 'all';
    let page = 1;
    // focus: sau khi bấm trang, focus về nút trang hiện tại của thanh vừa vẽ lại và đưa ô tìm vào khung nhìn (AC-12-6)
    const apply = (focus) => {
      const q = sb?.querySelector('input').value || '';
      const hits = filterSets(ids, st, f).filter((id) => matchSet(id, cards[ids.indexOf(id)].querySelector('h2')?.textContent || '', q));
      const pg = pageOf(hits, page);
      page = pg.page;
      for (const c of cards) c.hidden = !pg.ids.includes(c.dataset.setCard);
      for (const b of bar.querySelectorAll('[data-f]')) b.setAttribute('aria-pressed', String(b.dataset.f === f));
      bar.querySelector('[data-set-count]').textContent = hits.length ? `${hits.length}/${ids.length} bộ` : 'Không có bộ đề khớp';
      // SPEC-20 AC-20-14: nói rõ vì sao không có bộ nào (textContent: chữ người dùng gõ không thành HTML)
      if (none) {
        none.hidden = hits.length > 0;
        none.firstChild.textContent = q.trim() ? `Không có bộ đề nào khớp “${q.trim()}”. ` : f === 'done' ? 'Bạn chưa làm bộ đề nào.' : 'Bạn đã làm hết các bộ đề.';
        none.lastChild.hidden = !q.trim();
      }
      if (!pager) return;
      pager.hidden = pg.pages < 2;
      const btn = (p, t, off) => `<button class="btn small" data-p=${p}${off ? ' disabled' : t || p !== page ? '' : ' aria-current="page"'}>${t || p}</button>`;
      pager.innerHTML = btn(page - 1, 'Trước', page < 2) + Array.from({ length: pg.pages }, (_, i) => btn(i + 1)).join('') + btn(page + 1, 'Sau', page >= pg.pages);
      if (focus) { pager.querySelector('[aria-current]').focus(); sb?.scrollIntoView({ block: 'nearest' }); }
    };
    bar.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) { f = b.dataset.f; page = 1; apply(); } });
    none?.lastChild.addEventListener('click', () => { const i = sb.querySelector('input'); i.value = ''; page = 1; apply(); i.focus(); });
    sb?.addEventListener('input', () => { page = 1; apply(); });
    pager?.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { page = +b.dataset.p; apply(1); } });
    bar.hidden = false;
    if (sb) sb.hidden = false;
    apply();
  }
  return pick;
}
