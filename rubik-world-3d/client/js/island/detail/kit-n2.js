// detail/kit.js — Bộ dựng chung cho lớp chi tiết đợt 2 (detail-layer.js): mỗi khu 1 Group '<khu>-detail' (userData.detail = true).
// Quy ước: vật tĩnh gộp 1 mesh tô màu đỉnh (Batch + matV, màu PAL); vật lặp nhiều (cỏ, rêu…) = InstancedMesh (userData.itemR);
// không collider mới (không chặn đường đi); seed cố định (mulberry32); mọi khoảng cách theo φ (2,6 · 4,2 · 6,8 · 11 m…).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from '../decor.js';
import { toon, addOutline } from '../style.js';
import { PAL, matV } from '../sample/palette.js';
import { TEMPLE_C } from '../layout.js';

export const PHI = (1 + Math.sqrt(5)) / 2;
// màu concept (hex trong chi-tiet.json) → bảng PAL
export const C = {
  yellow: PAL.flowerYellow.hex, orange: PAL.rubikO.hex, red: PAL.rubikR.hex, blue: PAL.rubikB.hex, green: PAL.leaf.hex, greenL: PAL.grass.hex, greenD: PAL.leafD.hex,
  wood: PAL.wood.hex, woodD: PAL.woodD.hex, stone: PAL.rockSea.hex, stoneW: PAL.stoneWarm.hex, stoneWD: PAL.stoneWarmD.hex, white: PAL.rubikW.hex, cream: PAL.stoneCream.hex,
  creamD: PAL.stoneCreamD.hex, rock: PAL.rock.hex, rubikG: PAL.rubikG.hex, soil: PAL.soil.hex, sand: PAL.sand.hex, flowerRed: PAL.flowerRed.hex, flowerPink: PAL.flowerPink.hex,
  roof: PAL.roof.hex, roofD: PAL.roofD.hex, iron: PAL.iron.hex, brass: PAL.brass.hex, skin: '#f0c9a0',
};
export const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ctx: ctx của ocean.js · name: id khu · seed: số cố định · opt.zone: [x0,z0,x1,z1] · opt.isBuilt: (x,z,m)→bool (town-buildings) · opt.avoid: (x,z,r)→bool (true = cấm)
export function createDetail(ctx, name, seed, opt = {}) {
  const rnd = mulberry32(seed), b = new Batch(name + '-detail'), glow = new Batch(name + '-glow'), occ = [], insts = [], group = new THREE.Group();
  group.name = name + '-detail'; group.userData.detail = true;
  const H = (x, z) => ctx.terrain.heightAt(x, z), Z = opt.zone;
  const blockedBy = (x, z, r) => {
    for (const c of ctx.colliders) if (c && c.r !== undefined && Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
    for (const q of ctx.boxes) if (x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) return true;
    return false;
  };
  const d = {
    rnd, b, glow, H, group, occ, insts, C,
    r2: (a, c) => a + (c - a) * rnd(),
    pick: arr => arr[Math.floor(rnd() * arr.length)],
    // chỗ đặt hợp lệ: trong khu, trên đất liền, không đè công trình/lối/collider/vật đã đặt (bán kính r)
    free(x, z, r = 0.6, ignoreOcc = false) {
      if (Z && (x < Z[0] + r || x > Z[2] - r || z < Z[1] + r || z > Z[3] - r)) return false;
      if (H(x, z) < 0.35) return false;
      if (opt.isBuilt && opt.isBuilt(x, z, r)) return false;
      if (opt.avoid && opt.avoid(x, z, r)) return false;
      if (blockedBy(x, z, r)) return false;
      if (!ignoreOcc) for (const o of occ) if (Math.hypot(x - o[0], z - o[1]) < r + o[2]) return false;
      return true;
    },
    claim(x, z, r) { occ.push([x, z, r]); },
    // thử tối đa `tries` lần lấy mẫu sampler() → [x,z]; trả về [x,z] đầu tiên hợp lệ (đã giữ chỗ) hoặc null
    spot(r, sampler, tries = 60) {
      for (let i = 0; i < tries; i++) { const p = sampler(); if (d.free(p[0], p[1], r)) { occ.push([p[0], p[1], r]); return p; } }
      return null;
    },
    // InstancedMesh gộp các bản sao cùng 1 hình: items = [{x,y,z,s,ry,col}] · itemR = bán kính 1 vật (perf.js cắt xa)
    inst(geo, items, itemR, { shadow = false, mat = null } = {}) {
      if (!items.length) return null;
      const im = new THREE.InstancedMesh(geo, mat || toon('#ffffff'), items.length), o = new THREE.Object3D(), c = new THREE.Color();
      items.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.ry || 0, 0); o.scale.setScalar(q.s || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(q.col || '#ffffff')); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = shadow; im.receiveShadow = true; im.userData.itemR = itemR; im.computeBoundingSphere(); im.name = name + '-detail-inst'; insts.push(im); return im;
    },
    // đóng gói: mesh tĩnh gộp (+ viền) + các InstancedMesh → group → parent
    finish(parent, { outline = true } = {}) {
      const m = b.mesh(matV(), true);
      if (m) { m.name = name + '-detail-static'; if (outline) addOutline(m); group.add(m); }
      const gm = glow.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), false);   // vật tự sáng (nấm, đá tiên): 1 mesh gộp không đổ bóng
      if (gm) { gm.name = name + '-detail-glow'; group.add(gm); }
      for (const im of insts) group.add(im);
      console.info('[detail] ' + name + ' tris=' + Math.round(b.tris) + ' inst=' + insts.map(i => i.count).join('+')); parent.add(group); return group;
    },
  };
  return d;
}

