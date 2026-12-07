// detail/bonus.js — LỚP MẬT ĐỘ nhóm N4 (vòng 3): cây/bụi viền khu, mảng lát đá + thảm cỏ + luống hoa (tấm phẳng polygonOffset),
// vật đặc trưng to (cờ + tinh thể lâu đài, thuyền + thùng ở bến, quầy chợ + ghế ở làng, ghế/đèn/bồn hoa ga B, đèn lồng + biển phố, nấm/đá pha lê/dương xỉ rừng)
// và 6 học sinh nhỏ mỗi khu. Mỗi khu thêm: 1 lưới tĩnh + 1 lưới phát sáng + 1 lưới mặt phẳng (≈ 9 lần vẽ ≤ 21). Hạt giống cố định (rng).
// Hình sau khi dựng được GẮN (attach) vào group '<khu>-detail' của bản chính (detail/<khu>.js) → mỗi khu chỉ 1 group; nếu chưa có thì tự lập group cùng tên.
import * as THREE from 'three';
import { C, QUAY, VILLAGE as V, FOREST, BASE_Y as Y0, toWorld, quayY, forestDist } from '../academy/plan.js';
import { GATE_PATH } from '../academy/forest.js';
import { vc, hw } from '../academy/alley.js';
import { at, S_B, S_B0, S_B1, YB, PLAT_H, PLAT_W } from '../train/route.js';
import { matV } from '../standard.js';
import { Batch } from '../academy/geo.js';
import { Detail, PHI, P, MAGIC, crystalGeo, tuftGeo, kidBuilder, rng } from './kit-n4.js';

const EDGE = 1.85, SIDE_B = 1;            // khớp train/stations.js
let _patchMat = null;
const patchMat = () => _patchMat || (_patchMat = (m => { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; return m; })(matV().clone()));

// ---------- hình dựng sẵn (màu đỉnh trắng → màu theo tint của từng cây) ----------
const bake = fn => { const b = new Batch(); fn(b); return b.build(); };
const foliageGeo = () => bake(b => { b.add(new THREE.ConeGeometry(1.5, 2.5, 7), '#ffffff', 0, 2.5, 0); b.add(new THREE.ConeGeometry(1.1, 2.0, 7), '#ffffff', 0, 3.7, 0); b.add(new THREE.ConeGeometry(0.7, 1.5, 7), '#ffffff', 0, 4.8, 0); });
const roundFoliageGeo = () => bake(b => { b.add(new THREE.IcosahedronGeometry(1.5, 0), '#ffffff', 0, 3.0, 0, 0, 0, 0, 1, 0.9, 1); b.add(new THREE.IcosahedronGeometry(1.0, 0), '#ffffff', 0.7, 3.8, 0.3); });
const trunkGeo = () => bake(b => b.cyl(0, 0, 0, 0.26, 1.9, P('woodD'), 6, 0.18));
const bushGeo = () => bake(b => { b.add(new THREE.IcosahedronGeometry(0.7, 0), '#ffffff', 0, 0.45, 0, 0, 0, 0, 1.3, 0.8, 1.1); b.add(new THREE.IcosahedronGeometry(0.5, 0), '#ffffff', 0.6, 0.35, 0.2); });
const capGeo = () => bake(b => b.add(new THREE.SphereGeometry(0.7, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55), '#ffffff', 0, 0.9, 0));
const stemGeo = () => bake(b => b.cyl(0, 0, 0, 0.2, 0.95, '#f2e6d0', 6, 0.14));
const GREENS = ['#4f9a4a', '#5aa84e', '#3f8a46', '#6dba58', '#4a9460'], PINKS = ['#c58bff', '#ff9ec7', '#b49bff', '#f0a6d8'];
const AUTUMN = [MAGIC.orange, MAGIC.gold, P('rubikO'), P('flowerPink'), MAGIC.violet];
const MIX_TREES = [...GREENS, ...GREENS, ...AUTUMN, ...PINKS];
const FLOWER_BUSH = [...GREENS, P('flowerPink'), P('flowerYellow'), P('flowerRed'), MAGIC.violet];

/** rải điểm: gen() → [u, v]; ok(u, v) kiểm; khoảng cách tối thiểu gap */
function* scatterSteps(n, gen, ok, gap, tries = 4000) {
  const out = []; let t = performance.now();
  for (let k = 0; k < tries && out.length < n; k++) {
    if ((k & 31) === 31 && performance.now() - t > 2.5) { yield; t = performance.now(); }
    const p = gen(); if (!p) continue; const [u, v] = p;
    if (!ok(u, v)) continue;
    if (out.some(q => (q[0] - u) ** 2 + (q[1] - v) ** 2 < gap * gap)) continue;
    out.push([u, v]);
  }
  return out;
}

