// Tạo hình bằng AI (ảnh mẫu nhân vật, hình cảnh, icon, banner): Cloudflare Workers AI (FLUX.2). Công cụ cho người làm site,
// KHÔNG chạy khi build/CI.
//
//   1. cp .env.example .env  → dán CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN (.env không được commit)
//   2. node scripts/gen-art.mjs sheet hina --n 3     tạo 3 bản nháp "bảng thiết kế" của Hina → tools/art/out/hina/
//   3. node scripts/gen-art.mjs pick tools/art/out/hina/sheet-2.png hina-ref
//        chọn bản ưng ý làm ảnh mẫu (tools/art/ref/hina.png) để các hình sau giữ đúng mặt, tóc, trang phục
//   4. node scripts/gen-art.mjs pose hina happy --n 2   tạo hình theo biểu cảm/tư thế, dùng ảnh mẫu làm tham chiếu
//   5. node scripts/gen-art.mjs sheet extra-man   ảnh mẫu người phụ (extra-man, extra-senior, extra-woman; SPEC-6) cùng phong cách,
//      rồi pick <ảnh> extra-man-ref → tools/art/ref/extra-man.png. Ảnh nhân vật/người phụ KHÔNG được xuất bản riêng:
//      chỉ xuất hiện trong hình cảnh (SPEC-1 AC-1-25).
//
//   6. node scripts/gen-art.mjs scene <key|a,b,c|all>   hình cảnh hội thoại (1024×640), dùng ảnh mẫu nhân vật + người phụ có mặt;
//      khoá câu luyện (SCENES) hoặc khoá bộ đề (MOCK_SCENES, SPEC-8); `all` = mọi khoá câu luyện;
//      hết hạn mức ngày thì dừng và in đủ khoá chưa tạo (chạy lại đúng danh sách đó hôm sau, sau 7h giờ VN)
//   6b. Hàng đợi hình nhiều ngày (SPEC-8) tools/art/gen-queue.json, mỗi khoá todo → generated → picked | rejected:
//      node scripts/gen-art.mjs queue init       lập/cập nhật hàng đợi: khoá của Đề 1–10 theo bộ, theo câu, rồi khoá câu luyện chưa có ảnh
//                                                (chạy lại không mất tiến độ)
//      node scripts/gen-art.mjs queue status     số khoá theo trạng thái và theo bộ
//      node scripts/gen-art.mjs queue run [--limit N] [--dry]   mỗi khoá todo/rejected 1 ảnh → tools/art/out/scene/<khoá>-<lần>.*,
//                                                ghi trạng thái sau MỖI ảnh, dừng khi hết hạn mức; chạy lại hôm sau (sau 7h VN) tiếp đúng chỗ
//      node scripts/gen-art.mjs queue reject <khoá> "<lý do>"   ảnh bị reviewer loại → tạo lại ở lượt sau (tối đa MAX_KLEIN = 4 lần klein)
//      node scripts/gen-art.mjs queue rescene <khoá> "<lý do>"  (SPEC-8 v9) đã viết lại scene.vi + p2 → đếm lại lần klein từ 0, 1 lần/khoá
//      node scripts/gen-art.mjs pick tools/art/out/scene/<khoá>-1.png scene-<khoá>   chọn ảnh: WebP 1024×640 ≤ 220 KB + manifest,
//                                                khoá thành picked
//   7. node scripts/gen-art.mjs icon <tên|all>     icon riêng của web (512×512, không dùng 5 nhân vật) → tools/art/out/icon/
//   7b. node scripts/gen-art.mjs hero home          ảnh nền banner trang chủ 1600×900 (không chữ)
//   8. node scripts/gen-art.mjs pick tools/art/out/scene/meishi-1.jpg scene-meishi   (hoặc icon-flame); hình cảnh xuất WebP (SPEC-8)
//
//   Mặc định mỗi lệnh tạo 1 hình (--n N để tạo nhiều). --model @cf/black-forest-labs/flux-2-dev --steps 16: model mạnh hơn, tốn neurons hơn nhiều.  Thêm --dry để chỉ in prompt, không gọi API.
//   `all` thay cho tên = tất cả.
//   Thuê GPU Vast.ai (SPEC-10): node scripts/gen-art.mjs vast pack [--limit N] [--set de-3,de-4] [--seeds 3]  → tools/art/vast/bundle.tgz
//     (gói việc + gen.py/setup.sh/run.sh, không có token); lấy ảnh về rồi: node scripts/gen-art.mjs vast import tools/art/vast/out
//
// Nhân vật là thiết kế GỐC của BJT-Learn (SPEC-1 AC-1-25): prompt chỉ mô tả phong cách chung anime fantasy isekai,
// không nhắc tên tác phẩm, nhân vật hay hình slime nào có sẵn.
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, unlinkSync, readdirSync, rmSync, constants as fsConstants } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHARACTERS, CHARACTER_IDS, EXTRAS } from '../src/lib/art.mjs';
import { isQuotaError, missingKeys } from './lib/gen.mjs';
import { SCENES, MOCK_SCENES, ICONS, HEROES, LOOK as SCENE_LOOK, iconPrompt } from './art-prompts.mjs';
import {
  sceneJob, buildQueueItems, mergeQueue, nextBatch, runQueue, markRejected, markRescene, questionCoreHash, markPicked, formatStatus, queueSecretErrors, scrubSecrets,
} from './lib/queue.mjs';
import { loadContent } from './lib/load.mjs';
import { buildVastJobs, importVastResults, bundleSecretErrors, BUNDLE_SCRIPTS, REF_MAX } from './lib/vast.mjs';
import { imageSize } from '../src/lib/images.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// BJT_ART_DIR: thư mục thay cho tools/art (hàng đợi, out/, vast/) — chỉ để test chạy lệnh trên bản sao tạm; ảnh mẫu luôn ở tools/art/ref.
const ART = process.env.BJT_ART_DIR || join(root, 'tools', 'art');
const OUT = join(ART, 'out');
const REF = join(root, 'tools', 'art', 'ref');
const MANIFEST = join(root, 'tools', 'art', 'manifest.json');
const QUEUE = join(ART, 'gen-queue.json');
const VAST = join(ART, 'vast');
const today = () => new Date().toISOString().slice(0, 10);

