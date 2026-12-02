// world-detail.js — CHI TIẾT THẾ GIỚI rẻ (chạy 1 lần sau khi dựng thị trấn, town-buildings.js gọi):
//  · Đồ vật đời sống dọc 8 đường hướng tâm: "điểm dừng" mỗi 34 m (Fibonacci) — quầy hàng + thùng gỗ, xe đẩy + biển chỉ đường,
//    ghế + chậu cây + cột đèn; biển chỉ đường ở mỗi ngã ba đường vòng.
//  · Lấp bãi cỏ trống giữa thị trấn và các khu: tiểu cảnh vườn (giậu cắt tỉa, lối đá bước, hàng rào cọc, cụm hoa, ghế).
//  · Viền cỏ–cát: cỏ biển mọc ở dải chuyển màu, gỗ trôi dạt trên cát.
//  · Đồng hoa dại: mảng hoa + cỏ cụm xếp theo góc vàng 137,5° (r = c·√n) — lấp tiền cảnh bãi cỏ.
// Tất cả đi qua terrain.nature (InstancedMesh + lọc theo hướng nhìn camera + ẩn theo khoảng cách) → mỗi loại ≤ 1 draw call khi trong khung hình,
// 0 khi ngoài; model Kenney/Quaternius CC0 (màu texture nướng vào đỉnh — terrain.js NATURE.bake).
import { RADIALS, RING_ROAD_R, ROAD_W, ISLAND_R, PHI, TOWN_DISC, blocked, roadDist, lotAt, landDist, lagoonDist, pathDist, PATH_W } from './layout.js';
import { CFG } from './config.js';
import { PLAZA } from './sample/plaza.js';
import { TEMPLE_C } from './layout.js';
import { BAY } from './sea/site.js';

