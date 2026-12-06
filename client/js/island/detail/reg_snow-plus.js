// detail/reg_snow-plus.js — Nâng mật độ Núi Tuyết & Đài khí tượng (đợt 2):
// thông phủ tuyết dày theo cụm · đá tảng phủ tuyết · lối bậc đá có lan can + đèn lồng dày · mảng tuyết/đá lát mặt đất (polygonOffset)
// · băng ghế, cột cờ, chảo thu, dây neo cột gió, người tuyết bổ sung. Cộng thêm 7 lần vẽ (tổng khu ≤ 21), 0 khi ?low.
import { THREE, Batch, COL, PAL, PHI, rng, matV, addStatic, addGlow, addInstanced, snowPineGeo, snowman, lantern, fence, bench } from './common.js';

let _matVOff = null;
function matVOffset() {
  if (_matVOff) return _matVOff;
  // kế thừa vật liệu toon 4 bậc của matV(), bật polygonOffset tránh z-fighting với mặt đất
  _matVOff = matV().clone();
  _matVOff.polygonOffset = true;
  _matVOff.polygonOffsetFactor = -1;
  _matVOff.polygonOffsetUnits = -1;
  return _matVOff;
}

/** thông phủ tuyết cao 4 tầng (≈ 6,2 m): silhouette rõ từ trên cao */
export function snowPineTallGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.25, 1.3, COL.woodD, 6);
  [[1.45, 1.2, 2.0], [1.18, 2.4, 1.85], [0.9, 3.6, 1.65], [0.6, 4.7, 1.45]].forEach(([rr, y0, h], i) => {
    b.cone(0, y0, 0, rr, h, i < 3 ? COL.greenD : COL.green, 7);
    b.cone(0, y0 + h * 0.42, 0, rr * 0.64, h * 0.58, COL.snow, 7);
  });
  const g = b.build(); g.userData.detailName = 'detail-snow-foliage'; return g;
}

/** bụi cây phủ tuyết (dành cho sườn tuyết) */
export function snowBushGeo() {
  const b = new Batch();
  b.cyl(0, 0, 0, 0.85, 0.55, COL.greenD, 8, 0.78);
  b.add(new THREE.IcosahedronGeometry(0.68, 0), COL.green, 0, 0.72, 0, 0.3, 0, 0, 1.2, 0.8, 1.1);
  b.add(new THREE.SphereGeometry(0.56, 7, 4, 0, 6.29, 0, 1.4), COL.snow, 0, 0.88, 0, 0, 0, 0, 1.15, 0.55, 1.05);
  const g = b.build(); g.userData.detailName = 'detail-snow-bush'; return g;
}

/** đá tảng phủ tuyết (chỉ dùng PAL.stoneWarmD/stoneWarm + COL.snow) */
export function snowRockGeo() {
  const b = new Batch();
  b.add(new THREE.DodecahedronGeometry(1.0, 0), COL.stoneD, 0, 0.55, 0, 0.4, 0.15, 0, 1.25, 0.85, 1.05);
  b.add(new THREE.DodecahedronGeometry(0.65, 0), PAL.stoneWarm.hex, 0.75, 0.36, 0.35, 1.1, 0, 0.2, 1.1, 0.72, 0.95);
  b.add(new THREE.SphereGeometry(0.78, 7, 4, 0, 6.29, 0, 1.35), COL.snow, -0.05, 1.0, 0, 0, 0, 0, 1.22, 0.42, 1.0);
  b.add(new THREE.SphereGeometry(0.45, 6, 3, 0, 6.29, 0, 1.35), COL.snow2, 0.72, 0.68, 0.32, 0, 0, 0, 1.05, 0.38, 0.9);
  const g = b.build(); g.userData.detailName = 'detail-rock'; return g;
}

/** khoảng cách từ điểm (u,v) tới đoạn thẳng (x0,z0)-(x1,z1) */
function segDist(u, v, x0, z0, x1, z1) {
  const vx = x1 - x0, vz = z1 - z0, L2 = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((u - x0) * vx + (v - z0) * vz) / L2));
  return Math.hypot(u - (x0 + vx * t), v - (z0 + vz * t));
}