/** Đọc .env tối giản (KEY=VALUE, bỏ dòng #). Biến môi trường thật được ưu tiên. */
function loadEnv() {
  const file = join(root, '.env');
  const env = {};
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !line.trim().startsWith('#')) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return { ...env, ...Object.fromEntries(Object.entries(process.env).filter(([k]) => k in env || k.startsWith('CLOUDFLARE_'))) };
}

const STYLE = [
  'Original character for an educational website (Business Japanese test practice) used by children and adults.',
  'Style: clean modern Japanese anime / light-novel fantasy illustration, isekai-adventure mood mixed with office life;',
  'chibi proportions (big head, about 2.5 heads tall), large expressive eyes with highlights, two-tone cel shading,',
  'confident clean dark line art, soft warm palette, friendly and wholesome.',
  'Full body, front three-quarter view, standing, centered, plain solid white background, no shadow on the background,',
  'no text, no letters, no logo, no watermark, no frame. Do not imitate any existing anime, manga or game character.',
].join(' ');

const LOOK = {
  hina: 'young woman, new office intern; short chestnut-brown bob hair; green eyes; a small green sprout-shaped hair clip on top of her head; green blazer over white shirt with small yellow tie; dark trousers; hugging a small green notebook; cheerful and a bit shy.',
  sora: 'young woman, receptionist; dark navy hair in two long twin tails with blue hair ties; blue eyes; a light-blue headband on top of her hair; she wears NO headset, NO headphones, nothing on her ears; blue blazer over white shirt with small yellow tie, dark skirt; cheerful polite smile.',
  rin: 'young woman, mage-secretary; long straight dark-purple hair; violet eyes; round glasses; purple blazer with subtle arcane embroidery, white shirt, yellow tie; holding a lilac document folder that glows softly; calm and smart.',
  kaito: 'young man, team leader; spiky black hair; red eyes; dark charcoal business suit, white shirt, red tie; NO cape, NO cloak, nothing over the shoulders; upright confident posture; kind smile.',
  ouka: 'young woman, sage advisor and senior manager; very long white hair; golden eyes; two small golden dragon horns; bronze-brown formal robe-like suit with golden trim, white shirt, yellow tie; elegant, wise, gentle authority.',
};

