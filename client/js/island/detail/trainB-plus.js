// detail/trainB-plus.js — Lớp bổ sung mật độ đợt 2 (vòng 2) cho Ga Học viện Pha Lê (trainB).
// Bổ sung theo concept ground-sau-a & top-sau-a:
//  - Quảng trường lát đá cuội đa sắc sáng ấm giữa sân ga và tường tây lâu đài + dọc sân ga (noCollide, polygonOffset)
//  - "Áo mặt tiền" tường tây lâu đài (v = -116,5): khung cửa sổ vòm kính màu 2 tầng, phào/trụ đá kem, cờ phướn Rubik, đèn tường ấm
//  - Mái che đỏ phía nam đối xứng, bồn hoa dài, chậu hoa, băng ghế, thùng hàng/vali, pha lê & 6 học sinh
import * as THREE from 'three';
import { PAL, matV, shade, glassMatV } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { at, S_B, S_B0, S_B1, YB, PLAT_H, PHI } from '../train/route.js';
import { PLAT, toWorld } from '../academy/plan.js';

const EDGE = 1.85, SIDE_B = 1;
const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);

const trackWorld = (s, lat) => {
  const p = at(s);
  return [p.x - p.tz * lat, p.z + p.tx * lat, Math.atan2(p.tx, p.tz)];
};

function makeInst(geo, items, itemR, name, noCollide = false) {
  if (!items.length) return null;
  const im = new THREE.InstancedMesh(geo, matV(), items.length);
  const o = new THREE.Object3D();
  for (let i = 0; i < items.length; i++) {
    const [x, y, z, ry = 0, sc = 1, col = null] = items[i];
    o.position.set(x, y, z);
    o.rotation.set(0, ry, 0);
    o.scale.setScalar(sc);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    if (col) im.setColorAt(i, col);
  }
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.name = name;
  im.castShadow = false;
  im.receiveShadow = true;
  im.userData.itemR = itemR;
  if (noCollide) im.userData.noCollide = true;
  im.matrixAutoUpdate = false;
  im.computeBoundingBox();
  im.computeBoundingSphere();
  return im;
}

function benchProto() {
  const b = new Batch();
  b.box(-0.8, 0.8, 0.4, 0.46, -0.22, 0.22, PAL.wood.color);
  b.box(-0.8, 0.8, 0.54, 0.86, -0.26, -0.2, PAL.wood.color);
  for (const sx of [-0.66, 0.66]) {
    b.box(sx - 0.04, sx + 0.04, 0, 0.86, -0.24, 0.2, PAL.iron.color);
    b.box(sx - 0.05, sx + 0.05, 0.46, 0.54, -0.22, 0.2, PAL.brass.color);
  }
  return b.build();
}

function cargoStackProto() {
  const b = new Batch();
  b.box(-0.44, 0.12, 0, 0.52, -0.34, 0.24, PAL.wood.color);
  b.box(-0.46, 0.14, 0.22, 0.29, -0.36, 0.26, PAL.woodD.color);
  b.box(-0.36, 0.06, 0.52, 0.86, -0.26, 0.16, PAL.rubikB.color);
  b.box(-0.37, 0.07, 0.66, 0.71, -0.27, 0.17, PAL.brass.color);
  b.cyl(0.32, 0, 0.04, 0.24, 0.64, PAL.woodD.color, 8, 0.22);
  b.cyl(0.32, 0.16, 0.04, 0.255, 0.05, PAL.iron.color, 8);
  b.cyl(0.32, 0.46, 0.04, 0.255, 0.05, PAL.iron.color, 8);
  b.box(0.06, 0.46, 0, 0.34, -0.38, -0.06, PAL.rubikR.color);
  return b.build();
}

