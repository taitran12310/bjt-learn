// Nội dung từng trang (phần <main>, và banner của trang chủ); khung chung ở layout.mjs.
import { esc } from '../html.mjs';
import { sourceNote } from './layout.mjs';
import { chev, levelTrack, structureCard, strategyCard, levelCards, PART_COLORS, levelIcon, LEVEL_STAGE, scoreTable, scoreScale, structureDonuts, faqSection, questionCard, vocabList, typeNames, assetImg } from './components.mjs';
import { icon } from '../../assets/js/icons.mjs';
import { starRow } from '../../assets/js/stars.mjs';
import { HERO_PATH } from '../art.mjs';
import { HISTORY_KEY, HISTORY_MAX } from '../../assets/js/core.mjs';
import { buildRealExam, secondsPerQuestion, partSeconds } from '../exam.mjs';

const levelFactOf = (facts, level) => facts.levels.items.find((l) => l.id === level.factLevel);
const minutes = (sec) => Math.round(sec / 60);
const fmtMin = (n) => String(n).replace('.', ',');

function structureTable(facts) {
  const s = facts.structure;
  const rows = s.parts.flatMap((p) => p.types.map((t, i) => `<tr>${i === 0 ? `<th scope="rowgroup" rowspan="${p.types.length}">${esc(p.ja)}<br><span class="vi">${esc(p.vi)} · ${p.count} câu · ${esc(p.time)}</span></th>` : ''}<td lang="ja">${esc(t.ja)}</td><td>${esc(t.vi)}</td><td>${t.count}</td><td>${esc(t.desc)}</td></tr>`));
  return `<div class="table-scroll"><table class="structure"><caption>Cấu trúc đề BJT: ${s.total} câu</caption><thead><tr><th scope="col">Phần</th><th scope="col">Dạng câu</th><th scope="col">Tiếng Việt</th><th scope="col">Số câu</th><th scope="col">Nội dung</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

/* ---------------- trang chủ ---------------- */

export const HOME_INTRO = 'Ôn luyện Kỳ thi Năng lực Tiếng Nhật Thương mại (BJT) theo từng level, từ J4 đến J1+. Miễn phí, không cần đăng ký, kết quả lưu ngay trên máy bạn.';

/** Điểm nổi bật dưới nút banner (v16); dấu tích vẽ bằng CSS. */
export const HERO_POINTS = Object.freeze(['Câu hỏi tự soạn, 2 lượt kiểm định AI', 'Giải thích bằng tiếng Việt', 'Có furigana']);

/** Banner trang chủ (AC-1-28, v16): ảnh nền tự tạo, chữ và nút là HTML phủ lên ảnh. */
export function homeHero(ctx) {
  const { urls } = ctx;
  return `<section id="top" class="hero-banner" aria-labelledby="hero-h">
  ${assetImg(ctx, HERO_PATH, { cls: 'hero-bg', lazy: false, priority: true })}
  <div class="hero-shade" aria-hidden="true"></div>
  <div class="wrap hero-inner">
    <p class="hero-kicker">Tiếng Nhật thương mại · J4 đến J1+</p>
    <h1 id="hero-h" class="hero-title">Luyện thi BJT</h1>
    <p class="lead answer">${esc(HOME_INTRO)}</p>
    <p class="hero-actions"><a class="btn light" href="#levels">Bắt đầu luyện ${chev()}</a><a class="btn ghost" href="${urls.path('thi-thu/')}">${icon('clock')} Thi thử tính giờ</a></p>
    <ul class="hero-points">${HERO_POINTS.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  </div>
</section>`;
}

/** Các mục trang chủ theo thứ tự ảnh mẫu (SPEC-16 AC-16-2): id, nhãn cho dải chấm điều hướng. */
export const HOME_SECTIONS = Object.freeze([
  ['top', 'Đầu trang'], ['about', 'BJT là gì và chiến lược'], ['mock', 'Đề thi thử'], ['levels', 'Luyện theo level'], ['faq', 'Câu hỏi thường gặp'],
]);
/** Tiêu đề mục đánh số "01." (SPEC-16): số chỉ trang trí, CSS in hoa chữ. */
const secTitle = (id, n, title) => `<h2 id="${id}-h"><span class="sec-no" aria-hidden="true">0${n}.</span> ${title}</h2>`;

/** Nguồn thu gọn: một dòng "Nguồn", mở ra đủ liên kết và ngày đối chiếu (v16). */
const sourceMore = (facts, keys, checked) => `<details class="src-more"><summary>Nguồn</summary>${sourceNote(facts, keys, checked)}</details>`;

/** Số bộ đề hiện ở trang chủ (v17, AC-1-35): 3 bộ đầu; danh sách đủ ở /thi-thu/. */
export const HOME_SET_COUNT = 3;

/** Thẻ bộ đề trang chủ: bộ đã phát hành có nút vào bộ; bộ chưa phát hành ghi "Sắp phát hành", không liên kết (SPEC-5 AC-5-5). */
function homeSetCard(ctx, n, released) {
  const { facts, urls } = ctx;
  const parts = facts.structure.parts;
  const name = `Đề ${n}`;
  const bar = `<span class="set-bar" aria-hidden="true">${parts.map((p) => `<span style="flex:${p.count};--c:${PART_COLORS[p.part]}"></span>`).join('')}</span>`;
  const meta = `<span class="set-meta">${facts.structure.total} câu · ${parts.map((p) => p.minutes).join(' + ')} phút</span>`;
  const act = released
    ? `<a class="btn ${n === 1 ? 'light' : 'ghost'}" href="${urls.path(`thi-thu/${released.id}/`)}">Bắt đầu ${esc(name)}</a>`
    : '<span class="set-soon">Sắp phát hành</span>';
  const types = parts.reduce((n, p) => n + p.types.length, 0);
  const tags = `<span class="set-tags"><span>${types} dạng câu</span><span>Có giải thích</span></span>`;
  return `<li class="set-tile${released ? '' : ' is-soon'}"><b class="set-name">${esc(name)}</b>${bar}${meta}${tags}${act}</li>`;
}

export function homeMain(ctx, { sets = [] } = {}) {
  const { site, facts, urls, levels } = ctx;
  const dots = HOME_SECTIONS.map(([id, label]) => `<a href="#${id}" aria-label="${esc(label)}" data-tip="${esc(label)}"></a>`).join('');
  const nLevels = facts.levels.items.length;
  const lo = facts.levels.items.at(-1).id;
  const hi = facts.levels.items[0].id;
  const byId = Object.fromEntries(sets.map((st) => [st.id, st]));
  const setCards = Array.from({ length: HOME_SET_COUNT }, (_, i) => homeSetCard(ctx, i + 1, byId[`de-${i + 1}`])).join('');
  return `<section id="about" class="home-sec band" aria-labelledby="about-h">
  ${secTitle('about', 1, 'BJT là gì &amp; chiến lược ôn luyện')}
  <p class="sec-lead">Hiểu cấu trúc bài thi, thang điểm ${nLevels} level ${esc(lo)}–${esc(hi)} và lộ trình luyện từ J4 đến J1+.</p>
  ${levelTrack(ctx)}
  <div class="home-cards">${structureCard(ctx)}${strategyCard(ctx)}</div>
  ${sourceMore(facts, [...facts.overview.src, ...facts.structure.src, ...facts.rules[1].src, ...facts.levels.src], facts.structure.checked)}
</section>
<section id="mock" class="home-sec mock-sec" aria-labelledby="mock-h" data-home>
  <div class="sec-head row">
    <div>${secTitle('mock', 2, 'Đề thi thử chuẩn format BJT')}
    <p class="sec-lead">Mỗi bộ đề ${facts.structure.total} câu theo đúng cấu trúc kỳ thi, mỗi phần một đồng hồ. Phần nghe đi tuần tự, phần đọc quay lại sửa được. Nộp bài xem ngay kết quả theo từng phần và dạng câu.</p></div>
    <p class="streak" data-streak hidden>${icon('flame')} <span data-streak-text></span></p>
  </div>
  <div class="info-strip"><p class="ok-line">Không cần đăng nhập · Lưu kết quả trên trình duyệt này (<a href="${urls.path('lich-su/')}">Xem lịch sử</a>)</p>
    <p class="audio-check" hidden>Kiểm tra âm thanh: <span data-audio-status aria-live="polite">chưa kiểm tra</span> <button type="button" class="btn small" data-audio-check>Nghe thử</button></p></div>
  <ul class="set-grid">${setCards}<li class="set-tile set-quick"><b class="set-name">Thi nhanh</b><span class="set-meta">Ít thời gian? Làm một đề rút gọn trộn câu từ mọi phần, có đồng hồ và kết quả theo từng phần.</span><a class="btn" href="${urls.path('thi-thu/')}#m-quick">Chọn thi nhanh</a></li></ul>${sets.length ? `
  <p class="link-row"><a href="${urls.path('thi-thu/')}">Xem tất cả ${sets.length} bộ đề ${chev()}</a></p>` : ''}
  <div class="recent" data-recent hidden><p class="recent-h"><b>Lịch sử thi thử trên trình duyệt này</b><a href="${urls.path('lich-su/')}">Xem chi tiết</a></p><ol class="recent-list" data-recent-list></ol></div>
</section>
<section id="levels" class="home-sec levels-section band" aria-labelledby="levels-h">
  ${secTitle('levels', 3, 'Luyện theo level')}
  <p class="sec-lead">Mỗi level là một chặng học, từ cuốn sổ tay nhập môn đến cuốn sách tinh thông. Chọn mức điểm bạn muốn đạt, rồi luyện từng dạng câu.</p>
  ${levelCards(ctx)}
  ${sourceMore(facts, facts.levels.src, facts.levels.checked)}
</section>
${faqSection(facts.faq.slice(0, 4), { ctx, collapsible: true, cls: 'home-sec', num: '04.', more: `<p class="faq-more"><a class="btn" href="${urls.path('bjt-la-gi/')}#faq">Xem tất cả câu hỏi ${chev()}</a></p>` })}
<nav class="sec-dots" aria-label="Các mục trang chủ">${dots}</nav>`;
}

/* ---------------- BJT là gì, chiến lược ---------------- */

export function aboutMain(ctx) {
  const { facts } = ctx;
  const list = (rows) => `<ul class="facts-list">${rows.map((r) => `<li>${esc(r.text)} ${sourceNote(facts, r.src, r.checked)}</li>`).join('')}</ul>`;
  return `<h1>BJT là gì? Cấu trúc đề, thang điểm và lệ phí</h1>
<p class="lead answer">${esc(facts.overview.text)} ${esc(facts.organizer.text)}</p>
${sourceNote(facts, [...facts.overview.src, ...facts.organizer.src], facts.overview.checked)}
<section aria-labelledby="st-h"><h2 id="st-h">Cấu trúc đề</h2>
<p>${facts.structure.total} câu. ${esc(facts.structure.duration)} ${esc(facts.structure.choices)}</p>
${structureDonuts(ctx)}
${structureTable(facts)}
${sourceNote(facts, facts.structure.src, facts.structure.checked)}</section>
<section aria-labelledby="lv-h"><h2 id="lv-h">Thang điểm và level</h2>
<p>${esc(facts.levels.note)}</p>
${scoreScale(ctx)}
${scoreTable(facts)}
${sourceNote(facts, facts.levels.src, facts.levels.checked)}</section>
<section aria-labelledby="ru-h"><h2 id="ru-h">Quy định khi thi</h2>${list(facts.rules)}</section>
<section aria-labelledby="fe-h"><h2 id="fe-h">Lệ phí</h2>${list(facts.fees)}
<p class="note">Lệ phí có thể thay đổi; hãy xem trang chính thức trước khi đăng ký.</p></section>
<section aria-labelledby="im-h"><h2 id="im-h">Dùng điểm BJT cho thủ tục lưu trú tại Nhật</h2>
<div class="table-scroll"><table><thead><tr><th scope="col">Điểm</th><th scope="col">Dùng cho</th><th scope="col">Nguồn</th></tr></thead><tbody>${facts.immigration.items.map((r) => `<tr><td>${esc(r.score)}</td><td>${esc(r.use)}</td><td>${sourceNote(facts, r.src)}</td></tr>`).join('')}</tbody></table></div>
<p class="note warn">${icon('warning')} ${esc(facts.immigration.note)}</p></section>
<section aria-labelledby="jl-h"><h2 id="jl-h">BJT và JLPT</h2><p>${esc(facts.jlpt.text)}</p>${sourceNote(facts, facts.jlpt.src, facts.jlpt.checked)}</section>
<section aria-labelledby="ma-h"><h2 id="ma-h">Tài liệu chính thức</h2><p>${esc(facts.materials.text)}</p>${sourceNote(facts, facts.materials.src, facts.materials.checked)}</section>
${faqSection(facts.faq, { ctx })}`;
}

export function strategyMain(ctx) {
  const { facts, urls } = ctx;
  const st = facts.strategy;
  const cards = (rows) => `<div class="tip-grid">${rows.map((r) => `<div class="tip"><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p>${sourceNote(facts, r.src, r.checked)}</div>`).join('')}</div>`;
  return `<h1>Chiến lược làm bài BJT: phân bổ thời gian và tối ưu điểm</h1>
<p class="lead answer">Phần nghe (1 và 2) chạy theo âm thanh và không quay lại được, nên hãy đọc trước câu hỏi và tài liệu trong khoảng trống giữa các câu. Phần đọc có 30 câu trong 30 phút và được quay lại sửa, nên làm lượt đầu thật nhanh, đánh dấu câu khó rồi quay lại.</p>
<section aria-labelledby="of-h"><h2 id="of-h">Theo hướng dẫn chính thức</h2>${cards(st.official)}
<div class="tip infer"><h3>Suy luận của BJT-Learn</h3><p>${esc(st.inference.text)}</p>${sourceNote(facts, st.inference.src, st.inference.checked)}</div></section>
<section aria-labelledby="ex-h"><h2 id="ex-h">Kinh nghiệm của thí sinh</h2>
<p class="note">Đây là chia sẻ cá nhân, chỉ để tham khảo, không phải quy định hay cam kết kết quả.</p>${cards(st.experience)}</section>
<section aria-labelledby="mi-h"><h2 id="mi-h">Lỗi thường gặp</h2>
<ul class="facts-list">${st.mistakes.map((m) => `<li>${esc(m.text)} ${sourceNote(facts, m.src, m.checked)}</li>`).join('')}</ul></section>
<p><a class="btn primary" href="${urls.path('thi-thu/')}">Thử áp dụng trong bài thi thử ${chev()}</a></p>`;
}

/* ---------------- trang level ---------------- */

export function levelMain(ctx, level) {
  const { facts, levels, urls } = ctx;
  const f = levelFactOf(facts, level);
  const names = typeNames(facts);
  const i = levels.indexOf(level);
  const prev = levels[i - 1];
  const next = levels[i + 1];
  return `<section class="level-hero" style="--c:${esc(level.color)}">
  <div class="level-hero-art">${levelIcon(level.id, 160, 'level-hero-icon')}</div>
  <div>
    <p class="eyebrow"><span class="stage-pill">${esc(LEVEL_STAGE[level.id])}</span> ${esc(level.name)} · ${f.min}–${f.max} điểm</p>
    <h1>${esc(level.title)}</h1>
    <p class="lead answer">${esc(level.intro)}</p>
    <p class="link-row"><a class="btn" href="#vo-h">Từ vựng (${level.vocab.length} từ)</a> <a class="btn" href="#qz-h">Luyện tập (${level.questions.length} câu)</a></p>
    <p class="note">Theo bảng level chính thức: ${esc(f.ability)} Level ở đây là <b>mức mục tiêu</b>: BJT dùng chung một đề cho mọi thí sinh rồi xếp level theo điểm, nên các câu dưới đây là bài luyện tự soạn theo độ khó gợi ý cho level này, không phải đề riêng của level.</p>
    ${sourceNote(facts, facts.levels.src, facts.levels.checked)}
  </div>
</section>
<section aria-labelledby="fo-h"><h2 id="fo-h">Trọng tâm cần học</h2><ul class="focus">${level.focus.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
<section aria-labelledby="vo-h"><h2 id="vo-h">Từ vựng (${level.vocab.length} từ)</h2>${vocabList(level.vocab)}</section>
<section aria-labelledby="qz-h" class="quiz" data-level="${esc(level.id)}" data-total="${level.questions.length}">
  <h2 id="qz-h">Luyện tập (${level.questions.length} câu, đủ 9 dạng)</h2>
  <p>Chọn đáp án để xem đúng/sai ngay. Câu có nút ${icon('listen')} <b>Nghe</b> đọc bằng giọng máy của trình duyệt; nếu máy không có giọng tiếng Nhật, hãy mở "Xem lời thoại".</p>
  <div class="score-bar" role="status" aria-live="polite"><span>Đã làm <span data-answered>0</span>/${level.questions.length} · Đúng <span data-score>0</span></span> <span data-stars>${starRow(0)}</span></div>
  ${level.questions.map((q, n) => questionCard(ctx, q, { index: n + 1, names })).join('\n')}
  <div class="quiz-done" data-done hidden>
    <div class="praise" aria-hidden="true">${icon('trophy', { cls: 'praise-icon' })}</div>
    <div class="done-body"><div data-done-body></div>
    <p class="link-row"><button type="button" class="btn" data-wrong hidden>Xem câu sai</button> <button type="button" class="btn" data-reset>Làm lại từ đầu</button> <a class="btn primary" href="${urls.path(next ? `${next.id}/` : 'thi-thu/')}">${next ? `Luyện tiếp ${esc(next.name)}` : 'Làm bài thi thử'} ${chev()}</a></p></div>
  </div>
  <p><button type="button" class="btn" data-reset>Làm lại từ đầu</button></p>
</section>
<nav class="pager" aria-label="Level khác">${prev ? `<a class="btn" href="${urls.path(`${prev.id}/`)}">${chev('left')} ${esc(prev.name)}</a>` : '<span></span>'}${next ? `<a class="btn" href="${urls.path(`${next.id}/`)}">${esc(next.name)} ${chev()}</a>` : ''}</nav>`;
}

/* ---------------- thi thử ---------------- */

/** Hai bộ đề: Thi nhanh (mock.json) và Thi giờ thật (toàn bộ ngân hàng, AC-1-22). */
export function mockPlans(ctx, quickParts) {
  const bank = ctx.levels.flatMap((l) => l.questions.map((q) => ({ id: q.id, part: q.part, type: q.type, level: l.id })));
  const quick = quickParts.map((p) => ({
    part: p.part,
    ids: p.questions.map((q) => q.id),
    seconds: p.part === 3 ? p.questions.length * 60 : 0,
  }));
  return { quick, real: buildRealExam(bank) };
}

/** Kế hoạch thi của một bộ đề (SPEC-5): 3 phần theo thứ tự trong file, đồng hồ theo tỉ lệ đề thật (25/25/30 câu thành 45/30/30 phút). */
export function setPlan(set) {
  return [1, 2, 3]
    .map((part) => {
      const ids = set.questions.filter((q) => q.part === part).map((q) => q.id);
      return { part, ids, seconds: partSeconds(part, ids.length) };
    })
    .filter((p) => p.ids.length);
}

const planCount = (plan) => plan.reduce((n, p) => n + p.ids.length, 0);
const planMinutes = (plan) => minutes(plan.reduce((n, p) => n + p.seconds, 0));

function mockRules(urls) {
  return `<ul class="facts-list rules">
      <li>Phần 1 và 2: làm lần lượt, <b>không quay lại</b> câu trước. Có thể bỏ qua câu.</li>
      <li>Phần 3: được quay lại sửa trước khi nộp.</li>
      <li>Câu nghe tự phát khi hiện câu; bấm ${icon('listen')} Nghe để nghe lại. Câu dẫn của một dạng chỉ đọc ở lần nghe đầu. Phần 1 chỉ nghe: chữ câu hỏi và lựa chọn hiện sau khi nộp. Lời thoại xem trong phần đáp án sau khi nộp bài.</li>
      <li>Phím tắt: mũi tên phải sang câu tiếp, mũi tên trái về câu trước (phần 3), phím 1–4 chọn đáp án.</li>
      <li>Có nút nộp bài sớm (hỏi xác nhận). Kết quả là số câu đúng, <b>không phải điểm BJT</b> (điểm thật tính theo IRT trên 80 câu).</li>
      <li>Mỗi lần thi xong được lưu ở <a href="${urls.path('lich-su/')}">Lịch sử</a> trên máy bạn (tối đa ${HISTORY_MAX} lần gần nhất).</li>
    </ul>`;
}

/** Câu dẫn chung của dạng (SPEC-14 AC-14-5): mọi câu của dạng (≥ 2 câu) mở đầu bằng cùng một lời ナレーター. */
export function typeIntros(qs) {
  const by = {};
  for (const q of qs) (by[q.type] ??= []).push(q.audio?.[0]);
  const out = {};
  for (const [t, a] of Object.entries(by)) if (a.length > 1 && a.every((x) => x?.speaker === 'ナレーター' && x.text === a[0].text)) out[t] = a[0].text;
  return out;
}

/** Khung máy thi thử dùng chung cho /thi-thu/ và trang bộ đề: màn bắt đầu, thanh trạng thái, các câu, điều hướng, kết quả. */
function mockShell(ctx, { attrs, start, sectionsPlan, byId, resultNote }) {
  const { urls, facts } = ctx;
  const names = typeNames(facts);
  const intros = typeIntros(sectionsPlan.flatMap((p) => p.ids.map((id) => byId.get(id))));
  let index = 0;
  // số của toàn bài (SPEC-20 AC-20-11); trang có cả hai chế độ thì tổng không cố định nên không ghi
  const total = attrs.quick.length && attrs.real.length ? 0 : planCount(sectionsPlan);
  const sections = sectionsPlan.map((p) => `<section class="mock-part" data-part="${p.part}" aria-label="Phần ${p.part}">
  <h3>Phần ${p.part}</h3>
  ${p.ids.map((id) => questionCard(ctx, byId.get(id), { index: ++index, total, names, mode: 'mock', intro: intros[byId.get(id).type] })).join('\n')}
</section>`).join('\n');
  const data = Object.entries(attrs).map(([k, v]) => ` data-${k}="${esc(typeof v === 'string' ? v : JSON.stringify(v))}"`).join('');
  return `<div class="mock" data-mock${data}>
  <div class="mock-start">
${start}
  </div>
  <div class="mock-bar" data-bar hidden>
    <span class="mock-progress" data-progress role="status" aria-live="polite"></span>
    <span class="mock-ticks" data-ticks aria-hidden="true"></span>
    <span class="mock-timer" data-timer role="timer" aria-live="off"></span>
    <button type="button" class="btn small" data-submit>${icon('send')} Nộp bài</button>
  </div>
  <section class="mock-result" data-result hidden aria-labelledby="res-h">
    <h2 id="res-h" tabindex="-1">${icon('trophy')} Kết quả thi thử</h2>
    <div data-result-body></div>
    <p class="note">${resultNote} Xem lại đáp án từng câu ở bên dưới.</p>
    <p class="link-row"><button type="button" class="btn" data-restart>Làm lại</button> <a class="btn" href="${urls.path('lich-su/')}">${icon('history')} Xem lịch sử</a></p>
    <div class="mock-review" data-review></div>
  </section>
  <div class="mock-parts">
${sections}
  </div>
  <details class="q-list" data-list hidden><summary></summary><div></div></details>
  <div class="mock-nav" data-nav hidden>
    <span class="mock-noback" data-noback></span>
    <button type="button" class="btn" data-prev>${chev('left')} Câu trước</button>
    <button type="button" class="btn primary" data-next>Câu tiếp ${chev()}</button>
  </div>
</div>`;
}

/** Lọc bộ đề trên /thi-thu/ (SPEC-7 AC-7-5): sets.mjs hiện nhóm nút và ẩn thẻ theo lịch sử; không JS thì không có. */
const SET_FILTER = `<p class="set-filter" data-set-filter role="group" aria-label="Lọc bộ đề" hidden>${[['all', 'Tất cả'], ['todo', 'Chưa làm'], ['done', 'Đã làm']]
  .map(([f, t]) => `<button type="button" class="btn small" data-f="${f}" aria-pressed="${f === 'all'}">${t}</button>`).join(' ')} <span data-set-count role="status"></span></p><p class="note" data-set-empty hidden><span></span><button type="button" class="btn small">Xoá tìm kiếm</button></p>`;

/** Ô tìm và thanh phân trang bộ đề (SPEC-12 AC-12-5..7): hidden trong HTML, sets-ui.mjs mới hiện; không JS thì thấy mọi thẻ. */
const SET_SEARCH = '<p class="set-search" data-set-search hidden><label for="set-q">Tìm bộ đề</label> <input id="set-q" type="search" placeholder="Số đề, ví dụ 12" autocomplete="off"></p>';
const SET_PAGER = '<nav class="set-pager" data-set-pager aria-label="Phân trang bộ đề" hidden></nav>';

/** Thẻ một bộ đề trên /thi-thu/ (AC-5-8): trạng thái và nhãn gợi ý do sets.mjs điền từ lịch sử; không JS thì chỉ có liên kết. */
function setCard(ctx, set) {
  const plan = setPlan(set);
  // Gọn (SPEC-7 AC-7-5: 50 bộ, trang chọn ≤ 100 KB): thời gian từng phần ghi một lần ở ghi chú dưới lưới.
  return `<section class="mode-card set-card" data-set-card="${esc(set.id)}" aria-labelledby="m-${esc(set.id)}"><h2 id="m-${esc(set.id)}">${esc(set.name)}</h2>
<p><b>${planCount(plan)} câu</b> · ${planMinutes(plan)} phút</p><p class="set-status"><span class="badge" data-set-suggest hidden>Gợi ý làm tiếp</span> <span data-set-status hidden></span></p>
<p><a class="btn primary" href="${ctx.urls.path(`thi-thu/${set.id}/`)}">Làm ${esc(set.name)}</a></p></section>`;
}

/**
 * /thi-thu/: Thi nhanh (AC-1-9) + Thi giờ thật dùng ngân hàng (AC-1-22) khi `bankReal`, + thẻ các bộ đề đã dựng (SPEC-5).
 * Khi có bộ đề phát hành (bankReal = false) chế độ dùng ngân hàng được bỏ (AC-5-11) và trang chỉ còn câu của Thi nhanh.
 */
export function mockMain(ctx, quickParts, { sets = [], bankReal = true } = {}) {
  const { urls } = ctx;
  const plans = mockPlans(ctx, quickParts);
  const quick = plans.quick;
  const real = bankReal ? plans.real : [];
  // Mức của câu ngân hàng = level của ngân hàng chứa câu (SPEC-17 AC-17-1).
  const byId = new Map(ctx.levels.flatMap((l) => l.questions.map((q) => [q.id, { ...q, bankLevel: l.name }])));
  const realSec = real.reduce((n, p) => n + p.seconds, 0);
  const q3 = quick.find((p) => p.part === 3);
  const partRows = real.map((p) => `<li>Phần ${p.part}: ${p.ids.length} câu × ${fmtMin(secondsPerQuestion(p.part) / 60)} phút = ${minutes(p.seconds)} phút</li>`).join('');
  const realCard = bankReal ? `
      <section class="mode-card" aria-labelledby="m-real">
        <h2 id="m-real">${icon('clock')} Thi giờ thật</h2>
        <p><b>${planCount(real)} câu</b> (toàn bộ ngân hàng câu của các level), tổng ${minutes(realSec)} phút. Mỗi phần một đồng hồ:</p>
        <ul class="facts-list">${partRows}</ul>
        <p class="note">Thời gian là <b>tỉ lệ theo thời lượng thật</b> (45 phút/25 câu, 30 phút/25 câu, 30 phút/30 câu), không phải quy định; trong đề thật phần 1–2 chạy theo âm thanh. Hết giờ một phần thì tự sang phần sau, hết phần 3 thì tự nộp.</p>
        <p><button type="button" class="btn primary" data-start="real">Bắt đầu thi giờ thật</button></p>
      </section>` : '';
  const start = `    ${sets.length ? SET_SEARCH + SET_FILTER : ''}<div class="mode-grid">
      <section class="mode-card" aria-labelledby="m-quick">
        <h2 id="m-quick">${icon('play')} Thi nhanh</h2>
        <p><b>${planCount(quick)} câu</b> chọn sẵn (${quick.map((p) => `phần ${p.part}: ${p.ids.length}`).join(', ')}).</p>
        <p>Đồng hồ chỉ ở phần 3: ${q3 ? q3.ids.length : 0} phút, là <b>tỉ lệ rút gọn từ 30 phút/30 câu</b> (1 phút/câu), không phải quy định.</p>
        <p><button type="button" class="btn primary" data-start="quick">Bắt đầu thi nhanh</button></p>
      </section>${realCard}${sets.map((st) => `\n      ${setCard(ctx, st)}`).join('')}
    </div>
    ${sets.length ? `${SET_PAGER}\n    <p class="note">Mỗi bộ đề: 80 câu, 105 phút (phần 1: 45 phút, phần 2: 30 phút, phần 3: 30 phút), 80 câu mới theo đúng cấu trúc đề thật, không trùng câu luyện ở trang level. Nhãn độ khó trong bộ đề là <b>ước lượng của ${esc(ctx.site.name)}</b>; kết quả không phải điểm BJT.</p>\n    ` : ''}${mockRules(urls)}`;
  const shell = mockShell(ctx, {
    attrs: { quick, real, types: typeNames(ctx.facts) },
    start,
    sectionsPlan: bankReal ? real : quick,
    byId,
    resultNote: 'Đây là số câu đúng của bài tự soạn, <b>không phải điểm BJT</b>. Bảng theo mức chỉ đếm câu đúng ở từng mức, không quy ra level BJT (điểm thật 0–800 tính theo IRT); mức của câu là <b>level của ngân hàng chứa câu (ước lượng)</b>.',
  });
  const head = bankReal
    ? `<h1>Thi thử BJT: thi nhanh hoặc tính giờ như thi thật</h1>
<p class="lead answer">Trang thi thử mô phỏng luật làm bài trên máy của BJT: phần 1–2 đi lần lượt và không quay lại câu trước, phần 3 được quay lại sửa và có đồng hồ đếm ngược. Kết quả cho biết số câu đúng từng phần, không phải điểm BJT, và được lưu vào lịch sử trên máy bạn.</p>`
    : `<h1>Thi thử BJT: thi nhanh hoặc làm bộ đề 80 câu như đề thật</h1>
<p class="lead answer">Trang thi thử mô phỏng luật làm bài trên máy của BJT: chọn Thi nhanh ${planCount(quick)} câu hoặc một trong ${sets.length} bộ đề 80 câu tính giờ 45/30/30 phút. Phần 1–2 đi lần lượt và không quay lại câu trước, phần 3 được quay lại sửa. Kết quả cho biết số câu đúng theo phần và theo dạng câu, không phải điểm BJT, và được lưu vào lịch sử trên máy bạn.</p>`;
  return `${head}\n${shell}`;
}

/** Trang một bộ đề /thi-thu/<id>/ (AC-5-7): thi giờ thật theo bộ, đọc được cả đề khi không có JS. */
export function setMain(ctx, set, { prev, next } = {}) {
  const { urls, site } = ctx;
  const plan = setPlan(set);
  const n = planCount(plan);
  const byId = new Map(set.questions.map((q) => [q.id, q]));
  const rows = plan.map((p) => `<li>Phần ${p.part}: ${p.ids.length} câu, ${minutes(p.seconds)} phút</li>`).join('');
  const short = set.draft === true || n !== 80
    ? `<p class="note">Bộ này là <b>bản nháp</b> (${n} câu, chưa đủ 80): thời gian mỗi phần tính theo tỉ lệ đề thật.</p>` : '';
  const start = `    <section class="mode-card" aria-labelledby="m-set">
      <h2 id="m-set">${icon('clock')} Thi theo giờ thật: ${esc(set.name)}</h2>
      <p><b>${n} câu</b>, tổng ${planMinutes(plan)} phút. Mỗi phần một đồng hồ.</p>
      <p><button type="button" class="btn primary" data-start="real">Bắt đầu ${esc(set.name)}</button></p>
      <details class="set-time"><summary>Thời gian từng phần</summary><ul class="facts-list">${rows}</ul>
      <p>Thời gian theo đề thật: 45 phút cho 25 câu phần 1, 30 phút cho 25 câu phần 2, 30 phút cho 30 câu phần 3.</p></details>
      <p class="note">Phần 3 là thời lượng chính thức; trong đề thật phần 1–2 chạy theo âm thanh, nên <b>đồng hồ phần 1–2 là ước lượng</b> của trang. Hết giờ một phần thì tự sang phần sau, hết giờ phần 3 thì tự nộp.</p>
      ${short}
    </section>
    <p class="note">Câu hỏi do AI soạn, 2 AI duyệt, chưa có người bản xứ duyệt. Mỗi câu có nhãn độ khó J5–J1+ là <b>ước lượng của ${esc(site.name)}</b> (người soạn gán, chưa hiệu chỉnh), không phải dữ liệu của kỳ thi. Kết quả là số câu đúng theo phần và theo dạng câu, <b>không phải điểm BJT</b>.</p>
    ${mockRules(urls)}`;
  return `<h1>${esc(set.name)}: thi thử BJT ${n} câu theo giờ thật</h1>
<p class="lead answer">${esc(set.intro)}</p>
${mockShell(ctx, {
    attrs: { set: set.id, name: set.name, quick: [], real: plan, types: typeNames(ctx.facts) },
    start,
    sectionsPlan: plan,
    byId,
    resultNote: `Đây là số câu đúng của bài tự soạn, <b>không phải điểm BJT</b>. Bảng theo mức chỉ đếm câu đúng ở từng mức, không quy ra level BJT (điểm thật 0–800 tính theo IRT); mức là độ khó người soạn gắn cho từng câu, là ước lượng của ${esc(site.name)}.`,
  })}
<p class="link-row">${prev ? `<a class="btn" href="${urls.path(`thi-thu/${prev.id}/`)}" rel="prev">${chev('left')} Bộ trước: ${esc(prev.name)}</a> ` : ''}<a class="btn" href="${urls.path('thi-thu/')}">Chọn đề thi thử khác</a>${next ? ` <a class="btn" href="${urls.path(`thi-thu/${next.id}/`)}" rel="next">Bộ sau: ${esc(next.name)} ${chev()}</a>` : ''}</p>`;
}

/* ---------------- lịch sử, quyền riêng tư, 404 ---------------- */

export function historyMain(ctx, sets = []) {
  const { urls } = ctx;
  const names = Object.fromEntries(sets.map((st) => [st.id, st.name]));
  return `<h1>Lịch sử thi thử</h1>
<p class="lead answer">Trang này liệt kê các lần thi thử đã lưu trên trình duyệt của bạn (mới nhất trước): ngày giờ, chế độ, số câu đúng từng phần và thời gian làm. Dữ liệu chỉ nằm trên máy này, không gửi đi đâu.</p>
<div class="history" data-history data-key="${esc(HISTORY_KEY)}" data-sets="${esc(JSON.stringify(names))}">
  <p class="history-msg" data-history-msg role="status"></p>
  <p class="history-filter" data-history-filter hidden><label>Bộ đề <select data-history-set><option value="">Tất cả</option></select></label></p>
  <div data-history-stats></div>
  <div class="history-tools" data-history-tools hidden><button type="button" class="btn danger" data-clear-all>${icon('trash')} Xoá toàn bộ lịch sử</button></div>
  <ol class="history-list" data-history-list></ol>
  <noscript><p>Cần bật JavaScript để xem lịch sử lưu trên máy.</p></noscript>
</div>
<p class="note">Xoá ở đây chỉ xoá lịch sử thi thử; tiến độ level, chuỗi ngày học và cài đặt furigana giữ nguyên. Xoá dữ liệu trang trong trình duyệt hoặc đổi máy thì lịch sử cũng mất. Xem <a href="${urls.path('quyen-rieng-tu/')}">Quyền riêng tư</a>.</p>
<p><a class="btn primary" href="${urls.path('thi-thu/')}">${icon('play')} Làm bài thi thử</a></p>`;
}

/** Mọi khoá localStorage mà app.mjs dùng (tiền tố bjt-learn:) — trang quyền riêng tư liệt kê đủ (AC-1-27). */
export const STORAGE_KEYS = Object.freeze([
  { key: 'furigana', what: 'cài đặt bật/tắt furigana' },
  { key: 'theme', what: 'giao diện bạn chọn (sáng hoặc tối); chưa chọn thì theo cài đặt của máy' },
  { key: 'streak', what: 'chuỗi ngày học (số ngày liên tiếp và ngày học gần nhất)' },
  { key: 'best:<level>', what: 'kết quả tốt nhất của từng level (số câu đúng, số sao)' },
  { key: HISTORY_KEY, what: `lịch sử thi thử (tối đa ${HISTORY_MAX} lần gần nhất)` },
  { key: 'chat', what: 'điểm cao nhất của từng tình huống luyện hội thoại' },
]);

export const GITHUB_PRIVACY_URL = 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';

export function privacyMain(ctx) {
  const { site, urls } = ctx;
  const issues = `https://github.com/${site.repo}/issues`;
  return `<h1>Quyền riêng tư &amp; miễn trừ trách nhiệm</h1>
<p class="lead answer">${esc(site.name)} không có tài khoản, máy chủ hay cơ sở dữ liệu riêng và không gửi dữ liệu học tập của bạn đi đâu: mọi tiến độ chỉ lưu trong trình duyệt trên máy bạn. Nội dung học do AI soạn và tổng hợp nên có thể còn sai sót.</p>
<section aria-labelledby="pv-a"><h2 id="pv-a">Trang không thu thập dữ liệu của bạn</h2>
<ul class="facts-list">
  <li>Không có tài khoản, không đăng nhập, không có máy chủ hay cơ sở dữ liệu của ${esc(site.name)}.</li>
  <li>Không gửi kết quả học hay lịch sử thi đi đâu.</li>
  <li>Không dùng cookie, công cụ thống kê truy cập hay quảng cáo.</li>
</ul></section>
<section aria-labelledby="pv-b"><h2 id="pv-b">Dữ liệu lưu trên máy bạn (localStorage)</h2>
<p>Trình duyệt lưu các mục sau, với tên bắt đầu bằng <code>bjt-learn:</code>. Chúng chỉ nằm trên máy bạn:</p>
<ul class="facts-list">${STORAGE_KEYS.map((k) => `<li><code>bjt-learn:${esc(k.key)}</code>: ${esc(k.what)}</li>`).join('')}</ul>
<p>Xoá lịch sử thi thử ở trang <a href="${urls.path('lich-su/')}">Lịch sử</a>. Xoá mọi mục bằng cách xoá dữ liệu trang web này trong cài đặt trình duyệt.</p></section>
<section aria-labelledby="pv-c"><h2 id="pv-c">Bên thứ ba</h2>
<ul class="facts-list">
  <li>Trang được lưu trữ trên GitHub Pages. GitHub có thể ghi nhật ký truy cập kỹ thuật (ví dụ địa chỉ IP) theo <a href="${GITHUB_PRIVACY_URL}" rel="noopener">chính sách quyền riêng tư của GitHub</a>.</li>
  <li>Nút Nghe dùng giọng đọc <code>speechSynthesis</code> có sẵn của trình duyệt; một số trình duyệt có thể xử lý giọng đọc qua dịch vụ của hãng.</li>
  <li>Liên kết ra ngoài (nguồn chính thức, GitHub) theo chính sách của trang đó.</li>
</ul></section>
<section aria-labelledby="pv-d"><h2 id="pv-d">Miễn trừ trách nhiệm</h2>
<ul class="facts-list">
  <li>Câu hỏi, từ vựng, nội dung luyện hội thoại (câu mẫu, câu sai, giải thích) và giải thích <b>do AI soạn và tổng hợp</b>, đã qua 2 lượt kiểm định AI độc lập nhưng chưa qua giáo viên bản xứ, nên có thể còn sai sót.</li>
  <li>Nội dung chỉ để tham khảo khi ôn luyện; ${esc(site.name)} không chịu trách nhiệm về kết quả thi hay quyết định dựa trên nội dung này.</li>
  <li>Thông tin thi (lệ phí, lịch thi, quy định, mốc điểm cho thủ tục lưu trú) có thể thay đổi; hãy đối chiếu trang chính thức.</li>
  <li>Đây không phải đề thi chính thức; ${esc(site.name)} không liên quan tới 日本漢字能力検定協会.</li>
  <li>Hình minh hoạ do AI tạo (Cloudflare Workers AI, FLUX.2).</li>
</ul></section>
<section aria-labelledby="pv-e"><h2 id="pv-e">Cập nhật và liên hệ</h2>
<p>Chính sách cập nhật ngày <time datetime="${esc(site.lastUpdated)}">${esc(site.lastUpdated)}</time>. Góp ý hoặc báo lỗi qua <a href="${issues}" rel="noopener">GitHub Issues</a>.</p></section>`;
}

export function notFoundMain(ctx) {
  const { urls, levels } = ctx;
  return `<div class="not-found">
  ${icon('warning', { cls: 'big-icon' })}
  <h1>Không tìm thấy trang</h1>
  <p class="lead answer">Trang bạn tìm không tồn tại hoặc đã đổi địa chỉ. Hãy về trang chủ hoặc chọn một level để tiếp tục luyện.</p>
  <p class="link-row"><a class="btn primary" href="${urls.path('')}">Về trang chủ</a>${levels.map((l) => ` <a class="btn" href="${urls.path(`${l.id}/`)}">${esc(l.name)}</a>`).join('')}</p>
</div>`;
}
