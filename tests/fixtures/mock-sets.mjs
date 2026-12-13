// Bộ đề giả lập cho test SPEC-5 (không phải nội dung thật): đúng khung 80 câu, mọi chữ Hán có furigana, nội dung không trùng.
import { QUESTION_TYPES, SET_FRAME, SET_BANDS } from '../../src/lib/schema.mjs';

const TYPES = Object.keys(QUESTION_TYPES);
const explanation = { correct: 'Vì…', options: ['Đúng', 'Sai', 'Sai', 'Sai'] };
const DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const READ = ['ぜろ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
/** Chuỗi có chữ Hán kèm furigana, khác nhau theo số k (để không trùng). */
const tag = (k) => String(k).split('').map((d) => `{${DIGITS[d]}|${READ[d]}}`).join('');

/** Danh sách (dạng, level) của 80 câu theo khung: nhóm J5–J4 dùng J4. */
export function frameSlots() {
  return TYPES.flatMap((type) => SET_BANDS.flatMap((band, j) => Array(SET_FRAME[type][j]).fill({ type, level: band === 'J5–J4' ? 'J4' : band })));
}

/** Câu giả lập hợp lệ của một dạng; k làm nội dung duy nhất; scene trỏ khoá `t-<id>` (khoá chờ ảnh giả). */
export function fakeQuestion(type, id, level, k) {
  const part = QUESTION_TYPES[type];
  const q = {
    id, part, type, level,
    stem: `{会議|かいぎ}${tag(k)}は（　　）ですか。`,
    options: ['あ', 'い', 'う', 'え'].map((x) => `${x}${tag(k)}`),
    answer: 0, explanation, author: 'au',
  };
  if (part !== 3) q.audio = [{ speaker: '男', text: `{資料|しりょう}${tag(k)}を{確認|かくにん}してください。` }, { speaker: 'ナレーター', text: '{何|なに}をしますか。' }];
  if (['場面把握', '発言聴解', '総合聴解', '状況把握'].includes(type)) q.scene = { art: `t-${id}`, vi: 'Cảnh giả lập' };
  if (['資料聴読解', '総合聴読解'].includes(type)) q.document = { kind: 'text', title: `資料${k}`, lines: [`項目${k}`] };
  if (type === '総合読解') q.passage = { title: `{報告|ほうこく}${tag(k)}`, lines: [`{件名|けんめい}${tag(k)}`, `{本文|ほんぶん}${tag(k)}`] };
  return q;
}

const META = 'Bộ đề giả lập dùng trong test: 80 câu theo đúng cấu trúc đề thật, 3 phần 45/30/30 phút, kết quả theo phần và theo 9 dạng câu, không phải điểm BJT.';

export function setMeta(id) {
  const n = id.replace(/^de-/, '');
  return { id, name: `Đề ${n}`, title: `Đề ${n}: thi thử BJT 80 câu như đề thật`, metaDescription: META, intro: `Đề ${n} gồm 80 câu tự soạn theo cấu trúc đề thật.` };
}

/** Bộ đề giả lập hoàn chỉnh (80 câu) — offset tách nội dung giữa các bộ. */
export function fakeSet(id = 'de-1', offset = 0) {
  const prefix = `d${id.replace(/^de-/, '')}-q`;
  const questions = frameSlots().map((s, i) => fakeQuestion(s.type, `${prefix}${String(i + 1).padStart(2, '0')}`, s.level, offset + i + 1));
  return { ...setMeta(id), questions };
}

/** Khoá hình (giả) mà bộ đề dùng — truyền vào `pendingScenes` để mô phỏng bản nháp. */
export const sceneKeysOf = (...sets) => sets.flatMap((st) => st.questions.filter((q) => q.scene).map((q) => q.scene.art));

/**
 * Bộ đề 80 câu ghép từ bản sao câu luyện thật (đủ dài như câu thật, hình cảnh có ảnh) — để thử dựng trang và đo dung lượng HTML.
 * Không dùng cho kiểm schema (câu trùng câu luyện).
 */
export function clonedSet(id, practice) {
  const prefix = `d${id.replace(/^de-/, '')}-q`;
  const used = {};
  const questions = frameSlots().map((s, i) => {
    const pool = practice.filter((q) => q.type === s.type);
    const src = pool[(used[s.type] = (used[s.type] ?? -1) + 1) % pool.length];
    const { review, ...rest } = structuredClone(src);
    return { ...rest, id: `${prefix}${String(i + 1).padStart(2, '0')}`, level: s.level };
  });
  return { ...setMeta(id), questions };
}
