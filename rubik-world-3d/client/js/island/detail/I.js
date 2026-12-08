// detail/I.js — Rừng & Đền Tri Thức (khu I): lớp chi tiết đợt 2 (concept I/chi-tiet.json).
// Toạ độ (u,v) trong khung đền: TF = TEMPLE_C xoay π/4, +v hướng về Trường Rubik.
// Gồm: rễ đa uốn bám cột cổng + dây leo rêu trên xà cổng, bậc đá lên nền đền, chậu hoa đá, học sinh nhỏ, và gọi addIPlus (đèn đá vừa phải, bia sách/sách mở, cầu thang lối vào, cây xanh-vàng-cam InstancedMesh, đảo rêu + dương xỉ).
import * as THREE from 'three';
import { EXTRA } from '../layout.js';
import { zenNoPlant } from '../zone-zen.js';
import { shadowCells } from '../decor.js';
import { PAL } from '../sample/palette.js';
import { createDetail, C, TF, stoneLamp, pot, kid } from './kit-n2.js';
import { addIPlus } from './I-plus.js';

export function buildDetail(ctx, root, ex = {}) {
  const R = EXTRA.find(e => e.id === 'I').r, { W } = TF;
  // Chừa nền đền (u −6,3…6,3 · v −9,5…3,2), bia câu đố, lối trục chính & vùng cấm vườn Zen
  const avoid = (x, z, r) => {
    const [u, v] = TF.L(x, z);
    return zenNoPlant(x, z, r) || (Math.abs(u) < 6.3 + r && v > -9.6 - r && v < 3.1 + r) || (Math.abs(u) < 1.8 + r && v > 3.0 && v < 24);
  };
  const d = createDetail(ctx, 'I', 20261209, { zone: R, avoid }), { b, rnd, H } = d, Hu = (u, v) => H(...W(u, v));
  const place = (u, v, r, fn) => {
    const [x, z] = W(u, v);
    if (!d.free(x, z, r)) return false;
    d.claim(x, z, r);
    fn(x, z);
    return true;
  };

  // 1) Đèn đá dọc lối vào đền: 3 cặp thoáng đãng (cách nhau 5 m, không dồn cục trước sân)
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) {
      place(s * 3.4, 6.8 + i * 5.0, 0.52, (x, z) => stoneLamp(b, x, H(x, z) - 0.04, z, C.cream));
    }
  }

  // 2) Rễ đa uốn bám 2 cột cổng (u = ±2,2; v = 2) + rễ bò lan trên thềm đền + dây leo rêu trên xà cổng
  for (const s of [-1, 1]) {
    const cu = s * 2.2, baseY = Hu(cu, 2) - 0.06;
    TF.at(b, cu, baseY, 2.0, 0, () => {
      for (let i = 0; i < 5; i++) {
        const a = i * (Math.PI * 2 / 5) + 0.35, rr = 0.54;
        const rx = Math.cos(a) * rr, rz = Math.sin(a) * rr;
        b.cyl(0.06, 0.14, 3.8, rx * 0.72, 0.0, rz * 0.72, PAL.woodD.hex, 5, 0, Math.sin(a) * 0.10, -Math.cos(a) * 0.10);
        b.cyl(0.04, 0.11, 1.35, rx * 1.55, 0.05, rz * 1.55, PAL.wood.hex, 5, -a, 0, 1.24);
      }
      b.ball(0.46, s * 0.25, 4.18, 0.18, PAL.leaf.hex, 1.25, 0.45, 1.05);
      b.ball(0.32, -s * 0.22, 0.26, 0.48, PAL.leafD.hex, 1.2, 0.45, 1.0);
    });
  }
  // Rễ đa bám góc trước-tây nền đền & phủ rêu xanh
  TF.at(b, -5.7, Hu(-5.7, 2.5) - 0.08, 2.5, 0, () => {
    for (let i = 0; i < 3; i++) {
      b.cyl(0.05, 0.12, 1.8, (i - 1) * 0.45, 0.1, 0.45, PAL.woodD.hex, 5, 0.2 * (i - 1), 0.75, 0);
    }
    b.ball(0.45, 0, 0.25, 0.35, PAL.grassD.hex, 1.6, 0.4, 1.2);
  });
  // Dây leo rêu xanh rủ trên xà cổng (u ∈ [-2.6..2.6], v = 2, y ≈ 4,8)
  TF.at(b, 0, Hu(0, 2), 2.0, 0, () => {
    for (const [lu, ly, lz, sc] of [[-1.6, 4.85, 0.42, 1.0], [-0.4, 4.92, -0.35, 1.15], [1.1, 4.88, 0.38, 1.05], [2.1, 4.75, 0.25, 0.9]]) {
      b.ball(0.32 * sc, lu, ly, lz, PAL.leaf.hex, 1.5, 0.45, 1.1);
      b.ball(0.22 * sc, lu + 0.15, ly - 0.38, lz + 0.18, PAL.grass.hex, 0.85, 1.2, 0.7);
    }
    // Diềm đá kem nổi cho xà cổng (áo mặt tiền cổng đền)
    b.box(6.0, 0.18, 1.32, 0, 5.05, 0, PAL.stoneCreamL.hex);
  });
  // Áo gờ đá & rêu quanh bệ nền đền
  TF.at(b, 0, Hu(0, -3) - 0.1, -3.0, 0, () => {
    for (const s of [-1, 1]) {
      b.box(0.24, 0.32, 12.2, s * 6.08, 0.08, 0, PAL.stoneCreamD.hex);
      b.ball(0.48, s * 5.8, 0.32, 4.2, PAL.leafD.hex, 1.2, 0.45, 1.6);
      b.ball(0.42, s * 5.8, 0.30, -2.5, PAL.grassD.hex, 1.1, 0.45, 1.5);
    }
  });

  // 3) Bậc đá lên nền đền (chính giữa v = 4,2 và bậc phụ phía tây-nam v = 3,5)
  {
    const [x, z] = W(0, 4.2), y = H(x, z) - 0.05;
    b.group(x, y, z, TF.rot, () => {
      b.box(3.2, 0.28, 1.6, 0, 0, 0, C.cream);
      b.box(2.8, 0.28, 1.1, 0, 0.28, -0.25, C.creamD);
      b.box(3.4, 0.08, 1.75, 0, -0.04, 0, C.stoneW);
    });
    const [sx, sz] = W(-4.2, 3.6), sy = H(sx, sz) - 0.05;
    b.group(sx, sy, sz, TF.rot, () => {
      b.box(2.4, 0.26, 1.4, 0, 0, 0, C.cream);
      b.box(2.1, 0.26, 0.95, 0, 0.26, -0.22, C.creamD);
    });
  }

  // 4) Chậu hoa đá ×6 hai bên bậc cửa
  {
    let n = 0;
    const cols = [C.flowerRed, C.yellow, C.red, C.flowerPink];
    for (const [u, v] of [[-2.4, 4.6], [2.4, 4.6], [-2.5, 3.4], [2.5, 3.4], [-4.6, 7.6], [4.6, 7.6]]) {
      if (n < 6 && place(u, v, 0.4, (x, z) => pot(b, x, H(x, z) - 0.02, z, cols[n % 4]))) n++;
    }
  }

  // 5) Học sinh nhỏ ×3 trên lối vào đền
  {
    let n = 0;
    for (const [u, v] of [[-1.1, 8.2], [1.0, 11.4], [-0.5, 14.8]]) {
      const [x, z] = W(u, v);
      if (n < 3 && !d.occ.some(o => Math.hypot(x - o[0], z - o[1]) < 0.7)) {
        kid(b, x, H(x, z), z, TF.rot + Math.PI * (n % 2), [C.red, C.blue, C.yellow][n]);
        n++;
      }
    }
  }

  addIPlus(ctx, d, ex);
  const grp = d.finish(root);
  const sm = grp.getObjectByName('I-detail-static');
  if (sm) shadowCells(sm, 55);
  return grp;
}
