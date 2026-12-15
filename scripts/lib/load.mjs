// Đọc nội dung từ đĩa (I/O). Các module trong src/lib nhận dữ liệu này và không tự đọc file.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { imageSize } from '../../src/lib/images.mjs';
import { pendingSceneKeys, sceneFiles } from '../../src/lib/art.mjs';
import { SCENES as PROMPT_SCENES, MOCK_SCENES } from '../art-prompts.mjs';

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    throw new Error(`Không đọc được ${file}: ${err.message}`);
  }
};

/** Mọi ảnh trong src/assets/img: {'img/scene/x.jpg': {sha256, width, height, bytes}}. */
export function loadImages(root) {
  const assets = join(root, 'src', 'assets');
  const dir = join(assets, 'img');
  const out = {};
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(png|jpe?g|webp)$/i.test(name)) {
        const buf = readFileSync(p);
        const size = imageSize(buf) || {};
        out[relative(assets, p).split(sep).join('/')] = {
          sha256: createHash('sha256').update(buf).digest('hex'), width: size.width, height: size.height, bytes: buf.length,
        };
      }
    }
  };
  walk(dir);
  return out;
}

export function loadContent(root) {
  const contentDir = join(root, 'src', 'content');
  const levelDir = join(contentDir, 'levels');
  const reviewDir = join(root, 'docs', 'content-review');
  const levels = readdirSync(levelDir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => readJson(join(levelDir, f)));
  const reports = {};
  if (existsSync(reviewDir)) {
    for (const f of readdirSync(reviewDir)) {
      // prepass-*.json (SPEC-7 AC-7-12) và samples.json không phải báo cáo reviewer: đọc riêng bên dưới.
      if (f.endsWith('.json') && !f.startsWith('_') && !f.startsWith('prepass-') && f !== 'samples.json') reports[f.replace(/\.json$/, '')] = readJson(join(reviewDir, f));
    }
  }
  // Bộ đề thi thử (SPEC-5): src/content/mock-sets/<id>.json, giữ tên file để kiểm id trùng tên file.
  const setDir = join(contentDir, 'mock-sets');
  const sets = existsSync(setDir)
    ? readdirSync(setDir).filter((f) => f.endsWith('.json') && !f.startsWith('_')).sort().map((f) => ({ ...readJson(join(setDir, f)), file: f }))
    : [];
  // SPEC-7: ma trận tình huống, cụm cố định, cặp gần giống đã xác nhận, mục tiêu số bộ; pre-pass câu có hình, mẫu reviewer 3.
  const opt = (p, fallback) => (existsSync(p) ? readJson(p) : fallback);
  const scale = {
    topics: opt(join(setDir, '_topics.json'), null),
    phrases: opt(join(setDir, '_phrases.json'), null),
    similarOk: opt(join(setDir, '_similar-ok.json'), null),
    plan: opt(join(setDir, '_plan.json'), null),
    prepass: existsSync(reviewDir) ? readdirSync(reviewDir).filter((f) => /^prepass-.+\.json$/.test(f)).sort()
      .flatMap((f) => readJson(join(reviewDir, f))) : [],
    samples: opt(join(reviewDir, 'samples.json'), []),
  };
  const manifest = existsSync(join(root, 'tools', 'art', 'manifest.json')) ? readJson(join(root, 'tools', 'art', 'manifest.json')) : {};
  return {
    site: readJson(join(contentDir, 'site.json')),
    facts: readJson(join(contentDir, 'facts.json')),
    mock: readJson(join(contentDir, 'mock.json')),
    levels,
    reports,
    images: loadImages(root),
    sets,
    scale,
    // SPEC-3: Knowledge Graph hội thoại.
    chat: opt(join(contentDir, 'chat', 'bjt-kg.json'), null),
    mockScenes: MOCK_SCENES,
    manifest,
    // Ảnh cảnh theo manifest (SPEC-8): khoá → 'img/scene/<khoá>.<jpg|webp>'; khoá bộ đề có ảnh pick là khoá hợp lệ khi build thường.
    sceneFiles: sceneFiles(manifest),
    // Khoá có prompt nhưng chưa có ảnh: chỉ bản nháp nhận (SPEC-5, schema `pendingScenes`).
    pendingScenes: pendingSceneKeys([...Object.keys(PROMPT_SCENES), ...Object.keys(MOCK_SCENES)], manifest),
    version: readJson(join(root, 'package.json')).version,
  };
}
