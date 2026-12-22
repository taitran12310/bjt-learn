// Unit test cho src/lib: canonical, html, url, seo (AC-1-19).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalJson, itemHash } from '../src/lib/canonical.mjs';
import { imageSize } from '../src/lib/images.mjs';
import { icon, setIconBase, ICON_NAMES } from '../src/assets/js/icons.mjs';
import { starRow } from '../src/assets/js/stars.mjs';
import { esc, ruby, plain, reading, hasBrokenRuby, join } from '../src/lib/html.mjs';
import { createUrls } from '../src/lib/url.mjs';
import {
  AI_CRAWLERS, metaTags, jsonLdScript, robotsTxt, sitemapXml, faqLd, breadcrumbLd, quizLd, courseLd,
} from '../src/lib/seo.mjs';

test('canonicalJson: sắp khoá mọi cấp, giữ thứ tự mảng, bỏ undefined', () => {
  assert.equal(canonicalJson({ b: 1, a: { d: [3, 1], c: 'x' }, u: undefined }), '{"a":{"c":"x","d":[3,1]},"b":1}');
});

test('itemHash: bỏ qua review, đổi nội dung thì đổi hash', () => {
  const a = { id: 'x', stem: 'A' };
  const h = itemHash(a);
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.equal(itemHash({ ...a, review: { hash: 'zzz' } }), h);
  assert.equal(itemHash({ stem: 'A', id: 'x' }), h);
  assert.notEqual(itemHash({ ...a, stem: 'B' }), h);
});

test('esc chặn HTML', () => {
  assert.equal(esc('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});

test('ruby/plain/reading xử lý furigana và escape', () => {
  assert.equal(ruby('{会議|かいぎ}に<b>'), '<ruby>会議<rt>かいぎ</rt></ruby>に&lt;b&gt;');
  assert.equal(plain('{行|い}きます'), '行きます');
  assert.equal(reading('{三階|さんがい}へ{行|い}きます'), 'さんがいへいきます');
  assert.equal(hasBrokenRuby('{会議|かいぎ}'), false);
  assert.equal(hasBrokenRuby('{会議かいぎ}'), true);
  assert.equal(hasBrokenRuby('会議|'), true);
  assert.equal(join(['a', '', null, 'b'], ','), 'a,b');
});

test('createUrls hỗ trợ đường dẫn con và chặn URL sai', () => {
  const u = createUrls('https://u.github.io/bjt-learn');
  assert.equal(u.basePath, '/bjt-learn/');
  assert.equal(u.path('j4/'), '/bjt-learn/j4/');
  assert.equal(u.abs(''), 'https://u.github.io/bjt-learn/');
  assert.equal(createUrls('https://bjt.example/').path('/assets/a.css'), '/assets/a.css');
  assert.throws(() => createUrls('ftp://x'));
  assert.throws(() => createUrls('not a url'));
});

test('metaTags có canonical, OG và Twitter, đã escape', () => {
  const html = metaTags({ title: 'A "B"', description: 'D', canonical: 'https://x/', image: 'https://x/og.png', siteName: 'S' });
  for (const s of ['<link rel="canonical" href="https://x/">', 'og:image" content="https://x/og.png"', 'twitter:card" content="summary_large_image"', 'A &quot;B&quot;']) {
    assert.ok(html.includes(s), s);
  }
});

test('jsonLdScript không để lọt </script>', () => {
  const s = jsonLdScript({ a: '</script><x>' });
  assert.ok(!s.slice(0, -'</script>'.length).includes('</script>'));
  assert.deepEqual(JSON.parse(s.replace(/^<script[^>]*>|<\/script>$/g, '')), { a: '</script><x>' });
});

test('robots.txt cho phép mọi bot kể cả bot AI và trỏ sitemap', () => {
  const txt = robotsTxt(createUrls('https://u.github.io/r/'));
  for (const bot of ['*', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) assert.ok(txt.includes(`User-agent: ${bot}\nAllow: /`), bot);
  assert.ok(AI_CRAWLERS.length >= 4);
  assert.ok(!/Disallow/.test(txt));
  assert.ok(txt.includes('Sitemap: https://u.github.io/r/sitemap.xml'));
});

test('sitemap có URL tuyệt đối và lastmod', () => {
  const xml = sitemapXml([{ page: '' }, { page: 'j4/' }], createUrls('https://u.github.io/r/'), '2026-12-13');
  assert.ok(xml.includes('<loc>https://u.github.io/r/j4/</loc><lastmod>2026-12-13</lastmod>'));
});

test('JSON-LD FAQ, Breadcrumb, Quiz, Course đủ thuộc tính', () => {
  const urls = createUrls('https://u.github.io/r/');
  const site = { name: 'S' };
  const faq = faqLd([{ q: 'Q?', a: 'A.' }]);
  assert.equal(faq['@type'], 'FAQPage');
  assert.equal(faq.mainEntity[0].acceptedAnswer.text, 'A.');
  const bc = breadcrumbLd([{ name: 'Home', page: '' }, { name: 'J4', page: 'j4/' }], urls);
  assert.equal(bc.itemListElement[1].item, 'https://u.github.io/r/j4/');
  const q = { type: '表現読解', stem: '{会議|かいぎ}（　）', options: ['a', 'b', 'c', 'd'], answer: 2 };
  const quiz = quizLd({ name: 'N', description: 'D', page: 'j4/', questions: [q] }, site, urls);
  assert.equal(quiz.hasPart[0].acceptedAnswer.text, 'c');
  assert.equal(quiz.hasPart[0].suggestedAnswer.length, 3);
  assert.equal(quiz.hasPart[0].text, '会議（　）');
  const course = courseLd({ level: { title: 'T', metaDescription: 'M', focus: ['f'] }, levelFact: { id: 'J4', min: 200, max: 319 }, page: 'j4/' }, site, urls);
  for (const k of ['name', 'description', 'provider']) assert.ok(course[k], k);
});

test('itemHash: ảnh cảnh tính vào hash, thiếu ảnh thì báo (AC-1-24)', () => {
  const q = { id: 'q', stem: 'A', scene: { art: 'phone', vi: 'x' } };
  const h1 = itemHash(q, { phone: 'a'.repeat(64) });
  const h2 = itemHash(q, { phone: 'b'.repeat(64) });
  assert.notEqual(h1, h2, 'đổi file ảnh thì phải duyệt lại');
  assert.throws(() => itemHash(q, {}), /Thiếu ảnh cảnh/);
  assert.equal(itemHash({ id: 'v', stem: 'A' }), itemHash({ id: 'v', stem: 'A' }, { phone: 'x' }));
});

test('imageSize đọc PNG và JPEG', () => {
  const png = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png);
  png.write('IHDR', 12);
  png.writeUInt32BE(256, 16);
  png.writeUInt32BE(128, 20);
  assert.deepEqual(imageSize(png), { type: 'png', width: 256, height: 128 });
  // JPEG tối thiểu: SOI, APP0 (độ dài 4), SOF0 với cao 640, rộng 1024.
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x80, 0x04, 0x00, 0x03]), Buffer.alloc(16)]);
  assert.deepEqual(imageSize(jpg), { type: 'jpeg', width: 1024, height: 640 });
  assert.equal(imageSize(Buffer.from('GIF89a')), null);
});

