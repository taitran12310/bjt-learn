// SPEC-10: tạo hình trên GPU thuê Vast.ai — gói việc, script máy thuê, nhập ảnh. Không gọi mạng, không cần GPU, không đọc .env:
// lệnh CLI chạy với BJT_ART_DIR trỏ thư mục tạm (bản sao hàng đợi), nên không đụng tools/art thật.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOCK_SCENES } from '../scripts/art-prompts.mjs';
import { sceneJob, nextBatch, MAX_KLEIN } from '../scripts/lib/queue.mjs';
import { buildVastJobs, importVastResults, bundleSecretErrors, vastSeed, VAST_MODEL, BUNDLE_SCRIPTS, MAX_SEEDS } from '../scripts/lib/vast.mjs';
import { imageSize } from '../src/lib/images.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const VAST_DIR = join(root, 'scripts', 'vast');
const read = (name) => readFileSync(join(VAST_DIR, name), 'utf8');
const keys = (set) => Object.keys(MOCK_SCENES).filter((k) => k.startsWith(`d${set}-`));
const item = (key, set, state = 'todo', extra = {}) => ({ key, set, question: null, state, attempts: 0, kleinAttempts: 0, file: null, model: null, date: null, reason: null, lastError: null, ...extra });
const [k3a, k3b, k3c] = keys(3);
const [k4a] = keys(4);
const queue = () => ({ version: 1, items: [
  item(keys(1)[0], 'de-1', 'picked', { attempts: 1, kleinAttempts: 1 }),
  item(k3a, 'de-3'),
  item(k3b, 'de-3', 'rejected', { attempts: 1, kleinAttempts: 1, file: `tools/art/out/scene/${k3b}-1.webp` }),
  item(k3c, 'de-3', 'rejected', { attempts: MAX_KLEIN, kleinAttempts: MAX_KLEIN }),
  item(k4a, 'de-4'),
] });

/** PNG hợp lệ tối thiểu (chỉ phần đầu IHDR mà imageSize đọc). */
const png = (w, h) => {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'latin1'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20);
  return b;
};

/* ---------------- AC-10-1 ---------------- */

test('AC-10-1: buildVastJobs theo khoá/thứ tự nextBatch, lọc bộ, prompt + refs của sceneJob, tên file, seed xác định, 4 bước, guidance 1', () => {
  const q = queue();
  const jobs = buildVastJobs(q);
  assert.deepEqual(jobs.map((j) => j.key), nextBatch(q, { limit: Infinity }).map((i) => i.key));
  assert.deepEqual(jobs.map((j) => j.key), [k3a, k3b, k4a]); // picked và rejected hết lượt klein bị bỏ
  const [a, b] = jobs;
  assert.equal(a.prompt, sceneJob(k3a).text);
  assert.deepEqual(a.refs, sceneJob(k3a).refIds);
  assert.equal(a.file, `${k3a}-1.png`);
  assert.equal(b.file, `${k3b}-2.png`);
  assert.deepEqual([a.width, a.height, a.steps, a.guidance], [1024, 640, 4, 1]);
  assert.equal(a.seed, vastSeed(k3a, 1));
  assert.equal(buildVastJobs(q)[0].seed, a.seed, 'cùng khoá + lần → cùng seed');
  assert.notEqual(a.seed, b.seed);
  assert.notEqual(vastSeed(k3a, 1), vastSeed(k3a, 2));
  assert.ok(Number.isInteger(a.seed) && a.seed >= 0 && a.seed < 2 ** 31);
  assert.deepEqual(buildVastJobs(q, { sets: ['de-4'] }).map((j) => j.key), [k4a]);
  assert.deepEqual(buildVastJobs(q, { limit: 1 }).map((j) => j.key), [k3a]);
  const gone = { items: [item('khoa-da-xoa', 'de-3')] };
  assert.throws(() => buildVastJobs(gone), /khoa-da-xoa không còn trong SCENES\/MOCK_SCENES/);
});