// ---------- hình dựng sẵn (toạ độ thế giới; y = mặt đất) ----------
const geoCache = new Map();
export const cached = (k, f) => { if (!geoCache.has(k)) geoCache.set(k, f()); return geoCache.get(k); };

// cụm cỏ xavan (5 lá nón nghiêng) — gốc y=0, cao ~0,6
export const tuftGeo = () => cached('tuft', () => {
  const g = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, h = 0.5 + (i % 2) * 0.18; g.push(new THREE.ConeGeometry(0.07, h, 3).translate(0, h / 2, 0).rotateZ(Math.cos(a) * 0.28).rotateX(Math.sin(a) * 0.28).translate(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1)); }
  return mergeGeometries(g);
});
// dương xỉ (6 lá cong ra) — cao ~0,5, rộng ~0,8
export const fernGeo = () => cached('fern', () => {
  const g = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.push(new THREE.ConeGeometry(0.09, 0.62, 3).translate(0, 0.31, 0).rotateZ(0.95).translate(0.1, 0, 0).rotateY(a)); }
  return mergeGeometries(g);
});
// nấm phát sáng nhỏ
export const mushGeo = () => cached('mush', () => mergeGeometries([new THREE.CylinderGeometry(0.05, 0.07, 0.3, 5).translate(0, 0.15, 0), new THREE.SphereGeometry(0.19, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1).translate(0, 0.3, 0)]));

