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
  // --- N2 Rừng & vòng ngoài ---
  'zone-F': {
    root: 'town-F', ready: 'town-F', r: 115,
    go: async () => { window.__island.player.teleport(0, 223); },
  },
  'zone-G': {
    root: 'town-G', ready: 'town-G', r: 115,
    go: async () => { window.__island.player.teleport(-157.7, 157.7); },
  },
  'zone-H': {
    root: 'town-H', ready: 'town-H', r: 115,
    go: async () => { window.__island.player.teleport(-223, 0); },
  },
  'temple-extra': {
    root: 'temple-extra', ready: 'temple-extra', r: 45,
    go: async () => { window.__island.player.teleport(-157.7, -157.7); },
  },
  zen: {
    root: 'zen', ready: 'zen', r: 75,
    go: async () => { window.__island.player.teleport(-157.7, -157.7); },
  },
  destiny: {
    root: 'destiny', ready: 'destiny', r: 85,
    go: async () => { window.__island.player.teleport(-180, -280); },
  },
  'destiny-out': {
    root: 'destiny-out', ready: 'destiny-out', r: 45,
    go: async () => { window.__island.player.teleport(-157.7, -157.7); },
  },
  // --- N3 Biển ---
  'zone-E': {
    root: 'town-E', ready: 'town-E', r: 115,
    go: async () => { window.__island.player.teleport(285.7, 285.7); },
  },
  'sea-village': {
    root: 'sea-village-wood', ready: 'sea-village', r: 85,
    go: async () => { window.__island.player.teleport(230.6, 97.9); },
  },
  'sea-cage': {
    root: 'sea-cage', ready: 'sea-cage', r: 35,
    go: async () => { window.__island.player.teleport(306.9, 71.6); },
  },
  'sea-jetty-west': {
    root: 'sea-jetty-west', ready: 'sea-jetty-west', r: 45,
    go: async () => { window.__island.player.teleport(-262.2, 151.4); },
  },
  'sea-pontoon': {
    root: 'sea-pontoon', ready: 'sea-pontoon', r: 25,
    go: async () => { window.__island.player.teleport(254.9, 253.9); },
  },
  'train-track': {
    root: 'train-track', ready: 'train-track-ready', r: 450,
    go: async () => { window.__island.player.teleport(-234, -108.6); },
  },
  'region-coral': {
    root: 'region-arch-coral', ready: 'region-coral', r: 120,
    go: async () => { window.__island.player.teleport(60, 660); },
  },
  // --- N4 Học viện Pha Lê ---
  academy: {
    root: 'academy', ready: 'academy-north', r: 165,
    go: async () => { window.__island.player.teleport(-811.8, -805.8); },
  },
  'academy-exterior': {
    root: 'academy-exterior', ready: 'academy-exterior', r: 145,
    go: async () => { window.__island.player.teleport(-811.8, -805.8); },
  },
  'academy-facade': {
    root: 'academy-facade', ready: 'academy-facade', r: 145,
    go: async () => { window.__island.player.teleport(-811.8, -805.8); },
  },
  'academy-north': {
    root: 'academy-north', ready: 'academy-north', r: 145,
    go: async () => { window.__island.player.teleport(-910, -845); },
  },
  'academy-stair-tower': {
    root: 'academy-stair-tower-static', ready: 'academy-stair-tower', r: 45,
    go: async () => { window.__island.player.teleport(-910, -845); },
  },
  'academy-practice': {
    root: 'academy-practice-static', ready: 'academy-practice', r: 45,
    go: async () => { window.__island.player.teleport(-910, -845); },
  },
  'academy-broom-pitch': {
    root: 'academy-broom-pitch', ready: 'academy-broom-pitch', r: 85,
    go: async () => { window.__island.player.teleport(-750, -800); },
  },
  'academy-pitch': {
    root: 'academy-pitch', ready: 'academy-pitch', r: 95,
    go: async () => { const { toWorld } = await import('/js/island/academy/plan.js'); const [x, z] = toWorld(-34, 172); window.__island.player.teleport(x, z); },
  },
  'academy-court-dress': {
    root: 'academy-court-dress', ready: 'academy-court-dress', r: 145,
    go: async () => { window.__island.player.teleport(-811.8, -805.8); },
  },
  'academy-forest': {
    root: 'academy-forest', ready: 'academy-forest', r: 95,
    go: async () => { window.__island.player.teleport(-1128.8, -845.8); },
  },
  'academy-village': {
    root: 'village-ground', ready: 'academy-village', r: 85,
    go: async () => { window.__island.player.teleport(-767.8, -658.8); },
  },
  'dragon-valley': {
    root: 'dragon-valley-static', ready: 'dragon-valley', r: 115,
    go: async () => { const { VALLEY, toWorld } = await import('/js/island/academy/plan.js'); const [x, z] = toWorld(VALLEY.u, VALLEY.v); window.__island.player.teleport(x, z); },
  },
  // --- N5 Vùng xa & Ga tàu ---
  'train-stations': {
    root: 'train-stations', ready: 'train-stations', r: 600,
    go: async () => { window.__island.player.teleport(-234, -108.6); },
  },
  'region-snow': {
    root: 'region-arch-snow', ready: 'region-snow', r: 150,
    go: async () => { window.__island.player.teleport(0, -650); },
  },
  'region-village': {
    root: 'region-arch-village', ready: 'region-village', r: 150,
    go: async () => { window.__island.player.teleport(-660, 140); },
  },
  'region-future': {
    root: 'region-arch-future', ready: 'region-future', r: 165,
    go: async () => { window.__island.player.teleport(660, -60); },
  },
  shops5: {
    root: 'shops5-street', ready: 'shops5-sidewalk', r: 50,
    go: async () => { window.__island.player.teleport(-109.76, 39.46); },
  },
};

// Uoc luong VRAM (GB) cho moi khu de gpu-chay giu 4060 Ti <= 4 GB va uu tien 1080 Ti
export const ZONE_VRAM = {
  academy: 3,
  'train-track': 3,
  'school-campus': 3,
  'zone-B': 3,
  destiny: 3,
  'academy-forest': 2.5,
  'train-stations': 2.5,
};
