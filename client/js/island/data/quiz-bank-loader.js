// quiz-bank-loader.js — Nạp 1 lần ngân hàng câu hỏi quiz-bank.json (dùng chung cho learn.js, teacher-quiz.js, mg/quiz.js).
// Dùng đường dẫn tuyệt đối '/js/island/data/quiz-bank.json' để hoạt động đúng cả khi ocean.js đóng gói vào /dist/.
let _p = null;
export function loadQuizBank() {
  return _p || (_p = fetch('/js/island/data/quiz-bank.json').then(r => (r.ok ? r.json() : null)).catch(() => null));
}
