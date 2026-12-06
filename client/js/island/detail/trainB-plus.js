// detail/trainB-plus.js — Lớp bổ sung mật độ đợt 2 cho Ga Học viện Pha Lê (trainB).
// Thêm vào cùng Group 'trainB-detail': mái che đỏ phía nam đối xứng, đèn lồng ấm dưới mái & dọc sân ga,
// bồn hoa dài & chậu hoa dày đặc, thêm băng ghế gỗ, cụm thùng hàng/vali/thùng gỗ, lát đá màu Rubik, 6 học sinh.
import * as THREE from 'three';
import { PAL, matV, shade } from '../standard.js';
import { Batch } from '../academy/geo.js';
import { at, S_B, S_B0, S_B1, YB, PLAT_H, PLAT_W, PHI } from '../train/route.js';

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
  // Cụm thùng hàng + rương Rubik + thùng gỗ đai sắt (0,95 × 0,95 × 0,85 m)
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
  // Bồn hoa đá dài 1,8 × 0,68 × 0,62 m (đá kem ấm + đất + tán lá + hoa rực rỡ)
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

  const st = new Batch();
  const gl = new Batch();
  const ground = new Batch();

  const pushAlong = (target, sub, s, lat, y, ry = 0) => {
    const [x, z, ang] = trackWorld(s, lat);
    const geo = sub.build();
    geo.rotateY(ang + ry);
    geo.translate(x, y, z);
    target.list.push(geo);
  };

  // 1. Mảng lát gạch màu Rubik trên mặt sân ga & sân lát bên tường lâu đài (cao 2,2 cm, polygonOffset, noCollide)
  const tileCols = [PAL.stoneWarmL.color, PAL.stoneCreamD.color, PAL.path.color, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikR.color];
  for (let k = 0; k < 24; k++) {
    const s = S_B0 + 1.6 + k * 2.25;
    const lat = SIDE_B * (EDGE + 1.35 + (k % 3) * 0.72);
    const tb = new Batch();
    const col = k % 4 === 0 ? tileCols[3 + (k % 3)] : tileCols[k % 3];
    tb.box(-0.55, 0.55, 0, 0.022, -0.82, 0.82, col);
    pushAlong(ground, tb, s, lat, topB + 0.005, 0);
  }
  // Mảng đá lát & cỏ chân tường phía đông sân ga (lat = 7,4..12,6)
  for (let k = 0; k < 14; k++) {
    const s = S_B0 + 2 + k * 3.8;
    const lat = SIDE_B * (9.5 + (k % 2) * 1.4);
    const [x, z] = trackWorld(s, lat);
    const gy = ctx.terrain ? ctx.terrain.heightAt(x, z) : YB - 0.6;
    ground.add(new THREE.CylinderGeometry(1.6, 1.6, 0.025, 6), k % 2 ? PAL.stoneWarmL.color : PAL.grassD.color, x, gy + 0.02, z, k * 0.5, 0, 0, 1.3, 1, 1.0);
  }

  // 2. Mái che sân ga đỏ phía nam đối xứng (S_B - 23,4..-7,4) + đèn treo ấm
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

  // 3. Đèn lồng treo ấm dưới mái chờ trung tâm (né bảng chữ GA HỌC VIỆN PHA LÊ) & cột dọc sân ga + chân tường lâu đài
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
    const [lx, lz] = trackWorld(s, SIDE_B * 11.8);
    const gy = ctx.terrain ? ctx.terrain.heightAt(lx, lz) : YB - 0.6;
    st.box(lx - 0.14, lx + 0.14, gy, gy + 0.26, lz - 0.14, lz + 0.14, PAL.stoneWarm.color);
    st.cyl(lx, gy + 0.26, lz, 0.07, 2.3, PAL.iron.color, 6, 0.055);
    st.cone(lx, gy + 2.68, lz, 0.2, 0.16, PAL.brass.color, 6);
    gl.cyl(lx, gy + 2.42, lz, 0.13, 0.28, PAL.lampGlow.color, 6);
  }

  // 4. Sáu học sinh nhỏ chờ tàu & đứng trên sân ga / sân lâu đài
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

  // 5. Thêm 8 băng ghế gỗ (InstancedMesh, nối dài dọc sân ga & chân tường lâu đài)
  const benches = [];
  for (const ds of [-24.2, -13.2, -7.8, 7.6, 12.8, 23.8]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * (EDGE + 3.9));
    benches.push([x, topB, z, ang + Math.PI / 2, 1.0]);
  }
  for (const ds of [-12.0, 12.0]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * 11.4);
    const gy = ctx.terrain ? ctx.terrain.heightAt(x, z) : YB - 0.6;
    benches.push([x, gy, z, ang - Math.PI / 2, 1.0]);
  }

  // 6. Thêm 14 cụm thùng hàng + vali + thùng gỗ (InstancedMesh, dọc hàng sau sân ga & chân tường lâu đài)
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
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * 11.8);
    const gy = ctx.terrain ? ctx.terrain.heightAt(x, z) : YB - 0.6;
    cargo.push([x, gy, z, ang + 0.4, 1.0]);
  }

  // 7. Mười hai bồn hoa đá dài (InstancedMesh, dọc sân ga dễ thấy cả từ trên cao lẫn mặt đất)
  const flowerBeds = [];
  for (const ds of [-22.4, -17.2, -11.8, -7.8, 7.8, 11.8, 17.2, 22.4]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * (EDGE + 3.75));
    flowerBeds.push([x, topB, z, ang + Math.PI / 2, 1.0]);
  }
  for (const ds of [-21, -7, 7, 21]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * 12.3);
    const gy = ctx.terrain ? ctx.terrain.heightAt(x, z) : YB - 0.6;
    flowerBeds.push([x, gy, z, ang + Math.PI / 2, 1.0]);
  }

  // 8. Thêm 14 chậu hoa đá cạnh cột mái chờ, hai đầu sân ga & chân tường lâu đài
  const planters = [];
  for (const ds of [-5.8, -2.1, 2.1, 5.8, -26.0, -15.4, 15.4, 26.0]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * (EDGE + 3.65));
    planters.push([x, topB, z, ang + rnd() * 0.4, 1.0]);
  }
  for (let k = 0; k < 6; k++) {
    const s = S_B0 + 6 + k * 8.4;
    const [x, z] = trackWorld(s, SIDE_B * 12.6);
    const gy = ctx.terrain ? ctx.terrain.heightAt(x, z) : YB - 0.6;
    planters.push([x, gy, z, rnd() * 6.28, 1.0]);
  }

  // 9. Cụm pha lê nhỏ phát sáng trang trí mép tường thành tây (-SIDE_B * 5,2)
  const crysCols = [AMETHYST, PAL.rubikB.color, PAL.rubikY.color, PAL.rubikR.color];
  for (let k = 0; k < 6; k++) {
    const s = S_B0 + 5 + k * 9.0;
    const [x, z] = trackWorld(s, -SIDE_B * 5.1);
    const gy = ctx.terrain ? ctx.terrain.heightAt(x, z) : YB - 0.6;
    st.add(new THREE.DodecahedronGeometry(0.32, 0), PAL.rockSea.color, x, gy + 0.14, z, k * 0.8, 0, 0, 1.2, 0.6, 1.2);
    gl.add(new THREE.OctahedronGeometry(0.2, 0), crysCols[k % 4], x, gy + 0.52, z, k * 0.6, 0.1, 0, 0.78, 2.0, 0.78);
    gl.add(new THREE.OctahedronGeometry(0.14, 0), crysCols[(k + 1) % 4], x + 0.18, gy + 0.36, z - 0.12, k + 1.0, 0, -0.3, 0.72, 1.6, 0.72);
  }

  const groundMat = matV().clone();
  groundMat.polygonOffset = true;
  groundMat.polygonOffsetFactor = -1;
  groundMat.polygonOffsetUnits = -1;
  const mGround = new THREE.Mesh(ground.build(), groundMat);
  mGround.name = 'trainB-plus-grass-patches';
  mGround.receiveShadow = true;
  mGround.castShadow = false;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;

  const mStatic = new THREE.Mesh(st.build(), matV());
  mStatic.name = 'trainB-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;

  const mGlow = new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'trainB-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  const parts = [
    mGround,
    mStatic,
    mGlow,
    makeInst(benchProto(), benches, 0.9, 'trainB-plus-benches', false),
    makeInst(cargoStackProto(), cargo, 0.7, 'trainB-plus-cargo', false),
    makeInst(flowerBedProto(), flowerBeds, 1.0, 'trainB-plus-flowerbeds', false),
    makeInst(planterProto(), planters, 0.45, 'trainB-plus-planters', false),
  ].filter(Boolean);
  g.add(...parts);
}