test('icon là ảnh riêng: alt rỗng + aria-hidden khi trang trí, nhãn khi mang nghĩa, tên lạ thì báo (AC-1-24)', () => {
  setIconBase('/bjt-learn/assets/img/icon');
  const deco = icon('clock');
  assert.match(deco, /^<img class="icon" src="\/bjt-learn\/assets\/img\/icon\/clock\.png" width="24" height="24" alt="" aria-hidden="true"/);
  assert.match(icon('trash', { label: 'Xoá "x"' }), /alt="Xoá &quot;x&quot;"/);
  assert.throws(() => icon('nope'), /Icon không tồn tại/);
  assert.match(starRow(2), /aria-label="2\/3 sao"/);
  assert.equal((starRow(2).match(/star\.png/g) || []).length, 2);
  assert.equal(new Set(ICON_NAMES).size, ICON_NAMES.length);
});

// v12: biểu đồ trực quan (thang điểm, cấu trúc đề, quay lại sửa đáp án)
import { scoreScale, structureDonuts, reviewCards, faqSection, PART_COLORS } from '../src/lib/render/components.mjs';
import { readFileSync as rfs } from 'node:fs';
const vFacts = JSON.parse(rfs(new URL('../src/content/facts.json', import.meta.url)));
const vLevels = [{ factLevel: 'J4', color: '#2e7d32' }, { factLevel: 'J1+', color: '#8d5300' }];
const vCtx = { facts: vFacts, levels: vLevels };