export function createBonus(ctx) {
  let groups = [], pending = [], tAttach = 0, tWait = 0;
  const Hw = (x, z) => { let h = ctx.terrain.heightAt(x, z); if (ctx.groundExtra) h = Math.max(h, ctx.groundExtra(x, z, 999)); return h; };
  const H = (u, v) => { const [x, z] = toWorld(u, v); return Hw(x, z); };
  const land = (u, v, min = 0.4) => { const [x, z] = toWorld(u, v); return ctx.terrain.heightAt(x, z) > min; };

  // ---------- mảnh nhỏ ----------
  const kids = (d, pts) => { const cs = [P('rubikR'), P('rubikB'), P('rubikY')]; pts.forEach(([x, y, z, a], i) => kidBuilder(d, x, y, z, a, cs[i % 3])); };
  const trees = function* (d, pts, r, pal = GREENS, pine = 0.5, y = H, sMin = 0.75, sSpan = 0.8) {   // pts: [u, v] → chèn thân + tán
    const trunk = [], fol = [], fol2 = [];
    for (const [u, v] of pts) {
      const s = sMin + r() * sSpan, yy = y(u, v), col = pal[Math.floor(r() * pal.length)];
      trunk.push([v, yy, u, 0, s, null]);
      (r() < pine ? fol : fol2).push([v, yy, u, r() * 6.28, s, col]);
    }
    yield* d.instancedSteps(trunkGeo(), trunk); yield* d.instancedSteps(foliageGeo(), fol); yield* d.instancedSteps(roundFoliageGeo(), fol2);
  };
  const bushes = function* (d, pts, r, pal = GREENS, sMin = 0.8, sSpan = 0.7) { yield* d.instancedSteps(bushGeo(), pts.map(([u, v]) => [v, H(u, v), u, r() * 6.28, sMin + r() * sSpan, pal[Math.floor(r() * pal.length)]])); };
  const pottedTree = (d, x, y, z, col = P('leaf'), s = 1) => d.part(b => {
    b.cyl(0, 0, 0, 0.44 * s, 0.52 * s, P('stoneWarm'), 7, 0.36 * s);
    b.cyl(0, 0.52 * s, 0, 0.48 * s, 0.1 * s, P('stoneCreamL'), 7);
    b.cyl(0, 0.6 * s, 0, 0.12 * s, 1.05 * s, P('woodD'), 6, 0.09 * s);
    b.add(new THREE.IcosahedronGeometry(0.75 * s, 0), col, 0, 1.75 * s, 0, 0.3, 0, 0, 1.05, 0.92, 1.05);
    b.add(new THREE.IcosahedronGeometry(0.45 * s, 0), P('flowerPink'), 0.32 * s, 1.95 * s, 0.25 * s);
  }, x, y, z);
  const topiary = (d, x, y, z, col = P('leaf'), s = 1) => d.part(b => {
    b.box(-0.42 * s, 0.42 * s, 0, 0.44 * s, -0.42 * s, 0.42 * s, P('stoneWarm'));
    b.box(-0.46 * s, 0.46 * s, 0.4 * s, 0.48 * s, -0.46 * s, 0.46 * s, P('stoneCreamL'));
    b.add(new THREE.IcosahedronGeometry(0.46 * s, 0), col, 0, 0.88 * s, 0, 0, 0, 0, 1.0, 1.25, 1.0);
    b.add(new THREE.IcosahedronGeometry(0.28 * s, 0), P('leafD'), 0, 1.48 * s, 0);
  }, x, y, z);
  const tableSet = (d, x, y, z, ry) => d.part(b => {
    b.box(-0.7, 0.7, 0.65, 0.73, -0.4, 0.4, P('wood'));
    for (const sx of [-0.55, 0.55]) for (const sz of [-0.3, 0.3]) b.box(sx - 0.04, sx + 0.04, 0, 0.65, sz - 0.04, sz + 0.04, P('woodD'));
    for (const bz of [-0.7, 0.7]) { b.box(-0.65, 0.65, 0.36, 0.42, bz - 0.15, bz + 0.15, P('wood')); for (const sx of [-0.5, 0.5]) b.box(sx - 0.04, sx + 0.04, 0, 0.36, bz - 0.12, bz + 0.12, P('woodD')); }
  }, x, y, z, ry);
  // tấm phẳng: tâm (x, z) cục bộ, rộng sx × sz, xoay ry, mặt đất y (+ 2,5 cm)
  const quad = (gp, x, y, z, sx, sz, ry, col) => gp.add(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), col, x, y + 0.025, z, ry, 0, 0, sx, 1, sz);
  const stall = (d, x, y, z, ry, col) => d.part(b => {          // quầy chợ mái bạt sọc 2,6 × 2,4 × 1,6
    b.box(-1.3, 1.3, 0, 0.9, -0.5, 0.5, P('wood')); b.box(-1.34, 1.34, 0.9, 0.98, -0.55, 0.55, P('woodD'));
    for (const sx of [-1.25, 1.25]) for (const sz of [-0.45, 0.45]) b.cyl(sx, 0, sz, 0.06, 2.3, P('woodD'), 5);
    for (let i = 0; i < 6; i++) b.add(new THREE.BoxGeometry(0.44, 0.05, 1.9), i % 2 ? P('stoneCreamL') : col, -1.1 + i * 0.44, 2.35, 0);
    for (const [px, c] of [[-0.8, P('flowerRed')], [-0.3, P('flowerYellow')], [0.2, P('rubikO')], [0.7, P('leaf')]]) b.add(new THREE.IcosahedronGeometry(0.2, 0), c, px, 1.12, 0.1);
  }, x, y, z, ry);
  const bench = (d, x, y, z, ry) => d.part(b => { b.box(-0.8, 0.8, 0.42, 0.48, -0.25, 0.25, P('wood')); b.box(-0.8, 0.8, 0.55, 0.95, -0.3, -0.24, P('wood')); for (const sx of [-0.65, 0.65]) b.box(sx - 0.04, sx + 0.04, 0, 0.42, -0.22, 0.22, P('woodD')); }, x, y, z, ry);
  const lamp = (d, x, y, z, h = 3.2, col = MAGIC.gold) => { d.part(b => { b.cyl(0, 0, 0, 0.09, h, P('iron'), 6); b.cyl(0, h - 0.1, 0, 0.18, 0.1, P('iron'), 6); }, x, y, z); d.lit(new THREE.OctahedronGeometry(0.22, 0), col, x, y + h + 0.1, z, 0, 0, 0, 1, 1.3, 1); };
  const crate = (d, x, y, z, ry, s = 0.6) => d.part(b => { b.box(-s / 2, s / 2, 0, s, -s / 2, s / 2, P('wood')); b.box(-s / 2 - 0.02, s / 2 + 0.02, s * 0.4, s * 0.55, -s / 2 - 0.02, s / 2 + 0.02, P('woodD')); }, x, y, z, ry);
  const barrel = (d, x, y, z) => d.part(b => { b.cyl(0, 0, 0, 0.3, 0.8, P('wood'), 8, 0.26); b.cyl(0, 0.2, 0, 0.31, 0.05, P('iron'), 8); b.cyl(0, 0.55, 0, 0.31, 0.05, P('iron'), 8); }, x, y, z);
  const bed = (d, x, y, z, ry, w, len) => d.part(b => {          // luống hoa viền đá
    b.box(-len / 2, len / 2, 0, 0.32, -w / 2, w / 2, P('stoneWarmL')); b.box(-len / 2 + 0.1, len / 2 - 0.1, 0.3, 0.4, -w / 2 + 0.1, w / 2 - 0.1, P('soil'));
    const cs = [P('flowerRed'), P('flowerYellow'), P('flowerPink'), P('flowerWhite'), P('rubikB')], nf = Math.round(len * 3), nl = Math.round(len * 2);
    for (let i = 0; i < nf; i++) b.add(new THREE.OctahedronGeometry(0.11, 0), cs[i % 5], -len / 2 + 0.25 + i * (len - 0.5) / Math.max(1, nf - 1), 0.52 + (i % 2) * 0.06, (i % 3 - 1) * w * 0.22);
    for (let i = 0; i < nl; i++) b.add(new THREE.IcosahedronGeometry(0.15, 0), P('leaf'), -len / 2 + 0.3 + i * (len - 0.6) / Math.max(1, nl - 1), 0.45, ((i + 1) % 3 - 1) * w * 0.2);
  }, x, y, z, ry);
  const boat = (d, x, y, z, ry, hull, trim) => {
    d.part(b => {
      b.box(-0.5, 0.5, -0.02, 0.14, -1.0, 1.0, P('woodD')); b.box(-0.6, 0.6, 0.14, 0.4, -1.0, 1.0, hull);
      b.add(new THREE.ConeGeometry(0.6, 0.9, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4), hull, 0, 0.27, 1.45, 0, 0, 0, 1, 0.24, 1);
      b.add(new THREE.ConeGeometry(0.6, 0.7, 4).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), hull, 0, 0.27, -1.3, 0, 0, 0, 1, 0.24, 1);
      b.box(-0.62, -0.5, 0.4, 0.46, -1.0, 1.0, trim); b.box(0.5, 0.62, 0.4, 0.46, -1.0, 1.0, trim); b.box(-0.45, 0.45, 0.3, 0.36, -0.2, 0.2, P('wood'));
      b.cyl(0, 0.4, -1.15, 0.035, 1.1, P('iron'), 5);
    }, x, y, z, ry);
    d.lit(new THREE.OctahedronGeometry(0.2, 0), MAGIC.gold, x - Math.sin(ry) * 1.15, y + 1.6, z - Math.cos(ry) * 1.15, 0, 0, 0, 1, 1.25, 1);
  };
  const flag = (d, x, y, z, ry, col, h = 4.4) => {
    const k = h / 4.4;
    d.part(b => { b.cyl(0, 0, 0, 0.07 * k, h, P('iron'), 6); b.box(0.04 * k, 0.06 * k, h - 2.6 * k, h - 0.1 * k, 0, 1.35 * k, col); b.box(0.04 * k, 0.07 * k, h - 2.6 * k, h - 2.42 * k, 0, 1.35 * k, P('flowerYellow')); }, x, y, z, ry);
  };
  const big = (d, x, y, z, col, h = 3.4) => d.lit(crystalGeo(h, h * 0.2), col, x, y, z);

  // ---------- dựng từng khu → { d, gp } ----------
  const zones = {
    'acad-quay-detail': function* () {
      const d = new Detail('acad-quay-detail', C[0], C[1]), r = rng(0x9a11), gp = new Batch(), Y = QUAY.y;
      yield* trees(d, yield* scatterSteps(110, () => [46.8 + r() * 7.4, -124 + r() * 188], (u, v) => land(u, v, 1) && quayY(u, v) === null && Math.abs(v) > 7.2, 2.5), r, [...GREENS, ...GREENS, MAGIC.gold, MAGIC.violet, P('flowerPink')], 0.45);
      yield;
      yield* bushes(d, yield* scatterSteps(75, () => [46.5 + r() * 8.2, -124 + r() * 188], (u, v) => land(u, v, 1) && quayY(u, v) === null && Math.abs(v) > 6.5, 1.8), r, FLOWER_BUSH);
      yield;
      // Cây chậu & luống hoa tại các góc bến thuyền & chiếu nghỉ (tránh dốc lên, cột đèn & lối cập phà v = 6..14)
      for (const [px, py, pz, col, sc] of [
        [2.6, Y, 55.9, P('leaf'), 1.0], [6.2, Y, 55.9, P('flowerPink'), 0.95], [14.2, Y, 55.9, P('leaf'), 1.0],
        [20.1, Y, 55.9, MAGIC.gold, 1.05], [20.1, Y, 64.6, P('leaf'), 0.95], [1.0, Y, 64.6, P('leafD'), 0.9],
        [-91.5, QUAY.ymid, 48.2, P('leaf'), 1.0], [-95.2, QUAY.ymid, 48.2, MAGIC.violet, 0.95],
      ]) pottedTree(d, px, py, pz, col, sc);
      bed(d, 19.8, Y, 59.5, 1.5708, 1.1, 3.0);
      bed(d, 1.3, Y, 60.5, 1.5708, 1.0, 2.6);
      const hulls = [P('rubikR'), P('rubikY'), P('rubikB'), P('rubikG')];
      [[73, -6], [76, -10.5], [73, 24.5], [77, 21.5], [75, -2.5]].forEach(([u, v], i) => { const [x, z] = toWorld(u, v); if (ctx.terrain.heightAt(x, z) < -0.2 && !(v > -1 && v < 19)) boat(d, v, 0.03, u, (r() - 0.5) * 0.3, hulls[i % 4], P('stoneCreamL')); });
      for (let i = 0; i < 9; i++) crate(d, -6 - i * 2.1 + r(), Y, 62.2 + r() * 0.5, r() * 6, 0.55 + r() * 0.2);
      for (let i = 0; i < 6; i++) barrel(d, -20 - i * 3, Y, 62.4);
      for (let i = 0; i < 4; i++) d.part(b => b.add(new THREE.CircleGeometry(0.9, 9).rotateX(-Math.PI / 2), P('sand'), 0, 0.03, 0), 20 - i * 6, Y, 61.5);   // lưới phơi
      lamp(d, 12, Y, 56.2, 3.4, MAGIC.violet); lamp(d, -30, Y, 62.8, 3.4, MAGIC.ice);
      for (let k = 0; k < 28; k++) quad(gp, -34 + k * 1.6, Y, 60.5, 1.5, 3.6, 0, k % 2 ? P('stoneWarmL') : P('stoneCreamD'));
      kids(d, [[3.6, Y, 58.6, 2.4], [14.4, Y, 59.6, 4.0], [18.8, Y, 58.2, 3.3], [8.2, Y, 60.4, 0.7], [-4.0, quayY(59.2, -4) ?? Y, 59.2, 1.5], [-11.5, quayY(58.8, -11.5) ?? Y, 58.8, 4.5]]);
      return { d, gp };
    },
    'acad-castle-detail': function* () {
      const d = new Detail('acad-castle-detail', C[0], C[1]), r = rng(0x3c41), gp = new Batch();
      const rim = () => {
        const k = r();
        if (k < 0.24) return [47.2 + r() * 6.5, (r() < 0.5 ? -1 : 1) * (16 + r() * 116)];
        if (k < 0.48) return [-112 + r() * 154, (r() < 0.5 ? -1 : 1) * (137.5 + r() * 5.2)];
        if (k < 0.66) return [-122 + r() * 5.5, -125 + r() * 250];
        if (k < 0.82) return [39.2 + r() * 5.5, (r() < 0.5 ? -1 : 1) * (36 + r() * 85)];
        return [-113.5 + r() * 5.8, (r() < 0.5 ? -1 : 1) * (11 + r() * 98)];
      };
      const okTree = (u, v) => land(u, v, 1) && quayY(u, v) === null
        && !(u > 37 && Math.abs(v) < 35) && !(u < -105 && Math.abs(v) < 10)
        && !(v > 117 && v < 136 && u > -91 && u < 37) && !(v < -117 && v > -136 && u > -60 && u < 47)
        && Math.abs(u - 46) > 1.6 && Math.abs(u + 115) > 1.6 && Math.abs(Math.abs(v) - 136) > 1.6
        && [[38, -116.5, 8], [38, 116.5, 8], [-106, -116.5, 7], [-106, 116.5, 8], [46, -136, 5], [46, 136, 5], [-115, -136, 5], [-115, 136, 5]].every(([tu, tv, tr]) => Math.hypot(u - tu, v - tv) > tr);
      yield* trees(d, yield* scatterSteps(135, rim, okTree, 3.0), r, MIX_TREES, 0.45);
      yield;
      yield* bushes(d, yield* scatterSteps(95, rim, okTree, 2.1), r, FLOWER_BUSH);
      yield;
      // Cây chậu lớn & bụi cắt tỉa sát tường trong 3 sân (tránh lối đi, tượng, đài phun, sân tròn, nhà kính)
      const potSpecs = [
        // Sân Đại Sảnh
        [-26.8, 12.0], [26.8, 12.0], [-26.8, 22.0], [26.8, 22.0],
        [-26.8, -28.0], [26.8, -28.0], [-26.8, -48.0], [26.8, -48.0],
        [-18.0, 25.4], [18.0, 25.4], [-18.0, -53.8], [18.0, -53.8],
        // Sân Luyện Đũa (tây)
        [-44.6, 24.5], [-44.6, -92.5], [-104.0, 24.5], [-104.0, -92.5],
        [-44.6, -42.0], [-104.0, -42.0], [-64.0, 24.5], [-84.0, 24.5],
        // Sân Thảo Mộc (đông)
        [44.6, 24.5], [44.6, -92.5], [104.0, 24.5], [104.0, -92.5],
        [44.6, -42.0], [104.0, -42.0], [64.0, 24.5], [84.0, 24.5],
      ];
      for (let pi = 0; pi < potSpecs.length; pi++) { const [vx, uz] = potSpecs[pi]; pottedTree(d, vx, Y0, uz, MIX_TREES[pi % MIX_TREES.length], 1.05); if (pi % 8 === 7) yield; }
      yield;
      for (const [vx, uz] of [
        [-26.8, 4.5], [26.8, 4.5], [-26.8, -14.0], [26.8, -14.0], [-26.8, -36.0], [26.8, -36.0],
        [-44.6, 14.0], [-44.6, -24.0], [-104.0, 14.0], [-104.0, -24.0],
        [44.6, 14.0], [44.6, -24.0], [104.0, 14.0], [104.0, -24.0],
      ]) topiary(d, vx, Y0, uz, P('leaf'), 1.05);
      // 4 tinh thể bay trên cao quanh đài phun + 4 tinh thể ở 2 sân bên (cỡ vừa, không che mặt sân)
      for (const [cx, cy, cz, cc, ch] of [
        [-9.5, Y0 + 6.2, -13, MAGIC.violet, 3.0],
        [9.5, Y0 + 6.2, -13, MAGIC.blue, 3.0],
        [0, Y0 + 6.6, -23, MAGIC.red, 3.2],
        [0, Y0 + 6.6, -3, MAGIC.gold, 3.2],
        [-74, Y0 + 7.2, -8, MAGIC.blue, 3.6],
        [74, Y0 + 7.2, -46, MAGIC.green, 3.6],
        [74, Y0 + 7.0, 14, MAGIC.orange, 3.4],
      ]) big(d, cx, cy, cz, cc, ch);
      // Cờ cột phóng ×φ (cao 4,4 × φ ≈ 7,12 m) quanh Sân Đại Sảnh, 2 sân phụ & cổng ngoài (tránh đè tháp)
      const fc = [P('flowerRed'), P('rubikB'), P('rubikY'), P('rubikG'), MAGIC.violet];
      for (let i = 0; i < 8; i++) { const v = (i % 2 ? 1 : -1) * 21.5, u = -5 - Math.floor(i / 2) * 7.5; flag(d, v, Y0, u, i % 2 ? -Math.PI / 2 : Math.PI / 2, fc[i % 5], 4.4 * PHI); }
      for (const [fx, fz, fry, ci] of [
        [-16, 44.5, 0, 0], [16, 44.5, 0, 1], [-58, 23.5, Math.PI, 2], [58, 23.5, Math.PI, 3],
        [-58, -48.0, 0, 4], [58, -48.0, 0, 0], [-90, 23.5, Math.PI, 1], [90, 23.5, Math.PI, 2],
      ]) flag(d, fx, Y0, fz, fry, fc[ci], 4.4 * PHI);
      yield;
      for (let i = 0; i < 6; i++) bed(d, (i % 2 ? 1 : -1) * 16, Y0, -4 - Math.floor(i / 2) * 8, 1.5708, 1.6, 4.4);
      yield;
      for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; quad(gp, 11.6 * Math.sin(a), Y0, -13 + 11.6 * Math.cos(a), 3.0, 1.9, a, i % 2 ? P('stoneWarmL') : P('stoneCreamD')); }
      for (let i = 0; i < 4; i++) quad(gp, (i % 2 ? 1 : -1) * 21, Y0, -20 - Math.floor(i / 2) * 8, 4.5, 4.5, 0, i % 3 ? P('grass') : P('grassD'));
      kids(d, [[6, Y0, -2, 2.5], [-9, Y0, -5, 0.8], [-3, Y0, 8, 4.1], [9, Y0, -20, 5.2], [-8, Y0, -24, 1.9], [11, Y0, 12, 3.4]]);
      return { d, gp };
    },
    'alley-detail': function* () {
      const d = new Detail('alley-detail', C[0], C[1]), r = rng(0xa11f), gp = new Batch();
      const rim = () => {
        const k = r();
        if (k < 0.72) return [-105 + r() * 145, 136.8 + r() * 7.0];
        if (k < 0.86) return [-106 + r() * 15, 118.5 + r() * 16];
        return [30 + r() * 13, 118.5 + r() * 15];
      };
      const okAlleyRim = (u, v) => land(u, v, 1) && !(u > 28 && u < 37 && v > 122 && v < 133);
      yield* trees(d, yield* scatterSteps(48, rim, okAlleyRim, 4.4), r, MIX_TREES, 0.45);
      yield;
      yield* bushes(d, yield* scatterSteps(40, rim, okAlleyRim, 3.0), r, FLOWER_BUSH);
      yield;
      // Cây chậu nhỏ & luống hoa tại các hốc trống trong phố (tránh lòng đường vc(u) ± hw(u))
      for (const [u, v, col] of [
        [-31, 119.5, P('leaf')], [-34, 119.5, MAGIC.violet], [-37, 119.5, P('flowerPink')],
        [-10, 133.4, P('leaf')], [-18, 133.4, MAGIC.gold], [24, vc(24) - hw(24) - 0.6, P('leafD')],
        [-64, vc(-64) + hw(-64) + 0.6, P('flowerPink')], [-76, vc(-76) - hw(-76) - 0.6, P('leaf')],
      ]) pottedTree(d, v, H(u, v), u, col, 0.82);
      for (let i = 0; i < 12; i++) { const u = 22 - i * 8.6, side = i % 2 ? 1 : -1, v = vc(u) + side * (hw(u) - 0.5); lamp(d, v, H(u, v), u, 3.1, i % 3 ? MAGIC.gold : MAGIC.orange); }
      for (let i = 0; i < 8; i++) {
        const u = 17 - i * 10.5, side = i % 2 ? 1 : -1, v = vc(u) + side * (hw(u) - 0.1), y = H(u, v) + 3.6;
        d.part(b => { b.box(-0.04, 0.04, 0.5, 0.56, 0, 1.4, P('iron')); b.box(-0.05, 0.05, -0.2, 0.46, 0.2, 1.3, [P('rubikR'), P('rubikB'), P('rubikG'), P('rubikY')][i % 4]); b.box(-0.06, 0.06, -0.24, -0.2, 0.18, 1.32, P('brass')); b.box(-0.06, 0.06, 0.46, 0.5, 0.18, 1.32, P('brass')); }, v, y, u, side > 0 ? -Math.PI / 2 : Math.PI / 2);
      }
      yield;
      for (let i = 0; i < 14; i++) { const u = 24 - i * 7.7 + r(), side = i % 2 ? 1 : -1, v = vc(u) + side * (hw(u) - 0.35); if (i % 3 === 0) barrel(d, v, H(u, v), u); else crate(d, v, H(u, v), u, r() * 6, 0.5 + r() * 0.2); }
      for (let i = 0; i < 34; i++) { const u = 24 - i * 3.2, v = vc(u); quad(gp, v, H(u, v), u, 2.2, 3.1, Math.atan2(vc(u + 1) - vc(u - 1), 2), [P('stoneWarmL'), P('stoneCreamD'), '#cdbfa6'][i % 3]); }
      for (let i = 0; i < 6; i++) { const u = 20 - i * 14, side = i % 2 ? 1 : -1, v = vc(u) + side * (hw(u) - 0.5); bed(d, v, H(u, v), u, Math.atan2(vc(u + 1) - vc(u - 1), 2), 0.9, 2.2); }
      kids(d, [[18, 0.5, 4.7], [1, -0.7, 1.6], [-20, 1.1, 3.0], [-38, -0.9, 0.2], [-56, 0.6, 5.2], [-74, -0.3, 2.2]].map(([u, dv, a]) => { const v = vc(u) + dv; return [v, H(u, v), u, a]; }));
      return { d, gp };
    },
    'acad-forest-detail': function* () {
      const d = new Detail('acad-forest-detail', C[0], C[1]), r = rng(0xf0c1), gp = new Batch();
      const curve = new THREE.CatmullRomCurve3(GATE_PATH.map(([u, v]) => new THREE.Vector3(v, 0, u))), samp = curve.getSpacedPoints(60).map(p => [p.z, p.x]);
      const LK = FOREST.lake, away = (u, v, m) => samp.every(([a, b]) => Math.hypot(a - u, b - v) > m) && Math.hypot(u - LK.u, v - LK.v) > LK.r + 7;
      const gen = () => { const a = r() * 6.283, rr = 14 + r() * 112; return [LK.u + Math.sin(a) * rr, LK.v + Math.cos(a) * rr]; };
      const okF = (u, v, m) => forestDist(u, v) < -13 && land(u, v, 0.6) && away(u, v, m);
      yield* trees(d, yield* scatterSteps(145, gen, (u, v) => okF(u, v, 5.2), 3.4), r, [...PINKS, ...GREENS, MAGIC.gold, MAGIC.orange], 0.35);
      yield;
      yield* bushes(d, yield* scatterSteps(85, gen, (u, v) => okF(u, v, 3.5), 2.2), r, [...GREENS, ...PINKS, MAGIC.violet]);
      yield;
      const gr = [P('leaf'), P('grass'), P('leafD'), P('grassD'), MAGIC.violet, P('flowerPink')];
      yield* d.instancedSteps(tuftGeo(), (yield* scatterSteps(180, gen, (u, v) => okF(u, v, 2.7), 1.5)).map(([u, v], i) => [v, H(u, v), u, r() * 6.28, 1.85 + r() * 1.4, gr[i % 6]]));
      yield;
      const mp = yield* scatterSteps(40, gen, (u, v) => okF(u, v, 3.0), 4.2), mc = [MAGIC.pink, MAGIC.violet, MAGIC.blue, MAGIC.gold, MAGIC.green];
      yield* d.instancedSteps(stemGeo(), mp.map(([u, v]) => [v, H(u, v), u, 0, 2.2 + r() * 1.4, null]));
      yield* d.instancedSteps(capGeo(), mp.map(([u, v], i) => [v, H(u, v), u, 0, 2.2 + (i % 3) * 0.65, mc[i % 5]]), { glow: true });
      yield;
      const fcCols = [MAGIC.violet, MAGIC.blue, MAGIC.gold, MAGIC.red, MAGIC.green, MAGIC.pink];
      (yield* scatterSteps(24, gen, (u, v) => okF(u, v, 3.6), 5.2)).forEach(([u, v], i) => big(d, v, H(u, v), u, fcCols[i % 6], 3.4 + r() * 2.2));
      yield;
      for (let i = 0; i < 12; i++) { const [u, v] = samp[3 + i * 4]; if (!land(u, v, 0.5)) continue; const s = i % 2 ? 1 : -1; lamp(d, v + s * 3.8, H(u, v + s * 3.8), u, 3.0, MAGIC.green); }
      yield;
      for (let i = 0; i < 24; i++) { const [u, v] = samp[2 + i * 2]; quad(gp, v + (i % 2 ? 2.6 : -2.6), H(u, v), u, 3.0 + r() * 3, 2.6 + r() * 2.4, r() * 3, i % 3 ? P('grass') : '#9ad46d'); }
      for (let i = 0; i < 10; i++) { const [u, v] = samp[4 + i * 5]; bed(d, v + (i % 2 ? 4.6 : -4.6), H(u, v), u, r() * 3, 1.2, 3); }
      yield;
      kids(d, [0.1, 0.26, 0.4, 0.55, 0.7, 0.85].map((t, i) => { const p = curve.getPointAt(t), tg = curve.getTangentAt(t), off = i % 2 ? -0.9 : 0.9, u = p.z + tg.x * off, v = p.x - tg.z * off; return [v, H(u, v), u, r() * 6.28]; }));
      return { d, gp };
    },
    'acad-village-detail': function* () {
      const d = new Detail('acad-village-detail', C[0], C[1]), r = rng(0x7a22), gp = new Batch();
      const inLots = (u, v) => u > V.u0 - 1.5 && u < V.u1 + 1.5 && v > V.v0 - 1.5 && v < V.v1 + 1.5;
      const inRoad = (u, v) => u > 136.2 && u < 142.8 && v > 29.0 && v < 163.0;
      const keepClear = [
        [133.4, 51.8, 5.2], // giếng làng
        [148.5, 25.2, 4.4], [159.0, 25.2, 4.4], [169.5, 25.2, 4.4],
        [131.0, 39.2, 4.4], [131.0, 64.5, 4.4], [131.0, 76.0, 4.4], [131.0, 92.0, 4.4], [131.0, 108.0, 4.4], [131.0, 124.0, 4.4], [132.0, 146.0, 4.4],
        [181.5, 44.0, 4.4], [181.5, 70.0, 4.4], [181.5, 96.0, 4.4], [181.5, 122.0, 4.4], [181.5, 148.0, 4.4],
        [148.5, 162.5, 4.4], [163.5, 162.5, 4.4],
        [131.4, 46.8, 4.2], [131.4, 84.0, 4.2], [131.4, 116.0, 4.2], [131.6, 136.0, 4.2],
        [182.0, 57.5, 4.2], [182.0, 83.5, 4.2], [182.0, 109.5, 4.2], [182.0, 135.5, 4.2], [156.0, 162.8, 4.2],
        [134.8, 46.2, 3.2], [134.8, 57.4, 3.2], [134.8, 70.2, 3.2], [134.8, 100.0, 3.2], [134.8, 130.0, 3.2], [134.8, 152.5, 3.2],
      ];
      const okV = (u, v) => land(u, v, 1.2) && !inLots(u, v) && !inRoad(u, v) && keepClear.every(([cu, cv, cr]) => Math.hypot(u - cu, v - cv) > cr);
      const gen = () => [118 + r() * 75, 20 + r() * 155];
      yield* trees(d, yield* scatterSteps(145, gen, okV, 3.0), r, MIX_TREES, 0.35);
      yield;
      yield* bushes(d, yield* scatterSteps(95, gen, okV, 2.0), r, FLOWER_BUSH);
      yield;
      // Cây chậu & bụi cắt tỉa dọc ngõ giữa các lô 1–4 (tuyệt đối KHÔNG đụng Lô 0 v=34..54,4)
      for (const vGap of [83.2, 109.2, 135.2]) {
        for (const uPos of [148, 158, 168]) {
          pottedTree(d, vGap - 1.8, V.y, uPos, MIX_TREES[Math.floor((uPos + vGap) % MIX_TREES.length)], 0.85);
        }
      }
      const SC = [P('flowerRed'), P('rubikY'), P('rubikB'), P('rubikG')];
      [[124, 40, 0], [124, 64, 0], [124, 96, 0], [124, 128, 0], [128, 78, 0.4], [179.5, 65, Math.PI], [179.5, 118, Math.PI]].forEach(([u, v, a], i) => {
        if (okV(u, v)) stall(d, v, H(u, v), u, a, SC[i % 4]);
      });
      yield;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2, u = 133.4 + 5.2 * Math.cos(a), v = 51.8 + 5.2 * Math.sin(a); bench(d, v, H(u, v), u, -a + Math.PI / 2); }
      for (const [u, v, ry] of [[126, 48, 0.2], [126, 72, -0.3], [179.5, 52, 0.1], [179.5, 104, -0.2]]) {
        if (okV(u, v)) tableSet(d, v, H(u, v), u, ry);
      }
      yield;
      for (const [u, v] of [[136.6, 42], [136.6, 66], [136.6, 94], [136.6, 122], [136.6, 148], [178.5, 76]]) {
        lamp(d, v, H(u, v), u, 3.1, MAGIC.gold);
      }
      for (let i = 0; i < 10; i++) { const u = 125 + (i % 5) * 12, v = 30 + Math.floor(i / 5) * 118; if (okV(u, v)) bed(d, v, H(u, v), u, 0, 1.4, 3.4); }
      yield;
      for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; quad(gp, 51.8 + 4.0 * Math.sin(a), H(133.4, 51.8), 133.4 + 4.0 * Math.cos(a), 2.4, 1.4, -a, i % 2 ? P('stoneWarmL') : P('stoneCreamD')); }
      yield;
      for (let k = 0; k < 20; k++) quad(gp, V.v0 + 2 + k * 6.2, V.y, V.u0 - 2.5, 5.8, 2.6, 0, k % 2 ? P('stoneWarmL') : '#cdbfa6');
      for (let i = 0; i < 8; i++) { const u = 118 + r() * 20, v = V.v0 + r() * 100; if (land(u, v, 1) && !inLots(u, v)) quad(gp, v, H(u, v), u, 6 + r() * 4, 5 + r() * 3, r() * 3, i % 2 ? P('grass') : '#9ad46d'); }
      yield;
      const UP = V.u0 - 4.0, l0 = k => V.v0 + k * (V.lw + V.gap), g = k => l0(k) + V.lw + V.gap / 2;
      kids(d, [[l0(0) + 9, UP - 0.3, 1.2], [g(1) + 1.5, UP - 1.5, 4.4], [l0(2) + V.lw / 2 + 3, UP - 1.2, 2.6], [g(2) - 1.5, UP - 2.5, 0.3], [l0(3) + 5, UP - 0.6, 5.0], [g(3), UP - 2.2, 3.4]].map(([v, u, a]) => [v, H(u, v), u, a]));
      return { d, gp };
    },
    'trainB-detail': function* () {
      const p0 = at(S_B), top = YB + PLAT_H, d = new Detail('trainB-detail', p0.x, p0.z), r = rng(0x7b2c), gp = new Batch();
      const F = (s, lat) => { const p = at(s); return [p.x - p.tz * lat - p0.x, p.z + p.tx * lat - p0.z, Math.atan2(p.tx, p.tz)]; };
      const LAT = k => SIDE_B * (EDGE + k), gy = (x, z) => Hw(x + p0.x, z + p0.z);
      // Cây rải dày hai bên đường ray & 2 đầu sân ga (tránh lòng ray, sân ga, tháp lâu đài & không lọt vào tường lâu đài)
      const ptsBig = [], ptsSmall = [];
      let tS = performance.now();
      for (let k = 0; k < 5000 && ptsBig.length < 65; k++) {
        if ((k & 31) === 31 && performance.now() - tS > 2.5) { yield; tS = performance.now(); }
        const s = S_B0 - 22 + r() * 90, lat = -SIDE_B * (7.2 + r() * 6.3), [x, z] = F(s, lat);
        if (gy(x, z) < 40 || ptsBig.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 7.5)) continue;
        ptsBig.push([x, z]);
      }
      yield; tS = performance.now();
      for (let k = 0; k < 4000 && ptsSmall.length < 38; k++) {
        if ((k & 31) === 31 && performance.now() - tS > 2.5) { yield; tS = performance.now(); }
        const mode = r();
        let s, lat;
        if (mode < 0.35) { s = S_B0 - 16 + r() * 82; lat = -SIDE_B * (3.2 + r() * 1.3); }
        else if (mode < 0.72) { s = S_B0 - 8 + r() * 60; lat = SIDE_B * (11.2 + r() * 1.4); }
        else if (mode < 0.86) { s = S_B0 - 20 + r() * 16; lat = SIDE_B * (3.2 + r() * 8.2); }
        else { s = S_B1 + 2.5 + r() * 9.5; lat = SIDE_B * (4.0 + r() * 7.0); }
        const [x, z] = F(s, lat);
        if (gy(x, z) < 40 || Math.abs(s - (S_B0 - 17)) < 8 && lat > 9 || Math.abs(s - S_B1) < 6 && lat > 8) continue;
        if (ptsSmall.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 5.5)) continue;
        ptsSmall.push([x, z]);
      }
      yield;
      const tr = [], f1 = [], f2 = [], bsh = [];
      const addT = (list, sMin, sSpan) => list.forEach(([x, z], i) => {
        const s = sMin + r() * sSpan, y = gy(x, z), c = MIX_TREES[i % MIX_TREES.length];
        tr.push([x, y, z, 0, s, null]);
        (r() < 0.45 ? f1 : f2).push([x, y, z, r() * 6.28, s, c]);
        if (i % 2 === 0) bsh.push([x + (r() - 0.5) * 1.4, y, z + (r() - 0.5) * 1.4, r() * 6.28, 0.75 + r() * 0.5, FLOWER_BUSH[i % FLOWER_BUSH.length]]);
      });
      addT(ptsBig, 0.8, 0.75);
      addT(ptsSmall, 0.52, 0.28);
      yield* d.instancedSteps(trunkGeo(), tr); yield* d.instancedSteps(foliageGeo(), f1); yield* d.instancedSteps(roundFoliageGeo(), f2); yield* d.instancedSteps(bushGeo(), bsh);
      yield;
      // Cờ cột cao 5 m & cây chậu trang trí hai đầu & dọc sân ga
      const tfc = [P('rubikR'), P('rubikB'), P('rubikY'), P('rubikG'), MAGIC.violet];
      [-26, -15, -3.5, 3.5, 15, 26].forEach((s0, i) => {
        const [x, z, ry] = F(S_B + s0, LAT(PLAT_W - 0.35));
        flag(d, x, top, z, ry + Math.PI / 2, tfc[i % 5], 5.0);
      });
      yield;
      [-27.0, -25.5, 25.5, 27.0].forEach((s0, i) => {
        const [x, z] = F(S_B + s0, LAT(PLAT_W - 1.0));
        pottedTree(d, x, top, z, MIX_TREES[i % MIX_TREES.length], 0.9);
      });
      yield;
      [-26, -19, -8, 7, 16, 24].forEach(s0 => { const [x, z, ry] = F(S_B + s0, LAT(PLAT_W - 1.5)); bench(d, x, top, z, ry + Math.PI / 2); });
      [-27, -17, -5, 6, 17, 26].forEach((s0, i) => { const [x, z] = F(S_B + s0, LAT(PLAT_W - 0.6)); lamp(d, x, top, z, 3.3, i % 2 ? MAGIC.gold : MAGIC.orange); });
      [-23, -12, 12, 21].forEach(s0 => { const [x, z, ry] = F(S_B + s0, LAT(PLAT_W - 2.0)); bed(d, x, top, z, ry, 1.0, 2.6); });
      yield;
      for (let i = 0; i < 6; i++) { const [x, z, ry] = F(S_B - 13 + i * 5.2 + r(), LAT(PLAT_W - 1.0)); crate(d, x, top, z, ry + r() * 3, 0.5 + r() * 0.3); }
      for (let k = 0; k < 28; k++) { const [x, z, ry] = F(S_B - 27 + k * 2, LAT(0.2)); quad(gp, x, top, z, 0.4, 2.0, ry, '#f3c640'); }
      yield;
      for (let k = 0; k < 28; k++) for (const j of [0, 1]) { const [x, z, ry] = F(S_B - 27 + k * 2, LAT(1.5 + j * 1.5)); quad(gp, x, top, z, 1.4, 1.95, ry, (k + j) % 2 ? P('stoneWarmL') : P('stoneCreamD')); }
      [S_B - 14, S_B - 6, S_B + 3, S_B + 11, S_B + 18, S_B - 21].forEach((s, i) => { const [x, z] = F(s, LAT(1.2 + (i % 3) * 0.4)); kidBuilder(d, x, top, z, r() * 6.28, [P('rubikR'), P('rubikB'), P('rubikY')][i % 3]); });
      return { d, gp };
    },
  };

  function* buildSteps() {
    if (groups.length || pending.length) return;
    for (const [name, f] of Object.entries(zones)) {
      try {
        const res = f(), { d, gp } = res && typeof res.next === 'function' ? yield* res : res;
        yield;
        const g = d.finishSteps ? yield* d.finishSteps() : d.finish();
        yield;
        if (gp.list.length) { const m = new THREE.Mesh(yield* gp.buildSteps(180), patchMat()); m.name = name + '-pave'; m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); g.add(m); }
        g.userData.draws = g.children.length; g.name = name + '-2'; pending.push({ name, g });
        ctx.scene.add(g); groups.push(g);
      } catch (e) { console.error('[detail+]', name, e); }
      yield;
    }
  }
  function build() { for (const _ of buildSteps()); }
  function update(dt) {   // gắn vào group '<khu>-detail' của bản chính khi nó đã dựng xong (khu dựng muộn: thử lại mỗi 5 s)
    if (!pending.length || (tAttach -= dt) > 0) return; tWait += 1; tAttach = tWait > 25 ? 5 : 1;
    const want = new Map(pending.map(p => [p.name, p])), found = new Map();
    ctx.scene.traverse(o => { if (o.userData && o.userData.detail && want.has(o.name) && o !== want.get(o.name).g && !found.has(o.name)) found.set(o.name, o); });
    for (const [name, tgt] of found) { const p = want.get(name); for (const c of [...p.g.children]) tgt.attach(c); ctx.scene.remove(p.g); groups.splice(groups.indexOf(p.g), 1); pending.splice(pending.indexOf(p), 1); }
  }
  function unbuild() { for (const g of groups) { ctx.scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } groups = []; pending = []; tWait = 0; }
  return { build, buildSteps, unbuild, update };
}
