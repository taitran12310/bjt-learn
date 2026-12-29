// Phiếu giao việc cho một bộ đề mới (SPEC-7 mục 1): 80 ô (dạng × level theo khung SPEC-5) × tình huống.
//   node scripts/plan-set.mjs --set de-4             in phiếu (markdown) ra màn hình
//   node scripts/plan-set.mjs --set de-4 --write     ghi bảng assign của bộ vào _topics.json (thay dòng cũ của bộ đó)
//   node scripts/plan-set.mjs --set de-4 --out f.md  ghi phiếu ra file
// Mỗi tình huống ≤ 1 lần trong bộ, mỗi chủ đề ≤ 3 câu, ưu tiên tình huống ít dùng nhất trên toàn ngân hàng.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { QUESTION_TYPES, SET_FRAME, SET_BANDS, setQuestionPrefix } from '../src/lib/schema.mjs';
import { planSet, planAhead } from '../src/lib/scale.mjs';
import { parseRange, batchCap, groupUses, slotTypes, typeUses } from './lib/pipe.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const at = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
const id = at('--set');
if (!/^de-\d+$/.test(id ?? '')) { console.error('Cần --set de-<số>'); process.exit(1); }
const file = join(root, 'src/content/mock-sets/_topics.json');
const topics = JSON.parse(readFileSync(file, 'utf8'));
const prefix = setQuestionPrefix(id);
const BAND_LEVEL = { 'J5–J4': 'J4' };
const slots = Object.keys(QUESTION_TYPES).flatMap((type) => SET_BANDS.flatMap((band, j) => Array(SET_FRAME[type][j]).fill({ type, part: QUESTION_TYPES[type], level: BAND_LEVEL[band] || band })))
  .map((s, i) => ({ ...s, id: `${prefix}${String(i + 1).padStart(2, '0')}` }));
const own = slots.map((s) => s.id);
const planCfg = JSON.parse(readFileSync(join(root, 'src/content/mock-sets/_plan.json'), 'utf8'));
// v9 AC-11-26: --group a-b — mã chung trong nhóm ≤ cap lần, khác dạng (đếm assign của các bộ khác trong nhóm).
const groupSets = at('--group') ? parseRange(at('--group')) : null;
if (at('--group') && (!groupSets || !groupSets.includes(Number(id.slice(3))))) { console.error('--group a-b phải chứa bộ đang lập'); process.exit(1); }
const group = groupSets ? { cap: batchCap(groupSets.length, topics.situations || []).cap, uses: groupUses(groupSets, Number(id.slice(3)), topics.assign || {}, slotTypes(QUESTION_TYPES, SET_FRAME, SET_BANDS)) } : null;
// BL-18: từ bộ distinctTypeSince (_plan.json) — mã đã dùng cùng dạng ở bộ khác xếp sau cùng.
const typeUsed = Number(id.slice(3)) >= (planCfg.distinctTypeSince ?? Infinity) ? typeUses(topics.assign || {}, Number(id.slice(3)), slotTypes(QUESTION_TYPES, SET_FRAME, SET_BANDS)) : null;
const plan = planSet(slots, topics, { exclude: own, avoid: (planCfg.avoidSituations || []).filter((c) => (planCfg.avoidSince?.[c] ?? 0) <= Number(id.slice(3))), maxUses: planCfg.maxSituationUses ?? Infinity, group, typeUsed });
const missing = plan.filter((p) => !p.situation);
if (missing.length) { console.error(`Không đủ tình huống cho ${missing.length} ô: thêm tình huống vào _topics.json`); process.exit(1); }
// BL-18: cạn mã khác dạng → mã cùng dạng với bộ khác chỉ được chọn khi ô đó có ngoại lệ (situationExceptions, theo id câu).
const sameType = typeUsed ? plan.filter((p) => typeUsed.get(p.situation.id)?.has(p.type) && !planCfg.situationExceptions?.[p.id]) : [];
if (sameType.length) { console.error(`Cạn mã khác dạng cho ${sameType.length} ô (${sameType.slice(0, 5).map((p) => `${p.id}=${p.situation.id}`).join(', ')}): thêm tình huống vào _topics.json hoặc ghi ngoại lệ situationExceptions`); process.exit(1); }
// Danh mục phải đủ cho tới bộ mục tiêu sau khi thêm bộ này (AC-7-1): nếu không, không in/ghi phiếu.
const target = Number(planCfg.targetSets);
if (!Number.isInteger(target) || target < 1) { console.error('_plan.json: targetSets phải là số nguyên dương (SPEC-7 AC-7-1)'); process.exit(1); }
const next = { ...topics, assign: { ...Object.fromEntries(Object.entries(topics.assign || {}).filter(([k]) => !own.includes(k))) } };
for (const p of plan) next.assign[p.id] = p.situation.id;
const n = Number(id.slice(3));
const ahead = planAhead(next, { from: n + 1, to: Math.max(target, n) });
if (ahead.length) { console.error(`Danh mục không đủ cho ${target} bộ:\n${ahead.slice(0, 5).join('\n')}`); process.exit(1); }
const topicName = Object.fromEntries((topics.topics || []).map((t) => [t.id, t.name]));
const lines = [`# Phiếu giao việc ${id}`, '', `Sinh bởi scripts/plan-set.mjs từ _topics.json. Mỗi câu viết đúng tình huống được giao; không lặp tình huống/câu của bộ khác.`, '',
  '| Câu | Phần | Dạng | Level | Chủ đề | Tình huống | Lĩnh vực | Việc | Vai |', '|---|---|---|---|---|---|---|---|---|',
  ...plan.map((p) => `| ${p.id} | ${p.part} | ${p.type} | ${p.level} | ${topicName[p.situation.topic] ?? p.situation.topic} | ${p.situation.name} (\`${p.situation.id}\`) | ${p.situation.field} | ${p.situation.task} | ${p.situation.role} |`)];
const out = at('--out');
if (out) writeFileSync(out, `${lines.join('\n')}\n`);
else console.log(lines.join('\n'));
if (args.includes('--write')) {
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
  console.error(`Đã ghi ${plan.length} dòng assign của ${id} vào _topics.json`);
}