/* ---------------- AC-10-2 ---------------- */

test('AC-10-2: quét bí mật của gói từ chối account id, token đã biết, URL API, Bearer, chữ Cloudflare; script thật sạch', () => {
  const fakeToken = 'fake-token-value-123456';
  assert.ok(bundleSecretErrors(`x ${'a'.repeat(32)} y`).length);
  assert.ok(bundleSecretErrors(`TOKEN=${fakeToken}`, [fakeToken]).some((e) => /bí mật/.test(e)));
  assert.ok(bundleSecretErrors('https://api.cloudflare.com/client/v4/accounts').length);
  assert.ok(bundleSecretErrors('Authorization: Bearer abc').length);
  assert.ok(bundleSecretErrors('CLOUDFLARE_API_TOKEN').length);
  for (const name of BUNDLE_SCRIPTS) assert.deepEqual(bundleSecretErrors(read(name)), [], name);
});

test('AC-10-2: .gitignore bỏ qua tools/art/vast/', () => {
  const out = execFileSync('git', ['check-ignore', '-v', 'tools/art/vast/bundle.tgz'], { cwd: root, encoding: 'utf8' });
  assert.match(out, /\/tools\/art\/vast\//);
});

/** Thư mục art tạm có bản sao hàng đợi; trả về { dir, run(args) }. */
function tempArt(q) {
  const dir = mkdtempSync(join(tmpdir(), 'bjt-vast-'));
  writeFileSync(join(dir, 'gen-queue.json'), JSON.stringify(q, null, 2));
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, BJT_ART_DIR: dir };
  const run = (args) => spawnSync(process.execPath, ['scripts/gen-art.mjs', 'vast', ...args], { cwd: root, env, encoding: 'utf8' });
  return { dir, run };
}

