// Kiểm dữ liệu.
//   node scripts/validate.mjs              kiểm đầy đủ (kể cả kiểm định 2 reviewer)
//   node scripts/validate.mjs --draft      chỉ kiểm cấu trúc toàn bộ
//   node scripts/validate.mjs --level j4   chỉ kiểm cấu trúc một level (khi đang soạn)
//   node scripts/validate.mjs --set de-1   chỉ kiểm cấu trúc một bộ đề (nhận khoá chờ ảnh) + trùng lặp với câu khác (SPEC-5)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadContent } from './lib/load.mjs';
import { validateContent, validateLevel, validateMockSets, releasableSets } from '../src/lib/schema.mjs';
import { sceneShas } from '../src/lib/art.mjs';
import { scaleErrors } from '../src/lib/scale.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const levelIdx = args.indexOf('--level');
const setIdx = args.indexOf('--set');

let errors;
let okMessage;
if (levelIdx >= 0) {
  const id = args[levelIdx + 1];
  const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
  const level = read(`src/content/levels/${id}.json`);
  errors = validateLevel(level, read('src/content/facts.json'));
  const ids = [...(level.vocab || []), ...(level.questions || [])].map((x) => x.id);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dup.length) errors.push(`id bị trùng: ${[...new Set(dup)].join(', ')}`);
  okMessage = `✓ Cấu trúc ${id}.json hợp lệ.`;
} else if (setIdx >= 0) {
  const id = args[setIdx + 1];
  const c = loadContent(root);
  const others = c.sets.filter((st) => st.id !== id);
  const target = c.sets.find((st) => st.id === id);
  if (!target) errors = [`không có src/content/mock-sets/${id}.json`];
  else {
    // Bộ khác chỉ dùng để so trùng; lỗi của chúng không tính ở đây.
    const shas = sceneShas(c.images, c.sceneFiles);
    const opts = { practice: c.levels.flatMap((l) => l.questions), siteName: c.site.name, pendingScenes: c.pendingScenes, shas, sceneFiles: c.sceneFiles };
    const otherErrors = new Set(validateMockSets(others, opts));
    errors = validateMockSets([...others, target], opts).filter((e) => !otherErrors.has(e));
    // SPEC-7 (1a): tình huống, trùng chéo trường, trùng gần, vị trí đáp án — chỉ lỗi mà bộ này thêm vào.
    const otherScale = new Set(scaleErrors(others, c.scale, { practice: opts.practice }));
    errors.push(...scaleErrors([...others, target], c.scale, { practice: opts.practice }).filter((e) => !otherScale.has(e)));
  }
  okMessage = `✓ Cấu trúc ${id}.json hợp lệ (nhận khoá chờ ảnh; chưa kiểm định).`;
} else {
  const draft = args.includes('--draft');
  const c = loadContent(root);
  errors = validateContent(c, { requireReview: !draft, draft, pendingScenes: c.pendingScenes });
  okMessage = draft ? '✓ Cấu trúc dữ liệu hợp lệ (bản nháp, chưa kiểm định).' : '✓ Dữ liệu hợp lệ và đã kiểm định đầy đủ.';
  if (!draft && !errors.length) {
    const rel = releasableSets(c.sets, { reports: c.reports, shas: sceneShas(c.images, c.sceneFiles), samples: c.scale?.samples });
    okMessage += rel.sets.length ? ` ${rel.sets.length} bộ đề sẵn sàng phát hành.` : ` Bộ đề chưa phát hành (${rel.reasons.join('; ')}).`;
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} lỗi dữ liệu:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
console.log(okMessage);
