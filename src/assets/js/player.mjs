/**
 * Trình phát lời thoại (SPEC-1 v15, AC-1-32): tải lười khi bấm "Nghe" lần đầu (giữ ngân sách AC-1-18).
 * Phần trạng thái là hàm thuần (test trong tests/core.test.mjs); phần DOM gắn thanh điều khiển và gọi speechSynthesis.
 * Giọng đọc không có thời lượng hay tua theo giây nên tiến độ tính theo lời (mỗi dòng lời thoại / mỗi phương án phần 1).
 */

export const SPEECH_RATES = Object.freeze([0.7, 0.9, 1, 1.2]);
const clampIdx = (k, n) => Math.max(0, Math.min(n - 1, Math.trunc(Number(k) || 0)));

/** Trạng thái ban đầu: n lời, đứng ở lời 0, đã dừng. status: stopped | playing | paused | ended. */
export function playerInit(n, rate = 1) {
  return { n: Math.max(0, n | 0), index: 0, frac: 0, status: 'stopped', rate };
}
/** Phát: từ lời đang đứng; đã hết bài thì phát lại từ đầu. */
export function playerPlay(s) {
  if (!s.n) return s;
  return { ...s, index: s.status === 'ended' ? 0 : s.index, frac: 0, status: 'playing' };
}
/** Tạm dừng: nhớ lời đang đọc, phát tiếp sẽ đọc lại từ đầu lời đó. */
export function playerPause(s) {
  return s.status === 'playing' ? { ...s, frac: 0, status: 'paused' } : s;
}
export function playerToggle(s) {
  return s.status === 'playing' ? playerPause(s) : playerPlay(s);
}
/** Dừng: về lời đầu. */
export function playerStop(s) {
  return { ...s, index: 0, frac: 0, status: 'stopped' };
}
/** Tua tới lời k (giữ trạng thái phát/tạm dừng; đã hết bài thì thành tạm dừng ở câu k). */
export function playerSeek(s, k) {
  if (!s.n) return s;
  return { ...s, index: clampIdx(k, s.n), frac: 0, status: s.status === 'ended' ? 'paused' : s.status };
}
export const playerPrev = (s) => playerSeek(s, s.index - 1);
export const playerNext = (s) => playerSeek(s, s.index + 1);
/** Đọc xong một lời: sang lời sau, hết lời cuối thì kết thúc. */
export function playerLineEnd(s) {
  if (s.index + 1 >= s.n) return { ...s, index: Math.max(0, s.n - 1), frac: 1, status: 'ended' };
  return { ...s, index: s.index + 1, frac: 0 };
}
/** Sự kiện boundary: vị trí ký tự trong lời đang đọc, đổi thành tiến độ trong lời (0–1). */
export function playerBoundary(s, charIndex, length) {
  if (s.status !== 'playing' || !(length > 0)) return s;
  return { ...s, frac: Math.max(0, Math.min(1, charIndex / length)) };
}
export function playerSetRate(s, rate) {
  return SPEECH_RATES.includes(rate) ? { ...s, rate } : s;
}
/** Người nói của lời i (SPEC-15 AC-15-3): who có một ký tự m/f mỗi lời của data-speak; câu dẫn chèn ở đầu
 *  (SPEC-14) không có ký tự nên tính từ cuối. */
export const whoAt = (who, n, i) => who[i - n + who.length];
/** Giọng tiếng Nhật nam (SPEC-15 AC-15-4); null nếu không có hoặc trùng giọng mặc định (khi đó hạ cao độ). */
export function maleVoice(voices, dflt) {
  const v = voices.find((x) => /^ja/i.test(x.lang) && /Otoya|Hattori|Ichiro|Keita|Daichi|Naoki/.test(x.name));
  return v && v.name !== dflt?.name ? v : null;
}
/** Bắt đầu một lượt đọc mới (sau mỗi lần cancel): sự kiện của lượt cũ mang số lượt khác nên bị bỏ qua. */
export function playerRun(s) {
  return { ...s, run: (s.run || 0) + 1 };
}
/**
 * Sự kiện của speechSynthesis cho lượt `run`: start/boundary/end của lời i, error.
 * cancel() vẫn bắn end/error của lượt cũ: run khác lượt hiện tại thì trả nguyên trạng thái.
 * Lỗi thật (không phải interrupted/canceled) thì tạm dừng và đánh dấu failed để giao diện mở lời thoại.
 */
