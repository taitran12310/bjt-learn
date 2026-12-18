// SPEC-15: giọng đọc theo người nói. Hàm thuần của trình phát, thẻ câu dựng trong bộ nhớ và mã đọc từng lời.
// Giọng/cao độ thật của từng lời được ghi trên trình duyệt pane (bằng chứng cổng test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { whoAt, maleVoice, playerInit } from '../src/assets/js/player.mjs';
import { questionCard } from '../src/lib/render/components.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(root, p), 'utf8');
const ctx = { sceneFiles: {}, urls: { path: (p) => `/${p}` } };
const names = { 総合聴解: 'Nghe tổng hợp', 状況把握: 'Nắm bắt tình trạng' };
const q = (part, audio) => ({ id: 'x', type: part === 1 ? '総合聴解' : '状況把握', part, stem: '{何|なに}ですか。',
  options: ['あ', 'い', 'う', 'え'], answer: 0, explanation: { correct: 'Vì…', options: ['a', 'b', 'c', 'd'] }, audio });
const L = (speaker, text) => ({ speaker, text });
const attr = (html, n) => (new RegExp(` data-${n}="([^"]*)"`).exec(html) || [])[1];

test('AC-15-1: tốc độ mặc định 1×', () => {
  assert.equal(playerInit(2).rate, 1);
});

test('AC-15-2: data-who một ký tự m/f mỗi lời của data-speak, chỉ khi có lời 男', () => {
  const p1 = questionCard(ctx, q(1, [L('ナレーター', '{会議|かいぎ}です。'), L('男', 'はい。'), L('女', 'ええ。'), L('ナレーター', '{何|なに}ですか。')]), { index: 1, names });
  const speak = JSON.parse(attr(p1, 'speak').replace(/&quot;/g, '"'));
  assert.equal(attr(p1, 'who'), 'fmff' + 'ffff', 'phương án phần 1 đọc bằng giọng mặc định');
  assert.equal(attr(p1, 'who').length, speak.length);
  const p2 = questionCard(ctx, q(2, [L('女', 'はい。'), L('男', 'ええ。')]), { index: 2, names });
  assert.equal(attr(p2, 'who'), 'fm');
  const none = questionCard(ctx, q(2, [L('女', 'はい。'), L('ナレーター', 'ええ。')]), { index: 3, names });
  assert.equal(attr(none, 'who'), undefined, 'không có lời 男: giữ như cũ');
  // câu dẫn tách sang data-intro (SPEC-14): không có ký tự trong data-who
  const INTRO = '{写真|しゃしん}を{見|み}てください。';
  const mock = questionCard(ctx, q(1, [L('ナレーター', INTRO), L('男', 'はい。')]), { index: 4, names, mode: 'mock', intro: INTRO });
  assert.ok(mock.includes('data-intro='));
  assert.equal(attr(mock, 'who'), 'mffff');
  assert.equal(JSON.parse(attr(mock, 'speak').replace(/&quot;/g, '"')).length, 5);
});

test('AC-15-3: whoAt tính từ cuối, câu dẫn chèn ở đầu không có người nói', () => {
  assert.deepEqual([0, 1, 2].map((i) => whoAt('mf', 2, i)), ['m', 'f', undefined]);
  assert.deepEqual([0, 1, 2].map((i) => whoAt('mf', 3, i)), [undefined, 'm', 'f'], 'lời 0 là câu dẫn');
  assert.equal(whoAt('', 4, 1), undefined, 'không có data-who: giọng mặc định');
});

test('AC-15-4: maleVoice chọn giọng nam tiếng Nhật, bỏ giọng vui và giọng trùng mặc định', () => {
  const v = (name, lang = 'ja-JP') => ({ name, lang });
  const kyoko = v('Kyoko'), otoya = v('Otoya'), grandpa = v('Grandpa (Japanese (Japan))');
  assert.equal(maleVoice([kyoko, grandpa, v('Rocko (Japanese (Japan))')], kyoko), null, 'máy chỉ có Kyoko + giọng vui: hạ cao độ');
  assert.equal(maleVoice([kyoko, otoya], kyoko), otoya);
  assert.equal(maleVoice([v('Microsoft Ichiro - Japanese'), kyoko], kyoko).name, 'Microsoft Ichiro - Japanese');
  assert.equal(maleVoice([v('Microsoft Keita Online (Natural)', 'ja-JP')], null).name, 'Microsoft Keita Online (Natural)');
  assert.equal(maleVoice([v('Otoya')], v('Otoya')), null, 'giọng nam trùng giọng mặc định: hạ cao độ');
  assert.equal(maleVoice([v('Daniel', 'en-GB'), v('Otoya', 'en-US')], kyoko), null, 'chỉ giọng tiếng Nhật');
  // mã đọc từng lời: lời m dùng giọng nam hoặc pitch 0,7; lời khác giọng mặc định
  const js = src('src/assets/js/player.mjs');
  const loop = js.slice(js.indexOf('for (let i = p.s.index; i < p.lines.length; i++)'), js.indexOf('synth.speak(u);'));
  assert.match(loop, /const m = whoAt\(p\.who, p\.lines\.length, i\) == 'm', mv = m && maleVoice\(synth\.getVoices\(\), p\.voice\);/);
  assert.match(loop, /if \(mv \|\| p\.voice\) u\.voice = mv \|\| p\.voice;/);
  assert.match(loop, /if \(m && !mv\) u\.pitch = 0\.7;/);
  assert.match(js, /who: btn\.dataset\.who \|\| ''/, 'người nói lưu cùng trình phát khi tạo');
});
