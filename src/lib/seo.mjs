// SEO/GEO thuần: thẻ meta, JSON-LD, sitemap, robots, llms.txt (AC-1-12 → AC-1-14).
import { esc, plain } from './html.mjs';

const CONTEXT = 'https://schema.org';

/** Bot AI được cho phép tường minh (ngoài User-agent: *). */
export const AI_CRAWLERS = Object.freeze([
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot',
]);

export function metaTags({ title, description, canonical, image, siteName, type = 'website' }) {
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${esc(canonical)}">`,
    `<meta property="og:type" content="${esc(type)}">`,
    `<meta property="og:site_name" content="${esc(siteName)}">`,
    `<meta property="og:locale" content="vi_VN">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(canonical)}">`,
    `<meta property="og:image" content="${esc(image)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${esc(image)}">`,
  ].join('\n');
}

/** Thẻ script JSON-LD; chặn chuỗi "</" để không đóng thẻ script sớm. */
export function jsonLdScript(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

export function publisher(site, urls) {
  return { '@type': 'Organization', name: site.name, url: urls.abs('') };
}

export function websiteLd(site, urls) {
  return {
    '@context': CONTEXT,
    '@type': 'WebSite',
    name: site.name,
    url: urls.abs(''),
    description: site.description,
    inLanguage: 'vi',
    publisher: publisher(site, urls),
  };
}

/** crumbs: [{name, page}] — page là đường dẫn tương đối ('' = trang chủ). */
export function breadcrumbLd(crumbs, urls) {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: urls.abs(c.page) })),
  };
}

export function courseLd({ level, levelFact, page }, site, urls) {
  return {
    '@context': CONTEXT,
    '@type': 'Course',
    name: level.title,
    description: level.metaDescription,
    url: urls.abs(page),
    inLanguage: 'vi',
    educationalLevel: `BJT ${levelFact.id} (${levelFact.min}–${levelFact.max} điểm)`,
    isAccessibleForFree: true,
    teaches: level.focus,
    provider: publisher(site, urls),
  };
}

export function quizLd({ name, description, page, questions, educationalLevel }, site, urls) {
  return {
    '@context': CONTEXT,
    '@type': 'Quiz',
    name,
    description,
    url: urls.abs(page),
    inLanguage: 'ja',
    ...(educationalLevel ? { educationalLevel } : {}),
    isAccessibleForFree: true,
    provider: publisher(site, urls),
    hasPart: questions.map((q) => ({
      '@type': 'Question',
      eduQuestionType: 'Multiple choice',
      name: `${q.type} — ${plain(q.stem)}`,
      text: plain(q.stem),
      acceptedAnswer: { '@type': 'Answer', text: plain(q.options[q.answer]) },
      suggestedAnswer: q.options.filter((_, i) => i !== q.answer).map((o) => ({ '@type': 'Answer', text: plain(o) })),
    })),
  };
}

