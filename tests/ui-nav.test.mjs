// SPEC-12: chọn level dạng dropdown trên hàng trên header, tìm kiếm + phân trang bộ đề trên /thi-thu/.
// Dựng site trong bộ nhớ (không ghi dist/); DOM giả như tests/core.test.mjs. Bố cục/console còn được kiểm trên trình duyệt
// (bằng chứng cổng test), ở đây kiểm luật CSS tương ứng.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../scripts/lib/load.mjs';
import { buildSite } from '../src/lib/site.mjs';
import { releasableSets, setsFor, LEVEL_IDS } from '../src/lib/schema.mjs';
import { clonedSet } from './fixtures/mock-sets.mjs';
import { levelMenu } from '../src/assets/js/core.mjs';
import { matchSet, pageOf, PAGE_SIZE, mountChooser } from '../src/assets/js/sets-ui.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SUB = 'https://example.github.io/bjt-learn/';
const src = (p) => readFileSync(join(root, p), 'utf8');

const content = loadContent(root);
const practice = content.levels.flatMap((l) => l.questions);
/** Site trong bộ nhớ với n bộ đề phát hành (bộ giả lập từ câu luyện thật). */
function siteWith(n) {
  const sets = Array.from({ length: n }, (_, i) => clonedSet(`de-${i + 1}`, practice));
  return Object.fromEntries(buildSite({ ...content, sets }, { siteUrl: SUB }).map((f) => [f.path, f.content]));
}
const site30 = siteWith(30);
const pages = Object.entries(site30).filter(([p, html]) => p.endsWith('.html') && html.includes('class="site-header'));
const menuOf = (html) => html.match(/<nav class="lv-menu" aria-label="Chọn level">[\s\S]*?<\/nav>/)?.[0];

