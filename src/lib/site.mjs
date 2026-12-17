// Ghép toàn bộ site (thuần): nội dung + cấu hình → danh sách file {path, content}. Không I/O.
import { createUrls } from './url.mjs';
import { layout } from './render/layout.mjs';
import { homeHero, homeMain, aboutMain, strategyMain, levelMain, mockMain, setMain, historyMain, privacyMain, notFoundMain } from './render/pages.mjs';
import { setIconBase } from '../assets/js/icons.mjs';
import { chatMain, CHAT_PAGE } from './render/chat.mjs';
import { sceneFiles } from './art.mjs';
import {
  websiteLd, breadcrumbLd, courseLd, quizLd, faqLd, articleLd, learningResourceLd, sitemapXml, robotsTxt, llmsTxt, llmsFullTxt,
} from './seo.mjs';
import { LEVEL_IDS, isFullRelease } from './schema.mjs';

const HOME = { name: 'Trang chủ', page: '' };

export function orderLevels(levels) {
  return [...levels].sort((a, b) => LEVEL_IDS.indexOf(a.id) - LEVEL_IDS.indexOf(b.id));
}

/** Ghép các câu thi thử từ id trong mock.json (câu hỏi lấy từ trang level). */
export function resolveMock(mock, levels) {
  const byId = new Map(levels.flatMap((l) => l.questions.map((q) => [q.id, q])));
  return mock.parts.map((p) => ({ part: p.part, questions: p.items.map((id) => byId.get(id)) }));
}

/**
 * content.sets: bộ đề được dựng (đã lọc ở build.mjs theo releasableSets, SPEC-5 AC-5-5). Rỗng = /thi-thu/ như cũ.
 * Có bộ phát hành (≥ 1 bộ không nháp, SPEC-7 v13) thì bỏ Thi giờ thật dùng ngân hàng (SPEC-5 AC-5-11 v5).
 */