export function playerEvent(s, run, ev) {
  if (run !== s.run || s.status !== 'playing') return s;
  if (ev.type === 'start') return { ...s, index: clampIdx(ev.i, s.n), frac: 0 };
  if (ev.type === 'boundary') return ev.i === s.index ? playerBoundary(s, ev.charIndex, ev.length) : s;
  if (ev.type === 'end') return ev.i === s.n - 1 ? playerLineEnd({ ...s, index: ev.i }) : s;
  if (ev.type === 'error' && ev.error !== 'interrupted' && ev.error !== 'canceled') return { ...playerPause(s), failed: true };
  return s;
}
/** Phần tô thanh kéo (%) = vị trí nút kéo: index / (n − 1); một lời thì 0 hoặc 100 khi đã hết (SPEC-13, AC-13-2). */
export function playerSeekPct(s) {
  return s.status === 'ended' && s.n < 2 ? 100 : s.n < 2 ? 0 : (s.index / (s.n - 1)) * 100;
}
/** Tiến độ cả bài 0–1. */
export function playerProgress(s) {
  if (!s.n) return 0;
  return s.status === 'ended' ? 1 : (s.index + s.frac) / s.n;
}

/* ---------- DOM ---------- */
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
if (typeof document !== 'undefined' && !document.querySelector('link[data-player-css]')) {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = new URL('../player.css', import.meta.url).href;
  l.dataset.playerCss = '';
  document.head.append(l);
}
const RATE_LABEL = (r) => `${String(r).replace('.', ',')}×`;
// tên nhóm radio tốc độ riêng mỗi trình phát
let uid = 0;
/** Nhóm chọn tốc độ: radio gốc (bàn phím, trình đọc màn hình) trong nhóm viên thuốc (SPEC-13, AC-13-3). */
export const speedGroup = (id) => `<div class="pspeed" role="radiogroup" aria-label="Tốc độ đọc">${SPEECH_RATES.map((r) => `<label><input type="radio" name="pr${id}" value="${r}"${r === 1 ? ' checked' : ''}><span>${RATE_LABEL(r)}</span></label>`).join('')}</div>`;
// trình phát đang chạy (chỉ một câu hỏi phát một lúc)
let active = null;

function playerUI(btn, lines) {
  const n = lines.length;
  const box = el('div', 'player', `
    <button type="button" class="pbtn" data-act="prev" aria-label="Lời trước" data-tip="Lời trước"><span class="pi pi-prev" aria-hidden="true"></span></button>
    <button type="button" class="pbtn main" data-act="toggle" aria-label="Phát" data-tip="Phát"><span class="pi pi-play" aria-hidden="true"></span></button>
    <button type="button" class="pbtn" data-act="stop" aria-label="Dừng" data-tip="Dừng"><span class="pi pi-stop" aria-hidden="true"></span></button>
    <button type="button" class="pbtn" data-act="next" aria-label="Lời sau" data-tip="Lời sau"><span class="pi pi-next" aria-hidden="true"></span></button>
    <input type="range" class="pseek" min="0" max="${Math.max(0, n - 1)}" step="1" value="0" aria-label="Tiến độ lời thoại">
    <span class="pcount" aria-hidden="true"></span>
    ${speedGroup(uid++)}`);
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Trình phát lời thoại');
  btn.closest('.listen-row').after(box);
  return { box, btn, lines, s: playerInit(n), voice: null, who: btn.dataset.who || '',
    transcript: btn.closest('.q-card')?.querySelectorAll('.transcript li') || [] };
}

function render(p) {
  const { s, box } = p;
  const playing = s.status === 'playing';
  const toggle = box.querySelector('[data-act="toggle"]');
  toggle.querySelector('.pi').className = `pi ${playing ? 'pi-pause' : 'pi-play'}`;
  toggle.setAttribute('aria-label', playing ? 'Tạm dừng' : 'Phát');
  toggle.dataset.tip = playing ? 'Tạm dừng' : 'Phát';
  const seek = box.querySelector('.pseek');
  seek.value = String(s.index);
  seek.setAttribute('aria-valuetext', `Lời ${s.index + 1} trên ${s.n}`);
  seek.style.setProperty('--p', `${playerSeekPct(s).toFixed(1)}%`);
  box.querySelector('.pcount').textContent = `Lời ${s.index + 1}/${s.n}`;
  box.querySelector(`.pspeed [value="${s.rate}"]`).checked = true;
  p.transcript.forEach((li, i) => li.classList.toggle('is-reading', (playing || s.status === 'paused') && i === s.index));
  const msg = p.btn.parentElement.querySelector('.tts-msg');
  if (msg) msg.textContent = playing ? 'Đang đọc…' : s.status === 'paused' ? 'Tạm dừng' : '';
}

