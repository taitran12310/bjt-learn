// Giao diện luyện hội thoại (SPEC-3 mục 4): app.mjs tải file này khi trang có [data-chat]; engine chat.mjs chỉ tải khi bấm "Bắt đầu".
import { createStore } from './core.mjs';
import { icon } from './icons.mjs';

let storage = null;
try { storage = window.localStorage; } catch { storage = null; }
const store = createStore(storage);
const STORE_KEY = 'chat';
const root = document.querySelector('[data-chat]');
const box = root.querySelector('[data-chat-box]');
// Vùng aria-live cố định ngoài khung được vẽ lại (gate #312): đọc kết quả mỗi lần chấm
const live = root.querySelector('[data-live]');
const list = root.querySelector('.chat-list');
const head = list.closest('section').querySelector('h2');
/** querySelector trong khung hội thoại. */
const q = (sel) => box.querySelector(sel);
const kg = JSON.parse(document.getElementById('chat-kg').textContent);
const node = new Map(kg.nodes.map((n) => [n.id, n]));

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const RUBY = /\{([^{}|]+)\|([^{}|]+)\}/g;
const ruby = (t) => esc(t).replace(RUBY, '<ruby>$1<rt>$2</rt></ruby>');
const reading = (t) => String(t ?? '').replace(RUBY, '$2');
// Lời tiếng Việt có xen chữ Nhật: gắn lang="ja" cho từng cụm (SPEC-21 AC-21-5)
const JA = /〜?[\u3005\u3040-\u30ff\u3400-\u9fff]+(?:[〜、。…]*[\u3005\u3040-\u30ff\u3400-\u9fff]+)*/g;
const vi = (t) => esc(t).replace(JA, '<span lang="ja">$&</span>');
const ja = (t) => `<span lang="ja">${ruby(t)}</span>`;
const say = (l, e) => (e ? `<p>${l}: ${ja(e.ja)}</p><p class="vi">${vi(e.vi)}</p>` : '');
/** Nút `.btn` (cls thêm lớp, a là thuộc tính) — cùng HTML như viết tay, gọn mã cho ngân sách AC-3-8. */
const btn = (a, t, cls = '') => `<button type="button" class="btn${cls}" ${a}>${t}</button>`;
const QUIT = btn('data-act="quit"', 'Chọn tình huống khác');

let engineMod = null;
let eng = null;
let roleId = null;
let tab = 'pick';
let showVi = false;
let log = [];

const best = () => store.get(STORE_KEY, {}) || {};

function speakBtn(text) {
  return `<div class="listen-row">${btn(`data-speak="${esc(JSON.stringify([reading(text)]))}"`, `${icon('listen')} Nghe`, ' listen')}<span class="tts-msg" role="status"></span></div>`;
}

function feedback(r) {
  if (!r || r.ignored) return '';
  if (r.kind === 'empty') return '<p>Bạn chưa gõ câu nào.</p>';
  if (r.kind === 'skip') {
    return `<p class="res">${icon('skip')} Đã bỏ qua lượt này (0 điểm)</p>${say('Câu nên nói', r.item)}`;
  }
  if (r.ok) {
    return `<p class="res">${icon('check')} Đúng</p><p>${vi(r.explain)}</p>`;
  }
  if (r.kind === 'unknown') {
    // v6: câu có từ khoá cấm của lượt → báo chung, không nêu từ khoá và không kèm danh sách thiếu
    const miss = r.missing?.length ? ` Câu nên có: ${r.missing.map((k) => `<span class="tag" lang="ja">${esc(k)}</span>`).join('')}` : '';
    // v16: chấm chặt — mọi unknown kèm câu mẫu gần nhất; không bị chặn thì tiêu đề "Chưa nhận ra"
    const why = r.forbidden ? 'Câu có cách nói chưa phù hợp với vai này.' : `Trang chưa nhận ra câu này là cách nói phù hợp.${miss}`;
    return `<p class="res">${icon('cross')} ${r.forbidden ? 'Chưa đúng' : 'Chưa nhận ra'}</p><p>${why}</p>${say('Câu mẫu', r.item)}<p>Thử lại, hoặc bấm "Gợi ý mẫu câu".</p>`;
  }
  return `<p class="res">${icon('cross')} Chưa đúng: ${vi(r.label)}</p><p>${vi(r.explain)}</p>${say('Câu nên nói', r.better)}`;
}

