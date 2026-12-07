// detail/H-plus.js — Lớp nâng cấp mật độ khu H (Resort Biển Xanh):
//  1) Mảng mặt đất màu gộp (H-plus-grass, polygonOffset): sàn cát liền quanh 4 mặt hồ bơi, lối ván gỗ liền mạch tách cỏ/cát,
//     lối lát đá 2 tông dọc dãy bungalow, 2 sân bóng chuyền bãi cỏ, thảm cỏ chuyển tiếp tự nhiên.
//  2) Ô dù sọc 2 màu + ghế nằm dày quanh cả 2 bờ hồ bơi, 6 cabana gỗ 4 cột có rèm, phao & bóng nước, lưới bóng chuyền.
//  3) Áo mặt tiền cho 12 bungalow (cửa chớp gỗ, bậu hoa, thềm/mái hiên, ống khói, hàng rào nhiều màu) + dây leo/ô dù/pergola khách sạn.
//  4) Bụi, cỏ & dương xỉ InstancedMesh gộp (userData.itemR = 4.24 m), giữ <= 7 draw calls ở mức 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, shade, matV } from '../standard.js';
import { C, PHI, mulberry32, fernGeo, palmTree, lounger, pot } from './kit-n2.js';

const P2 = PHI * PHI;
const cachedGeo = new Map();
const getGeo = (k, fn) => { if (!cachedGeo.has(k)) cachedGeo.set(k, fn()); return cachedGeo.get(k); };

// Bụi nhiệt đới gọn vừa (~0,85 m × 0,55 m, không che cửa nhà)
const tropBushGeo = () => getGeo('h-bush', () => {
  const parts = [
    new THREE.DodecahedronGeometry(0.36, 0).scale(1.18, 0.72, 1.12).translate(0, 0.24, 0),
    new THREE.DodecahedronGeometry(0.26, 0).scale(1.05, 0.75, 1.05).translate(0.26, 0.19, 0.12),
    new THREE.DodecahedronGeometry(0.24, 0).scale(1.08, 0.72, 1.0).translate(-0.24, 0.17, -0.14),
  ];
  return mergeGeometries(parts.map(g => g.toNonIndexed()));
});

// Khóm cỏ nhiệt đới mảnh (7 lá thấp tự nhiên trên bãi cỏ & ven cát)
const lawnTuftGeo = () => getGeo('h-lawn-tuft', () => {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + (i % 2) * 0.2;
    const h = 0.36 + (i % 3) * 0.1;
    const g = new THREE.ConeGeometry(0.05, h, 3)
      .translate(0, h / 2, 0)
      .rotateZ(0.32 + (i % 2) * 0.14)
      .translate(0.07, 0, 0)
      .rotateY(a);
    parts.push(g.toNonIndexed());
  }
  return mergeGeometries(parts);
});

// Ô dù biển sọc 2 màu (8 múi xen kẽ, cao 2,4 m, tán Ø 2,7 m)
export function stripedUmbrella(b, x, y, z, col1, col2, lean = 0.06) {
  b.cyl(0.045, 0.055, 2.32, x, y, z, C.white, 5, 0, 0, lean);
  const cx = x - lean * 1.1, cy = y + 2.32;
  for (let i = 0; i < 8; i++) {
    const seg = new THREE.ConeGeometry(1.36, 0.56, 1, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4);
    b.push(seg, i % 2 ? col1 : col2, cx, cy, z, 0);
  }
  b.ball(0.08, cx, cy + 0.32, z, C.white);
}

// Cabana gỗ 4 cột có mái rèm kem + đệm đôi (khớp concept H)
function woodCabana(b, x, y, z, ry, accentCol) {
  b.group(x, y, z, ry, () => {
    b.box(3.0, 0.18, 3.0, 0, 0, 0, C.wood);
    b.box(3.06, 0.06, 3.06, 0, 0.15, 0, C.woodD);
    for (const [u, v] of [[-1.36, -1.36], [1.36, -1.36], [-1.36, 1.36], [1.36, 1.36]]) {
      b.cyl(0.065, 0.075, 2.38, u, 0.18, v, C.woodD, 6);
    }
    // Thanh xà trên & mái kem + diềm màu
    b.box(3.1, 0.1, 3.1, 0, 2.52, 0, accentCol);
    b.hip(3.45, 0.55, 3.45, 0, 2.62, 0, PAL.stoneCreamL.hex);
    // Đệm nằm đôi bên trong + gối
    b.box(2.1, 0.26, 1.35, 0, 0.18, -0.35, C.white);
    b.box(2.02, 0.1, 1.28, 0, 0.44, -0.35, PAL.sand.hex);
    for (const s of [-0.55, 0.55]) b.box(0.55, 0.12, 0.36, s, 0.54, -0.82, accentCol);
  });
}