/** Đọc từ đầu lời hiện tại tới hết; mọi lượt cũ bị huỷ. */
function speakFrom(p) {
  p.s = playerRun(p.s);
  const my = p.s.run;
  synth.cancel();
  if (p.s.status !== 'playing') return render(p);
  const on = (ev) => {
    const next = playerEvent(p.s, my, ev);
    // sự kiện bị bỏ qua (lượt cũ, đã dừng): không vẽ lại, không ghi đè thông báo lỗi
    if (next === p.s) return;
    p.s = next;
    if (p.s.failed) {
      // Lỗi thật: huỷ các lời còn trong hàng đợi (lượt mới), vẽ lại rồi mới hiện thông báo để không bị "Tạm dừng" ghi đè.
      p.s = playerRun({ ...p.s, failed: false });
      synth.cancel();
      render(p);
      p.onError();
      return;
    }
    render(p);
  };
  for (let i = p.s.index; i < p.lines.length; i++) {
    const u = new SpeechSynthesisUtterance(p.lines[i]);
    u.lang = 'ja-JP';
    u.rate = p.s.rate;
    // lời nam: giọng nam nếu có, không thì giọng mặc định hạ cao độ (SPEC-15)
    const m = whoAt(p.who, p.lines.length, i) == 'm', mv = m && maleVoice(synth.getVoices(), p.voice);
    if (mv || p.voice) u.voice = mv || p.voice;
    if (m && !mv) u.pitch = 0.7;
    u.onstart = () => on({ type: 'start', i });
    u.onboundary = (e) => on({ type: 'boundary', i, charIndex: e.charIndex, length: p.lines[i].length });
    u.onend = () => on({ type: 'end', i });
    u.onerror = (e) => on({ type: 'error', i, error: e.error });
    synth.speak(u);
  }
  render(p);
}

function setState(p, next) {
  if (next.status === 'playing' && active && active !== p) { active.s = playerPause(active.s); render(active); }
  if (next.status === 'playing') active = p;
  const restart = next.status !== p.s.status || next.index !== p.s.index || next.rate !== p.s.rate;
  p.s = next;
  if (restart || next.status !== 'playing') speakFrom(p); else render(p);
}

const players = new WeakMap();
/** Bấm "Nghe": tạo thanh điều khiển lần đầu rồi phát. onError: mở lời thoại + thông báo (app.mjs). */
export function play(btn, lines, voice, onError) {
  let p = players.get(btn);
  if (!p) {
    if (!lines.length) return;
    p = playerUI(btn, lines);
    p.onError = onError;
    players.set(btn, p);
    p.box.addEventListener('click', (ev) => {
      const act = ev.target.closest('[data-act]')?.dataset.act;
      if (act === 'toggle') setState(p, playerToggle(p.s));
      else if (act === 'stop') setState(p, playerStop(p.s));
      else if (act === 'prev') setState(p, playerPrev(p.s));
      else if (act === 'next') setState(p, playerNext(p.s));
    });
    p.box.querySelector('.pseek').addEventListener('input', (ev) => setState(p, playerSeek(p.s, ev.target.value)));
    p.box.querySelector('.pspeed').addEventListener('change', (ev) => setState(p, playerSetRate(p.s, Number(ev.target.value))));
  }
  p.voice = voice;
  // SPEC-18 AC-18-15: nút Nghe luôn đọc lại từ lời đầu (nút tạm dừng trong trình phát mới là tạm dừng/đọc tiếp).
  // Gán trạng thái dừng trước để setState thấy đổi trạng thái và đọc lại, kể cả khi đang đọc lời đầu.
  p.s = playerStop(p.s);
  setState(p, playerPlay(p.s));
}
/** Dừng mọi trình phát (chuyển câu thi thử, nộp bài, rời trang). */
export function stopSpeech() {
  if (active) { active.s = playerRun(playerStop(active.s)); render(active); active = null; }
  synth?.cancel();
}
