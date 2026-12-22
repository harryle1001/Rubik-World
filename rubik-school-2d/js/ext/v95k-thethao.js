// v95k · SỐNG ĐỘNG NHÓM THỂ THAO (bpad, skate, patin, basket, ski, stadium, pool, archery, gym, arena, kart)
// Nạp NGAY SAU v95a-song.js. Tắt: ?nov95. Chỉ vẽ khi khu nằm trong vb; q=0 tắt; ≤ V95.cap.khu mục/khung.
// Số đo φ: 6,10,16,26,42,68 · chu kỳ 1.618s / 2.618s / 4.236s / 6.854s · bảng 40 màu V90.BANG · không shadowBlur/filter.
(function(){
  if(typeof V95 !== 'object' || !V95.on || !Array.isArray(V95.khu)) return;
  const TAU = Math.PI * 2, PHI = V95.PHI || 1.61803, sin = Math.sin, cos = Math.cos, rd = Math.round, fl = Math.floor;
  const BANG = (typeof V90 === 'object' && Array.isArray(V90.BANG) && V90.BANG.length >= 40) ? V90.BANG
    : ['#1f2433','#2c5e3b','#3e8045','#5aa24d','#7fc25c','#b4e07a','#7d8a3a','#a8a64a','#5a3b2e','#84553a','#b07a4c','#d3a46a','#e6c98a','#f2dfac','#fbf1d3','#4a5066','#6e7690','#9aa2b8','#c8cedd','#e4ecf4','#ffffff','#1f4f8f','#2f74c0','#4aa3e0','#8fd3f4','#c75b2c','#e8913a','#f4c04e','#d8483e','#ff9fc0','#8b5fc0','#6b2f4a','#a3312f','#a8553a','#d9628f','#5b3d8f','#3fb5a8','#23806f','#ffe58a','#f6c9a0'];
  const C = i => BANG[i];
  const isN = () => { try { return typeof isNight === 'function' && isNight(); } catch(e){ return false; } };
  const getW = () => (typeof WEATHERS === 'object' && typeof weather === 'string' && WEATHERS[weather]) ? WEATHERS[weather].wind : 0;
  const isWin = () => typeof season === 'string' && season === 'dong';
  const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(rd(x), rd(y), w, h); };

  // Ngân sách dùng chung mỗi khung hình: ≤ V95.cap.khu (mặc định 40)
  let frameT = -1, frameUsed = 0;
  const capMax = () => (V95.cap && V95.cap.khu) || 40;
  const take = (t) => {
    if(t !== frameT){ frameT = t; frameUsed = 0; }
    if(frameUsed >= capMax()) return false;
    frameUsed++;
    return true;
  };
  const vis = (id, q, vb) => {
    if(!V95.on || q <= 0 || typeof V46 !== 'object' || !V46.ZI) return null;
    const z = V46.ZI[id];
    if(!z || !z.n || !z.nr) return null;
    if(z.n.x1 < vb.x0 || z.n.x0 > vb.x1 || z.n.y1 < vb.y0 || z.n.y0 > vb.y1) return null;
    return z;
  };

  // Chi tiết dùng chung theo chuẩn φ và bảng màu V90.BANG
  function veCo(g, x, y, col, t, ph, w, dir){
    const sw = sin(t * (TAU / 1.618) + ph) * (1.2 + w * 2.2) * (dir || 1);
    box(g, C(0), x, y - 14, 1, 14);
    box(g, col, x + (dir < 0 ? -7 : 1), y - 14, 6, 5);
    box(g, col, x + (dir < 0 ? -10 : 7) + sw * .6, y - 13, 4, 4);
  }
  // Đuôi cờ / dải gió nối tiếp cờ có sẵn (không vẽ trùng cột)
  function veDuoiCo(g, x, y, col, t, ph, w, len){
    const sw = sin(t * (TAU / 1.618) + ph) * (1.4 + w * 2.4);
    box(g, col, x, y + sw * .4, len || 6, 4);
    box(g, col, x + (len || 6), y + 1 + sw * .9, 3, 2);
  }
  function veGioOng(g, x, y, t, ph, w, dir){
    const d = dir || 1, sw = sin(t * (TAU / 1.618) + ph) * (1.4 + w * 2.6);
    box(g, C(26), x, y + sw * .35, 5 * d, 4);
    box(g, C(20), x + 5 * d + sw * .6, y + 1 + sw * .6, 4 * d, 3);
  }
  function veChim(g, x, y, t, ph, col){
    const ph2 = (t + ph) % 4.236, hop = ph2 < .262 ? -2 : 0, peck = (ph2 > 1.618 && ph2 < 2.042) ? 1 : 0;
    box(g, C(15), x - 2, y + 1, 5, 1);
    box(g, col, x - 2, y - 2 + hop, 4, 2);
    box(g, C(13), x + (peck ? 2 : 1), y - 3 + hop + peck, 2, 2);
  }
  function veHat(g, x, y, col, a){
    g.globalAlpha = a;
    box(g, col, x, y, 2, 2);
    g.globalAlpha = 1;
  }

  function add(id, fn){
    V95.khu.push({
      id,
      ve(g, t, q, vb){
        const z = vis(id, q, vb);
        if(!z) return;
        const x0 = z.nr.x0, y0 = z.nr.y0, w = z.nr.x1 - x0, h = z.nr.y1 - y0;
        fn(g, t, q, vb, x0, y0, w, h);
      }
    });
  }

  // 1. bpad · Khu khinh khí cầu (640×160)
  add('bpad', (g, t, q, vb, x0, y0, w, h) => {
    const wd = getW();
    for(const [u, v, ph, d] of [[.38, .16, 0, 1], [.72, .16, 1.618, -1]]){
      if(!take(t)) return;
      veGioOng(g, x0 + w * u + 10 * d, y0 + h * v - 16, t, ph, wd, d);
    }
    // Bóng khinh khí cầu thở nhẹ + ánh lửa đốt nóng
    const nB = q >= 2 ? 3 : 2;
    const bps = [[.22, .56, 0], [.62, .36, 1.4], [.92, .52, 2.8]];
    for(let i = 0; i < nB; i++){
      if(!take(t)) return;
      const [u, v, ph] = bps[i], bx = x0 + w * u, by = y0 + h * v;
      const sw = sin(t * (TAU / 4.236) + ph) * 2.2, gl = .24 + .22 * sin(t * (TAU / 2.618) + ph);
      g.globalAlpha = .18; box(g, C(0), bx - 10 + sw * .5, by + 2, 20, 4);
      g.globalAlpha = gl; box(g, C(38), bx - 2 + sw * .3, by - 14, 4, 4); box(g, C(26), bx - 1 + sw * .3, by - 13, 2, 2);
      g.globalAlpha = 1;
    }
    // Làn gió lướt qua sân bay chữ H
    const nW = q >= 2 ? 3 : 1;
    for(let i = 0; i < nW; i++){
      if(!take(t)) return;
      const p = (t / 4.236 + i * .33) % 1;
      g.globalAlpha = sin(p * Math.PI) * .35;
      box(g, C(20), x0 + w * (.28 + p * .44), y0 + h * (.42 + (i % 2) * .18), 10, 1);
      g.globalAlpha = 1;
    }
    if(q >= 2 && take(t)) veChim(g, x0 + w * .35, y0 + h * .88, t, .5, C(9));
    if(q >= 2 && take(t)) veChim(g, x0 + w * .84, y0 + h * .86, t, 2.1, C(16));
  });

  // 2. skate · Sân trượt ván (200×300)
  add('skate', (g, t, q, vb, x0, y0, w, h) => {
    const wd = getW();
    // Dây cờ trang trí phía trên máng trượt
    const nF = q >= 2 ? 5 : 3, cols = [28, 27, 23, 29, 36];
    for(let i = 0; i < nF; i++){
      if(!take(t)) return;
      const fx = x0 + 26 + i * (w - 52) / Math.max(1, nF - 1), sw = sin(t * (TAU / 1.618) + i * .9) * (1 + wd * 1.8);
      box(g, C(cols[i % 5]), fx + sw * .4, y0 + 5, 6, 4);
    }
    // Bụi phấn / nắng nhẹ trên sân bê tông
    const nM = q >= 2 ? 4 : 2;
    for(let i = 0; i < nM; i++){
      if(!take(t)) return;
      const p = (t / 2.618 + i * .26) % 1;
      veHat(g, x0 + 36 + i * 38 + sin(p * TAU) * 4, y0 + 84 - p * 16, C(14), sin(p * Math.PI) * .38);
    }
    if(q >= 2 && take(t)) veChim(g, x0 + w * .22, y0 + h * .78, t, 1.1, C(16));
    if(q >= 2 && take(t)) veChim(g, x0 + w * .76, y0 + h * .68, t, 3.0, C(9));
  });

  // 3. patin · Sân trượt patin (200×300)
  add('patin', (g, t, q, vb, x0, y0, w, h) => {
    const cx = x0 + 100, cy = y0 + 140;
    // Ánh lấp lánh dịu trên mặt sân patin bầu dục
    const nS = q >= 2 ? 6 : 3;
    for(let i = 0; i < nS; i++){
      if(!take(t)) return;
      const ang = i * (TAU / nS) + t * (TAU / 6.854) * .25;
      const sx = cx + cos(ang) * 66, sy = cy + sin(ang) * 102;
      const ph = (t / 2.618 + i * .37) % 1;
      g.globalAlpha = sin(ph * Math.PI) * .42;
      box(g, C(i % 2 ? 20 : 24), sx, sy, 6, 2);
      g.globalAlpha = 1;
    }
    // Bóng bay cổng chào nhún nhẹ
    const nB = q >= 2 ? 4 : 2, bCols = [28, 27, 23, 29];
    for(let i = 0; i < nB; i++){
      if(!take(t)) return;
      const bx = x0 + w * .5 - 18 + i * 12, by = y0 + h * .18 - 16 + sin(t * (TAU / 2.618) + i * 1.1) * 1.6;
      box(g, C(bCols[i]), bx, by, 4, 4);
    }
    // Cánh hoa từ đảo cỏ giữa sân bay nhẹ
    if(!isWin()){
      const nP = q >= 2 ? 3 : 1;
      for(let i = 0; i < nP; i++){
        if(!take(t)) return;
        const p = (t / 4.236 + i * .31) % 1;
        veHat(g, cx + sin(p * TAU + i) * 24, cy - 36 + p * 72, C(i % 2 ? 29 : 27), sin(p * Math.PI) * .65);
      }
    }
  });

  // 4. basket · Sân bóng rổ (200×300)
  add('basket', (g, t, q, vb, x0, y0, w, h) => {
    const wd = getW();
    // Lưới rổ đung đưa nhẹ theo gió
    for(const [u, v, ph] of [[.50, .15, 0], [.90, .38, 1.3]]){
      if(!take(t)) return;
      const hx = x0 + w * u, hy = y0 + h * v + 2, sw = sin(t * (TAU / 2.618) + ph) * (1 + wd * 1.6);
      g.globalAlpha = .72;
      box(g, C(20), hx - 4 + sw * .5, hy, 2, 5);
      box(g, C(20), hx + sw * .7, hy, 2, 6);
      box(g, C(20), hx + 4 + sw * .5, hy, 2, 5);
      g.globalAlpha = 1;
    }
    // Bụi nắng ấm trên mặt sân gỗ
    const nM = q >= 2 ? 4 : 2;
    for(let i = 0; i < nM; i++){
      if(!take(t)) return;
      const p = (t / 4.236 + i * .27) % 1;
      veHat(g, x0 + 42 + (i * 34) % 116, y0 + 56 + i * 44 - p * 10, C(13), sin(p * Math.PI) * .38);
    }
    if(q >= 2 && take(t)) veChim(g, x0 + w * .16, y0 + h * .09 - 14, t, .8, C(26));
  });

  // 5. ski · Sân trượt tuyết (500×500)
  add('ski', (g, t, q, vb, x0, y0, w, h) => {
    const wd = getW();
    // Tuyết rơi dịu trên dốc
    const nS = q >= 2 ? 12 : 6;
    for(let i = 0; i < nS; i++){
      if(!take(t)) return;
      const p = (t / 4.236 + i * .19) % 1;
      const sx = x0 + 52 + ((i * 73 + p * (48 + wd * 30)) % (w - 104)), sy = y0 + 18 + ((i * 41 + p * (h - 36)) % (h - 36));
      g.globalAlpha = .68;
      box(g, C(i % 3 === 0 ? 24 : 20), sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
      g.globalAlpha = 1;
    }
    // 7 cờ slalom phất phơ nhẹ (nối tiếp đuôi cờ v65bSki, không trùng cột)
    const nF = q >= 2 ? 7 : 3;
    for(let k = 0; k < nF; k++){
      if(!take(t)) return;
      const fy = y0 + 70 + k * 58, fx = x0 + 230 + (k % 2 ? 60 : -50);
      veDuoiCo(g, fx + 12, fy - 17, C(k % 2 ? 22 : 28), t, k * .8, wd, 5);
    }
    // Cabin cáp treo trượt chậm theo dây cáp (chu kỳ 6.854s)
    for(let i = 0; i < (q >= 2 ? 2 : 1); i++){
      if(!take(t)) return;
      const p = (t / 6.854 + i * .5) % 1;
      const lx = x0 + 70 + p * 20, ly = y0 + h - 20 - p * (h - 50);
      box(g, C(0), lx - 4, ly - 5, 8, 6);
      box(g, C(i ? 22 : 26), lx - 3, ly - 4, 6, 4);
    }
    // Tia lửa ấm bên lửa trại
    if(q >= 2 && take(t)){
      const p = (t / 1.618) % 1;
      veHat(g, x0 + w * .84 + sin(p * TAU) * 3, y0 + h * .34 - 6 - p * 14, C(p < .5 ? 38 : 26), (1 - p) * .75);
    }
  });

  // 6. stadium · Sân vận động Olympic (900×610)
  add('stadium', (g, t, q, vb, x0, y0, w, h) => {
    const wd = getW(), ng = isN();
    // Cờ hiệu trên mái khán đài phía trên
    const nF = q >= 2 ? 6 : 3, fCols = [28, 27, 22, 3, 26, 30];
    for(let i = 0; i < nF; i++){
      if(!take(t)) return;
      veCo(g, x0 + 80 + i * 148, y0 - 24, C(fCols[i % 6]), t, i * .7, wd, 1);
    }
    // Hạt cỏ / hoa bồ công anh bay nhẹ giữa sân
    const nD = q >= 2 ? 6 : 3;
    for(let i = 0; i < nD; i++){
      if(!take(t)) return;
      const p = (t / 4.236 + i * .21) % 1;
      const px = x0 + 240 + (i * 89) % 420 + p * (22 + wd * 18), py = y0 + 180 + (i * 67) % 240 + sin(p * TAU + i) * 6;
      veHat(g, px, py, C(isWin() ? 20 : 14), sin(p * Math.PI) * .55);
    }
    if(q >= 2 && take(t)) veChim(g, x0 + 310, y0 + 355, t, .4, C(16));
    if(q >= 2 && take(t)) veChim(g, x0 + 585, y0 + 245, t, 2.2, C(9));
    // Đèn pha ban đêm dither nhẹ xuống mặt sân (không blur)
    if(ng){
      for(const [lx, ly] of [[x0 + 34, y0 + 112], [x0 + 866, y0 + 112]]){
        if(!take(t)) return;
        g.globalAlpha = .16 + .04 * sin(t * (TAU / 4.236));
        box(g, C(38), lx - 26, ly + 10, 52, 16);
        box(g, C(38), lx - 18, ly + 26, 36, 10);
        g.globalAlpha = 1;
      }
    }
  });

  // 7. pool · Hồ bơi Olympic 5 làn (600×300)
  add('pool', (g, t, q, vb, x0, y0, w, h) => {
    const px = x0 + 30, py = y0 + 40, pw = w - 60, ph = h - 80, wd = getW();
    // Gợn nước & ánh nắng lấp lánh trên 5 làn bơi (chu kỳ 2.618s)
    const nR = q >= 2 ? 12 : 6;
    for(let i = 0; i < nR; i++){
      if(!take(t)) return;
      const lane = i % 5, p = (t / 2.618 + i * .17) % 1;
      const rx = px + 36 + ((i * 97 + p * 18) % (pw - 84)), ry = py + (ph / 5) * (lane + .3 + (i % 2) * .35);
      g.globalAlpha = sin(p * Math.PI) * .48;
      box(g, C(i % 3 === 0 ? 20 : 24), rx, ry, i % 3 === 0 ? 4 : 8, 2);
      g.globalAlpha = 1;
    }
    // Dây cờ bơi ngửa đung đưa nhẹ
    const nF = q >= 2 ? 6 : 2, fCols = [28, 27, 22];
    for(let i = 0; i < nF; i++){
      if(!take(t)) return;
      const fx = (i % 2 === 0 ? px + 60 : px + pw - 60) + sin(t * (TAU / 1.618) + i) * (1 + wd * 2);
      const fy = py + 16 + fl(i / 2) * 68;
      box(g, C(fCols[i % 3]), fx - 2, fy, 4, 5);
    }
  });

  // 8. archery · Trường bắn cung (600×290)
  add('archery', (g, t, q, vb, x0, y0, w, h) => {
    const wd = getW();
    if(take(t)) veGioOng(g, x0 + 332, y0 - 15, t, .4, wd, 1);
    // Cỏ bãi bắn rì rào theo gió
    if(!isWin()){
      const nG = q >= 2 ? 6 : 3;
      for(let i = 0; i < nG; i++){
        if(!take(t)) return;
        const gx = x0 + 135 + (i * 78) % (w - 220), gy = y0 + 36 + (i * 47) % (h - 72);
        const sw = sin(t * (TAU / 1.618) + gx * .03) * (1.2 + wd * 2.2);
        box(g, C(2), gx, gy - 5, 1, 5);
        box(g, C(4), gx + 2 + sw * .7, gy - 7, 1, 7);
      }
    }
    // Hạt phấn hoa / lá bay ngang bãi cỏ
    const nM = q >= 2 ? 4 : 2;
    for(let i = 0; i < nM; i++){
      if(!take(t)) return;
      const p = (t / 4.236 + i * .25) % 1;
      veHat(g, x0 + 120 + p * (w - 210), y0 + 50 + i * 52 + sin(p * TAU + i) * 5, C(14), sin(p * Math.PI) * .5);
    }
    if(q >= 2 && take(t)) veChim(g, x0 + 112, y0 + h - 26, t, 1.4, C(9));
  });

  // 9. gym · Nhà thi đấu thể dục dụng cụ (420×300)
  add('gym', (g, t, q, vb, x0, y0, w, h) => {
    const wd = getW();
    // Bụi phấn thể dục quanh bát phấn & xà kép
    const nC = q >= 2 ? 4 : 2;
    for(let i = 0; i < nC; i++){
      if(!take(t)) return;
      const p = (t / 4.236 + i * .28) % 1;
      veHat(g, x0 + 216 + (i % 2) * 76 + sin(p * TAU + i) * 5, y0 + 236 - i * 12 - p * 14, C(19), sin(p * Math.PI) * .38);
    }
    // Hạt nắng từ cửa sổ rọi xuống thảm xanh
    const nS = q >= 2 ? 4 : 2;
    for(let i = 0; i < nS; i++){
      if(!take(t)) return;
      const p = (t / 4.236 + i * .24) % 1;
      veHat(g, x0 + 68 + i * 28 + sin(p * TAU) * 3, y0 + 92 + i * 24 - p * 8, C(38), sin(p * Math.PI) * .32);
    }
    // Cờ tường trên khẽ lay
    const nF = q >= 2 ? 4 : 2, cols = [28, 27, 22, 36];
    for(let i = 0; i < nF; i++){
      if(!take(t)) return;
      const sw = sin(t * (TAU / 2.618) + i * .9) * (0.8 + wd);
      box(g, C(cols[i]), x0 + 54 + i * 96 + sw * .4, y0 + 4, 8, 5);
    }
  });

  // 10. arena · Đấu trường online (420×290)
  add('arena', (g, t, q, vb, x0, y0, w, h) => {
    // Ánh sáng dịu quanh 6 bàn thi đấu (chu kỳ 4.236s — không nhấp nháy > 3Hz)
    const nD = q >= 2 ? 6 : 3, dCols = [24, 4, 27, 29, 30, 23];
    for(let k = 0; k < nD; k++){
      if(!take(t)) return;
      const dx = x0 + 40 + (k % 3) * 120 + 34, dy = y0 + 50 + fl(k / 3) * 100 + 44;
      const a = .18 + .14 * sin(t * (TAU / 4.236) + k * 1.05);
      g.globalAlpha = a;
      box(g, C(dCols[k]), dx, dy, 12, 4);
      g.globalAlpha = 1;
    }
    // Nhịp thở ánh viền góc sàn đấu trường (2.618s)
    const corners = [[x0 + 24, y0 + 34], [x0 + w - 34, y0 + 34], [x0 + 24, y0 + h - 36], [x0 + w - 34, y0 + h - 36]];
    for(let i = 0; i < (q >= 2 ? 4 : 2); i++){
      if(!take(t)) return;
      g.globalAlpha = .28 + .22 * sin(t * (TAU / 2.618) + i * 1.5);
      box(g, C(i % 2 ? 34 : 36), corners[i][0], corners[i][1], 10, 4);
      g.globalAlpha = 1;
    }
  });

  // 11. kart · Trường đua Rubik Kart (1280×630)
  add('kart', (g, t, q, vb, x0, y0, w, h) => {
    const wd = getW(), cx = x0 + 640, cy = y0 + 315;
    // Cờ hiệu trên khán đài chính
    const nF = q >= 2 ? 4 : 2, fCols = [28, 27, 22, 3];
    for(let i = 0; i < nF; i++){
      if(!take(t)) return;
      veCo(g, cx - 160 + i * 106, y0 - 24, C(fCols[i % 4]), t, i * .8, wd, 1);
    }
    // Bướm / cánh hoa quanh hai bồn hoa giữa sân
    if(!isWin()){
      const nB = q >= 2 ? 4 : 2;
      for(let i = 0; i < nB; i++){
        if(!take(t)) return;
        const fx = cx + (i % 2 ? 212 : -212) + sin(t * (TAU / 2.618) + i * 1.7) * 18;
        const fy = cy + cos(t * (TAU / 4.236) + i * 2.1) * 12;
        const flap = sin(t * (TAU / .686) + i) > 0 ? 2 : 1;
        box(g, C(i % 2 ? 29 : 27), fx - flap, fy, flap, 2);
        box(g, C(i % 2 ? 29 : 27), fx + 1, fy, flap, 2);
      }
    }
    // Ánh nắng / lá bay nhẹ trên đường thẳng chính
    const nG = q >= 2 ? 4 : 2;
    for(let i = 0; i < nG; i++){
      if(!take(t)) return;
      const p = (t / 4.236 + i * .27) % 1;
      veHat(g, cx - 320 + i * 210 + p * 26, y0 + 130 + (i % 2) * 370 + sin(p * TAU) * 4, C(isWin() ? 20 : 19), sin(p * Math.PI) * .42);
    }
  });
})();
