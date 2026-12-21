// Khung trang chung: <head> SEO, header, footer có miễn trừ + link báo lỗi (AC-1-12, AC-1-21).
import { esc, join } from '../html.mjs';
import { metaTags, jsonLdScript } from '../seo.mjs';
import { icon } from '../../assets/js/icons.mjs';

/** Chạy trước stylesheet: áp dụng giao diện đã lưu hoặc theo hệ điều hành (AC-1-31), để không nháy màu.
 *  Header cố định và nút giao diện chỉ bật khi app.mjs chạy được (lớp app-ready), để module lỗi không để lại nút chết. */
export const THEME_BOOT = "(function(){var d=document.documentElement,t=null;"
  + "try{t=JSON.parse(localStorage.getItem('bjt-learn:theme'))}catch(e){}"
  + "if(t!=='dark'&&t!=='light')t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';"
  + "d.setAttribute('data-theme',t)})()";

export const NAV = Object.freeze([
  { page: '', label: 'Trang chủ' },
  { page: 'bjt-la-gi/', label: 'BJT là gì' },
  { page: 'chien-luoc/', label: 'Chiến lược' },
  { page: 'thi-thu/', label: 'Thi thử' },
  { page: 'hoi-thoai/', label: 'Hội thoại' },
  { page: 'lich-su/', label: 'Lịch sử' },
]);

/** Trang repo GitHub (footer, AC-1-35 v18). */
export const repoUrl = (site) => `https://github.com/${site.repo}`;

/** Icon GitHub vẽ trong mã (mark chính thức dạng path), trang trí; tên đọc được nằm ở aria-label của liên kết. */
const GITHUB_SVG = '<svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

export const changelogUrl = (site) => `https://github.com/${site.repo}/blob/main/CHANGELOG.md`;

export function issueUrl(site) {
  return `https://github.com/${site.repo}/issues/new?labels=content&title=${encodeURIComponent('Báo lỗi nội dung: ')}`;
}

