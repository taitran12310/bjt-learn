// Logic thuần phía trình duyệt (không DOM) — kiểm thử bằng node:test.

/** Số sao 0–3 theo tỉ lệ đúng: <50% -> 0, ≥50% -> 1, ≥80% -> 2, 100% -> 3. */
export function stars(correct, total) {
  if (!total) return 0;
  const r = correct / total;
  if (r >= 1) return 3;
  if (r >= 0.8) return 2;
  if (r >= 0.5) return 1;
  return 0;
}

/** Nhãn chữ cho số sao (icon sao vẽ bằng SVG ở app.mjs). */
export const starLabel = (n) => `${n}/3 sao`;

/** Ngày địa phương dạng YYYY-MM-DD. */
export function localDay(date) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

function dayDiff(a, b) {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000);
}

/** Chuỗi ngày học liên tiếp: cùng ngày giữ nguyên, ngày kế tiếp +1, cách quãng thì về 1. */
export function nextStreak(prev, today) {
  if (!prev || !prev.last) return { count: 1, last: today };
  const d = dayDiff(prev.last, today);
  if (d <= 0) return { count: prev.count || 1, last: prev.last };
  if (d === 1) return { count: (prev.count || 0) + 1, last: today };
  return { count: 1, last: today };
}

/** Bọc localStorage: lỗi (chế độ riêng tư, đầy bộ nhớ, dữ liệu hỏng) không làm hỏng trang. */
export function createStore(storage, prefix = 'bjt-learn:') {
  return {
    get(key, fallback = null) {
      try {
        const raw = storage?.getItem(prefix + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    remove(key) {
      try {
        storage?.removeItem(prefix + key);
        return true;
      } catch {
        return false;
      }
    },
    /** localStorage có ghi được không (chế độ riêng tư có thể chặn). */
    available() {
      try {
        storage.setItem(prefix + '__t', '1');
        storage.removeItem(prefix + '__t');
        return true;
      } catch {
        return false;
      }
    },
    set(key, value) {
      try {
        storage?.setItem(prefix + key, JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
  };
}

/** Lưu kết quả tốt nhất của một level. */
export function recordBest(prev, correct, total) {
  const s = stars(correct, total);
  if (prev && prev.correct >= correct && prev.total === total) return prev;
  return { correct, total, stars: s };
}

/**
 * Trạng thái bài thi thử (thuần, bất biến).
 * parts: [{part, ids:[...]}]. Phần 1–2 chỉ đi tới; phần 3 được quay lại.
 */
export function mockInit(parts) {
  return { parts, p: 0, q: 0, answers: {}, finished: false };
}

export const mockCurrentId = (s) => s.parts[s.p].ids[s.q];
export const canGoBack = (s) => !s.finished && s.parts[s.p].part === 3 && s.q > 0;

export function mockAnswer(s, id, choice) {
  if (s.finished) return s;
  const part = s.parts.find((p) => p.ids.includes(id));
  if (!part) return s;
  // Phần 1–2: chỉ trả lời câu hiện tại.
  if (part.part !== 3 && id !== mockCurrentId(s)) return s;
  return { ...s, answers: { ...s.answers, [id]: choice } };
}

export function mockNext(s) {
  if (s.finished) return s;
  const ids = s.parts[s.p].ids;
  if (s.q + 1 < ids.length) return { ...s, q: s.q + 1 };
  if (s.p + 1 < s.parts.length) return { ...s, p: s.p + 1, q: 0 };
  return { ...s, finished: true };
}

/** Trạng thái từng vạch tiến độ của phần đang làm (AC-1-34): 'done' câu đã qua, 'cur' câu đang làm, 'todo' câu chưa tới. */
export function partTicks(total, current) {
  return Array.from({ length: Math.max(0, total) }, (_, i) => (i < current ? 'done' : i === current ? 'cur' : 'todo'));
}

export function mockPrev(s) {
  return canGoBack(s) ? { ...s, q: s.q - 1 } : s;
}

/** Kết thúc ngay (hết giờ phần 3). */
export const mockFinish = (s) => ({ ...s, finished: true });

/** Hết giờ một phần (chế độ giờ thật): sang đầu phần sau, hoặc kết thúc nếu là phần cuối. */
export function mockSkipPart(s) {
  if (s.finished) return s;
  if (s.p + 1 < s.parts.length) return { ...s, p: s.p + 1, q: 0 };
  return { ...s, finished: true };
}

/** Kết quả theo phần; key = id câu, answerKey[id] = chỉ số đáp án đúng. */
export function mockScore(s, answerKey) {
  return s.parts.map((p) => ({
    part: p.part,
    total: p.ids.length,
    answered: p.ids.filter((id) => s.answers[id] != null).length,
    correct: p.ids.filter((id) => s.answers[id] === answerKey[id]).length,
  }));
}

/** Thứ tự 9 dạng câu chính thức (phần 1 -> 3). */
export const TYPE_ORDER = Object.freeze(['場面把握', '発言聴解', '総合聴解', '状況把握', '資料聴読解', '総合聴読解', '語彙・文法', '表現読解', '総合読解']);
export const LEVEL_ORDER = Object.freeze(['j4', 'j3', 'j2', 'j1', 'j1-plus']);

/** Thời lượng đề thật (giây) và số câu mỗi phần -> tỉ lệ giây/câu (1,8 / 1,2 / 1 phút). */
export const REAL_PARTS = Object.freeze({ 1: { sec: 45 * 60, n: 25 }, 2: { sec: 30 * 60, n: 25 }, 3: { sec: 30 * 60, n: 30 } });
export const secondsPerQuestion = (part) => REAL_PARTS[part].sec / REAL_PARTS[part].n;
export const partSeconds = (part, count) => Math.round(count * secondsPerQuestion(part));

/**
 * Đề "Thi giờ thật": mọi câu của ngân hàng, xếp theo dạng câu chính thức rồi theo level.
 * questions: [{id, part, type, level}] -> [{part, ids, seconds}] (bỏ phần rỗng).
 */
export function buildRealExam(questions) {
  const rank = (q) => TYPE_ORDER.indexOf(q.type) * 10 + LEVEL_ORDER.indexOf(q.level);
  const sorted = [...questions].sort((a, b) => rank(a) - rank(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return [1, 2, 3]
    .map((part) => {
      const ids = sorted.filter((q) => q.part === part).map((q) => q.id);
      return { part, ids, seconds: partSeconds(part, ids.length) };
    })
    .filter((p) => p.ids.length);
}

export const HISTORY_KEY = 'mock-history';

/** Giao diện đang dùng (AC-1-31): lựa chọn đã lưu nếu hợp lệ, không thì theo hệ điều hành. */
export function resolveTheme(saved, prefersDark) {
  return saved === 'dark' || saved === 'light' ? saved : prefersDark ? 'dark' : 'light';
}
export const HISTORY_MAX = 100;

/** Bản ghi một lần thi thử (AC-1-23); set ("quick" | "de-n") và byType (đúng/tổng theo dạng) từ SPEC-5. */
export function historyRecord({ mode, set, startedAt, finishedAt, timedOut, scores, byType }) {
  const correct = scores.reduce((a, p) => a + p.correct, 0);
  const total = scores.reduce((a, p) => a + p.total, 0);
  return {
    id: `${finishedAt}-${Math.random().toString(36).slice(2, 8)}`,
    mode,
    startedAt,
    finishedAt,
    durationSec: Math.max(0, Math.round((finishedAt - startedAt) / 1000)),
    timedOut: !!timedOut,
    parts: scores.map(({ part, correct, answered, total }) => ({ part, correct, answered, total })),
    correct,
    total,
    ...(set ? { set } : {}),
    ...(byType ? { byType } : {}),
  };
}

const asList = (h) => (Array.isArray(h) ? h.filter((r) => r && typeof r.id === 'string') : []);
/** Thêm bản ghi, mới nhất trước, giữ tối đa HISTORY_MAX. */
export const historyAdd = (h, rec) => [rec, ...asList(h)].slice(0, HISTORY_MAX);
export const historyRemove = (h, id) => asList(h).filter((r) => r.id !== id);
export const historyList = (h) => [...asList(h)].sort((a, b) => b.finishedAt - a.finishedAt);

/** Thời lượng dạng "12 phút 05 giây". */
export function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return m ? `${m} phút ${String(s % 60).padStart(2, '0')} giây` : `${s} giây`;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Giọng tiếng Nhật chuẩn, ưu tiên trước các giọng "vui" (Eddy, Grandma…) của macOS. */
export const PREFERRED_JA_VOICES = Object.freeze(['Kyoko', 'Otoya', 'O-Ren', 'Hattori', 'Google 日本語', 'Nanami', 'Haruka', 'Ayumi', 'Ichiro', 'Sayaka']);

/** Chọn giọng tiếng Nhật; null nếu không có. */
export function pickJapaneseVoice(voices) {
  const ja = (voices || []).filter((v) => /^ja(-|_|$)/i.test(v.lang || ''));
  const preferred = (v) => PREFERRED_JA_VOICES.some((n) => (v.name || '').includes(n));
  return ja.find((v) => preferred(v) && v.localService) || ja.find(preferred) || ja.find((v) => v.localService) || ja[0] || null;
}



/** Dropdown chọn level trên header (SPEC-12 AC-12-2): Escape đóng và trả focus về nút; bấm hoặc focus ra ngoài thì đóng.
 *  Không dùng focusout: Safari không focus liên kết khi bấm chuột, menu sẽ đóng trước khi click tới liên kết. */
export function levelMenu(doc) {
  const d = doc.querySelector('.lv-menu details');
  if (!d) return;
  const out = (e) => { if (!d.contains(e.target)) d.open = false; };
  doc.addEventListener('click', out);
  doc.addEventListener('focusin', out);
  doc.addEventListener('keydown', (e) => { if (e.key == 'Escape' && d.open) { d.open = false; d.firstChild.focus(); } });
}
