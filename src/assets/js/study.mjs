// Phần DOM chỉ cần ở trang level, thi thử và lịch sử (chấm câu, luyện tập, thi thử, lịch sử). app.mjs tải lười module này
// bằng import() khi trang có .quiz / [data-mock] / [data-history], để trang chủ không tính nó vào ngân sách AC-1-18 (SPEC-1 v18, AC-1-35).
import { mockInit, mockCurrentId, canGoBack, mockAnswer, mockNext, mockPrev, mockGoto, mockFinish, mockSkipPart, mockScore, partTicks, historyRecord, historyAdd, HISTORY_KEY, formatClock, formatDuration } from './core.mjs';
import { icon } from './icons.mjs';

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

/* ---------- trang level: quiz.mjs, tải lười (trang thi thử không tải, SPEC-17 AC-17-6) ---------- */
const quiz = document.querySelector('.quiz');
if (quiz) import('./quiz.mjs').then((m) => m.mountQuiz(quiz, { store, $$, markCard, resetCard, touchStreak })).catch(() => {});

/* ---------- thi thử: Thi nhanh / Thi giờ thật / bộ đề (AC-1-9, AC-1-22, AC-1-23, SPEC-5) ---------- */
const mock = document.querySelector('[data-mock]');
if (mock) {
  document.documentElement.classList.add('mock-js');
  // sets.mjs (tải lười): kết quả theo dạng; sets-ui.mjs: trạng thái, gợi ý, bộ lọc bộ đề trên /thi-thu/ (chỉ khi có thẻ bộ đề).
  let sx = null;
  import('./sets.mjs').then((m) => { sx = m; }).catch(() => {});
  if (mock.querySelector('[data-set-card]')) import('./sets-ui.mjs').then((m) => m.mountChooser(document, store.get(HISTORY_KEY, []))).catch(() => {});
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
  const listEl = mock.querySelector('[data-list]');
  const prevBtn = mock.querySelector('[data-prev]');
  const nextBtn = mock.querySelector('[data-next]');
  const sections = $$('.mock-part', mock);
  let mode = null;
  let plan = null;
  let state = null;
  let startedAt = 0;
  let timedOut = false;
  // SPEC-18 AC-18-9: id câu đầu phần mới sau khi hết giờ phần trước
  let skipId;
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
        // SPEC-18 AC-18-9: báo hết giờ ở câu đầu phần sau (dòng noback + vùng status)
        if (!state.finished) skipId = mockCurrentId(state);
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
    // chỉ dừng, cuộn, tự phát khi đổi câu hỏi; chọn đáp án thì không (SPEC-14 AC-14-2, AC-14-4)
    const changed = id !== shownId;
    if (changed) stopSpeech();
    const skip = id === skipId ? `Hết giờ phần ${plan[state.p - 1].part}, đã sang phần ${cur.part}. ` : '';
    if (changed && !skip) skipId = 0;
    shownId = id;
    visibleOnly([id]);
    const card = cards[id];
    for (const opt of $$('.opt', card)) opt.setAttribute('aria-pressed', String(state.answers[id] === Number(opt.dataset.i)));
    const back = cur.part === 3;
    prevBtn.hidden = !back;
    prevBtn.disabled = !canGoBack(state);
    const last = state.p === plan.length - 1 && state.q === cur.ids.length - 1;
    nextBtn.innerHTML = last ? `${icon('send')} Nộp bài` : state.answers[id] === undefined ? `Bỏ qua câu ${icon('skip')}` : 'Câu tiếp <span class="chev chev-right" aria-hidden="true"></span>';
    // AC-18-7: vùng status chỉ ghi khi đổi câu; AC-18-8: phần 3 tô vạch theo câu đã trả lời
    if (changed) progressEl.innerHTML = `<span class="skip">${skip}</span><small><span class="m-lbl">${mock.dataset.name || (mode === 'real' ? 'Thi giờ thật' : 'Thi nhanh')} · </span>Phần ${cur.part}</small> <b>Câu ${state.q + 1} / ${cur.ids.length}</b>`;
    const done = cur.ids.filter((x) => x in state.answers).length;
    ticksEl.innerHTML = partTicks(cur.ids.length, state.q).map((t, i) => `<i class="${back && t !== 'cur' ? (cur.ids[i] in state.answers ? 'done' : 'todo') : t}"></i>`).join('');
    ticksEl.style.setProperty('--done', `${Math.round(((back ? done : state.q + 1) / cur.ids.length) * 100)}%`);
    // SPEC-20 AC-20-10: danh sách câu bấm được, chỉ phần 3
    listEl.hidden = !back;
    if (back) {
      listEl.firstElementChild.textContent = `Danh sách câu · đã trả lời ${done}/${cur.ids.length}`;
      listEl.lastElementChild.innerHTML = cur.ids.map((x, i) => `<button type="button" data-go="${i}"${x in state.answers ? ' class="done"' : ''}${i === state.q ? ' aria-current="true"' : ''} aria-label="Câu ${i + 1}, ${x in state.answers ? 'đã' : 'chưa'} trả lời">${i + 1}</button>`).join('');
    }
    noBackEl.textContent = skip || (back ? '' : `Phần ${cur.part} không quay lại câu trước.`);
    startTimer();
    if (!changed) return;
    const head = card.querySelector('.q-head');
    head.setAttribute('tabindex', '-1');
    head.focus({ preventScroll: true });
    card.scrollIntoView({ behavior: 'instant', block: 'start' });
    card.querySelector('[data-speak]')?.click();
  }

  function finish() {
    stopSpeech();
    stopTimer();
    state = mockFinish(state);
    if (synth) synth.cancel();
    barEl.hidden = true;
    navEl.hidden = true;
    listEl.hidden = true;
    const scores = mockScore(state, answerKey);
    const of = (k) => Object.fromEntries(Object.entries(cards).map(([id, c]) => [id, c.dataset[k]]));
    const byType = sx?.mockByType(state, answerKey, of('type'));
    const rec = historyRecord({ mode, set: mock.dataset.set || (mode === 'quick' ? 'quick' : ''), startedAt, finishedAt: Date.now(), timedOut, scores, byType });
    const saved = store.available() && store.set(HISTORY_KEY, historyAdd(store.get(HISTORY_KEY, []), rec));
    touchStreak();
    const rows = scores.map((r) => `<tr><th scope="row">Phần ${r.part}</th><td>${r.correct}/${r.total}</td><td>${r.answered}/${r.total}</td></tr>`).join('');
    resultEl.querySelector('[data-result-body]').innerHTML = `<p class="done-title">${rec.correct}/${rec.total} câu đúng · ${formatDuration(rec.durationSec)}${timedOut ? ' · có phần hết giờ' : ''}</p>`
      + `<div class="table-scroll"><table><thead><tr><th scope="col">Phần</th><th scope="col">Đúng</th><th scope="col">Đã trả lời</th></tr></thead><tbody>${rows}</tbody></table></div>`
      + (sx ? sx.byTypeTable(byType, JSON.parse(mock.dataset.types || '{}')) : '')
      + `<p class="note">${saved ? `${icon('history')} Đã lưu vào lịch sử trên máy này.` : `${icon('warning')} Trình duyệt chặn lưu trữ nên không lưu được vào lịch sử.`}</p>`
      + (sx ? sx.levelTable(sx.mockByLevel(state, answerKey, of('level'))) : '');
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
    mock.dataset.heard = '';
    mode = m;
    plan = plans[m];
    Object.values(cards).forEach(resetCard);
    for (const c of Object.values(cards)) c.querySelector('details.answer').hidden = true;
    state = mockInit(plan.map((p) => ({ part: p.part, ids: p.ids })));
    startedAt = Date.now();
    timedOut = false;
    skipId = null;
    startEl.hidden = true;
    resultEl.hidden = true;
    barEl.hidden = false;
    navEl.hidden = false;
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
      startEl.querySelector('[data-start]')?.focus({ preventScroll: true });
      return undefined;
    }
    if (!state || state.finished) return undefined;
    if (e.target.closest('[data-submit]')) {
      if (sure()) finish();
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
      if (last && !sure()) return undefined;
      state = mockNext(state);
      if (synth) synth.cancel();
      return show();
    }
    const go = e.target.closest('[data-go]');
    if (go && +go.dataset.go !== state.q) { state = mockGoto(state, +go.dataset.go); return show(); }
    if (e.target.closest('[data-prev]')) { state = mockPrev(state); return show(); }
    return undefined;
  });
  // AC-18-10: hỏi trước khi nộp, kèm số câu chưa trả lời
  function sure() {
    const k = plan.flatMap((p) => p.ids).filter((id) => !(id in state.answers)).length;
    return window.confirm(`${k ? `Còn ${k} câu chưa trả lời. ` : ''}Nộp bài?`);
  }
  // AC-18-11: rời trang giữa bài thì trình duyệt hỏi lại
  window.addEventListener('beforeunload', (e) => { if (state && !state.finished) { e.preventDefault(); e.returnValue = ''; } });
  // phím tắt khi đang thi (SPEC-14 AC-14-7): mũi tên phải câu tiếp, mũi tên trái câu trước, 1–4 chọn
  document.addEventListener('keydown', (e) => {
    if (!state || state.finished || barEl.hidden || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const k = e.key;
    const b = k === 'ArrowRight' ? nextBtn : k === 'ArrowLeft' ? !prevBtn.hidden && !prevBtn.disabled && prevBtn
      : /^[1-4]$/.test(k) && $$('.opt', cards[mockCurrentId(state)])[k - 1];
    if (b) { e.preventDefault(); b.click(); }
  });
  visibleOnly([]);
}

/* ---------- trang lịch sử (AC-1-23): history.mjs, tải lười ---------- */
const hist = document.querySelector('[data-history]');
if (hist) import('./history.mjs').then((m) => m.mountHistory(hist, { store, el, txt })).catch(() => {});

}