test('AC-10-2 + AC-10-3: `vast pack` ghi gói đủ file, ảnh mẫu ≤ 500 px, bundle.tgz không ._*, không bí mật; `gen.py --dry [--limit]` đọc được', { skip: process.platform !== 'darwin' && 'cần sips (macOS)' }, () => {
  const { dir, run } = tempArt(queue());
  try {
    const res = run(['pack', '--set', 'de-3']);
    assert.equal(res.status, 0, res.stderr);
    const bundle = join(dir, 'vast', 'bundle');
    for (const name of ['jobs.json', ...BUNDLE_SCRIPTS]) assert.ok(existsSync(join(bundle, name)), name);
    const { jobs } = JSON.parse(readFileSync(join(bundle, 'jobs.json'), 'utf8'));
    assert.deepEqual(jobs.map((j) => j.key), [k3a, k3b]);
    const need = [...new Set(jobs.flatMap((j) => j.refs))].sort();
    assert.deepEqual(readdirSync(join(bundle, 'refs')).sort(), need.map((id) => `${id}.png`));
    for (const id of need) {
      const size = imageSize(readFileSync(join(bundle, 'refs', `${id}.png`)));
      assert.equal(size.type, 'png');
      assert.ok(Math.max(size.width, size.height) <= 500, id);
    }
    const list = execFileSync('tar', ['tzf', join(dir, 'vast', 'bundle.tgz')], { encoding: 'utf8' }).split('\n').filter(Boolean);
    assert.ok(list.includes('bundle/jobs.json') && list.includes('bundle/gen.py'));
    assert.ok(!list.some((f) => /(^|\/)\._/.test(f)), 'không có ._* của macOS');
    for (const name of ['jobs.json', ...BUNDLE_SCRIPTS]) {
      const text = readFileSync(join(bundle, name), 'utf8');
      assert.ok(!/CLOUDFLARE|api\.cloudflare\.com|Bearer/i.test(text), name);
    }
    const dry = execFileSync('python3', ['-I', join(bundle, 'gen.py'), '--dry'], { encoding: 'utf8' });
    assert.match(dry, /2 việc, còn 2 chưa có ảnh/);
    assert.ok(dry.includes(`${k3a}-1.png`) && dry.includes(`${k3b}-2.png`));
    const one = execFileSync('python3', ['-I', join(bundle, 'gen.py'), '--dry', '--limit', '1'], { encoding: 'utf8' });
    assert.match(one, /1 việc \(--limit 1 \/ 2\)/);
    assert.ok(!one.includes(k3b));
    rmSync(join(bundle, 'refs', `${need[0]}.png`));
    const miss = spawnSync('python3', ['-I', join(bundle, 'gen.py'), '--dry'], { encoding: 'utf8' });
    assert.notEqual(miss.status, 0);
    assert.match(miss.stderr, /Thiếu ảnh mẫu/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ---------------- AC-10-3 ---------------- */

test('AC-10-3: gen.py gọi Flux2KleinPipeline đúng tham số, bỏ qua ảnh có sẵn, lỗi một việc đi tiếp, ghi nguyên tử, .json, DONE', () => {
  const src = read('gen.py');
  assert.match(src, /Flux2KleinPipeline\.from_pretrained\(MODEL_ID, torch_dtype=torch\.bfloat16\)/);
  assert.match(src, /MODEL_ID = "black-forest-labs\/FLUX\.2-klein-4B"/);
  for (const arg of ['image=refs or None', 'prompt=job["prompt"]', 'height=job["height"]', 'width=job["width"]',
    'num_inference_steps=job["steps"]', 'guidance_scale=job["guidance"]', 'generator=torch.Generator(device="cuda").manual_seed(job["seed"])']) {
    assert.ok(src.includes(arg), arg);
  }
  assert.match(src, /todo = \[j for j in jobs if not os\.path\.exists\(done_path\(j\)\)\]/);
  assert.match(src, /except Exception as err:/);
  // ghi nguyên tử: ảnh ra .tmp → ghi .json → os.replace thành tên thật
  const iTmp = src.indexOf('image.save(tmp');
  const iJson = src.indexOf('done_path(job) + ".json", "w"');
  const iReplace = src.indexOf('os.replace(tmp, done_path(job))');
  assert.ok(iTmp > 0 && iTmp < iJson && iJson < iReplace, 'thứ tự .tmp → .json → đổi tên');
  assert.ok(src.includes('"DONE"'));
  assert.ok(src.includes(`MODEL_LABEL = "${VAST_MODEL}"`));
  assert.ok(src.includes('os.path.join(OUT, "jobs.json")'), 'chép jobs.json vào out/ cho vast import');
  const py = spawnSync('python3', ['-c', `import ast,sys; ast.parse(open(${JSON.stringify(join(VAST_DIR, 'gen.py'))}).read())`], { encoding: 'utf8' });
  assert.equal(py.status, 0, py.stderr);
});

/* ---------------- AC-10-4 ---------------- */

test('AC-10-4: setup.sh kiểm mạng trước khi cài, dùng Python có torch, giữ nguyên torch; run.sh chạy nền, --limit, không chạy trùng; bash -n', () => {
  for (const name of ['setup.sh', 'run.sh']) {
    const r = spawnSync('bash', ['-n', join(VAST_DIR, name)], { encoding: 'utf8' });
    assert.equal(r.status, 0, `${name}: ${r.stderr}`);
  }
  const setup = read('setup.sh');
  const iNet = setup.indexOf('pypi.org');
  assert.ok(iNet > 0 && setup.includes('https://github.com/') && setup.includes('huggingface.co'));
  assert.ok(iNet < setup.indexOf('pip install'), 'kiểm mạng trước khi cài');
  assert.match(setup, /exit 2/);
  assert.ok(setup.includes('/venv/main/bin/python') && setup.includes("-c 'import torch'"));
  assert.ok(!/python3? -m venv|virtualenv/.test(setup), 'không tạo venv mới');
  assert.ok(setup.includes('--upgrade-strategy only-if-needed'));
  assert.ok(!/pip install[^\n]*\s"?torch(\s|=|<|>|"|$)/m.test(setup), 'không cài torch');
  assert.match(setup, /TORCH_BEFORE" != "\$TORCH_AFTER/);
  assert.ok(setup.includes('-c .torch-constraint.txt'), 'ghim torch khi cài');
  assert.ok(!/gen\.py --dry \| head/.test(setup), 'không cắt pipe dưới pipefail');
  const run = read('run.sh');
  assert.ok(run.includes('setsid nohup') && run.includes('run.pid') && run.includes('run.log'));
  assert.ok(run.includes('gen.py "$@"'), 'truyền --limit');
  assert.match(run, /kill -0 "\$\(cat run\.pid\)"/);
});

test('AC-10-4: setup.sh dừng với mã khác 0 và in host khi mạng lỗi (curl giả)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bjt-vast-net-'));
  try {
    copyFileSync(join(VAST_DIR, 'setup.sh'), join(dir, 'setup.sh'));
    mkdirSync(join(dir, 'bin'));
    writeFileSync(join(dir, 'bin', 'curl'), '#!/bin/sh\nfor a; do last="$a"; done\ncase "$last" in *huggingface*) exit 6;; esac\nexit 0\n', { mode: 0o755 });
    const r = spawnSync('bash', [join(dir, 'setup.sh')], { encoding: 'utf8', env: { PATH: `${join(dir, 'bin')}:${process.env.PATH}` } });
    assert.equal(r.status, 2);
    assert.match(r.stdout + r.stderr, /LỖI\s+https:\/\/huggingface\.co/);
    assert.ok(!existsSync(join(dir, '.python')), 'dừng trước bước cài');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ---------------- AC-10-5 ---------------- */

const ok = (job, extra = {}) => ({ size: { type: 'png', width: 1024, height: 640 }, meta: { key: job.key, prompt: job.prompt, ...extra } });

test('AC-10-5: importVastResults nhập ảnh hợp lệ, bỏ qua mọi trường hợp sai kèm lý do, không đổi trạng thái, không ghi đè', () => {
  const q = queue();
  const jobs = buildVastJobs(q);
  const [a, b, c] = jobs;
  const files = new Map([[a.file, ok(a)], [b.file, ok(b)], [c.file, ok(c)]]);
  const res = importVastResults(q, jobs, files, { date: '2026-12-17' });
  assert.deepEqual(res.imported.map((x) => x.key), [k3a, k3b, k4a]);
  const got = res.queue.items.find((i) => i.key === k3b);
  assert.deepEqual([got.state, got.attempts, got.kleinAttempts, got.file, got.model], ['generated', 2, 2, `tools/art/out/scene/${b.file}`, VAST_MODEL]);
  // nhập lại: "đã nhập", attempts không tăng
  const again = importVastResults(res.queue, jobs, files, { date: '2026-12-17' });
  assert.equal(again.imported.length, 0);
  assert.ok(again.skipped.every((s) => s.reason === 'đã nhập'));
  assert.equal(again.queue.items.find((i) => i.key === k3b).attempts, 2);

  const reasons = (fileMap, opts = {}, qq = q) => {
    const r = importVastResults(qq, [a], fileMap, { date: '2026-12-17', ...opts });
    assert.equal(r.imported.length, 0);
    assert.deepEqual(r.queue, qq, 'trạng thái không đổi');
    return r.skipped.map((s) => s.reason).join('|');
  };
  assert.match(reasons(new Map()), /không có ảnh/);
  assert.match(reasons(new Map([[a.file, { ...ok(a), size: { type: 'jpeg', width: 1024, height: 640 } }]])), /không phải PNG/);
  assert.match(reasons(new Map([[a.file, { ...ok(a), size: null }]])), /không phải PNG/);
  assert.match(reasons(new Map([[a.file, { ...ok(a), size: { type: 'png', width: 1024, height: 1024 } }]])), /sai cỡ/);
  assert.match(reasons(new Map([[a.file, { ...ok(a), meta: null }]])), /thiếu \.json/);
  assert.match(reasons(new Map([[a.file, ok(a, { key: 'khac' })]])), /\.json khác khoá/);
  assert.match(reasons(new Map([[a.file, ok(a, { prompt: 'prompt cũ' })]])), /prompt đã đổi/);
  assert.match(reasons(new Map([[a.file, ok(a)]]), { existing: new Set([a.file]) }), /không ghi đè/);
  const picked = { items: q.items.map((i) => (i.key === k3a ? { ...i, state: 'picked' } : i)) };
  assert.match(reasons(new Map([[a.file, ok(a)]]), {}, picked), /khoá đã picked/);
  // queue run song song đã tạo khoá này sau lúc pack: generated bằng file khác
  const byWorkers = { items: q.items.map((i) => (i.key === k3a ? { ...i, state: 'generated', attempts: 1, kleinAttempts: 1, file: `tools/art/out/scene/${k3a}-1.jpg` } : i)) };
  assert.match(reasons(new Map([[a.file, ok(a)]]), {}, byWorkers), /khoá đã generated/);
  // bị reject rồi tạo lại sau pack: số lần tạo đã đổi
  const moved = { items: q.items.map((i) => (i.key === k3a ? { ...i, state: 'rejected', attempts: 2, kleinAttempts: 2 } : i)) };
  assert.match(reasons(new Map([[a.file, ok(a)]]), {}, moved), /không phải lần tạo kế tiếp/);
  const stranger = importVastResults(q, [], new Map([['la.png', ok(a)]]), {});
  assert.deepEqual(stranger.skipped.map((s) => s.reason), ['không có trong jobs.json']);
  const unknown = importVastResults({ items: [] }, [a], new Map([[a.file, ok(a)]]), {});
  assert.deepEqual(unknown.skipped.map((s) => s.reason), ['khoá không có trong hàng đợi']);
});

test('AC-10-5: `vast import` chép ảnh hợp lệ vào out/scene, cập nhật hàng đợi, in lý do bỏ qua, không ghi đè, nhập lại không tăng', () => {
  const q = queue();
  const { dir, run } = tempArt(q);
  try {
    const jobs = buildVastJobs(q, { sets: ['de-3'] });
    const out = join(dir, 'vast', 'out');
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'jobs.json'), JSON.stringify({ version: 1, jobs }));
    const [a, b] = jobs;
    writeFileSync(join(out, a.file), png(1024, 640));
    writeFileSync(join(out, `${a.file}.json`), JSON.stringify({ key: a.key, prompt: a.prompt }));
    writeFileSync(join(out, b.file), png(800, 600));
    writeFileSync(join(out, 'hong.png'), png(1024, 640));
    writeFileSync(join(out, 'hong.png.json'), '{hỏng');
    writeFileSync(join(out, `${b.file}.json`), JSON.stringify({ key: b.key, prompt: b.prompt }));
    const res = run(['import', out]);
    assert.equal(res.status, 0, res.stderr);
    assert.match(res.stdout, /Nhập 1 ảnh/);
    assert.match(res.stdout, /Bỏ qua 1 \(sai cỡ 800×600\)/);
    assert.match(res.stdout, /không có trong jobs\.json\): hong\.png/, '.json hỏng không dừng cả lượt');
    assert.match(run(['pack', '--limit', '0']).stderr, /--limit cần một số nguyên dương/);
    assert.ok(existsSync(join(dir, 'out', 'scene', a.file)) && existsSync(join(dir, 'out', 'scene', `${a.file}.json`)));
    assert.ok(!existsSync(join(dir, 'out', 'scene', b.file)));
    const saved = JSON.parse(readFileSync(join(dir, 'gen-queue.json'), 'utf8'));
    const ia = saved.items.find((i) => i.key === a.key);
    assert.deepEqual([ia.state, ia.attempts, ia.model], ['generated', 1, VAST_MODEL]);
    assert.equal(saved.items.find((i) => i.key === b.key).state, 'rejected');
    const again = run(['import', out]);
    assert.match(again.stdout, /Nhập 0 ảnh/);
    assert.match(again.stdout, /đã nhập/);
    assert.equal(JSON.parse(readFileSync(join(dir, 'gen-queue.json'), 'utf8')).items.find((i) => i.key === a.key).attempts, 1);
    // file cùng tên đã có ở out/scene (ví dụ queue run) → không ghi đè
    const q2 = queue();
    writeFileSync(join(dir, 'gen-queue.json'), JSON.stringify(q2));
    writeFileSync(join(dir, 'out', 'scene', a.file), 'giữ nguyên');
    const clash = run(['import', out]);
    assert.match(clash.stdout, /không ghi đè/);
    assert.equal(readFileSync(join(dir, 'out', 'scene', a.file), 'utf8'), 'giữ nguyên');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ---------------- AC-10-6 ---------------- */

test('AC-10-6: README trong gói ghi đủ bước: chọn máy, chép gói, setup.sh, chạy thử, run.sh, lấy ảnh về, destroy, vast import', () => {
  const readme = read('README.txt');
  for (const s of ['RTX 4090', 'VRAM', '40 GB', 'scp -P <port> tools/art/vast/bundle.tgz', 'tar xzf bundle.tgz', 'bash setup.sh',
    'bash run.sh --limit 3', 'bash run.sh', 'rsync -a', 'destroy', 'node scripts/gen-art.mjs vast import tools/art/vast/out', 'CUDA >= 12.8']) {
    assert.ok(readme.includes(s), s);
  }
  assert.ok(readme.indexOf('rsync') < readme.lastIndexOf('destroy'), 'lấy ảnh về trước khi destroy');
  const spec = readFileSync(join(root, 'docs', 'specs', 'SPEC-10-tao-hinh-gpu-thue-vast.md'), 'utf8');
  const guide = spec.slice(spec.indexOf('## Thuê GPU'), spec.indexOf('## Luồng chạy'));
  for (const s of ['vast pack', 'RTX 4090', 'scp', 'bash setup.sh', 'run.sh --limit 3', 'rsync', 'destroy', 'vast import']) assert.ok(guide.includes(s), s);
});

test('AC-8-11: vast --seeds N: N việc mỗi khoá, ứng viên 1 như --seeds 1, seed riêng; import nhận mọi ứng viên hợp lệ, một lần tạo', () => {
  const q = queue();
  const one = buildVastJobs(q);
  const three = buildVastJobs(q, { seeds: 3 });
  assert.equal(three.length, one.length * 3);
  const mine = three.filter((j) => j.key === k3b);
  assert.deepEqual(mine.map((j) => j.file), [`${k3b}-2.png`, `${k3b}-2c2.png`, `${k3b}-2c3.png`]);
  assert.deepEqual(mine[0], one.find((j) => j.key === k3b), 'ứng viên 1 trùng --seeds 1');
  assert.deepEqual(mine.map((j) => j.seed), [vastSeed(k3b, 2), vastSeed(k3b, '2c2'), vastSeed(k3b, '2c3')]);
  assert.equal(new Set(mine.map((j) => j.seed)).size, 3);
  assert.ok(mine.every((j) => j.prompt === mine[0].prompt));
  for (const bad of [0, MAX_SEEDS + 1, 1.5, NaN]) assert.throws(() => buildVastJobs(q, { seeds: bad }), /--seeds/);
  assert.equal(buildVastJobs(q, { seeds: MAX_SEEDS, limit: 1 }).length, MAX_SEEDS, '--limit đếm theo khoá');

  // import: ứng viên 2 sai cỡ bị bỏ, ứng viên 1 và 3 vẫn nhập; một lần markGenerated
  const files = new Map(mine.map((j) => [j.file, ok(j)]));
  files.set(mine[1].file, { ...ok(mine[1]), size: { type: 'png', width: 512, height: 512 } });
  const res = importVastResults(q, mine, files, { date: '2026-12-18' });
  assert.deepEqual(res.imported.map((x) => x.file), [mine[0].file, mine[2].file]);
  assert.match(res.skipped.map((s) => s.reason).join(), /sai cỡ/);
  const got = res.queue.items.find((i) => i.key === k3b);
  assert.deepEqual([got.state, got.attempts, got.kleinAttempts, got.file], ['generated', 2, 2, `tools/art/out/scene/${mine[0].file}`]);
  assert.deepEqual(got.candidates, [mine[0], mine[2]].map((j) => `tools/art/out/scene/${j.file}`));
  // chỉ ứng viên c3 hợp lệ: file = c3
  const only3 = importVastResults(q, mine, new Map([[mine[2].file, ok(mine[2])]]), { date: '2026-12-18' });
  assert.equal(only3.queue.items.find((i) => i.key === k3b).file, `tools/art/out/scene/${mine[2].file}`);
  // ứng viên prompt cũ bị bỏ
  const stale = importVastResults(q, mine, new Map([[mine[0].file, ok(mine[0], { prompt: 'cũ' })], [mine[2].file, ok(mine[2])]]), { date: '2026-12-18' });
  assert.deepEqual(stale.imported.map((x) => x.file), [mine[2].file]);
  // nhập lại không tăng lần
  const again = importVastResults(res.queue, mine, files, { date: '2026-12-18' });
  assert.equal(again.imported.length, 0);
  assert.equal(again.queue.items.find((i) => i.key === k3b).attempts, 2);
  assert.deepEqual(again.skipped.filter((x) => x.key === k3b && x.reason === 'đã nhập').map((x) => x.file), [mine[0].file, mine[2].file], 'nhập lại theo candidates');
  // nhập lại khi file đang là ứng viên c3: vẫn "đã nhập"
  const again3 = importVastResults(only3.queue, mine, new Map([[mine[2].file, ok(mine[2])]]), {});
  assert.equal(again3.imported.length, 0);
  assert.equal(again3.skipped.find((x) => x.file === mine[2].file).reason, 'đã nhập');
  assert.equal(again3.queue.items.find((i) => i.key === k3b).attempts, 2);
  // mọi ứng viên hỏng: trạng thái không đổi
  const allBad = importVastResults(q, mine, new Map(mine.map((j) => [j.file, { ...ok(j), meta: null }])), {});
  assert.equal(allBad.imported.length, 0);
  assert.deepEqual(allBad.queue, q);
  // tên ứng viên ngoài 2..MAX_SEEDS không nhận
  const weird = { ...mine[1], file: `${k3b}-2c9.png` };
  assert.match(importVastResults(q, [weird], new Map([[weird.file, ok(weird)]]), {}).skipped[0].reason, /không phải lần tạo kế tiếp/);
});

test('AC-8-12: vast pack nhận khoá rejected có 3 lần klein, bỏ khoá đủ 4 lần (MAX_KLEIN = 4)', () => {
  assert.equal(MAX_KLEIN, 4);
  const [x, y] = keys(5);
  const q = { version: 1, items: [item(x, 'de-5', 'rejected', { attempts: 3, kleinAttempts: 3 }), item(y, 'de-5', 'rejected', { attempts: 4, kleinAttempts: 4 })] };
  const jobs = buildVastJobs(q, { seeds: 3 });
  assert.deepEqual([...new Set(jobs.map((j) => j.key))], [x]);
  assert.deepEqual(jobs.map((j) => j.file), [`${x}-4.png`, `${x}-4c2.png`, `${x}-4c3.png`]);
});