function flowerBedProto() {
  const b = new Batch();
  b.box(-0.9, 0.9, 0, 0.34, -0.34, 0.34, PAL.stoneWarm.color);
  b.box(-0.94, 0.94, 0.3, 0.38, -0.38, 0.38, PAL.stoneCreamL.color);
  b.box(-0.84, 0.84, 0.32, 0.4, -0.28, 0.28, PAL.soil.color);
  const fCols = [PAL.flowerRed.color, PAL.flowerYellow.color, PAL.flowerPink.color, AMETHYST, PAL.rubikB.color];
  for (let i = 0; i < 6; i++) {
    const px = -0.68 + i * 0.27, pz = (i % 2 ? 0.09 : -0.09);
    b.add(new THREE.DodecahedronGeometry(0.18, 0), i % 2 ? PAL.leaf.color : PAL.grassD.color, px, 0.46, pz, i * 0.6, 0, 0, 1.15, 0.72, 1.15);
    b.add(new THREE.OctahedronGeometry(0.085, 0), fCols[i % fCols.length], px + 0.04, 0.59, pz - 0.03);
    b.add(new THREE.OctahedronGeometry(0.07, 0), fCols[(i + 2) % fCols.length], px - 0.06, 0.56, pz + 0.05);
  }
  return b.build();
}

function planterProto() {
  const b = new Batch();
  b.box(-0.28, 0.28, 0, 0.28, -0.28, 0.28, PAL.stoneWarm.color);
  b.box(-0.31, 0.31, 0.24, 0.31, -0.31, 0.31, PAL.stoneCreamL.color);
  b.add(new THREE.DodecahedronGeometry(0.22, 0), PAL.leaf.color, 0, 0.38, 0, 0.4, 0, 0, 1.15, 0.72, 1.15);
  for (const [dx, dz, c] of [[-0.12, 0.08, PAL.flowerRed.color], [0.11, -0.09, PAL.flowerYellow.color], [0.03, 0.12, AMETHYST]]) {
    b.add(new THREE.OctahedronGeometry(0.075, 0), c, dx, 0.48, dz);
  }
  return b.build();
}

function bannerProto() {
  const b = new Batch();
  const cloth = shade('stoneCreamL', 1.08);
  b.add(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 6), PAL.brass.color, 0, 0, 0.08, 0, 0, Math.PI / 2);
  b.box(-0.44, 0.44, -2.35, -0.02, 0.04, 0.11, cloth);
  b.add(new THREE.ConeGeometry(0.24, 0.6, 4).rotateY(Math.PI / 4).rotateX(Math.PI), cloth, -0.22, -2.62, 0.08, 0, 0, 0, 1.0, 1.0, 0.25);
  b.add(new THREE.ConeGeometry(0.24, 0.6, 4).rotateY(Math.PI / 4).rotateX(Math.PI), cloth, 0.22, -2.62, 0.08, 0, 0, 0, 1.0, 1.0, 0.25);
  b.box(-0.46, 0.46, -0.1, 0.02, 0.03, 0.12, PAL.brass.color);
  return b.build();
}

function addKid(b, x, y, z, ry, robeCol, bagCol) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  b.cyl(x, y, z, 0.14, 0.65, PAL.iron.color, 6);
  b.cyl(x, y + 0.62, z, 0.2, 0.6, robeCol, 7, 0.15);
  b.add(new THREE.SphereGeometry(0.16, 7, 5), PAL.sand.color, x, y + 1.36, z);
  b.cone(x, y + 1.48, z, 0.24, 0.26, robeCol, 7);
  b.box(
    x - 0.13 + sn * -0.18, x + 0.13 + sn * -0.18,
    y + 0.7, y + 1.24,
    z - 0.08 - c * 0.18, z + 0.08 - c * 0.18,
    bagCol
  );
}