const EXPR = {
  neutral: 'relaxed neutral friendly expression, arms down at sides',
  happy: 'big happy smile with eyes closed in joy, one hand raised in a small cheer',
  worried: 'slightly worried expression, small sweat drop, hand near chin',
  bow: 'polite Japanese business bow (ojigi), upper body bent forward about 30 degrees, hands straight at the sides, seen from the side',
  phone: 'holding a desk telephone handset to the ear, speaking politely',
  point: 'pointing with one hand to the side as if presenting a chart',
};

function prompt(id, kind, expr) {
  if (EXTRAS[id]) {
    // Người phụ: cùng câu phong cách với nhân vật chính, không tên (SPEC-6).
    return `${STYLE} Unnamed side character (${EXTRAS[id].gender === 'nam' ? 'male' : 'female'}): ${SCENE_LOOK[id]}. Same art style as the main characters. Character design reference: one full-body figure, relaxed friendly expression.`;
  }
  const c = CHARACTERS[id];
  const base = `${STYLE} Character "${c.name}" (${c.gender === 'nam' ? 'male' : 'female'}): ${LOOK[id]} Signature color ${c.outfit}.`;
  if (kind === 'sheet') return `${base} Character design reference: one full-body figure, relaxed friendly expression.`;
  return `${base} Keep exactly the same face, hairstyle, colors and outfit as the reference image. Pose and expression: ${EXPR[expr]}.`;
}

/** Cloudflare Workers AI, họ FLUX.2: multipart/form-data, ảnh tham chiếu input_image_0 (< 512×512). */
async function generateCloudflare({ text, refPath, refs = refPath ? [refPath] : [], width = 768, height = 1024, steps, model, accountId, token }) {
  const form = new FormData();
  form.append('prompt', text);
  if (steps && !/klein/.test(model)) form.append('steps', String(steps));
  form.append('width', String(width));
  form.append('height', String(height));
  refs.slice(0, 4).forEach((ref, i) => {
    // Ảnh tham chiếu phải nhỏ hơn 512×512: thu nhỏ bản sao tạm bằng sips (macOS).
    const small = join(OUT, `.ref-${i}.png`);
    mkdirSync(OUT, { recursive: true });
    copyFileSync(ref, small);
    try { execFileSync('sips', ['-Z', '500', '-s', 'format', 'png', small], { stdio: 'ignore' }); } catch { /* giữ nguyên */ }
    form.append(`input_image_${i}`, new Blob([readFileSync(small)], { type: 'image/png' }), `ref${i}.png`);
  });
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${model}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: form,
  });
  const type = res.headers.get('content-type') || '';
  if (type.startsWith('image/')) return Buffer.from(await res.arrayBuffer());
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) {
    const msg = (body.errors || []).map((e) => `${e.code}: ${e.message}`).join('; ') || res.statusText;
    if (isQuotaError(res.status, msg)) {
      throw Object.assign(new Error(`Hết hạn mức Workers AI hôm nay (reset 0h UTC = 7h sáng giờ VN). ${msg}`), { quota: true });
    }
    throw new Error(`API ${res.status}: ${msg}`);
  }
  const b64 = body?.result?.image || body?.image;
  if (!b64) throw new Error('Không nhận được ảnh');
  return Buffer.from(b64, 'base64');
}

const ASSET_DIR = { scene: 'scene', icon: 'icon', hero: 'hero' };
const TOOL = join(root, 'scripts', 'imgtool.py');
const ASSET_SIZE = { scene: 1024, icon: 256, hero: 1600 };

