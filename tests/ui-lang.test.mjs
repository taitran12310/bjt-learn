// SPEC-21: chữ Nhật trong nội dung tiếng Việt có lang="ja" trên mọi trang; hàm tagJa giữ nguyên chữ, script, thuộc tính.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../scripts/lib/load.mjs';
import { buildSite } from '../src/lib/site.mjs';
import { tagJa } from '../src/lib/render/ja.mjs';
import { byTypeTable } from '../src/assets/js/sets.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(root, p), 'utf8');
const pages = buildSite(loadContent(root), { siteUrl: 'https://example.github.io/bjt-learn/' }).filter((f) => f.path.endsWith('.html'));
const VOID = new Set(['meta', 'link', 'img', 'br', 'input', 'hr']);

/** Bộ quét riêng của test (không dùng lại mã của tagJa): các đoạn chữ Nhật hiển thị có ngôn ngữ gần nhất không phải ja. */
function missing(html) {
  const body = html.slice(html.indexOf('<body'), html.indexOf('</body>')).replace(/<(script|style|svg|option)\b[\s\S]*?<\/\1>/g, '');
  const stack = [];
  const out = [];
  for (const m of body.matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*)>|([^<]+)/gi)) {
    if (m[4]) {
      const lang = stack.findLast((x) => x.lang)?.lang;
      if (lang !== 'ja' && /[々\u3041-\u30ff\u3400-\u9fff]/.test(m[4])) out.push(m[4].trim().slice(0, 60));
    } else if (m[1]) {
      const last = stack.pop();
      assert.equal(last?.t, m[2], 'thẻ đóng khớp thẻ mở');
    } else if (!VOID.has(m[2]) && !m[3].endsWith('/')) stack.push({ t: m[2], lang: / lang="([^"]*)"/.exec(m[3])?.[1] });
  }
  return out;
}

test('AC-21-1, AC-21-2: mọi trang (mọi bộ đề trong nội dung) không còn chữ Nhật thiếu lang="ja"', () => {
  assert.ok(pages.length >= 20);
  for (const f of pages) assert.deepEqual(missing(f.content), [], f.path);
  // bộ quét bắt được lỗi thật
  assert.equal(missing('<body><p>từ 会議</p></body></html>').length, 1);
  assert.match(src('src/lib/render/layout.mjs'), /return tagJa\(`<!DOCTYPE html>/, 'gắn ở khung trang chung');
});

test('AC-21-3: tagJa giữ nguyên chữ, script, style, svg, title, option, thuộc tính; không lồng lang="ja"', () => {
  const s = '<!DOCTYPE html><html lang="vi"><head><title>題</title><script type="application/ld+json">{"a":"会議 <b>"}</script><style>.x::after{content:"字"}</style></head>'
    + '<body><p title="会議 > 部">Họp 会議 nhé</p><svg><text>売上</text></svg><select><option>部</option></select><p lang="ja">部長<b>課長</b></p><br>営業部</body></html>';
  const t = tagJa(s);
  assert.equal(t.replace(/<span lang="ja">([^<]*)<\/span>/g, '$1'), s, 'bỏ thẻ ra thì y nguyên');
  assert.equal((t.match(/<span lang="ja">/g) || []).length, 2, 'chỉ 会議 và 営業部');
  assert.ok(t.includes('Họp <span lang="ja">会議</span> nhé') && t.includes('<br><span lang="ja">営業部</span>'));
  assert.equal(tagJa(t), t, 'chạy lại không đổi');
  // trong vùng ja có phần tử lang="vi" thì chữ Nhật ở đó lại được gắn
  assert.equal(tagJa('<div lang="ja">部<i lang="vi">sếp 部長</i></div>'), '<div lang="ja">部<i lang="vi">sếp <span lang="ja">部長</span></i></div>');
  for (const f of pages) {
    assert.doesNotMatch(f.content, /<span lang="ja"><span lang="ja">/, f.path);
    for (const m of f.content.matchAll(/<script type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) { JSON.parse(m[1]); assert.ok(!m[1].includes('<span lang'), f.path); }
  }
});

test('AC-21-4: một cụm nằm trong một thẻ (số, dấu chấm giữa, một dấu cách)', () => {
  const tags = (s) => [...tagJa(s).matchAll(/<span lang="ja">([^<]*)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(tags('phần 第1部 聴解, nghe'), ['第1部 聴解']);
  assert.deepEqual(tags('sách 『BJTビジネス日本語能力テスト 公式模擬テスト&amp;ガイド』'), ['ビジネス日本語能力テスト 公式模擬テスト', 'ガイド']);
  assert.deepEqual(tags('技術・人文知識・国際業務, 経営・管理 và 特定活動46号'), ['技術・人文知識・国際業務', '経営・管理', '特定活動46号']);
  assert.deepEqual(tags('佐々木 và 〜ております.'), ['佐々木', '〜ております']);
  assert.deepEqual(tags('5 câu · không có chữ Nhật 「」'), []);
});

test('AC-21-5: chữ Nhật do JS chèn vào có lang="ja" (bảng dạng câu, lịch sử, hội thoại)', () => {
  assert.match(byTypeTable([{ type: '場面把握', correct: 1, total: 5 }]), /<span lang="ja">場面把握<\/span>/);
  assert.match(src('src/assets/js/history.mjs'), /byTypeTable\(typeStats\(rows\)/);
  const ui = src('src/assets/js/chat-ui.mjs');
  // lấy đúng hàm vi() của trang để chạy
  const esc = (s) => s;
  const vi = new Function('esc', `${ui.match(/const JA = .*;/)[0]}\n${ui.match(/const vi = .*;/)[0]}\nreturn vi;`)(esc);
  assert.equal(vi('chào 「いつもお世話になっております」 với khách さくら物産.'), 'chào 「<span lang="ja">いつもお世話になっております</span>」 với khách <span lang="ja">さくら物産</span>.');
  assert.equal(vi('không có'), 'không có');
  assert.ok(ui.includes('const ja = (t) => `<span lang="ja">${ruby(t)}</span>`;'));
  // vùng aria-live chép HTML nên giữ lang="ja"; textContent sẽ làm mất
  assert.match(ui, /live\.innerHTML = /);
  assert.doesNotMatch(ui, /live\.textContent/);
  assert.doesNotMatch(ui, /esc\((?:r\.explain|r\.label|e\.vi|b\.vi|t\.goal|s\.context|s\.titleVi|result\.item\.vi)\)/, 'mọi lời tiếng Việt đi qua vi()');
});
