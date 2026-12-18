// Trang chủ (SPEC-16): kiểm tra âm thanh và lịch sử thi thử gần đây. app.mjs tải lười khi trang có [data-home],
// nên các trang khác không mang phần này (ngân sách AC-1-18). Hàm thuần kiểm ở tests/home-ui.test.mjs.
import { HISTORY_KEY, historyList, pickJapaneseVoice } from './core.mjs';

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

export function init({ store, txt, synth, voicesReady }) {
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