/** Hình cảnh/icon: thu nhỏ, icon được xoá nền trắng thành trong suốt (Python Pillow), ghi manifest. */
function pickAsset(src, name) {
  const kind = name.split('-')[0];
  const dir = join(root, 'src', 'assets', 'img', ASSET_DIR[kind]);
  mkdirSync(dir, { recursive: true });
  const key = name.slice(kind.length + 1);
  const ext = kind === 'scene' ? 'webp' : kind === 'hero' ? 'jpg' : 'png';
  const dest = join(dir, `${key}.${ext}`);
  if (kind === 'scene') {
    // SPEC-8 AC-8-3: WebP 1024×640 (phủ kín, cắt giữa) ≤ 220 KB. Ảnh JPEG cũ cùng khoá được thay hẳn (manifest trỏ .webp).
    execFileSync('python3', ['-I', TOOL, 'webp', src, dest, '1024', '640', '220'], { stdio: 'inherit' });
    const old = join(dir, `${key}.jpg`);
    if (existsSync(old)) unlinkSync(old);
  } else if (kind === 'hero') {
    execFileSync('python3', ['-I', TOOL, 'photo', src, dest, String(ASSET_SIZE[kind]), '80'], { stdio: 'inherit' });
  } else {
    execFileSync('python3', ['-I', TOOL, 'icon', src, dest, String(ASSET_SIZE[kind])], { stdio: 'inherit' });
  }
  const entry = writeManifest(name, src, dest);
  if (kind === 'scene' && existsSync(QUEUE)) {
    const queue = readQueue();
    if (queue.items.some((it) => it.key === key)) {
      saveQueue(markPicked(queue, key, { file: entry.file, date: today(), model: entry.model }));
      console.log(`Hàng đợi: ${key} → picked`);
    }
  }
}

