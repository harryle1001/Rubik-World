// npc-memory.js — NPC NHỚ NGƯỜI CHƠI + MỤC TIÊU (skill game-design · thấu kính F40 "mỗi NPC muốn gì? nhớ người chơi không?").
//   remember(id) → số lần gặp, lời chào theo mức thân (lần đầu · quen · bạn thân sau 5/8/13 lần · "lâu rồi không gặp" > 1 ngày);
//   goal(a, period) → việc NPC đang làm theo tiết học / giờ trong ngày (lịch data/clock.js) → bong bóng thứ 2 + bảng tên.
// Lưu localStorage 'island.npcMem' (chỉ id NPC + số lần + ngày; không dữ liệu cá nhân), ghi gộp tối đa 1 lần / 5 s.
const KEY = 'island.npcMem';
let M = null, dirty = false, saveT = 0;
const load = () => { if (M) return M; try { M = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { M = {}; } return M; };
const flush = () => { if (!dirty || Date.now() - saveT < 5000) return; dirty = false; saveT = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {} };
const pick = a => a[(Math.random() * a.length) | 0];
const DAY = 864e5;

// lời chào theo ký ức: n = số lần đã gặp TRƯỚC lần này
export function remember(id, me = 'bạn') {
  const m = load(), r = m[id] || (m[id] = { n: 0, t: 0 }), n = r.n, gap = Date.now() - r.t;
  if (gap > 60e3) { r.n++; r.t = Date.now(); dirty = true; }   // 1 phút gặp lại liên tục chỉ tính 1 lần
  flush();
  if (n === 0) return pick(['👋 Chào bạn mới!', '😊 Bạn mới đến à?', '👋 Rất vui gặp bạn!']);
  if (gap > DAY) return pick([`🤗 Lâu rồi không gặp ${me}!`, `😃 ${me} quay lại rồi!`]);
  if (n >= 13) return pick([`💛 Bạn thân ${me} đây rồi!`, `🤝 ${me} ơi, hôm nay chơi gì?`]);
  if (n >= 5) return pick([`😄 Lại là ${me}!`, `✌️ Chào ${me} nhé!`]);
  return pick([`😊 Lại gặp ${me}!`, `👋 Chào ${me}!`]);
}
export const timesMet = id => (load()[id] || { n: 0 }).n;

// mục tiêu theo vai + tiết (clock.period()) — NPC luôn "đang đi làm gì đó"
const G_STU = { den: '🎒 Mình đang tới lớp', diemdanh: '📋 Sắp điểm danh!', chaoco: '🇻🇳 Đi chào cờ', tiet1: '🧩 Vào tiết Rubik', tiet2: '🔌 Tiết lắp điện', rachoi: '⚽ Ra chơi thôi!', trua: '🍱 Đi ăn trưa',
  clb: '♟️ Mình đi CLB cờ', bien: '🏖️ Ra biển nào!', diemdanhcuoi: '📋 Điểm danh cuối ngày', ve: '🏠 Về nhà đây', dem: '🌙 Mình đi dạo tối', nghi: '🌳 Chủ nhật đi chơi', cnrung: '🌲 Dã ngoại rừng thông', cnbong: '⚽ Chiều nay đá bóng', sukien: '🎉 Đi xem lễ hội' };
const G_TEA = { tiet1: '📚 Lên lớp đây', tiet2: '📚 Dạy tiết 2', trua: '🍵 Nghỉ trưa chút', clb: '♟️ Cô phụ trách CLB', ve: '📝 Chấm bài ở nhà', dem: '📖 Soạn bài tối nay' };
const G_NPC = { fishing: ['🎣 Chờ cá cắn câu', '🐟 Hôm nay cá nhiều!'], swim: ['🏊 Bơi thêm vòng nữa'], surf: ['🌊 Chờ con sóng to'], sun: ['🌞 Phơi nắng tí'], kite: ['🪁 Gió đẹp, thả diều!'],
  bike: ['🚲 Đạp vòng quanh đảo'], camp: ['🔥 Nhóm lửa trại'], picnic: ['🧺 Cả nhà đi dã ngoại'], walk: ['🚶 Đi dạo cho khoẻ', '🌸 Ngắm hoa trong vườn'] };
export function goal(a, role, period) {
  if (a.kind) return pick(G_NPC[a.kind] || ['🙂 Đi dạo']);
  if (role === 'teacher') return G_TEA[period] || '📚 Đi họp tổ';
  if (role === 'student') return G_STU[period] || '🧩 Tập xoay Rubik';
  return '🧹 Đang làm việc';
}
