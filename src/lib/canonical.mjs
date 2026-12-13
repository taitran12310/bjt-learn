// Chuẩn hoá JSON và tính hash nội dung cho quy trình kiểm định (SPEC-1, mục "Quy trình kiểm định dữ liệu").
// JSON chuẩn hoá: khoá object sắp xếp theo thứ tự mã Unicode ở mọi cấp, giữ nguyên thứ tự mảng,
// không có khoảng trắng, mã hoá UTF-8 khi băm.
import { createHash } from 'node:crypto';

export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',')}}`;
}

/**
 * Nội dung đem băm của một mục: bỏ `review`; `scene.art` thay bằng `khoá@sha256(file ảnh)` để thay ảnh cảnh
 * cũng làm hash đổi và mục phải được duyệt lại (AC-1-24). sceneShas: {khoá: sha256} (art.mjs → sceneShas(images)).
 */
export function hashContent(item, sceneShas = {}) {
  const { review, ...content } = item;
  if (content.scene && content.scene.art) {
    const sha = sceneShas[content.scene.art];
    if (!sha) throw new Error(`Thiếu ảnh cảnh "${content.scene.art}" để tính hash mục ${item.id}`);
    content.scene = { ...content.scene, art: `${content.scene.art}@${sha}` };
  }
  return content;
}

/** Hash của một mục (câu hỏi / từ vựng). */
export function itemHash(item, sceneShas = {}) {
  return createHash('sha256').update(canonicalJson(hashContent(item, sceneShas)), 'utf8').digest('hex');
}

/**
 * Khoá hình của mục chưa có ảnh (khoá chờ ảnh, SPEC-5), hoặc null. Mục như vậy không tính được hash nên chưa được đưa đi
 * kiểm định: review-export/review-apply bỏ qua, mỗi câu có hình chỉ duyệt một lần cùng ảnh thật.
 */
export function pendingScene(item, sceneShas = {}) {
  const art = item?.scene?.art;
  return art && !sceneShas[art] ? art : null;
}
