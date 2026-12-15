// Xuất hàng đợi kiểm định: mọi mục (từ vựng + câu hỏi) kèm hash nội dung hiện tại.
// Reviewer đọc docs/content-review/_queue.json và ghi kết quả vào docs/content-review/<reviewer>.json.
//   node scripts/review-export.mjs                    câu luyện + câu của bộ đề không nháp
//   node scripts/review-export.mjs --set de-1         chỉ câu của một bộ đề (kể cả bộ nháp)
//   node scripts/review-export.mjs --set de-1 --batch 2   lô thứ 2 (mỗi lô ≤ 20 câu, SPEC-5)
//   node scripts/review-export.mjs --prepass --set de-1   câu có hình chờ ảnh của bộ: duyệt trước chữ + prompt cảnh (SPEC-7 AC-7-12),
//                                                          hash = prepassHash; kết quả ghi vào docs/content-review/prepass-<a|b>.json
//   node scripts/review-export.mjs --chat            mục của Knowledge Graph hội thoại (SPEC-3): Situation/Expression/Mistake/Role/KeigoType,
//                                                          hash = chatItemHash (node + cạnh gắn với nó)
// Ngoài --prepass, câu trỏ khoá chờ ảnh (chưa có ảnh) không có hash nên không xuất: duyệt chính thức cùng ảnh thật (SPEC-5).
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadContent } from './lib/load.mjs';
import { itemHash, pendingScene } from '../src/lib/canonical.mjs';
import { sceneShas } from '../src/lib/art.mjs';
import { prepassHash } from '../src/lib/scale.mjs';
import { chatReviewNodes, chatHashContent, chatItemHash } from '../src/lib/chat-kg.mjs';

const BATCH_SIZE = 20;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const onlySet = opt('--set');
const batch = Number(opt('--batch')) || 0;
const { levels, images, sets, mockScenes, chat, sceneFiles } = loadContent(root);
const shas = sceneShas(images, sceneFiles);
const entry = (kind, item, where) => {
  const { review, ...content } = item;
  return { itemId: item.id, hash: itemHash(item, shas), ...where, kind, item: content };
};
const practice = onlySet ? [] : levels.flatMap((level) =>
  [...level.vocab.map((v) => ['vocab', v]), ...level.questions.map((q) => ['question', q])].map(([kind, item]) => entry(kind, item, { level: level.id })));
const chosen = onlySet ? sets.filter((st) => st.id === onlySet) : sets.filter((st) => st.draft !== true);
if (onlySet && !chosen.length) throw new Error(`Không có bộ đề ${onlySet} trong src/content/mock-sets/`);
const skipped = [];
// Chia lô theo thứ tự câu trong bộ TRƯỚC khi bỏ câu chờ ảnh, để lô k luôn là cùng các câu dù ảnh đến lúc nào.
let setQs = chosen.flatMap((st) => st.questions.map((q) => [st, q]));
if (batch) setQs = setQs.slice((batch - 1) * BATCH_SIZE, batch * BATCH_SIZE);
const setItems = setQs.filter(([, q]) => {
  const art = pendingScene(q, shas);
  if (art) skipped.push(`${q.id} (${art})`);
  return !art;
}).map(([st, q]) => entry('question', q, { set: st.id }));
const prepass = args.includes('--prepass');
if (prepass && !onlySet) throw new Error('--prepass cần --set de-<số>');
// Pre-pass: câu chờ ảnh của bộ, kèm prompt cảnh (MOCK_SCENES) để reviewer đối chiếu chữ ↔ mô tả ↔ prompt.
const prepassItems = setQs.filter(([, q]) => pendingScene(q, shas)).map(([st, q]) => {
  const { review, ...content } = q;
  const prompt = mockScenes[q.scene.art];
  return { itemId: q.id, hash: prepassHash(q, prompt), set: st.id, kind: 'prepass', item: content, prompt: prompt ?? null };
});
const chatItems = args.includes('--chat') && chat
  ? chatReviewNodes(chat).map((n) => ({ itemId: n.id, hash: chatItemHash(chat, n), kind: `chat-${n.type}`, item: chatHashContent(chat, n) }))
  : null;
const queue = chatItems ?? (prepass ? prepassItems : [...practice, ...setItems]);
const dir = join(root, 'docs', 'content-review');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, '_queue.json'), `${JSON.stringify(queue, null, 2)}\n`);
console.log(`Đã xuất ${queue.length} mục vào docs/content-review/_queue.json`);
if (!prepass && skipped.length) console.log(`Bỏ qua ${skipped.length} câu chờ ảnh (duyệt khi đã có ảnh): ${skipped.join(', ')}`);
