// Trang chủ (SPEC-16): kiểm tra âm thanh và lịch sử thi thử gần đây. app.mjs tải lười khi trang có [data-home],
// nên các trang khác không mang phần này (ngân sách AC-1-18). Hàm thuần kiểm ở tests/home-ui.test.mjs.
import { HISTORY_KEY, historyList, pickJapaneseVoice } from './core.mjs';
import { starRow } from './stars.mjs';

export const AUDIO_TEXT = '音声テストです。よろしくお願いします。';

/** Kết quả kiểm tra trước khi đọc (AC-16-6): chuỗi báo lỗi, hoặc null nếu đọc thử được. */
export function audioProblem(hasSynth, voices) {
  if (!hasSynth) return 'Trình duyệt không đọc được';
  const list = Array.isArray(voices) ? voices : [];
  if (list.length && !pickJapaneseVoice(list)) return 'Máy chưa có giọng tiếng Nhật';
  return null;
}

/** Tên một lần thi: Đề n, Thi nhanh, hoặc Thi thử (bản ghi cũ). */
export function recentLabel(rec) {
  const m = /^de-(\d+)$/.exec(rec?.set || '');
  if (m) return `Đề ${m[1]}`;
  if (rec?.set === 'quick' || rec?.mode === 'quick') return 'Thi nhanh';
  return 'Thi thử';
}

/** Tối đa n lần thi mới nhất (AC-16-8): tên, thời điểm, số câu đúng; không ước lượng điểm BJT. */
export function recentRows(history, n = 3) {
  return historyList(history).filter((r) => Number.isFinite(r.finishedAt)).slice(0, n).map((r) => ({
    label: recentLabel(r), at: r.finishedAt, correct: Number(r.correct) || 0, total: Number(r.total) || 0,
  }));
}

/** Phần chỉ trang chủ dùng, chuyển từ app.mjs (SPEC-20 AC-20-20). */
function initPage({ $$, header, store }) {
  /* ---------- header trang chủ: trong suốt trên banner, nền đặc khi rời đầu trang (AC-1-30) ---------- */
  if (header?.classList.contains('on-hero')) {
    const solid = () => header.classList.toggle('is-solid', window.scrollY > 24);
    solid();
    window.addEventListener('scroll', solid, { passive: true });
  }

  /* ---------- trang chủ: chấm của mục đang xem (v16, AC-1-33) ---------- */
  const dots = document.querySelectorAll('.sec-dots a');
  if (dots.length && window.IntersectionObserver) {
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) for (const d of dots) d.setAttribute('aria-current', String(d.hash === `#${e.target.id}`));
    }, { rootMargin: '-45% 0px -50% 0px' });
    for (const d of dots) { const t = document.getElementById(d.hash.slice(1)); if (t) io.observe(t); }
  }

  const streakEl = document.querySelector('[data-streak]');
  if (streakEl) {
    const s = store.get('streak');
    if (s && s.count) {
      streakEl.querySelector('[data-streak-text]').textContent = `Chuỗi học: ${s.count} ngày`;
      streakEl.hidden = false;
    }
  }

  /* ---------- tiến độ trên thẻ level ---------- */
  for (const e of $$('[data-progress-level]')) {
    const best = store.get(`best:${e.dataset.progressLevel}`);
    if (best) e.innerHTML = `${starRow(best.stars)} <span>tốt nhất ${best.correct}/${best.total}</span>`;
    const bar = document.querySelector(`[data-bar-level="${e.dataset.progressLevel}"]`);
    if (bar && best && best.total) bar.style.width = `${Math.round((best.correct / best.total) * 100)}%`;
  }

  /* ---------- in trang chủ (AC-1-33): mở nguồn/FAQ đang đóng trước khi in, đóng lại sau khi in ---------- */
  if (document.querySelector('.sec-dots')) {
    let opened = [];
    addEventListener('beforeprint', () => {
      opened = $$('details.src-more:not([open]), details.faq-item:not([open])');
      for (const d of opened) d.open = true;
    });
    addEventListener('afterprint', () => { for (const d of opened) d.open = false; opened = []; });
  }
}

export function init({ $$, header, store, txt, synth, voicesReady }) {
  initPage({ $$, header, store });
  const box = document.querySelector('[data-recent]');
  if (box && store.available()) {
    const rows = recentRows(store.get(HISTORY_KEY, []));
    const fmt = (ms) => new Date(ms).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    box.querySelector('[data-recent-list]').innerHTML = rows
      .map((r) => `<li><b>${txt(r.label)}</b><span>${txt(fmt(r.at))}</span><span>đúng ${r.correct}/${r.total}</span></li>`).join('');
    box.hidden = !rows.length;
  }
  const btn = document.querySelector('[data-audio-check]');
  if (!btn) return;
  const status = document.querySelector('[data-audio-status]');
  const say = (text, ok = false) => { status.textContent = text; status.classList.toggle('ok', ok); };
  btn.closest('.audio-check').hidden = false;
  btn.addEventListener('click', async () => {
    let problem = audioProblem(Boolean(synth), []);
    if (problem) return say(problem);
    synth.cancel();
    synth.speak(new SpeechSynthesisUtterance('')); // iOS: lệnh đọc đầu tiên phải nằm trong thao tác người dùng
    await voicesReady();
    const voices = synth.getVoices();
    problem = audioProblem(true, voices);
    if (problem) return say(problem);
    const u = new SpeechSynthesisUtterance(AUDIO_TEXT);
    u.lang = 'ja-JP';
    const v = pickJapaneseVoice(voices);
    if (v) u.voice = v;
    say('đang đọc…');
    u.onend = () => say('Sẵn sàng', true);
    u.onerror = () => say('Không phát được');
    synth.speak(u);
  });
}
