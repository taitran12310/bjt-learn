// Phần DOM chỉ cần ở trang level, thi thử và lịch sử (chấm câu, luyện tập, thi thử, lịch sử). app.mjs tải lười module này
// bằng import() khi trang có .quiz / [data-mock] / [data-history], để trang chủ không tính nó vào ngân sách AC-1-18 (SPEC-1 v18, AC-1-35).
import { stars, recordBest, mockInit, mockCurrentId, canGoBack, mockAnswer, mockNext, mockPrev, mockFinish, mockSkipPart, mockScore, partTicks, historyRecord, historyAdd, historyRemove, historyList, HISTORY_KEY, formatClock, formatDuration } from './core.mjs';
import { icon, starRow } from './icons.mjs';

/** Gắn mọi hành vi của trang; nhận các tiện ích dùng chung từ app.mjs. */
export function init({ store, $$, el, txt, stopSpeech, touchStreak, synth }) {
/* ---------- chấm một câu ---------- */
function markCard(card, choice) {
  const answer = Number(card.dataset.answer);
  for (const opt of $$('.opt', card)) {
    const i = Number(opt.dataset.i);
    opt.disabled = true;
    opt.classList.toggle('right', i === answer);
    opt.classList.toggle('wrong', i === choice && i !== answer);
    opt.setAttribute('aria-pressed', String(i === choice));
  }
  const ok = choice === answer;
  card.classList.add(ok ? 'is-correct' : 'is-wrong');
  const fb = card.querySelector('.feedback');
  if (fb) {
    fb.innerHTML = choice < 0
      ? `${icon('skip')} Chưa trả lời.`
      : ok ? `${icon('check')} Chính xác!` : `${icon('cross')} Chưa đúng, xem giải thích bên dưới.`;
  }
  const det = card.querySelector('details.answer');
  if (det) { det.hidden = false; det.open = true; }
  return ok;
}
function resetCard(card) {
  card.classList.remove('is-correct', 'is-wrong');
  card.querySelector('.feedback').textContent = '';
  const det = card.querySelector('details.answer');
  det.open = false;
  for (const opt of $$('.opt', card)) {
    opt.disabled = false;
    opt.classList.remove('right', 'wrong');
    opt.removeAttribute('aria-pressed');
  }
}

/* ---------- trang level ---------- */
const quiz = document.querySelector('.quiz');
if (quiz) {
  const level = quiz.dataset.level;
  const total = Number(quiz.dataset.total);
  const scoreEl = quiz.querySelector('[data-score]');
  const starsEl = quiz.querySelector('[data-stars]');
  const doneEl = quiz.querySelector('[data-done]');
  const doneBody = quiz.querySelector('[data-done-body]');
  let correct = 0;
  let answered = 0;
  const update = () => {
    scoreEl.textContent = String(correct);
    starsEl.innerHTML = starRow(stars(correct, total));
  };
  quiz.addEventListener('click', (e) => {
    const opt = e.target.closest('.opt');
    if (!opt || opt.disabled) return;
    const card = opt.closest('.q-card');
    if (card.classList.contains('is-correct') || card.classList.contains('is-wrong')) return;
    if (markCard(card, Number(opt.dataset.i))) correct += 1;
    answered += 1;
    update();
    if (answered === total) {
      store.set(`best:${level}`, recordBest(store.get(`best:${level}`), correct, total));
      const s = touchStreak();
      const n = stars(correct, total);
      const praise = n === 3 ? 'Xuất sắc!' : n === 2 ? 'Rất tốt!' : n === 1 ? 'Khá lắm, cố thêm chút nữa!' : 'Đừng nản, xem giải thích rồi làm lại nhé!';
      doneBody.innerHTML = `<p class="done-title">${praise} ${correct}/${total} câu đúng ${starRow(n)}</p>`
        + `<p>Chuỗi học: ${s.count} ngày. Kết quả tốt nhất được lưu trên máy này.</p>`;
      doneEl.hidden = false;
    }
  });
  quiz.querySelector('[data-reset]')?.addEventListener('click', () => {
    $$('.q-card', quiz).forEach(resetCard);
    correct = 0;
    answered = 0;
    doneEl.hidden = true;
    update();
    quiz.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
}

/* ---------- thi thử: Thi nhanh / Thi giờ thật / bộ đề (AC-1-9, AC-1-22, AC-1-23, SPEC-5) ---------- */
const mock = document.querySelector('[data-mock]');
if (mock) {
  document.documentElement.classList.add('mock-js');
  // sets.mjs (tải lười): kết quả theo dạng, trạng thái + gợi ý bộ đề trên /thi-thu/.
  let sx = null;
  import('./sets.mjs').then((m) => { sx = m; m.mountChooser(document, store.get(HISTORY_KEY, [])); }).catch(() => {});
  const plans = { quick: JSON.parse(mock.dataset.quick), real: JSON.parse(mock.dataset.real) };
  const cards = Object.fromEntries($$('.q-card', mock).map((c) => [c.dataset.id, c]));
  const answerKey = Object.fromEntries(Object.entries(cards).map(([id, c]) => [id, Number(c.dataset.answer)]));
  const startEl = mock.querySelector('.mock-start');
  const barEl = mock.querySelector('[data-bar]');
  const navEl = mock.querySelector('[data-nav]');
  const progressEl = mock.querySelector('[data-progress]');
  const ticksEl = mock.querySelector('[data-ticks]');
  const noBackEl = mock.querySelector('[data-noback]');
  const timerEl = mock.querySelector('[data-timer]');
  const resultEl = mock.querySelector('[data-result]');
  const prevBtn = mock.querySelector('[data-prev]');
  const nextBtn = mock.querySelector('[data-next]');
  const sections = $$('.mock-part', mock);
  let mode = null;
  let plan = null;
  let state = null;
  let startedAt = 0;
  let timedOut = false;
  let timer = null;
  let timerPart = -1;
  let deadline = 0;

  const stopTimer = () => { if (timer) clearInterval(timer); timer = null; timerPart = -1; timerEl.textContent = ''; };
  const visibleOnly = (ids) => {
    const set = new Set(ids);
    for (const [id, c] of Object.entries(cards)) c.hidden = !set.has(id);
    for (const sec of sections) sec.hidden = !$$('.q-card', sec).some((c) => !c.hidden);
  };

  function startTimer() {
    const cur = plan[state.p];
    if (timerPart === state.p) return;
    stopTimer();
    if (!cur.seconds) return;
    timerPart = state.p;
    deadline = Date.now() + cur.seconds * 1000;
    const tick = () => {
      const left = (deadline - Date.now()) / 1000;
      timerEl.innerHTML = `${icon('clock')} <span class="t-lbl">Phần ${cur.part} còn</span> ${formatClock(left)}`;
      if (left <= 0) {
        timedOut = true;
        stopTimer();
        // Hết giờ một phần: thi giờ thật sang phần sau; phần cuối (hoặc thi nhanh) thì tự nộp.
        state = mode === 'real' ? mockSkipPart(state) : mockFinish(state);
        if (synth) synth.cancel();
        show();
      }
    };
    tick();
    timer = setInterval(tick, 500);
  }

  let shownId = null;
  function show() {
    if (state.finished) return finish();
    const cur = plan[state.p];
    const id = mockCurrentId(state);
    // chỉ dừng khi đổi câu hỏi, không dừng khi chọn đáp án
    if (id !== shownId) stopSpeech();
    shownId = id;
    visibleOnly([id]);
    const card = cards[id];
    for (const opt of $$('.opt', card)) opt.setAttribute('aria-pressed', String(state.answers[id] === Number(opt.dataset.i)));
    prevBtn.hidden = cur.part !== 3;
    prevBtn.disabled = !canGoBack(state);
    const last = state.p === plan.length - 1 && state.q === cur.ids.length - 1;
    nextBtn.innerHTML = last ? `${icon('send')} Nộp bài` : state.answers[id] === undefined ? `Bỏ qua câu ${icon('skip')}` : 'Câu tiếp <span class="chev chev-right" aria-hidden="true"></span>';
    progressEl.innerHTML = `<small><span class="m-lbl">${mock.dataset.name || (mode === 'real' ? 'Thi giờ thật' : 'Thi nhanh')} · </span>Phần ${cur.part}</small> <b>Câu ${state.q + 1} / ${cur.ids.length}</b>`;
    ticksEl.innerHTML = partTicks(cur.ids.length, state.q).map((t) => `<i class="${t}"></i>`).join('');
    ticksEl.style.setProperty('--done', `${Math.round(((state.q + 1) / cur.ids.length) * 100)}%`);
    noBackEl.textContent = cur.part === 3 ? '' : `Phần ${cur.part} không quay lại câu trước.`;
    startTimer();
    const head = card.querySelector('.q-head');
    head.setAttribute('tabindex', '-1');
    head.focus({ preventScroll: true });
    barEl.scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  function finish() {
    stopSpeech();
    stopTimer();
    state = mockFinish(state);
    if (synth) synth.cancel();
    barEl.hidden = true;
    navEl.hidden = true;
    const scores = mockScore(state, answerKey);
    const byType = sx?.mockByType(state, answerKey, Object.fromEntries(Object.entries(cards).map(([id, c]) => [id, c.dataset.type])));
    const rec = historyRecord({ mode, set: mock.dataset.set || (mode === 'quick' ? 'quick' : ''), startedAt, finishedAt: Date.now(), timedOut, scores, byType });
    const saved = store.available() && store.set(HISTORY_KEY, historyAdd(store.get(HISTORY_KEY, []), rec));
    touchStreak();
    const rows = scores.map((r) => `<tr><th scope="row">Phần ${r.part}</th><td>${r.correct}/${r.total}</td><td>${r.answered}/${r.total}</td></tr>`).join('');
    resultEl.querySelector('[data-result-body]').innerHTML = `<p class="done-title">${rec.correct}/${rec.total} câu đúng · ${formatDuration(rec.durationSec)}${timedOut ? ' · có phần hết giờ' : ''}</p>`
      + `<div class="table-scroll"><table><thead><tr><th scope="col">Phần</th><th scope="col">Đúng</th><th scope="col">Đã trả lời</th></tr></thead><tbody>${rows}</tbody></table></div>`
      + (sx ? sx.byTypeTable(byType, JSON.parse(mock.dataset.types || '{}')) : '')
      + `<p class="note">${saved ? `${icon('history')} Đã lưu vào lịch sử trên máy này.` : `${icon('warning')} Trình duyệt chặn lưu trữ nên không lưu được vào lịch sử.`}</p>`;
    // Xem lại: hiện mọi câu của bài kèm đáp án và giải thích.
    visibleOnly(plan.flatMap((p) => p.ids));
    for (const id of plan.flatMap((p) => p.ids)) markCard(cards[id], state.answers[id] ?? -1);
    resultEl.hidden = false;
    resultEl.querySelector('#res-h').focus({ preventScroll: true });
    resultEl.scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  function start(m) {
    stopSpeech();
    shownId = null;
    mode = m;
    plan = plans[m];
    Object.values(cards).forEach(resetCard);
    for (const c of Object.values(cards)) c.querySelector('details.answer').hidden = true;
    state = mockInit(plan.map((p) => ({ part: p.part, ids: p.ids })));
    startedAt = Date.now();
    timedOut = false;
    startEl.hidden = true;
    resultEl.hidden = true;
    barEl.hidden = false;
    navEl.hidden = false;
    // Kết quả nằm sau các câu khi xem lại; đưa lên trước để thấy ngay.
    show();
  }

  mock.addEventListener('click', (e) => {
    const s = e.target.closest('[data-start]');
    if (s) return start(s.dataset.start);
    if (e.target.closest('[data-restart]')) {
      stopTimer();
      stopSpeech();
      shownId = null;
      Object.values(cards).forEach(resetCard);
      visibleOnly([]);
      resultEl.hidden = true;
      startEl.hidden = false;
      startEl.scrollIntoView({ behavior: 'instant', block: 'start' });
      return undefined;
    }
    if (!state || state.finished) return undefined;
    if (e.target.closest('[data-submit]')) {
      if (window.confirm('Nộp bài ngay? Câu chưa làm sẽ tính là chưa trả lời.')) finish();
      return undefined;
    }
    const opt = e.target.closest('.mock-part .opt');
    if (opt) {
      state = mockAnswer(state, opt.closest('.q-card').dataset.id, Number(opt.dataset.i));
      return show();
    }
    if (e.target.closest('[data-next]')) {
      const cur = plan[state.p];
      const last = state.p === plan.length - 1 && state.q === cur.ids.length - 1;
      if (last && !window.confirm('Nộp bài?')) return undefined;
      state = mockNext(state);
      if (synth) synth.cancel();
      return show();
    }
    if (e.target.closest('[data-prev]')) { state = mockPrev(state); return show(); }
    return undefined;
  });
  visibleOnly([]);
}

/* ---------- trang lịch sử (AC-1-23) ---------- */
const hist = document.querySelector('[data-history]');
if (hist) {
  const list = hist.querySelector('[data-history-list]');
  const msg = hist.querySelector('[data-history-msg]');
  const tools = hist.querySelector('[data-history-tools]');
  const setNames = JSON.parse(hist.dataset.sets || '{}');
  let label = (r) => r.set || r.mode;
  const fmtDate = (ms) => new Date(ms).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
  const render = () => {
    const ok = store.available();
    const rows = ok ? historyList(store.get(HISTORY_KEY, [])) : [];
    list.innerHTML = '';
    tools.hidden = !rows.length;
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
  // Tên bộ đề / bản ghi cũ không có `set` (SPEC-5) ở sets.mjs, tải lười.
  import('./sets.mjs').then((m) => { label = (r) => m.recordLabel(r, setNames); }).catch(() => {}).finally(render);
}
}
