// Trang lịch sử /lich-su/ (AC-1-23): tên bộ đề, lọc theo bộ, thống kê 9 dạng gộp (SPEC-5 AC-5-9, SPEC-7 AC-7-8). Tải lười chỉ ở trang
// lịch sử để các trang khác giữ ngân sách AC-1-18; hàm thuần kiểm ở tests/core.test.mjs.
import { TYPE_ORDER, historyList, historyRemove, HISTORY_KEY, formatDuration } from './core.mjs';
import { icon } from './icons.mjs';
import { byTypeTable } from './sets.mjs';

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

/** Gộp byType của mọi lần thi (lọc theo bộ nếu có `set`), thứ tự 9 dạng (SPEC-7 AC-7-8: điểm yếu theo dạng). */
export function typeStats(history, set = '') {
  const sum = new Map();
  for (const r of Array.isArray(history) ? history : []) {
    if (!r || (set && r.set !== set) || !Array.isArray(r.byType)) continue;
    for (const t of r.byType) {
      if (!t || !TYPE_ORDER.includes(t.type)) continue;
      const a = sum.get(t.type) || { correct: 0, total: 0 };
      sum.set(t.type, { correct: a.correct + (Number(t.correct) || 0), total: a.total + (Number(t.total) || 0) });
    }
  }
  return TYPE_ORDER.filter((type) => sum.get(type)?.total).map((type) => ({ type, ...sum.get(type) }));
}

/** Trang lịch sử: danh sách lần thi, lọc theo bộ, thống kê 9 dạng gộp, xoá từng lần / xoá hết. */
export function mountHistory(hist, { store, el, txt }) {
  const list = hist.querySelector('[data-history-list]');
  const msg = hist.querySelector('[data-history-msg]');
  const tools = hist.querySelector('[data-history-tools]');
  const setNames = JSON.parse(hist.dataset.sets || '{}');
  const pickSet = hist.querySelector('[data-history-set]');
  const statsEl = hist.querySelector('[data-history-stats]');
  // Kiểu ô chọn đặt ở đây (chỉ trang lịch sử tải) để style.css chung không vượt ngân sách AC-1-18 của /hoi-thoai/; nút ≥ 44 px (AC-1-17).
  pickSet.style.cssText = 'min-height:44px;margin-left:8px;padding:0 10px;font:inherit;color:var(--ink);background:var(--card);border:1px solid var(--line);border-radius:var(--r-md)';
  const label = (r) => recordLabel(r, setNames);
  const fmtDate = (ms) => new Date(ms).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
  const render = () => {
    const ok = store.available();
    const all = ok ? historyList(store.get(HISTORY_KEY, [])) : [];
    // Lọc theo bộ và thống kê 9 dạng gộp (SPEC-7 AC-7-8).
    const sets = [...new Set(all.map((r) => r.set).filter(Boolean))];
    if (sets.length) {
      const cur = pickSet.value;
      pickSet.innerHTML = `<option value="">Tất cả</option>${sets.map((id) => `<option value="${txt(id)}">${txt(label({ set: id }))}</option>`).join('')}`;
      pickSet.value = sets.includes(cur) ? cur : '';
    }
    pickSet.closest('[data-history-filter]').hidden = !sets.length;
    const rows = pickSet.value ? all.filter((r) => r.set === pickSet.value) : all;
    statsEl.innerHTML = byTypeTable(typeStats(rows), {});
    list.innerHTML = '';
    tools.hidden = !all.length;
    msg.textContent = !ok
      ? 'Trình duyệt đang chặn lưu trữ (ví dụ chế độ riêng tư), nên không có lịch sử để hiển thị.'
      : rows.length ? `${rows.length} lần thi đã lưu.` : 'Chưa có lần thi thử nào được lưu. Hãy làm một bài thi thử.';
    for (const r of rows) {
      const li = el('li', 'history-item');
      const parts = r.parts.map((p) => `<li>Phần ${p.part}: ${p.correct}/${p.total} đúng (trả lời ${p.answered})</li>`).join('');
      li.innerHTML = `<div class="history-head"><b>${txt(fmtDate(r.finishedAt))}</b> <span class="badge">${txt(label(r))}</span>${r.timedOut ? ' <span class="badge soft">hết giờ</span>' : ''}</div>`
        + `<p class="history-score">${r.correct}/${r.total} câu đúng · ${txt(formatDuration(r.durationSec))}</p><ul class="history-parts">${parts}</ul>`;
      const del = el('button', 'btn small', `${icon('trash')} Xoá lần này`);
      del.type = 'button';
      del.setAttribute('aria-label', `Xoá lần này: ${fmtDate(r.finishedAt)}`);
      del.addEventListener('click', () => {
        if (!window.confirm(`Xoá lần thi ${fmtDate(r.finishedAt)}?`)) return;
        store.set(HISTORY_KEY, historyRemove(store.get(HISTORY_KEY, []), r.id));
        render();
      });
      li.append(del);
      list.append(li);
    }
  };
  hist.querySelector('[data-clear-all]').addEventListener('click', () => {
    if (!window.confirm('Xoá toàn bộ lịch sử thi thử? Tiến độ level và cài đặt khác vẫn giữ nguyên.')) return;
    store.remove(HISTORY_KEY);
    render();
  });
  pickSet.addEventListener('change', render);
  render();
}