test('AC-12-1: mọi trang có .site-header có dropdown level trong hàng trên, 5 level J4→J1+, bỏ dải level cũ', () => {
  assert.ok(pages.length >= 10, `số trang ${pages.length}`);
  for (const [p, html] of pages) {
    const row = html.slice(html.indexOf('<div class="wrap header-row">'), html.indexOf('</header>'));
    const menu = menuOf(row);
    assert.ok(menu, `${p}: dropdown nằm trong .header-row`);
    assert.ok(row.indexOf('class="main-nav"') < row.indexOf('class="lv-menu"') && row.indexOf('class="lv-menu"') < row.indexOf('class="header-tools"'), `${p}: giữa menu chính và nút công cụ`);
    assert.match(menu, /<details><summary><span class="lv-word">Level<\/span>/, p);
    const hrefs = [...menu.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(hrefs, LEVEL_IDS.map((id) => `/bjt-learn/${id}/`), `${p}: thứ tự J4→J1+`);
    assert.doesNotMatch(html, /<nav class="level-bar"|class="wrap level-nav"|class="chip"/, `${p}: không còn dải level cũ`);
  }
});

test('AC-12-1: trang level ghi "Level X" và aria-current đúng level; trang khác chỉ "Level", không aria-current', () => {
  const names = Object.fromEntries(content.levels.map((l) => [l.id, l.name]));
  for (const id of LEVEL_IDS) {
    const menu = menuOf(site30[`${id}/index.html`]);
    const summary = menu.match(/<summary>([\s\S]*?)<\/summary>/)[1].replace(/<[^>]+>/g, '');
    assert.equal(summary, `Level ${names[id]} ▾`, id);
    const current = [...menu.matchAll(/<a href="([^"]+)" aria-current="page">/g)].map((m) => m[1]);
    assert.deepEqual(current, [`/bjt-learn/${id}/`], id);
  }
  for (const p of ['index.html', 'thi-thu/index.html', 'lich-su/index.html', '404.html']) {
    const menu = menuOf(site30[p]);
    assert.equal(menu.match(/<summary>([\s\S]*?)<\/summary>/)[1].replace(/<[^>]+>/g, ''), 'Level ▾', p);
    assert.doesNotMatch(menu, /aria-current/, p);
  }
});

/** DOM giả: details chứa summary + liên kết; document nhận click/focusin. */
function fakeMenu() {
  const on = {};
  const summary = { focused: false, focus() { this.focused = true; } };
  const link = {};
  const kids = new Set([summary, link]);
  const details = { open: false, firstChild: summary, contains: (n) => n === details || kids.has(n) };
  const doc = { querySelector: (sel) => (sel === '.lv-menu details' ? details : null), addEventListener: (t, fn) => { on[t] = fn; } };
  return { on, summary, link, details, doc };
}

test('AC-12-2: levelMenu — Escape đóng và trả focus về nút; click/focus ra ngoài thì đóng; bên trong thì giữ', () => {
  const { on, summary, link, details, doc } = fakeMenu();
  levelMenu(doc);
  on.keydown({ key: 'Escape' });
  assert.equal(summary.focused, false, 'menu đóng: Escape không kéo focus về nút');
  details.open = true;
  on.keydown({ key: 'Enter' });
  assert.equal(details.open, true, 'phím khác không đóng');
  on.keydown({ key: 'Escape' }); // bắt trên document: Safari mở bằng chuột không focus summary
  assert.equal(details.open, false);
  assert.equal(summary.focused, true, 'focus về summary');
  details.open = true;
  on.click({ target: link });
  on.focusin({ target: link });
  assert.equal(details.open, true, 'click/focus bên trong không đóng');
  on.click({ target: {} });
  assert.equal(details.open, false, 'click ngoài đóng');
  details.open = true;
  on.focusin({ target: {} });
  assert.equal(details.open, false, 'focus ra ngoài đóng');
  assert.equal(on.focusout, undefined, 'không dùng focusout (Safari)');
  // trang không có dropdown: không lỗi
  assert.doesNotThrow(() => levelMenu({ querySelector: () => null, addEventListener() { throw new Error('không được gắn'); } }));
});

test('AC-12-3: luật CSS dropdown — hộp nổi căn phải, không tràn 100vw, liên kết ≥ 44px, ≤ 380px ẩn chữ "Level", nút hẹp + hộp 7em, nút trên banner', () => {
  const css = src('src/assets/style.css');
  assert.match(css, /\.lv-menu \{ position: relative; flex: none; \}/);
  const ul = css.match(/\.lv-menu ul \{([^}]*)\}/)[1];
  for (const d of ['position: absolute', 'right: 0', 'top: 100%', 'max-width: 100vw', 'list-style: none']) assert.ok(ul.includes(d), d);
  assert.match(css, /\.main-nav a, \.lv-menu a \{[^}]*min-height: 44px/, 'liên kết ≥ 44px');
  assert.match(css, /\.btn, \.furi-toggle, \.theme-toggle, \.lv-menu summary \{[^}]*min-height: 44px/, 'nút ≥ 44px');
  assert.match(css, /\.lv-menu summary::-webkit-details-marker \{ display: none; \}/);
  const m380 = css.slice(css.indexOf('@media (max-width: 380px)'));
  const block = m380.slice(0, m380.indexOf('\n}\n'));
  assert.match(block, /\.brand span, \.lv-word:has\(~ \.dot\) \{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect\(0 0 0 0\)/, 'chữ "Level" chỉ cho trình đọc khi có tên level đi kèm (SPEC-13 AC-13-6; không display:none)');
  assert.match(block, /\.lv-menu summary \{ padding: 0 8px; \}\n {2}\.lv-menu ul \{ width: 7em; \}/, '≤ 380px: nút hẹp, hộp 7em vẫn căn phải');
  assert.match(block, /\.header-row \{ gap: 0 6px; \}/);
  assert.doesNotMatch(css, /\.level-nav|\.chip\b|\.level-bar \{ position: sticky/, 'bỏ CSS dải level cũ');
  // header trong suốt trên banner trang chủ: nút dropdown cùng kiểu nút ふりがな (chuyển sang home.css, chỉ trang chủ có on-hero)
  const home = src('src/assets/home.css');
  // SPEC-19 AC-19-5 (thay nền trắng .14 của SPEC-12): nút trên banner nền tối mờ để chữ trắng đủ tương phản trên mặt trăng; focus sáng
  assert.match(home, /\.on-hero:not\(\.is-solid\) :is\(\.furi-toggle, \.theme-toggle, summary\) \{ background: rgba\(30, 12, 64, \.6\); color: var\(--on-accent\)/);
  assert.match(home, /\.hero-banner, \.on-hero:not\(\.is-solid\) \{ --focus: #fde68a; \}/);
  assert.match(home, /\.app-ready \.site-header\.on-hero \{ position: fixed; \}/);
  assert.doesNotMatch(css, /on-hero/, 'luật on-hero chỉ còn ở home.css');
  assert.ok(site30['index.html'].includes('assets/home.css"') && site30['index.html'].includes('<header class="site-header on-hero">'), 'trang chủ tải home.css');
});

test('AC-12-4: app.mjs không còn dải level, đặt --hdr-h và --hdr theo chiều cao header, gọi levelMenu', () => {
  const app = src('src/assets/js/app.mjs');
  assert.doesNotMatch(app, /level-bar|levelBar/);
  assert.match(app, /for \(const v of \['--hdr-h', '--hdr'\]\) document\.documentElement\.style\.setProperty\(v, `\$\{header\.offsetHeight\}px`\)/);
  assert.match(app, /import \{[^}]*\blevelMenu\b[^}]*\} from '\.\/core\.mjs'/);
  assert.match(app, /\nlevelMenu\(document\);\n/);
});

test('AC-12-5: matchSet — số khớp đúng số bộ, chữ khớp tên bỏ dấu, rỗng khớp mọi bộ', () => {
  const ids = Array.from({ length: 30 }, (_, i) => `de-${i + 1}`);
  const hits = (q) => ids.filter((id) => matchSet(id, `Đề ${id.slice(3)}`, q));
  for (const q of ['12', ' 12 ', 'Đề 12', 'đề  12', 'bộ  đề 12', 'đề12', 'de 12', 'DE12', 'bộ đề 12', 'Bo de 12', 'Bộ Đề12']) assert.deepEqual(hits(q), ['de-12'], q);
  assert.deepEqual(hits('1'), ['de-1'], '"1" không ra Đề 10–19');
  assert.deepEqual(hits('99'), []);
  assert.deepEqual(hits(''), ids);
  assert.deepEqual(hits('   '), ids);
  assert.equal(hits('Đề').length, 30, 'chữ: tên chứa câu tìm');
  assert.equal(hits('de').length, 30, 'bỏ dấu, đ = d');
  assert.deepEqual(hits('xyz'), []);
  assert.equal(matchSet('de-3', 'Đề 3 · Hội nghị', 'hoi nghi'), true, 'tên bỏ dấu, không phân biệt hoa thường');
  assert.equal(matchSet('de-mau', 'Đề mẫu', '1'), false);
});

test('AC-12-5, AC-12-7: /thi-thu/ có ô tìm có nhãn và thanh phân trang, hidden trong HTML; mọi thẻ bộ đề hiện khi không JS', () => {
  const html = site30['thi-thu/index.html'];
  assert.ok(html.includes('<p class="set-search" data-set-search hidden><label for="set-q">Tìm bộ đề</label> <input id="set-q" type="search"'));
  // SPEC-19 AC-19-6: ô tìm là ô nhập thật (không mang lớp .btn), placeholder đủ tương phản, cao ≥ 44px
  assert.ok(!/<input id="set-q"[^>]*class="btn/.test(html), 'ô tìm không mang lớp .btn');
  const mockCss = src('src/assets/mock.css');
  assert.match(mockCss, /\.set-search input \{[^}]*min-height: 44px; padding: 8px 14px; border: 1px solid var\(--line\); border-radius: 12px/);
  assert.match(mockCss, /\.set-search input::placeholder \{ color: var\(--muted\); opacity: 1; \}/);
  assert.ok(html.includes('<nav class="set-pager" data-set-pager aria-label="Phân trang bộ đề" hidden></nav>'));
  assert.ok(html.indexOf('data-set-search') < html.indexOf('data-set-filter') && html.indexOf('data-set-filter') < html.indexOf('data-set-card'), 'ô tìm → bộ lọc → thẻ');
  assert.ok(html.lastIndexOf('data-set-card') < html.indexOf('data-set-pager'), 'thanh phân trang sau lưới thẻ');
  const cards = [...html.matchAll(/<section class="mode-card set-card" data-set-card="([^"]+)"([^>]*)>/g)];
  assert.deepEqual(cards.map((m) => m[1]), Array.from({ length: 30 }, (_, i) => `de-${i + 1}`), 'đủ 30 thẻ, đúng thứ tự');
  assert.ok(cards.every((m) => !m[2].includes('hidden')), 'không thẻ nào hidden');
  for (let i = 1; i <= 30; i++) assert.ok(html.includes(`href="/bjt-learn/thi-thu/de-${i}/"`), `liên kết Đề ${i}`);
  assert.ok(/<section class="mode-card" aria-labelledby="m-quick">/.test(html), 'thẻ Thi nhanh không phải thẻ bộ đề');
  // chưa có bộ phát hành: không có ô tìm/phân trang
  const none = siteWith(0)['thi-thu/index.html'];
  assert.ok(!none.includes('data-set-search') && !none.includes('data-set-pager'));
});

test('AC-12-6, AC-12-9: pageOf cắt 6 bộ mỗi trang, kẹp số trang; 30 bộ → 5 trang', () => {
  const ids = Array.from({ length: 30 }, (_, i) => `de-${i + 1}`);
  assert.equal(PAGE_SIZE, 6);
  assert.deepEqual(pageOf(ids, 1), { page: 1, pages: 5, ids: ids.slice(0, 6) });
  assert.deepEqual(pageOf(ids, 5).ids, ids.slice(24, 30));
  assert.equal(pageOf(ids, 9).page, 5, 'kẹp trên');
  assert.equal(pageOf(ids, 0).page, 1, 'kẹp dưới');
  assert.equal(pageOf(ids, -3).page, 1);
  assert.deepEqual(pageOf(ids.slice(0, 7), 2).ids, ['de-7']);
  assert.deepEqual(pageOf([], 3), { page: 1, pages: 1, ids: [] });
  assert.equal(pageOf(Array(50).fill('x'), 1).pages, 9);
});

/** DOM giả cho trang chọn: n thẻ, bộ lọc, ô tìm, thanh phân trang (innerHTML → nút có aria-current). */
function fakeChooser(n, { search = true, pager = true } = {}) {
  const cards = Array.from({ length: n }, (_, i) => {
    const id = `de-${i + 1}`;
    const h2 = { textContent: `Đề ${i + 1}` };
    return { dataset: { setCard: id }, hidden: false, querySelector: (sel) => (sel === 'h2' ? h2 : { hidden: true, textContent: '' }) };
  });
  const btns = ['all', 'todo', 'done'].map((f) => ({ dataset: { f }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }));
  const count = { textContent: '' };
  const ev = {};
  const bar = { hidden: true, querySelectorAll: () => btns, querySelector: () => count, addEventListener: (_, fn) => { ev.filter = fn; } };
  const input = { value: '' };
  const sb = { hidden: true, scrolled: null, querySelector: () => input, addEventListener: (_, fn) => { ev.input = fn; }, scrollIntoView(o) { this.scrolled = o; } };
  // mỗi lần vẽ lại (gán innerHTML) là một nút mới: focus phải đặt vào nút của lần vẽ sau cùng
  let current = null;
  const pg = {
    hidden: true, html: '', addEventListener: (_, fn) => { ev.page = fn; },
    get innerHTML() { return this.html; },
    set innerHTML(v) { this.html = v; current = { label: v.match(/aria-current="page">([^<]+)</)?.[1], focused: false, focus() { this.focused = true; } }; },
    querySelector: (sel) => (sel === '[aria-current]' && pg.html.includes('aria-current="page"') ? current : null),
  };
  const map = { '[data-set-filter]': bar, '[data-set-search]': search ? sb : null, '[data-set-pager]': pager ? pg : null };
  const rootEl = { querySelectorAll: () => cards, querySelector: (sel) => map[sel] ?? null };
  const shown = () => cards.filter((c) => !c.hidden).map((c) => c.dataset.setCard);
  const buttons = () => [...pg.innerHTML.matchAll(/<button class="btn small" data-p=(-?\d+)([^>]*)>([^<]+)<\/button>/g)].map((m) => `${m[3]}${m[2].includes('disabled') ? '(off)' : ''}${m[2].includes('aria-current="page"') ? '*' : ''}`);
  return { cards, btns, count, ev, bar, input, sb, pg, current: () => current, rootEl, shown, buttons };
}

test('AC-12-6: mountChooser — phân trang 6 bộ, Trước/Sau disabled đúng, aria-current, focus + cuộn khi bấm trang', () => {
  const f = fakeChooser(30);
  mountChooser(f.rootEl, []);
  assert.equal(f.sb.hidden, false, 'JS hiện ô tìm');
  assert.equal(f.pg.hidden, false, '5 trang: hiện thanh phân trang');
  assert.deepEqual(f.shown(), ['de-1', 'de-2', 'de-3', 'de-4', 'de-5', 'de-6']);
  assert.deepEqual(f.buttons(), ['Trước(off)', '1*', '2', '3', '4', '5', 'Sau']);
  assert.equal(f.count.textContent, '30/30 bộ');
  assert.equal(f.current().focused, false, 'lần vẽ đầu không cướp focus');
  f.ev.page({ target: { closest: () => ({ dataset: { p: '3' } }) } });
  assert.deepEqual(f.shown(), ['de-13', 'de-14', 'de-15', 'de-16', 'de-17', 'de-18']);
  assert.deepEqual(f.buttons(), ['Trước', '1', '2', '3*', '4', '5', 'Sau']);
  assert.deepEqual([f.current().label, f.current().focused], ['3', true], 'focus về nút trang hiện tại của thanh vừa vẽ lại');
  assert.deepEqual(f.sb.scrolled, { block: 'nearest' }, 'đưa ô tìm vào khung nhìn');
  f.ev.page({ target: { closest: () => ({ dataset: { p: '6' } }) } }); // "Sau" ở trang cuối không thể bấm (disabled); số vượt vẫn kẹp
  f.ev.page({ target: { closest: () => ({ dataset: { p: '5' } }) } });
  assert.deepEqual(f.shown(), ['de-25', 'de-26', 'de-27', 'de-28', 'de-29', 'de-30']);
  assert.deepEqual(f.buttons(), ['Trước', '1', '2', '3', '4', '5*', 'Sau(off)']);
  f.ev.page({ target: { closest: () => null } }); // bấm vào khoảng trống của thanh
  assert.deepEqual(f.shown(), ['de-25', 'de-26', 'de-27', 'de-28', 'de-29', 'de-30']);
});

test('AC-12-6: tìm + lọc + phân trang kết hợp, đổi tìm/lọc về trang 1, dòng đếm và "Không có bộ đề khớp", ≤ 1 trang thì ẩn thanh', () => {
  const f = fakeChooser(30);
  const history = [3, 8, 9, 10, 11, 12, 20, 25].map((k, i) => ({ set: `de-${k}`, finishedAt: i + 1, correct: 40, total: 80 }));
  mountChooser(f.rootEl, history);
  f.ev.page({ target: { closest: () => ({ dataset: { p: '2' } }) } });
  f.input.value = 'Đề 12';
  f.ev.input();
  assert.deepEqual(f.shown(), ['de-12']);
  assert.equal(f.count.textContent, '1/30 bộ');
  assert.equal(f.pg.hidden, true, '1 trang: ẩn thanh phân trang');
  f.input.value = 'xyz';
  f.ev.input();
  assert.deepEqual(f.shown(), []);
  assert.equal(f.count.textContent, 'Không có bộ đề khớp');
  f.input.value = '';
  f.ev.input();
  f.ev.page({ target: { closest: () => ({ dataset: { p: '4' } }) } });
  f.ev.filter({ target: { closest: () => f.btns[2] } }); // Đã làm: 8 bộ → 2 trang, về trang 1
  assert.deepEqual(f.shown(), ['de-3', 'de-8', 'de-9', 'de-10', 'de-11', 'de-12']);
  assert.deepEqual(f.buttons(), ['Trước(off)', '1*', '2', 'Sau']);
  assert.equal(f.count.textContent, '8/30 bộ');
  assert.deepEqual(f.btns.map((b) => b.attrs['aria-pressed']), ['false', 'false', 'true']);
  f.input.value = 'de 2'; // trong số đã làm: không có Đề 2
  f.ev.input();
  assert.deepEqual(f.shown(), []);
  f.input.value = '20';
  f.ev.input();
  assert.deepEqual(f.shown(), ['de-20']);
  f.ev.filter({ target: { closest: () => f.btns[1] } }); // Chưa làm + "20": không có
  assert.equal(f.count.textContent, 'Không có bộ đề khớp');
});

test('AC-12-6, AC-12-7: mountChooser không có ô tìm/thanh phân trang (HTML cũ) vẫn lọc; ≤ 6 bộ thì thanh ẩn', () => {
  const f = fakeChooser(9, { search: false, pager: false });
  assert.doesNotThrow(() => mountChooser(f.rootEl, []));
  assert.deepEqual(f.shown(), ['de-1', 'de-2', 'de-3', 'de-4', 'de-5', 'de-6'], 'vẫn phân trang theo 6 bộ');
  const g = fakeChooser(5);
  mountChooser(g.rootEl, []);
  assert.equal(g.pg.hidden, true);
  assert.deepEqual(g.shown(), ['de-1', 'de-2', 'de-3', 'de-4', 'de-5']);
});

test('AC-12-8: trang chủ giữ 3 thẻ, bộ chưa phát hành ghi "Sắp phát hành" không liên kết; bộ nháp không lên /thi-thu/', () => {
  const home = siteWith(2)['index.html'];
  const tiles = [...home.matchAll(/<li class="set-tile( is-soon)?"><b class="set-name">(Đề \d+)<\/b>[\s\S]*?<\/li>/g)];
  assert.deepEqual(tiles.map((m) => m[2]), ['Đề 1', 'Đề 2', 'Đề 3']);
  assert.ok(tiles[2][1] && tiles[2][0].includes('<span class="set-soon">Sắp phát hành</span>') && !tiles[2][0].includes('href='), 'Đề 3 sắp phát hành');
  assert.ok(!tiles[0][1] && tiles[0][0].includes('href="/bjt-learn/thi-thu/de-1/"'));
  const draft = { ...clonedSet('de-3', practice), draft: true };
  const chooser = Object.fromEntries(buildSite({ ...content, sets: setsFor([clonedSet('de-1', practice), clonedSet('de-2', practice), draft]) }, { siteUrl: SUB }).map((f) => [f.path, f.content]))['thi-thu/index.html'];
  assert.deepEqual([...chooser.matchAll(/data-set-card="([^"]+)"/g)].map((m) => m[1]), ['de-1', 'de-2'], '/thi-thu/ không có thẻ bộ nháp');
  const { sets } = releasableSets([clonedSet('de-1', practice), clonedSet('de-2', practice), draft], { draft: false });
  assert.ok(!sets.some((st) => st.draft === true), 'build thường không phát hành bộ nháp');
});