function writeManifest(name, src, dest) {
  const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
  const metaFile = `${src}.json`;
  manifest[name] = {
    file: relative(root, dest),
    sha256: createHash('sha256').update(readFileSync(dest)).digest('hex'),
    ...(existsSync(metaFile) ? JSON.parse(readFileSync(metaFile, 'utf8')) : {}),
  };
  mkdirSync(dirname(MANIFEST), { recursive: true });
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Đã thêm ${relative(root, dest)}`);
  return manifest[name];
}

/** Đuôi file theo nội dung (PNG hoặc JPEG). */
const extOf = (buf) => (buf[0] === 0x89 && buf[1] === 0x50 ? 'png' : buf[0] === 0xff && buf[1] === 0xd8 ? 'jpg' : 'bin');

function pick(src, name) {
  if (/^(scene|icon|hero)-[a-zA-Z0-9-]+$/.test(name)) return pickAsset(src, name);
  const m = name.match(/^([a-z]+)-([a-z]+)$/);
  const ex = name.match(/^(extra-[a-z]+)-ref$/);
  if (ex && EXTRAS[ex[1]]) {
    const dest = join(REF, `${ex[1]}.png`);
    mkdirSync(REF, { recursive: true });
    copyFileSync(src, dest);
    try { execFileSync('sips', ['-s', 'format', 'png', dest], { stdio: 'ignore' }); } catch { /* đã là PNG */ }
    return console.log(`Ảnh mẫu người phụ: ${relative(root, dest)}`);
  }
  if (!m || !CHARACTERS[m[1]]) throw new Error('Tên đích: <nhân vật>-ref, <nhân vật>-<biến thể>, scene-<key>, icon-<tên>, hero-<tên>');
  // Ảnh mẫu (không xuất bản): tools/art/ref/<id>.png hoặc <id>-<biến thể>.png.
  const dest = join(REF, m[2] === 'ref' ? `${m[1]}.png` : `${name}.png`);
  mkdirSync(REF, { recursive: true });
  copyFileSync(src, dest);
  try { execFileSync('sips', ['-s', 'format', 'png', dest], { stdio: 'ignore' }); } catch { /* đã là PNG */ }
  console.log(`Ảnh mẫu: ${relative(root, dest)}`);
}

async function main() {
  const [cmd, a, b, ...rest] = process.argv.slice(2);
  const args = [a, b, ...rest];
  const n = Math.max(1, Math.min(4, Number(args[args.indexOf('--n') + 1]) || 1));
  const dry = args.includes('--dry');
  if (cmd === 'pick') return pick(a, b);
  if (cmd === 'queue') return queueCmd(a, b, rest, { dry });
  if (cmd === 'vast') return vastCmd(a, b);
  if (cmd === 'scene' || cmd === 'icon' || cmd === 'hero') return batch(cmd, a, { n, dry });
  if (cmd !== 'sheet' && cmd !== 'pose') {
    const lines = readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n');
    console.log(lines.slice(0, lines.findIndex((l) => l.startsWith('// Nhân vật là thiết kế'))).join('\n'));
    return;
  }
  const ids = a === 'all' ? CHARACTER_IDS : a === 'extras' ? Object.keys(EXTRAS) : [a];
  if (!ids.every((id) => CHARACTERS[id] || (EXTRAS[id] && cmd === 'sheet'))) throw new Error(`Nhân vật: ${CHARACTER_IDS.join(', ')}, all, hoặc (sheet) ${Object.keys(EXTRAS).join(', ')}, extras`);
  const expr = cmd === 'pose' ? b : 'sheet';
  if (cmd === 'pose' && !EXPR[expr]) throw new Error(`Biểu cảm/tư thế: ${Object.keys(EXPR).join(', ')}`);

  const call = client(dry);
  for (const id of ids) {
    const text = prompt(id, cmd, expr);
    const refPath = cmd === 'pose' ? join(REF, `${id}.png`) : null;
    if (refPath && !existsSync(refPath)) throw new Error(`Chưa có ảnh mẫu ${relative(root, refPath)}: chạy "sheet ${id}" rồi "pick <ảnh> ${id}-ref"`);
    if (dry) { console.log(`--- ${id}/${expr}\n${text}\n`); continue; }
    await run(call, join(OUT, id), `${expr}`, n, { text, refs: refPath ? [refPath] : [] });
  }
}

function client(dry) {
  const env = loadEnv();
  const accountId = env.CLOUDFLARE_ACCOUNT_ID;
  const token = env.CLOUDFLARE_API_TOKEN;
  const flag = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const model = flag('model') || env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b';
  const steps = Number(flag('steps')) || undefined;
  if (!dry && (!accountId || !token)) throw new Error('Chưa có CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN trong .env');
  return { model, secrets: [accountId, token], gen: (o) => generateCloudflare({ ...o, steps, model, accountId, token }) };
}

/** Tạo n hình vào dir/<base>-i.<ext>, ghi kèm .json (model, prompt, tham chiếu). Lỗi 3030 (bộ lọc) thử lại tối đa 2 lần. */
async function run(call, dir, base, n, opts) {
  mkdirSync(dir, { recursive: true });
  for (let i = 1; i <= n; i += 1) {
    process.stdout.write(`Đang tạo ${relative(OUT, dir)}/${base}-${i} … `);
    let img;
    for (let attempt = 1; ; attempt += 1) {
      try { img = await call.gen(opts); break; } catch (err) {
        if (attempt < 3 && /3030/.test(err.message)) { process.stdout.write('(bị lọc, thử lại) '); continue; }
        throw err;
      }
    }
    const file = join(dir, `${base}-${i}.${extOf(img)}`);
    writeFileSync(file, img);
    writeFileSync(`${file}.json`, `${JSON.stringify({ model: call.model, prompt: opts.text, reference: (opts.refs || []).map((r) => relative(root, r)), date: new Date().toISOString().slice(0, 10) }, null, 2)}\n`);
    console.log(relative(root, file));
  }
}

/** Lệnh scene / icon: mỗi mục 1 hình (mặc định). */
async function batch(cmd, which, { n, dry }) {
  // Hình cảnh: khoá câu luyện (SCENES) hoặc khoá bộ đề (MOCK_SCENES, SPEC-8 AC-8-1); `all` = mọi khoá câu luyện.
  const table = { scene: { ...MOCK_SCENES, ...SCENES }, icon: ICONS, hero: HEROES }[cmd];
  const keys = which === 'all' ? Object.keys(cmd === 'scene' ? SCENES : table) : String(which).split(',').filter(Boolean);
  for (const k of keys) {
    if (!table[k]) throw new Error(cmd === 'scene' ? `scene: khoá "${k}" không có trong SCENES/MOCK_SCENES (hoặc all)` : `${cmd}: ${Object.keys(table).join(', ')} hoặc all`);
  }
  const call = dry ? null : client(false);
  const failed = [];
  let quotaKey = null;
  for (const k of keys) {
    const spec = table[k];
    const job = cmd === 'scene' ? sceneJob(k) : null;
    const text = job ? job.text : cmd === 'hero' ? spec : iconPrompt(k, spec);
    const refs = job ? job.refIds.map((id) => join(REF, `${id}.png`)) : [];
    const missingRef = refs.find((r) => !existsSync(r));
    if (missingRef && !dry) throw new Error(`Chưa có ảnh mẫu ${relative(root, missingRef)}`);
    if (dry) { console.log(`--- ${cmd}/${k}\n${text}\n`); continue; }
    const size = { scene: { width: 1024, height: 640 }, hero: { width: 1600, height: 900 }, icon: { width: 512, height: 512 } }[cmd];
    try { await run(call, join(OUT, cmd), k, n, { text, refs, ...size }); } catch (err) {
      console.log(`Lỗi: ${err.message}`);
      if (err.quota) { quotaKey = k; break; } // hết hạn mức: dừng cả lượt, không gọi tiếp
      failed.push(k);
    }
  }
  const missing = missingKeys(failed, keys, quotaKey);
  if (missing.length) {
    console.log(`Chưa tạo được: ${missing.join(', ')}`);
    if (quotaKey) console.log(`Hết hạn mức ngày: ghi danh sách trên vào task, chạy lại sau 7h sáng giờ VN: node scripts/gen-art.mjs ${cmd} ${missing.join(',')}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`Lỗi: ${err.message}`);
  process.exitCode = 1;
});

