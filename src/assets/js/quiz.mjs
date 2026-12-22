// Luyện tập ở trang level (.quiz): chấm từng câu, sao, kết quả tốt nhất. study.mjs tải lười module này chỉ khi trang có .quiz,
// để trang thi thử và trang chọn bộ đề không tính nó vào ngân sách (SPEC-17 AC-17-6).
import { stars, recordBest, starRow } from './stars.mjs';

/** Gắn hành vi luyện tập cho khung .quiz; markCard/resetCard dùng chung với máy thi (study.mjs). */
export function mountQuiz(quiz, { store, $$, markCard, resetCard, touchStreak }) {
  const level = quiz.dataset.level;
  const total = Number(quiz.dataset.total);
  const scoreEl = quiz.querySelector('[data-score]');
  const doneCountEl = quiz.querySelector('[data-answered]');
  const starsEl = quiz.querySelector('[data-stars]');
  const doneEl = quiz.querySelector('[data-done]');
  const doneBody = quiz.querySelector('[data-done-body]');
  const wrongBtn = quiz.querySelector('[data-wrong]');
  const resets = $$('[data-reset]', quiz);
  let correct = 0;
  let answered = 0;
  const update = () => {
    scoreEl.textContent = String(correct);
    if (doneCountEl) doneCountEl.textContent = String(answered);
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
    // SPEC-18 AC-18-1: nút vừa bấm bị khoá nên focus chuyển tới dòng phản hồi (chữ đã ghi trong markCard)
    const fb = card.querySelector('.feedback');
    if (answered < total && fb) { fb.tabIndex = -1; fb.focus({ preventScroll: true }); }
    if (answered === total) {
      store.set(`best:${level}`, recordBest(store.get(`best:${level}`), correct, total));
      const s = touchStreak();
      const n = stars(correct, total);
      const praise = n === 3 ? 'Xuất sắc!' : n === 2 ? 'Rất tốt!' : n === 1 ? 'Khá lắm, cố thêm chút nữa!' : 'Đừng nản, xem giải thích rồi làm lại nhé!';
      doneBody.innerHTML = `<p class="done-title">${praise} ${correct}/${total} câu đúng ${starRow(n)}</p>`
        + `<p>Chuỗi học: ${s.count} ngày. Kết quả tốt nhất được lưu trên máy này.</p>`;
      doneEl.hidden = false;
      // SPEC-20 AC-20-3: bước tiếp theo nằm trong hộp; ẩn nút "Làm lại" bên dưới để không có hai nút giống nhau
      wrongBtn.hidden = n === 3;
      resets.at(-1).hidden = true;
      // AC-18-2: hộp hoàn thành ra giữa màn hình và nhận focus
      doneEl.tabIndex = -1;
      doneEl.scrollIntoView({ behavior: 'instant', block: 'center' });
      doneEl.focus({ preventScroll: true });
    }
  });
  wrongBtn.addEventListener('click', () => {
    const head = quiz.querySelector('.q-card.is-wrong .q-head');
    head.tabIndex = -1;
    head.focus({ preventScroll: true });
    head.closest('.q-card').scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  for (const b of resets) b.addEventListener('click', () => {
    // AC-18-4: đang làm dở thì hỏi trước khi xoá
    if (answered > 0 && answered < total && !window.confirm('Xoá các câu đã làm và làm lại từ đầu?')) return;
    $$('.q-card', quiz).forEach(resetCard);
    correct = 0;
    answered = 0;
    doneEl.hidden = true;
    resets.at(-1).hidden = false;
    update();
    quiz.scrollIntoView({ behavior: 'instant', block: 'start' });
    const h = quiz.querySelector('#qz-h');
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  });
}
