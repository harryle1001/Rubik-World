// v94f · KIẾN TRÚC NỔI NHÓM THỂ THAO (Rubik School 2D) — nạp ngay sau v94d-rong.js.
// Khu: bpad, skate, patin, basket, ski, stadium, pool, archery, gym, arena, kart (11 khu thể thao).
// Yêu cầu: nền móng đá (bệ/bậc thang/trụ góc/bóng dither), công trình 3/4 có chiều sâu (mặt trước + hông + mái),
// chi tiết mở (vòm, hàng cột, cổng, bậc lên cầu, ánh sáng điểm ấm Bayer), viền 1px cùng tông, bảng V90.BANG,
// số đo theo φ (6, 10, 16, 26, 42, 68, 110, 178). Chỉ vẽ nền nướng V94.hook.sau, tắt theo V94.on (?nov94).
const V94F = { on: typeof V94 === 'object' && V94.on === true, ready: false, zones: [], obs: [], stat: { hook: 0, ms: 0, zones: 0 } };
try { window.V94F = V94F; } catch (e) {}

(function(){
  if(!V94F.on || typeof V94 !== 'object' || !V94.hook || !Array.isArray(V94.hook.sau)) return;

  const G4 = V94.GRID || 4;
  const q4 = v => Math.round(v / G4) * G4;
  const ZIDS = ['bpad', 'skate', 'patin', 'basket', 'ski', 'stadium', 'pool', 'archery', 'gym', 'arena', 'kart'];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const BANG_DEF = [
    '#1f2433', '#2c5e3b', '#3e8045', '#5aa24d', '#7fc25c', '#b4e07a', '#7d8a3a', '#a8a64a',
    '#5a3b2e', '#84553a', '#b07a4c', '#d3a46a', '#e6c98a', '#f2dfac', '#fbf1d3',
    '#4a5066', '#6e7690', '#9aa2b8', '#c8cedd', '#e4ecf4', '#ffffff',
    '#1f4f8f', '#2f74c0', '#4aa3e0', '#8fd3f4', '#c75b2c', '#e8913a', '#f4c04e',
    '#d8483e', '#ff9fc0', '#8b5fc0', '#6b2f4a', '#a3312f', '#a8553a', '#d9628f', '#5b3d8f',
    '#3fb5a8', '#23806f', '#ffe58a', '#f6c9a0'
  ];
  const CG = i => (typeof V90 === 'object' && V90.BANG && V90.BANG[i]) || BANG_DEF[i] || '#000000';
  const bay = (x, y) => BAYER[(((y >> 2) & 3) << 2) | ((x >> 2) & 3)];

  // Chỉ số màu V90.BANG
  const C = {
    ink: 0, grassD: 1, grassM: 2, woodD: 8, woodM: 9, bronze: 10, woodL: 11,
    creamD: 12, cream: 13, creamL: 14,
    s0: 15, s1: 16, s2: 17, s3: 18, s4: 19, white: 20,
    blueD: 21, blueM: 22, water: 23, waterL: 24,
    amberD: 25, amber: 26, gold: 27, red: 28, pink: 29, violet: 30, plum: 31,
    redD: 32, brick: 33, rose: 34, violetD: 35, teal: 36, tealD: 37, warm: 38, sandS: 39
  };

  // Bảng mái theo chủ đề từng khu thể thao (tất cả từ V90.BANG)
  const THEMES = {
    royal:  { lit: C.red,    mid: C.redD,    shade: C.plum,    line: C.plum,    ridge: C.gold,   accent: C.gold,   glow: C.warm },
    aqua:   { lit: C.teal,   mid: C.tealD,   shade: C.blueD,   line: C.blueD,   ridge: C.cream,  accent: C.water,  glow: C.warm },
    violet: { lit: C.violet, mid: C.violetD, shade: C.ink,     line: C.violetD, ridge: C.gold,   accent: C.teal,   glow: C.warm },
    amber:  { lit: C.amber,  mid: C.amberD,  shade: C.woodD,   line: C.woodD,   ridge: C.cream,  accent: C.gold,   glow: C.warm },
    alpine: { lit: C.white,  mid: C.s4,      shade: C.s2,      line: C.s0,      ridge: C.s3,     accent: C.red,    glow: C.warm }
  };
  const ZONE_THEME = {
    bpad: 'royal', stadium: 'royal', kart: 'royal',
    pool: 'aqua', patin: 'aqua', archery: 'aqua',
    gym: 'violet', arena: 'violet', skate: 'violet',
    basket: 'amber', ski: 'alpine'
  };

  // ---------- hình học & tránh đụng khu lân cận / biển tên / NPC ----------
  function rectHit(a, b, pad){
    return a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.y0 < b.y1 + pad && a.y1 > b.y0 - pad;
  }
  function otherNRs(id){
    const out = [];
    if(!V46 || !V46.Z) return out;
    for(const z of V46.Z) if(z.id !== id && z.nr) out.push(z.nr);
    return out;
  }
  function safeBox(r, others, pad){
    for(const o of others) if(rectHit(r, o, pad)) return false;
    return true;
  }
  function nearSign(signs, r, pad){
    for(const s of signs){
      if(r.x0 - pad < s.x + 68 && r.x1 + pad > s.x - 68 && r.y0 - pad < s.y + 10 && r.y1 + pad > s.y - 58) return true;
    }
    return false;
  }
  function nearPt(pts, r, pad){
    for(const p of pts){
      if(p[0] >= r.x0 - pad && p[0] <= r.x1 + pad && p[1] >= r.y0 - pad && p[1] <= r.y1 + pad) return true;
    }
    return false;
  }

  // ---------- dựng dữ liệu kiến trúc cho 11 khu thể thao ----------
  function build(){
    if(V94F.ready || !V94.ready || !V46 || !V46.ready) return V94F.ready;
    if(typeof V94D === 'object' && V94D && !V94D.applied && typeof V94D.apply === 'function') V94D.apply(false);

    const signs = [];
    try { if(typeof V46T === 'object' && Array.isArray(V46T.deco)) for(const t of V46T.deco) if(t.k >= 9) signs.push(t); } catch (e) {}

    // Vị trí NPC chủ khu để không bao giờ đặt cột/công trình đè lên
    const npcs = [];
    try {
      if(Array.isArray(V36_DEF)) for(const v of V36_DEF){
        const z = v46ZoneOld(v[0], v[1]);
        if(z && ZIDS.includes(z.id)){ const np = v46N(z, v[0], v[1]); npcs.push(np); }
      }
    } catch (e) {}

      const list = [], obs = [];
    const dBlocks = (typeof V94D === 'object' && V94D && Array.isArray(V94D.blocks)) ? V94D.blocks : [];

    for(const id of ZIDS){
      const z = V46.ZI && V46.ZI[id]; if(!z || !z.nr) continue;
      const nr = z.nr, nw = nr.x1 - nr.x0, nh = nr.y1 - nr.y0;
      const db = dBlocks.find(d => d.b && d.b.id === id);
      const kb = (db && db.b) || V94.khoi.find(k => k.id === id) || z.n;
      const orig = db ? { x0: db.ox0, y0: db.oy0, x1: db.ox1, y1: db.oy1 } : z.n;
      const others = otherNRs(id);
      const theme = THEMES[ZONE_THEME[id] || 'royal'];
      const zSigns = signs.filter(s => s.x > orig.x0 - 40 && s.x < orig.x1 + 40 && s.y > orig.y0 - 40 && s.y < orig.y1 + 40);

      // Khoảng trống an toàn giữa nr và orig (tối đa trong orig, không chạm nr khu khác)
      let limL = orig.x0 + 6, limR = orig.x1 - 6, limT = orig.y0 + 6, limB = orig.y1 - 6;
      for(const o of others){
        if(o.y1 > nr.y0 - 42 && o.y0 < nr.y1 + 42){
          if(o.x1 <= nr.x0) limL = Math.max(limL, o.x1 + 10);
          if(o.x0 >= nr.x1) limR = Math.min(limR, o.x0 - 10);
        }
        if(o.x1 > nr.x0 - 42 && o.x0 < nr.x1 + 42){
          if(o.y1 <= nr.y0) limT = Math.max(limT, o.y1 + 10);
          if(o.y0 >= nr.y1) limB = Math.min(limB, o.y0 - 10);
        }
      }

      const ent = z.entry || [(nr.x0 + nr.x1) / 2, nr.y0 - 10];
      // Xác định phía vào chính theo entry (N / S / W / E)
      const dN = Math.abs(ent[1] - nr.y0), dS = Math.abs(ent[1] - nr.y1), dW = Math.abs(ent[0] - nr.x0), dE = Math.abs(ent[0] - nr.x1);
      const mMin = Math.min(dN, dS, dW, dE);
      const entSide = mMin === dN ? 'N' : mMin === dS ? 'S' : mMin === dW ? 'W' : 'E';

      const structs = [], stairs = [], walks = [], towers = [], lamps = [];
      const pad = 16; // bệ đá bậc thang 16px ôm quanh nr

      const addPav = (p) => {
        if(p.x0 < limL || p.x1 > limR || p.y0 < limT || p.y1 > limB) return;
        if(!safeBox(p, others, 8) || nearSign(signs, p, 8) || nearPt(npcs, p, 26)) return;
        structs.push(p);
        // Phần tường đặc phía sau của công trình mở (không chặn lối đi trước/trong cổng)
        if(p.solid){ obs.push(p.solid); }
      };
      const addTower = (cx, cy, sz) => {
        const r = { x0: cx - sz / 2, y0: cy - sz / 2, x1: cx + sz / 2, y1: cy + sz / 2 };
        if(r.x0 < limL || r.x1 > limR || r.y0 < limT || r.y1 > limB) return;
        if(!safeBox(r, others, 6) || nearSign(signs, r, 6) || nearPt(npcs, r, 24)) return;
        towers.push({ x: r.x0, y: r.y0, w: sz, h: sz, cx, cy });
        obs.push({ x0: r.x0 + 4, y0: r.y0 + 4, x1: r.x1 - 4, y1: r.y1 - 4 });
        lamps.push({ x: cx, y: cy + sz / 2 + 4, r: 42 });
      };

      // Bậc thang đá tại lối vào chính + lối đối diện / lối cổng cầu
      const addStair = (side, pos, span) => {
        const half = span / 2;
        if(side === 'N'){
          const sx = q4(Math.max(nr.x0 + 16, Math.min(nr.x1 - 16 - span, pos - half)));
          stairs.push({ side, x: sx, y: nr.y0 - 42, w: span, h: 42 });
          if(orig.y0 < nr.y0 - 42) walks.push({ x: sx + 8, y: orig.y0, w: span - 16, h: nr.y0 - 42 - orig.y0 });
        } else if(side === 'S'){
          const sx = q4(Math.max(nr.x0 + 16, Math.min(nr.x1 - 16 - span, pos - half)));
          stairs.push({ side, x: sx, y: nr.y1, w: span, h: 42 });
          if(orig.y1 > nr.y1 + 42) walks.push({ x: sx + 8, y: nr.y1 + 42, w: span - 16, h: orig.y1 - (nr.y1 + 42) });
        } else if(side === 'W'){
          const sy = q4(Math.max(nr.y0 + 16, Math.min(nr.y1 - 16 - span, pos - half)));
          stairs.push({ side, x: nr.x0 - 42, y: sy, w: 42, h: span });
          if(orig.x0 < nr.x0 - 42) walks.push({ x: orig.x0, y: sy + 8, w: nr.x0 - 42 - orig.x0, h: span - 16 });
        } else {
          const sy = q4(Math.max(nr.y0 + 16, Math.min(nr.y1 - 16 - span, pos - half)));
          stairs.push({ side, x: nr.x1, y: sy, w: 42, h: span });
          if(orig.x1 > nr.x1 + 42) walks.push({ x: nr.x1 + 42, y: sy + 8, w: orig.x1 - (nr.x1 + 42), h: span - 16 });
        }
      };

      // Bậc thang ở lối vào bridge + bậc thang phía NPC (để lối đi liên thông)
      addStair(entSide, (entSide === 'N' || entSide === 'S') ? ent[0] : ent[1], 68);
      if(entSide !== 'S') addStair('S', (nr.x0 + nr.x1) / 2, 68);
      else addStair('W', (nr.y0 + nr.y1) / 2, 68);

      // 4 trụ cột góc bệ đá quanh nr (cách mép bệ đá)
      const cx0 = nr.x0 - 26, cx1 = nr.x1 + 26, cy0 = nr.y0 - 26, cy1 = nr.y1 + 26;
      addTower(cx0, cy0, 26); addTower(cx1, cy0, 26); addTower(cx0, cy1, 26); addTower(cx1, cy1, 26);

      // Công trình 3/4 cổ điển riêng theo từng khu (đặt trên dải đất giữa nr và orig, KHÔNG che sân/NPC/biển)
      const midX = q4((nr.x0 + nr.x1) / 2), midY = q4((nr.y0 + nr.y1) / 2);

      if(id === 'stadium' || id === 'kart'){
        // Sân lớn: hai cánh hành lang cột Bắc (chừa lối giữa nếu entry ở Bắc), hai pavilion Đông/Tây, hai chòi vé Nam
        const wingW = id === 'kart' ? 268 : 246;
        addPav({ kind: 'col', dir: 'N', x0: nr.x0 + 26, y0: nr.y0 - 68, x1: nr.x0 + 26 + wingW, y1: nr.y0 - 16,
          solid: { x0: nr.x0 + 26, y0: nr.y0 - 68, x1: nr.x0 + 26 + wingW, y1: nr.y0 - 42 }, pediment: true });
        addPav({ kind: 'col', dir: 'N', x0: nr.x1 - 26 - wingW, y0: nr.y0 - 68, x1: nr.x1 - 26, y1: nr.y0 - 16,
          solid: { x0: nr.x1 - 26 - wingW, y0: nr.y0 - 68, x1: nr.x1 - 26, y1: nr.y0 - 42 }, pediment: true });
        addPav({ kind: 'col', dir: 'W', x0: nr.x0 - 68, y0: midY - 110, x1: nr.x0 - 16, y1: midY + 110,
          solid: { x0: nr.x0 - 68, y0: midY - 110, x1: nr.x0 - 42, y1: midY + 110 } });
        addPav({ kind: 'col', dir: 'E', x0: nr.x1 + 16, y0: midY - 110, x1: nr.x1 + 68, y1: midY + 110,
          solid: { x0: nr.x1 + 42, y0: midY - 110, x1: nr.x1 + 68, y1: midY + 110 } });
        addPav({ kind: 'pav', x0: nr.x0 + 42, y0: nr.y1 + 22, x1: nr.x0 + 152, y1: nr.y1 + 64,
          solid: { x0: nr.x0 + 42, y0: nr.y1 + 22, x1: nr.x0 + 152, y1: nr.y1 + 54 } });
        addPav({ kind: 'pav', x0: nr.x1 - 152, y0: nr.y1 + 22, x1: nr.x1 - 42, y1: nr.y1 + 64,
          solid: { x0: nr.x1 - 152, y0: nr.y1 + 22, x1: nr.x1 - 42, y1: nr.y1 + 54 } });
        // 4 tháp đuốc góc lớn
        addTower(nr.x0 - 48, nr.y0 - 48, 42); addTower(nr.x1 + 48, nr.y0 - 48, 42);
        addTower(nr.x0 - 48, nr.y1 + 48, 42); addTower(nr.x1 + 48, nr.y1 + 48, 42);
      } else if(id === 'pool'){
        // Nhà tắm La Mã: hàng cột Bắc có tam giác cổ điển, pavilion Đông, 2 chòi thay đồ Tây (chừa lối entry giữa), đài phun nước góc
        addPav({ kind: 'col', dir: 'N', x0: nr.x0 + 42, y0: nr.y0 - 68, x1: nr.x1 - 42, y1: nr.y0 - 16,
          solid: { x0: nr.x0 + 42, y0: nr.y0 - 68, x1: nr.x1 - 42, y1: nr.y0 - 42 }, pediment: true });
        addPav({ kind: 'col', dir: 'E', x0: nr.x1 + 16, y0: nr.y0 + 42, x1: nr.x1 + 68, y1: nr.y1 - 42,
          solid: { x0: nr.x1 + 42, y0: nr.y0 + 42, x1: nr.x1 + 68, y1: nr.y1 - 42 } });
        addPav({ kind: 'pav', x0: nr.x0 - 64, y0: nr.y0 + 16, x1: nr.x0 - 22, y1: nr.y0 + 84,
          solid: { x0: nr.x0 - 64, y0: nr.y0 + 16, x1: nr.x0 - 28, y1: nr.y0 + 78 } });
        addPav({ kind: 'pav', x0: nr.x0 - 64, y0: nr.y1 - 84, x1: nr.x0 - 22, y1: nr.y1 - 16,
          solid: { x0: nr.x0 - 64, y0: nr.y1 - 84, x1: nr.x0 - 28, y1: nr.y1 - 22 } });
        addTower(nr.x0 - 48, nr.y0 - 48, 36); addTower(nr.x1 + 48, nr.y0 - 48, 36);
      } else if(id === 'archery'){
        // Trường bắn cung: sảnh xạ thủ mái xanh cổ điển ở Tây, tường đá chắn bia ở Đông (gọn trong limR), 2 chòi Bắc (tránh cổng vào giữa)
        addPav({ kind: 'col', dir: 'W', x0: nr.x0 - 64, y0: nr.y0 + 26, x1: nr.x0 - 16, y1: nr.y1 - 26,
          solid: { x0: nr.x0 - 64, y0: nr.y0 + 26, x1: nr.x0 - 40, y1: nr.y1 - 26 } });
        addPav({ kind: 'col', dir: 'E', x0: nr.x1 + 16, y0: nr.y0 + 16, x1: nr.x1 + 52, y1: nr.y1 - 16,
          solid: { x0: nr.x1 + 24, y0: nr.y0 + 16, x1: nr.x1 + 52, y1: nr.y1 - 16 } });
        addPav({ kind: 'pav', x0: nr.x0 + 26, y0: nr.y0 - 64, x1: nr.x0 + 136, y1: nr.y0 - 20,
          solid: { x0: nr.x0 + 26, y0: nr.y0 - 64, x1: nr.x0 + 136, y1: nr.y0 - 30 } });
        addPav({ kind: 'pav', x0: nr.x1 - 136, y0: nr.y0 - 64, x1: nr.x1 - 26, y1: nr.y0 - 20,
          solid: { x0: nr.x1 - 136, y0: nr.y0 - 64, x1: nr.x1 - 26, y1: nr.y0 - 30 } });
      } else if(id === 'gym' || id === 'arena'){
        // Nhà thi đấu & Đấu trường: vương miện mặt tiền Bắc (tím-vàng hoàng gia) + hành lang cột Đông/Tây + chòi góc
        if(id === 'gym'){
          addPav({ kind: 'col', dir: 'N', x0: nr.x0 + 26, y0: nr.y0 - 68, x1: nr.x1 - 26, y1: nr.y0 - 16,
            solid: { x0: nr.x0 + 26, y0: nr.y0 - 68, x1: nr.x1 - 26, y1: nr.y0 - 42 }, pediment: true });
          addPav({ kind: 'col', dir: 'E', x0: nr.x1 + 16, y0: nr.y0 + 42, x1: nr.x1 + 68, y1: nr.y1 - 42,
            solid: { x0: nr.x1 + 42, y0: nr.y0 + 42, x1: nr.x1 + 68, y1: nr.y1 - 42 } });
          addPav({ kind: 'pav', x0: nr.x0 + 20, y0: nr.y1 + 20, x1: nr.x0 + 110, y1: nr.y1 + 62,
            solid: { x0: nr.x0 + 20, y0: nr.y1 + 20, x1: nr.x0 + 110, y1: nr.y1 + 52 } });
          addPav({ kind: 'pav', x0: nr.x1 - 110, y0: nr.y1 + 20, x1: nr.x1 - 20, y1: nr.y1 + 62,
            solid: { x0: nr.x1 - 110, y0: nr.y1 + 20, x1: nr.x1 - 20, y1: nr.y1 + 52 } });
        } else {
          addPav({ kind: 'col', dir: 'N', x0: nr.x0 + 16, y0: nr.y0 - 68, x1: midX - 52, y1: nr.y0 - 16,
            solid: { x0: nr.x0 + 16, y0: nr.y0 - 68, x1: midX - 52, y1: nr.y0 - 42 }, pediment: true });
          addPav({ kind: 'col', dir: 'N', x0: midX + 52, y0: nr.y0 - 68, x1: nr.x1 - 16, y1: nr.y0 - 16,
            solid: { x0: midX + 52, y0: nr.y0 - 68, x1: nr.x1 - 16, y1: nr.y0 - 42 }, pediment: true });
          addPav({ kind: 'col', dir: 'W', x0: nr.x0 - 68, y0: nr.y0 + 36, x1: nr.x0 - 16, y1: nr.y1 - 36,
            solid: { x0: nr.x0 - 68, y0: nr.y0 + 36, x1: nr.x0 - 42, y1: nr.y1 - 36 } });
          addPav({ kind: 'col', dir: 'E', x0: nr.x1 + 16, y0: nr.y0 + 36, x1: nr.x1 + 68, y1: nr.y1 - 36,
            solid: { x0: nr.x1 + 42, y0: nr.y0 + 36, x1: nr.x1 + 68, y1: nr.y1 - 36 } });
        }
        addTower(nr.x1 + 48, nr.y0 - 48, 36); addTower(nr.x1 + 48, nr.y1 + 48, 36);
      } else if(id === 'bpad'){
        // Khu khinh khí cầu: hành lang ngắm cảnh Bắc + 2 đài neo Đông/Tây + 2 nhà cổng Nam
        addPav({ kind: 'col', dir: 'N', x0: nr.x0 + 68, y0: nr.y0 - 68, x1: nr.x1 - 68, y1: nr.y0 - 16,
          solid: { x0: nr.x0 + 68, y0: nr.y0 - 68, x1: nr.x1 - 68, y1: nr.y0 - 42 }, pediment: true });
        addPav({ kind: 'pav', x0: nr.x1 + 20, y0: midY - 42, x1: nr.x1 + 64, y1: midY + 42,
          solid: { x0: nr.x1 + 24, y0: midY - 42, x1: nr.x1 + 64, y1: midY + 32 } });
        addPav({ kind: 'pav', x0: nr.x0 + 42, y0: nr.y1 + 20, x1: nr.x0 + 152, y1: nr.y1 + 62,
          solid: { x0: nr.x0 + 42, y0: nr.y1 + 20, x1: nr.x0 + 152, y1: nr.y1 + 52 } });
        addPav({ kind: 'pav', x0: nr.x1 - 152, y0: nr.y1 + 20, x1: nr.x1 - 42, y1: nr.y1 + 62,
          solid: { x0: nr.x1 - 152, y0: nr.y1 + 20, x1: nr.x1 - 42, y1: nr.y1 + 52 } });
      } else if(id === 'ski'){
        // Khu trượt tuyết: hai chòi đỉnh núi mái tuyết Bắc + hai chòi quan sát Đông/Tây
        addPav({ kind: 'pav', x0: nr.x0 + 26, y0: nr.y0 - 68, x1: nr.x0 + 168, y1: nr.y0 - 20,
          solid: { x0: nr.x0 + 26, y0: nr.y0 - 68, x1: nr.x0 + 168, y1: nr.y0 - 30 } });
        addPav({ kind: 'pav', x0: nr.x1 - 168, y0: nr.y0 - 68, x1: nr.x1 - 26, y1: nr.y0 - 20,
          solid: { x0: nr.x1 - 168, y0: nr.y0 - 68, x1: nr.x1 - 26, y1: nr.y0 - 30 } });
        addPav({ kind: 'pav', x0: nr.x0 - 68, y0: nr.y0 + 42, x1: nr.x0 - 20, y1: nr.y0 + 152,
          solid: { x0: nr.x0 - 68, y0: nr.y0 + 42, x1: nr.x0 - 26, y1: nr.y0 + 142 } });
        addPav({ kind: 'pav', x0: nr.x1 + 20, y0: nr.y0 + 42, x1: nr.x1 + 68, y1: nr.y0 + 152,
          solid: { x0: nr.x1 + 26, y0: nr.y0 + 42, x1: nr.x1 + 68, y1: nr.y0 + 142 } });
        addTower(nr.x0 - 48, nr.y0 - 48, 36); addTower(nr.x1 + 48, nr.y0 - 48, 36);
      } else {
        // skate, patin, basket (200×300): hành lang khán đài Bắc + pavilion Đông (hoặc Tây nếu patin)
        addPav({ kind: 'col', dir: 'N', x0: nr.x0, y0: nr.y0 - 64, x1: nr.x1, y1: nr.y0 - 16,
          solid: { x0: nr.x0, y0: nr.y0 - 64, x1: nr.x1, y1: nr.y0 - 40 }, pediment: true });
        if(id === 'patin'){
          addPav({ kind: 'pav', x0: nr.x0 - 64, y0: nr.y0 + 16, x1: nr.x0 - 20, y1: nr.y0 + 96,
            solid: { x0: nr.x0 - 64, y0: nr.y0 + 16, x1: nr.x0 - 26, y1: nr.y0 + 88 } });
          addPav({ kind: 'pav', x0: nr.x0 - 64, y0: nr.y1 - 96, x1: nr.x0 - 20, y1: nr.y1 - 16,
            solid: { x0: nr.x0 - 64, y0: nr.y1 - 96, x1: nr.x0 - 26, y1: nr.y1 - 24 } });
        } else {
          addPav({ kind: 'col', dir: 'E', x0: nr.x1 + 16, y0: nr.y0 + 42, x1: nr.x1 + 64, y1: nr.y1 - 42,
            solid: { x0: nr.x1 + 38, y0: nr.y0 + 42, x1: nr.x1 + 64, y1: nr.y1 - 42 } });
        }
      }

      // Đèn ấm cạnh mỗi công trình & đầu cầu thang
      for(const p of structs){
        lamps.push({ x: p.x0 + 8, y: p.y1 + 4, r: 42 });
        lamps.push({ x: p.x1 - 8, y: p.y1 + 4, r: 42 });
      }
      for(const st of stairs){
        if(st.side === 'N' || st.side === 'S'){
          const ly = st.side === 'N' ? st.y + 6 : st.y + st.h - 6;
          lamps.push({ x: st.x + 6, y: ly, r: 36 });
          lamps.push({ x: st.x + st.w - 6, y: ly, r: 36 });
        } else {
          const lx = st.side === 'W' ? st.x + 6 : st.x + st.w - 6;
          lamps.push({ x: lx, y: st.y + 6, r: 36 });
          lamps.push({ x: lx, y: st.y + st.h - 6, r: 36 });
        }
      }

      const bbox = {
        x0: Math.min(nr.x0 - 90, orig.x0), y0: Math.min(nr.y0 - 90, orig.y0),
        x1: Math.max(nr.x1 + 90, orig.x1), y1: Math.max(nr.y1 + 90, orig.y1)
      };
      list.push({ id, nr, nw, nh, orig, kb, limL, limR, limT, limB, theme, structs, stairs, walks, towers, lamps, signs: zSigns, bbox, others, isSnow: id === 'ski' });
    }

    V94F.zones = list; V94F.obs = obs; V94F.ready = true; V94F.stat.zones = list.length;
    return true;
  }

  // ---------- dọn cây cỏ đè lên bệ đá / công trình (giữ nguyên biển tên k=9 và đèn k=8) ----------
  function trimDeco(){
    if(!V94F.ready && !build()) return;
    if(typeof V46T !== 'object' || !Array.isArray(V46T.deco)) return;
    V46T.deco = V46T.deco.filter(t => {
      if(t.k >= 8) return true;
      for(const z of V94F.zones){
        const r = z.nr;
        if(t.x > r.x0 - 30 && t.x < r.x1 + 30 && t.y > r.y0 - 30 && t.y < r.y1 + 30) return false;
        for(const p of z.structs) if(t.x > p.x0 - 12 && t.x < p.x1 + 12 && t.y > p.y0 - 8 && t.y < p.y1 + 40) return false;
        for(const tw of z.towers) if(t.x > tw.x - 12 && t.x < tw.x + tw.w + 12 && t.y > tw.y - 8 && t.y < tw.y + tw.h + 40) return false;
        for(const w of z.walks) if(t.x > w.x - 6 && t.x < w.x + w.w + 6 && t.y > w.y - 6 && t.y < w.y + w.h + 6) return false;
      }
      return true;
    });
  }

  // ---------- các hàm vẽ chuẩn pixel 3/4 (1px outline, Bayer 4x4, không blur) ----------
  function ditherRect(g, x, y, w, h, colIdx, dens, grid){
    if(w <= 0 || h <= 0) return;
    const D = grid || 4, x1 = x + w, y1 = y + h;
    g.fillStyle = CG(colIdx);
    for(let gy = Math.floor(y / D) * D; gy < y1; gy += D){
      for(let gx = Math.floor(x / D) * D; gx < x1; gx += D){
        if(bay(gx, gy) >= dens) continue;
        const rx = Math.max(gx, x), ry = Math.max(gy, y);
        const rw = Math.min(gx + D, x1) - rx, rh = Math.min(gy + D, y1) - ry;
        if(rw > 0 && rh > 0) g.fillRect(rx, ry, rw, rh);
      }
    }
  }

  function drawGlow(g, L, lod, x0, y0, x1, y1){
    if(lod >= 2) return;
    const R = L.r, cx = L.x, cy = L.y;
    if(cx + R < x0 || cx - R > x1 || cy + R < y0 || cy - R > y1) return;
    const D = 4, r1 = Math.round(R * 0.382), r2 = Math.round(R * 0.618);
    const gx0 = Math.floor(Math.max(x0, cx - R) / D) * D, gx1 = Math.min(x1, cx + R);
    const gy0 = Math.floor(Math.max(y0, cy - R) / D) * D, gy1 = Math.min(y1, cy + R);
    for(let gy = gy0; gy < gy1; gy += D) for(let gx = gx0; gx < gx1; gx += D){
      const dd = Math.hypot(gx + 2 - cx, gy + 2 - cy);
      if(dd > R) continue;
      let idx = -1, dens = 0;
      if(dd <= r1){ idx = C.warm; dens = lod ? 8 : 10; }
      else if(dd <= r2){ idx = C.gold; dens = lod ? 5 : 6; }
      else if(!lod){ idx = C.amber; dens = 3; }
      if(idx >= 0 && bay(gx, gy) < dens){ g.fillStyle = CG(idx); g.fillRect(gx, gy, D - 1, D - 1); }
    }
  }

  function drawWalkway(g, w, lod){
    g.fillStyle = CG(C.s0); g.fillRect(w.x - 1, w.y - 1, w.w + 2, w.h + 2);
    g.fillStyle = CG(C.s3); g.fillRect(w.x, w.y, w.w, w.h);
    // viền kem quý tộc hai bên lối đi
    if(w.w > w.h){
      g.fillStyle = CG(C.cream); g.fillRect(w.x, w.y + 2, w.w, 6); g.fillRect(w.x, w.y + w.h - 8, w.w, 6);
      g.fillStyle = CG(C.s4); g.fillRect(w.x, w.y, w.w, 2);
    } else {
      g.fillStyle = CG(C.cream); g.fillRect(w.x + 2, w.y, 6, w.h); g.fillRect(w.x + w.w - 8, w.y, 6, w.h);
      g.fillStyle = CG(C.s4); g.fillRect(w.x, w.y, 2, w.h);
    }
    if(lod === 0){
      ditherRect(g, w.x + 8, w.y + 8, Math.max(0, w.w - 16), Math.max(0, w.h - 16), C.s2, 6, 8);
      g.fillStyle = CG(C.s1);
      for(let gx = Math.ceil(w.x / 16) * 16; gx < w.x + w.w; gx += 16) g.fillRect(gx, w.y, 1, w.h);
      for(let gy = Math.ceil(w.y / 16) * 16; gy < w.y + w.h; gy += 16) g.fillRect(w.x, gy, w.w, 1);
    }
  }

  function drawPlinth(g, z, lod){
    const r = z.nr, x = r.x0, y = r.y0, w = z.nw, h = z.nh, p = 16;
    if(lod >= 2){
      g.fillStyle = CG(z.isSnow ? C.s4 : C.s3);
      g.fillRect(x - p, y - p, w + p * 2, p);
      g.fillRect(x - p, y + h, w + p * 2, p);
      g.fillRect(x - p, y, p, h);
      g.fillRect(x + w, y, p, h);
      return;
    }
    const shCol = z.isSnow ? C.s2 : C.grassD;
    // Bóng đổ dither về dưới-phải xuống mặt cỏ (chỉ ngoài bệ đá)
    if(lod < 2){
      ditherRect(g, x - p + 10, y + h + p, w + p * 2, 10, shCol, 7, 4);
      ditherRect(g, x + w + p, y - p + 10, 10, h + p * 2, shCol, 7, 4);
    }
    // Bệ đá ngoài ôm quanh khu — khoét rỗng lòng sân [x,y,w,h] bằng clip evenodd để không bao giờ đè nội dung khu
    g.save();
    g.beginPath();
    g.rect(x - p - 1, y - p - 1, w + p * 2 + 2, h + p * 2 + 2);
    g.rect(x, y, w, h);
    g.clip('evenodd');
    g.fillStyle = CG(C.s0); g.fillRect(x - p - 1, y - p - 1, w + p * 2 + 2, h + p * 2 + 2);
    g.fillStyle = CG(z.isSnow ? C.white : C.s3); g.fillRect(x - p, y - p, w + p * 2, h + p * 2);
    g.fillStyle = CG(C.s4); g.fillRect(x - p, y - p, w + p * 2, 3); g.fillRect(x - p, y - p, 3, h + p * 2);
    g.fillStyle = CG(C.cream); g.fillRect(x - p + 4, y - p + 4, w + p * 2 - 8, h + p * 2 - 8);
    // Mặt đứng 3/4 ở cạnh Nam & Đông (tạo cảm giác khối nổi cao)
    g.fillStyle = CG(C.s2); g.fillRect(x - p + 3, y + h + 2, w + p * 2 - 6, p - 4);
    g.fillStyle = CG(C.s1); g.fillRect(x + w + 2, y - p + 3, p - 4, h + p * 2 - 6);
    g.fillStyle = CG(C.s0); g.fillRect(x - p + 3, y + h + p - 3, w + p * 2 - 6, 2);
    if(lod === 0){
      // Mạch đá & hốc vòm cổ điển dọc chân bệ phía Nam
      for(let bx = x - p + 16; bx < x + w + p - 16; bx += 26){
        g.fillStyle = CG(C.s0); g.fillRect(bx, y + h + 3, 1, p - 5);
        g.fillStyle = CG(C.ink); g.fillRect(bx + 7, y + h + 6, 10, 6);
        g.fillStyle = CG(C.s3); g.fillRect(bx + 7, y + h + 5, 10, 1);
      }
      for(let by = y - p + 16; by < y + h + p - 16; by += 26){
        g.fillStyle = CG(C.s0); g.fillRect(x + w + 3, by, p - 5, 1);
      }
    }
    // Viền đá sát mép sân
    g.fillStyle = CG(C.s0); g.fillRect(x - 2, y - 2, w + 4, 2); g.fillRect(x - 2, y + h, w + 4, 2);
    g.fillRect(x - 2, y, 2, h); g.fillRect(x + w, y, 2, h);
    g.restore();
  }

  function drawStair(g, st, lod){
    const x = st.x, y = st.y, w = st.w, h = st.h;
    if(lod >= 2){ g.fillStyle = CG(C.s3); g.fillRect(x, y, w, h); return; }
    const cw = 8; // thành bậc đá hai bên
    g.fillStyle = CG(C.s0); g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = CG(C.s3); g.fillRect(x, y, w, h);
    if(st.side === 'N' || st.side === 'S'){
      // Thành đá hai bên + trụ đầu cầu thang
      g.fillStyle = CG(C.s2); g.fillRect(x, y, cw, h); g.fillRect(x + w - cw, y, cw, h);
      g.fillStyle = CG(C.s4); g.fillRect(x, y, 3, h); g.fillRect(x + w - cw, y, 3, h);
      const n = 5, sh = (h - 2) / n;
      for(let i = 0; i < n; i++){
        const ty = st.side === 'S' ? y + i * sh : y + (n - 1 - i) * sh;
        g.fillStyle = CG(i & 1 ? C.s3 : C.cream); g.fillRect(x + cw, ty, w - cw * 2, sh);
        g.fillStyle = CG(C.s0); g.fillRect(x + cw, ty + sh - 1, w - cw * 2, 1);
      }
      for(const px of [x, x + w - 10]){
        const py = st.side === 'S' ? y + h - 10 : y;
        g.fillStyle = CG(C.s0); g.fillRect(px - 1, py - 1, 12, 12);
        g.fillStyle = CG(C.cream); g.fillRect(px, py, 10, 10);
        g.fillStyle = CG(C.gold); g.fillRect(px + 3, py + 3, 4, 4);
      }
    } else {
      g.fillStyle = CG(C.s2); g.fillRect(x, y, w, cw); g.fillRect(x, y + h - cw, w, cw);
      g.fillStyle = CG(C.s4); g.fillRect(x, y, w, 3); g.fillRect(x, y + h - cw, w, 3);
      const n = 5, sw = (w - 2) / n;
      for(let i = 0; i < n; i++){
        const tx = st.side === 'E' ? x + i * sw : x + (n - 1 - i) * sw;
        g.fillStyle = CG(i & 1 ? C.s3 : C.cream); g.fillRect(tx, y + cw, sw, h - cw * 2);
        g.fillStyle = CG(C.s0); g.fillRect(tx + sw - 1, y + cw, 1, h - cw * 2);
      }
      for(const py of [y, y + h - 10]){
        const px = st.side === 'E' ? x + w - 10 : x;
        g.fillStyle = CG(C.s0); g.fillRect(px - 1, py - 1, 12, 12);
        g.fillStyle = CG(C.cream); g.fillRect(px, py, 10, 10);
        g.fillStyle = CG(C.gold); g.fillRect(px + 3, py + 3, 4, 4);
      }
    }
    if(lod === 0){
      ditherRect(g, x + w, y + 6, 6, h - 4, C.s0, 6, 4);
    }
  }

  function drawTower(g, tw, th, lod){
    const x = tw.x, y = tw.y, w = tw.w, h = tw.h;
    if(lod >= 2){
      g.fillStyle = CG(C.s0); g.fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle = CG(C.s3); g.fillRect(x, y, w, h);
      g.fillStyle = CG(th.lit); g.fillRect(x + 4, y + 4, w - 8, h - 8);
      return;
    }
    // Bóng đổ 3/4 về dưới-phải
    ditherRect(g, x + 6, y + 6, w + 4, h + 4, C.s0, 7, 4);
    // Chân đế đá 3/4 + mặt hông phải tối hơn
    g.fillStyle = CG(C.s0); g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = CG(C.s3); g.fillRect(x, y, w - 6, h - 6);
    g.fillStyle = CG(C.s1); g.fillRect(x + w - 6, y + 2, 6, h - 2);
    g.fillStyle = CG(C.s2); g.fillRect(x + 2, y + h - 6, w - 2, 6);
    g.fillStyle = CG(C.s4); g.fillRect(x, y, w - 6, 3); g.fillRect(x, y, 3, h - 6);
    // Thân trụ & chóp mái 3/4
    const p = 5, rw = w - p * 2, rh = h - p * 2;
    g.fillStyle = CG(th.line); g.fillRect(x + p - 1, y + p - 1, rw + 2, rh + 2);
    g.fillStyle = CG(th.lit); g.fillRect(x + p, y + p, Math.ceil(rw * 0.618), rh);
    g.fillStyle = CG(th.mid); g.fillRect(x + p + Math.ceil(rw * 0.618), y + p, Math.floor(rw * 0.382), rh);
    g.fillStyle = CG(th.shade); g.fillRect(x + p, y + p + rh - 4, rw, 4);
    // Đỉnh chóp vàng ấm (đèn / đuốc)
    const cx = x + w / 2, cy = y + h / 2;
    g.fillStyle = CG(C.ink); g.fillRect(cx - 5, cy - 5, 10, 10);
    g.fillStyle = CG(th.ridge); g.fillRect(cx - 4, cy - 4, 8, 8);
    g.fillStyle = CG(C.warm); g.fillRect(cx - 2, cy - 2, 4, 4);
  }

  function drawPavilion(g, p, th, lod, isSnow){
    const x = p.x0, y = p.y0, w = p.x1 - p.x0, h = p.y1 - p.y0;
    if(lod >= 2){
      g.fillStyle = CG(th.line); g.fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle = CG(th.lit); g.fillRect(x, y, w, h * 0.618);
      g.fillStyle = CG(isSnow ? C.woodM : C.cream); g.fillRect(x + 2, y + h * 0.618, w - 4, h * 0.382 - 2);
      return;
    }
    // Bóng đổ 3/4 về dưới-phải
    ditherRect(g, x + 8, y + 8, w + 4, h + 2, C.s0, 7, 4);
    // 1. Nền đá 3/4 ôm chân
    g.fillStyle = CG(C.s0); g.fillRect(x - 2, y + h - 10, w + 4, 12);
    g.fillStyle = CG(C.s3); g.fillRect(x - 1, y + h - 9, w - 6, 10);
    g.fillStyle = CG(C.s1); g.fillRect(x + w - 7, y + h - 9, 8, 10);
    // 2. Thân công trình mở: mặt trước (kem hoặc gỗ tuyết) + mặt hông phải (shaded) + hàng vòm mở
    const sideW = Math.min(12, Math.round(w * 0.14)), frontW = w - sideW;
    const roofH = Math.round(h * 0.52), wallY = y + roofH - 4, wallH = h - roofH + 2;
    g.fillStyle = CG(C.s0); g.fillRect(x - 1, wallY - 1, w + 2, wallH + 2);
    g.fillStyle = CG(isSnow ? C.woodM : C.cream); g.fillRect(x, wallY, frontW, wallH);
    g.fillStyle = CG(isSnow ? C.woodD : C.creamD); g.fillRect(x, wallY, frontW, 4);
    g.fillStyle = CG(isSnow ? C.woodD : C.s1); g.fillRect(x + frontW, wallY, sideW, wallH);
    g.fillStyle = CG(C.s0); g.fillRect(x + frontW, wallY, 1, wallH);
    // Hàng cột & vòm mở (không đóng kín thành hộp!)
    const nBays = Math.max(2, Math.floor((frontW - 12) / 26));
    const bayW = Math.floor((frontW - 8) / nBays);
    for(let i = 0; i < nBays; i++){
      const bx = x + 6 + i * bayW, aw = Math.max(8, bayW - 8), ay = wallY + 5, ah = Math.max(8, wallH - 7);
      g.fillStyle = CG(C.ink); g.fillRect(bx, ay + 2, aw, ah - 2);
      g.fillStyle = CG(C.s0); g.fillRect(bx + 1, ay, aw - 2, 2);
      g.fillStyle = CG(isSnow ? C.woodL : C.creamL); g.fillRect(bx - 3, wallY + 2, 3, wallH - 4);
      if(i === nBays - 1) g.fillRect(bx + aw, wallY + 2, 3, wallH - 4);
      if(lod === 0 && (i % 2 === 0)){
        g.fillStyle = CG(C.amber); g.fillRect(bx + Math.floor(aw / 2) - 2, ay + 3, 4, 4);
        g.fillStyle = CG(C.warm); g.fillRect(bx + Math.floor(aw / 2) - 1, ay + 4, 2, 2);
      }
    }
    // 3. Mái dốc 3/4 (sáng trên-trái, tối mặt hông phải, viền 1px cùng tông)
    const rx = x - 3, ry = y - 2, rw = w + 6, rh = roofH + 2;
    const slopeSplit = Math.round(rw * 0.72);
    g.fillStyle = CG(th.line);
    g.beginPath(); g.moveTo(rx + 8, ry); g.lineTo(rx + rw - 8, ry); g.lineTo(rx + rw, ry + rh); g.lineTo(rx, ry + rh); g.closePath(); g.fill();
    g.fillStyle = CG(th.lit);
    g.beginPath(); g.moveTo(rx + 9, ry + 1); g.lineTo(rx + slopeSplit, ry + 1); g.lineTo(rx + slopeSplit + 4, ry + rh - 2); g.lineTo(rx + 2, ry + rh - 2); g.closePath(); g.fill();
    g.fillStyle = CG(th.mid);
    g.beginPath(); g.moveTo(rx + slopeSplit, ry + 1); g.lineTo(rx + rw - 9, ry + 1); g.lineTo(rx + rw - 2, ry + rh - 2); g.lineTo(rx + slopeSplit + 4, ry + rh - 2); g.closePath(); g.fill();
    if(lod === 0) ditherRect(g, rx + 8, ry + 4, slopeSplit - 12, rh - 8, th.mid, 6, 4);
    g.fillStyle = CG(th.ridge); g.fillRect(rx + 10, ry + 1, rw - 20, 3);
    g.fillStyle = CG(C.ink); g.fillRect(rx + 2, ry + rh - 2, rw - 4, 2); // bóng mái hắt xuống diềm
  }

  function drawColonnade(g, p, th, lod){
    const x = p.x0, y = p.y0, w = p.x1 - p.x0, h = p.y1 - p.y0;
    const horiz = p.dir === 'N' || p.dir === 'S';
    if(lod >= 2){
      g.fillStyle = CG(th.line); g.fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle = CG(th.lit); g.fillRect(x, y, horiz ? w : w * 0.618, horiz ? h * 0.618 : h);
      g.fillStyle = CG(C.cream);
      if(horiz) g.fillRect(x + 2, y + h * 0.618, w - 4, h * 0.382 - 2);
      else g.fillRect(x + w * 0.618, y + 2, w * 0.382 - 2, h - 4);
      return;
    }
    ditherRect(g, x + 8, y + 8, w + 4, h + 4, C.s0, 7, 4);
    if(horiz){
      const roofH = 22, colY = y + roofH, colH = h - roofH;
      // Sàn đá hành lang cột (nhìn xuyên qua vòm mở)
      g.fillStyle = CG(C.s0); g.fillRect(x - 1, colY - 1, w + 2, colH + 2);
      g.fillStyle = CG(C.s2); g.fillRect(x, colY, w, colH);
      g.fillStyle = CG(C.s3); g.fillRect(x, colY + colH - 6, w, 6);
      // Bóng sâu dưới vòm mở
      g.fillStyle = CG(C.ink); g.fillRect(x + 4, colY, w - 14, Math.max(6, colH - 10));
      g.fillStyle = CG(C.s1); g.fillRect(x + w - 10, colY, 10, colH); // mặt hông phải 3/4
      // Hàng cột cổ điển cách đều 26px
      for(let cx = x + 6; cx <= x + w - 14; cx += 26){
        g.fillStyle = CG(C.s0); g.fillRect(cx - 1, colY + 1, 8, colH - 4);
        g.fillStyle = CG(C.creamL); g.fillRect(cx, colY + 2, 3, colH - 6);
        g.fillStyle = CG(C.cream); g.fillRect(cx + 3, colY + 2, 3, colH - 6);
        g.fillStyle = CG(C.gold); g.fillRect(cx, colY + 2, 6, 2);
        if(lod === 0 && ((cx >> 4) & 1)){
          g.fillStyle = CG(C.warm); g.fillRect(cx + 12, colY + 4, 3, 3);
        }
      }
      // Mái 3/4 nghiêng + vương miện tam giác giữa (nếu pediment)
      g.fillStyle = CG(th.line); g.fillRect(x - 3, y - 2, w + 6, roofH + 2);
      g.fillStyle = CG(th.lit); g.fillRect(x - 2, y - 1, Math.round(w * 0.78), roofH - 2);
      g.fillStyle = CG(th.mid); g.fillRect(x + Math.round(w * 0.78) - 2, y - 1, w - Math.round(w * 0.78) + 4, roofH - 2);
      if(lod === 0) ditherRect(g, x + 4, y + 3, Math.round(w * 0.74), roofH - 8, th.mid, 6, 4);
      g.fillStyle = CG(th.ridge); g.fillRect(x + 2, y, w - 4, 3);
      g.fillStyle = CG(C.ink); g.fillRect(x - 2, y + roofH - 2, w + 4, 2);
      if(p.pediment && w >= 110){
        const mx = x + w / 2, pw = 52, ph = 14;
        g.fillStyle = CG(th.line);
        g.beginPath(); g.moveTo(mx - pw / 2 - 2, y + roofH); g.lineTo(mx, y - ph); g.lineTo(mx + pw / 2 + 2, y + roofH); g.closePath(); g.fill();
        g.fillStyle = CG(C.cream);
        g.beginPath(); g.moveTo(mx - pw / 2 + 2, y + roofH - 2); g.lineTo(mx, y - ph + 4); g.lineTo(mx + pw / 2 - 2, y + roofH - 2); g.closePath(); g.fill();
        g.fillStyle = CG(C.gold); g.fillRect(mx - 4, y + roofH - 10, 8, 6);
      }
    } else {
      // Hành lang đứng (Tây / Đông): mái 3/4 bên ngoài, dãy cột & dầm kem mở quay mặt vào sân
      const faceRight = p.dir === 'W';
      const roofW = Math.round(w * 0.54), colW = w - roofW;
      const rx = faceRight ? x : x + colW, cx = faceRight ? x + roofW : x;
      g.fillStyle = CG(C.s0); g.fillRect(x - 1, y - 1, w + 2, h + 2);
      g.fillStyle = CG(C.creamD); g.fillRect(cx, y, colW, h);
      g.fillStyle = CG(C.s1); g.fillRect(cx, y + h - 8, colW, 8);
      // Hốc vòm tối sâu dưới hành lang & cột đỡ dầm mái
      const inset = faceRight ? 2 : 6;
      g.fillStyle = CG(C.ink); g.fillRect(cx + inset, y + 6, Math.max(4, colW - 8), h - 14);
      g.fillStyle = CG(C.cream); g.fillRect(faceRight ? cx + colW - 7 : cx, y + 4, 7, h - 8);
      for(let cy = y + 10; cy <= y + h - 16; cy += 26){
        const px = faceRight ? cx + colW - 9 : cx + 1;
        g.fillStyle = CG(C.s0); g.fillRect(px - 1, cy - 1, 10, 10);
        g.fillStyle = CG(C.creamL); g.fillRect(px, cy, 5, 8);
        g.fillStyle = CG(C.cream); g.fillRect(px + 5, cy, 3, 8);
        g.fillStyle = CG(C.gold); g.fillRect(px + 2, cy + 2, 3, 3);
        if(lod === 0 && ((cy >> 4) & 1)){
          g.fillStyle = CG(C.warm); g.fillRect(faceRight ? px - 5 : px + 11, cy + 2, 3, 3);
        }
      }
      g.fillStyle = CG(th.line); g.fillRect(rx - 2, y - 2, roofW + 4, h + 4);
      g.fillStyle = CG(faceRight ? th.lit : th.mid); g.fillRect(rx - 1, y - 1, roofW + 2, Math.round(h * 0.80));
      g.fillStyle = CG(th.shade); g.fillRect(rx - 1, y + Math.round(h * 0.80) - 1, roofW + 2, h - Math.round(h * 0.80) + 2);
      if(lod === 0) ditherRect(g, rx + 2, y + 4, roofW - 4, Math.round(h * 0.72), th.mid, 6, 4);
      g.fillStyle = CG(th.ridge); g.fillRect(rx + Math.floor(roofW / 2) - 1, y + 2, 3, h - 4);
    }
  }

  function paintZone(g, z, x0, y0, x1, y1, lod){
    const th = z.theme;
    // 1. Lối lát đá nối từ sân cầu vào chân cầu thang
    for(const w of z.walks){
      if(w.x + w.w < x0 - 4 || w.x > x1 + 4 || w.y + w.h < y0 - 4 || w.y > y1 + 4) continue;
      drawWalkway(g, w, lod);
    }
    // 2. Bệ đá bậc thang ôm chân khu
    drawPlinth(g, z, lod);
    // 3. Bậc thang đá lên bệ tại cổng vào
    for(const st of z.stairs){
      if(st.x + st.w < x0 - 10 || st.x > x1 + 10 || st.y + st.h < y0 - 10 || st.y > y1 + 10) continue;
      drawStair(g, st, lod);
    }
    // 4. Ánh sáng điểm ấm Bayer dưới nền quanh công trình / cầu thang
    if(lod < 2){
      for(const L of z.lamps) drawGlow(g, L, lod, x0, y0, x1, y1);
    }
    // 5. Công trình 3/4 cổ điển (hành lang cột mở & pavilion)
    for(const p of z.structs){
      if(p.x1 < x0 - 20 || p.x0 > x1 + 20 || p.y1 < y0 - 20 || p.y0 > y1 + 20) continue;
      if(p.kind === 'col') drawColonnade(g, p, th, lod);
      else drawPavilion(g, p, th, lod, z.isSnow);
    }
    // 6. Trụ / tháp góc
    for(const tw of z.towers){
      if(tw.x + tw.w < x0 - 12 || tw.x > x1 + 12 || tw.y + tw.h < y0 - 12 || tw.y > y1 + 12) continue;
      drawTower(g, tw, th, lod);
    }
    // 7. Bảo toàn biển tên khu (k=9) không bị cầu thang / lối đi che mất
    if(lod < 2 && z.signs && z.signs.length && typeof v46Sign === 'function'){
      for(const s of z.signs){
        if(s.x < x0 - 90 || s.x > x1 + 90 || s.y < y0 - 20 || s.y > y1 + 70) continue;
        v46Sign(g, s);
      }
    }
  }

  function paint(g, x0, y0, w, h, lod){
    if(!V94.on) return;
    if(!V94F.ready && !build()) return;
    const t0 = performance.now(), x1 = x0 + w, y1 = y0 + h;
    for(const z of V94F.zones){
      const bb = z.bbox;
      if(bb.x1 < x0 || bb.x0 > x1 || bb.y1 < y0 || bb.y0 > y1) continue;
      paintZone(g, z, x0, y0, x1, y1, lod >>> 0);
    }
    V94F.stat.hook++; V94F.stat.ms += performance.now() - t0;
  }

  // ---------- chặn đi xuyên qua phần tường đặc của công trình qua V94.walk ----------
  function blocked(x, y){
    if(!V94F.ready) return false;
    for(let i = 0; i < V94F.obs.length; i++){
      const o = V94F.obs[i];
      if(x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1) return true;
    }
    return false;
  }
  if(typeof V94.walk === 'function'){
    const w0 = V94.walk;
    V94.walk = function(x, y){ return w0(x, y) && !blocked(x, y); };
  }
  if(typeof v46Walk === 'function'){
    const vw0 = v46Walk;
    v46Walk = function(x, y){ return vw0(x, y) && !blocked(x, y); };
  }
  if(typeof v46Deco === 'function'){
    const fd0 = v46Deco;
    v46Deco = function(){ fd0(); build(); trimDeco(); };
  }

  V94.hook.sau.push(function(g, x0, y0, w, h, lod){
    try { paint(g, x0, y0, w, h, lod); } catch (e) { if(!V94F.err){ V94F.err = 1; console.warn('v94f', e); } }
  });
})();
