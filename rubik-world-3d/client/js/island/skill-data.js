// skill-data.js — DỮ LIỆU CÂY KỸ NĂNG · CẤP PHÉP · THỬ THÁCH (chỉ dữ liệu, không DOM). Dùng bởi skills.js và academy/trials.js.
// Kỹ năng CHỈ kiếm bằng chơi/học: điểm kỹ năng = lên cấp (XP từ trả lời đúng, nhiệm vụ, khám phá, thử thách). Không bán bằng 💎/🪙.
// Số liệu theo Fibonacci / φ: bậc 1·2·3, ngưỡng 5·13·34·89 câu đúng, hệ số 1 + 0,236·(cấp − 1)…

// ---------- 4 NHÁNH (+ Học thuật tự lên hạng) ----------
// node: { id, i, n, d(t) mô tả bậc t, max, lv: [cấp tối thiểu cho bậc 1, 2, 3], req?: id node cha (phải ≥ bậc 1) }
// id cũ giữ nguyên (run, glide, lung, mana, ride) để không mất điểm đã cộng trong profile.story.skills
export const BRANCHES = [
  { id: 'magic', i: '✨', n: 'Phép thuật', col: '#a78bfa', nodes: [
    { id: 'mana', i: '🔮', n: 'Pha Lê Phép', d: t => `Trả lời đúng: +${[0, 8, 13, 21][t]} năng lượng phép`, lv: [2, 3, 5] },
    { id: 'reach', i: '🎯', n: 'Tầm Xa', d: t => `Phép bay xa thêm ${[0, 21, 34, 55][t]} %`, lv: [3, 5, 8], req: 'mana' },
    { id: 'focus', i: '⏳', n: 'Tĩnh Tâm', d: t => `Hồi phép nhanh hơn ${[0, 13, 21, 34][t]} %`, lv: [5, 8, 13], req: 'reach' },
  ] },
  { id: 'fly', i: '🪶', n: 'Bay lượn', col: '#5ac8fa', nodes: [
    { id: 'run', i: '🏃', n: 'Chân Gió', d: t => `Chạy nhanh hơn ${[0, 8, 13, 21][t]} %`, lv: [2, 3, 5] },
    { id: 'glide', i: '🪂', n: 'Lướt Gió', d: t => t ? `Giữ Nhảy trên không để lướt lâu hơn (×${[1, 1.6, 2.6, 4.2][t]})` : 'Giữ Nhảy để bay lướt', lv: [2, 3, 5], req: 'run' },
    { id: 'ride', i: '🚲', n: 'Tay Lái Gió', d: t => `Xe, ngựa, thuyền nhỏ nhanh hơn ${[0, 8, 13, 21][t]} %`, lv: [3, 5, 8], req: 'run' },
    { id: 'updraft', i: '🪁', n: 'Cưỡi Gió', d: t => t ? `🌬️ Gọi Gió khi đang lượn diều: luồng gió nâng mạnh ×${[1, 1.3, 1.6, 2.1][t]}` : '🌬️ Gọi Gió khi lượn diều tạo luồng gió nâng', lv: [3, 5, 8], req: 'glide' },
  ] },
  { id: 'nature', i: '🌿', n: 'Khám phá', col: '#4cd964', nodes: [
    { id: 'lung', i: '🐬', n: 'Phổi Cá Heo', d: t => `Lặn lâu ${[21, 34, 55, 89][t]} giây`, lv: [2, 3, 5] },
    { id: 'natur', i: '🔭', n: 'Nhà Tự Nhiên Học', d: t => `Gặp sinh vật mới: +${[8, 13, 21, 34][t]} XP`, lv: [2, 5, 8] },
    { id: 'seeker', i: '🔎', n: 'Thợ Săn Bí Mật', d: t => `Tìm bí mật / rương: +${[13, 21, 34, 55][t]} XP`, lv: [3, 5, 8], req: 'natur' },
  ] },
];
export const NODE = Object.fromEntries(BRANCHES.flatMap(B => B.nodes.map(n => [n.id, Object.assign(n, { br: B.id })])));

// ---------- HỌC THUẬT: hạng theo số câu đúng mỗi môn (tự lên, không tốn điểm) ----------
export const ACAD = [
  { s: 'toan', i: '➗', n: 'Toán', col: '#ff9f43' }, { s: 'tv', i: '📖', n: 'Tiếng Việt', col: '#ff6fae' },
  { s: 'kh', i: '🔬', n: 'Khoa học', col: '#4cd964' }, { s: 'ta', i: '🔤', n: 'Tiếng Anh', col: '#5ac8fa' },
];
export const RANK_AT = [5, 13, 34, 89];                       // câu đúng để lên hạng 1·2·3·4
export const RANK_N = ['Mới học', 'Tập sự', 'Khá', 'Giỏi', 'Bậc thầy'];
export const RANK_XP = [0, 1, 2, 3, 5];                         // thưởng thêm XP mỗi câu đúng của môn đó theo hạng
export const rankOf = ok => RANK_AT.filter(n => ok >= n).length;

