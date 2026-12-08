// detail/G.js — Học viện Hoa Phượng: lớp chi tiết đợt 2 (concept G/chi-tiet.json). Mốc theo zone-extra.js (cx,cz = tâm khu; trục nam–bắc x = cx, đường ngang z = cz − 8).
// Gồm: chậu hoa đá chân tường, học sinh nhỏ trên lối đi, và gọi addGPlus (đài phun 3 tầng xanh, lát đá ấm, bồn hoa quanh đài & đường, cờ dây/cờ phướn đôi, giá xe có xe đạp, áo mặt tiền, phượng tán dù InstancedMesh).
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { shadowCells } from '../decor.js';
import { createDetail, C, pot, kid } from './kit-n2.js';
import { addGPlus } from './G-plus.js';

const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5).getSpacedPoints(n).map(v => [v.x, v.z]);
const distTo = (P, x, z) => { let d = 1e9; for (const [a, b] of P) d = Math.min(d, Math.hypot(a - x, b - z)); return d; };

export function buildDetail(ctx, root, ex = {}) {
  const R = EXTRA.find(e => e.id === 'G').r, [x0, z0, x1, z1] = R, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, mz = cz + 13, fz = cz - 8;
  const entry = curve([[x1 - 1, z0 + 1.5], [x1 - 14, z0 + 7], [cx + 26, z0 + 9], [cx + 5, z0 + 7]], 34);
  // Chừa trục bắc–nam (rộng 8 m), đường ngang (rộng 5,2 m), lối vào đông bắc, sân đài phun (r 7,8 m)
  const avoid = (x, z, r) => (Math.abs(x - cx) < 4.2 + r && z < mz - 8.5)
    || (Math.abs(z - fz) < 2.7 + r && x > x0 + 22 && x < x1 - 3)
    || distTo(entry, x, z) < 3.0 + r
    || Math.hypot(x - cx, z - fz) < 7.8 + r;
  const d = createDetail(ctx, 'G', 20261207, { zone: R, isBuilt: ex.isBuilt, avoid }), { b, rnd, H } = d, Y = (x, z) => H(x, z);

  // 1) Chậu hoa đá ×16 ở chân tường: mặt tiền tòa chính (hai bên bậc), nhà nội trú, biệt thự
  {
    const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink];
    let n = 0;
    const tryPot = (x, z) => {
      if (n < 16 && d.free(x, z, 0.38, false)) {
        d.claim(x, z, 0.38);
        pot(b, x, Y(x, z) - 0.02, z, cols[n % 4]);
        n++;
      }
    };
    const pz = mz - 4.5 - 6.4;
    for (const u of [-6.4, -5.6, 5.6, 6.4]) tryPot(cx + u, pz);
    for (const u of [-15, -9, 9, 15]) tryPot(cx + u, mz - 6.2 - 0.9);
    for (let x = x0 + 8; x < x1 - 4 && n < 16; x += 12.5) {
      if (Math.abs(x - cx) >= 24) {
        const vz = z1 - 6.5;
        tryPot(x - 1.9, vz - 3.9);
        tryPot(x + 1.9, vz - 3.9);
      }
    }
    tryPot(x0 + 11, cz + 16 - 4.9);
    tryPot(x0 + 17, cz + 16 - 4.9);
  }

  // 2) Học sinh nhỏ ×6 rải đều theo lối chính (cách nhau ≥ 2,4 m, không dồn cụm)
  {
    const cols = [C.red, C.blue, C.yellow];
    let n = 0;
    for (let k = 0; k < 70 && n < 6; k++) {
      const x = cx + d.r2(-2.8, 2.8), z = d.r2(z0 + 8, fz - 9.5);
      if (d.free(x, z, 2.2, false) || (Math.abs(x - cx) < 2.9 && !ex.isBuilt?.(x, z, 0.5) && !d.occ.some(o => Math.hypot(x - o[0], z - o[1]) < 2.4))) {
        d.claim(x, z, 2.2);
        kid(b, x, Y(x, z), z, rnd() * 6.28, cols[n % 3]);
        n++;
      }
    }
  }

  addGPlus(ctx, d, ex, { R, cx, cz, mz, fz, entry });
  const grp = d.finish(root);
  const sm = grp.getObjectByName('G-detail-static');
  if (sm) shadowCells(sm, 55);
  return grp;
}