test('scoreScale: mỗi level một thanh đặt đúng khoảng điểm trên trục 0–800', () => {
  const html = scoreScale(vCtx);
  for (const l of vFacts.levels.items) {
    const end = l.max >= 800 ? 800 : l.max + 1;
    const left = +(l.min / 800 * 100).toFixed(3); const width = +((end - l.min) / 800 * 100).toFixed(3);
    assert.ok(html.includes(`left:${left}%;width:${width}%" data-min="${l.min}" data-max="${l.max}"`), l.id);
    assert.ok(html.includes(`${l.id} từ ${l.min} đến ${l.max}`), `aria ${l.id}`);
  }
  assert.match(html, /role="img"/);
});

test('structureDonuts: tổng câu và phút đúng, cung tròn khớp tỉ lệ', () => {
  const html = structureDonuts(vCtx);
  const parts = vFacts.structure.parts;
  assert.equal(parts.reduce((n, p) => n + p.count, 0), vFacts.structure.total);
  assert.ok(html.includes(`<b>${vFacts.structure.total}</b>`));
  assert.ok(html.includes(`${PART_COLORS[1]} 0% 31.25%`)); // 25/80
  assert.ok(html.includes(`${PART_COLORS[3]} 62.5% 100%`)); // 30/80
  assert.ok(html.includes(`<b>~105</b>`));
});

test('reviewCards: phần 1–2 không quay lại (đỏ, khoá), phần 3 quay lại được (xanh)', () => {
  const html = reviewCards(vCtx);
  const cards = html.match(/<li class="review-card [^"]+">/g);
  assert.deepEqual(cards, ['<li class="review-card cannot">', '<li class="review-card cannot">', '<li class="review-card can">']);
  assert.equal((html.match(/Không quay lại được/g) || []).length, 2);
  assert.ok(html.includes('lock.png') && html.includes('check.png'));
});

test('faqSection: câu FAQ có chart kèm đúng biểu đồ, chữ trả lời giữ nguyên', () => {
  const html = faqSection(vFacts.faq, { ctx: vCtx });
  assert.equal((html.match(/class="score-scale"/g) || []).length, 1);
  assert.equal((html.match(/class="structure-chart"/g) || []).length, 1);
  assert.equal((html.match(/class="review-cards"/g) || []).length, 1);
  for (const f of vFacts.faq) assert.ok(html.includes(f.a.replace(/&/g, '&amp;')), f.q);
});

import { minifyCss, minifyJs } from '../src/lib/minify.mjs';
test('minifyCss/minifyJs: bỏ chú thích và khoảng trắng, giữ chuỗi có "//" ở giữa dòng', async () => {
  assert.equal(minifyCss('/* x */\na { color: red ;\n}\n'), 'a{color:red}\n');
  const js = minifyJs('// chú thích\n/**\n * khối\n */\n  const u = "https://x.y";  \n\n  export const f = () => u;\n');
  assert.equal(js, 'const u = "https://x.y";\nexport const f = () => u;\n');
  const src = rfs(new URL('../src/assets/js/core.mjs', import.meta.url), 'utf8');
  const m = await import(`data:text/javascript,${encodeURIComponent(minifyJs(src))}`);
  const orig = await import('../src/assets/js/core.mjs');
  assert.deepEqual(Object.keys(m).sort(), Object.keys(orig).sort());
  assert.deepEqual(m.partTicks(5, 2), orig.partTicks(5, 2));
});

test('gen-art: nhận diện lỗi hết hạn mức và lập đủ danh sách khoá chưa tạo (SPEC-6 AC-6-7)', async () => {
  const { isQuotaError, remainingKeys, missingKeys } = await import('../scripts/lib/gen.mjs');
  assert.equal(isQuotaError(429, ''), true);
  assert.equal(isQuotaError(400, '4006: AiError: you have used up your daily free allocation of 10,000 neurons'), true);
  assert.equal(isQuotaError(400, 'Quota exceeded'), true);
  assert.equal(isQuotaError(400, '3030: Your output has been flagged'), false);
  assert.equal(isQuotaError(400, 'Bad Request'), false);
  assert.equal(isQuotaError(500), false);
  const keys = ['a', 'b', 'c', 'd'];
  assert.deepEqual(remainingKeys(keys, 'b'), ['b', 'c', 'd']);
  assert.deepEqual(remainingKeys(keys, 'x'), []);
  assert.deepEqual(missingKeys(['a'], keys, 'c'), ['a', 'c', 'd']);
  assert.deepEqual(missingKeys(['a', 'c'], keys, 'c'), ['a', 'c', 'd']);
  assert.deepEqual(missingKeys(['b'], keys, null), ['b']);
  assert.deepEqual(missingKeys([], keys, null), []);
});
