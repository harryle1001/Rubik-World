// v95j · SỐNG ĐỘNG NHÓM HỌC ĐƯỜNG (10 khu): rubik, chess, music, hall, rubikyard, office, attend, elec, academy, hall2p.
// Đăng ký lớp phủ nhẹ qua V95.khu.push({id, ve(g,t,q,vb)}). Chỉ vẽ phần nằm ngoài lòng nhà (bệ đá, hành lang hông, mái, lan can, sân) để không bị V46ZC che.
// Tuân thủ: q=0 không vẽ gì; chỉ vẽ khi khu trong vb; ≤ V95.cap.khu mục/khung; không shadowBlur/filter; bảng màu V90.BANG; chu kỳ φ (1.618s/2.618s/4.236s/6.854s), chill < 3Hz.
const V95J = { on: typeof V95 === 'object' && V95.on === true, zones: {} };
try { window.V95J = V95J; } catch (e) {}

(function () {
  if (!V95J.on) return;
  const TAU = Math.PI * 2, PHI = (typeof V95 === 'object' && V95.PHI) || 1.61803;
  const sin = Math.sin, cos = Math.cos, rnd = Math.round, fl = Math.floor;
  const BANG_FB = ['#1f2433', '#2c5e3b', '#3e8045', '#5aa24d', '#7fc25c', '#b4e07a', '#7d8a3a', '#a8a64a', '#5a3b2e', '#84553a', '#b07a4c', '#d3a46a', '#e6c98a', '#f2dfac', '#fbf1d3', '#4a5066', '#6e7690', '#9aa2b8', '#c8cedd', '#e4ecf4', '#ffffff', '#1f4f8f', '#2f74c0', '#4aa3e0', '#8fd3f4', '#c75b2c', '#e8913a', '#f4c04e', '#d8483e', '#ff9fc0', '#8b5fc0', '#6b2f4a', '#a3312f', '#a8553a', '#d9628f', '#5b3d8f', '#3fb5a8', '#23806f', '#ffe58a', '#f6c9a0'];
  const CG = i => (typeof V90 === 'object' && V90.BANG && V90.BANG[i]) || BANG_FB[i] || '#ffffff';
  const ZIDS = ['rubik', 'chess', 'music', 'hall', 'rubikyard', 'office', 'attend', 'elec', 'academy', 'hall2p'];
  const PADS = {
    rubik: [36, 26, 20, 42], chess: [42, 26, 42, 42], music: [42, 26, 42, 40], hall: [26, 26, 36, 42], rubikyard: [42, 42, 42, 42],
    office: [42, 42, 16, 42], attend: [26, 26, 26, 22], elec: [42, 26, 42, 32], academy: [42, 26, 42, 42], hall2p: [42, 26, 42, 42]
  };
  const NIGHT = () => { try { return typeof isNight === 'function' && isNight(); } catch (e) { return false; } };
  const WIND = () => (typeof WEATHERS === 'object' && typeof weather === 'string' && WEATHERS[weather]) ? (WEATHERS[weather].wind || 0) : 0;

  const px = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(rnd(x), rnd(y), w, h); };
  const inBox = (b, vb) => !(b.ax1 < vb.x0 || b.ax0 > vb.x1 || b.ay1 < vb.y0 || b.ay0 > vb.y1);

  // ---- các chi tiết dùng chung (pixel sạch, chu kỳ φ, không nhấp nháy > 3Hz) ----
  function drawBanner(g, x, y, c1, c2, t, ph, w) {
    const sw = sin(t * (TAU / 1.618) + ph) * (1.2 + w * 1.4);
    px(g, CG(8), x - 1, y - 4, 2, 14);
    px(g, CG(c1), x + 1, y - 3, 6, 4);
    px(g, CG(c2), x + 2 + sw * 0.6, y + 1, 6, 4);
    px(g, CG(c1), x + 3 + sw, y + 5, 4, 3);
  }

  function drawBird(g, x, y, cBody, cWing, t, ph, flip) {
    const hop = ((t + ph) % 4.236) < 0.262 ? -2 : 0;
    const peck = sin(t * (TAU / 2.618) + ph) > 0.72 ? 1 : 0;
    const d = flip ? -1 : 1;
    px(g, CG(0), x - 3, y + 2, 6, 1);
    px(g, CG(cBody), x - 3, y - 3 + hop, 6, 4);
    px(g, CG(cWing), x - 2, y - 2 + hop, 4, 2);
    px(g, CG(cBody), x + d * 2, y - 5 + hop + peck, 3, 3);
    px(g, CG(27), x + d * 4, y - 4 + hop + peck, 2, 1);
  }

  function drawLanternPulse(g, x, y, t, ph, night, colIdx) {
    const a = (night ? 0.34 : 0.14) + 0.12 * sin(t * (TAU / 2.618) + ph);
    g.globalAlpha = a;
    px(g, CG(colIdx || 38), x - 5, y - 5, 10, 10);
    g.globalAlpha = a * 0.55;
    px(g, CG(27), x - 8, y - 8, 16, 16);
    g.globalAlpha = 1;
  }

  function drawShrub(g, x, y, flCol, t, ph, w) {
    const sw = sin(t * (TAU / 2.618) + ph) * (0.9 + w * 1.4);
    px(g, CG(8), x - 4, y, 8, 4);
    px(g, CG(1), x - 5 + sw * 0.4, y - 5, 10, 5);
    px(g, CG(3), x - 4 + sw * 0.7, y - 8, 8, 4);
    px(g, CG(4), x - 2 + sw, y - 10, 4, 3);
    if (flCol) {
      px(g, CG(flCol), x - 3 + sw * 0.8, y - 7, 2, 2);
      px(g, CG(flCol), x + 1 + sw, y - 9, 2, 2);
    }
  }

  function drawFloatMote(g, x, y, hSpan, colIdx, t, ph, sz) {
    const f = ((t / 4.236 + ph) % 1 + 1) % 1;
    const fy = y - f * hSpan;
    const fx = x + sin(f * TAU + ph * 3) * 5;
    g.globalAlpha = f < 0.2 ? f / 0.2 * 0.75 : (1 - f) * 0.75;
    px(g, CG(colIdx), fx, fy, sz || 3, sz || 3);
    g.globalAlpha = 1;
  }

  function drawMusicNote(g, x, y, colIdx, t, ph) {
    const f = ((t / 4.236 + ph) % 1 + 1) % 1;
    const fy = y - f * 34;
    const fx = x + sin(f * TAU + ph * 4) * 6;
    g.globalAlpha = f < 0.16 ? (f / 0.16) * 0.85 : (1 - f) * 0.85;
    px(g, CG(colIdx), fx, fy, 3, 3);
    px(g, CG(colIdx), fx + 2, fy - 4, 1, 5);
    px(g, CG(colIdx), fx + 2, fy - 4, 3, 1);
    g.globalAlpha = 1;
  }

  function drawSmoke(g, x, y, t, ph, w) {
    for (let i = 0; i < 3; i++) {
      const f = ((t / 4.236 + ph + i * 0.333) % 1 + 1) % 1;
      const sx = x + f * (10 + w * 14) + sin(f * TAU + i) * 3;
      const sy = y - f * 28;
      const sz = 4 + fl(f * 4);
      g.globalAlpha = (1 - f) * 0.38;
      px(g, CG(19), sx, sy, sz, sz - 1);
    }
    g.globalAlpha = 1;
  }

  function drawRotor(g, x, y, t, ph, w) {
    px(g, CG(15), x - 1, y, 2, 10);
    px(g, CG(17), x - 2, y - 1, 4, 3);
    const step = fl(((t * (1.2 + w * 1.4) + ph) % 1) * 4) & 3;
    const c = CG(20), c2 = CG(24);
    if (step === 0 || step === 2) {
      px(g, c, x - 7, y - 1, 14, 2);
      px(g, c2, x - 1, y - 7, 2, 14);
    } else {
      px(g, c, x - 5, y - 5, 3, 3); px(g, c, x + 2, y + 2, 3, 3);
      px(g, c2, x + 2, y - 5, 3, 3); px(g, c2, x - 5, y + 2, 3, 3);
    }
  }

  function drawMiniCube(g, x, y, t, ph) {
    const bob = sin(t * (TAU / 2.618) + ph) * 2.5;
    const sh = fl(((t / 1.618 + ph) % 1) * 6);
    const cols = [28, 27, 23, 3, 25, 20];
    px(g, CG(0), x - 5, y - 5 + bob, 10, 10);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      px(g, CG(cols[(sh + r * 2 + c) % 6]), x - 4 + c * 4, y - 4 + r * 4 + bob, 3, 3);
    }
  }

  function drawFountain(g, cx, cy, t, ph) {
    px(g, CG(15), cx - 10, cy - 8, 20, 16);
    px(g, CG(18), cx - 8, cy - 6, 16, 12);
    px(g, CG(22), cx - 6, cy - 4, 12, 8);
    const p1 = ((t / 1.618 + ph) % 1);
    const p2 = ((t / 1.618 + ph + 0.5) % 1);
    g.globalAlpha = 0.7 * (1 - p1);
    px(g, CG(24), cx - 2 - p1 * 4, cy - 2, 4 + p1 * 8, 1);
    px(g, CG(20), cx - 1, cy - 4 - sin(p1 * Math.PI) * 5, 2, 3);
    g.globalAlpha = 0.55 * (1 - p2);
    px(g, CG(24), cx - 2 - p2 * 3, cy + 1, 4 + p2 * 6, 1);
    g.globalAlpha = 1;
  }

  // ---- lấy khung toạ độ thực của khu (ưu tiên V46.ZI, đọc pad giống v94e) ----
  function getBox(id) {
    const z = typeof V46 === 'object' && V46.ZI && V46.ZI[id];
    if (!z || !z.nr) return null;
    const nr = z.nr, p = PADS[id] || [32, 26, 32, 36];
    const bx0 = Math.round((nr.x0 - p[0]) / 4) * 4, by0 = Math.round((nr.y0 - p[1]) / 4) * 4;
    const bx1 = Math.round((nr.x1 + p[2]) / 4) * 4, by1 = Math.round((nr.y1 + p[3]) / 4) * 4;
    return { id, nr, bx0, by0, bx1, by1, ax0: bx0 - 42, ay0: by0 - 42, ax1: bx1 + 42, ay1: by1 + 42 };
  }

  // ---- hàm vẽ riêng cho 10 khu học đường (tất cả chi tiết nằm ở rìa/mái/bệ/hành lang ngoài nr) ----
  function paintZone(g, b, t, q, night, w) {
    const { id, nr, bx0, by0, bx1, by1 } = b;
    const cx = (nr.x0 + nr.x1) / 2, cy = (nr.y0 + nr.y1) / 2;
    const cap = Math.min((V95.cap && V95.cap.khu) || 40, q >= 2 ? 28 : 12);
    let n = 0;
    const step = () => (++n <= cap);

    if (id === 'rubik') {
      if (step()) drawBanner(g, nr.x0 - 14, nr.y0 - 36, 28, 27, t, 0.2, w);
      if (step()) drawBanner(g, nr.x1 + 12, nr.y0 - 36, 23, 27, t, 1.4, w);
      if (step()) drawLanternPulse(g, bx0 + 9, by1 - 9, t, 0.4, night, 38);
      if (step()) drawLanternPulse(g, bx1 - 9, by1 - 9, t, 1.8, night, 38);
      if (step()) drawBird(g, bx0 + 42, by1 - 4, 17, 15, t, 0.7, false);
      if (step()) drawBird(g, bx1 - 42, by1 - 4, 11, 8, t, 2.3, true);
      if (q >= 2) {
        const rubCols = [28, 27, 23, 3];
        for (let i = 0; i < 4 && step(); i++) {
          const sx = i < 2 ? nr.x0 - 16 : nr.x1 + 12;
          const sy = nr.y0 + 52 + (i % 2) * 86;
          drawFloatMote(g, sx, sy, 26, rubCols[i], t, i * 0.25, 3);
        }
      }
      return;
    }

    if (id === 'chess') {
      if (step()) drawBanner(g, nr.x0 - 14, nr.y0 - 36, 0, 20, t, 0.5, w);
      if (step()) drawBanner(g, nr.x1 + 12, nr.y0 - 36, 20, 0, t, 1.9, w);
      if (step()) drawShrub(g, nr.x0 - 14, nr.y1 + 14, 20, t, 0.3, w);
      if (step()) drawShrub(g, nr.x1 + 14, nr.y1 + 14, 20, t, 1.7, w);
      if (step()) drawBird(g, cx - 56, by1 - 4, 20, 18, t, 1.1, false);
      if (step()) drawBird(g, cx + 56, by1 - 4, 18, 16, t, 2.9, true);
      if (q >= 2) {
        if (step()) drawLanternPulse(g, bx0 + 9, by0 + 9, t, 0.2, night, 38);
        if (step()) drawLanternPulse(g, bx1 - 9, by0 + 9, t, 1.5, night, 38);
        if (step()) drawLanternPulse(g, bx0 + 9, by1 - 9, t, 2.4, night, 38);
        if (step()) drawLanternPulse(g, bx1 - 9, by1 - 9, t, 3.1, night, 38);
      }
      return;
    }

    if (id === 'music') {
      if (step()) drawBanner(g, nr.x0 - 14, nr.y0 - 36, 30, 29, t, 0.6, w);
      if (step()) drawBanner(g, nr.x1 + 12, nr.y0 - 36, 29, 27, t, 2.1, w);
      const noteCols = [27, 29, 24, 38, 29];
      const notePos = [[nr.x0 - 16, nr.y0 + 68], [nr.x1 + 14, nr.y0 + 72], [nr.x0 - 16, nr.y0 + 168], [nr.x1 + 14, nr.y0 + 172], [cx - 110, by0 + 8]];
      const cnt = q >= 2 ? 5 : 3;
      for (let i = 0; i < cnt && step(); i++) drawMusicNote(g, notePos[i][0], notePos[i][1], noteCols[i], t, i * 0.21);
      if (step()) drawLanternPulse(g, bx0 + 9, by1 - 9, t, 0.9, night, 29);
      if (step()) drawLanternPulse(g, bx1 - 9, by1 - 9, t, 2.2, night, 38);
      return;
    }

    if (id === 'hall') {
      if (step()) drawBanner(g, nr.x0 - 14, nr.y0 - 34, 28, 27, t, 0.3, w);
      if (step()) drawBanner(g, nr.x1 + 12, nr.y0 - 34, 28, 27, t, 1.5, w);
      if (step()) drawLanternPulse(g, nr.x0 - 12, cy + 20 - 34, t, 0.8, night, 27);
      if (step()) drawLanternPulse(g, nr.x0 - 12, cy + 20 + 34, t, 2.1, night, 27);
      if (step()) drawBird(g, cx - 60, by1 - 4, 20, 17, t, 1.2, false);
      if (step()) drawBird(g, cx + 60, by1 - 4, 17, 15, t, 3.0, true);
      if (q >= 2) {
        for (let i = 0; i < 4 && step(); i++) {
          const sx = i < 2 ? nr.x0 - 14 : nr.x1 + 14;
          const sy = nr.y0 + 90 + (i % 2) * 320;
          drawFloatMote(g, sx, sy, 22, i % 2 ? 27 : 38, t, i * 0.27, 2);
        }
        if (step()) drawShrub(g, nr.x0 + 26, by1 - 6, 28, t, 0.5, w);
        if (step()) drawShrub(g, nr.x1 - 26, by1 - 6, 27, t, 1.9, w);
      }
      return;
    }

    if (id === 'rubikyard') {
      if (step()) drawFountain(g, nr.x0 - 20, cy + 16, t, 0.1);
      if (step()) drawFountain(g, cx + 64, by1 - 20, t, 0.55);
      if (step()) drawBird(g, cx + 88, by1 - 6, 11, 9, t, 0.8, true);
      if (step()) drawBanner(g, bx0 + 13, by0 + 4, 36, 27, t, 0.4, w);
      if (step()) drawBanner(g, bx1 - 13, by0 + 4, 24, 27, t, 1.7, w);
      if (q >= 2) {
        for (let i = 0; i < 4 && step(); i++) {
          drawFloatMote(g, bx0 + 68 + i * 76, by1 - 12, 26, [24, 27, 36, 29][i], t, i * 0.23, 2);
        }
      }
      return;
    }

    if (id === 'office') {
      if (step()) drawSmoke(g, nr.x1 - 22, by0 - 4, t, 0.2, w);
      if (step()) drawShrub(g, nr.x0 + 24, by1 - 6, 29, t, 0.6, w);
      if (step()) drawShrub(g, nr.x1 - 24, by1 - 6, 27, t, 2.0, w);
      if (step()) drawBird(g, cx - 54, by0 + 8, 17, 15, t, 1.3, false);
      if (q >= 2) {
        if (step()) drawLanternPulse(g, bx0 + 9, by0 + 9, t, 0.5, night, 38);
        if (step()) drawLanternPulse(g, bx1 - 9, by0 + 9, t, 1.9, night, 38);
        if (step()) drawShrub(g, nr.x0 - 14, cy, 24, t, 1.1, w);
      }
      return;
    }

    if (id === 'attend') {
      // Tránh vùng cổng nam (cx ± 60, nr.y1..by1) để không đè biển Khu điểm danh
      if (step()) drawBanner(g, bx0 + 12, by0 + 8, 28, 27, t, 0.2, w);
      if (step()) drawBanner(g, bx1 - 18, by0 + 8, 28, 27, t, 1.5, w);
      if (step()) drawShrub(g, nr.x0 - 12, cy - 26, 27, t, 0.4, w);
      if (step()) drawShrub(g, nr.x1 + 12, cy + 26, 25, t, 1.8, w);
      if (step()) drawBird(g, bx0 + 36, by1 - 4, 17, 15, t, 0.9, false);
      if (step()) drawBird(g, bx1 - 36, by1 - 4, 11, 8, t, 2.6, true);
      if (q >= 2) {
        if (step()) drawLanternPulse(g, bx0 + 9, by1 - 9, t, 0.3, night, 38);
        if (step()) drawLanternPulse(g, bx1 - 9, by1 - 9, t, 1.7, night, 38);
      }
      return;
    }

    if (id === 'elec') {
      if (step()) drawRotor(g, nr.x0 + 32, nr.y0 - 46, t, 0.1, w);
      if (step()) drawRotor(g, nr.x1 - 32, nr.y0 - 46, t, 0.45, w);
      if (step()) drawLanternPulse(g, bx0 + 9, by1 - 9, t, 0.2, night, 24);
      if (step()) drawLanternPulse(g, bx1 - 9, by1 - 9, t, 1.6, night, 36);
      if (q >= 2) {
        for (let i = 0; i < 4 && step(); i++) {
          const sx = i < 2 ? nr.x0 - 14 : nr.x1 + 14;
          const sy = nr.y0 + 64 + (i % 2) * 90;
          drawFloatMote(g, sx, sy, 22, i % 2 ? 24 : 38, t, i * 0.28, 2);
        }
      }
      return;
    }

    if (id === 'academy') {
      if (step()) drawMiniCube(g, nr.x0 - 16, nr.y0 + 96, t, 0.3);
      if (step()) drawMiniCube(g, nr.x1 + 16, nr.y0 + 96, t, 1.6);
      if (step()) drawBanner(g, nr.x0 - 14, cy - 20, 30, 27, t, 0.4, w);
      if (step()) drawBanner(g, nr.x1 + 12, cy - 20, 30, 27, t, 1.8, w);
      if (step()) drawSmoke(g, nr.x0 + 32, by0 - 2, t, 0.5, w);
      if (step()) drawBird(g, nr.x0 - 16, nr.y1 - 44, 20, 18, t, 1.0, false);
      if (step()) drawBird(g, nr.x1 + 16, nr.y1 - 44, 18, 16, t, 2.5, true);
      if (q >= 2) {
        if (step()) drawLanternPulse(g, bx0 + 9, by1 - 9, t, 0.2, night, 38);
        if (step()) drawLanternPulse(g, bx1 - 9, by1 - 9, t, 1.4, night, 38);
        if (step()) drawShrub(g, nr.x0 - 14, cy + 40, 29, t, 0.9, w);
        if (step()) drawShrub(g, nr.x1 + 14, cy + 40, 24, t, 2.3, w);
      }
      return;
    }

    if (id === 'hall2p') {
      const neonCols = [29, 24, 27, 36];
      const sideCount = q >= 2 ? 4 : 2;
      for (let i = 0; i < sideCount && step(); i++) {
        const ly = nr.y0 + 90 + i * 96;
        const ph = (t / 1.618 + i * 0.25) * TAU;
        const a = (night ? 0.55 : 0.32) + 0.18 * sin(ph);
        px(g, CG(0), nr.x0 - 19, ly - 1, 8, 8);
        px(g, CG(0), nr.x1 + 11, ly - 1, 8, 8);
        g.globalAlpha = a;
        px(g, CG(neonCols[i % 4]), nr.x0 - 18, ly, 6, 6);
        px(g, CG(neonCols[(i + 2) % 4]), nr.x1 + 12, ly, 6, 6);
        g.globalAlpha = 1;
      }
      if (step()) drawShrub(g, cx - 74, by1 - 6, 29, t, 0.5, w);
      if (step()) drawShrub(g, cx + 74, by1 - 6, 24, t, 1.8, w);
      if (q >= 2) {
        for (let i = 0; i < 4 && step(); i++) {
          const sx = i < 2 ? nr.x0 - 16 : nr.x1 + 16;
          const sy = nr.y0 + 130 + (i % 2) * 180;
          drawFloatMote(g, sx, sy, 26, neonCols[i], t, i * 0.22, 3);
        }
      }
    }
  }

  for (const id of ZIDS) {
    V95.khu.push({
      id,
      ve(g, t, q, vb) {
        if (!V95.on || q <= 0) return;
        let b = V95J.zones[id];
        if (!b) {
          b = getBox(id);
          if (!b) return;
          V95J.zones[id] = b;
        }
        if (!inBox(b, vb)) return;
        paintZone(g, b, t, q, NIGHT(), WIND());
      }
    });
  }
})();
