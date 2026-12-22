// v95m · SỐNG ĐỘNG NHÓM VĂN HÓA - PHỐ (giantchess, rubikpark, art, houses, library, zen, shopst, plaza, pstreet, harbor).
// Nạp NGAY SAU v95a-song.js trong index.html. Tắt theo V95.on (?nov95).
// Quy tắc: chỉ vẽ khi khu nằm trong vb; q=0 không vẽ gì; tổng mục/khung ≤ V95.cap.khu (40);
// không shadowBlur/filter; bảng 40 màu V90.BANG; số đo & chu kỳ φ (1.618s, 2.618s, 4.236s, 6.854s); chill, không chớp >3Hz.
const V95M = {
  on: typeof V95 === 'object' && V95.on === true,
  zones: ['giantchess', 'rubikpark', 'art', 'houses', 'library', 'zen', 'shopst', 'plaza', 'pstreet', 'harbor'],
  stat: { drawn: 0, zones: 0 }
};
try { window.V95M = V95M; } catch (e) {}

(function () {
  if (!V95M.on || !Array.isArray(V95.khu)) return;

  const TAU = Math.PI * 2;
  const PHI = V95.PHI || 1.61803;
  const T1 = PHI;             // 1.618s
  const T2 = PHI * PHI;       // 2.618s
  const T3 = T2 * PHI;        // 4.236s
  const T4 = T3 * PHI;        // 6.854s
  const sin = Math.sin, cos = Math.cos, rd = Math.round, fl = Math.floor;

  // Bảng 40 màu V90.BANG
  const C = (i, d) => (typeof V90 === 'object' && V90.BANG && V90.BANG[i]) ? V90.BANG[i] : d;
  const PAL = {
    ink: C(0, '#1f2433'),
    gD: C(1, '#2c5e3b'), gM: C(2, '#3e8045'), gL: C(3, '#5aa24d'), gB: C(4, '#7fc25c'), gS: C(5, '#b4e07a'),
    woodD: C(8, '#5a3b2e'), woodM: C(9, '#84553a'), wood: C(10, '#b07a4c'), woodL: C(11, '#d3a46a'),
    sand: C(12, '#e6c98a'), cream: C(13, '#f2dfac'), ivory: C(14, '#fbf1d3'),
    stD: C(15, '#4a5066'), stM: C(16, '#6e7690'), stL: C(17, '#9aa2b8'), stH: C(18, '#c8cedd'), stW: C(19, '#e4ecf4'), white: C(20, '#ffffff'),
    blueD: C(21, '#1f4f8f'), blueM: C(22, '#2f74c0'), blueL: C(23, '#4aa3e0'), sky: C(24, '#8fd3f4'),
    sunD: C(25, '#c75b2c'), sunM: C(26, '#e8913a'), gold: C(27, '#f4c04e'),
    red: C(28, '#d8483e'), pink: C(29, '#ff9fc0'), purp: C(30, '#8b5fc0'), plum: C(31, '#6b2f4a'),
    redD: C(32, '#a3312f'), brick: C(33, '#a8553a'), rose: C(34, '#d9628f'), purpD: C(35, '#5b3d8f'),
    jade: C(36, '#3fb5a8'), jadeD: C(37, '#23806f'), warm: C(38, '#ffe58a'), peach: C(39, '#f6c9a0')
  };

  const hash = (a, b) => {
    let h = (a * 374761393 + b * 668265263) >>> 0;
    h = ((h ^ (h >>> 13)) * 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const isNightNow = () => { try { return typeof isNight === 'function' ? isNight() : false; } catch (e) { return false; } };
  const getWind = () => {
    try { return (typeof WEATHERS === 'object' && typeof weather === 'string' && WEATHERS[weather]) ? WEATHERS[weather].wind : 0.2; }
    catch (e) { return 0.2; }
  };
  const getSeason = () => (typeof season === 'string' ? season : 'ha');

  let frameT = -1, frameUsed = 0;
  function syncFrame(t) {
    if (t !== frameT) {
      frameT = t;
      frameUsed = 0;
      V95M.stat.drawn = 0;
      V95M.stat.zones = 0;
    }
  }
  function take(want, q) {
    const cap = Math.min((V95.cap && V95.cap.khu) || 40, q >= 2 ? 40 : 20);
    const left = cap - frameUsed;
    if (left <= 0) return 0;
    const n = want < left ? want : left;
    frameUsed += n;
    V95M.stat.drawn = frameUsed;
    return n;
  }

  function px(g, col, x, y, w, h) {
    g.fillStyle = col;
    g.fillRect(rd(x), rd(y), w, h);
  }

  function zoneBox(id) {
    const hz = (typeof V94H === 'object' && V94H.ready && V94H.zones) ? V94H.zones[id] : null;
    const vz = (typeof V46 === 'object' && V46.ZI) ? V46.ZI[id] : null;
    if (!hz && !vz) return null;
    const n = vz ? vz.n : hz.kh;
    const nr = (vz && vz.nr) ? vz.nr : n;
    const x0 = hz ? hz.bx0 : n.x0 - 40;
    const y0 = hz ? hz.by0 : n.y0 - 40;
    const x1 = hz ? hz.bx1 : n.x1 + 40;
    const y1 = hz ? hz.by1 : n.y1 + 40;
    return { id, hz, vz, n, nr, x0, y0, x1, y1, cx: (nr.x0 + nr.x1) / 2, cy: (nr.y0 + nr.y1) / 2, w: nr.x1 - nr.x0, h: nr.y1 - nr.y0 };
  }

  function inVB(x, y, vb, pad) {
    const p = pad || 16;
    return x >= vb.x0 - p && x <= vb.x1 + p && y >= vb.y0 - p && y <= vb.y1 + p;
  }

  // ---- các chi tiết pixel chill tái sử dụng (0 cấp phát) ----
  function drawPennant(g, x, y, col, trim, t, wind, seed) {
    const sw = sin(t * (TAU / T1) + seed) * (1.2 + wind * 2.0);
    px(g, PAL.woodD, x, y - 10, 1, 10);
    px(g, PAL.gold, x, y - 11, 1, 1);
    px(g, col, x + 1, y - 10 + sw * 0.4, 4, 3);
    px(g, trim, x + 5, y - 9 + sw * 0.8, 3, 2);
  }

  function drawBird(g, x, y, col, wingCol, t, seed) {
    const ph = ((t / T3) + seed) % 1;
    const peck = ph > 0.78 && ph < 0.88 ? 1 : 0;
    const flap = ph > 0.35 && ph < 0.44 ? -2 : 0;
    px(g, PAL.stD, x - 2, y, 4, 1);
    px(g, col, x - 3, y - 3, 6, 3);
    px(g, wingCol, x - 2, y - 4 + flap, 3, 2);
    px(g, col, x + 2, y - 5 + peck, 2, 2);
    px(g, PAL.gold, x + 4, y - 4 + peck, 1, 1);
  }

  function drawSmoke(g, x, y, t, wind, seed, count) {
    for (let i = 0; i < count; i++) {
      const ph = ((t / T3) + seed + i / count) % 1;
      const dx = ph * (6 + wind * 14) + sin(ph * TAU + seed + i) * 2.5;
      const dy = -ph * 26;
      const s = ph < 0.4 ? 3 : ph < 0.75 ? 4 : 5;
      g.globalAlpha = 0.42 * (1 - ph);
      px(g, ph < 0.5 ? PAL.stW : PAL.stH, x + dx, y + dy, s, s - 1);
    }
    g.globalAlpha = 1;
  }

  function drawWarmHalo(g, x, y, t, seed, col) {
    const a = 0.18 + 0.08 * sin(t * (TAU / T2) + seed);
    g.globalAlpha = a;
    px(g, col || PAL.warm, x - 2, y - 2, 4, 4);
    px(g, PAL.gold, x - 5, y - 1, 10, 2);
    px(g, PAL.gold, x - 1, y - 5, 2, 10);
    g.globalAlpha = a * 0.618;
    px(g, PAL.warm, x - 7, y - 3, 2, 2);
    px(g, PAL.warm, x + 5, y - 3, 2, 2);
    px(g, PAL.warm, x - 7, y + 1, 2, 2);
    px(g, PAL.warm, x + 5, y + 1, 2, 2);
    g.globalAlpha = 1;
  }

  function drawPetal(g, x0, y0, spanW, spanH, t, wind, seed, col) {
    const ph = ((t / T4) + seed) % 1;
    const x = x0 + ((ph * spanW + sin(ph * TAU * 2 + seed * 7) * 10 + wind * ph * 26) % spanW);
    const y = y0 + ph * spanH;
    g.globalAlpha = 0.72 * sin(ph * Math.PI);
    px(g, col, x, y, 2, 2);
    g.globalAlpha = 1;
  }

  function drawWaterGlint(g, x, y, t, seed, w) {
    const ph = ((t / T2) + seed) % 1;
    if (ph < 0.5) {
      g.globalAlpha = 0.45 * (1 - ph * 2);
      px(g, PAL.sky, x - w / 2, y, w, 1);
      px(g, PAL.white, x - w / 4, y + 2, Math.max(2, w / 2), 1);
    } else if (ph < 0.65) {
      g.globalAlpha = 0.85;
      px(g, PAL.white, x, y, 2, 2);
    }
    g.globalAlpha = 1;
  }

  function drawCurtain(g, x, y, w, h, col, trim, t, wind, seed) {
    const sw = sin(t * (TAU / T1) + seed) * (1 + wind * 2);
    g.globalAlpha = 0.88;
    px(g, col, x + sw * 0.3, y, w, h);
    px(g, trim, x + sw * 0.6, y + h - 2, w, 2);
    g.globalAlpha = 1;
  }

  // ---- 10 khu vực văn hóa - phố ----
  const HANDLERS = {
    giantchess(g, z, t, q, vb, wind, night) {
      const hz = z.hz;
      let pts = 0;
      // Chim bồ câu đậu trên tháp/obelisk góc bàn cờ
      if (hz && hz.obelisks.length) {
        const n = take(Math.min(4, hz.obelisks.length), q);
        for (let i = 0; i < n; i++) {
          const o = hz.obelisks[i];
          if (!inVB(o.x, o.y, vb)) continue;
          drawBird(g, o.x + 8, o.y - 7, PAL.stW, PAL.stH, t, i * 0.27);
          pts++;
        }
      }
      // Cờ hiệu trên công trình phụ
      if (hz && hz.pavs.length) {
        const n = take(Math.min(4, hz.pavs.length), q);
        for (let i = 0; i < n; i++) {
          const p = hz.pavs[i];
          if (!inVB(p.x + p.w / 2, p.y, vb)) continue;
          drawPennant(g, p.x + fl(p.w * 0.42), p.y - 4, i & 1 ? PAL.blueM : PAL.ivory, PAL.gold, t, wind, i * 1.1);
          pts++;
        }
      }
      // Ánh lấp lánh nhẹ lướt qua ô bàn cờ (đá cẩm thạch)
      const nGlint = take(q >= 2 ? 4 : 2, q);
      for (let i = 0; i < nGlint; i++) {
        const gx = z.nr.x0 + z.w * (0.3 + ((i * 0.19) % 0.6));
        const gy = z.nr.y0 + z.h * (0.18 + ((i * 0.23) % 0.68));
        if (!inVB(gx, gy, vb)) continue;
        const ph = ((t / T3) + i * 0.25) % 1;
        if (ph < 0.28) {
          g.globalAlpha = 0.5 * sin((ph / 0.28) * Math.PI);
          px(g, night ? PAL.sky : PAL.white, gx, gy, 3, 1);
          px(g, night ? PAL.sky : PAL.white, gx + 1, gy - 1, 1, 3);
          g.globalAlpha = 1;
        }
      }
      if (night && hz && hz.lamps.length) {
        const nl = take(Math.min(4, hz.lamps.length), q);
        for (let i = 0; i < nl; i++) {
          const l = hz.lamps[i];
          if (inVB(l.x, l.y, vb)) drawWarmHalo(g, l.x, l.y, t, i * 0.9, PAL.warm);
        }
      }
      return pts;
    },

    rubikpark(g, z, t, q, vb, wind, night) {
      // Đài phun nước thật nằm ở vùng Tây-Nam sân gạch (u=.33, v=.80)
      const fx = z.nr.x0 + z.w * 0.33, fy = z.nr.y0 + z.h * 0.80 - 14;
      if (inVB(fx, fy, vb, 36)) {
        const nd = take(q >= 2 ? 6 : 3, q);
        for (let i = 0; i < nd; i++) {
          const ph = ((t / T1) + i / nd) % 1;
          const dir = (i & 1) ? 1 : -1;
          const dx = dir * ph * (9 + (i % 3) * 3);
          const dy = -sin(ph * Math.PI) * 18 + ph * 4;
          g.globalAlpha = 0.85 - ph * 0.4;
          px(g, ph < 0.5 ? PAL.white : PAL.sky, fx + dx, fy + dy, 2, 2);
        }
        g.globalAlpha = 1;
      }
      // Tia sáng màu Rubik xoay nhẹ quanh tượng đài trung tâm (u=.50, v=.46)
      const mx = z.nr.x0 + z.w * 0.50, my = z.nr.y0 + z.h * 0.46 - 18;
      if (inVB(mx, my, vb, 48)) {
        const cols = [PAL.red, PAL.blueL, PAL.gold, PAL.gL, PAL.white, PAL.sunM];
        const ns = take(q >= 2 ? 6 : 3, q);
        for (let i = 0; i < ns; i++) {
          const a = t * (TAU / T4) + i * (TAU / ns);
          const rx = mx + cos(a) * 26;
          const ry = my + sin(a) * 10 - 6 * sin(t * (TAU / T2) + i);
          g.globalAlpha = 0.72;
          px(g, cols[i % cols.length], rx, ry, 2, 2);
        }
        g.globalAlpha = 1;
      }
      // Bồ câu nhặt hạt ở khu Nam sân gạch
      const bx = z.nr.x0 + z.w * 0.45, by = z.nr.y0 + z.h * 0.88;
      if (inVB(bx, by, vb, 32)) {
        const nb = take(2, q);
        for (let i = 0; i < nb; i++) drawBird(g, bx + i * 14 - 7, by + (i & 1 ? -4 : 2), PAL.stW, PAL.stL, t, i * 0.41);
      }
    },

    art(g, z, t, q, vb, wind, night) {
      // Suối nhỏ lấp lánh chạy chéo góc họa sĩ (từ phải sang dưới)
      const ns = take(q >= 2 ? 5 : 3, q);
      for (let i = 0; i < ns; i++) {
        const u = 0.68 + 0.14 * sin(i * 1.4);
        const v = 0.24 + i * 0.16;
        const sx = z.nr.x0 + z.w * u, sy = z.nr.y0 + z.h * v;
        if (inVB(sx, sy, vb)) drawWaterGlint(g, sx, sy, t, i * 0.21, 6);
      }
      // Cánh hoa / lá màu bay nhẹ trên đồng cỏ họa sĩ
      const mu = getSeason();
      const petCols = mu === 'xuan' ? [PAL.pink, PAL.white] : mu === 'thu' ? [PAL.gold, PAL.sunM] : [PAL.pink, PAL.warm, PAL.sky];
      const np = take(q >= 2 ? 5 : 2, q);
      for (let i = 0; i < np; i++) {
        drawPetal(g, z.nr.x0 + 16, z.nr.y0 + 16, Math.max(80, z.w - 32), Math.max(80, z.h - 32), t, wind, i * 0.19, petCols[i % petCols.length]);
      }
      // Rèm vải dù che / atelier rung nhẹ theo gió
      if (z.hz && z.hz.pavs.length) {
        const nc = take(Math.min(3, z.hz.pavs.length), q);
        for (let i = 0; i < nc; i++) {
          const p = z.hz.pavs[i];
          if (inVB(p.x, p.y + p.h, vb)) drawCurtain(g, p.x + 8, p.y + fl(p.h * 0.48), 10, 6, PAL.rose, PAL.gold, t, wind, i * 1.3);
        }
      }
    },

    houses(g, z, t, q, vb, wind, night) {
      // Hồ bơi nhỏ lấp lánh ở khu nhà học sinh (u=.46, v=.30)
      const nw = take(q >= 2 ? 3 : 2, q);
      for (let i = 0; i < nw; i++) {
        const wx = z.nr.x0 + z.w * (0.41 + i * 0.05), wy = z.nr.y0 + z.h * (0.28 + (i & 1) * 0.04);
        if (inVB(wx, wy, vb)) drawWaterGlint(g, wx, wy, t, i * 0.31, 8);
      }
      // Khói ống khói bay êm từ mái nhà học sinh và công trình v94h
      const roofs = [[z.nr.x0 + z.w * 0.31, z.nr.y0 + z.h * 0.14], [z.nr.x0 + z.w * 0.56, z.nr.y0 + z.h * 0.53]];
      if (z.hz && z.hz.pavs.length) {
        for (let i = 0; i < z.hz.pavs.length && roofs.length < 4; i++) {
          const p = z.hz.pavs[i];
          roofs.push([p.x + p.w - 14, p.y - 2]);
        }
      }
      const nr = take(Math.min(roofs.length, q >= 2 ? 4 : 2), q);
      for (let i = 0; i < nr; i++) {
        const [rx, ry] = roofs[i];
        if (inVB(rx, ry, vb, 36)) drawSmoke(g, rx, ry, t, wind, i * 0.31, q >= 2 ? 3 : 2);
      }
      // Đèn hiên ấm ban đêm / chim sẻ ban ngày
      if (night) {
        const nl = take(q >= 2 ? 4 : 2, q);
        for (let i = 0; i < nl; i++) {
          const lx = z.nr.x0 + z.w * (0.28 + i * 0.16), ly = z.nr.y0 + z.h * (0.22 + (i & 1) * 0.34);
          if (inVB(lx, ly, vb)) drawWarmHalo(g, lx, ly, t, i * 0.7, PAL.warm);
        }
      } else {
        const nb = take(2, q);
        for (let i = 0; i < nb; i++) {
          const bx = z.nr.x0 + z.w * (0.25 + i * 0.5), by = z.nr.y0 + z.h * 0.85;
          if (inVB(bx, by, vb)) drawBird(g, bx, by, PAL.peach, PAL.wood, t, i * 0.5);
        }
      }
    },

    library(g, z, t, q, vb, wind, night) {
      const hz = z.hz;
      // Cờ hoàng gia phấp phới trên các mái vòm/tháp kiến trúc v94h
      if (hz && hz.pavs.length) {
        const nf = take(Math.min(4, hz.pavs.length), q);
        for (let i = 0; i < nf; i++) {
          const p = hz.pavs[i];
          if (inVB(p.x + p.w / 2, p.y, vb)) drawPennant(g, p.x + fl(p.w * 0.5), p.y - 5, PAL.blueM, PAL.gold, t, wind, i * 0.8);
        }
      }
      // Lá vàng / bụi tri thức rơi chậm trước hàng cột thư viện
      const nl = take(q >= 2 ? 5 : 2, q);
      for (let i = 0; i < nl; i++) {
        drawPetal(g, z.x0 + 30, z.y0 + 30, Math.max(120, (z.x1 - z.x0) - 60), Math.max(120, (z.y1 - z.y0) - 60), t, wind, i * 0.23, i & 1 ? PAL.warm : PAL.cream);
      }
      // Đèn lồng ấm quanh bệ thư viện khi tối
      if (night && hz && hz.lamps.length) {
        const nL = take(Math.min(4, hz.lamps.length), q);
        for (let i = 0; i < nL; i++) {
          const l = hz.lamps[i];
          if (inVB(l.x, l.y, vb)) drawWarmHalo(g, l.x, l.y, t, i * 0.6, PAL.warm);
        }
      }
    },

    zen(g, z, t, q, vb, wind, night) {
      // Lá cây bồ đề rơi chậm bên chùa Tĩnh Tâm (cx=nr.x0+320, tree=nr.x0+470, y0+120)
      const tx = z.nr.x0 + Math.min(z.w - 30, 470), ty = z.nr.y0 + 90;
      const mu = getSeason();
      const leafCol = mu === 'xuan' ? PAL.pink : mu === 'thu' ? PAL.gold : PAL.gS;
      const nl = take(q >= 2 ? 4 : 2, q);
      for (let i = 0; i < nl; i++) {
        drawPetal(g, tx - 32, ty - 26, 68, 84, t, wind, i * 0.25, leafCol);
      }
      // Hồ cá koi thật ở góc Đông-Nam vườn thiền (u=.72, v=.84)
      const kx = z.nr.x0 + z.w * 0.72, ky = z.nr.y0 + z.h * 0.84;
      if (inVB(kx, ky, vb, 48)) {
        const nk = take(q >= 2 ? 4 : 2, q);
        // Gợn nước nhẹ trong hồ sen
        const rp = ((t / T2) % 1);
        g.globalAlpha = 0.38 * (1 - rp);
        px(g, PAL.sky, kx - 6 - rp * 10, ky - 2, 12 + rp * 20, 1);
        px(g, PAL.sky, kx - 4 - rp * 8, ky + 3, 8 + rp * 16, 1);
        g.globalAlpha = 1;
        // Cá koi bơi chậm quanh lá sen
        for (let i = 0; i < nk; i++) {
          const a = t * (TAU / T4) * (i & 1 ? 1 : -1) + i * 1.7;
          const fx = kx + cos(a) * (16 + (i % 2) * 6);
          const fy = ky + sin(a) * (8 + (i % 2) * 3);
          const dir = -sin(a) * (i & 1 ? 1 : -1) >= 0 ? 1 : -1;
          px(g, i === 0 ? PAL.red : i === 1 ? PAL.sunM : PAL.white, fx - 2, fy - 1, 4, 2);
          px(g, PAL.gold, fx - dir * 3, fy - 1, 1, 2);
        }
      }
      // Đèn đá chùa + rèm trà thất đung đưa
      const lx0 = z.nr.x0 + Math.min(z.w - 40, 212), lx1 = z.nr.x0 + Math.min(z.w - 20, 422), ly = z.nr.y0 + 92;
      const nLan = take(2, q);
      for (let i = 0; i < nLan; i++) {
        const lx = i === 0 ? lx0 : lx1;
        if (inVB(lx, ly, vb)) drawWarmHalo(g, lx, ly, t, i * 1.2, night ? PAL.warm : PAL.gold);
      }
      if (z.hz && z.hz.pavs.length) {
        const nc = take(Math.min(2, z.hz.pavs.length), q);
        for (let i = 0; i < nc; i++) {
          const p = z.hz.pavs[i];
          if (inVB(p.x, p.y, vb)) drawCurtain(g, p.x + 10, p.y + fl(p.h * 0.48), 10, 6, PAL.jade, PAL.warm, t, wind, i * 1.5);
        }
      }
    },

    shopst(g, z, t, q, vb, wind, night) {
      // Dây cờ phướn lay nhẹ dọc phố mua sắm + lấp lánh ô cửa tiệm
      const awningCols = [PAL.blueL, PAL.sunM, PAL.pink, PAL.gold, PAL.jade];
      const nf = take(q >= 2 ? 5 : 3, q);
      const fy = z.nr.y0 + fl(z.h * 0.50);
      for (let i = 0; i < nf; i++) {
        const fx = z.nr.x0 + fl(z.w * (0.12 + i * 0.19));
        if (!inVB(fx, fy, vb, 32)) continue;
        const sw = sin(t * (TAU / T1) + i * 1.1) * (1.2 + wind * 2);
        px(g, awningCols[i % awningCols.length], fx + sw * 0.5, fy, 4, 3);
        px(g, PAL.gold, fx + 10 + sw * 0.5, fy + 1, 4, 3);
        px(g, awningCols[(i + 2) % awningCols.length], fx + 20 + sw * 0.5, fy, 4, 3);
      }
      if (night && z.hz && z.hz.lamps.length) {
        const nl = take(Math.min(4, z.hz.lamps.length), q);
        for (let i = 0; i < nl; i++) {
          const l = z.hz.lamps[i];
          if (inVB(l.x, l.y, vb)) drawWarmHalo(g, l.x, l.y, t, i * 0.7, PAL.warm);
        }
      }
    },

    plaza(g, z, t, q, vb, wind, night) {
      // Cờ lễ hội bay nhẹ dọc quảng trường
      const nf = take(q >= 2 ? 6 : 3, q);
      const flagCols = [PAL.red, PAL.gold, PAL.blueL, PAL.gL, PAL.pink, PAL.purp];
      for (let i = 0; i < nf; i++) {
        const fx = z.nr.x0 + z.w * (0.42 + i * 0.1);
        const fy = z.nr.y0 + 36;
        if (inVB(fx, fy, vb, 32)) drawPennant(g, fx, fy, flagCols[i % flagCols.length], PAL.warm, t, wind, i * 0.7);
      }
      // Cánh hoa bay qua công viên Ikigai (nửa trái quảng trường)
      const np = take(q >= 2 ? 4 : 2, q);
      for (let i = 0; i < np; i++) {
        drawPetal(g, z.nr.x0 + 16, z.nr.y0 + 16, fl(z.w * 0.42), Math.max(80, z.h - 32), t, wind, i * 0.29, i & 1 ? PAL.pink : PAL.warm);
      }
      // Đèn lễ hội dịu ban đêm (nhịp 2.618s, không nhấp nháy gắt)
      if (night) {
        const nl = take(q >= 2 ? 4 : 2, q);
        for (let i = 0; i < nl; i++) {
          const lx = z.nr.x0 + z.w * (0.48 + i * 0.14), ly = z.nr.y0 + z.h * 0.72;
          if (inVB(lx, ly, vb)) drawWarmHalo(g, lx, ly, t, i * 0.85, PAL.warm);
        }
      }
    },

    pstreet(g, z, t, q, vb, wind, night) {
      // Khói bếp ấm bay đúng từ ống khói các ngôi nhà phố người chơi
      let houses = [];
      try {
        if (typeof PLOTS !== 'undefined' && Array.isArray(PLOTS) && z.vz) {
          for (let i = 0; i < PLOTS.length && houses.length < 4; i += 2) {
            const P = PLOTS[i];
            houses.push([P.x + P.w / 2 + z.vz.d[0] + 34, P.y + P.h + z.vz.d[1] - 114]);
          }
        }
      } catch (e) {}
      if (!houses.length) {
        for (let i = 0; i < 3; i++) houses.push([z.nr.x0 + z.w * (0.2 + i * 0.3), z.nr.y0 + z.h * 0.35]);
      }
      const nh = take(Math.min(houses.length, q >= 2 ? 4 : 2), q);
      for (let i = 0; i < nh; i++) {
        const [hx, hy] = houses[i];
        if (inVB(hx, hy, vb, 36)) drawSmoke(g, hx, hy, t, wind, i * 0.37, q >= 2 ? 3 : 2);
      }
      // Chim sẻ nhảy nhẹ trước hiên phố + hoa rung
      const nb = take(q >= 2 ? 4 : 2, q);
      for (let i = 0; i < nb; i++) {
        const bx = z.nr.x0 + z.w * (0.16 + i * 0.22);
        const by = z.nr.y0 + z.h * 0.86;
        if (inVB(bx, by, vb)) drawBird(g, bx, by, PAL.woodL, PAL.woodM, t, i * 0.33);
      }
      if (night && z.hz && z.hz.lamps.length) {
        const nl = take(Math.min(4, z.hz.lamps.length), q);
        for (let i = 0; i < nl; i++) {
          const l = z.hz.lamps[i];
          if (inVB(l.x, l.y, vb)) drawWarmHalo(g, l.x, l.y, t, i * 0.9, PAL.warm);
        }
      }
    },

    harbor(g, z, t, q, vb, wind, night) {
      // Sóng biển lấp lánh dọc vịnh phía Bắc (lưới ô theo vb để chỉ vẽ phần nhìn thấy)
      const xStart = Math.max(z.n.x0 + 26, vb.x0);
      const xEnd = Math.min(z.n.x1 - 26, vb.x1);
      const yStart = Math.max(z.n.y0 + 26, vb.y0);
      const yEnd = Math.min(z.n.y1 - 80, vb.y1);
      if (xEnd > xStart && yEnd > yStart) {
        const nw = take(q >= 2 ? 7 : 4, q);
        for (let i = 0; i < nw; i++) {
          const rx = xStart + hash(i, 31) * (xEnd - xStart);
          const ry = yStart + hash(i, 47) * (yEnd - yStart);
          drawWaterGlint(g, rx + sin(t * 0.6 + i) * 6, ry, t, i * 0.17, 10);
        }
      }
      // Phao nổi nhấp nhô & cờ hải cảng trên cầu cảng v94h
      const pierY = z.hz ? z.hz.oy1 - 48 : z.n.y1 - 48;
      if (z.hz && z.hz.pavs.length) {
        const np = take(Math.min(4, z.hz.pavs.length), q);
        for (let i = 0; i < np; i++) {
          const p = z.hz.pavs[i];
          if (inVB(p.x + p.w / 2, p.y, vb)) drawPennant(g, p.x + fl(p.w * 0.5), p.y - 5, PAL.blueL, PAL.white, t, wind, i * 1.1);
        }
      }
      // Hải âu bay / đậu nhẹ trên bến cảng
      const ng = take(q >= 2 ? 4 : 2, q);
      for (let i = 0; i < ng; i++) {
        const gx = z.n.x0 + (z.n.x1 - z.n.x0) * (0.2 + i * 0.2) + sin(t * (TAU / T4) + i * 2) * 22;
        const gy = pierY - 26 + cos(t * (TAU / T3) + i) * 8;
        if (!inVB(gx, gy, vb, 32)) continue;
        const wing = sin(t * (TAU / T1) + i) > 0 ? -2 : 0;
        px(g, PAL.white, gx - 3, gy, 6, 2);
        px(g, PAL.stH, gx - 5, gy + wing, 3, 2);
        px(g, PAL.stH, gx + 2, gy + wing, 3, 2);
        px(g, PAL.gold, gx + 3, gy, 1, 1);
      }
      if (night) {
        const lx = (z.n.x0 + z.n.x1) / 2 + sin(t * (TAU / T4)) * 110;
        if (inVB(lx, pierY, vb, 40)) drawWarmHalo(g, lx, pierY, t, 0.5, PAL.warm);
      }
    }
  };

  for (const id of V95M.zones) {
    V95.khu.push({
      id: 'v95m-' + id,
      ve(g, t, q, vb) {
        if (q <= 0 || !V95.on) return;
        syncFrame(t);
        const z = zoneBox(id);
        if (!z || z.x1 < vb.x0 || z.x0 > vb.x1 || z.y1 < vb.y0 || z.y0 > vb.y1) return;
        const fn = HANDLERS[id];
        if (!fn) return;
        V95M.stat.zones++;
        fn(g, z, t, q, vb, getWind(), isNightNow());
        g.globalAlpha = 1;
      }
    });
  }
})();