export function buildTrainBPlus(ctx, g) {
  let seed = 6421;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const topB = YB + PLAT_H; // 56,5 m
  const groundY = (x, z) => Math.max(
    ctx.terrain ? ctx.terrain.heightAt(x, z) : PLAT.y,
    ctx.groundExtra ? ctx.groundExtra(x, z, 999) : -99,
  );

  const st = new Batch();
  const gl = new Batch();
  const glassB = new Batch();
  const ground = new Batch();

  const pushAlong = (target, sub, s, lat, y, ry = 0) => {
    const [x, z, ang] = trackWorld(s, lat);
    const geo = sub.build();
    geo.rotateY(ang + ry);
    geo.translate(x, y, z);
    target.list.push(geo);
  };

  // 1. Quảng trường lát đá cuội đa sắc sáng ấm (cao 2,2 cm, polygonOffset, noCollide):
  //    Phủ kín từ mép sân ga tới chân tường tây lâu đài (lat = 2,6..13,4) — khớp ground-sau-a & top-sau-a
  const stoneCols = [
    PAL.stoneCreamL.color, PAL.stoneCream.color, PAL.stoneWarmL.color,
    PAL.path.color, PAL.stoneCreamD.color, PAL.stoneWarmL.color,
  ];
  const accentCols = [PAL.rubikY.color, PAL.rubikB.color, PAL.rubikR.color, PAL.shutter.color];
  // Mặt sân ga sáng hơn + viền gạch màu xen kẽ
  for (let i = 0; i < 34; i++) {
    const s = S_B0 + 0.8 + i * 1.6;
    for (let j = 0; j < 3; j++) {
      const lat = SIDE_B * (EDGE + 1.35 + j * 1.15);
      const tb = new Batch();
      const idx = i * 3 + j;
      const col = idx % 7 === 0 ? accentCols[idx % accentCols.length] : stoneCols[idx % stoneCols.length];
      tb.box(-0.52, 0.52, 0, 0.022, -0.76, 0.76, col);
      pushAlong(ground, tb, s, lat, topB + 0.006, 0);
    }
  }
  // Quảng trường đá cuội giữa sân ga & chân tường tây lâu đài (lat = 7,1..13,3)
  for (let i = 0; i < 32; i++) {
    const s = S_B0 - 2.0 + i * 1.85;
    for (let j = 0; j < 4; j++) {
      const lat = SIDE_B * (7.55 + j * 1.65);
      const [x, z, ang] = trackWorld(s, lat);
      const gy = groundY(x, z);
      const tb = new Batch();
      const idx = i * 4 + j;
      const col = idx % 8 === 0 ? accentCols[idx % accentCols.length] : stoneCols[(idx + j) % stoneCols.length];
      tb.box(-0.78, 0.78, 0, 0.024, -0.88, 0.88, col);
      const geo = tb.build(); geo.rotateY(ang); geo.translate(x, gy + 0.012, z);
      ground.list.push(geo);
    }
  }
  // Dải đá & cỏ sáng dọc tường thành phía tây đường ray (lat = -3,2..-5,0)
  for (let k = 0; k < 16; k++) {
    const s = S_B0 + k * 3.6;
    const [x, z] = trackWorld(s, -SIDE_B * 4.2);
    const gy = ctx.terrain ? ctx.terrain.heightAt(x, z) : PLAT.y;
    ground.add(new THREE.CylinderGeometry(1.3, 1.3, 0.024, 6), k % 2 ? PAL.stoneWarmL.color : PAL.grass.color, x, gy + 0.018, z, k * 0.5, 0, 0, 1.2, 1, 0.9);
  }

  // 2. "Áo mặt tiền" tường tây lâu đài đối diện ga (v = -116,5, u = -27..+29, trên nền Y = 55) — không đổi khối gốc lâu đài:
  //    Trụ đá kem, phào ngang, cửa sổ vòm kính màu 2 tầng, tường thành điểm sắc Rubik, đèn tường ấm & cờ phướn
  const CY = PLAT.y;
  const wallV = -116.58;
  {
    const [wx0, wz0] = toWorld(-27, wallV), [wx1, wz1] = toWorld(29, wallV);
    const um = (wz0 + wz1) / 2, lenU = Math.abs(wz1 - wz0);
    // Tấm ốp đá kem ấm cho mặt tường tây lâu đài đối diện ga + phào chân/tầng/mái (tránh bị bóng đổ làm tối đen)
    st.box(wx0 - 0.08, wx0 + 0.06, CY + 0.65, CY + 19.8, um - lenU / 2, um + lenU / 2, PAL.stoneCream.color);
    st.box(wx0 - 0.16, wx0 + 0.16, CY, CY + 0.65, um - lenU / 2, um + lenU / 2, PAL.stoneWarm.color);
    st.box(wx0 - 0.2, wx0 + 0.2, CY + 8.6, CY + 9.1, um - lenU / 2, um + lenU / 2, PAL.stoneCreamL.color);
    st.box(wx0 - 0.22, wx0 + 0.22, CY + 19.8, CY + 20.4, um - lenU / 2, um + lenU / 2, PAL.stoneCreamL.color);
  }
  const winColors = [PAL.rubikB.color, AMETHYST, PAL.rubikR.color, PAL.rubikY.color, PAL.shutter.color];
  for (let k = 0; k < 10; k++) {
    const u = -24 + k * 5.5;
    const [wx, wz] = toWorld(u, wallV);
    // Trụ đá đứng ngăn nhịp
    if (k < 9) {
      const [px, pz] = toWorld(u + 2.75, wallV);
      st.box(px - 0.16, px + 0.16, CY + 0.65, CY + 19.8, pz - 0.26, pz + 0.26, PAL.stoneCream.color);
    }
    // 2 tầng cửa sổ vòm khung kem + kính tối/màu phát sáng nhẹ
    for (const [tier, wy] of [[0, CY + 3.2], [1, CY + 11.4]]) {
      st.box(wx - 0.14, wx + 0.14, wy - 0.12, wy + 0.08, wz - 0.92, wz + 0.92, PAL.stoneCreamL.color); // bệ cửa
      st.box(wx - 0.12, wx + 0.12, wy + 0.08, wy + 2.2, wz - 0.86, wz - 0.72, PAL.stoneCream.color); // khung trái
      st.box(wx - 0.12, wx + 0.12, wy + 0.08, wy + 2.2, wz + 0.72, wz + 0.86, PAL.stoneCream.color); // khung phải
      st.add(new THREE.CylinderGeometry(0.86, 0.86, 0.24, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), PAL.stoneCreamL.color, wx, wy + 2.2, wz);
      const col = tier ? winColors[(k + 2) % winColors.length] : PAL.glass.color;
      glassB.box(wx - 0.15, wx + 0.15, wy + 0.08, wy + 2.15, wz - 0.68, wz + 0.68, col);
      glassB.add(new THREE.CylinderGeometry(0.68, 0.68, 0.26, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), col, wx, wy + 2.15, wz);
      // Chấn song thập nhỏ
      st.box(wx - 0.17, wx + 0.17, wy + 0.08, wy + 2.4, wz - 0.04, wz + 0.04, PAL.woodD.color);
      st.box(wx - 0.17, wx + 0.17, wy + 1.15, wy + 1.24, wz - 0.68, wz + 0.68, PAL.woodD.color);
    }
    // Khối răng cưa màu Rubik trên đỉnh tường thành lâu đài (giống ground-sau-a)
    const [mx, mz] = toWorld(u, wallV + 0.05);
    st.box(mx - 0.24, mx + 0.24, CY + 20.4, CY + 22.1, mz - 1.1, mz + 1.1, winColors[k % winColors.length]);
    // Đèn tường sắt + bóng sáng ấm dưới tường lâu đài (chân tường phía quảng trường)
    if (k % 2 === 0) {
      const lx = wx - 0.42, ly = CY + 3.1, lz = wz;
      st.box(wx - 0.44, wx, ly + 0.3, ly + 0.38, lz - 0.05, lz + 0.05, PAL.iron.color);
      st.cone(lx, ly + 0.22, lz, 0.18, 0.14, PAL.brass.color, 6);
      gl.cyl(lx, ly - 0.04, lz, 0.12, 0.26, PAL.lampGlow.color, 6);
    }
  }
  // Đèn tường sáng nổi bật ở góc tháp tây nam (u = 32, v = -119 — tiền cảnh trái của ground-sau-a)
  {
    const [tx, tz] = toWorld(31.8, -120.2);
    st.box(tx - 0.55, tx + 0.55, CY, CY + 4.4, tz - 0.55, tz + 0.55, PAL.stoneWarmD.color);
    st.box(tx - 0.62, tx + 0.62, CY + 4.4, CY + 4.8, tz - 0.62, tz + 0.62, PAL.stoneCreamL.color);
    st.box(tx - 0.72, tx - 0.45, CY + 2.9, CY + 3.0, tz - 0.06, tz + 0.06, PAL.iron.color);
    st.cone(tx - 0.78, CY + 2.8, tz, 0.2, 0.16, PAL.brass.color, 6);
    gl.cyl(tx - 0.78, CY + 2.52, tz, 0.13, 0.28, PAL.lampGlow.color, 6);
  }

  // Cờ phướn treo dọc tường tây lâu đài & 2 tháp mặt tây (InstancedMesh, noCollide)
  const banners = [];
  const bannerCols = [PAL.rubikR.color, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikG.color, AMETHYST];
  for (let k = 0; k < 8; k++) {
    const [bx, bz] = toWorld(-21.25 + k * 5.5, wallV - 0.14);
    banners.push([bx, CY + 19.6, bz, -Math.PI / 2, 1.0, bannerCols[k % bannerCols.length]]);
  }
  // Cờ trên tháp góc tây nam [38, -116,5] & tháp giữa tây [-34, -116,5]
  {
    const [tx1, tz1] = toWorld(38, -123.15);
    const [tx2, tz2] = toWorld(-34, -121.65);
    banners.push([tx1, CY + 28, tz1, -Math.PI / 2, 1.2, PAL.rubikY.color]);
    banners.push([tx1 + 3.2, CY + 28, tz1 + 3.2, -Math.PI / 4, 1.2, PAL.rubikR.color]);
    banners.push([tx2, CY + 24, tz2, -Math.PI / 2, 1.1, PAL.rubikB.color]);
  }

  // 3. Mái che sân ga đỏ phía nam đối xứng (S_B - 23,4..-7,4) + đèn treo ấm
  {
    const sMid = S_B - 15.4, len = 16.0, w = 4.2, latC = SIDE_B * (EDGE + 2.65);
    const cb = new Batch();
    for (const ds of [-7.4, -2.5, 2.5, 7.4]) {
      for (const dx of [-1.75, 1.75]) {
        cb.box(dx - 0.16, dx + 0.16, 0, 0.38, ds - 0.16, ds + 0.16, PAL.stoneWarm.color);
        cb.box(dx - 0.11, dx + 0.11, 0.38, 3.05, ds - 0.11, ds + 0.11, PAL.wood.color);
      }
      cb.box(-1.95, 1.95, 2.95, 3.12, ds - 0.1, ds + 0.1, PAL.woodD.color);
    }
    cb.box(-1.9, 1.9, 2.98, 3.12, -len / 2, len / 2, PAL.woodD.color);
    cb.gable(-w / 2, w / 2, -len / 2 - 0.3, len / 2 + 0.3, 3.12, w / 2 / PHI, PAL.rubikR.color);
    cb.box(-0.1, 0.1, 3.12 + w / 2 / PHI - 0.06, 3.12 + w / 2 / PHI + 0.08, -len / 2 - 0.32, len / 2 + 0.32, PAL.stoneCreamL.color);
    const flagCols = [PAL.rubikY.color, PAL.rubikB.color, PAL.rubikG.color, AMETHYST];
    for (let k = 0; k < 12; k++) {
      const zs = -len / 2 + 0.7 + k * 1.32;
      cb.add(new THREE.ConeGeometry(0.14, 0.28, 3).rotateX(Math.PI), flagCols[k % 4], 1.92, 2.82, zs);
    }
    pushAlong(st, cb, sMid, latC, topB, 0);
    for (const ds of [-5.0, 0, 5.0]) {
      const [lx, lz] = trackWorld(sMid + ds, latC);
      gl.cyl(lx, topB + 2.68, lz, 0.12, 0.24, PAL.lampGlow.color, 6);
    }
  }

  // 4. Đèn lồng treo dưới mái chờ & cột đèn sân ga + quảng trường
  for (const ds of [-5.3, -3.3, 3.3, 5.3]) {
    const [lx, lz] = trackWorld(S_B + ds, SIDE_B * (EDGE + 1.95));
    st.cyl(lx, topB + 2.52, lz, 0.02, 0.32, PAL.iron.color, 4);
    st.cone(lx, topB + 2.52, lz, 0.17, 0.13, PAL.brass.color, 6);
    gl.cyl(lx, topB + 2.28, lz, 0.12, 0.24, PAL.lampGlow.color, 6);
  }
  for (const ds of [-24.5, -20.5, -14.5, -9.0, -5.6, 5.6, 9.0, 14.5, 20.5, 24.5]) {
    const [lx, lz] = trackWorld(S_B + ds, SIDE_B * (EDGE + 3.65));
    st.box(lx - 0.12, lx + 0.12, topB, topB + 0.22, lz - 0.12, lz + 0.12, PAL.stoneWarm.color);
    st.cyl(lx, topB + 0.22, lz, 0.065, 2.0, PAL.iron.color, 6, 0.05);
    st.cone(lx, topB + 2.34, lz, 0.19, 0.15, PAL.brass.color, 6);
    gl.cyl(lx, topB + 2.08, lz, 0.13, 0.28, PAL.lampGlow.color, 6);
  }
  for (let k = 0; k < 6; k++) {
    const s = S_B0 + 4 + k * 9.2;
    const [lx, lz] = trackWorld(s, SIDE_B * 11.4);
    const gy = groundY(lx, lz);
    st.box(lx - 0.14, lx + 0.14, gy, gy + 0.26, lz - 0.14, lz + 0.14, PAL.stoneWarm.color);
    st.cyl(lx, gy + 0.26, lz, 0.07, 2.3, PAL.iron.color, 6, 0.055);
    st.cone(lx, gy + 2.68, lz, 0.2, 0.16, PAL.brass.color, 6);
    gl.cyl(lx, gy + 2.42, lz, 0.13, 0.28, PAL.lampGlow.color, 6);
  }

  // 5. Sáu học sinh nhỏ chờ tàu & đứng trên sân ga / quảng trường
  const kidSpots = [
    [S_B - 15.4, EDGE + 3.3, 0.4, PAL.rubikR.color, PAL.rubikY.color],
    [S_B - 10.2, EDGE + 2.5, -1.5, AMETHYST, PAL.rubikB.color],
    [S_B - 2.8, EDGE + 2.3, -1.7, PAL.rubikB.color, PAL.flowerPink.color],
    [S_B + 3.0, EDGE + 2.4, -1.4, PAL.shutter.color, PAL.rubikO.color],
    [S_B + 15.0, EDGE + 3.1, -1.3, PAL.rubikY.color, PAL.rubikR.color],
    [S_B + 21.8, EDGE + 2.6, -1.6, PAL.rubikO.color, PAL.shutter.color],
  ];
  for (const [s, lat, ryOff, rc, bc] of kidSpots) {
    const [x, z, ang] = trackWorld(s, SIDE_B * lat);
    addKid(st, x, topB, z, ang + ryOff, rc, bc);
  }

  // 6. Ghế gỗ (8), Thùng hàng/vali (14), Bồn hoa dài (12), Chậu hoa (14), Pha lê ven tường tây (6)
  const benches = [];
  for (const ds of [-24.2, -13.2, -7.8, 7.6, 12.8, 23.8]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * (EDGE + 3.9));
    benches.push([x, topB, z, ang + Math.PI / 2, 1.0]);
  }
  for (const ds of [-12.0, 12.0]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * 12.1);
    benches.push([x, groundY(x, z), z, ang - Math.PI / 2, 1.0]);
  }

  const cargo = [];
  for (const [ds, latOff, rotOff] of [
    [-25.6, 3.6, 0.1], [-23.1, 3.65, -0.2], [-17.4, 3.6, 0.3], [-14.3, 3.65, -0.15],
    [-11.4, 3.6, 0.25], [-5.2, 3.7, 0.05], [5.2, 3.7, -0.1], [11.2, 3.6, 0.2],
    [14.2, 3.65, -0.25], [17.4, 3.6, 0.15], [22.8, 3.65, -0.1], [25.5, 3.6, 0.3],
  ]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * (EDGE + latOff));
    cargo.push([x, topB, z, ang + rotOff, 1.0]);
  }
  for (const ds of [-18.0, 18.0]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * 12.4);
    cargo.push([x, groundY(x, z), z, ang + 0.4, 1.0]);
  }

  const flowerBeds = [];
  for (const ds of [-22.4, -17.2, -11.8, -7.8, 7.8, 11.8, 17.2, 22.4]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * (EDGE + 3.75));
    flowerBeds.push([x, topB, z, ang + Math.PI / 2, 1.0]);
  }
  for (const ds of [-21, -7, 7, 21]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * 12.6);
    flowerBeds.push([x, groundY(x, z), z, ang + Math.PI / 2, 1.0]);
  }

  const planters = [];
  for (const ds of [-5.8, -2.1, 2.1, 5.8, -26.0, -15.4, 15.4, 26.0]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * (EDGE + 3.65));
    planters.push([x, topB, z, ang + rnd() * 0.4, 1.0]);
  }
  for (let k = 0; k < 6; k++) {
    const s = S_B0 + 6 + k * 8.4;
    const [x, z] = trackWorld(s, SIDE_B * 12.8);
    planters.push([x, groundY(x, z), z, rnd() * 6.28, 1.0]);
  }

  const crysCols = [AMETHYST, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikR.color];
  for (let k = 0; k < 6; k++) {
    const s = S_B0 + 5 + k * 9.0;
    const [x, z] = trackWorld(s, -SIDE_B * 5.0);
    const gy = ctx.terrain ? ctx.terrain.heightAt(x, z) : PLAT.y;
    st.add(new THREE.DodecahedronGeometry(0.32, 0), PAL.rockSea.color, x, gy + 0.14, z, k * 0.8, 0, 0, 1.2, 0.6, 1.2);
    gl.add(new THREE.OctahedronGeometry(0.2, 0), crysCols[k % 4], x, gy + 0.52, z, k * 0.6, 0.1, 0, 0.78, 2.0, 0.78);
    gl.add(new THREE.OctahedronGeometry(0.14, 0), crysCols[(k + 1) % 4], x + 0.18, gy + 0.36, z - 0.12, k + 1.0, 0, -0.3, 0.72, 1.6, 0.72);
  }

  const groundMat = toon('#ffffff', { vertexColors: true, emissive: '#6e6456', emissiveIntensity: 0.28 });
  groundMat.polygonOffset = true;
  groundMat.polygonOffsetFactor = -1;
  groundMat.polygonOffsetUnits = -1;
  const mGround = new THREE.Mesh(ground.build(), groundMat);
  mGround.name = 'trainB-plus-grass-patches';
  mGround.receiveShadow = false;
  mGround.castShadow = false;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;

  const mStatic = new THREE.Mesh(st.build(), toon('#ffffff', { vertexColors: true, emissive: '#4d443a', emissiveIntensity: 0.22 }));
  mStatic.name = 'trainB-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = false;
  mStatic.matrixAutoUpdate = false;

  const mGlow = new THREE.Mesh(gl.build(), toon('#ffffff', { vertexColors: true, emissive: '#ffd27a', emissiveIntensity: 0.48 }));
  mGlow.name = 'trainB-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  const mGlass = new THREE.Mesh(glassB.build(), toon('#ffffff', { vertexColors: true, emissive: '#8fa8c8', emissiveIntensity: 0.35 }));
  mGlass.name = 'trainB-plus-glass';
  mGlass.castShadow = false;
  mGlass.userData.noCollide = true;
  mGlass.matrixAutoUpdate = false;

  const bMesh = makeInst(bannerProto(), banners, 1.4, 'trainB-plus-banners', true);
  if (bMesh) bMesh.receiveShadow = false;
  const parts = [
    mGround,
    mStatic,
    mGlow,
    mGlass,
    bMesh,
    makeInst(benchProto(), benches, 0.9, 'trainB-plus-benches', false),
    makeInst(cargoStackProto(), cargo, 0.7, 'trainB-plus-cargo', false),
    makeInst(flowerBedProto(), flowerBeds, 1.0, 'trainB-plus-flowerbeds', false),
    makeInst(planterProto(), planters, 0.45, 'trainB-plus-planters', false),
  ].filter(Boolean);
  g.add(...parts);
}
