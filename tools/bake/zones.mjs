// tools/bake/zones.mjs — các khu nướng sáng được (GĐ 1b). Thêm khu: root = tên nhóm gốc truyền cho applyBaked trong game,
// ready = tên vật chỉ có khi khu dựng xong, r = bán kính lấy vật che (m), go = hàm chạy TRONG TRANG để đưa người chơi tới gần.
export const ZONES = {
  lighthouse: {
    root: 'lighthouse-world', ready: 'lighthouse', r: 55,
    go: async () => { const { LIGHTHOUSE } = await import('/js/island/layout.js'); const [x, z] = LIGHTHOUSE.c, d = Math.hypot(x, z), k = (d - 21) / d;
      window.__island.player.teleport(x * k, z * k); },
  },
  'school-campus': {
    root: 'school-campus', ready: 'school-campus', r: 89,
    go: async () => { window.__island.player.teleport(0, -50); },
  },
};
