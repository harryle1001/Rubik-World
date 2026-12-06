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
  // --- N6 Trung tâm ---
  'school-front': {
    root: 'school-front-root', ready: 'school-front-root', r: 55,
    go: async () => { window.__island.player.teleport(-65.6, 9); },
  },
  gate: {
    root: 'gate-root', ready: 'gate-root', r: 45,
    go: async () => { window.__island.player.teleport(-65.6, 9); },
  },
  plaza: {
    root: 'plaza-root', ready: 'plaza-root', r: 45,
    go: async () => { window.__island.player.teleport(-88.6, 9); },
  },
  bodhi: {
    root: 'bodhi', ready: 'bodhi', r: 35,
    go: async () => { const { BODHI } = await import('/js/island/layout.js'); window.__island.player.teleport(BODHI.x + 8, BODHI.z); },
  },
  'zone-school': {
    root: 'zone-school', ready: 'zone-school', r: 95,
    go: async () => { window.__island.player.teleport(0, -30); },
  },
  'school-yard': {
    root: 'school-yard', ready: 'school-yard', r: 45,
    go: async () => { window.__island.player.teleport(55, 0); },
  },
  'town-homes': {
    root: 'town-homes', ready: 'town-homes', r: 140,
    go: async () => { window.__island.player.teleport(0, -90); },
  },
  'town-parks': {
    root: 'town-parks', ready: 'town-parks', r: 140,
    go: async () => { window.__island.player.teleport(0, 90); },
  },
  'town-npark': {
    root: 'town-npark', ready: 'town-npark', r: 120,
    go: async () => { window.__island.player.teleport(0, -120); },
  },
  // --- N1 Đất liền vòng trong ---
  'zone-B': {
    root: 'zone-B', ready: 'zone-B', r: 180,
    go: async () => { window.__island.player.teleport(0, -223); },
  },
  'zone-C': {
    root: 'town-eastC', ready: 'town-eastC', r: 115,
    go: async () => { window.__island.player.teleport(157.7, -157.7); },
  },
  'zone-D': {
    root: 'town-eastD', ready: 'town-eastD', r: 115,
    go: async () => { window.__island.player.teleport(223, 0); },
  },
  airport: {
    root: 'airport-static', ready: 'airport-static', r: 115,
    go: async () => { window.__island.player.teleport(157.7, 157.7); },
  },
  'airport-tower': {
    root: 'airport-tower', ready: 'airport-tower', r: 55,
    go: async () => { window.__island.player.teleport(157.7, 157.7); },
  },
  'station-marquise': {
    root: 'station-marquise', ready: 'station-marquise', r: 45,
    go: async () => { window.__island.player.teleport(-234, -108.6); },
  },
};
