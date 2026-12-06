// detail/alley-plus.js — Nâng mật độ đợt 2 cho Phố Phép Thuật (alley).
// Gọi từ detail/alley.js, add vào cùng group 'alley-detail' (6 lần vẽ thêm → tổng 12 ≤ 21).
import * as THREE from 'three';
import { PHI } from '../layout.js';
import { PAL, matV, shade } from '../standard.js';
import { toon } from '../style.js';
import { Batch } from '../academy/geo.js';
import { toWorld, heightLocal } from '../academy/plan.js';
import { vc, hw } from '../academy/alley.js';

const AMETHYST = PAL.rubikB.color.clone().lerp(PAL.flowerPink.color, 0.45);
const PLAZA = -14;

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

function pottedTreeProto() {
  const b = new Batch();
  const wood = PAL.wood.color, woodD = PAL.woodD.color;
  const leaf = PAL.leaf.color, leafD = PAL.leafD.color, grass = PAL.grass.color;
  // Chậu gỗ 0,68 × 0,55 × 0,68 m + cây cảnh nhỏ cao ~3,1 m (tán nằm trên 1,7 m, không choán lối)
  b.box(-0.34, 0.34, 0, 0.48, -0.34, 0.34, woodD);
  b.box(-0.37, 0.37, 0.44, 0.54, -0.37, 0.37, wood);
  b.box(-0.28, 0.28, 0.48, 0.55, -0.28, 0.28, PAL.soil.color);
  b.cyl(0, 0.52, 0, 0.13, 1.35, woodD, 6, 0.1);
  b.add(new THREE.DodecahedronGeometry(0.74, 0), leafD, 0, 2.15, 0, 0.3, 0, 0, 1.1, 0.9, 1.1);
  b.add(new THREE.DodecahedronGeometry(0.58, 0), leaf, -0.3, 2.55, 0.22, 1.1, 0, 0, 1.0, 0.85, 1.0);
  b.add(new THREE.DodecahedronGeometry(0.52, 0), grass, 0.28, 2.65, -0.2, 2.0, 0, 0, 1.0, 0.85, 1.0);
  for (const [dx, dy, dz, c] of [
    [-0.45, 2.35, 0.35, PAL.flowerPink.color],
    [0.38, 2.55, 0.28, PAL.flowerYellow.color],
    [0.12, 2.88, -0.22, PAL.flowerRed.color],
  ]) b.add(new THREE.OctahedronGeometry(0.09, 0), c, dx, dy, dz);
  return b.build();
}

function vineProto() {
  const b = new Batch();
  const leaf = PAL.leaf.color, leafD = PAL.leafD.color, grass = PAL.grass.color;
  // Cụm dây leo bám tường (dọc tường + rủ nhẹ)
  b.add(new THREE.DodecahedronGeometry(0.38, 0), leafD, 0, 0, 0, 0.4, 0, 0, 0.9, 1.65, 0.35);
  b.add(new THREE.DodecahedronGeometry(0.32, 0), leaf, 0.22, 0.48, 0.04, 1.1, 0, 0, 0.85, 1.35, 0.32);
  b.add(new THREE.DodecahedronGeometry(0.28, 0), grass, -0.2, -0.45, 0.05, 1.9, 0, 0, 0.82, 1.25, 0.3);
  b.add(new THREE.OctahedronGeometry(0.08, 0), PAL.flowerYellow.color, 0.14, 0.22, 0.14);
  b.add(new THREE.OctahedronGeometry(0.08, 0), PAL.flowerPink.color, -0.14, -0.2, 0.14);
  return b.build();
}

