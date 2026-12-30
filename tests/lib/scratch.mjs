// BL-28: bản sao kho tạm của test pipeline/batch phải tự dọn — trước đây pipe-*/batch-* dưới os.tmpdir()
// không bị xoá (tích ~60 GB, 2026-12-29) và một `set-pipe.mjs land 20` mồ côi treo > 14 giờ.
// - scratchDir(): mkdtemp + ghi sổ; sau mỗi test (pass hay fail) afterEach xoá, `exit` dọn nốt phần sót.
// - execFileSync/spawnSync: như của node:child_process nhưng có hạn giờ và SIGKILL, nên tiến trình con treo
//   bị giết (test fail) thay vì chặn test mãi rồi mồ côi khi test bị huỷ.
// - Trước khi xoá, giết mọi tiến trình còn chạy có đường dẫn thư mục tạm trong dòng lệnh (set-pipe.mjs, plan-set…).
import { afterEach, after } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import * as cp from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LIMIT = { timeout: 10 * 60_000, killSignal: 'SIGKILL' };
export const execFileSync = (file, args, opts = {}) => cp.execFileSync(file, args, { ...LIMIT, ...opts });
export const spawnSync = (file, args, opts = {}) => cp.spawnSync(file, args, { ...LIMIT, ...opts });

const dirs = new Set();
export const scratchDir = (prefix) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  dirs.add(d);
  return d;
};

const killUnder = (d) => {
  // pkill -f khớp regex trên cả dòng lệnh; đường dẫn mkdtemp chỉ có chữ, số, / _ - . nên không cần thoát.
  if (process.platform !== 'win32') cp.spawnSync('pkill', ['-KILL', '-f', d], { stdio: 'ignore', timeout: 10_000 });
};

export const dropScratch = () => {
  for (const d of dirs) {
    killUnder(d);
    rmSync(d, { recursive: true, force: true, maxRetries: 3 });
    dirs.delete(d);
  }
};

afterEach(dropScratch);
after(dropScratch);
process.on('exit', dropScratch);
// Ctrl-C / huỷ test: mặc định Node chết ngay, bỏ lại thư mục và tiến trình con; ở đây dọn rồi mới thoát.
// (Đang kẹt trong lệnh đồng bộ thì tín hiệu chờ tới khi lệnh xong hoặc hết hạn giờ ở trên.)
for (const [sig, code] of [['SIGINT', 130], ['SIGTERM', 143]]) process.once(sig, () => { dropScratch(); process.exit(code); });
