// Phần DOM chung mọi trang: header, giao diện, furigana, chuỗi ngày học, đọc lời thoại (TTS). Luyện tập, thi thử, lịch sử ở study.mjs (tải lười). Logic thuần ở core.mjs.
import { localDay, nextStreak, createStore, pickJapaneseVoice, resolveTheme, levelMenu } from './core.mjs';
import { starRow } from './icons.mjs';

let storage = null;
try { storage = window.localStorage; } catch { storage = null; }
const store = createStore(storage);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};
const txt = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- chiều cao header dính, để thanh điểm/đồng hồ không bị che ---------- */
document.documentElement.classList.add('app-ready');

// --hdr-h, --hdr: chiều cao header dính (AC-1-30); SPEC-12 bỏ dải level dính nên hai biến bằng nhau.
const header = document.querySelector('.site-header');
const setHeaderVar = () => {
  if (!header) return;
  for (const v of ['--hdr-h', '--hdr']) document.documentElement.style.setProperty(v, `${header.offsetHeight}px`);
};
setHeaderVar();
window.addEventListener('resize', setHeaderVar);
if (header && window.ResizeObserver) new ResizeObserver(setHeaderVar).observe(header);

levelMenu(document);
/* SPEC-19 AC-19-4: nav tràn thì có mặt nạ mờ (is-scroll); mục đang mở được cuộn vào tầm nhìn của nav */
const nav = document.querySelector('.main-nav');
if (nav) {
  const fit = () => {
    nav.classList.remove('is-scroll');
    nav.classList.toggle('is-scroll', nav.scrollWidth > nav.clientWidth + 1);
  };
  fit();
  window.addEventListener('resize', fit);
  const cur = nav.querySelector('[aria-current]');
  if (cur) nav.scrollLeft += cur.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - cur.offsetWidth) / 2;
}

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

/* ---------- giao diện sáng/tối (AC-1-31); script trong <head> đã áp dụng lúc tải ---------- */
const darkQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  for (const b of $$('[data-theme-toggle]')) {
    b.setAttribute('aria-pressed', String(theme === 'dark'));
    b.dataset.tip = theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
  }
  document.dispatchEvent(new CustomEvent('bjt:theme', { detail: theme }));
}
applyTheme(resolveTheme(store.get('theme'), darkQuery?.matches));
for (const b of $$('[data-theme-toggle]')) {
  b.addEventListener('click', () => {
    const next = b.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
    store.set('theme', next);
    applyTheme(next);
  });
}
darkQuery?.addEventListener?.('change', (e) => { if (store.get('theme') == null) applyTheme(resolveTheme(null, e.matches)); });


/* ---------- furigana: chỉ đổi visibility nên không nhảy bố cục (AC-1-29) ---------- */
function applyFurigana(on) {
  document.documentElement.classList.toggle('no-furigana', !on);
  for (const b of $$('[data-furigana-toggle]')) {
    b.setAttribute('aria-pressed', String(on));
    b.innerHTML = `<span><span lang="ja">ふりがな</span>: ${on ? 'Bật' : 'Tắt'}</span>`;
  }
}
applyFurigana(store.get('furigana', true));
for (const b of $$('[data-furigana-toggle]')) {
  b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    store.set('furigana', on);
    applyFurigana(on);
  });
}

/* ---------- chuỗi ngày học ---------- */
function touchStreak() {
  const s = nextStreak(store.get('streak'), localDay(new Date()));
  store.set('streak', s);
  return s;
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

/* ---------- đọc lời thoại (AC-1-8); trình phát (AC-1-32) ở player.mjs, tải lười ---------- */
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
function fallback(btn, text) {
  const msg = btn.parentElement.querySelector('.tts-msg');
  const transcript = btn.closest('.q-card')?.querySelector('.transcript');
  if (transcript) transcript.open = true;
  // chế độ thi: lời thoại nằm trong phần đáp án đang ẩn đến khi nộp bài (SPEC-9) nên không báo "đã mở"
  if (msg) msg.textContent = text + (transcript?.offsetParent ? ' Đã mở lời thoại.' : '');
}

/** Chrome nạp danh sách giọng chậm: chờ voiceschanged tối đa 1,5 giây trước khi kết luận. */
function voicesReady() {
  if (synth.getVoices().length) return Promise.resolve();
  return new Promise((r) => {
    const done = () => { synth.removeEventListener?.('voiceschanged', done); r(); };
    synth.addEventListener?.('voiceschanged', done);
    setTimeout(done, 1500);
  });
}
/** Tải trước player.mjs khi sắp bấm "Nghe" để lần bấm đầu ít phải chờ. */
const loadPlayer = () => (playerMod ? Promise.resolve(playerMod) : import('./player.mjs').then((m) => (playerMod = m)));
document.addEventListener('pointerdown', (e) => { if (e.target.closest('[data-speak]')) loadPlayer().catch(() => {}); });
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-speak]');
  if (!btn) return;
  if (!synth) return fallback(btn, 'Trình duyệt không hỗ trợ đọc.');
  // iOS Safari chỉ cho đọc khi lệnh đầu tiên nằm trong thao tác người dùng: "mở khoá" bằng một lời rỗng trước các await.
  synth.speak(new SpeechSynthesisUtterance(''));
  await voicesReady();
  const voice = pickJapaneseVoice(synth.getVoices());
  if (!voice && synth.getVoices().length) return fallback(btn, 'Máy chưa có giọng tiếng Nhật.');
  let lines = [];
  try { lines = JSON.parse(btn.dataset.speak); } catch { lines = []; }
  let mod;
  try { mod = await loadPlayer(); } catch { return fallback(btn, 'Không tải được trình phát.'); }
  // trong lúc chờ đã chuyển câu hỏi (thi thử): không phát câu đã ẩn
  if (!btn.offsetParent) return;
  // câu dẫn của dạng (SPEC-14): chỉ đọc ở lần nghe đầu trong một lần thi; máy thi xoá data-heard khi bắt đầu.
  // Tự phát không có thao tác người dùng (hết giờ phần) có thể bị chặn: khi đó chưa tính là đã nghe.
  const m = btn.closest('[data-mock]'), t = btn.dataset.intro;
  if (t && m && !(m.dataset.heard || '').includes(t)) { lines.unshift(t); if (navigator.userActivation?.isActive !== false) m.dataset.heard = (m.dataset.heard || '') + t; }
  mod.play(btn, lines, voice, () => fallback(btn, 'Không đọc được.'));
});
let playerMod = null;
/** Dừng mọi trình phát (chuyển câu thi thử, nộp bài, rời trang). */
function stopSpeech() { playerMod?.stopSpeech(); }
window.addEventListener('pagehide', stopSpeech);

/* ---------- trang level, thi thử, lịch sử: tải lười study.mjs (AC-1-18; trang chủ không tải) ---------- */
if (document.querySelector('[data-chat]')) import('./chat-ui.mjs').catch(() => {});
if (document.querySelector('[data-home]')) import('./home.mjs').then((m) => m.init({ store, txt, synth, voicesReady })).catch(() => {});
if (document.querySelector('.quiz, [data-mock], [data-history]')) {
  import('./study.mjs').then((m) => m.init({ store, $$, el, txt, stopSpeech, touchStreak, synth })).catch(() => {});
}
