// Ghi trường `review` vào mục được đúng 2 reviewer khác người soạn cùng "pass" với hash hiện tại.
// Mục không đạt thì xoá `review` (build sẽ từ chối) và in lý do. Áp dụng cho câu luyện (levels/) và bộ đề (mock-sets/, SPEC-5);
// câu trỏ khoá chờ ảnh chưa có hash nên bỏ qua (giữ nguyên, chưa được verified).
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadContent } from './lib/load.mjs';
import { itemHash, pendingScene } from '../src/lib/canonical.mjs';
import { sceneShas } from '../src/lib/art.mjs';
import { latestRow } from '../src/lib/schema.mjs';
import { chatReviewNodes, chatItemHash } from '../src/lib/chat-kg.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { reports, images, chat, sceneFiles } = loadContent(root);
const shas = sceneShas(images, sceneFiles);
const reviewers = Object.keys(reports).sort();
const levelDir = join(root, 'src', 'content', 'levels');
const setDir = join(root, 'src', 'content', 'mock-sets');
// SPEC-11 v9 AC-11-28: `--only de-<n>` — chỉ ghi review cho câu của bộ đó; không chạm bộ khác, câu luyện hay chat/bjt-kg.json.
const onlyArg = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
if (process.argv.includes('--only') && !/^de-\d+$/.test(onlyArg ?? '')) { console.error('Cần --only de-<n>'); process.exit(1); }
const files = onlyArg ? [join(setDir, `${onlyArg}.json`)] : [
  ...readdirSync(levelDir).filter((f) => f.endsWith('.json')).map((f) => join(levelDir, f)),
  ...(existsSync(setDir) ? readdirSync(setDir).filter((f) => f.endsWith('.json')).map((f) => join(setDir, f)) : []),
];

let verified = 0;
let pending = 0;
const blocked = [];
// Knowledge Graph hội thoại (SPEC-3): hash của node gồm cạnh gắn với nó; ghi vào cùng file.
const chatPath = join(root, 'src', 'content', 'chat', 'bjt-kg.json');
const targets = files.map((path) => {
  const doc = JSON.parse(readFileSync(path, 'utf8'));
  return { path, doc, items: [...(doc.vocab || []), ...(doc.questions || [])], hashOf: (it) => itemHash(it, shas) };
});
if (!onlyArg && chat && existsSync(chatPath)) {
  const doc = JSON.parse(readFileSync(chatPath, 'utf8'));
  targets.push({ path: chatPath, doc, items: chatReviewNodes(doc), hashOf: (it) => chatItemHash(doc, it) });
}
for (const { path, doc: level, items, hashOf } of targets) {
  for (const item of items) {
    if (pendingScene(item, shas)) { pending += 1; delete item.review; continue; }
    const hash = hashOf(item);
    const rows = reviewers
      .filter((r) => r !== item.author)
      .map((r) => latestRow(reports[r], item.id))
      .filter(Boolean);
    const passes = rows.filter((row) => row.result === 'pass' && row.hash === hash);
    if (passes.length >= 2) {
      const chosen = passes.slice(0, 2);
      item.review = {
        status: 'verified',
        by: chosen.map((row) => row.reviewer),
        date: chosen.map((row) => row.date).sort().at(-1),
        hash,
      };
      verified += 1;
    } else {
      delete item.review;
      const why = rows.length === 0
        ? 'chưa có kết quả'
        : rows.map((row) => `${row.reviewer}: ${row.hash !== hash ? 'duyệt bản cũ' : row.result}${row.notes ? ` — ${row.notes}` : ''}`).join(' | ');
      blocked.push(`${item.id}: ${why}`);
    }
  }
  writeFileSync(path, `${JSON.stringify(level, null, 2)}\n`);
}
console.log(`✓ ${verified} mục đã kiểm định.${pending ? ` ${pending} câu chờ ảnh chưa đưa đi kiểm định.` : ''}`);
if (blocked.length) {
  console.log(`✗ ${blocked.length} mục chưa được xuất bản:\n${blocked.map((b) => `  - ${b}`).join('\n')}`);
  process.exitCode = 1;
}
