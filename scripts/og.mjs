// Tạo ảnh chia sẻ og.png 1200×630 (AC-1-24): ghi tools/og.html từ art.ogHtml, lưu sha256 vào tools/og.sha256,
// rồi chụp bằng Chrome headless (nếu có). Test chỉ kiểm og.html trùng hash và og.png đúng 1200×630.
//   node scripts/og.mjs            ghi og.html + og.sha256 + chụp og.png
//   CHROME=/đường/dẫn/chrome node scripts/og.mjs
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { ogHtml, HERO_PATH } from '../src/lib/art.mjs';
import { imageSize } from '../src/lib/images.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = JSON.parse(readFileSync(join(root, 'src', 'content', 'site.json'), 'utf8'));
const htmlPath = join(root, 'tools', 'og.html');
const html = ogHtml({ heroSrc: `../src/assets/${HERO_PATH}`, siteName: site.name });
writeFileSync(htmlPath, html);
const sha = createHash('sha256').update(html).digest('hex');
writeFileSync(join(root, 'tools', 'og.sha256'), `${sha}\n`);
console.log(`tools/og.html sha256 ${sha}`);

const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!existsSync(chrome)) {
  console.log('Không thấy Chrome: hãy mở tools/og.html, chụp 1200×630 và lưu src/assets/og.png.');
} else {
  const out = join(root, 'src', 'assets', 'og.png');
  const profile = mkdtempSync(join(tmpdir(), 'og-chrome-'));
  try {
    execFileSync(chrome, ['--headless=new', '--disable-gpu', `--user-data-dir=${profile}`, '--window-size=1200,630',
      '--hide-scrollbars', '--force-device-scale-factor=1', `--screenshot=${out}`, pathToFileURL(htmlPath).href], { stdio: 'pipe' });
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
  const size = imageSize(readFileSync(out));
  if (size?.width !== 1200 || size?.height !== 630) throw new Error(`og.png ${size?.width}×${size?.height}, cần 1200×630`);
  console.log('src/assets/og.png 1200×630');
}
