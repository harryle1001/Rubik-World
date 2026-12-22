// v95l · SỐNG ĐỘNG NHÓM THIÊN NHIÊN (field, flowerfield, farm, garden, picnic, lotus, lake, pond, botanic, dalat)
// Nạp ngay sau v95a-song.js. Tắt cùng ?nov95. Chỉ vẽ khi khu trong khung nhìn, q=0 tắt, ≤ V95.cap.khu mục/khung, màu V90.BANG, số đo φ.
(function(){
  if(typeof V95 !== 'object' || !V95.on) return;
  const TAU = Math.PI * 2, PHI = V95.PHI || 1.61803, sin = Math.sin, cos = Math.cos, fl = Math.floor, rd = Math.round;
  const T1 = PHI, T2 = PHI * PHI, T3 = PHI * PHI * PHI; // 1.618s, 2.618s, 4.236s
  const BANG = (typeof V90 === 'object' && V90.BANG) ? V90.BANG : [
    '#1f2433','#2c5e3b','#3e8045','#5aa24d','#7fc25c','#b4e07a','#7d8a3a','#a8a64a',
    '#5a3b2e','#84553a','#b07a4c','#d3a46a','#e6c98a','#f2dfac','#fbf1d3','#4a5066',
    '#6e7690','#9aa2b8','#c8cedd','#e4ecf4','#ffffff','#1f4f8f','#2f74c0','#4aa3e0',
    '#8fd3f4','#c75b2c','#e8913a','#f4c04e','#d8483e','#ff9fc0','#8b5fc0','#6b2f4a',
    '#a3312f','#a8553a','#d9628f','#5b3d8f','#3fb5a8','#23806f','#ffe58a','#f6c9a0'
  ];
  const isD = () => { try { return typeof season === 'string' && season === 'dong'; } catch(e){ return false; } };
  const isN = () => { try { return isNight(); } catch(e){ return false; } };
  const getWd = () => (typeof WEATHERS === 'object' && WEATHERS[weather]) ? WEATHERS[weather].wind : 0;
  const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(rd(x), rd(y), w, h); };

  // Ngân sách chung cho toàn nhóm thiên nhiên trong 1 khung hình (luôn ≤ V95.cap.khu)
  let frT = -1, frN = 0;
  function capFor(t, q, want){
    if(t !== frT){ frT = t; frN = 0; }
    const maxK = (V95.cap && V95.cap.khu) || 40;
    const rem = Math.max(0, maxK - frN);
    const lim = q >= 2 ? want : Math.max(1, fl(want * 0.5));
    return Math.min(rem, lim);
  }
  function addN(n){ frN += n; }
  function getZ(id, vb){
    if(typeof V46 !== 'object' || !V46.ZI) return null;
    const z = V46.ZI[id];
    if(!z || !z.n) return null;
    const n = z.n;
    if(n.x1 < vb.x0 || n.x0 > vb.x1 || n.y1 < vb.y0 || n.y0 > vb.y1) return null;
    return z;
  }

  // 1. Sân bóng đá (field) — ngọn cỏ sân rung nhẹ theo gió, lưới cầu môn khẽ đong đưa, chim sẻ ven ghế
  V95.khu.push({ id: 'field', ve(g, t, q, vb){
    if(q <= 0) return;
    const z = getZ('field', vb); if(!z) return;
    const lim = capFor(t, q, 10); if(lim <= 0) return;
    const dx = z.d[0], dy = z.d[1], wd = getWd(), dong = isD();
    let used = 0;
    // Ngọn cỏ rung nhẹ rải dọc hai biên sân (tránh đè vạch vôi & cờ góc Flow)
    if(!dong){
      for(let i = 0; i < (q >= 2 ? 6 : 3) && used < lim; i++){
        const tx = 1720 + i * 72 + dx, ty = (i % 2 ? 404 : 636) + dy;
        if(tx < vb.x0 - 16 || tx > vb.x1 + 16 || ty < vb.y0 - 16 || ty > vb.y1 + 16) continue;
        const sw = sin(t * (TAU / T2) + i * 1.1) * (1 + wd * 2.2);
        rect(g, BANG[3], tx + sw * 0.6, ty - 5, 1, 5);
        rect(g, BANG[4], tx + 2 + sw, ty - 7, 1, 6);
        used++;
      }
    }
    // Lưới cầu môn rung nhẹ
    for(const gx of [1681, 2153]){
      if(used >= lim) break;
      const x = gx + dx, y = 492 + dy;
      if(x < vb.x0 - 12 || x > vb.x1 + 12 || y < vb.y0 - 60 || y > vb.y1 + 60) continue;
      const sw = sin(t * (TAU / T2) + gx) * (0.8 + wd * 1.6);
      g.globalAlpha = 0.382;
      rect(g, BANG[20], x + sw, y, 6, 2);
      rect(g, BANG[20], x - sw * 0.6, y + 26, 6, 2);
      g.globalAlpha = 1;
      used++;
    }
    // 2 chim sẻ nhảy nhót bên băng ghế phía nam (y=662) khi ban ngày & không tuyết
    if(q >= 2 && !dong && !isN()){
      for(let i = 0; i < 2 && used < lim; i++){
        const ph = (t / T2 + i * 0.5) % 1;
        const hop = ph < 0.25 ? -Math.abs(sin(ph * TAU * 2)) * 3 : 0;
        const bx = 1750 + i * 260 + sin(t * 0.4 + i) * 10 + dx, by = 668 + dy + hop;
        if(bx < vb.x0 || bx > vb.x1 || by < vb.y0 || by > vb.y1) continue;
        rect(g, BANG[10], bx - 2, by - 3, 4, 3);
        rect(g, BANG[27], bx + 2, by - 2, 1, 1);
        used++;
      }
    }
    addN(used);
  }});

  // 2. Cánh đồng hoa (flowerfield) — sóng hoa đung đưa trên 7 luống + cánh hoa bay dịu
  V95.khu.push({ id: 'flowerfield', ve(g, t, q, vb){
    if(q <= 0) return;
    const z = getZ('flowerfield', vb); if(!z) return;
    const lim = capFor(t, q, 14); if(lim <= 0) return;
    const dx = z.d[0], dy = z.d[1], wd = getWd(), dong = isD();
    const cols = [BANG[30], BANG[27], BANG[29], BANG[20], BANG[26], BANG[28], BANG[23]];
    let used = 0;
    // Sóng hoa đung đưa nhẹ theo luống nằm trong vb
    for(let k = 0; k < 7 && used < lim; k++){
      if(dong && k !== 3) continue;
      const ry = -540 + k * 74 + 26 + dy;
      if(ry < vb.y0 - 20 || ry > vb.y1 + 20) continue;
      const xStart = Math.max(1616 + dx, fl((vb.x0 - 20) / 110) * 110);
      const xEnd = Math.min(2600 + dx, vb.x1 + 20);
      for(let x = xStart; x < xEnd && used < lim; x += (q >= 2 ? 178 : 288)){
        const sway = sin(t * (TAU / T2) + x * 0.015 + k) * (1.2 + wd * 2.5);
        const yy = ry + ((k % 2) ? 6 : -6);
        rect(g, BANG[3], x + sway * 0.5, yy + 2, 2, 4);
        rect(g, cols[k], x - 1 + sway, yy - 2, 4, 4);
        used++;
      }
    }
    // Cánh hoa bay chậm chu kỳ 4.236s
    if(!dong && q >= 2){
      for(let i = 0; i < 4 && used < lim; i++){
        const ph = (t / T3 + i * 0.27) % 1;
        const px = 1660 + ((i * 251 + ph * 68) % 920) + sin(ph * TAU + i) * 10 + dx;
        const py = -520 + ((i * 137 + ph * 42) % 520) + dy;
        if(px < vb.x0 || px > vb.x1 || py < vb.y0 || py > vb.y1) continue;
        g.globalAlpha = 0.618 * sin(ph * Math.PI);
        rect(g, cols[(i * 2) % cols.length], px, py, 3, 2);
        g.globalAlpha = 1;
        used++;
      }
    }
    addN(used);
  }});

  // 3. Nông trại (farm) — cánh quạt tháp silo quay chậm, gợn nước ao trâu, đèn chuồng ấm & chim sẻ
  V95.khu.push({ id: 'farm', ve(g, t, q, vb){
    if(q <= 0) return;
    const z = getZ('farm', vb); if(!z) return;
    const lim = capFor(t, q, 10); if(lim <= 0) return;
    const dx = z.d[0], dy = z.d[1], wd = getWd(), night = isN(), dong = isD();
    let used = 0;
    // Cối gió nhỏ trên nóc silo (4988, -540)
    const sx = 4988 + dx, sy = -548 + dy;
    if(sx > vb.x0 - 30 && sx < vb.x1 + 30 && sy > vb.y0 - 30 && sy < vb.y1 + 30 && used < lim){
      const a0 = t * (TAU / (T3 * (1.2 - Math.min(0.5, wd * 0.4))));
      for(let k = 0; k < 4; k++){
        const a = a0 + k * (Math.PI / 2);
        rect(g, BANG[18], sx + cos(a) * 9 - 2, sy + sin(a) * 9 - 2, 4, 4);
      }
      rect(g, BANG[19], sx - 2, sy - 2, 4, 4);
      used++;
    }
    // Gợn nước ở vũng nước khu trâu (4675, -430)
    const px = 4675 + dx, py = -430 + dy;
    if(!dong && px > vb.x0 - 60 && px < vb.x1 + 60 && py > vb.y0 - 30 && py < vb.y1 + 30){
      for(let i = 0; i < 2 && used < lim; i++){
        const ph = (t / T2 + i * 0.5) % 1;
        g.globalAlpha = 0.382 * (1 - ph);
        rect(g, BANG[24], px - 16 + i * 24 - ph * 6, py - 4 + i * 6, 10 + ph * 12, 2);
        g.globalAlpha = 1;
        used++;
      }
    }
    // Đèn ấm cửa chuồng đỏ khi tối
    if(night && used < lim){
      const lx = 5080 + dx, ly = -492 + dy;
      if(lx > vb.x0 - 40 && lx < vb.x1 + 40 && ly > vb.y0 - 40 && ly < vb.y1 + 40){
        const br = 0.25 + 0.12 * sin(t * (TAU / T2));
        g.globalAlpha = br;
        rect(g, BANG[38], lx - 14, ly - 6, 28, 16);
        g.globalAlpha = 0.85;
        rect(g, BANG[27], lx - 3, ly - 4, 6, 4);
        g.globalAlpha = 1;
        used++;
      }
    }
    // Hạt rơm / chim mổ thóc quanh khu gà & vườn cây ăn trái
    if(q >= 2 && !dong){
      for(let i = 0; i < 3 && used < lim; i++){
        const ph = (t / T1 + i * 0.37) % 1;
        const bx = 5030 + i * 38 + sin(t * 0.6 + i) * 6 + dx, by = -168 + dy - (ph < 0.2 ? 2 : 0);
        if(bx < vb.x0 || bx > vb.x1 || by < vb.y0 || by > vb.y1) continue;
        rect(g, BANG[13], bx, by, 3, 2);
        rect(g, BANG[26], bx + 3, by, 1, 1);
        used++;
      }
    }
    addN(used);
  }});

  // 4. Vườn hoa Đà Lạt (garden) — 12 luống hoa rung gió nhẹ, cánh hoa rơi, đèn vườn ban đêm
  V95.khu.push({ id: 'garden', ve(g, t, q, vb){
    if(q <= 0) return;
    const z = getZ('garden', vb); if(!z) return;
    const lim = capFor(t, q, 12); if(lim <= 0) return;
    const dx = z.d[0], dy = z.d[1], wd = getWd(), dong = isD(), night = isN();
    const cols = [BANG[28], BANG[27], BANG[29], BANG[23], BANG[30], BANG[20], BANG[29], BANG[27], BANG[26], BANG[34], BANG[38], BANG[30]];
    let used = 0;
    // 12 ô hoa (R.garden: 2740, 96, 450, 250)
    const step = q >= 2 ? 1 : 2;
    for(let k = 0; k < 12 && used < lim; k += step){
      if(dong && k !== 6 && k !== 7) continue;
      const bx = 2750 + (k % 4) * 110 + 48 + dx;
      const by = 118 + fl(k / 4) * 78 + 24 + dy;
      if(bx < vb.x0 - 40 || bx > vb.x1 + 40 || by < vb.y0 - 30 || by > vb.y1 + 30) continue;
      const sw = sin(t * (TAU / T2) + k * 0.9) * (1.2 + wd * 2.2);
      rect(g, cols[k], bx - 16 + sw, by - 8, 4, 4);
      rect(g, cols[k], bx + 14 + sw * 0.8, by + 4, 4, 4);
      used++;
    }
    // Ánh đèn vườn ban đêm (u=1.02, v=0.12)
    if(night && used < lim){
      const lx = 2740 + 450 * 1.02 + dx, ly = 96 + 250 * 0.12 + dy;
      if(lx > vb.x0 - 30 && lx < vb.x1 + 30 && ly > vb.y0 - 30 && ly < vb.y1 + 30){
        g.globalAlpha = 0.25 + 0.1 * sin(t * (TAU / T2));
        rect(g, BANG[38], lx - 10, ly - 10, 20, 20);
        g.globalAlpha = 1;
        used++;
      }
    }
    // Cánh hoa bay chậm
    if(!dong && q >= 2 && used < lim){
      const ph = (t / T3) % 1;
      const px = 2780 + ph * 340 + dx, py = 120 + sin(ph * TAU * 2) * 26 + 80 + dy;
      if(px > vb.x0 && px < vb.x1 && py > vb.y0 && py < vb.y1){
        g.globalAlpha = 0.618 * sin(ph * Math.PI);
        rect(g, BANG[29], px, py, 3, 2);
        g.globalAlpha = 1;
        used++;
      }
    }
    addN(used);
  }});

  // 5. Khu picnic (picnic) — khói bếp BBQ nhẹ, đuôi diều bay, đom đóm/lá cỏ
  V95.khu.push({ id: 'picnic', ve(g, t, q, vb){
    if(q <= 0) return;
    const z = getZ('picnic', vb); if(!z) return;
    const lim = capFor(t, q, 8); if(lim <= 0) return;
    const dx = z.d[0], dy = z.d[1], wd = getWd(), night = isN();
    let used = 0;
    // Khói bếp BBQ (u=0.98, v=0.67 trên R.picnic 3220,380,270,170)
    const gx = 3220 + 270 * 0.98 + dx, gy = 380 + 170 * 0.67 + dy;
    if(gx > vb.x0 - 30 && gx < vb.x1 + 30 && gy > vb.y0 - 40 && gy < vb.y1 + 20){
      for(let i = 0; i < (q >= 2 ? 3 : 2) && used < lim; i++){
        const ph = (t / T2 + i * 0.333) % 1;
        const sx = gx + sin(ph * TAU + i) * (2 + wd * 4) + wd * ph * 10;
        const sy = gy - 8 - ph * 26;
        g.globalAlpha = 0.42 * (1 - ph);
        rect(g, BANG[19], sx - 2, sy, 4 + fl(ph * 4), 3);
        g.globalAlpha = 1;
        used++;
      }
    }
    // Đuôi diều phất phơ (u=0.58, v=0.06)
    const kx = 3220 + 270 * 0.58 + dx, ky = 380 + 170 * 0.06 + dy;
    if(used < lim && kx > vb.x0 - 30 && kx < vb.x1 + 30 && ky > vb.y0 - 30 && ky < vb.y1 + 30){
      for(let i = 0; i < 3; i++){
        const sw = sin(t * (TAU / T1) - i * 0.9) * (2 + wd * 3);
        rect(g, i % 2 ? BANG[27] : BANG[28], kx + i * 4 + sw, ky + 6 + i * 4, 3, 2);
      }
      used++;
    }
    // Đèn lều ấm buổi tối
    if(night && used < lim){
      const lx = 3220 + 270 * 0.88 + dx, ly = 380 + 170 * 0.07 + dy;
      if(lx > vb.x0 - 30 && lx < vb.x1 + 30 && ly > vb.y0 - 30 && ly < vb.y1 + 30){
        g.globalAlpha = 0.25 + 0.1 * sin(t * (TAU / T2));
        rect(g, BANG[38], lx - 10, ly - 4, 20, 14);
        g.globalAlpha = 1;
        used++;
      }
    }
    addN(used);
  }});

  // 6. Đầm sen (lotus) — hoa sen rung rinh, vòng gợn nước quanh thuyền thúng, chuồn chuồn bay êm
  V95.khu.push({ id: 'lotus', ve(g, t, q, vb){
    if(q <= 0) return;
    const z = getZ('lotus', vb); if(!z) return;
    const lim = capFor(t, q, 10); if(lim <= 0) return;
    const dx = z.d[0], dy = z.d[1], wd = getWd(), dong = isD();
    // LOTUS: cx=4540, cy=325, rx=150, ry=100
    const cx = 4540 + dx, cy = 325 + dy;
    let used = 0;
    // Bông sen hồng & nhị vàng bồng bềnh (không vẽ mùa đông)
    if(!dong){
      const blooms = [[-56, -24], [42, -32], [-24, 18], [58, 16], [10, -48]];
      for(let i = 0; i < blooms.length && used < lim; i++){
        const bx = cx + blooms[i][0] + sin(t * (TAU / T2) + i * 1.4) * (1 + wd);
        const by = cy + blooms[i][1] + cos(t * (TAU / T3) + i) * 0.8;
        if(bx < vb.x0 || bx > vb.x1 || by < vb.y0 || by > vb.y1) continue;
        rect(g, BANG[29], bx - 3, by - 3, 6, 4);
        rect(g, i % 2 ? BANG[20] : BANG[34], bx - 2, by - 4, 4, 2);
        rect(g, BANG[38], bx - 1, by - 2, 2, 2);
        used++;
      }
    }
    // Gợn sóng nhẹ quanh thuyền thúng (u=0.43, v=0.618 trong R.lotus 4360,200,360,250)
    const tx = 4360 + 360 * 0.43 + dx, ty = 200 + 250 * 0.618 + dy;
    if(tx > vb.x0 - 40 && tx < vb.x1 + 40 && ty > vb.y0 - 30 && ty < vb.y1 + 30){
      for(let i = 0; i < 2 && used < lim; i++){
        const ph = (t / T2 + i * 0.5) % 1;
        g.globalAlpha = 0.382 * (1 - ph);
        rect(g, BANG[24], tx - 10 - ph * 10, ty + 4 + ph * 3, 20 + ph * 20, 1);
        g.globalAlpha = 1;
        used++;
      }
    }
    // Chuồn chuồn nhỏ lượn quanh lau sậy
    if(!dong && q >= 2){
      for(let i = 0; i < 2 && used < lim; i++){
        const dfx = cx + cos(t * (TAU / T3) * (i ? -1 : 1) + i * 2) * (68 + i * 26);
        const dfy = cy + sin(t * (TAU / T2) + i * 1.7) * (26 + i * 16);
        if(dfx < vb.x0 || dfx > vb.x1 || dfy < vb.y0 || dfy > vb.y1) continue;
        rect(g, i ? BANG[36] : BANG[28], dfx, dfy, 3, 1);
        g.globalAlpha = 0.618;
        rect(g, BANG[20], dfx, dfy - 2, 2, 4);
        g.globalAlpha = 1;
        used++;
      }
    }
    addN(used);
  }});

  // 7. Hồ cá Koi & cắm trại (lake) — đàn cá Koi bơi lượn quanh cầu gỗ, lửa trại bập bùng nhẹ, ánh đình
  V95.khu.push({ id: 'lake', ve(g, t, q, vb){
    if(q <= 0) return;
    const z = getZ('lake', vb); if(!z) return;
    const lim = capFor(t, q, 12); if(lim <= 0) return;
    const dx = z.d[0], dy = z.d[1], night = isN(), dong = isD(), wd = getWd();
    // LAKE: cx=3930, cy=330, rx=300, ry=150
    const cx = 3930 + dx, cy = 330 + dy;
    let used = 0;
    // 5 cá Koi bơi thành vòng cung ở nửa trên và nửa dưới hồ (tránh cầu giữa y = cy ± 14)
    if(!dong){
      const kois = [
        [28, -90, -56, 1.0],
        [27,  80, -68, -0.8],
        [20, -130, 62, 0.9],
        [28,  50,  76, -1.1],
        [26,  140, -44, 0.7]
      ];
      const nKoi = q >= 2 ? kois.length : 3;
      for(let i = 0; i < nKoi && used < lim; i++){
        const [ci, ox, oy, sp] = kois[i];
        const a = t * (TAU / (T3 * 2.2)) * sp + i * 1.4;
        const kx = cx + ox + cos(a) * 56, ky = cy + oy + sin(a) * 20;
        if(kx < vb.x0 || kx > vb.x1 || ky < vb.y0 || ky > vb.y1) continue;
        const dir = -sin(a) * sp >= 0 ? 1 : -1;
        g.globalAlpha = 0.78;
        rect(g, BANG[ci], kx - 3, ky - 1, 6, 3);
        rect(g, BANG[20], kx + dir, ky - 1, 2, 2);
        rect(g, BANG[ci], kx - dir * 5, ky + (sin(t * 6 + i) > 0 ? -1 : 0), 2, 2);
        g.globalAlpha = 0.35;
        rect(g, BANG[24], kx - dir * 8, ky, 3, 1);
        g.globalAlpha = 1;
        used++;
      }
    }
    // 2 đống lửa trại (u=0.84, v=0.23 & u=0.75, v=0.85 trong R.lake 3520,96,820,470)
    const fires = [[3520 + 820 * 0.84, 96 + 470 * 0.23], [3520 + 820 * 0.75, 96 + 470 * 0.85]];
    for(let i = 0; i < fires.length && used < lim; i++){
      const fx = fires[i][0] + dx, fy = fires[i][1] + dy;
      if(fx < vb.x0 - 30 || fx > vb.x1 + 30 || fy < vb.y0 - 40 || fy > vb.y1 + 20) continue;
      const flk = sin(t * (TAU / T1) + i * 2) * 1.5;
      if(night){
        g.globalAlpha = 0.22 + 0.08 * sin(t * (TAU / T2) + i);
        rect(g, BANG[38], fx - 13, fy - 10, 26, 20);
      }
      g.globalAlpha = 0.85;
      rect(g, BANG[26], fx - 3, fy - 5 - flk * 0.5, 6, 6);
      rect(g, BANG[38], fx - 2, fy - 7 - flk, 4, 4);
      // Tàn lửa bay chậm
      const ep = (t / T2 + i * 0.45) % 1;
      g.globalAlpha = 0.618 * (1 - ep);
      rect(g, BANG[27], fx + sin(ep * TAU) * 4 + wd * 4, fy - 10 - ep * 20, 2, 2);
      g.globalAlpha = 1;
      used++;
    }
    addN(used);
  }});

  // 8. Hồ câu thư giãn (pond) — cá bơi nhẹ, bọt khí nổi, sậy ven bờ đung đưa
  V95.khu.push({ id: 'pond', ve(g, t, q, vb){
    if(q <= 0) return;
    const z = getZ('pond', vb); if(!z) return;
    const lim = capFor(t, q, 10); if(lim <= 0) return;
    const dx = z.d[0], dy = z.d[1], wd = getWd(), dong = isD();
    // POND: cx=1300, cy=-290, rx=210, ry=120
    const cx = 1300 + dx, cy = -290 + dy;
    let used = 0;
    // 3 cá hồ bơi chậm & vòng bọt nước
    if(!dong){
      for(let i = 0; i < (q >= 2 ? 3 : 2) && used < lim; i++){
        const a = t * (TAU / (T3 * 2.6)) * (i % 2 ? -1 : 1) + i * 2.1;
        const fx = cx + cos(a) * (70 + i * 36), fy = cy + sin(a) * (32 + i * 18);
        if(fx < vb.x0 || fx > vb.x1 || fy < vb.y0 || fy > vb.y1) continue;
        g.globalAlpha = 0.65;
        rect(g, i === 1 ? BANG[27] : BANG[17], fx - 3, fy - 1, 6, 2);
        const bp = (t / T2 + i * 0.31) % 1;
        g.globalAlpha = 0.45 * (1 - bp);
        rect(g, BANG[20], fx - 2 - bp * 4, fy - 3, 4 + bp * 8, 1);
        g.globalAlpha = 1;
        used++;
      }
    }
    // Bụi lau ven bờ tây & đông hồ
    const reeds = [[-196, -16], [-188, 22], [190, -20], [194, 18]];
    for(let i = 0; i < reeds.length && used < lim; i++){
      const rx = cx + reeds[i][0], ry = cy + reeds[i][1];
      if(rx < vb.x0 - 16 || rx > vb.x1 + 16 || ry < vb.y0 - 20 || ry > vb.y1 + 20) continue;
      const sw = sin(t * (TAU / T2) + i * 1.1) * (1.2 + wd * 2.2);
      rect(g, dong ? BANG[18] : BANG[2], rx + sw * 0.5, ry - 10, 2, 10);
      rect(g, BANG[8], rx - 1 + sw, ry - 13, 3, 4);
      used++;
    }
    addN(used);
  }});

  // 9. Vườn bách thảo & đài thiên văn (botanic) — gương mặt trời lấp lánh dịu, hoa viền rung gió, đèn vòm đêm
  V95.khu.push({ id: 'botanic', ve(g, t, q, vb){
    if(q <= 0) return;
    const z = getZ('botanic', vb); if(!z) return;
    const lim = capFor(t, q, 10); if(lim <= 0) return;
    const dx = z.d[0], dy = z.d[1], wd = getWd(), night = isN(), dong = isD();
    // R.botanic: x=9640, y=-530, w=720, h=500
    const X = 9640 + dx, Y = -530 + dy;
    let used = 0;
    // 6 gương mặt trời dưới Tháp Mặt Trời (so.x=X+620, so.y=Y+150)
    const soX = X + 620, soY = Y + 150;
    for(let k = 0; k < 6 && used < lim; k += (q >= 2 ? 1 : 2)){
      const mx = soX - 70 + (k % 3) * 70, my = soY + 70 + fl(k / 3) * 28;
      if(mx < vb.x0 - 20 || mx > vb.x1 + 20 || my < vb.y0 - 20 || my > vb.y1 + 20) continue;
      const gl = 0.25 + 0.45 * (0.5 + 0.5 * sin(t * (TAU / T2) + k * 1.1));
      g.globalAlpha = gl;
      rect(g, night ? BANG[24] : BANG[38], mx - 6, my - 6, 6, 3);
      g.globalAlpha = 1;
      used++;
    }
    // Hoa rìa phía nam vườn bách thảo đung đưa
    if(!dong){
      for(let k = 0; k < 4 && used < lim; k++){
        const fx = X + 90 + k * 180, fy = Y + 482;
        if(fx < vb.x0 - 20 || fx > vb.x1 + 20 || fy < vb.y0 - 20 || fy > vb.y1 + 20) continue;
        const sw = sin(t * (TAU / T2) + k) * (1.2 + wd * 2);
        rect(g, [BANG[29], BANG[27], BANG[20], BANG[30]][k], fx + 2 + sw, fy - 8, 4, 4);
        used++;
      }
    }
    // Ánh sao dịu trên mái cung thiên văn (X+590, Y+360) vào ban đêm
    if(night && used < lim){
      const dmX = X + 590, dmY = Y + 320;
      if(dmX > vb.x0 - 60 && dmX < vb.x1 + 60 && dmY > vb.y0 - 60 && dmY < vb.y1 + 60){
        g.globalAlpha = 0.3 + 0.35 * sin(t * (TAU / T2));
        rect(g, BANG[38], dmX - 18, dmY - 10, 2, 2);
        rect(g, BANG[38], dmX + 14, dmY - 16, 2, 2);
        g.globalAlpha = 1;
        used++;
      }
    }
    addN(used);
  }});

  // 10. Phố nhà Đà Lạt (dalat) — khói ống khói êm dịu, đèn cửa sổ ấm ban đêm, hoa ban công rung gió
  V95.khu.push({ id: 'dalat', ve(g, t, q, vb){
    if(q <= 0) return;
    const z = getZ('dalat', vb); if(!z) return;
    const lim = capFor(t, q, 12); if(lim <= 0) return;
    const dx = z.d[0], dy = z.d[1], wd = getWd(), night = isN(), dong = isD();
    const list = (typeof DALAT !== 'undefined' && Array.isArray(DALAT)) ? DALAT : [];
    let used = 0;
    for(let i = 0; i < list.length && used < lim; i++){
      const d = list[i];
      if(d.x < z.e.x0 || d.x + d.w > z.e.x1) continue;
      const hx = d.x + dx, hy = d.y + dy;
      if(hx + d.w < vb.x0 - 20 || hx > vb.x1 + 20 || hy + d.h < vb.y0 - 40 || hy > vb.y1 + 20) continue;
      // Khói ống khói bay chậm
      if(d.chim){
        const cx = hx + d.w * 0.76 + 2, cy = hy - 4;
        const puffs = q >= 2 ? 2 : 1;
        for(let p = 0; p < puffs && used < lim; p++){
          const ph = (t / T3 + p * 0.5 + i * 0.21) % 1;
          g.globalAlpha = 0.45 * (1 - ph);
          rect(g, BANG[19], cx + sin(ph * TAU + i) * 3 + wd * ph * 14, cy - ph * 26, 4 + fl(ph * 4), 3);
          g.globalAlpha = 1;
          used++;
        }
      }
      // Đèn cửa sổ ấm ban đêm
      if(night && used < lim){
        g.globalAlpha = 0.382 + 0.08 * sin(t * (TAU / T2) + i);
        rect(g, BANG[38], hx + 8, hy + d.h * 0.5, 10, 12);
        rect(g, BANG[38], hx + d.w - 18, hy + d.h * 0.5, 10, 12);
        g.globalAlpha = 1;
        used++;
      } else if(!dong && q >= 2 && used < lim && (i % 2 === 0)){
        // Hoa bệ cửa sổ rung nhẹ ban ngày
        const sw = sin(t * (TAU / T2) + i) * (1 + wd * 1.8);
        rect(g, BANG[i % 4 === 0 ? 29 : 27], hx + 8 + sw, hy + d.h * 0.5 + 10, 4, 3);
        used++;
      }
    }
    addN(used);
  }});

  // Nâng thêm nhân vật cực nhẹ khi q=2 trong 10 khu thiên nhiên (không sửa v95a)
  if(typeof drawBody === 'function'){
    const NAT = new Set(['field','flowerfield','farm','garden','picnic','lotus','lake','pond','botanic','dalat']);
    const body1 = drawBody;
    drawBody = function(a, swim){
      body1.apply(this, arguments);
      if(!V95.on || V95.q < 2 || swim || !a || a.lion || !NAT.has(a._z)) return;
      const by = (a.moving && (fl(a.walk * 1.5) % 6 === 1 || fl(a.walk * 1.5) % 6 === 4)) ? -1 : 0;
      if(a._z === 'flowerfield' || a._z === 'garden' || a._z === 'lotus'){
        rect(ctx, BANG[29], a.dir > 0 ? -5 : 3, -33 + by, 3, 2);
        rect(ctx, BANG[38], a.dir > 0 ? -4 : 4, -32 + by, 1, 1);
      } else if(a._z === 'farm' || a._z === 'picnic'){
        rect(ctx, BANG[3], 0, -35 + by, 2, 2);
        rect(ctx, BANG[4], 1, -36 + by, 2, 1);
      }
    };
  }
})();