export function buildWorldDetail(ctx, { isBuilt, rnd }) {
  const T = ctx.terrain, H = (x, z) => T.heightAt(x, z), SL = (x, z) => T.slopeAt(x, z), W = CFG.island.waterLevel;
  const L = {}, add = (k, x, z, s = 1, ry = rnd() * 6.283, dy = -0.04) => (L[k] || (L[k] = [])).push([x, H(x, z) + dy, z, s, ry]);
  const col = (x, z, r) => ctx.colliders.push({ x, z, r });
  // rừng đền (khu I) vốn rậm, vịnh làng chài đã đủ chi tiết → không thêm (giữ draw call/tam giác 2 khu này như cũ)
  const busy = (x, z) => Math.hypot(x - TEMPLE_C[0], z - TEMPLE_C[1]) < 89 || Math.hypot(x - BAY.O[0], z - BAY.O[1]) < 89;
  const free = (x, z, m = 1.2) => !busy(x, z) && H(x, z) > W + 0.9 && SL(x, z) < 0.5 && !isBuilt(x, z, m) && !lotAt(x, z, m) && lagoonDist(x, z) > 3 && pathDist(x, z) > PATH_W / 2 + m && Math.hypot(x - PLAZA.x, z - PLAZA.z) > PLAZA.R + 3;
  const spots = { vig: [], garden: [], grove: [], meadow: [] };   // vị trí tâm từng tiểu cảnh (kiểm thử/chụp ảnh: ctx.worldDetail)
  const used = []; const room = (x, z, r) => !used.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r) && (used.push([x, z, r]), true);

  // ---------- 1. ĐỒ VẬT ĐỜI SỐNG dọc đường hướng tâm (ngoài đường vòng) ----------
  const VIG = [
    (x, z, ry) => { add('stall', x, z, 1, ry); col(x, z, 1.3); add('crates', x + Math.cos(ry) * 2.1, z - Math.sin(ry) * 2.1, 1); add('barrel', x - Math.cos(ry) * 2.0, z + Math.sin(ry) * 2.0, 1); },
    (x, z, ry) => { add('cart', x, z, 1, ry + 0.4); col(x, z, 0.9); add('signpost', x + Math.cos(ry) * 1.9, z - Math.sin(ry) * 1.9, 1, ry); add('flowers', x - Math.cos(ry) * 1.5, z + Math.sin(ry) * 1.5, 2.0); },
    (x, z, ry) => { add('bench', x, z, 1, ry); col(x, z, 0.7); for (const s of [-1, 1]) add('planter', x + s * Math.cos(ry) * 1.6, z - s * Math.sin(ry) * 1.6, 1, ry); add('lamppost', x + Math.cos(ry) * 2.6, z - Math.sin(ry) * 2.6, 1, ry); },
    (x, z, ry) => { add('stallG', x, z, 1, ry); col(x, z, 1.3); add('barrel', x + Math.cos(ry) * 2.0, z - Math.sin(ry) * 2.0, 1); add('cart', x - Math.cos(ry) * 2.4, z + Math.sin(ry) * 2.4, 1, ry - 0.6); },
  ];
  let vi = 0;
  for (const R of RADIALS) {
    const px = -R.s, pz = R.c, off = ROAD_W / 2 + 3.2, ry = Math.atan2(R.c, R.s);   // ry: quay mặt về phía đường
    for (let t = RING_ROAD_R + 21, k = 0; t < R.r1 - 8; t += 34, k++) {
      const sd = (k + R.a * 3 | 0) % 2 ? 1 : -1, x = R.c * t + px * sd * off, z = R.s * t + pz * sd * off;
      if (landDist(x, z) < 3 || !free(x, z, 1.6) || roadDist(x, z) < ROAD_W / 2 + 1.2 || !room(x, z, 3)) continue;
      VIG[vi++ % VIG.length](x, z, ry + (sd > 0 ? Math.PI : 0)); spots.vig.push([x, z].map(Math.round));
    }
    // biển chỉ đường ở ngã ba đường vòng (phía ngoài)
    { const t = RING_ROAD_R + ROAD_W / 2 + 2.2, x = R.c * t + px * (ROAD_W / 2 + 1.4), z = R.s * t + pz * (ROAD_W / 2 + 1.4); if (free(x, z, 0.4) && room(x, z, 0.6)) add('signpost', x, z, 1, ry); }
  }

  // ---------- 2. LẤP BÃI CỎ TRỐNG: tiểu cảnh vườn (giậu, lối đá, rào cọc, hoa, ghế) ----------
  const N = CFG.isMobile ? 55 : 89;   // Fibonacci
  for (let i = 0, tries = 0; i < N && tries < N * 13; tries++) {
    const a = rnd() * 6.283, r = TOWN_DISC + 8 + rnd() * (ISLAND_R * 0.78 - TOWN_DISC), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z, 4) || landDist(x, z) < 5 || roadDist(x, z) < ROAD_W / 2 + 4 || !free(x, z, 3) || !room(x, z, 8)) continue;
    i++; const ry = rnd() * 6.283, c = Math.cos(ry), s = Math.sin(ry), kind = i % 3; spots.garden.push([x, z].map(Math.round));
    if (kind === 0) {   // giậu chữ L ôm 1 ghế + 2 cụm hoa
      // giậu: model dài 4,4 m theo trục z ở tỷ lệ 1 → tỷ lệ 0,6 = đoạn 2,6 m cao 0,66 m, nối đuôi (quay ry+π/2 = dọc hướng (c, −s))
      for (let k = -1; k <= 1; k++) { const hx = x + c * k * 2.6, hz = z - s * k * 2.6; if (free(hx, hz, 0.3)) { add('hedge', hx, hz, 0.6, ry + Math.PI / 2); for (const e of [-0.8, 0, 0.8]) col(hx + c * e, hz - s * e, 0.45); } }
      { const hx = x + c * 3.9 + s * 1.3, hz = z - s * 3.9 + c * 1.3; if (free(hx, hz, 0.3)) { add('hedge', hx, hz, 0.6, ry); for (const e of [-0.8, 0, 0.8]) col(hx + s * e, hz + c * e, 0.45); } }
      add('bench', x + s * 1.3, z + c * 1.3, 1, ry + Math.PI); add('flowers', x - c * 1.6 + s * 1.4, z + s * 1.6 + c * 1.4, 2.2); add('flowers', x + c * 1.6 + s * 1.4, z - s * 1.6 + c * 1.4, 2.2);
    } else if (kind === 1) {   // lối đá bước uốn cong (φ) giữa 2 khóm bụi
      for (let k = 0; k < 8; k++) { const u = (k - 3.5) * 1.3, w = Math.sin(k / PHI) * 1.2, sx = x + c * u + s * w, sz = z - s * u + c * w; if (free(sx, sz, 0.2)) add('stones', sx, sz, 1, ry + k * 0.7, -0.02); }
      add('bush', x + s * 2.6, z + c * 2.6, 3.0); add('bush', x - s * 2.4 - c * 3, z - c * 2.4 + s * 3, 2.6); add('flowers', x - s * 2.2 + c * 3, z - c * 2.2 - s * 3, 2.2);
    } else {   // luống hoa viền giậu thấp (2 hàng song song, hở 2 đầu)
      for (const sd of [-1, 1]) { const fx = x + s * sd * 1.6, fz = z + c * sd * 1.6; if (free(fx, fz, 0.2)) add('hedge', fx, fz, 0.7, ry + Math.PI / 2); }   // 2 hàng giậu 3,1 m
      for (let k = -1; k <= 1; k++) add('flowers', x + c * k * 1.0, z - s * k * 1.0, 2.0 + rnd() * 0.5);
    }
  }

  // ---------- 2b. LÙM CÂY ở bãi cỏ trống: 3–5 cây cùng loài, 3 cỡ (lệch nhau ≈ φ^½), 3 sắc (NATURE.tints) + tầng thấp ----------
  const SPEC = ['oak', 'fat', 'round', 'birch', 'pine', 'oak', 'fat', 'birch'], NG = CFG.isMobile ? 34 : 55, TIER = [0.78, 1, 1.27];
  for (let i = 0, tries = 0; i < NG && tries < NG * 21; tries++) {
    const a = rnd() * 6.283, r = TOWN_DISC + 13 + rnd() * (ISLAND_R * 0.8 - TOWN_DISC), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z, 6) || landDist(x, z) < 8 || roadDist(x, z) < ROAD_W / 2 + 6 || !free(x, z, 4) || !room(x, z, 9)) continue;
    i++; spots.grove.push([x, z].map(Math.round)); const sp = SPEC[i % SPEC.length], n = 3 + (i % 3), base = sp === 'pine' ? 3.6 : sp === 'birch' ? 3.4 : 4.2;
    for (let k = 0; k < n; k++) {
      const aa = k / n * 6.283 + rnd(), d = k ? 3 + rnd() * 2.6 : 0, tx = x + Math.cos(aa) * d, tz = z + Math.sin(aa) * d;
      if (!free(tx, tz, 1)) continue; const sc = base * TIER[(i + k) % 3] * (0.93 + rnd() * 0.14);
      add(sp, tx, tz, sc, undefined, -0.08); col(tx, tz, 0.1 * sc);
      if (rnd() < 0.5) add(rnd() < 0.5 ? 'fern' : 'bush', tx + 1.6, tz + 0.8, 2.4 + rnd());
    }
  }

  // ---------- 3. VIỀN CỎ–CÁT: cỏ biển ở dải chuyển màu, gỗ trôi dạt trên cát ----------
  const NB = CFG.isMobile ? 233 : 377;
  for (let i = 0, k = 0; i < NB * 5 && k < NB; i++) {
    const a = rnd() * 6.283, r = ISLAND_R * (0.6 + rnd() * 0.5), x = Math.cos(a) * r, z = Math.sin(a) * r, h = H(x, z);
    if (busy(x, z) || blocked(x, z, 1.5) || isBuilt(x, z, 1) || SL(x, z) > 0.6) continue;
    if (h > W + 0.75 && h < W + 1.75) { add('beachGrass', x, z, 1.0 + rnd() * 0.5); k++; }
    else if (h > W + 0.25 && h < W + 0.7 && rnd() < 0.08) { add('drift', x, z, 0.8 + rnd() * 0.5, undefined, -0.12); k++; }
  }

  // ---------- 4. ĐỒNG HOA DẠI xếp theo góc vàng (137,5° = 2π/φ²): mảng hoa + cỏ cụm như hoa hướng dương nhìn từ trên ----------
  const GA = 2 * Math.PI / (PHI * PHI), NM = CFG.isMobile ? 21 : 34, NPER = CFG.isMobile ? 34 : 55;
  for (let i = 0, tries = 0; i < NM && tries < NM * 21; tries++) {
    const a = rnd() * 6.283, r = TOWN_DISC + 5 + rnd() * (ISLAND_R * 0.82 - TOWN_DISC), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z, 3) || landDist(x, z) < 4 || roadDist(x, z) < ROAD_W / 2 + 3 || !free(x, z, 2) || !room(x, z, 7)) continue;
    i++; spots.meadow.push([x, z].map(Math.round)); const c0 = 0.95 + rnd() * 0.3, a0 = rnd() * 6.283;
    for (let n = 1; n <= NPER; n++) {
      const rr = c0 * Math.sqrt(n), aa = a0 + n * GA, fx = x + Math.cos(aa) * rr, fz = z + Math.sin(aa) * rr;
      if (!free(fx, fz, 0.2)) continue;
      add(n % 3 ? 'tuft' : 'flowers', fx, fz, (n % 3 ? 2.0 : 1.8) + rnd() * 0.6, undefined, -0.03);
    }
  }

  for (const k of Object.keys(L)) T.nature.add(k, L[k]);
  const n = Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v.length]));
  console.info('[world-detail]', JSON.stringify(n));
  return ctx.worldDetail = { n, spots };
}
