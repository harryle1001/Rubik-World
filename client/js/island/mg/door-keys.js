// mg/door-keys.js — Bảng ánh xạ cửa 3D (door.n) → khoá mini game; tách riêng để school-town.js không kéo cả mg/host.js lúc boot.
export const DOOR_KEYS = [
  // --- nhóm 1: cờ & Rubik ---
  [/^Khu cờ vua|^Bàn cờ Ikigai|Thầy Đức · Lớp cờ vua|Ông Tư · Cờ vua/, 'chess'],
  [/Cờ caro/, 'caro'],
  [/Cờ vây/, 'go'],
  [/^Lớp Rubik|Cô Lan · Lớp Rubik|Bạn Minh · Rubik 3D/, 'rubik'],
  // --- nhóm 2: thể thao, arcade, câu cá ---
  [/Thế vận hội/, 'olympics'],
  [/Bóng đá mini/, 'football'],
  [/Bóng rổ/, 'basketball'],
  [/Trượt ván/, 'skate'],
  [/Trượt patin/, 'patin'],
  [/Trượt tuyết/, 'ski'],
  [/Rubik Kart/, 'kart'],
  [/Đua thú/, 'animal-race'],
  [/Khinh khí cầu/, 'balloon'],
  [/Game 2 người|Đấu online/, 'arcade'],
  [/Tàu hải quân|Hầm tên lửa/, 'missile'],
  [/Câu cá hồ/, 'fishing'],
  [/Câu cá biển/, 'fishing-boat'],
  // --- nhóm 3: nghệ thuật, tri thức ---
  [/^Phòng nhạc|Chị Mai · Phòng nhạc/, 'music'],
  [/Vẽ tranh/, 'art'],
  [/^Thư viện Tri Thức|Cô Thư · Thư viện/, 'library'],
  [/^Hội trường|Nghe Người Thầy Ánh Sáng/, 'reader'],
  [/Học viện trí tuệ|Lắp ráp điện/, 'academy'],
  [/Kính viễn vọng/, 'telescope'],
  [/^Vườn thiền|Ngồi thiền/, 'zen'],
  [/Khu vườn mở bán/, 'garden'],
];

// Khoá game của 1 cửa (null nếu không có) — ưu tiên regex riêng trong đăng ký của game
export function doorKey(ctx, d) {
  const n = (d && d.n) || '', G = ctx.miniGames || {};
  for (const [k, g] of Object.entries(G)) if (g.doors && g.doors.some(r => r.test(n))) return k;
  for (const [r, k] of DOOR_KEYS) if (r.test(n)) return k;
  return null;
}