function denseSignProto() {
  const b = new Batch();
  const tint = shade('stoneCreamL', 1.08); // nhân instanceColor cho bảng treo dày
  // Cần sắt rèn + bảng treo hai mặt (0,95 × 0,6 × 0,12 m) hướng dọc trục +z cục bộ ra lối
  b.box(-0.04, 0.04, 0.32, 0.39, 0, 1.02, PAL.iron.color);
  b.add(new THREE.BoxGeometry(0.05, 0.05, 0.56), PAL.iron.color, 0, 0.16, 0.26, 0, -0.65, 0);
  b.box(-0.05, 0.05, -0.32, 0.28, 0.12, 0.98, tint);
  b.box(-0.065, 0.065, 0.23, 0.3, 0.1, 1.0, PAL.brass.color);
  b.box(-0.065, 0.065, -0.34, -0.27, 0.1, 1.0, PAL.brass.color);
  b.add(new THREE.OctahedronGeometry(0.14, 0), PAL.lampGlow.color, 0, -0.02, 0.55, 0, 0, 0, 0.65, 1.0, 1.0);
  return b.build();
}

export function buildAlleyPlus(ctx, g) {
  let seed = 8317;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gy = (u, v) => { const [x, z] = toWorld(u, v); return heightLocal(u, v, x, z); };

  const gr = new Batch(), st = new Batch(), gl = new Batch();
  const stoneW = PAL.stoneWarmL.color, stoneD = PAL.stoneWarmD.color;

  // 1. Mảng mặt đất màu (cao 2,5 cm trên mặt lát cobble gy+0,05, polygonOffset, noCollide, tên chứa 'grass'):
  //    Bó vỉa đá dọc hai mép hẻm + vòng lát quảng trường + dải rêu/cỏ sát chân tường
  for (let u = 26; u >= -86; u -= 2.0) {
    for (const s of [-1, 1]) {
      const v = vc(u) + s * (hw(u) - 0.18), [x, z] = toWorld(u, v), y = gy(u, v) + 0.052;
      gr.box(x - 0.26, x + 0.26, y, y + 0.025, z - 0.95, z + 0.95, Math.abs(u | 0) % 4 < 2 ? stoneW : stoneD);
      const vg = vc(u) + s * (hw(u) - 0.44), [xg, zg] = toWorld(u, vg), yg = gy(u, vg) + 0.052;
      if (rnd() < 0.55) {
        gr.box(xg - 0.28, xg + 0.28, yg, yg + 0.026, zg - 0.65, zg + 0.65, rnd() < 0.5 ? PAL.grass.color : PAL.grassD.color);
      }
    }
  }
  // Thảm cỏ nhỏ sát bức tường đá phía đông quảng trường (v = 133,8..135,1, u = -22..-6)
  for (let u = -21.5; u <= -6.5; u += 2.2) {
    const [x, z] = toWorld(u, 134.4), y = gy(u, 134.4) + 0.052;
    gr.box(x - 0.72, x + 0.72, y, y + 0.026, z - 1.0, z + 1.0, Math.round(u) % 2 ? PAL.grass.color : PAL.grassD.color);
  }
  // Vành gạch màu quanh đài phun quảng trường (PLAZA = -14)
  {
    const [fx, fz] = toWorld(PLAZA, vc(PLAZA) - 0.6), fy = gy(PLAZA, vc(PLAZA) - 0.6) + 0.054;
    const ringCols = [stoneW, PAL.roofL.color, PAL.sand.color, stoneD];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      gr.add(new THREE.BoxGeometry(0.78, 0.025, 0.48), ringCols[k % 4], fx + Math.cos(a) * 2.25, fy + 0.014, fz + Math.sin(a) * 2.25, -a);
    }
  }

  // 2. Dây đèn lồng giăng dày dọc cả phố + đèn lồng treo tường + dải đèn tường quảng trường
  const lanternCols = [PAL.lampGlow.color, PAL.rubikO.color, PAL.flowerPink.color, PAL.rubikY.color];
  const stringUsPlus = [25, 20, 9, -4, -15, -24, -41, -52, -64, -76];
  stringUsPlus.forEach((u, si) => {
    const vL = vc(u) - hw(u) - 0.15, vR = vc(u + 0.9) + hw(u + 0.9) + 0.15;
    const [x0, z0] = toWorld(u, vL), [x1, z1] = toWorld(u + 0.9, vR);
    const yTop = gy(u, vc(u)) + 6.1 + (si % 2) * 0.55, segs = 8;
    for (let k = 0; k < segs; k++) {
      const t0 = k / segs, t1 = (k + 1) / segs;
      const ya = yTop - Math.sin(t0 * Math.PI) * 0.72, yb = yTop - Math.sin(t1 * Math.PI) * 0.72;
      const xa = x0 + (x1 - x0) * t0, za = z0 + (z1 - z0) * t0;
      const xb = x0 + (x1 - x0) * t1, zb = z0 + (z1 - z0) * t1;
      const len = Math.hypot(xb - xa, yb - ya, zb - za);
      st.add(new THREE.BoxGeometry(0.032, 0.032, len), PAL.iron.color, (xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2, Math.atan2(xb - xa, zb - za), -Math.asin((yb - ya) / (len || 1)), 0);
      if (k > 0) {
        st.cyl(xa, ya - 0.2, za, 0.12, 0.04, PAL.brass.color, 6);
        gl.cyl(xa, ya - 0.46, za, 0.17, 0.26, lanternCols[(si + k) % lanternCols.length], 6);
      }
    }
  });

  // Đèn lồng gắn tường dọc hai bên cửa tiệm (cao 2,8 m, nhô 0,4 m) + dải đèn + giỏ hoa trên tường đông quảng trường
  for (let i = 0, u = 24; u >= -80; i++, u -= 7.2) {
    if (Math.abs(u - PLAZA) < 5) continue;
    const side = i % 2 ? 1 : -1;
    const v = vc(u) + side * (hw(u) - 0.15);
    const [x, z] = toWorld(u, v), y = gy(u, v) + 2.85;
    const dx = -side * 0.36;
    st.box(Math.min(x, x + dx), Math.max(x, x + dx), y + 0.18, y + 0.24, z - 0.04, z + 0.04, PAL.iron.color);
    st.cyl(x + dx, y - 0.12, z, 0.11, 0.04, PAL.brass.color, 6);
    gl.cyl(x + dx, y - 0.32, z, 0.13, 0.22, lanternCols[i % 2 ? 0 : 1], 6);
  }
  // Tường đá đông quảng trường (v = 134,8, u = -21..-7): dải dây đèn + giỏ hoa treo tường (như concept ground-sau-a.png)
  for (const [u, yOff, col] of [[-20, 3.2, PAL.flowerPink.color], [-16, 3.4, PAL.rubikO.color], [-11, 3.2, PAL.flowerYellow.color], [-7, 3.3, AMETHYST]]) {
    const [x, z] = toWorld(u, 134.8), y = gy(u, 134.8) + yOff;
    st.box(x - 0.45, x, y + 0.3, y + 0.36, z - 0.04, z + 0.04, PAL.woodD.color);
    st.cyl(x - 0.38, y - 0.06, z, 0.2, 0.18, col, 6, 0.24);
    st.add(new THREE.DodecahedronGeometry(0.24, 0), PAL.leaf.color, x - 0.38, y + 0.16, z);
    gl.add(new THREE.SphereGeometry(0.08, 6, 5), PAL.lampGlow.color, x - 0.2, y + 0.2, z + 0.4);
  }

  // 3. Ống khói + làn khói trắng bổ sung trên mái dãy giữa và cuối phố (nổi bật từ trên cao)
  for (const [u, side, hRoof] of [
    [24, 1, 10.6], [10, -1, 13.4], [-2, 1, 10.8], [-22, -1, 13.2],
    [-34, 1, 10.6], [-44, -1, 13.4], [-55, 1, 10.6], [-72, -1, 13.2],
  ]) {
    const v = vc(u) + side * (hw(u) + 2.0), [x, z] = toWorld(u, v), y = gy(u, v) + hRoof;
    st.box(x - 0.22, x + 0.22, y - 0.4, y + 0.85, z - 0.22, z + 0.22, PAL.roof.color);
    st.box(x - 0.27, x + 0.27, y + 0.8, y + 0.94, z - 0.27, z + 0.27, PAL.stoneCreamL.color);
    for (let k = 0; k < 3; k++) {
      st.add(new THREE.DodecahedronGeometry(0.18 + k * 0.08, 0), PAL.stoneCreamL.color, x + k * 0.15, y + 1.2 + k * 0.36, z - k * 0.1);
    }
  }

  // 4. Biển hiệu treo dày hai bên phố (InstancedMesh, noCollide, cao 3,2..4,1 m)
  const signCols = [PAL.woodD.color, PAL.shutter.color, PAL.rubikR.color, PAL.rubikB.color, AMETHYST, PAL.roofD.color];
  const denseSigns = [];
  for (let i = 0, u = 25; u >= -82; i++, u -= 5.6) {
    if (Math.abs(u - PLAZA) < 4.5 && i % 2 === 1) continue;
    const side = i % 2 ? 1 : -1;
    const fv = vc(u) + side * (hw(u) - 0.08), [x, z] = toWorld(u, fv), y = gy(u, fv) + 3.25 + (i % 3) * 0.32;
    const dv = vc(u + 0.5) - vc(u - 0.5);
    const faceRy = Math.atan2(-side, side * dv);
    denseSigns.push([x, y, z, faceRy, 1.0, signCols[i % signCols.length]]);
  }

  // 5. Cây xanh rải trong phố ở các khoảng rộng (cổng, hốc tháp tây, góc quảng trường, trước ngân hàng — không chắn lối 4,2 m)
  const trees = [];
  for (const [u, v] of [
    [29.5, vc(29.5) - 3.3], [29.5, vc(29.5) + 3.3],
    [-30.5, 121.8], [-34.5, 121.8], [-38.5, 121.8],
    [-21.5, vc(-21.5) - hw(-21.5) + 0.65], [-6.5, vc(-6.5) - hw(-6.5) + 0.65],
    [-21.2, 134.0], [-14.0, 134.2], [-6.8, 134.0],
    [-81.5, 133.4], [-85.0, 133.4],
    [-86.2, vc(-86.2) - 3.4], [-86.2, vc(-86.2) + 3.4],
  ]) {
    const [x, z] = toWorld(u, v);
    trees.push([x, gy(u, v), z, rnd() * 6.28, 0.92 + rnd() * 0.2]);
  }

  // 6. Dây leo xanh bám tường & mái phố (InstancedMesh, noCollide, thấy rõ từ cả mặt đất & trên cao)
  const vines = [];
  for (let i = 0; i < 36; i++) {
    const u = 26 - i * 3.05, side = i % 2 ? 1 : -1;
    const isPlazaEast = side > 0 && u > PLAZA - 9 && u < PLAZA + 8;
    const v = isPlazaEast ? 134.9 : vc(u) + side * (hw(u) - 0.05);
    const [x, z] = toWorld(u, v), ry = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    vines.push([x, gy(u, v) + 2.2 + (i % 4) * 1.1, z, ry, 0.9 + rnd() * 0.35]);
  }

  const mGround = new THREE.Mesh(
    gr.build(),
    toon('#ffffff', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  mGround.name = 'alley-plus-curbs-grass';
  mGround.castShadow = false;
  mGround.receiveShadow = true;
  mGround.userData.noCollide = true;
  mGround.matrixAutoUpdate = false;

  const mStatic = new THREE.Mesh(st.build(), matV());
  mStatic.name = 'alley-plus-static';
  mStatic.castShadow = false;
  mStatic.receiveShadow = true;
  mStatic.matrixAutoUpdate = false;

  const mGlow = new THREE.Mesh(gl.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mGlow.name = 'alley-plus-glow';
  mGlow.castShadow = false;
  mGlow.userData.noCollide = true;
  mGlow.matrixAutoUpdate = false;

  g.add(
    mGround,
    mStatic,
    mGlow,
    makeInst(denseSignProto(), denseSigns, 0.7, 'alley-plus-signs', true),
    makeInst(pottedTreeProto(), trees, 0.45, 'alley-plus-trees', false),
    makeInst(vineProto(), vines, 0.45, 'alley-plus-vines-grass', true),
  );
}
