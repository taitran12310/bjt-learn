// Thành phần dùng lại: thẻ câu hỏi, tài liệu, biểu đồ, từ vựng, FAQ, thẻ level.
import { esc, ruby, plain, reading, join } from '../html.mjs';
import { icon } from '../../assets/js/icons.mjs';
import { questionSceneAlt, scenePath, sceneKeys } from '../art.mjs';
import { levelArt } from '../level-art.mjs';

/** Thẻ <img> cho ảnh trong assets, có width/height thật (không nhảy bố cục, AC-1-24). */
export function assetImg(ctx, path, { alt = '', cls = '', lazy = true, priority = false, sizes = '' } = {}) {
  const meta = ctx.images?.[path];
  if (!meta) throw new Error(`Thiếu ảnh ${path}`);
  const a11y = alt ? `alt="${esc(alt)}"` : 'alt="" aria-hidden="true"';
  return `<img${cls ? ` class="${cls}"` : ''} src="${ctx.urls.path(`assets/${path}`)}" width="${meta.width}" height="${meta.height}" ${a11y}`
    + `${lazy ? ' loading="lazy"' : ''}${priority ? ' fetchpriority="high"' : ''}${sizes ? ` sizes="${sizes}"` : ''} decoding="async">`;
}

/** Icon level SVG (v16, trang trí; tên level luôn có chữ bên cạnh). */
export const levelIcon = (id, size = 112, cls = 'level-icon') => levelArt(id, size, cls);

const PART_LABEL = { 1: '第1部 聴解', 2: '第2部 聴読解', 3: '第3部 読解' };
const NUM = ['①', '②', '③', '④'];

/** Bảng tên tiếng Việt của 9 dạng câu lấy từ facts.structure. */
export function typeNames(facts) {
  return Object.fromEntries(facts.structure.parts.flatMap((p) => p.types.map((t) => [t.ja, t.vi])));
}

export function barChart(doc) {
  const w = 560;
  const h = 260;
  const pad = { l: 48, r: 16, t: 28, b: 44 };
  const max = Math.max(...doc.values) || 1;
  const n = doc.values.length;
  const slot = (w - pad.l - pad.r) / n;
  const bw = Math.min(64, slot * 0.6);
  const bars = doc.values.map((v, i) => {
    const bh = ((h - pad.t - pad.b) * v) / max;
    const x = pad.l + slot * i + (slot - bw) / 2;
    const y = h - pad.b - bh;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="6" class="bar"/>`
      + `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" class="bar-val">${esc(v)}</text>`
      + `<text x="${(x + bw / 2).toFixed(1)}" y="${h - pad.b + 22}" text-anchor="middle" class="bar-lbl">${esc(doc.labels[i])}</text>`;
  }).join('');
  const label = `${doc.title}: ${doc.labels.map((l, i) => `${l} ${doc.values[i]}${doc.unit}`).join(', ')}`;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" lang="ja">`
    + `<line x1="${pad.l}" y1="${h - pad.b}" x2="${w - pad.r}" y2="${h - pad.b}" class="axis"/>`
    + `<text x="${pad.l}" y="16" class="bar-unit">（${esc(doc.unit)}）</text>${bars}</svg>`;
}

/** Ô chỉ chứa mã như A-1021: không xuống dòng ở dấu gạch (SPEC-20 AC-20-19). */
const CODE_RE = /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+$/;

