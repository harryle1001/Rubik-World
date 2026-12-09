// detail/trainB.js — Lớp chi tiết đợt 2 cho Ga Học viện Pha Lê (trainB).
// Group 'train-stations' đặt tại gốc thế giới (0,0,0) → dùng at(s) của train/route.js.
// Ngân sách: ≤ 6 lần vẽ (1 khối tĩnh matV + 1 khối phát sáng + 4 InstancedMesh có itemR).
import * as THREE from 'three';
import { PAL, matV, shade } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { at, S_B, S_B0, S_B1, YB, PLAT_H, PLAT_W, PHI } from '../train/route.js';
import { buildTrainBPlus } from './trainB-plus.js';

const EDGE = 1.85, SIDE_B = 1; // khớp train/stations.js (không import ngược tránh vòng phụ thuộc)
const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);

const trackWorld = (s, lat) => {
  const p = at(s);
  return [p.x - p.tz * lat, p.z + p.tx * lat, Math.atan2(p.tx, p.tz)];
};

function makeInst(geo, items, itemR, name, noCollide = false) {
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
  // Băng ghế gỗ sân ga 1,6 × 0,8 × 0,5 m
  b.box(-0.8, 0.8, 0.4, 0.46, -0.22, 0.22, PAL.wood.color);
  b.box(-0.8, 0.8, 0.54, 0.86, -0.26, -0.2, PAL.wood.color);
  for (const sx of [-0.66, 0.66]) {
    b.box(sx - 0.04, sx + 0.04, 0, 0.86, -0.24, 0.2, PAL.iron.color);
    b.box(sx - 0.05, sx + 0.05, 0.46, 0.54, -0.22, 0.2, PAL.brass.color);
  }
  return b.build();
}

function cartProto() {
  const b = new Batch();
  // Xe đẩy hành lý 1,6 × 1,0 × 0,8 m (sàn gỗ, 4 bánh sắt, tay đẩy đồng, rương phép màu Rubik)
  b.box(-0.4, 0.4, 0.26, 0.34, -0.78, 0.78, PAL.woodD.color);
  for (const sx of [-0.34, 0.34]) for (const sz of [-0.58, 0.58]) {
    b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 8), PAL.iron.color, sx, 0.13, sz, 0, 0, Math.PI / 2);
  }
  for (const sx of [-0.36, 0.36]) b.box(sx - 0.03, sx + 0.03, 0.34, 1.0, -0.78, -0.72, PAL.brass.color);
  b.box(-0.38, 0.38, 0.96, 1.02, -0.78, -0.72, PAL.brass.color);
  // 3 rương hành lý chồng lên nhau + lồng cú nhỏ
  b.box(-0.34, 0.34, 0.34, 0.66, -0.58, 0.08, PAL.rubikB.color);
  b.box(-0.35, 0.35, 0.48, 0.52, -0.59, 0.09, PAL.brass.color);
  b.box(-0.3, 0.3, 0.34, 0.62, 0.12, 0.68, PAL.rubikR.color);
  b.box(-0.26, 0.26, 0.66, 0.92, -0.44, 0.04, PAL.wood.color);
  b.cyl(0.02, 0.62, 0.38, 0.16, 0.28, PAL.brass.color, 7, 0.12);
  return b.build();
}

function planterProto() {
  const b = new Batch();
  b.box(-0.28, 0.28, 0, 0.28, -0.28, 0.28, PAL.stoneWarm.color);
  b.box(-0.31, 0.31, 0.24, 0.31, -0.31, 0.31, PAL.stoneCreamL.color);
  b.add(new THREE.DodecahedronGeometry(0.22, 0), PAL.leaf.color, 0, 0.38, 0, 0.4, 0, 0, 1.15, 0.72, 1.15);
  for (const [dx, dz, c] of [[-0.12, 0.08, PAL.flowerRed.color], [0.11, -0.09, PAL.flowerYellow.color], [0.03, 0.12, PAL.flowerPink.color]]) {
    b.add(new THREE.OctahedronGeometry(0.075, 0), c, dx, 0.48, dz);
  }
  return b.build();
}

function mossProto() {
  const b = new Batch();
  b.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.grassD.color, -0.16, 0.04, 0, 0.3, 0, 0, 1.45, 0.36, 0.62);
  b.add(new THREE.DodecahedronGeometry(0.2, 0), PAL.leaf.color, 0.18, 0.04, 0.03, 1.2, 0, 0, 1.25, 0.34, 0.58);
  b.cone(-0.04, 0.04, -0.02, 0.055, 0.15, PAL.grass.color, 4);
  return b.build();
}