// ----- Batch helpers -----
export function rock(b, x, y, z, s, col = C.stone, ry = 0) { b.push(new THREE.DodecahedronGeometry(1, 0), col, x, y + 0.45 * s, z, ry, 0.15, 0, s * 1.15, s * 0.78, s * 0.95); }
// cây keo tán dẹt (xavan): thân + 2 cành + tán dẹt 2 tầng
export function acacia(b, x, y, z, s, col = C.green) {
  b.cyl(0.1 * s, 0.17 * s, 2.5 * s, x, y, z, C.wood, 5, 0, 0.1);
  b.cyl(0.07 * s, 0.1 * s, 1.1 * s, x + 0.5 * s, y + 1.8 * s, z, C.wood, 4, 0, 0, -0.8); b.cyl(0.07 * s, 0.1 * s, 1.0 * s, x - 0.4 * s, y + 1.9 * s, z + 0.2 * s, C.wood, 4, 0, 0.3, 0.7);
  b.ball(1, x + 0.1 * s, y + 3.0 * s, z, col, 2.1 * s, 0.42 * s, 1.8 * s); b.ball(1, x - 0.3 * s, y + 3.35 * s, z + 0.1 * s, C.greenL, 1.4 * s, 0.34 * s, 1.2 * s);
}
// rào gỗ dài ~2,6 m cao 1 m: 2 cột + 2 thanh ngang (ry: hướng dọc rào)
export function fence(b, x, y, z, ry, len = 2.6) {
  b.group(x, y, z, ry, () => { for (const s of [-1, 1]) b.box(0.12, 1.0, 0.12, s * len / 2, 0, 0, C.woodD); for (const h of [0.4, 0.78]) b.box(len, 0.09, 0.07, 0, h, 0, C.wood); });
}
// chậu hoa đá 0,6 × 0,5 × 0,6: chậu trắng + cụm xanh + 3 hoa
export function pot(b, x, y, z, col = C.flowerRed) {
  b.cyl(0.26, 0.2, 0.28, x, y, z, C.white, 8); b.ball(0.27, x, y + 0.4, z, C.green, 1, 0.8, 1);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; b.ball(0.07, x + Math.cos(a) * 0.16, y + 0.58, z + Math.sin(a) * 0.16, col); }
}
// bé học sinh nhỏ (cao 1,6·… ≈ 1,2 m dáng chibi): thân áo màu, đầu, 2 chân, ba lô
export function kid(b, x, y, z, ry, shirt) {
  b.group(x, y, z, ry, () => {
    for (const s of [-1, 1]) b.box(0.14, 0.5, 0.16, s * 0.1, 0, 0, C.stoneWD);
    b.box(0.4, 0.5, 0.26, 0, 0.5, 0, shirt); b.ball(0.18, 0, 1.2, 0, C.skin); b.box(0.3, 0.09, 0.3, 0, 1.3, 0, C.woodD);
    b.box(0.26, 0.34, 0.12, 0, 0.58, -0.2, C.yellow === shirt ? C.blue : C.yellow);
    for (const s of [-1, 1]) b.box(0.09, 0.4, 0.1, s * 0.26, 0.56, 0, shirt);
  });
}
// đèn đá (tōrō đơn giản) 0,6 × 1,4 × 0,6
export function stoneLamp(b, x, y, z, col = C.cream) {
  b.cyl(0.28, 0.32, 0.18, x, y, z, C.creamD, 6); b.cyl(0.1, 0.12, 0.55, x, y + 0.18, z, col, 6); b.cyl(0.27, 0.22, 0.1, x, y + 0.72, z, C.creamD, 6);
  b.box(0.3, 0.26, 0.3, x, y + 0.82, z, '#ffd36e', Math.PI / 4); b.cone(0.42, 0.3, x, y + 1.08, z, C.creamD, 6); b.ball(0.08, x, y + 1.45, z, col);
}
// phượng/cây tán tròn kiểu low-poly: thân + 2–3 khối tán
export function roundTree(b, x, y, z, s, col, col2) {
  b.cyl(0.14 * s, 0.22 * s, 2.0 * s, x, y, z, C.woodD, 5);
  b.ball(1, x, y + 3.0 * s, z, col, 1.5 * s, 1.2 * s, 1.5 * s); b.ball(1, x + 0.9 * s, y + 2.6 * s, z + 0.3 * s, col2 || col, 1.0 * s, 0.85 * s, 1.0 * s); b.ball(1, x - 0.7 * s, y + 3.5 * s, z - 0.4 * s, col2 || col, 0.95 * s, 0.8 * s, 0.95 * s);
}
export function palmTree(b, x, y, z, s, ry) {
  b.group(x, y, z, ry, () => {
    b.cyl(0.1 * s, 0.2 * s, 5.0 * s, 0.25 * s, 0, 0, C.wood, 6, 0, 0, -0.1);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.push(new THREE.IcosahedronGeometry(1, 0), i % 2 ? C.green : C.greenL, 0.45 * s + Math.cos(a) * 1.0 * s, 4.95 * s - 0.15 * s, Math.sin(a) * 1.0 * s, -a, 0, -0.32, 1.3 * s, 0.1 * s, 0.38 * s); }
    b.ball(0.2 * s, 0.45 * s, 4.9 * s, 0.1 * s, C.woodD);
  });
}