// Bộ gộp mảng mặt đất phẳng 2 cm với màu đỉnh & polygonOffset (1 draw call H-plus-grass)
function createGroundPatches(name, group) {
  const geos = [];
  const _c = new THREE.Color();
  const pushGeo = (g, hex) => {
    const ng = g.index ? g.toNonIndexed() : g;
    const n = ng.attributes.position.count;
    const col = new Float32Array(n * 3);
    _c.set(hex);
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(ng);
  };
  const pushDisc = (x, y, z, rx, rz, hex, h = 0.014, seg = 14, ry = 0) => {
    const g = new THREE.CylinderGeometry(1, 1.03, h, seg, 1);
    g.rotateY(ry);
    g.scale(rx, 1, rz);
    g.translate(x, y + h / 2, z);
    pushGeo(g, hex);
  };
  const pushBox = (x, y, z, w, d, hex, h = 0.014, ry = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.rotateY(ry);
    g.translate(x, y + h / 2, z);
    pushGeo(g, hex);
  };
  const build = () => {
    if (!geos.length) return null;
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    const mat = matV().clone();
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = -1;
    mat.polygonOffsetUnits = -1;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = name + '-plus-grass';
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.userData.noCollide = true;
    group.add(mesh);
    return mesh;
  };
  return { pushDisc, pushBox, build };
}

// Lưới bóng chuyền bãi cát
function volleyNet(b, x, y, z, ry) {
  b.group(x, y, z, ry, () => {
    for (const s of [-1, 1]) b.cyl(0.065, 0.075, 2.2, s * 2.3, 0, 0, C.woodD, 6);
    b.box(4.6, 0.72, 0.04, 0, 1.34, 0, C.cream);
    b.box(4.7, 0.08, 0.06, 0, 2.06, 0, C.white);
    b.box(4.7, 0.06, 0.06, 0, 1.32, 0, C.white);
  });
}

// Bóng bãi biển 3 màu
function beachBall(b, x, y, z) {
  b.ball(0.28, x, y + 0.28, z, PAL.rubikR.hex);
  b.ball(0.29, x + 0.04, y + 0.28, z, PAL.flowerYellow.hex, 0.55, 0.96, 0.55);
  b.ball(0.29, x - 0.04, y + 0.28, z, PAL.rubikB.hex, 0.55, 0.96, 0.55);
}

