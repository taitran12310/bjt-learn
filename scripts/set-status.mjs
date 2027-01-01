// Bảng trạng thái các bộ đề (SPEC-7 AC-7-12): đang soạn / xong chữ / có hình / phát hành, kèm thông tin lấy mẫu các đợt.
// SPEC-7 v19 / SPEC-11 AC-11-12: hình làm theo từng bộ; imageGate chỉ là thông tin (đợt nào chưa lấy mẫu / lỗi > 5 %),
// không chặn script hình. Chặn phát hành do releasableSets (SPEC-7 mục 3).
//   node scripts/set-status.mjs          in bảng + thông tin lấy mẫu
//   node scripts/set-status.mjs --gate   như trên, thoát mã 1 nếu còn đợt chưa lấy mẫu đủ (chỉ để kiểm tay; không script nào bắt buộc gọi)
//   node scripts/set-status.mjs --why de-4   in mọi lý do bộ de-4 chưa xong chữ
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadContent } from './lib/load.mjs';
import { validateMockSet, validateReview, releasableSets } from '../src/lib/schema.mjs';
import { CHARACTERS, EXTRAS, sceneShas } from '../src/lib/art.mjs';
import { numberedSets, setNumber, setStatus, imageGate, waveOf } from '../src/lib/scale.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const c = loadContent(root);
const shas = sceneShas(c.images, c.sceneFiles);
const released = releasableSets(c.sets, { reports: c.reports, shas, samples: c.scale.samples }).sets.map((st) => st.id);
const ctx = {
  validateReview: (q) => validateReview(q, c.reports, q.id, shas),
  validateSet: (st) => validateMockSet(st, { siteName: c.site.name, pendingScenes: c.pendingScenes, sceneFiles: c.sceneFiles }),
  prepass: c.scale.prepass, mockScenes: c.mockScenes, characters: CHARACTERS, extras: EXTRAS, released,
};
const bank = numberedSets(c.sets).sort((a, b) => setNumber(a.id) - setNumber(b.id));
const rows = bank.map((st) => ({ id: st.id, ...setStatus(st, ctx) }));
const LABEL = { writing: 'đang soạn', 'text-done': 'xong chữ', images: 'có hình', released: 'phát hành' };
const target = c.scale.plan?.targetSets;

const whyIdx = args.indexOf('--why');
if (whyIdx >= 0) {
  const r = rows.find((x) => x.id === args[whyIdx + 1]);
  if (!r) { console.error(`Không có bộ ${args[whyIdx + 1]}`); process.exit(1); }
  console.log(`${r.id}: ${LABEL[r.status]}`);
  for (const reason of r.reasons) console.log(`  - ${reason}`);
  process.exit(0);
}

console.log('Bộ     Đợt  Trạng thái  Câu  Chữ verified  Câu có hình  Pre-pass  Có ảnh  Lý do đầu tiên');
for (const r of rows) {
  const k = r.counts;
  console.log([r.id.padEnd(6), String(waveOf(setNumber(r.id))).padEnd(4), LABEL[r.status].padEnd(11), String(k.questions).padEnd(4),
    `${k.verified - k.imaged}/${k.questions - k.scenes}`.padEnd(13), String(k.scenes).padEnd(12), `${k.prepassed}/${k.scenes}`.padEnd(9),
    `${k.imaged}/${k.scenes}`.padEnd(7), r.reasons[0] ? `${r.reasons[0].slice(0, 70)}${r.reasons.length > 1 ? ` (+${r.reasons.length - 1})` : ''}` : ''].join(' '));
}
const done = rows.filter((r) => r.status !== 'writing').length;
console.log(`\nXong chữ trở lên: ${done}/${target ?? '?'} bộ mục tiêu (src/content/mock-sets/_plan.json).`);
const gate = imageGate(rows, c.scale.samples, c.scale.plan);
if (gate.length) {
  console.log('Đợt chưa lấy mẫu đủ / lỗi > 5 % (thông tin, không chặn làm hình; bộ của đợt đó chưa phát hành):');
  for (const g of gate) console.log(`  - ${g}`);
  if (args.includes('--gate')) process.exit(1);
} else console.log('Mọi đợt mục tiêu đã lấy mẫu đạt.');