/* ---------------- GPU thuê Vast.ai (SPEC-10) ---------------- */

/** Giá trị bí mật trong .env (chỉ để so, không in). */
function envSecrets() { return Object.entries(loadEnv()).filter(([k]) => /TOKEN|ACCOUNT|KEY|SECRET/i.test(k)).map(([, v]) => v); }

async function vastCmd(sub, arg) {
  const flag = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
  if (!existsSync(QUEUE)) throw new Error('Chưa có tools/art/gen-queue.json: chạy "node scripts/gen-art.mjs queue init"');
  const queue = readQueue();
  const secrets = envSecrets();
  if (sub === 'pack') {
    const sets = flag('set') ? flag('set').split(',').map((x) => x.trim()).filter(Boolean) : null;
    const limit = flag('limit') === undefined ? Infinity : Number(flag('limit'));
    if (!(limit >= 1)) throw new Error('--limit cần một số nguyên dương');
    const seeds = flag('seeds') === undefined ? 1 : Number(flag('seeds'));
    const jobs = buildVastJobs(queue, { limit, sets, seeds });
    if (!jobs.length) return console.log('Không còn khoá todo/rejected cần tạo.');
    const bundle = join(VAST, 'bundle');
    rmSync(bundle, { recursive: true, force: true });
    rmSync(join(VAST, 'bundle.tgz'), { force: true });
    mkdirSync(join(bundle, 'refs'), { recursive: true });
    const files = { 'jobs.json': `${JSON.stringify({ version: 1, created: new Date().toISOString(), jobs }, null, 2)}\n` };
    for (const name of BUNDLE_SCRIPTS) files[name] = readFileSync(join(root, 'scripts', 'vast', name), 'utf8');
    const bad = Object.entries(files).flatMap(([name, text]) => bundleSecretErrors(text, secrets).map((e) => `${name}: ${e}`));
    if (bad.length) throw new Error(`Không ghi gói: ${bad.join('; ')}`);
    for (const [name, text] of Object.entries(files)) writeFileSync(join(bundle, name), text);
    for (const id of [...new Set(jobs.flatMap((j) => j.refs))]) {
      const src = join(REF, `${id}.png`);
      if (!existsSync(src)) throw new Error(`Chưa có ảnh mẫu ${relative(root, src)}`);
      const dest = join(bundle, 'refs', `${id}.png`);
      copyFileSync(src, dest);
      execFileSync('sips', ['-Z', String(REF_MAX), '-s', 'format', 'png', dest], { stdio: 'ignore' });
    }
    execFileSync('tar', ['--no-xattrs', '-czf', join(VAST, 'bundle.tgz'), '-C', VAST, 'bundle'], { env: { ...process.env, COPYFILE_DISABLE: '1' } });
    const bySet = jobs.reduce((m, j) => ({ ...m, [j.set]: (m[j.set] || 0) + 1 }), {});
    console.log(`Gói ${jobs.length} việc (${Object.entries(bySet).map(([k, v]) => `${k}: ${v}`).join(', ')}) → ${relative(root, join(VAST, 'bundle.tgz'))}`);
    console.log('Bước tiếp: xem tools/art/vast/bundle/README.txt');
    return;
  }
  if (sub === 'import') {
    if (!arg) throw new Error('vast import <thư mục out>');
    const dir = resolve(arg);
    const jobsFile = [join(dir, 'jobs.json'), join(VAST, 'bundle', 'jobs.json')].find((f) => existsSync(f));
    if (!jobsFile) throw new Error(`Không thấy jobs.json trong ${arg} hay tools/art/vast/bundle/`);
    const { jobs } = JSON.parse(readFileSync(jobsFile, 'utf8'));
    const files = new Map();
    for (const name of readdirSync(dir).filter((n) => n.endsWith('.png'))) {
      let meta = null;
      try { meta = existsSync(join(dir, `${name}.json`)) ? JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8')) : null; } catch { meta = null; } // .json hỏng = thiếu .json
      files.set(name, { size: imageSize(readFileSync(join(dir, name))), meta });
    }
    const sceneDir = join(OUT, 'scene');
    const existing = new Set(existsSync(sceneDir) ? readdirSync(sceneDir) : []);
    const res = importVastResults(queue, jobs, files, { date: today(), existing });
    mkdirSync(sceneDir, { recursive: true });
    for (const { file } of res.imported) {
      copyFileSync(join(dir, file), join(sceneDir, file), fsConstants.COPYFILE_EXCL); // không bao giờ ghi đè
      copyFileSync(join(dir, `${file}.json`), join(sceneDir, `${file}.json`));
    }
    saveQueue(res.queue, secrets);
    console.log(`Nhập ${res.imported.length} ảnh từ ${relative(root, dir) || '.'} (jobs: ${relative(root, jobsFile)}).`);
    const why = res.skipped.reduce((m, s) => ({ ...m, [s.reason]: [...(m[s.reason] || []), s.file] }), {});
    for (const [reason, list] of Object.entries(why)) console.log(`Bỏ qua ${list.length} (${reason}): ${list.slice(0, 8).join(', ')}${list.length > 8 ? ', …' : ''}`);
    console.log(formatStatus(res.queue));
    return;
  }
  throw new Error('vast pack [--limit N] [--set de-3,de-4] [--seeds 1–5] | vast import <thư mục out>');
}

/* ---------------- hàng đợi hình nhiều ngày (SPEC-8) ---------------- */

function readQueue() {
  return existsSync(QUEUE) ? JSON.parse(readFileSync(QUEUE, 'utf8')) : { version: 1, items: [] };
}

/** Ghi hàng đợi; từ chối nếu có URL API, header hay giá trị bí mật (AC-8-7). secrets: giá trị .env chỉ để so, không in. */
function saveQueue(queue, secrets = []) {
  const json = `${JSON.stringify(queue, null, 2)}\n`;
  const bad = queueSecretErrors(json, secrets);
  if (bad.length) throw new Error(`Không ghi tools/art/gen-queue.json: ${bad.join('; ')}`);
  mkdirSync(dirname(QUEUE), { recursive: true });
  writeFileSync(QUEUE, json);
}

async function queueCmd(sub, arg, rest, { dry }) {
  const flag = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };
  if (sub === 'init') {
    const c = loadContent(root);
    const maxSet = c.scale?.plan?.targetSets || 10;
    const fresh = buildQueueItems({ sets: c.sets, mockScenes: MOCK_SCENES, practiceKeys: Object.keys(SCENES), manifest: c.manifest, maxSet });
    const queue = mergeQueue(fresh, existsSync(QUEUE) ? readQueue() : null);
    saveQueue(queue);
    console.log(`Hàng đợi: ${queue.items.length} khoá (Đề 1–${maxSet} + câu luyện chưa có ảnh) → ${relative(root, QUEUE)}`);
    console.log(formatStatus(queue));
    return;
  }
  if (!existsSync(QUEUE)) throw new Error('Chưa có tools/art/gen-queue.json: chạy "node scripts/gen-art.mjs queue init"');
  const queue = readQueue();
  if (sub === 'status') return console.log(formatStatus(queue));
  if (sub === 'reject') {
    const reason = rest[0];
    if (!arg || !reason) throw new Error('queue reject <khoá> "<lý do>"');
    saveQueue(markRejected(queue, arg, reason, today()));
    return console.log(`${arg} → rejected (${reason}); tạo lại ở lượt queue run sau`);
  }
  if (sub === 'rescene') {
    const reason = rest[0];
    if (!arg || !reason) throw new Error('queue rescene <khoá> "<lý do>"');
    const it = queue.items.find((x) => x.key === arg);
    if (!it) throw new Error(`Khoá "${arg}" không có trong hàng đợi`);
    // core lấy từ bản đã commit (HEAD) và phải trùng bản đang sửa: đổi cảnh không được đổi stem/options/answer/audio.
    const find = (raw) => { const s = JSON.parse(raw); return (s.questions || s.items).find((x) => x.scene?.art === arg); };
    const rel = `src/content/mock-sets/${it.set}.json`;
    const head = find(execFileSync('git', ['show', `HEAD:${rel}`], { cwd: root, encoding: 'utf8' }));
    const now = find(readFileSync(join(root, rel), 'utf8'));
    if (!head || !now) throw new Error(`${arg}: không thấy câu dùng khoá này trong ${it.set}`);
    if (questionCoreHash(head) !== questionCoreHash(now)) throw new Error(`${arg}: stem/options/answer/audio khác bản HEAD — đổi cảnh chỉ được sửa scene.vi, explanation`);
    saveQueue(markRescene(queue, arg, reason, today(), { core: questionCoreHash(head) }));
    return console.log(`${arg}: đổi cảnh (SPEC-8 v9), đếm lại lần klein từ 0 (${reason})`);
  }
  if (sub !== 'run') throw new Error('queue init | status | run [--limit N] [--dry] | reject <khoá> "<lý do>" | rescene <khoá> "<lý do>"');
  const limit = Number(flag('limit')) || Infinity;
  if (dry) {
    for (const it of nextBatch(queue, { limit })) {
      const job = sceneJob(it.key);
      console.log(`--- scene/${it.key} (${it.set}${it.question ? ` ${it.question}` : ''}, ${it.state}, đã tạo ${it.attempts} lần)\nRefs: ${job.refIds.join(', ')}\n${job.text}\n`);
    }
    return;
  }
  const call = client(false);
  const dir = join(OUT, 'scene');
  const generate = async (item) => {
    const job = sceneJob(item.key);
    if (!job) throw new Error(`khoá ${item.key} không còn trong SCENES/MOCK_SCENES`);
    const refs = job.refIds.map((id) => join(REF, `${id}.png`));
    const missingRef = refs.find((r) => !existsSync(r));
    if (missingRef) throw new Error(`Chưa có ảnh mẫu ${relative(root, missingRef)}`);
    const img = await call.gen({ text: job.text, refs, width: job.width, height: job.height });
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `${item.key}-${(item.attempts || 0) + 1}.${extOf(img)}`);
    writeFileSync(file, img);
    writeFileSync(`${file}.json`, `${JSON.stringify({ model: call.model, prompt: job.text, reference: refs.map((r) => relative(root, r)), date: today() }, null, 2)}\n`);
    return { file: relative(root, file), model: call.model };
  };
  const res = await runQueue(queue, {
    generate, limit, date: today(), save: (q) => saveQueue(q, call.secrets), log: (m) => console.log(scrubSecrets(m)),
  });
  console.log(`Lượt này: tạo ${res.generated.length} ảnh${res.failed.length ? `, lỗi ${res.failed.length} (${res.failed.join(', ')})` : ''}.`);
  console.log(formatStatus(res.queue));
  if (res.quotaKey) {
    console.log(`Hết hạn mức ngày ở khoá ${res.quotaKey}: chạy lại "node scripts/gen-art.mjs queue run" sau 7h sáng giờ VN.`);
    process.exitCode = 1;
  }
}
