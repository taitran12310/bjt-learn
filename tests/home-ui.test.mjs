// SPEC-16: hàm thuần của trang chủ (kiểm tra âm thanh AC-16-6, lịch sử gần đây AC-16-8) và cấu trúc HTML dựng trực tiếp.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { audioProblem, recentLabel, recentRows, AUDIO_TEXT } from '../src/assets/js/home.mjs';
import { loadContent } from '../scripts/lib/load.mjs';
import { buildSite } from '../src/lib/site.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const v = (name, lang) => ({ name, lang });

test('AC-16-6: trạng thái kiểm tra âm thanh theo API và giọng có trên máy', () => {
  assert.equal(audioProblem(false, []), 'Trình duyệt không đọc được');
  assert.equal(audioProblem(true, [v('Samantha', 'en-US'), v('Thomas', 'fr-FR')]), 'Máy chưa có giọng tiếng Nhật');
  assert.equal(audioProblem(true, [v('Samantha', 'en-US'), v('Kyoko', 'ja-JP')]), null, 'có giọng ja: đọc thử được');
  assert.equal(audioProblem(true, []), null, 'danh sách giọng chưa nạp: vẫn thử đọc (lang ja-JP)');
  assert.match(AUDIO_TEXT, /^[\u3000-\u30ff\u4e00-\u9fff。]+$/, 'câu thử là tiếng Nhật');
  const src = readFileSync(new URL('../src/assets/js/home.mjs', import.meta.url), 'utf8');
  assert.match(src, /u\.onend = \(\) => say\('Sẵn sàng', true\)/);
  assert.match(src, /u\.onerror = \(\) => say\('Không phát được'\)/);
  assert.match(src, /btn\.closest\('\.audio-check'\)\.hidden = false/, 'nút chỉ hiện khi có JS');
});

test('AC-16-8: 3 lần thi mới nhất, tên theo bộ, đúng/tổng, không điểm ước lượng', () => {
  const h = [
    { id: 'a', set: 'de-2', finishedAt: 100, correct: 50, total: 80 },
    { id: 'b', set: 'quick', finishedAt: 400, correct: 9, total: 12 },
    { id: 'c', mode: 'real', finishedAt: 300, correct: 40, total: 80 },
    { id: 'd', set: 'de-12', finishedAt: 200, correct: 61, total: 80 },
    { bad: true },
  ];
  assert.deepEqual(recentRows(h), [
    { label: 'Thi nhanh', at: 400, correct: 9, total: 12 },
    { label: 'Thi thử', at: 300, correct: 40, total: 80 },
    { label: 'Đề 12', at: 200, correct: 61, total: 80 },
  ]);
  assert.deepEqual(recentRows([{ id: 'x', set: 'de-1', correct: 1, total: 2 }]), [], 'bản ghi thiếu thời điểm: bỏ qua (không hiện Invalid Date)');
  assert.deepEqual(recentRows(null), []);
  assert.deepEqual(recentRows('x'), []);
  assert.equal(recentLabel({ mode: 'quick' }), 'Thi nhanh');
  const src = readFileSync(new URL('../src/assets/js/home.mjs', import.meta.url), 'utf8');
  assert.match(src, /box\.hidden = !rows\.length/, 'không có bản ghi thì vẫn ẩn');
  assert.match(src, /if \(box && store\.available\(\)\)/, 'không đọc được localStorage thì giữ ẩn');
  assert.match(src, /<span>đúng \$\{r\.correct\}\/\$\{r\.total\}<\/span><\/li>/, 'dòng chỉ có số câu đúng');
  assert.doesNotMatch(src, /IRT|\/800|level ước/);
});

test('AC-16-1/7: banner không còn mũi tên xuống; thẻ bộ đề có nhãn số dạng câu lấy từ facts', () => {
  const content = loadContent(root);
  const home = buildSite({ ...content, sets: [] }, { siteUrl: 'https://example.test/bjt-learn/' }).find((f) => f.path === 'index.html').content;
  assert.doesNotMatch(home, /hero-down/);
  const n = content.facts.structure.parts.reduce((a, p) => a + p.types.length, 0);
  assert.equal((home.match(new RegExp(`<span class="set-tags"><span>${n} dạng câu</span><span>Có giải thích</span></span>`, 'g')) || []).length, 3);
});

test('AC-16-13: kế hoạch hình có nhóm E (nét mảnh trang trí), không thêm file hình', () => {
  const doc = readFileSync(new URL('../docs/ui-ux-phan-tich-va-ke-hoach-hinh.md', import.meta.url), 'utf8');
  for (const id of ['E1', 'E2', 'E3']) assert.match(doc, new RegExp(`^\\| ${id} \\| \`src/assets/img/deco/[^|]+\\|[^|]+\\| [^|]*KB[^|]*\\|[^|]+\\|[^|]+\\|$`, 'm'), id);
  assert.match(doc, /7\. E1–E2/);
});