// phướn: cột 3 m + cờ tam giác/chữ nhật 0,6 × 0,9 (màu)
export function banner(b, x, y, z, ry, col) {
  b.group(x, y, z, ry, () => { b.cyl(0.05, 0.07, 3.0, 0, 0, 0, C.iron, 5); b.box(0.6, 0.9, 0.04, 0.34, 1.95, 0, col); b.ball(0.08, 0, 3.05, 0, C.brass); });
}
// bồn hoa gỗ dài 2,6 × 0,5 × 1: khung gỗ + đất + hàng hoa
export function bed(b, x, y, z, ry, cols) {
  b.group(x, y, z, ry, () => {
    b.box(2.6, 0.4, 1.0, 0, 0, 0, C.woodD); b.box(2.4, 0.1, 0.8, 0, 0.38, 0, C.soil);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.ball(0.17, -1.0 + i * 0.4, 0.62, s * 0.2, cols[(i + (s > 0 ? 1 : 0)) % cols.length], 1, 0.9, 1);
    b.ball(0.5, 0, 0.5, 0, C.green, 2.4, 0.4, 0.8);
  });
}
// ô dù biển (cao 2,4, tán Ø 2,6) + cọc
export function umbrella(b, x, y, z, col, lean = 0.08) {
  b.cyl(0.04, 0.05, 2.3, x, y, z, C.white, 5, 0, 0, lean);
  b.push(new THREE.ConeGeometry(1.3, 0.55, 8), col, x - lean * 1.1, y + 2.3, z, 0); b.ball(0.07, x - lean * 1.1, y + 2.62, z, C.white);
}
// ghế nằm 1,8 × 0,4 × 0,6 (khung trắng, đệm màu, lưng nghiêng)
export function lounger(b, x, y, z, ry, col) {
  b.group(x, y, z, ry, () => { b.box(0.6, 0.12, 1.2, 0, 0.22, 0.3, C.white); b.box(0.56, 0.1, 0.62, 0, 0.3, -0.7, C.white, 0, -0.55); b.box(0.5, 0.05, 1.0, 0, 0.35, 0.3, col); for (const [u, v] of [[-.24, 0.8], [.24, 0.8], [-.24, -0.2], [.24, -0.2]]) b.box(0.05, 0.22, 0.05, u, 0, v, C.white); });
}

// ---------- khung Đền Tri Thức (khu I + Rừng Thiền): gốc TEMPLE_C, +v hướng về Trường Rubik, xoay π/4 (giống zone-zen.js / temple.js) ----------
const ROT = Math.PI / 4, CR = Math.cos(ROT), SR = Math.sin(ROT), [TX, TZ] = TEMPLE_C;
export const TF = {
  rot: ROT, x: TX, z: TZ,
  W: (u, v) => [TX + u * CR + v * SR, TZ - u * SR + v * CR],
  L: (x, z) => { const dx = x - TX, dz = z - TZ; return [dx * CR - dz * SR, dx * SR + dz * CR]; },
  // đặt nhóm theo (u,v) trong khung: hướng ry cục bộ (0 = +z cục bộ nhìn về +v)
  at(b, u, y, v, ry, fn) { const [x, z] = TF.W(u, v); b.group(x, y, z, ry + ROT, fn); },
};
// khung gỗ cổng torii màu Rubik: 2 cột xếp khối vuông 0,5 m (6 màu Rubik), 2 xà (kasagi + nuki), rộng 3 m cao 3,6 m
export function rubikTorii(b, x, y, z, ry) {
  const cols = [C.red, C.yellow, C.blue, C.rubikG, C.orange, C.white];
  b.group(x, y, z, ry, () => {
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.box(0.5, 0.5, 0.5, s * 1.25, i * 0.5, 0, cols[(i + (s > 0 ? 2 : 0)) % 6]);
    for (let i = 0; i < 6; i++) b.box(0.5, 0.42, 0.42, -1.25 + i * 0.5 + 0.0, 2.7, 0, cols[(i + 1) % 6]);   // xà nuki (hàng khối ngang)
    b.box(3.6, 0.28, 0.5, 0, 3.2, 0, C.red); b.box(3.0, 0.22, 0.4, 0, 3.5, 0, C.roofD); for (const s of [-1, 1]) b.box(0.4, 0.24, 0.5, s * 1.9, 3.34, 0, C.red, 0, 0, s * 0.12);
  });
}