/** Trang có banner, thẻ level, biểu đồ, thẻ con hay thẻ số liệu mới tải home.css (v15, giữ ngân sách AC-1-18 cho các trang khác). */
export const HOME_CSS_RE = /class="(?:[^"]* )?(?:hero-banner|level-grid|score-scale|donut|review-cards|stat-grid)[" ]/;
/** Màn thi thử (v16, AC-1-34) có CSS riêng, chỉ trang thi thử tải. */
export const MOCK_CSS_RE = / data-mock[ >]/;
/** Trang level (SPEC-13) có CSS riêng: đầu trang level, từ vựng, thanh điểm, thẻ hoàn thành. */
export const LEVEL_CSS_RE = /class="level-hero[" ]/;
/** Trang ít dùng (BL-25) tải extra.css: lịch sử thi thử, thẻ mẹo (/chien-luoc/), trang 404. */
export const EXTRA_CSS_RE = / data-history[ >]|class="(?:[^"]* )?(?:tip|not-found)[" ]/;
/** Trang hội thoại (SPEC-3) có CSS riêng. */
export const CHAT_CSS_RE = / data-chat[ >]/;

/**
 * Chọn level trên hàng trên của header (SPEC-12 AC-12-1): <details> gốc mở/đóng được không cần JS; core.mjs levelMenu thêm Escape,
 * đóng khi bấm/focus ra ngoài. Trang level: nút ghi "Level X", liên kết X có aria-current. Chữ "Level" ẩn trực quan ở ≤ 380 px.
 */
export function levelMenuHtml(levels, page, urls) {
  if (!levels.length) return '';
  const cur = levels.find((l) => `${l.id}/` === page);
  const dot = (l) => `<span class="dot" style="--c:${esc(l.color)}" aria-hidden="true"></span>`;
  const items = levels.map((l) => `<li><a href="${urls.path(`${l.id}/`)}"${l === cur ? ' aria-current="page"' : ''}>${dot(l)}${esc(l.name)}</a></li>`).join('');
  return `<nav class="lv-menu" aria-label="Chọn level"><details><summary><span class="lv-word">Level</span>${cur ? ` ${dot(cur)}${esc(cur.name)}` : ''} <span aria-hidden="true">▾</span></summary><ul>${items}</ul></details></nav>`;
}

export function layout(ctx, { page, title, description, body, hero = '', jsonLd = [], accent, levels = [], noindex = false }) {
  const { site, urls, version } = ctx;
  const canonical = urls.abs(page);
  const nav = NAV.map((n) => {
    const current = n.page === page ? ' aria-current="page"' : '';
    return `<a href="${urls.path(n.page)}"${current}>${esc(n.label)}</a>`;
  }).join('');
  const levelMenu = levelMenuHtml(levels, page, urls);
  const style = accent ? ` style="--accent:${esc(accent)}"` : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#4c1d95">
${metaTags({ title, description, canonical, image: urls.abs('assets/og.png'), siteName: site.name, type: page === '' ? 'website' : 'article' })}
<link rel="icon" href="${urls.path('assets/favicon.svg')}" type="image/svg+xml">
<link rel="manifest" href="${urls.path('manifest.webmanifest')}">
<script>${THEME_BOOT}</script>
<link rel="stylesheet" href="${urls.path('assets/style.css')}">
${HOME_CSS_RE.test(hero + body) ? `<link rel="stylesheet" href="${urls.path('assets/home.css')}">
` : ''}${MOCK_CSS_RE.test(body) ? `<link rel="stylesheet" href="${urls.path('assets/mock.css')}">
` : ''}${LEVEL_CSS_RE.test(body) ? `<link rel="stylesheet" href="${urls.path('assets/level.css')}">
` : ''}${EXTRA_CSS_RE.test(body) ? `<link rel="stylesheet" href="${urls.path('assets/extra.css')}">
` : ''}${CHAT_CSS_RE.test(body) ? `<link rel="stylesheet" href="${urls.path('assets/chat.css')}">
` : ''}<link rel="alternate" type="text/plain" title="llms.txt" href="${urls.path('llms.txt')}">
${jsonLd.map(jsonLdScript).join('\n')}
<script type="module" src="${urls.path('assets/js/app.mjs')}"></script>
</head>
<body${style}${hero ? ' class="has-hero"' : ''}>
<a class="skip" href="#main">Bỏ qua tới nội dung</a>
<header class="site-header${hero ? ' on-hero' : ''}">
  <div class="wrap header-row">
    <a class="brand" href="${urls.path('')}"><img src="${urls.path('assets/favicon.svg')}" alt="" width="36" height="36"> <span>${esc(site.name)}</span></a>
    <nav class="main-nav" aria-label="Điều hướng chính">${nav}</nav>
    ${levelMenu}
    <div class="header-tools">
      <button type="button" class="furi-toggle" data-furigana-toggle aria-pressed="true" title="Bật/tắt chữ nhỏ hướng dẫn cách đọc chữ Hán"><span><span lang="ja">ふりがな</span>: Bật</span></button>
      <button type="button" class="theme-toggle" data-theme-toggle aria-pressed="false" aria-label="Giao diện tối" data-tip="Chuyển sang giao diện tối"><span class="theme-ico" aria-hidden="true"></span></button>
    </div>
  </div>
</header>
${hero}
<main id="main" class="wrap">
${body}
</main>
<footer class="site-footer">
  <div class="wrap foot-grid">
    <div class="foot-about">
      <p class="foot-brand"><span class="brand-name"><img src="${urls.path('assets/favicon.svg')}" alt="" width="30" height="30"> ${esc(site.name)}</span><a class="foot-gh" href="${esc(repoUrl(site))}" rel="noopener" aria-label="Mã nguồn ${esc(site.name)} trên GitHub" title="Mã nguồn trên GitHub">${GITHUB_SVG}</a></p>
      <p class="disclaimer"><strong>Lưu ý:</strong> ${jaSpans(esc(site.disclaimer))}</p>
    </div>
    <div class="foot-col"><p class="foot-h">Góp ý &amp; thông tin</p>
      <ul class="foot-links"><li><a href="${esc(issueUrl(site))}" rel="noopener">${icon('bug')} Báo lỗi nội dung trên GitHub</a></li><li><a href="${urls.path('quyen-rieng-tu/')}">${icon('lock')} Quyền riêng tư &amp; miễn trừ</a></li><li><a href="${urls.path('llms.txt')}">${icon('doc')} llms.txt</a></li></ul>
    </div>
    <div class="foot-col"><p class="foot-h">Phiên bản</p>
      <ul class="foot-links foot-meta"><li><a href="${esc(changelogUrl(site))}" rel="noopener" data-version>Nhật ký thay đổi · Phiên bản ${esc(version)}</a></li><li>Cập nhật: <time datetime="${esc(site.lastUpdated)}">${esc(site.lastUpdated)}</time></li></ul>
    </div>
  </div>
  <div class="wrap foot-strip"><span>Mã nguồn MIT · Nội dung và hình CC BY 4.0</span><span>Miễn phí, không cần đăng ký</span></div>
</footer>
</body>
</html>
`;
}

/** Chữ Nhật (kana, Hán) trong chuỗi tiếng Việt: gắn lang="ja" (SPEC-19 AC-19-7). */
const JA_RE = /[\u3040-\u30ff\u3400-\u9fff]/;
const jaSpans = (html) => html.replace(/[\u3040-\u30ff\u3400-\u9fff\uff01-\uff5e]+/g, (m) => `<span lang="ja">${m}</span>`);

/** Dòng nguồn nhỏ dưới mỗi khối thông tin. */
export function sourceNote(facts, keys, checked) {
  // Bỏ khoá trùng khi ghép nguồn của nhiều mục (BL-10).
  const links = join([...new Set(keys)].map((k) => {
    const s = facts.sources[k];
    return `<a href="${esc(s.url)}" rel="noopener"${JA_RE.test(s.title) ? ' lang="ja"' : ''}>${esc(s.title)}</a>`;
  }), ', ');
  return `<p class="src">Nguồn: ${links}${checked ? ` · đối chiếu <time datetime="${esc(checked)}">${esc(checked)}</time>` : ''}</p>`;
}
