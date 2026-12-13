// Hàm thuần cho scripts/gen-art.mjs (SPEC-6 AC-6-7): nhận diện lỗi hết hạn mức Workers AI và lập danh sách khoá còn thiếu.

/** Lỗi hết hạn mức ngày: HTTP 429 hoặc thông báo nói tới neurons/allocation/quota. Lỗi bộ lọc 3030 và 400 thường không phải. */
export function isQuotaError(status, message = '') {
  return status === 429 || /neuron|allocation|quota/i.test(String(message));
}

/** Khoá vừa lỗi hạn mức và mọi khoá phía sau (chưa thử) theo thứ tự lượt chạy. */
export function remainingKeys(keys, failedKey) {
  const i = keys.indexOf(failedKey);
  return i < 0 ? [] : keys.slice(i);
}

/** Danh sách "Chưa tạo được": khoá lỗi trước đó trong lượt + khoá còn lại khi hết hạn mức, giữ thứ tự, không trùng. */
export function missingKeys(failedBefore, keys, quotaKey) {
  return [...new Set([...failedBefore, ...(quotaKey ? remainingKeys(keys, quotaKey) : [])])];
}
