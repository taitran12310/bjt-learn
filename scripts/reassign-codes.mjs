// BL-18: đổi mã tình huống cho một số ô của một bộ trước khi viết lại câu (sau lượt kiểm khung nghi trùng khung).
//   node scripts/reassign-codes.mjs <n> <id,id,…|--same-type> [--write]
// Chọn mã bằng planSet như plan-set: luật nhóm (batch.json), mã đã dùng cùng dạng ở bộ khác xếp cuối, mã tránh / đủ maxSituationUses xếp cuối,
// ≤ 1 lần/bộ, ≤ 3 câu/chủ đề trong bộ. `--same-type` = mọi ô của bộ đang có mã cùng dạng với bộ khác. Không --write thì chỉ in.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planSet } from '../src/lib/scale.mjs';
import * as S from '../src/lib/schema.mjs';
import { slotTypes, typeUses, groupUses, groupFor, situationErrors } from './lib/pipe.mjs';
import { batchOf } from './lib/batch-cmd.mjs';

const root = process.env.SET_PIPE_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const [nArg, idsArg] = process.argv.slice(2);
const n = Number(nArg);
const write = process.argv.includes('--write');
const tp = join(root, 'src/content/mock-sets/_topics.json');
const topics = JSON.parse(readFileSync(tp, 'utf8'));
const cfg = JSON.parse(readFileSync(join(root, 'src/content/mock-sets/_plan.json'), 'utf8'));
const types = slotTypes(S.QUESTION_TYPES, S.SET_FRAME, S.SET_BANDS);
const typeOf = (id) => types[Number(id.split('-q')[1]) - 1];
const assign = topics.assign || {};
const mine = Object.keys(assign).filter((k) => k.startsWith(`d${n}-`));
if (!n || !mine.length) { console.error(`✗ de-${n} chưa có assign`); process.exit(1); }
const used = typeUses(assign, n, types);
const ids = idsArg === '--same-type'
  ? mine.filter((k) => used.get(assign[k])?.has(typeOf(k)))
  : String(idsArg ?? '').split(',').map((x) => (x.includes('-q') ? x : `d${n}-q${x.replace(/^q/, '').padStart(2, '0')}`)).filter(Boolean);
const bad = ids.filter((k) => !mine.includes(k));
if (!ids.length || bad.length) { console.error(`✗ id không thuộc de-${n}: ${bad.join(', ') || '(trống)'}`); process.exit(1); }
const b = batchOf(root, n);
// Ô giữ nguyên tính như "đã dùng trong bộ" (planSet không cho trùng mã trong bộ, ≤ 3/chủ đề) bằng cách chạy planSet trên cả bộ với các ô giữ cố định.
const keep = mine.filter((k) => !ids.includes(k));
const avoid = (cfg.avoidSituations || []).filter((c) => (cfg.avoidSince?.[c] ?? 0) <= n);
const sits = new Map((topics.situations || []).map((s) => [s.id, s]));
const fixedTopics = new Map();
for (const k of keep) { const t = sits.get(assign[k])?.topic; fixedTopics.set(t, (fixedTopics.get(t) || 0) + 1); }
const t2 = { ...topics, situations: (topics.situations || []).filter((s) => !keep.some((k) => assign[k] === s.id) && !ids.some((k) => assign[k] === s.id)) };
const group = b ? { cap: b.cap, uses: groupUses(b.sets, n, assign, types) } : null;
const slots = ids.map((id) => ({ id, type: typeOf(id) }));
const plan = planSet(slots, t2, { exclude: mine, avoid, maxUses: cfg.maxSituationUses ?? Infinity, group, typeUsed: used, seedTopics: fixedTopics });
// kiểm lại ≤ 3 câu/chủ đề tính cả ô giữ nguyên.
const per = new Map(fixedTopics);
const miss = plan.filter((p) => !p.situation).map((p) => p.id);
if (miss.length) { console.error(`✗ cạn mã cho ${miss.join(', ')}`); process.exit(1); }
const next = { ...assign };
for (const p of plan) { next[p.id] = p.situation.id; per.set(p.situation.topic, (per.get(p.situation.topic) || 0) + 1); }
const errs = situationErrors(mine, { assign: next, situations: topics.situations, avoid, avoidSince: cfg.avoidSince ?? {}, maxUses: cfg.maxSituationUses ?? Infinity, exceptions: cfg.situationExceptions ?? {},
  group: b ? groupFor(b.sets, b.cap, next, types) : null, distinct: cfg.distinctTypeSince ? { since: cfg.distinctTypeSince, typeOf } : null });
const over = [...per].filter(([, v]) => v > 3).map(([k, v]) => `${k}: ${v}`);
for (const p of plan) console.log(`${p.id} [${p.type}] ${assign[p.id]} → ${p.situation.id}`);
if (errs.length || over.length) { console.error(`✗ còn lỗi luật mã: ${[...errs, ...over.map((x) => `chủ đề > 3 câu (${x})`)].slice(0, 5).join(' | ')}`); process.exit(1); }
if (write) { topics.assign = next; writeFileSync(tp, `${JSON.stringify(topics, null, 2)}\n`); console.log(`✓ ghi ${plan.length} mã mới vào _topics.json`); }
else console.log(`(chưa ghi — thêm --write) ${plan.length} ô`);