// ---------- vòng 2: lát đá, bồn hoa lớn, dây cờ, cột đèn, chòi ----------
// dải gạch 2 màu (bàn cờ) hình chữ nhật trục ry, ô cạnh t, dày 3 cm nổi trên mặt đất (y = mặt phẳng nền khu)
export function tileStrip(b, cx, y, cz, w, l, ry, c1, c2, t = 1.2) {
  b.group(cx, y, cz, ry, () => { const nu = Math.round(w / t), nv = Math.round(l / t); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) b.box(t - 0.06, 0.035, t - 0.06, (i - (nu - 1) / 2) * t, 0, (j - (nv - 1) / 2) * t, (i + j) % 2 ? c1 : c2); });
}
// vòng lát gạch xen màu quanh tâm (r0..r1), n cung
export function tileRing(b, x, y, z, r0, r1, n, c1, c2, sx = 1, sz = 1) {
  for (let i = 0; i < n; i++) b.push(new THREE.RingGeometry(r0, r1, 3, 1, i / n * Math.PI * 2, Math.PI * 2 / n * 0.94).rotateX(-Math.PI / 2), i % 2 ? c1 : c2, x, y, z, 0, 0, 0, sx, 1, sz);
}
// bồn hoa lớn nhiều màu (w × d): viền gỗ + đất + lưới bóng hoa 3 màu thấy rõ từ trên cao
export function bigBed(b, x, y, z, ry, w, d, cols) {
  b.group(x, y, z, ry, () => {
    b.box(w, 0.4, d, 0, 0, 0, C.woodD); b.box(w - 0.3, 0.1, d - 0.3, 0, 0.38, 0, C.soil);
    const nu = Math.floor((w - 0.6) / 0.5), nv = Math.floor((d - 0.6) / 0.5);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) b.ball(0.2, (i - (nu - 1) / 2) * 0.5, 0.62, (j - (nv - 1) / 2) * 0.5, cols[(i + Math.floor(j / 2)) % cols.length], 1, 0.85, 1);
  });
}
// dây cờ giữa 2 điểm (cao y), n lá cờ tam giác nhỏ nhiều màu, võng giữa
export function bunting(b, x1, z1, x2, z2, y, cols, n = 9) {
  const L = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(x2 - x1, z2 - z1);
  for (let i = 0; i <= n; i++) { const t = i / n, sag = Math.sin(t * Math.PI) * 0.45, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
    b.box(0.03, 0.03, L / n + 0.05, x - (x2 - x1) / n * 0.5 * 0, y - sag, z, C.iron, ry);
    if (i < n) b.push(new THREE.ConeGeometry(0.17, 0.4, 3).rotateX(Math.PI), cols[i % cols.length], x + (x2 - x1) / n * 0.5, y - sag - 0.26, z + (z2 - z1) / n * 0.5, ry, 0, 0, 1, 1, 0.2); }
}
// cột đèn đường: trụ sắt + chụp đèn sáng
export function lampPost(b, x, y, z, h = 3.2) { b.cyl(0.06, 0.09, h, x, y, z, C.iron, 6); b.cyl(0.18, 0.1, 0.12, x, y + h, z, C.iron, 6); b.ball(0.2, x, y + h + 0.25, z, '#ffe3a0'); b.cone(0.26, 0.2, x, y + h + 0.4, z, C.iron, 6); }
// chòi lá tròn mái rơm
export function thatchHut(b, x, y, z, r, ry) {
  b.group(x, y, z, ry, () => { b.cyl(r + 0.2, r + 0.28, 0.25, 0, 0, 0, C.stoneW, 10); b.cyl(r, r, 1.9, 0, 0.25, 0, C.cream, 10); b.box(0.8, 1.4, 0.1, 0, 0.25, r + 0.02, C.woodD); b.cone(r * 1.7, r * 1.15, 0, 2.15, 0, '#c99a52', 10); b.cone(r * 1.2, 0.5, 0, 2.15 + r * 1.0, 0, '#b5873f', 8); });
}
// cabana (4 cột, mái vải sọc, giường) ~ 3 × 2,6 × 3
export function cabana(b, x, y, z, ry, col) {
  b.group(x, y, z, ry, () => { b.box(3.0, 0.2, 3.0, 0, 0, 0, C.wood);
    for (const [u, v] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) b.cyl(0.06, 0.06, 2.4, u, 0.2, v, C.white, 5);
    b.box(3.4, 0.1, 3.4, 0, 2.6, 0, col); b.hip(3.6, 0.5, 3.6, 0, 2.7, 0, C.white); b.box(2.0, 0.3, 1.2, 0, 0.2, -0.4, C.white); b.box(2.0, 0.12, 1.2, 0, 0.5, -0.4, col); });
}