export function buildRegSnowPlus(R, g) {
  const rnd = rng(5519), Y = 55;
  const A = [34, 1.6, 118], Bt = [8, Y, 6];
  const dx = A[0] - 8, dz = A[2] - 6, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, ang = Math.atan2(ux, uz);
  const ox = -uz * 4, oz = ux * 4;
  // đường tim bậc đá nối từ cửa nam sân đỉnh (0.5, 7.8) tới bậc cuối d = 86 m
  const stairPt = d => [8 + ux * d + ox, 6 + uz * d + oz];
  const [st0x, st0z] = stairPt(8.2), [st1x, st1z] = stairPt(88);
  const nearCorridor = (u, v, pad = 4.2) =>
    segDist(u, v, 0.5, 7.8, st0x, st0z) < pad ||
    segDist(u, v, st0x, st0z, st1x, st1z) < pad ||
    segDist(u, v, Bt[0], Bt[2], A[0], A[2]) < pad + 1.2 ||
    Math.hypot(u - A[0], v - A[2]) < 8.5 ||
    Math.hypot(u, v) < 13.5;

  // ---------- 1. Mảng mặt đất màu (1 mesh tĩnh, polygonOffset, tên có grass → không va chạm) ----------
  const gb = new Batch();
  // đá lát bước trên sân đỉnh từ cửa đài (-2.4, -3.0) ra cửa rào nam (0, 7.3) & rẽ sang lều khí tượng (3.8, 3.0)
  const slabs = [
    [-2.4, -2.2], [-2.0, -0.8], [-1.5, 0.6], [-0.9, 2.1], [-0.4, 3.6], [0.0, 5.1], [0.3, 6.6],
    [-0.2, 0.8], [1.1, 1.5], [2.4, 2.2], [-3.8, 0.5], [-4.8, 1.8],
  ];
  slabs.forEach(([u, v], i) => {
    gb.add(new THREE.BoxGeometry(0.95 + (i % 2) * 0.25, 0.03, 0.72 + (i % 3) * 0.14), i % 2 ? COL.stone : COL.stoneD, u, Y + 0.16, v, (i * 0.37) % 1.2);
  });
  // mảng tuyết mỏng rải quanh mép sân đỉnh + quanh lều + sau nhà đài (cao 2.5 cm)
  const patches = [
    [-5.8, -1.2, 1.6, 0], [-6.2, 2.2, 1.5, 0.5], [-4.6, 5.6, 1.4, 1.1], [4.8, 4.8, 1.5, 0.7],
    [5.8, -0.4, 1.3, 0.2], [4.2, -5.8, 1.8, 0.9], [-2.4, -8.8, 2.0, 0.1], [1.8, 6.2, 1.2, 0.4],
  ];
  patches.forEach(([u, v, r, a], i) => {
    gb.add(new THREE.CylinderGeometry(r, r * 1.12, 0.025, 7), i % 2 ? COL.snow : COL.snow2, u, Y + 0.155, v, a);
  });
  // mảng rêu/đất chân rừng thông thấp (h < 32 m)
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39996 + 0.7, r = 74 + (i % 5) * 8, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 3 || h > 32 || nearCorridor(u, v, 5)) continue;
    gb.add(new THREE.CylinderGeometry(2.2, 2.6, 0.03, 7), i % 2 ? COL.grassD : PAL.forest.hex, u, h + 0.02, v, a);
  }
  const gMesh = new THREE.Mesh(gb.build(), matVOffset());
  gMesh.receiveShadow = true; gMesh.name = 'detail-grass';
  g.add(gMesh);

  // ---------- 2. Lối bậc đá + lan can liên tục + đèn lồng dày + vật sân đỉnh (2 draw call: bPlus + glowPlus) ----------
  const b = new Batch(), glow = new Batch();
  // đoạn nối từ cổng nam sân đỉnh (0.4, 7.6) → đầu cầu thang (st0x, st0z)
  {
    const nx = st0x - 0.4, nz = st0z - 7.6, nL = Math.hypot(nx, nz), nux = nx / nL, nuz = nz / nL, nang = Math.atan2(nux, nuz);
    const N0 = 6;
    for (let i = 0; i <= N0; i++) {
      const t = i / N0, u = 0.4 + nx * t, v = 7.6 + nz * t, h = Math.max(R.h(u, v), Y - t * (Y - R.h(st0x, st0z)));
      if (i < N0) {
        b.add(new THREE.BoxGeometry(2.4, 0.28, 0.95), i % 2 ? COL.stoneD : PAL.stoneWarm.hex, u, h + 0.08, v, nang);
        b.add(new THREE.BoxGeometry(2.5, 0.05, 1.0), COL.snow, u, h + 0.24, v, nang);
      }
      if (i === 0 || i === 3) {
        for (const sd of [-1, 1]) {
          const px = u - nuz * sd * 1.4, pz = v + nux * sd * 1.4, ph = R.h(px, pz);
          b.cyl(px, ph, pz, 0.07, 1.3, COL.woodD, 5);
          b.box(px - 0.09, px + 0.09, ph + 1.3, ph + 1.36, pz - 0.09, pz + 0.09, COL.snow);
          if (i === 0) {
            b.cyl(px, ph + 1.3, pz, 0.05, 0.4, COL.woodD, 5);
            lantern(b, glow, px, ph + 1.65, pz, 0.95);
          }
        }
      }
    }
    // tay vịn gỗ nối cổng nam → đầu cầu thang
    for (const sd of [-1, 1]) {
      const x0 = 0.4 - nuz * sd * 1.4, z0 = 7.6 + nux * sd * 1.4, y0 = R.h(x0, z0) + 1.1;
      const x1 = st0x - nuz * sd * 1.4, z1 = st0z + nux * sd * 1.4, y1 = R.h(x1, z1) + 1.1;
      const rL = Math.hypot(x1 - x0, z1 - z0), pitch = Math.atan2(y1 - y0, rL);
      b.add(new THREE.BoxGeometry(0.08, 0.08, rL + 0.1), COL.wood, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, nang, -pitch);
    }
  }
  // lan can liên tục + đèn lồng dày dọc đoạn đã có (i = 0..21) và kéo dài xuống sườn dưới (i = 22..52)
  for (let i = 0; i < 53; i++) {
    const d = 8.2 + i * 1.5, [u, v] = stairPt(d), h = R.h(u, v);
    if (i >= 22) {
      b.add(new THREE.BoxGeometry(2.4, 0.3, 0.95), i % 2 ? COL.stoneD : PAL.stoneWarm.hex, u, h + 0.1, v, ang);
      b.add(new THREE.BoxGeometry(2.5, 0.06, 1.0), COL.snow, u, h + 0.27, v, ang);
    }
    // nối tay vịn giữa bậc i và bậc i+1 (cứ 2 bậc 1 thanh cho ít tam giác, vẫn liền mạch)
    if (i % 2 === 0 && i < 52) {
      const [u2, v2] = stairPt(8.2 + (i + 2) * 1.5);
      for (const sd of [-1, 1]) {
        const x0 = u - uz * sd * 1.4, z0 = v + ux * sd * 1.4, y0 = R.h(x0, z0) + 1.05;
        const x1 = u2 - uz * sd * 1.4, z1 = v2 + ux * sd * 1.4, y1 = R.h(x1, z1) + 1.05;
        const rL = Math.hypot(x1 - x0, z1 - z0), pitch = Math.atan2(y1 - y0, rL);
        b.add(new THREE.BoxGeometry(0.08, 0.07, rL + 0.15), COL.wood, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, ang, -pitch);
        b.add(new THREE.BoxGeometry(0.09, 0.03, rL), COL.snow, (x0 + x1) / 2, (y0 + y1) / 2 + 0.05, (z0 + z1) / 2, ang, -pitch);
      }
    }
    // cột + đèn lồng xen kẽ mỗi 3 bậc (trừ những bậc đã có cột ở i%5===2 của reg_snow.js)
    const needPost = (i >= 22 && i % 4 === 0) || (i < 22 && i % 5 !== 2 && i % 3 === 0);
    if (needPost) {
      const lampSide = (i % 2 === 0) ? 1 : -1;
      for (const sd of [-1, 1]) {
        const px = u - uz * sd * 1.4, pz = v + ux * sd * 1.4, ph = R.h(px, pz);
        b.cyl(px, ph, pz, 0.07, 1.35, COL.woodD, 5);
        b.box(px - 0.09, px + 0.09, ph + 1.35, ph + 1.41, pz - 0.09, pz + 0.09, COL.snow);
        if (sd === lampSide) {
          b.cyl(px, ph + 1.35, pz, 0.055, 0.65, COL.woodD, 5);
          b.add(new THREE.BoxGeometry(0.42, 0.08, 0.09), COL.woodD, px + uz * sd * 0.15, ph + 1.98, pz - ux * sd * 0.15, ang);
          lantern(b, glow, px + uz * sd * 0.3, ph + 1.9, pz - ux * sd * 0.3, 0.95);
        }
      }
    }
  }

  // vật đặc trưng trên sân đỉnh (thấy rõ từ trên cao như concept top-sau-a/b)
  bench(b, -4.9, Y, 1.2, 1.25, COL.wood, COL.woodD);
  bench(b, 2.2, Y, 5.4, -0.35, COL.wood, COL.woodD);
  bench(b, 5.3, Y, 0.8, -1.45, COL.wood, COL.woodD);
  // cột cờ Rubik ở góc đông bắc sân đỉnh
  b.cyl(4.9, Y, -5.2, 0.08, 5.2, COL.ironL, 6);
  b.add(new THREE.SphereGeometry(0.14, 6, 4), COL.yellow, 4.9, Y + 5.25, -5.2);
  b.box(4.95, 6.2, Y + 4.4, Y + 5.0, -5.23, -5.17, COL.red);
  b.box(4.95, 6.2, Y + 4.1, Y + 4.4, -5.23, -5.17, COL.blue);
  // 2 chảo thu nhỏ trên giá đỡ (concept top-sau-b)
  for (const [du, dv, ry] of [[-5.8, -0.6, 0.8], [2.8, -5.8, -0.7]]) {
    b.cyl(du, Y, dv, 0.06, 1.1, COL.ironL, 5);
    b.add(new THREE.SphereGeometry(0.55, 10, 6, 0, 6.29, 0, 1.1), COL.snow, du, Y + 1.25, dv, ry, 0.9);
  }
  // 3 dây neo cột gió (5.5, -2) như concept ground-sau-a/b
  for (let k = 0; k < 3; k++) {
    const ka = k * 2.094 + 0.4, ax = 5.5 + Math.cos(ka) * 2.4, az = -2 + Math.sin(ka) * 2.4;
    const dxw = ax - 5.5, dzw = az + 2, dyw = -5.2, wL = Math.hypot(dxw, dyw, dzw);
    const wire = new THREE.CylinderGeometry(0.018, 0.018, wL, 4);
    wire.translate(0, wL / 2, 0); wire.rotateX(Math.PI / 2);
    const m4 = new THREE.Matrix4().lookAt(new THREE.Vector3(ax, Y, az), new THREE.Vector3(5.5, Y + 5.2, -2), new THREE.Vector3(0, 1, 0));
    wire.applyMatrix4(m4);
    b.add(wire, COL.iron, 5.5, Y + 5.2, -2);
    b.cyl(ax, Y, az, 0.06, 0.25, COL.iron, 5);
  }
  // 4 người tuyết bổ sung trên sườn tuyết (r 18..28 m, rõ từ trên)
  [[-16, 20, 0.4, 1.05], [22, 24, -0.5, 1.1], [-24, -18, 0.9, 1.0], [-20, 10, 0.2, 1.0]].forEach(([u, v, r, s]) => {
    snowman(b, u, R.h(u, v), v, r, s);
  });
  // hàng rào gỗ có tuyết quanh sân ga cáp treo (chừa lối rộng phía tây/bắc lên núi)
  fence(b, A[0] - 4.8, A[2] + 3.8, A[0] + 4.8, A[2] + 3.8, A[1], { snow: true });
  fence(b, A[0] + 4.8, A[2] + 3.8, A[0] + 4.8, A[2] - 3.6, A[1], { snow: true });

  addStatic(g, b);
  addGlow(g, glow);

  // ---------- 3. Thông phủ tuyết dày theo cụm + Đá tảng phủ tuyết + Bụi tuyết (InstancedMesh, userData.itemR) ----------
  const tallPines = [], midPines = [], rocksBig = [], rocksSmall = [], snowBushes = [];

  // cụm thông cao (4 tầng) rải thành 18 cụm quanh sườn tuyết & vành đai r = 18..105 m
  for (let c = 0; c < 18; c++) {
    const ca = c * 2.39996 + 0.3, cr = 20 + (c % 5) * 16 + rnd() * 10;
    const cu = Math.cos(ca) * cr, cv = Math.sin(ca) * cr;
    const count = 4 + (c % 3);
    for (let j = 0; j < count; j++) {
      const ja = rnd() * 6.283, jr = j === 0 ? 0 : 3.0 + rnd() * 5.6;
      const u = cu + Math.cos(ja) * jr, v = cv + Math.sin(ja) * jr, h = R.h(u, v);
      if (h < 4 || h > 51 || nearCorridor(u, v, 5.2)) continue;
      tallPines.push([u, h - 0.15, v, 0.85 + rnd() * 0.45, rnd() * 6.283]);
    }
  }
  // thông trung rải đều lấp khoảng trống vành ngoài & sườn trên (r = 16..110 m)
  for (let i = 0; midPines.length < 58 && i < 420; i++) {
    const a = i * 2.39996 + rnd() * 0.4, r = 16 + rnd() * 92, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 3 || h > 52 || nearCorridor(u, v, 4.8)) continue;
    midPines.push([u, h - 0.12, v, 0.72 + rnd() * 0.55, rnd() * 6.283]);
  }
  // đá tảng phủ tuyết dọc các gờ núi / sườn dốc (r = 15..98 m) + 4 cụm gờ sườn trên
  for (let i = 0; rocksBig.length < 40 && i < 360; i++) {
    const a = i * 2.39996 + 1.1 + rnd() * 0.3, r = 15 + rnd() * 80, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 8 || h > 52 || nearCorridor(u, v, 5.2)) continue;
    rocksBig.push([u, h - 0.18, v, 0.9 + rnd() * 0.85, rnd() * 6.283]);
  }
  for (const [u, v, sc] of [[-19, 14, 1.35], [-26, 28, 1.5], [19, 16, 1.3], [27, -22, 1.45]]) {
    if (!nearCorridor(u, v, 4.5)) rocksBig.push([u, R.h(u, v) - 0.18, v, sc, rnd() * 6.283]);
  }
  // đá nhỏ phủ tuyết quanh đá lớn & chân sườn (cao < 0,45 m → name 'detail-grass' để không vướng chân)
  for (let i = 0; rocksSmall.length < 42 && i < 240; i++) {
    const a = i * 2.39996 + 0.5, r = 13 + rnd() * 65, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 6 || h > 53 || nearCorridor(u, v, 3.6)) continue;
    rocksSmall.push([u, h - 0.08, v, 0.3 + rnd() * 0.25, rnd() * 6.283]);
  }
  // bụi tuyết trên sườn tuyết (r = 14..52 m)
  for (let i = 0; snowBushes.length < 26 && i < 200; i++) {
    const a = i * 2.39996 + 1.9, r = 14 + rnd() * 38, u = Math.cos(a) * r, v = Math.sin(a) * r, h = R.h(u, v);
    if (h < 28 || h > 53 || nearCorridor(u, v, 4.2)) continue;
    snowBushes.push([u, h - 0.08, v, 0.65 + rnd() * 0.45, rnd() * 6.283]);
  }

  addInstanced(g, snowPineTallGeo(), tallPines, 2.6);
  addInstanced(g, snowPineGeo(), midPines, 2.3);
  addInstanced(g, snowRockGeo(), rocksBig, 2.1);
  addInstanced(g, snowRockGeo(), rocksSmall, 0.5, { shadow: false, name: 'detail-grass' });
  addInstanced(g, snowBushGeo(), snowBushes, 1.0, { shadow: false });
}