export function buildSite(content, { siteUrl } = {}) {
  const { site, facts } = content;
  const levels = orderLevels(content.levels);
  const urls = createUrls(siteUrl || site.defaultSiteUrl);
  setIconBase(urls.path('assets/img/icon/'));
  const ctx = { site, facts, levels, urls, images: content.images || {}, sceneFiles: content.sceneFiles || sceneFiles(content.manifest), version: content.version };
  const mockQuestions = resolveMock(content.mock, levels);
  const mockTotal = mockQuestions.reduce((n, p) => n + p.questions.length, 0);
  const sets = content.sets || [];
  const bankReal = !isFullRelease(sets);
  const MOCK_CRUMB = { name: 'Thi thử', page: 'thi-thu/' };

  const pages = [
    {
      page: '',
      title: `${site.name} — Học và ôn luyện BJT miễn phí theo level J4–J1+`,
      description: site.description,
      hero: homeHero(ctx),
      main: homeMain(ctx, { sets }),
      jsonLd: [websiteLd(site, urls), faqLd(facts.faq.slice(0, 4))],
    },
    {
      page: 'bjt-la-gi/',
      title: `BJT là gì? Cấu trúc đề, thang điểm J5–J1+, lệ phí | ${site.name}`,
      description: 'BJT (ビジネス日本語能力テスト) là gì: 80 câu, 3 phần, điểm 0–800 chia 6 level J5–J1+, quy định thi trên máy, lệ phí và dùng điểm cho visa. Có nguồn chính thức.',
      main: aboutMain(ctx),
      crumb: 'BJT là gì',
      jsonLd: [articleLd({ title: 'BJT là gì? Cấu trúc đề, thang điểm và lệ phí', description: facts.overview.text, page: 'bjt-la-gi/', dateModified: site.lastUpdated }, site, urls), faqLd(facts.faq)],
    },
    {
      page: 'chien-luoc/',
      title: `Chiến lược làm bài BJT: thời gian và mẹo tối ưu điểm | ${site.name}`,
      description: 'Cách phân bổ thời gian và làm từng phần BJT: hướng dẫn chính thức cho nghe, nghe + đọc, đọc hiểu; kinh nghiệm thí sinh và lỗi thường gặp, có dẫn nguồn.',
      main: strategyMain(ctx),
      crumb: 'Chiến lược',
      jsonLd: [articleLd({ title: 'Chiến lược làm bài BJT', description: 'Phân bổ thời gian và mẹo làm từng phần BJT.', page: 'chien-luoc/', dateModified: site.lastUpdated }, site, urls)],
    },
    ...levels.map((level) => ({
      page: `${level.id}/`,
      title: `${level.title} | ${site.name}`,
      description: level.metaDescription,
      main: levelMain(ctx, level),
      crumb: level.name,
      accent: level.color,
      jsonLd: [
        courseLd({ level, levelFact: facts.levels.items.find((l) => l.id === level.factLevel), page: `${level.id}/` }, site, urls),
        quizLd({ name: `Luyện tập BJT ${level.name}`, description: level.metaDescription, page: `${level.id}/`, questions: level.questions }, site, urls),
      ],
    })),
    bankReal ? {
      page: 'thi-thu/',
      title: `Thi thử BJT: thi nhanh ${mockTotal} câu hoặc tính giờ như thi thật | ${site.name}`,
      description: `Thi thử BJT miễn phí: thi nhanh ${mockTotal} câu hoặc thi giờ thật với toàn bộ ngân hàng câu, đồng hồ từng phần, luật không quay lại ở phần nghe; kết quả từng phần lưu vào lịch sử trên máy.`,
      main: mockMain(ctx, mockQuestions, { sets, bankReal }),
      crumb: 'Thi thử',
      jsonLd: [quizLd({ name: 'Thi thử BJT', description: 'Bài thi thử mô phỏng 3 phần BJT, có chế độ tính giờ theo tỉ lệ đề thật.', page: 'thi-thu/', questions: levels.flatMap((l) => l.questions) }, site, urls)],
    } : {
      page: 'thi-thu/',
      title: `Thi thử BJT: ${sets.length} bộ đề 80 câu và thi nhanh ${mockTotal} câu | ${site.name}`,
      description: `Thi thử BJT miễn phí: ${sets.length} bộ đề 80 câu như đề thật tính giờ 45/30/30 phút hoặc thi nhanh ${mockTotal} câu; kết quả theo phần và theo dạng câu lưu vào lịch sử trên máy.`,
      main: mockMain(ctx, mockQuestions, { sets, bankReal }),
      crumb: 'Thi thử',
      jsonLd: [quizLd({ name: 'Thi thử BJT', description: 'Thi nhanh mô phỏng 3 phần BJT và các bộ đề 80 câu như đề thật.', page: 'thi-thu/', questions: mockQuestions.flatMap((p) => p.questions) }, site, urls)],
    },
    ...sets.map((set, i) => ({
      page: `thi-thu/${set.id}/`,
      title: `${set.title} | ${site.name}`,
      description: set.metaDescription,
      main: setMain(ctx, set, { prev: sets[i - 1], next: sets[i + 1] }),
      crumbs: [MOCK_CRUMB, { name: set.name, page: `thi-thu/${set.id}/` }],
      jsonLd: [quizLd({ name: set.title, description: set.metaDescription, page: `thi-thu/${set.id}/`, questions: set.questions, educationalLevel: 'J5–J1+' }, site, urls)],
    })),
    // SPEC-3: luyện hội thoại (khi có Knowledge Graph).
    ...(content.chat ? [{
      page: CHAT_PAGE,
      title: `Luyện hội thoại kính ngữ BJT theo vai vế | ${site.name}`,
      description: 'Luyện hội thoại tiếng Nhật thương mại cho BJT: chọn hoặc tự gõ câu từng lượt, chấm theo vai vế và kính ngữ, giải thích lỗi bằng tiếng Việt.',
      main: chatMain(ctx, content.chat),
      crumb: 'Hội thoại',
      jsonLd: [learningResourceLd({ name: 'Luyện hội thoại kính ngữ BJT', description: 'Tình huống hội thoại thương mại tiếng Nhật, chấm theo vai vế người nghe và loại kính ngữ (尊敬語, 謙譲語, 丁寧語).', page: CHAT_PAGE, teaches: ['尊敬語', '謙譲語', '丁寧語', 'ビジネス会話'] }, site, urls)],
    }] : []),
    {
      page: 'lich-su/',
      title: `Lịch sử thi thử của bạn | ${site.name}`,
      description: 'Xem và xoá lịch sử các lần thi thử BJT đã lưu trên trình duyệt của bạn.',
      main: historyMain(ctx, sets),
      crumb: 'Lịch sử',
      noindex: true,
      jsonLd: [],
    },
    {
      page: 'quyen-rieng-tu/',
      title: `Quyền riêng tư và miễn trừ trách nhiệm | ${site.name}`,
      description: `${site.name} không có tài khoản hay máy chủ, chỉ lưu tiến độ trong trình duyệt của bạn; nội dung do AI soạn, có thể còn sai sót.`,
      main: privacyMain(ctx),
      crumb: 'Quyền riêng tư',
      jsonLd: [articleLd({ title: 'Quyền riêng tư và miễn trừ trách nhiệm', description: 'Cách BJT-Learn lưu dữ liệu và giới hạn trách nhiệm.', page: 'quyen-rieng-tu/', dateModified: site.lastUpdated }, site, urls)],
    },
  ];

  const render = (p) => layout(ctx, {
    page: p.page,
    title: p.title,
    description: p.description,
    body: p.main,
    hero: p.hero,
    noindex: p.noindex,
    accent: p.accent,
    levels,
    jsonLd: p.crumbs ? [...p.jsonLd, breadcrumbLd([HOME, ...p.crumbs], urls)]
      : p.crumb ? [...p.jsonLd, breadcrumbLd([HOME, { name: p.crumb, page: p.page }], urls)] : p.jsonLd,
  });

  const files = pages.map((p) => ({ path: `${p.page}index.html`, content: render(p) }));
  files.push({
    path: '404.html',
    content: layout(ctx, { page: '404.html', title: `Không tìm thấy trang | ${site.name}`, description: site.description, body: notFoundMain(ctx), levels, noindex: true }),
  });
  const indexed = pages.filter((p) => !p.noindex);
  files.push({ path: 'sitemap.xml', content: sitemapXml(indexed, urls, site.lastUpdated) });
  files.push({ path: 'robots.txt', content: robotsTxt(urls) });
  files.push({ path: 'llms.txt', content: llmsTxt({ site, facts, pages: indexed, version: ctx.version }, urls) });
  files.push({ path: 'llms-full.txt', content: llmsFullTxt({ site, facts, levels }, urls) });
  files.push({
    path: 'manifest.webmanifest',
    content: `${JSON.stringify({
      name: site.name,
      short_name: site.name,
      description: site.tagline,
      lang: 'vi',
      start_url: urls.path(''),
      scope: urls.path(''),
      display: 'standalone',
      background_color: '#faf7ff',
      theme_color: '#4c1d95',
      icons: [{ src: urls.path('assets/favicon.svg'), sizes: 'any', type: 'image/svg+xml' }],
    }, null, 2)}\n`,
  });
  files.push({ path: '.nojekyll', content: '' });
  return files;
}