export function faqLd(items) {
  return {
    '@context': CONTEXT,
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

export function articleLd({ title, description, page, dateModified }, site, urls) {
  return {
    '@context': CONTEXT,
    '@type': 'Article',
    headline: title,
    description,
    url: urls.abs(page),
    inLanguage: 'vi',
    dateModified,
    author: publisher(site, urls),
    publisher: publisher(site, urls),
  };
}

/** Tài nguyên học tương tác (SPEC-3, trang /hoi-thoai/). */
export function learningResourceLd({ name, description, page, teaches }, site, urls) {
  return {
    '@context': CONTEXT,
    '@type': 'LearningResource',
    name,
    description,
    url: urls.abs(page),
    inLanguage: ['vi', 'ja'],
    learningResourceType: 'Interactive exercise',
    educationalUse: 'practice',
    isAccessibleForFree: true,
    teaches,
    provider: publisher(site, urls),
  };
}

export function sitemapXml(pages, urls, lastmod) {
  const rows = pages.map((p) => `  <url><loc>${esc(urls.abs(p.page))}</loc><lastmod>${esc(lastmod)}</lastmod></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`;
}

export function robotsTxt(urls) {
  const blocks = ['User-agent: *', 'Allow: /', '', ...AI_CRAWLERS.flatMap((bot) => [`User-agent: ${bot}`, 'Allow: /', ''])];
  return `${blocks.join('\n')}Sitemap: ${urls.abs('sitemap.xml')}\n`;
}

const sourceLine = (facts, keys) => keys.map((k) => `${facts.sources[k].title} <${facts.sources[k].url}>`).join('; ');

/** llms.txt: tóm tắt + liên kết từng trang (https://llmstxt.org). */
export function llmsTxt({ site, facts, pages, version }, urls) {
  return [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    `Phiên bản: ${version}`,
    '',
    facts.overview.text,
    '',
    `Lưu ý: ${site.disclaimer}`,
    '',
    '## Trang',
    '',
    ...pages.map((p) => `- [${p.title}](${urls.abs(p.page)}): ${p.description}`),
    '',
    '## Toàn văn',
    '',
    `- [llms-full.txt](${urls.abs('llms-full.txt')}): kiến thức BJT, bảng level, chiến lược và từ vựng dạng văn bản, có nguồn.`,
    '',
  ].join('\n');
}

/** llms-full.txt: toàn bộ kiến thức dạng văn bản, mỗi phần ghi nguồn. */
export function llmsFullTxt({ site, facts, levels }, urls) {
  const s = facts.structure;
  const out = [
    `# ${site.name} — kiến thức BJT (cập nhật ${site.lastUpdated})`,
    '',
    site.disclaimer,
    '',
    '## BJT là gì',
    facts.overview.text,
    facts.organizer.text,
    `Nguồn: ${sourceLine(facts, [...facts.overview.src, ...facts.organizer.src])}`,
    '',
    '## Cấu trúc đề',
    `${s.total} câu. ${s.duration} ${s.choices}`,
    ...s.parts.flatMap((p) => [
      `- ${p.ja} (${p.vi}): ${p.count} câu, ${p.time}.`,
      ...p.types.map((t) => `  - ${t.ja} (${t.vi}, ${t.count} câu): ${t.desc}`),
    ]),
    `Nguồn: ${sourceLine(facts, s.src)}`,
    '',
    '## Điểm và level',
    facts.levels.note,
    ...facts.levels.items.map((l) => `- ${l.id}: ${l.min}–${l.max} điểm. ${l.ability}`),
    `Nguồn: ${sourceLine(facts, facts.levels.src)}`,
    '',
    '## Quy định khi thi',
    ...facts.rules.map((r) => `- ${r.text} (Nguồn: ${sourceLine(facts, r.src)})`),
    '',
    '## Lệ phí',
    ...facts.fees.map((r) => `- ${r.text} (Nguồn: ${sourceLine(facts, r.src)})`),
    '',
    '## Dùng điểm BJT cho thủ tục lưu trú tại Nhật',
    ...facts.immigration.items.map((r) => `- ${r.score}: ${r.use} (Nguồn: ${sourceLine(facts, r.src)})`),
    facts.immigration.note,
    '',
    '## BJT và JLPT',
    `${facts.jlpt.text} (Nguồn: ${sourceLine(facts, facts.jlpt.src)})`,
    '',
    '## Chiến lược làm bài — hướng dẫn chính thức',
    ...facts.strategy.official.map((r) => `- ${r.title}: ${r.text} (Nguồn: ${sourceLine(facts, r.src)})`),
    `- ${facts.strategy.inference.text}`,
    '',
    '## Chiến lược làm bài — kinh nghiệm thí sinh (tham khảo, không phải quy định)',
    ...facts.strategy.experience.map((r) => `- ${r.title}: ${r.text} (Nguồn: ${sourceLine(facts, r.src)})`),
    '',
    '## Câu hỏi thường gặp',
    ...facts.faq.flatMap((f) => [`### ${f.q}`, f.a, '']),
    '## Từ vựng theo level (gợi ý của BJT-Learn, không phải phân loại chính thức)',
    ...levels.flatMap((l) => [
      `### ${l.name} — ${urls.abs(`${l.id}/`)}`,
      ...l.vocab.map((v) => `- ${v.word}（${v.reading}）: ${v.meaning}. Ví dụ: ${plain(v.example.ja)} — ${v.example.vi}`),
      '',
    ]),
  ];
  return `${out.join('\n')}\n`;
}