// Áo mặt tiền bungalow: cửa chớp gỗ, bậu hoa, thềm/mái hiên, ống khói, hàng rào sân trước
function addBungalowFacade(b, x, y, z, isNorth, isTypeA, withPicketFence, idx) {
  const dir = isNorth ? 1 : -1;
  const ry = isNorth ? 0 : Math.PI;
  const wallZ = isTypeA ? 2.58 : 2.28;
  const winDx = isTypeA ? [-2.4, 2.4] : [-2.2, 2.2];
  const winY = isTypeA ? 1.05 : 1.02;
  const flCols = [PAL.flowerRed.hex, PAL.flowerYellow.hex, PAL.flowerPink.hex];

  b.group(x, y, z, ry, () => {
    // Thềm đá cửa chính + mái hiên gỗ nhỏ
    b.box(1.38, 0.16, 0.76, 0, 0, wallZ + 0.34, PAL.stoneWarm.hex);
    b.box(1.48, 0.11, 0.68, 0, 2.08, wallZ + 0.30, C.woodD);
    for (const s of [-0.62, 0.62]) b.box(0.08, 2.0, 0.08, s, 0.16, wallZ + 0.56, C.wood);

    // Cửa chớp gỗ hai bên từng cửa sổ & bậu hoa gỗ dưới cửa sổ
    for (let wi = 0; wi < winDx.length; wi++) {
      const wx = winDx[wi];
      for (const s of [-1, 1]) {
        b.box(0.3, 0.92, 0.07, wx + s * 0.68, winY, wallZ + 0.02, C.wood);
        b.box(0.22, 0.78, 0.08, wx + s * 0.68, winY + 0.07, wallZ + 0.03, C.woodD);
      }
      // Bậu hoa gỗ + tán xanh + hoa 3 màu
      b.box(1.18, 0.28, 0.32, wx, 0.22, wallZ + 0.18, C.woodD);
      b.ball(0.28, wx, 0.56, wallZ + 0.2, PAL.leaf.hex, 1.9, 0.55, 0.65);
      for (let f = -1; f <= 1; f++) {
        b.ball(0.085, wx + f * 0.34, 0.68, wallZ + 0.22, flCols[(idx + wi + f + 3) % 3]);
      }
    }

    // Ống khói đá trên mái
    const cxOff = isTypeA ? -2.2 : 2.1;
    const cyTop = isTypeA ? 3.2 : 2.9;
    b.box(0.56, 1.35, 0.56, cxOff, cyTop, -0.55, PAL.stoneWarm.hex);
    b.box(0.68, 0.14, 0.68, cxOff, cyTop + 1.32, -0.55, PAL.stoneWarmD.hex);

    // Hàng rào gỗ nhiều màu trước sân bungalow phía tây (chừa lối cổng 1.8 m ở giữa; căn đầu thêm 2 cánh bên)
    if (withPicketFence) {
      const pCols = [PAL.rubikR.hex, PAL.rubikY.hex, PAL.rubikB.hex, PAL.rubikG.hex, PAL.rubikO.hex];
      const fz = wallZ + 1.15;
      for (const side of [-1, 1]) {
        b.box(2.55, 0.07, 0.06, side * 2.25, 0.44, fz, C.wood);
        b.box(2.55, 0.07, 0.06, side * 2.25, 0.2, fz, C.wood);
        for (let k = 0; k < 6; k++) {
          const px2 = side * (1.05 + k * 0.46);
          b.box(0.14, 0.68, 0.07, px2, 0, fz, pCols[(k + idx) % pCols.length]);
        }
      }
      if (idx === 0) {
        for (const side of [-1, 1]) {
          b.box(0.06, 0.07, 1.8, side * 3.5, 0.44, fz - 0.9, C.wood);
          b.box(0.06, 0.07, 1.8, side * 3.5, 0.2, fz - 0.9, C.wood);
          for (let k = 0; k < 4; k++) {
            b.box(0.07, 0.68, 0.14, side * 3.5, 0, fz - 0.35 - k * 0.45, pCols[(k + 2) % pCols.length]);
          }
        }
      }
    }
  });
}

// Áo mặt tiền khách sạn bậc thang: dây leo xanh rủ trên ban công, ô dù tầng trệt & pergola gỗ
function addHotelFacade(b, hx, cz, baseY, ctx) {
  const vineCols = [PAL.leaf.hex, PAL.leafD.hex, PAL.grass.hex];
  const flCols = [PAL.flowerPink.hex, PAL.flowerRed.hex, PAL.flowerYellow.hex];
  for (let i = 0; i < 4; i++) {
    const w = 34 - i * 2.4, d = 11 - i * 1.8;
    const yLedge = baseY + i * 2.9 + 3.25;
    const wx = hx - d - 0.08;
    for (let u = -w / 2 + 1.5; u <= w / 2 - 1.5; u += 2.6) {
      const k = Math.abs(Math.round(u + i));
      b.ball(0.42, wx, yLedge, cz + u, vineCols[k % 3], 0.85, 0.95, 1.35);
      if (k % 2 === 0) b.ball(0.28, wx - 0.05, yLedge - 0.35, cz + u + 0.3, vineCols[(k + 1) % 3], 0.75, 1.25, 0.95);
      if (k % 3 === 0) b.ball(0.11, wx - 0.28, yLedge + 0.16, cz + u, flCols[k % 3]);
    }
  }
  // Pergola gỗ nghỉ mát chân khách sạn (góc bắc-tây sân tầng 1)
  b.group(hx - 12.8, baseY, cz - 10.5, 0, () => {
    b.box(3.4, 0.14, 6.2, 0, 0, 0, C.wood);
    for (const u of [-1.5, 1.5]) for (const v of [-2.8, 0, 2.8]) b.cyl(0.08, 0.09, 2.55, u, 0.14, v, C.woodD, 5);
    for (let v = -2.8; v <= 2.8; v += 0.8) b.box(3.5, 0.09, 0.09, 0, 2.68, v, C.woodD);
    b.box(2.0, 0.28, 3.6, 0, 0.14, 0, C.cream);
    b.box(1.9, 0.1, 3.4, 0, 0.42, 0, C.blue);
  });
  if (ctx && ctx.boxes && (ctx.qualityLevel || 0) < 2) {
    ctx.boxes.push({ x0: hx - 12.8 - 1.75, x1: hx - 12.8 + 1.75, z0: cz - 10.5 - 3.15, z1: cz - 10.5 + 3.15, top: baseY + 2.8 });
  }
  // Ô dù sân thượng tầng 1 khách sạn
  for (const uz of [-13.0, 13.0]) {
    b.cyl(0.035, 0.045, 1.75, hx - 10.1, baseY + 2.9, cz + uz, C.white, 5);
    for (let s = 0; s < 8; s++) {
      const seg = new THREE.ConeGeometry(0.95, 0.4, 1, 1, false, (s / 8) * Math.PI * 2, Math.PI / 4);
      b.push(seg, s % 2 ? C.red : C.yellow, hx - 10.1, baseY + 4.65, cz + uz, 0);
    }
  }
}