function render(result) {
  const s = eng.situation;
  const role = node.get(roleId);
  const st = eng.state;
  const t = eng.turn();
  const done = eng.turnDone || st.done;
  const dis = done ? ' disabled' : '';
  const bubbles = log.map((b) => (b.me
    ? `<li class="bubble me"><span class="who">Bạn</span>${ja(b.ja)}${b.vi ? `<p class="vi">${vi(b.vi)}</p>` : ''}</li>`
    : `<li class="bubble"><span class="who">${esc(role.label)}</span>${ja(b.ja)}<p class="vi">${vi(b.vi)}</p>${speakBtn(b.ja)}</li>`)).join('');
  let body;
  if (st.done) {
    body = `<p class="chat-end" role="status">Hoàn thành: ${st.score}/${eng.maxScore} điểm</p>
<p>Điểm cao nhất của tình huống này: ${best()[s.id] ?? st.score}/${eng.maxScore}.</p>
<div class="chat-row">${btn('data-act="again"', 'Làm lại', ' primary')}${QUIT}</div>`;
  } else {
    const opts = eng.options().map((o) => `<button type="button" class="opt" data-pick="${esc(o.id)}"${dis}>${ja(o.ja)}</button>`).join('');
    body = `<p class="chat-goal">Lượt ${t.index + 1}/${t.total}. Mục tiêu: ${vi(t.goal)}</p>
<p>Kính ngữ cần dùng: ${t.keigo.map((k) => `<span class="tag" title="${esc(k.label)}">${ja(k.ja)}</span>`).join('')}</p>
<div class="chat-tabs" role="tablist" aria-label="Cách trả lời">
  ${[['pick', 'Chọn câu'], ['type', 'Tự gõ']].map(([k, v]) => btn(`role="tab" id="tab-${k}" aria-controls="pane-${k}" aria-selected="${tab === k}" tabindex="${tab === k ? 0 : -1}" data-tab="${k}"`, v)).join('\n')}
</div>
<div id="pane-pick" role="tabpanel" aria-labelledby="tab-pick" class="chat-opts"${tab === 'pick' ? '' : ' hidden'}>${opts}</div>
<div id="pane-type" role="tabpanel" aria-labelledby="tab-type" class="chat-type"${tab === 'type' ? '' : ' hidden'}>
  <label for="chat-input">Câu trả lời của bạn (tiếng Nhật) <small>Ctrl/⌘ + Enter để gửi</small></label>
  <textarea id="chat-input" lang="ja" rows="3" aria-describedby="chat-fb"${dis}></textarea>
  <div class="chat-row">${btn(`data-act="send"${dis}`, `${icon('send')} Gửi`, ' primary')}</div>
</div>
<div class="chat-row">
  ${btn(`data-act="hint"${dis}`, `${icon('sparkle')} Gợi ý mẫu câu`)}
  ${btn(`data-act="skip"${dis}`, `${icon('skip')} Bỏ qua`)}
  ${done ? btn('data-act="next"', `${icon('arrowRight')} ${t.index + 1 < t.total ? 'Lượt tiếp' : 'Xem kết quả'}`, ' primary') : ''}
</div>`;
  }
  const fbClass = result && !result.ignored ? (result.ok ? ' ok' : ['empty', 'hint', 'skip'].includes(result.kind) ? '' : ' no') : '';
  box.innerHTML = `<div class="chat-head"><h3>${ja(s.title)} <span class="vi-t">${vi(s.titleVi)}</span></h3>
<div class="tools"><span>Điểm: <b>${st.score}</b>/${eng.maxScore}</span>
${btn(`data-act="vi" aria-pressed="${showVi}"`, `Nghĩa: ${showVi ? 'Bật' : 'Tắt'}`)}
${QUIT}</div></div>
<p>${vi(s.context)}</p>
<ol class="chat-log" aria-label="Hội thoại">${bubbles}</ol>
${body}
<div class="chat-fb${fbClass}" id="chat-fb" data-fb>${result?.kind === 'hint' ? `<p class="res">${icon('sparkle')} Gợi ý (lượt này tối đa 1 điểm)</p><p>${ja(result.item.ja)}</p><p class="vi">${vi(result.item.vi)}</p>` : feedback(result)}</div>`;
  box.classList.toggle('show-vi', showVi);
  // SPEC-19 AC-19-13: bỏ furigana (rt) để trình đọc không đọc lặp chữ Hán, bỏ nghĩa tiếng Việt khi đang ẩn,
  // nối các đoạn bằng dấu cách để chữ không dính nhau
  const c = q('[data-fb]').cloneNode(true);
  c.querySelectorAll(showVi ? 'rt' : 'rt, .vi').forEach((r) => r.remove());
  // chép HTML (nội dung đã qua esc) để giữ lang="ja" cho trình đọc màn hình (SPEC-21 AC-21-5)
  live.innerHTML = [...c.children].map((e) => e.innerHTML).join(' ');
}

