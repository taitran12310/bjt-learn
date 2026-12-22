// Trang chủ v17 (SPEC-1 AC-1-35): thẻ bộ đề theo danh sách bộ đã phát hành — dựng trực tiếp, không cần build cả trang.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../scripts/lib/load.mjs';
import { buildSite } from '../src/lib/site.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const content = loadContent(root);
const homeOf = (sets) => buildSite({ ...content, sets }, { siteUrl: 'https://example.test/bjt-learn/' }).find((f) => f.path === 'index.html').content;
const tilesOf = (html) => [...html.matchAll(/<li class="set-tile([^"]*)">(.*?)<\/li>/g)].map((m) => ({ cls: m[1], body: m[2] }));

test('chưa phát hành bộ nào: 3 thẻ "Sắp phát hành", không liên kết, vẫn có tên, thanh 3 phần, 80 câu, phút (AC-1-35)', () => {
  const tiles = tilesOf(homeOf([]));
  assert.doesNotMatch(homeOf([]), /Xem tất cả \d+ bộ đề/, 'SPEC-20 AC-20-15: chưa có bộ nào thì không hiện liên kết');
  assert.equal(tiles.length, 4);
  for (const [i, t] of tiles.slice(0, 3).entries()) {
    assert.equal(t.cls, ' is-soon');
    assert.ok(t.body.includes(`<b class="set-name">Đề ${i + 1}</b>`));
    assert.match(t.body, /<span class="set-bar" aria-hidden="true">(<span style="flex:\d+;--c:#[0-9a-f]{6}"><\/span>){3}<\/span>/);
    assert.ok(t.body.includes('80 câu · 45 + 30 + 30 phút'));
    assert.ok(t.body.includes('<span class="set-soon">Sắp phát hành</span>'));
    assert.doesNotMatch(t.body, /href=/);
  }
  assert.match(tiles[3].body, /href="\/bjt-learn\/thi-thu\/#m-quick">Chọn thi nhanh<\/a>/);
});

test('bộ đã phát hành có nút vào bộ, bộ khác vẫn "Sắp phát hành"; chỉ 3 bộ đầu hiện ở trang chủ (AC-1-35)', () => {
  const sets = content.sets.filter((s) => s.id === 'de-2');
  assert.equal(sets.length, 1);
  const tiles = tilesOf(homeOf(sets));
  assert.equal(tiles.length, 4);
  assert.match(tiles[1].body, /<a class="btn ghost" href="\/bjt-learn\/thi-thu\/de-2\/">Bắt đầu Đề 2<\/a>/);
  assert.equal(tiles[1].cls, '');
  for (const i of [0, 2]) assert.ok(tiles[i].body.includes('Sắp phát hành'));
});