export function documentBlock(doc) {
  let inner;
  if (doc.kind === 'table') {
    inner = `<div class="table-scroll"><table><thead><tr>${doc.headers.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>`
      + `<tbody>${doc.rows.map((r) => `<tr>${r.map((c) => `<td${CODE_RE.test(c) ? ' class="nw"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  } else if (doc.kind === 'bar') {
    inner = barChart(doc);
  } else {
    inner = `<div class="doc-text">${doc.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>`;
  }
  return `<figure class="document" lang="ja"><figcaption>${icon('doc')} ${esc(doc.title)}</figcaption>${inner}</figure>`;
}

/** Alt ảnh cảnh ở chế độ thi: không tả cảnh để không lộ đáp án (SPEC-9 mục 2). */
export const MOCK_SCENE_ALT = 'Hình minh hoạ của câu hỏi; mô tả bằng chữ có trong phần đáp án sau khi nộp bài.';

export function questionCard(ctx, q, { index, total, names, mode = 'practice', intro }) {
  // Giọng máy đọc theo furigana đã duyệt (kana) để tránh đọc sai chữ Hán.
  // Câu dẫn chung của dạng (SPEC-14 AC-14-5): bỏ khỏi từng câu, máy thi đọc một lần ở lần nghe đầu của dạng.
  const hasIntro = mode === 'mock' && Boolean(intro) && q.audio?.[0]?.text === intro;
  const speak = q.audio ? q.audio.slice(hasIntro ? 1 : 0).map((a) => reading(a.text)) : [];
  if (q.part === 1) q.options.forEach((o, i) => speak.push(`${i + 1}。${reading(o)}`));
  // Người nói từng lời (SPEC-15 AC-15-2): m = 男, f = còn lại (女, ナレーター, phương án); chỉ ghi khi có lời 男.
  const who = q.audio?.some((a) => a.speaker === '男')
    ? q.audio.slice(hasIntro ? 1 : 0).map((a) => (a.speaker === '男' ? 'm' : 'f')).join('').padEnd(speak.length, 'f') : '';
  // Chế độ thi (SPEC-9): lời thoại, chú thích hình chỉ xem trong phần đáp án sau khi nộp; ảnh có alt không tả cảnh;
  // phần 1 chỉ nghe (SPEC-14 AC-14-3; chữ câu hỏi và lựa chọn ẩn bằng CSS khi máy thi chạy, mock.css).
  const mock = mode === 'mock';
  const listenOnly = mock && q.part === 1;
  const transcript = q.audio ? `
    <details class="transcript">
      <summary>Xem lời thoại</summary>
      <ol lang="ja">${q.audio.map((a) => `<li><b>${esc(a.speaker || '')}</b> ${ruby(a.text)}</li>`).join('')}</ol>
    </details>` : '';
  const audio = q.audio ? `
    <div class="listen-row">
      <button type="button" class="btn listen" data-speak="${esc(JSON.stringify(speak))}"${hasIntro ? ` data-intro="${esc(reading(intro))}"` : ''}${who ? ` data-who="${who}"` : ''}>${icon('listen')} Nghe</button>
      <span class="tts-msg" role="status"></span>
    </div>${listenOnly ? '\n    <p class="listen-hint">Nghe rồi chọn số 1–4.</p>' : ''}${mock ? '' : transcript}` : '';
  // Khoá chờ ảnh (SPEC-5) chỉ lọt qua schema ở bản nháp: hiện ô giữ chỗ thay ảnh.
  // Khoá bộ đề có ảnh pick (SPEC-8): đường dẫn theo manifest (.webp), alt = scene.vi của câu.
  const art = q.scene && sceneKeys(ctx.sceneFiles).includes(q.scene.art)
    ? assetImg(ctx, scenePath(q.scene.art, ctx.sceneFiles), { alt: mock ? MOCK_SCENE_ALT : questionSceneAlt(q), cls: 'scene-img' })
    : '<p class="scene-ph">Hình đang chờ tạo (bản nháp)</p>';
  const sceneNote = q.scene ? `<b>Hình minh hoạ (mô phỏng):</b> ${esc(q.scene.vi)}` : '';
  const scene = q.scene ? `<figure class="scene">${art}${mock ? '' : `<figcaption>${sceneNote}</figcaption>`}</figure>` : '';
  const review = mock ? `${q.scene ? `\n    <p class="scene-note">${sceneNote}</p>` : ''}${transcript}` : '';
  // Mức của câu cho bảng kết quả theo mức (SPEC-17): nhãn riêng của câu, không có thì level ngân hàng (bankLevel).
  const lv = q.level || q.bankLevel;
  const level = q.level ? `<p class="q-level">Độ khó ước lượng: <b>${esc(q.level)}</b> (BJT-Learn gán, không phải dữ liệu của kỳ thi)</p>` : '';
  const passage = q.passage
    ? `<div class="passage" lang="ja">${q.passage.title ? `<p class="passage-title">${ruby(q.passage.title)}</p>` : ''}${q.passage.lines.map((l) => `<p>${ruby(l)}</p>`).join('')}</div>`
    : '';
  const options = q.options.map((o, i) => `<li><button type="button" class="opt" data-i="${i}"><span class="num">${NUM[i]}</span> <span lang="ja">${ruby(o)}</span></button></li>`).join('');
  const explain = q.explanation.options.map((e, i) => `<li class="${i === q.answer ? 'is-right' : ''}"><b>${NUM[i]}</b> ${esc(e)}</li>`).join('');

  return `<article class="q-card" id="${esc(q.id)}" data-id="${esc(q.id)}" data-answer="${q.answer}" data-part="${q.part}" data-type="${esc(q.type)}"${lv ? ` data-level="${esc(lv)}"` : ''} data-mode="${mode}"${listenOnly ? ' data-listen-only' : ''}>
  <header class="q-head"><span class="q-no">Câu ${index}${total ? ` / ${total} toàn bài` : ''}</span> <span class="badge">${esc(PART_LABEL[q.part])}</span> <span class="badge soft">${esc(q.type)} · ${esc(names[q.type] || '')}</span></header>
  ${scene}${join([audio, q.document ? documentBlock(q.document) : '', passage])}
  <p class="stem" lang="ja">${ruby(q.stem)}</p>
  <ol class="options">${options}</ol>
  <p class="feedback"${mode === 'mock' ? '' : ' role="status" aria-live="polite"'}></p>
  <details class="answer">
    <summary>Đáp án &amp; giải thích</summary>${review}
    <p><b>Đáp án đúng: ${NUM[q.answer]}</b> <span lang="ja">${ruby(q.options[q.answer])}</span></p>
    <p>${esc(q.explanation.correct)}</p>
    <ul class="explain">${explain}</ul>${level}
  </details>
</article>`;
}

export function vocabList(vocab) {
  return `<div class="vocab-grid">${vocab.map((v) => `<div class="vocab" id="${esc(v.id)}">
    <p class="vocab-word" lang="ja">${esc(v.word)}</p>
    <p class="vocab-reading" lang="ja">${esc(v.reading)}</p>
    <p class="vocab-meaning">${esc(v.meaning)}</p>
    <p class="vocab-ex"><span lang="ja">${ruby(v.example.ja)}</span><br><span class="vi">${esc(v.example.vi)}</span></p>
  </div>`).join('')}</div>`;
}

/** FAQ; câu có `chart: "levels"` kèm biểu đồ thang điểm (chữ trả lời giữ nguyên để khớp JSON-LD). */
export function faqSection(items, { heading = 'Câu hỏi thường gặp', ctx, collapsible = false, cls = '', more = '', intro = '', num = '' } = {}) {
  const charts = { levels: scoreScale, structure: structureDonuts, review: reviewCards };
  const extra = (f) => (ctx && charts[f.chart] ? charts[f.chart](ctx) : '');
  // collapsible (trang chủ, v16): câu hỏi thu gọn, mở ra thấy câu trả lời + biểu đồ; chữ giữ nguyên để khớp JSON-LD FAQPage.
  const item = (f, i) => (collapsible
    ? `<details class="faq-item"${i === 0 ? ' open' : ''}><summary><span class="faq-q" role="heading" aria-level="3">${esc(f.q)}</span></summary><p>${esc(f.a)}</p>${extra(f)}</details>`
    : `<div class="faq-item"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>${extra(f)}</div>`);
  return `<section id="faq" class="faq${cls ? ` ${cls}` : ''}" aria-labelledby="faq-h">${intro ? `<div class="faq-wrap faq-cols"><div class="faq-intro">${intro}<h2 id="faq-h">${esc(heading)}</h2>${more}</div><div class="faq-list">${items.map(item).join('')}</div></div>` : `<div class="faq-wrap"><h2 id="faq-h">${num ? `<span class="sec-no" aria-hidden="true">${num}</span> ` : ''}${esc(heading)}</h2>${items.map(item).join('')}${more}</div>`}</section>`;
}

const J5_COLOR = '#6b7280';

/** Màu 3 phần thi (tím, hồng anh đào, vàng hổ phách) — dùng chung cho biểu đồ tròn. */
export const PART_COLORS = Object.freeze({ 1: '#6d28d9', 2: '#db2777', 3: '#d97706' });

/** Một biểu đồ tròn (donut) bằng conic-gradient: values [{part, value}], nhãn giữa. */
function donut(values, center, unit, title) {
  const total = values.reduce((n, v) => n + v.value, 0);
  let acc = 0;
  const stops = values.map((v) => {
    const from = acc / total * 100;
    acc += v.value;
    return `${PART_COLORS[v.part]} ${+from.toFixed(3)}% ${+(acc / total * 100).toFixed(3)}%`;
  }).join(', ');
  const label = `${title}: ${values.map((v) => `phần ${v.part} ${v.value} ${unit} (${Math.round(v.value / total * 100)}%)`).join(', ')}.`;
  return `<figure class="donut" role="img" aria-label="${esc(label)}"><span class="donut-ring" style="background:conic-gradient(${stops})" aria-hidden="true">`
    + `<span class="donut-hole"><b>${esc(center)}</b><span>${esc(unit === 'câu' ? 'câu hỏi' : 'phút làm bài')}</span></span></span>`
    + `<figcaption>${esc(title)}</figcaption></figure>`;
}

/** Cấu trúc đề bằng 2 biểu đồ tròn: số câu và thời gian từng phần (số liệu facts.structure). */
export function structureDonuts(ctx) {
  const { parts, total } = ctx.facts.structure;
  const minutes = parts.reduce((n, p) => n + p.minutes, 0);
  const legend = parts.map((p) => `<li style="--c:${PART_COLORS[p.part]}"><span class="dot" aria-hidden="true"></span><b>Phần ${p.part}</b> ${esc(p.vi)}`
    + ` <span class="legend-num">${p.count} câu · ${esc(p.time)}</span></li>`).join('');
  return `<div class="structure-chart">${donut(parts.map((p) => ({ part: p.part, value: p.count })), String(total), 'câu', 'Số câu mỗi phần')}`
    + `${donut(parts.map((p) => ({ part: p.part, value: p.minutes })), `~${minutes}`, 'phút', 'Thời gian mỗi phần')}`
    + `<ul class="chart-legend">${legend}</ul></div>`;
}

/** Thẻ con mỗi phần thi: được / không được quay lại sửa đáp án (màu + icon + chữ, không chỉ dựa vào màu). */
export function reviewCards(ctx) {
  const cards = ctx.facts.structure.parts.map((p) => {
    const ok = p.canReturn;
    return `<li class="review-card ${ok ? 'can' : 'cannot'}">`
      + `<span class="review-head"><b>Phần ${p.part}</b><span lang="ja">${esc(p.ja.replace(/^第\d部\s*/, ''))}</span></span>`
      + `<span class="review-title">${esc(p.vi)}</span>`
      + `<span class="review-badge">${icon(ok ? 'check' : 'lock')}${ok ? 'Quay lại được' : 'Không quay lại được'}</span>`
      + `<span class="review-note">${esc(p.returnNote)}</span></li>`;
  }).join('');
  return `<ul class="review-cards">${cards}</ul>`
    + `<p class="review-legend"><span class="can">Xanh</span>: được xem lại và sửa đáp án trong thời gian của phần. <span class="cannot">Đỏ</span>: làm lần lượt theo âm thanh, đã qua là không sửa được.</p>`;
}

/** Mục 01 trang chủ (SPEC-16): dải level J5 đến J1+, mốc đặt đúng min/800; J4…J1+ liên kết tới trang level, J5 là chữ. */
export function levelTrack(ctx) {
  const { facts, levels, urls } = ctx;
  const byFact = Object.fromEntries(levels.map((l) => [l.factLevel, l]));
  const scale = [...facts.levels.items].sort((a, b) => a.min - b.min);
  const pct = (n) => `${+(n / SCORE_MAX * 100).toFixed(3)}%`;
  const color = (l) => esc(byFact[l.id]?.color || J5_COLOR);
  const range = (l, i) => (i === 0 || l.max >= SCORE_MAX ? `${l.min}–${l.max}` : `${l.min}+`);
  const items = scale.map((l, i) => {
    const lv = byFact[l.id];
    const inner = `<b>${esc(l.id)}</b><span>${range(l, i)}</span>`;
    return `<li style="left:${pct(l.min)};--c:${color(l)}">${lv
      ? `<a href="${urls.path(`${lv.id}/`)}" aria-label="Luyện ${esc(l.id)} (${l.min}–${l.max} điểm)">${inner}</a>`
      : `<span class="lv-pt">${inner}</span>`}</li>`;
  }).join('');
  const grad = `linear-gradient(90deg, ${scale.map((l) => `${color(l)} ${pct(l.min)}`).join(', ')})`;
  return `<div class="lv-wrap"><p class="lv-top"><span>Thang điểm 0–${SCORE_MAX} · ${scale.length} level</span><b>Mục tiêu cao nhất: ${esc(scale.at(-1).id)}</b></p>
  <ol class="lv-track" style="--g:${grad}">${items}</ol>
  <p class="lv-note">Level trên trang là mức mục tiêu để luyện, không phải điểm ước lượng. Điểm BJT tính theo IRT nên không phải số câu đúng.</p></div>`;
}

/** Thẻ "Cấu trúc đề thi BJT" (SPEC-16 AC-16-4): mọi số lấy từ facts.structure. */
export function structureCard(ctx) {
  const { facts, urls } = ctx;
  const s = facts.structure;
  const parts = s.parts;
  const sum = parts.reduce((n, p) => n + p.minutes, 0);
  const back = parts.filter((p) => p.canReturn).map((p) => p.part).join(', ');
  return `<article class="home-card"><p class="hc-kicker">BJT là gì?</p>
  <h3>Cấu trúc đề thi BJT <span class="hc-meta">${s.total} câu · ${parts.length} phần · khoảng ${sum} phút</span></h3>
  <ul class="part-tiles">${parts.map((p) => `<li style="--c:${PART_COLORS[p.part]}"><b lang="ja">${esc(p.ja)}</b><span>${esc(p.vi)}</span><small>${p.count} câu · ${esc(p.time)}</small></li>`).join('')}</ul>
  <p class="hc-foot">Thang điểm 0–${SCORE_MAX}, không có đậu/rớt · chỉ phần ${back} được quay lại sửa · <a href="${urls.path('bjt-la-gi/')}">BJT là gì ${chev()}</a></p></article>`;
}

/** Thẻ "Chiến lược" (SPEC-16 AC-16-5): chip là tiêu đề hướng dẫn chính thức trong facts.strategy. */
export function strategyCard(ctx) {
  const { facts, urls } = ctx;
  return `<article class="home-card"><p class="hc-kicker">Chiến lược đạt điểm cao</p>
  <h3>Phân bổ thời gian và mẹo theo từng phần</h3>
  <ul class="chips">${facts.strategy.official.map((r) => `<li>${esc(r.title)}</li>`).join('')}</ul>
  <p class="hc-foot"><a href="${urls.path('chien-luoc/')}">Chiến lược làm bài ${chev()}</a></p></article>`;
}

export const SCORE_MAX = 800;

/**
 * Biểu đồ thang điểm BJT 0–800: mỗi level một hàng, thanh đặt đúng khoảng điểm (HTML/CSS, không JS).
 * Hàng trên cùng là level cao nhất; màu theo level của trang, J5 màu xám.
 */
export function scoreScale(ctx) {
  const { facts, levels } = ctx;
  const color = Object.fromEntries(levels.map((l) => [l.factLevel, l.color]));
  const pct = (n) => `${+(n / SCORE_MAX * 100).toFixed(3)}%`;
  const rows = facts.levels.items.map((l) => {
    const end = l.max >= SCORE_MAX ? SCORE_MAX : l.max + 1;
    return `<li class="scale-row" style="--c:${esc(color[l.id] || J5_COLOR)}">`
      + `<span class="scale-label"><b>${esc(l.id)}</b> <span>${l.min}–${l.max}</span></span>`
      + `<span class="scale-track"><span class="scale-bar" style="left:${pct(l.min)};width:${pct(end - l.min)}" data-min="${l.min}" data-max="${l.max}"></span></span></li>`;
  }).join('');
  const ticks = [0, 200, 400, 600, 800].map((t) => `<span style="left:${pct(t)}">${t}</span>`).join('');
  const label = `Thang điểm BJT 0–800: ${facts.levels.items.map((l) => `${l.id} từ ${l.min} đến ${l.max}`).join(', ')}.`;
  return `<figure class="score-scale" role="img" aria-label="${esc(label)}"><ol class="scale-rows" aria-hidden="true">${rows}</ol>`
    + `<div class="scale-axis" aria-hidden="true"><span class="scale-label"></span><span class="scale-ticks">${ticks}</span></div></figure>`;
}

/** Nhãn chặng học của BJT-Learn (v16; không phải tên chính thức của kỳ thi). */
export const LEVEL_STAGE = Object.freeze({ j4: 'Nhập môn', j3: 'Cơ bản', j2: 'Trung cấp', j1: 'Nâng cao', 'j1-plus': 'Tinh thông' });

/** Mũi tên chevron vẽ bằng CSS (không ảnh, không ký tự biểu tượng). */
export const chev = (dir = 'right') => `<span class="chev chev-${dir}" aria-hidden="true"></span>`;

export function levelCards(ctx) {
  const { levels, facts, urls } = ctx;
  const byId = Object.fromEntries(facts.levels.items.map((l) => [l.id, l]));
  const strip = `<ol class="stage-strip" style="--g:linear-gradient(90deg, ${levels.map((l) => esc(l.color)).join(', ')})" aria-hidden="true">${levels.map((l, i) => `<li style="--c:${esc(l.color)}">Chặng ${i + 1}</li>`).join('')}</ol>`;
  return `${strip}<div class="level-grid">${levels.map((l) => {
    const f = byId[l.factLevel];
    return `<a class="level-card" style="--c:${esc(l.color)}" href="${urls.path(`${l.id}/`)}" data-level="${esc(l.id)}">
      <span class="level-art">${levelIcon(l.id, 64)}</span>
      <span class="level-stage">${esc(LEVEL_STAGE[l.id])}</span>
      <span class="level-name">${esc(l.name)}</span>
      <span class="level-score">${f.min}–${f.max} điểm</span>
      <span class="level-line">${esc(l.cardLine)}</span>
      <span class="level-tags"><span>${l.questions.length} câu hỏi</span> <span>${l.vocab.length} từ vựng</span></span>
      <span class="level-bar" aria-hidden="true"><span data-bar-level="${esc(l.id)}"></span></span>
      <span class="level-foot"><span class="level-progress" data-progress-level="${esc(l.id)}">Chưa làm bài</span><span class="level-go"><span class="go-t">Luyện ngay</span> ${chev()}</span></span>
    </a>`;
  }).join('')}</div>`;
}

export function scoreTable(facts) {
  return `<div class="table-scroll"><table class="score-table"><caption>Bảng điểm và level BJT</caption><thead><tr><th scope="col">Level</th><th scope="col">Điểm</th><th scope="col">Năng lực (diễn giải)</th></tr></thead><tbody>${facts.levels.items.map((l) => `<tr><th scope="row">${esc(l.id)}</th><td>${l.min}–${l.max}</td><td>${esc(l.ability)}</td></tr>`).join('')}</tbody></table></div>`;
}
