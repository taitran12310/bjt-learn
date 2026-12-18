// Luyện tập ở trang level (.quiz): chấm từng câu, sao, kết quả tốt nhất. study.mjs tải lười module này chỉ khi trang có .quiz,
// để trang thi thử và trang chọn bộ đề không tính nó vào ngân sách (SPEC-17 AC-17-6).
import { stars, recordBest } from './core.mjs';
import { starRow } from './icons.mjs';

/** Gắn hành vi luyện tập cho khung .quiz; markCard/resetCard dùng chung với máy thi (study.mjs). */
export function mountQuiz(quiz, { store, $$, markCard, resetCard, touchStreak }) {
  const level = quiz.dataset.level;
  const total = Number(quiz.dataset.total);
  const scoreEl = quiz.querySelector('[data-score]');
  const starsEl = quiz.querySelector('[data-stars]');
  const doneEl = quiz.querySelector('[data-done]');
  const doneBody = quiz.querySelector('[data-done-body]');
  let correct = 0;
  let answered = 0;
  const update = () => {
    scoreEl.textContent = String(correct);
    starsEl.innerHTML = starRow(stars(correct, total));
  };
  quiz.addEventListener('click', (e) => {
    const opt = e.target.closest('.opt');
    if (!opt || opt.disabled) return;
    const card = opt.closest('.q-card');
    if (card.classList.contains('is-correct') || card.classList.contains('is-wrong')) return;
    if (markCard(card, Number(opt.dataset.i))) correct += 1;
    answered += 1;
    update();
    if (answered === total) {
      store.set(`best:${level}`, recordBest(store.get(`best:${level}`), correct, total));
      const s = touchStreak();
      const n = stars(correct, total);
      const praise = n === 3 ? 'Xuất sắc!' : n === 2 ? 'Rất tốt!' : n === 1 ? 'Khá lắm, cố thêm chút nữa!' : 'Đừng nản, xem giải thích rồi làm lại nhé!';
      doneBody.innerHTML = `<p class="done-title">${praise} ${correct}/${total} câu đúng ${starRow(n)}</p>`
        + `<p>Chuỗi học: ${s.count} ngày. Kết quả tốt nhất được lưu trên máy này.</p>`;
      doneEl.hidden = false;
    }
  });
  quiz.querySelector('[data-reset]')?.addEventListener('click', () => {
    $$('.q-card', quiz).forEach(resetCard);
    correct = 0;
    answered = 0;
    doneEl.hidden = true;
    update();
    quiz.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
}