export function addHPlus(ctx, d, cfg) {
  const { R, GY, sandX, hx, px, pz } = cfg;
  const [x0, z0, x1, z1] = R;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const { b } = d;
  const rnd = mulberry32(202612089);
  const r2 = (a, c) => a + (c - a) * rnd();

  // Kiểm tra vị trí mặt nước hồ bơi (trong phạm vi thành hồ)
  const inPoolWater = (x, z, pad = 0.6) => Math.hypot((x - px) / (8.4 + pad), (z - pz) / (21.2 + pad)) < 1;
  const okStatic = (x, z, r = 0.7) => {
    if (x < x0 + r || x > x1 - r || z < z0 + r || z > z1 - r) return false;
    if (inPoolWater(x, z, r)) return false;
    if (ctx.boxes.some(q => x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r)) return false;
    for (const o of d.occ) if (Math.hypot(x - o[0], z - o[1]) < r + o[2]) return false;
    return true;
  };

  const baseY = GY(px, pz);

  // ---------- 1. Mảng mặt đất màu: sàn cát hồ bơi liền 4 phía, lối ván gỗ liền mạch, lối đá bungalow, 2 sân bóng chuyền ----------
  const gp = createGroundPatches('H', d.group);
  const grassBright = shade('grass', 1.06).getStyle();
  const sandDeck = shade('sand', 1.03).getStyle();
  const boardWalkX = px - 14.8; // -218.3: ranh giới gọn giữa thảm cỏ và sàn cát hồ bơi

  // Sàn cát phẳng mịn liền 4 phía quanh hồ bơi (y = 1.213 < mép hồ 1.22, không kẻ caro gắt)
  for (let x = boardWalkX + 1.0; x < hx - 11.2; x += 2.4) {
    for (let z = -19.2; z < 19.2; z += 2.4) {
      const mx = x + 1.2, mz = z + 1.2;
      if (Math.hypot((mx - px) / 6.8, (mz - pz) / 17.5) < 1) continue;
      gp.pushBox(mx, baseY + 0.002, mz, 2.44, 2.44, PAL.sand.hex, 0.011);
    }
  }

  // Lối ván gỗ LIỀN MẠCH bắc–nam dọc mép tây sàn hồ bơi + lối ván gỗ đông–tây từ bãi biển tây tới hồ bơi
  gp.pushBox(boardWalkX, baseY + 0.005, cz, 2.25, 39.2, PAL.woodD.hex, 0.016);
  gp.pushBox(boardWalkX, baseY + 0.008, cz, 1.98, 39.0, PAL.wood.hex, 0.018);
  for (let z = -19.0; z <= 19.0; z += 0.72) {
    gp.pushBox(boardWalkX, baseY + 0.014, z, 1.98, 0.04, PAL.woodD.hex, 0.013);
  }
  const ewLen = boardWalkX - 1.1 - (sandX - 1.5);
  const ewMid = (boardWalkX - 1.1 + sandX - 1.5) / 2;
  gp.pushBox(ewMid, baseY + 0.005, cz, ewLen, 2.35, PAL.woodD.hex, 0.016);
  gp.pushBox(ewMid, baseY + 0.008, cz, ewLen, 2.08, PAL.wood.hex, 0.018);
  for (let x = sandX - 1.2; x <= boardWalkX - 1.2; x += 0.72) {
    gp.pushBox(x, baseY + 0.014, cz, 0.04, 2.08, PAL.woodD.hex, 0.013);
  }

  // Lối lát đá 2 tông dọc hai dãy bungalow (z = ±20.2)
  for (const s of [-1, 1]) {
    const bz = cz + s * 20.2;
    const pLen = (hx - 13) - (sandX + 1.5);
    const pMid = (hx - 13 + sandX + 1.5) / 2;
    gp.pushBox(pMid, baseY + 0.003, bz, pLen, 2.15, PAL.stoneWarmD.hex, 0.012);
    for (let x = sandX + 2.2; x < hx - 13.5; x += 1.15) {
      gp.pushBox(x, baseY + 0.006, bz, 0.98, 1.82, Math.round(x) % 2 ? PAL.stoneWarmL.hex : PAL.stoneCreamD.hex, 0.014);
    }
  }

  // 2 sân cát bóng chuyền gọn bên nửa tây bãi cỏ (x = sandX + 11.5 = -242, không che cỏ tiền cảnh)
  const courtX = sandX + 11.5;
  for (const s of [-1, 1]) {
    const sz = cz + s * 9.4;
    gp.pushBox(courtX, baseY + 0.003, sz, 8.8, 5.8, PAL.woodD.hex, 0.012);
    gp.pushBox(courtX, baseY + 0.005, sz, 8.3, 5.3, PAL.sand.hex, 0.014);
  }

  // Mảng cỏ xanh dịu phá phẳng trên bãi cỏ trung tâm (tuyệt đối không đặt đốm hồng/đỏ giả)
  const grassCols = [shade('grass', 1.04).getStyle(), shade('grass', 0.96).getStyle()];
  for (let i = 0; i < 14; i++) {
    const x = r2(sandX + 2, boardWalkX - 3), z = r2(z0 + 10, z1 - 10);
    if (Math.abs(z) < 2.2 || (Math.abs(x - courtX) < 5.5 && Math.abs(Math.abs(z) - 9.4) < 3.6)) continue;
    const rx = r2(3.2, 5.8), rz = rx / PHI;
    gp.pushDisc(x, baseY + 0.002, z, rx, rz, grassCols[i % grassCols.length], 0.008, 12, r2(0, 3.14));
  }
  gp.build();

  // ---------- 2. Cabana gỗ 4 cột, ô dù sọc dày & ghế nằm quanh hồ bơi (+0 draw call) ----------
  const STRIPES = [
    [C.red, C.yellow],
    [C.orange, C.yellow],
    [C.blue, C.white],
    [C.red, C.white],
  ];
  const towCols = [C.blue, C.white, C.yellow, C.flowerPink];

  // 4 cabana gỗ dọc bờ đông hồ bơi (trước khách sạn) + 2 cabana góc nam sàn cát
  const regBox = (x, z, hw, hd, top) => { if (ctx && ctx.boxes && (ctx.qualityLevel || 0) < 2) ctx.boxes.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, top }); };
  const regCol = (x, z, r) => { if (ctx && ctx.colliders && (ctx.qualityLevel || 0) < 2) ctx.colliders.push({ x, z, r }); };

  for (const [i, czOff] of [-13.5, -4.5, 4.5, 13.5].entries()) {
    const x = px + 15.2, z = pz + czOff;
    if (okStatic(x, z, 1.5)) {
      d.claim(x, z, 1.7);
      woodCabana(b, x, GY(x, z), z, -Math.PI / 2, STRIPES[i % 4][0]);
      regBox(x, z, 1.6, 1.6, GY(x, z) + 2.8);
    }
  }
  for (const [i, cxOff] of [-10.8, -5.2].entries()) {
    const x = px + cxOff, z = pz + 17.5;
    if (okStatic(x, z, 1.5)) {
      d.claim(x, z, 1.7);
      woodCabana(b, x, GY(x, z), z, Math.PI, STRIPES[(i + 1) % 4][0]);
      regBox(x, z, 1.6, 1.6, GY(x, z) + 2.8);
    }
  }

  // Bờ tây sàn cát hồ bơi: 5 ô dù sọc + 10 ghế nằm (chừa giữa lối ván gỗ)
  const westZ = [-15.5, -9.5, -3.5, 3.5, 9.5];
  westZ.forEach((wz, i) => {
    const ux = px - 11.4, uz = pz + wz;
    if (okStatic(ux, uz, 0.6)) {
      d.claim(ux, uz, 0.65);
      const [c1, c2] = STRIPES[i % 4];
      stripedUmbrella(b, ux, GY(ux, uz), uz, c1, c2, -0.05);
      regCol(ux, uz, 0.35);
      for (const s of [-1, 1]) {
        const lx = px - 10.3, lz = uz + s * 1.1;
        if (okStatic(lx, lz, 0.45)) {
          d.claim(lx, lz, 0.55);
          lounger(b, lx, GY(lx, lz) + 0.01, lz, Math.PI / 2, towCols[(i + (s > 0 ? 1 : 0)) % 4]);
          regCol(lx, lz, 0.55);
        }
      }
    }
  });

  // Bờ đông sàn cát hồ bơi: 5 ô dù sọc + 10 ghế nằm
  const eastZ = [-15.5, -9.5, -3.5, 3.5, 11.5];
  eastZ.forEach((ez, i) => {
    const ux = px + 10.8, uz = pz + ez;
    if (okStatic(ux, uz, 0.6)) {
      d.claim(ux, uz, 0.65);
      const [c1, c2] = STRIPES[(i + 1) % 4];
      stripedUmbrella(b, ux, GY(ux, uz), uz, c1, c2, 0.05);
      regCol(ux, uz, 0.35);
      for (const s of [-1, 1]) {
        const lx = px + 9.8, lz = uz + s * 1.1;
        if (okStatic(lx, lz, 0.45)) {
          d.claim(lx, lz, 0.55);
          lounger(b, lx, GY(lx, lz) + 0.01, lz, -Math.PI / 2, towCols[(i + (s > 0 ? 2 : 0)) % 4]);
          regCol(lx, lz, 0.55);
        }
      }
    }
  });

  // Hàng dừa dọc mép biển tây và mép sàn hồ bơi (giữ thông thoáng lối nhìn từ tây-nam cho camera ground)
  const palmSpots = [
    [sandX + 2.2, -18.5], [sandX + 2.5, -10.5], [sandX + 2.2, -3.2], [sandX + 2.5, 3.2],
    [boardWalkX - 2.2, -17.5], [boardWalkX - 2.4, -11.5], [boardWalkX - 2.2, -5.8], [boardWalkX - 2.4, 17.5],
    [px + 13.5, -19.5], [px + 13.5, 19.5], [px - 13.2, -19.2],
  ];
  palmSpots.forEach(([tx, tz], i) => {
    if (okStatic(tx, tz, 1.0)) {
      d.claim(tx, tz, 1.2);
      palmTree(b, tx, GY(tx, tz) - 0.06, tz, r2(0.84, 1.08), (i * 1.8 + 0.3) % 6.28);
      regCol(tx, tz, 0.45);
    }
  });

  // Lưới bóng chuyền trên cả 2 sân cát & 1 lưới góc nam sàn cát hồ bơi
  for (const s of [-1, 1]) {
    const nz = cz + s * 9.4;
    if (okStatic(courtX, nz, 1.4)) {
      d.claim(courtX, nz, 1.6);
      volleyNet(b, courtX, GY(courtX, nz) + 0.01, nz, Math.PI / 2);
      beachBall(b, courtX + 1.4, GY(courtX, nz) + 0.01, nz + 1.2);
      regCol(courtX, nz - 2.3, 0.4); regCol(courtX, nz + 2.3, 0.4);
    }
  }
  if (okStatic(px + 2.5, pz + 18.2, 1.4)) {
    d.claim(px + 2.5, pz + 18.2, 1.5);
    volleyNet(b, px + 2.5, GY(px + 2.5, pz + 18.2) + 0.01, pz + 18.2, 0.15);
    beachBall(b, px + 0.5, GY(px + 0.5, pz + 19.4) + 0.01, pz + 19.4);
    regCol(px + 0.2, pz + 18.2, 0.4); regCol(px + 4.8, pz + 18.2, 0.4);
  }

  // Phao bơi & bóng trên mặt nước hồ bơi
  const waterY = baseY + 0.06;
  for (const [ox, oz, col] of [[-2.4, -10.5, PAL.flowerPink.hex], [2.2, -3.5, PAL.rubikR.hex], [-1.8, 7.5, PAL.flowerYellow.hex], [2.5, 13.5, PAL.rubikB.hex]]) {
    b.push(new THREE.TorusGeometry(0.46, 0.14, 6, 12).rotateX(Math.PI / 2), col, px + ox, waterY + 0.1, pz + oz, 0);
  }
  beachBall(b, px + 0.6, waterY - 0.12, pz + 2.0);

  // ---------- 3. Áo mặt tiền cho 12 bungalow & khách sạn bậc thang (+0 draw call) ----------
  const bxList = [];
  for (let x = sandX + 6; x < hx - 13; x += 12) bxList.push(x);
  bxList.forEach((bx, i) => {
    const isEven = i % 2 === 0;
    addBungalowFacade(b, bx, baseY, cz - (z1 - z0) * 0.41, true, isEven, i <= 1, i);
    addBungalowFacade(b, bx, baseY, cz + (z1 - z0) * 0.41, false, isEven, false, i + 6);
    // Chậu hoa cạnh bậc cửa (an toàn không chắn cửa)
    const pzN = cz - (z1 - z0) * 0.41 + 3.2;
    if (okStatic(bx + 1.15, pzN, 0.35)) { d.claim(bx + 1.15, pzN, 0.35); pot(b, bx + 1.15, baseY, pzN, i % 2 ? PAL.flowerRed.hex : PAL.flowerYellow.hex); }
  });
  addHotelFacade(b, hx, cz, baseY, ctx);

  // ---------- 4. Bụi, cỏ & dương xỉ ôm viền bungalow/mép cát/mép lối gỗ (giữ thảm cỏ giữa resort sạch như concept) ----------
  const bushes = [], tufts = [], ferns = [];
  const bushCols = [PAL.leaf.hex, PAL.grass.hex, PAL.leafD.hex];
  const onWalkOrDeck = (x, z) => (
    x >= boardWalkX - 1.4 ||
    Math.abs(z) < 2.2 ||
    Math.abs(Math.abs(z) - 20.2) < 1.6 ||
    (Math.abs(x - courtX) < 5.2 && Math.abs(Math.abs(z) - 9.4) < 3.4)
  );
  const onBorder = (x, z) => (
    x < sandX + 4.5 ||
    x > boardWalkX - 4.2 ||
    Math.abs(z) > 15.2
  );

  for (let i = 0; i < 240 && bushes.length < 36; i++) {
    const x = r2(sandX - 0.5, boardWalkX - 2.0), z = r2(z0 + 4, z1 - 4);
    if (!onBorder(x, z) || !okStatic(x, z, 0.65) || onWalkOrDeck(x, z)) continue;
    d.claim(x, z, 0.65);
    bushes.push({ x, y: GY(x, z), z, s: r2(0.75, 1.08), ry: r2(0, 6.28), col: bushCols[bushes.length % 3] });
  }
  for (let i = 0; i < 260 && tufts.length < 72; i++) {
    const x = r2(sandX - 1.0, boardWalkX - 1.8), z = r2(z0 + 4, z1 - 4);
    if (!onBorder(x, z) || !okStatic(x, z, 0.3) || onWalkOrDeck(x, z)) continue;
    tufts.push({ x, y: GY(x, z), z, s: r2(0.85, 1.2), ry: r2(0, 6.28), col: i % 2 ? PAL.grass.hex : PAL.meadow.hex });
  }
  for (let i = 0; i < 220 && ferns.length < 48; i++) {
    const onSandEdge = i < 26;
    const x = onSandEdge ? r2(sandX - 1.5, sandX + 3.8) : r2(boardWalkX - 3.8, boardWalkX - 1.8);
    const z = r2(z0 + 4, z1 - 4);
    if (!okStatic(x, z, 0.35) || onWalkOrDeck(x, z)) continue;
    ferns.push({ x, y: GY(x, z), z, s: r2(0.95, 1.32), ry: r2(0, 6.28), col: i % 2 ? PAL.leaf.hex : PAL.grassD.hex });
  }

  const mBush = d.inst(tropBushGeo(), bushes, 1.3);
  if (mBush) mBush.name = 'H-plus-bush-grass';
  const mTuft = d.inst(lawnTuftGeo(), tufts, 1.1);
  if (mTuft) mTuft.name = 'H-plus-tuft-grass';
  const mFern = d.inst(fernGeo(), ferns, 1.1);
  if (mFern) mFern.name = 'H-plus-fern-grass';
}