// ---------- CẤP PHÉP (1 → 3): nâng cấp miễn phí khi đủ điều kiện (niệm đủ lần + hạng môn của phép) ----------
export const SPELL_MAX = 3;
export const SPELL_CASTS = [0, 0, 5, 13];                       // cần niệm đủ n lần để lên cấp 2 · 3
export const SPELL_RANK = [0, 0, 1, 2];                         // cần hạng môn ≥ 1 · 2
export const SUBJ_OF = { khoahoc: 'kh', toan: 'toan', tienganh: 'ta', tiengviet: 'tv' };   // môn của magic.js → mã learn.js
// hiệu ứng theo cấp (dùng chung): tầm/hạt ×(1 + 0,236·(L−1)) và ×(1 + 0,618·(L−1)); hồi phép ×(1 − 0,13·(L−1))
export const LV = { reach: L => 1 + 0.236 * (L - 1), fx: L => 1 + 0.618 * (L - 1), cd: L => 1 - 0.13 * (L - 1) };
// mô tả lợi ích riêng từng phép theo cấp (chỉ hiện chữ; hiệu lực nằm ở spells.js / spellbook.js)
export const SPELL_PERK = {
  light: L => `Quả cầu sáng ${[0, 21, 34, 55][L]} giây${L > 1 ? `, soi sáng bán kính ${[0, 0, 13, 21][L]} m (hang tối, ban đêm)` : ''}`,
  lift: L => `Giữ vật lơ lửng ${[0, 5.5, 8, 13][L]} giây, tầm ${[0, 13, 16, 21][L]} m`,
  grow: L => `${[0, 8, 13, 21][L]} bông hoa mọc theo góc vàng`,
  wind: L => `Gió mạnh ×${[0, 1, 1.3, 1.6][L]} · khi lượn diều: cột gió nâng ×${[0, 1, 1.3, 1.6][L]}`,
  freeze: L => `Cầu băng dài tới ${[0, 34, 44, 55][L]} m, tan sau ${[0, 34, 55, 89][L]} giây`,
  vine: L => `Cầu dây leo dài tới ${[0, 21, 34, 55][L]} m, giữ ${[0, 55, 89, 144][L]} giây`,
};

// ---------- THỬ THÁCH Ở HỌC VIỆN (≤ 2 phút) ----------
// huy hiệu đồng/bạc/vàng theo điểm; độ khó thích ứng theo lớp (learn.js chọn câu theo lớp ± tỉ lệ đúng; trò ngắm số đổi luật theo lớp)
export const TRIALS = [
  { id: 'quick', i: '⚡', n: 'Đố nhanh 90 giây', sec: 90, d: 'Trả lời đúng càng nhiều câu càng tốt (Toán · Tiếng Việt · Khoa học · Tiếng Anh xen kẽ).', medal: [5, 8, 13] },
  { id: 'aim', i: '🎯', n: 'Luyện ngắm pha lê', sec: 60, d: 'Pha lê mang số bay quanh em. Chạm/ngắm phép vào pha lê ĐÚNG LUẬT, tránh pha lê sai.', medal: [5, 8, 13] },
  { id: 'word', i: '🔤', n: 'Ghép chữ thần chú', sec: 75, d: 'Chọn đúng chữ cái còn thiếu để hoàn thành câu thần chú (Tiếng Việt / Tiếng Anh theo lớp).', medal: [3, 5, 8] },
];
export const MEDAL = ['', '🥉', '🥈', '🥇'], MEDAL_N = ['', 'Đồng', 'Bạc', 'Vàng'], MEDAL_XP = [3, 13, 21, 34];
// luật ngắm theo lớp (số trên pha lê)
export const AIM_RULES = [
  { g: [1, 2], n: 'số CHẴN', ok: v => v % 2 === 0, range: [1, 20] },
  { g: [3, 4], n: 'BỘI của 3', ok: v => v % 3 === 0, range: [1, 40] },
  { g: [5, 6], n: 'số chia hết cho 4', ok: v => v % 4 === 0, range: [4, 60] },
  { g: [7, 9], n: 'số NGUYÊN TỐ', ok: v => v > 1 && [...Array(Math.floor(Math.sqrt(v)))].every((_, i) => i < 1 || v % (i + 1) !== 0), range: [2, 60] },
];
// từ cho trò ghép chữ: [từ, gợi ý], lớp ≤ 3 tiếng Việt dễ, 4–6 Việt + Anh, ≥ 7 Anh dài hơn
export const WORDS = {
  low: [['MẶT TRỜI', 'Chiếu sáng ban ngày'], ['CẦU VỒNG', '7 màu sau mưa'], ['HOA SEN', 'Quốc hoa Việt Nam'], ['CÁ HEO', 'Bạn thông minh dưới biển'], ['NGÔI SAO', 'Lấp lánh ban đêm'], ['SÁCH VỞ', 'Mang tới lớp mỗi ngày']],
  mid: [['QUANG HỢP', 'Lá cây tạo tinh bột nhờ ánh sáng'], ['TRỌNG LỰC', 'Kéo vật rơi xuống đất'], ['RAINBOW', 'Cầu vồng (tiếng Anh)'], ['SCHOOL', 'Trường học (tiếng Anh)'], ['DOLPHIN', 'Cá heo (tiếng Anh)'], ['HẠ LONG', 'Vịnh nơi rồng đáp xuống']],
  high: [['ENVIRONMENT', 'Môi trường'], ['GRAVITY', 'Trọng lực'], ['ELECTRICITY', 'Điện'], ['PHOTOSYNTHESIS', 'Quang hợp'], ['VOLCANO', 'Núi lửa'], ['TELESCOPE', 'Kính thiên văn']],
};