export function buildDetail(ctx, root) {
  const g = new THREE.Group();
  g.name = 'trainB-detail';
  g.userData.detail = true;

  let seed = 7919;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const topB = YB + PLAT_H; // 56,5 m

  const st = new Batch(), gl = new Batch();
  const pushAlong = (target, sub, s, lat, y, ry = 0) => {
    const [x, z, ang] = trackWorld(s, lat);
    const geo = sub.build();
    geo.rotateY(ang + ry);
    geo.translate(x, y, z);
    target.list.push(geo);
  };

  // 1. Hai mái che sân ga đỏ hai dốc 16 × 3,6 × 4,2 m (cả nửa bắc & nửa nam sân ga + đầu hồi giữa S_B)
  // Cột đặt sát hai mép mái che để lòng sân ga 3,8 m luôn thông thoáng
  {
    const len = 16.0, w = 4.2, latC = SIDE_B * (EDGE + 2.65);
    const flagCols = [PAL.rubikY.color, PAL.rubikB.color, PAL.rubikG.color, AMETHYST, PAL.rubikR.color];
    for (const sOff of [-15.4, 15.4]) {
      const sMid = S_B + sOff;
      const cb = new Batch();
      // 4 đôi cột gỗ chân đá + kèo gỗ + mái ngói đỏ hai dốc 16 m
      for (const ds of [-7.4, -2.5, 2.5, 7.4]) {
        for (const dx of [-1.75, 1.75]) {
          cb.box(dx - 0.16, dx + 0.16, 0, 0.38, ds - 0.16, ds + 0.16, PAL.stoneWarm.color);
          cb.box(dx - 0.11, dx + 0.11, 0.38, 3.05, ds - 0.11, ds + 0.11, PAL.wood.color);
        }
        cb.box(-1.95, 1.95, 2.95, 3.12, ds - 0.1, ds + 0.1, PAL.woodD.color);
      }
      cb.box(-1.9, 1.9, 2.98, 3.12, -len / 2, len / 2, PAL.woodD.color);
      cb.gable(-w / 2, w / 2, -len / 2 - 0.3, len / 2 + 0.3, 3.12, w / 2 / PHI, PAL.roof.color);
      cb.box(-0.1, 0.1, 3.12 + w / 2 / PHI - 0.06, 3.12 + w / 2 / PHI + 0.08, -len / 2 - 0.32, len / 2 + 0.32, PAL.stoneCreamL.color);
      // Cờ tam giác màu Rubik treo dọc cả 2 diềm mái + cờ phướn đầu hồi
      for (let k = 0; k < 12; k++) {
        const zs = -len / 2 + 0.7 + k * 1.32;
        cb.add(new THREE.ConeGeometry(0.16, 0.34, 3).rotateX(Math.PI), flagCols[k % 5], 1.92, 2.82, zs);
        cb.add(new THREE.ConeGeometry(0.16, 0.34, 3).rotateX(Math.PI), flagCols[(k + 2) % 5], -1.92, 2.82, zs);
      }
      for (const [bx, bz, ci] of [[-1.75, -7.58, 0], [1.75, -7.58, 1], [-1.75, 7.58, 2], [1.75, 7.58, 3]]) {
        cb.box(bx - 0.28, bx + 0.28, 1.85, 2.9, bz - 0.03, bz + 0.03, flagCols[ci]);
        cb.box(bx - 0.3, bx + 0.3, 2.86, 2.95, bz - 0.04, bz + 0.04, PAL.brass.color);
      }
      pushAlong(st, cb, sMid, latC, topB, 0);

      // Đèn treo ấm dưới mái che
      for (const ds of [-5.0, 0, 5.0]) {
        const [lx, lz] = trackWorld(sMid + ds, latC);
        gl.cyl(lx, topB + 2.68, lz, 0.12, 0.24, PAL.lampGlow.color, 6);
      }
    }

    // Đầu hồi mái đỏ + viền kem trên mái chờ trung tâm S_B (khớp ngay khung hình ground-sau-a & top-sau-a)
    const pb = new Batch();
    pb.gable(-2.1, 2.1, -3.2, 3.2, 3.12, 0.95, PAL.roof.color);
    pb.box(-2.16, 2.16, 3.04, 3.14, -3.25, 3.25, PAL.stoneCreamL.color);
    pushAlong(st, pb, S_B, SIDE_B * (EDGE + 3.25), topB, 0);
  }

  // 2. Đồng hồ ga 2 mặt (1,0 × 1,0 × 0,2 m) treo trước đầu hồi trung tâm S_B (cao 2,75 m, không vướng đầu)
  {
    const clk = new Batch();
    clk.box(-0.06, 0.06, 0.48, 0.76, -0.06, 0.06, PAL.iron.color);
    clk.add(new THREE.CylinderGeometry(0.52, 0.52, 0.18, 16).rotateX(Math.PI / 2), PAL.ink.color, 0, 0, 0);
    clk.add(new THREE.CylinderGeometry(0.45, 0.45, 0.2, 16).rotateX(Math.PI / 2), PAL.stoneCreamL.color, 0, 0, 0);
    clk.add(new THREE.CylinderGeometry(0.54, 0.54, 0.14, 16).rotateX(Math.PI / 2), PAL.brass.color, 0, 0, 0);
    for (const sz of [-0.11, 0.11]) {
      // Kim giờ + kim phút + vạch 12h/3h/6h/9h
      clk.box(-0.025, 0.025, 0, 0.28, sz - 0.01, sz + 0.01, PAL.ink.color);
      clk.add(new THREE.BoxGeometry(0.03, 0.22, 0.02), PAL.rubikR.color, 0.08, 0.05, sz, 0, 0, -1.05);
      for (let q = 0; q < 4; q++) {
        const a = q * Math.PI / 2;
        clk.box(Math.sin(a) * 0.36 - 0.02, Math.sin(a) * 0.36 + 0.02, Math.cos(a) * 0.36 - 0.02, Math.cos(a) * 0.36 + 0.02, sz - 0.01, sz + 0.01, PAL.ink.color);
      }
    }
    pushAlong(st, clk, S_B, SIDE_B * (EDGE + 1.55), topB + 3.18, 0);
  }

  // 3. Tám băng ghế gỗ (1,6 × 0,8 × 0,5 m) dọc lưng sân ga, chừa trống khoảng giữa S_B ± 6 đã có ghế cũ
  const benches = [];
  for (const ds of [-24.5, -19.5, -14.5, -9.5, 9.5, 14.5, 19.5, 24.5]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * (EDGE + 4.15));
    benches.push([x, topB, z, ang + Math.PI / 2, 1.0]);
  }

  // 4. Sáu xe đẩy hành lý (1,6 × 1,0 × 0,8 m) nép mép sau & hai đầu sân ga (ngoài lối đi chính)
  const carts = [];
  for (const [ds, latOff, rotOff] of [[-22.0, 3.85, -0.15], [-14.0, 3.9, 0.12], [-7.8, 3.85, 0.18], [7.8, 3.85, -0.14], [14.0, 3.9, 0.12], [22.0, 3.85, -0.2]]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * (EDGE + latOff));
    carts.push([x, topB, z, ang + rotOff, 1.0]);
  }

  // 5. Hai mươi tư chậu hoa đá dọc chân tường tây lâu đài & cạnh cột sân ga
  const planters = [];
  for (const ds of [-26, -21, -16, -11.5, -6.8, 6.8, 11.5, 16, 21, 26]) {
    const [x, z, ang] = trackWorld(S_B + ds, SIDE_B * (EDGE + 4.65));
    planters.push([x, topB, z, ang + rnd() * 0.5, 1.0]);
  }
  for (let k = 0; k < 14; k++) {
    const s = S_B0 - 4 + k * 4.5;
    const [x, z] = trackWorld(s, SIDE_B * 12.6); // sát chân tường dãy tây lâu đài (v ≈ -117,4)
    const gy = ctx.terrain ? ctx.terrain.heightAt(x, z) : YB - 0.6;
    planters.push([x, gy, z, rnd() * 6.28, 1.0]);
  }

  // 6. Bốn mươi cụm rêu + cỏ chân tường thành, chân sân ga & chân tường lâu đài (noCollide)
  const moss = [];
  for (let i = 0; i < 20; i++) {
    const s = S_B0 + 1.5 + i * 2.68;
    const [x, z, ang] = trackWorld(s, SIDE_B * (EDGE + PLAT_W - 0.08));
    moss.push([x, topB + 0.01, z, ang, 0.85 + rnd() * 0.25]);
  }
  for (let i = 0; i < 20; i++) {
    const s = S_B0 + 2 + i * 2.6;
    const lat = i % 2 ? SIDE_B * 12.9 : -SIDE_B * 5.2; // chân tường lâu đài & chân tường thành tây
    const [x, z, ang] = trackWorld(s, lat);
    const gy = ctx.terrain ? ctx.terrain.heightAt(x, z) : YB - 0.6;
    moss.push([x, gy + 0.02, z, ang + rnd() * 0.4, 0.9 + rnd() * 0.3]);
  }

  const mStatic = new THREE.Mesh(st.build(), matV());
  mStatic.name = 'trainB-detail-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;

  const mGlow = new THREE.Mesh(gl.build(), toon('#ffffff', { vertexColors: true, emissive: '#ffd27a', emissiveIntensity: 0.48 }));
  mGlow.name = 'trainB-detail-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  g.add(
    mStatic,
    mGlow,
    makeInst(benchProto(), benches, 0.9, 'trainB-benches', false),
    makeInst(cartProto(), carts, 1.0, 'trainB-carts', false),
    makeInst(planterProto(), planters, 0.45, 'trainB-planters', false),
    makeInst(mossProto(), moss, 0.45, 'trainB-moss', true),
  );
  buildTrainBPlus(ctx, g);

  root.add(g);
  Promise.resolve().then(() => {
    let r = g; while (r.parent) r = r.parent;
    if (r === ctx.scene && ctx && ctx.detailLayer) ctx.detailLayer.add(g);
  });
  return g;
}