function pushPartner() {
  const t = eng.turn();
  if (t?.partner) log.push({ ja: t.partner, vi: t.partnerVi });
}

function begin(sid, rid) {
  eng = new engineMod.BJTChatEngine(kg, { seed: Date.now() % 100000 });
  eng.start(sid, rid);
  roleId = rid;
  log = [];
  pushPartner();
  head.hidden = true;
  list.hidden = true;
  box.hidden = false;
  render();
  focusIn('.chat-goal');
}

/** Đưa focus tới phần tử không tự nhận focus (tabindex -1). */
const focusIn = (sel) => { const el = q(sel); el?.setAttribute('tabindex', '-1'); el?.focus(); };
const focusNext = () => q('[data-act="next"]')?.focus();
function after(r) {
  if (r.ok && !r.ignored) log.push({ me: true, ja: r.item.ja, vi: r.item.vi });
  render(r);
  if (eng.turnDone) focusNext();
  else focusIn('[data-fb]');
}

function quit() {
  box.hidden = true;
  box.innerHTML = '';
  list.hidden = false;
  head.hidden = false;
  list.querySelector('[data-chat-start]')?.focus();
}

/** Đổi tab không vẽ lại (giữ câu đang gõ và khung giải thích). */
function setTab(name) {
  tab = name;
  for (const b of box.querySelectorAll('[role="tab"]')) {
    const on = b.dataset.tab === name;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  }
  q('#pane-pick').hidden = name !== 'pick';
  q('#pane-type').hidden = name !== 'type';
  q(`[data-tab="${name}"]`).focus();
}

root.addEventListener('click', async (e) => {
  const start = e.target.closest('[data-chat-start]');
  if (start) {
    if (!engineMod) {
      start.disabled = true;
      try { engineMod = await import('./chat.mjs'); } catch { start.disabled = false; return; }
      start.disabled = false;
    }
    return begin(start.dataset.chatStart, start.dataset.role);
  }
  if (!eng) return;
  const pick = e.target.closest('[data-pick]');
  if (pick) return after(eng.choose(pick.dataset.pick));
  const tb = e.target.closest('[data-tab]');
  if (tb) return setTab(tb.dataset.tab);
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'send') {
    const inp = q('#chat-input');
    const r = eng.answer(inp.value);
    if (r.ok && !r.ignored) {
      log.push({ me: true, ja: inp.value.trim() });
      render(r);
      focusNext();
    } else {
      const k = inp.value;
      render(r);
      const a = q('#chat-input');
      a.value = k;
      a.focus();
    }
  } else if (act === 'hint') {
    const item = eng.hint();
    render({ kind: 'hint', item });
    focusIn('[data-fb]');
  } else if (act === 'skip') {
    const item = eng.skip();
    if (item) log.push({ me: true, ja: item.ja, vi: item.vi });
    render(item ? { kind: 'skip', item } : null);
    focusNext();
  } else if (act === 'next') {
    eng.next();
    if (eng.state.done) {
      const b = best();
      const id = eng.situation.id;
      if (!(b[id] >= eng.state.score)) store.set(STORE_KEY, { ...b, [id]: eng.state.score });
    } else pushPartner();
    render();
    focusIn('.chat-goal, .chat-end');
  } else if (act === 'vi') {
    showVi = !showVi;
    const b = q('[data-act="vi"]');
    b.setAttribute('aria-pressed', String(showVi));
    b.textContent = `Nghĩa: ${showVi ? 'Bật' : 'Tắt'}`;
    box.classList.toggle('show-vi', showVi);
  } else if (act === 'again') {
    begin(eng.situation.id, roleId);
  } else if (act === 'quit') {
    eng = null;
    quit();
  }
});

// Phím mũi tên chuyển tab (mẫu tablist của WAI-ARIA); Ctrl/Cmd + Enter gửi câu gõ.
root.addEventListener('keydown', (e) => {
  if (e.target.matches('[role="tab"]') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault();
    setTab(tab === 'pick' ? 'type' : 'pick');
  } else if (e.target.id === 'chat-input' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    q('[data-act="send"]')?.click();
  }
});

for (const b of root.querySelectorAll('[data-chat-start]')) b.hidden = false;
