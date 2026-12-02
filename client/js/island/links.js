// links.js — CẦU BỘ HÀNH nối đảo (docs/world-unify.md): đi bộ được từ bất kỳ đâu tới bất kỳ đâu.
// Một kiểu cầu chung theo docs/world-standard.md: mặt đá xám ấm (stoneWarm) rộng 3 m, lan can gỗ 0,9 m (wood/woodD), trụ đá dưới nước
// mỗi 13 m, đèn đồng mỗi 21 m (iron + lampGlow); vồng giữa nhịp 3 m. Mặt đi = ctx.groundExtra; va chạm lan can do collide.js tự quét.
// Đoạn băng qua đường ray (Tàu Pha Lê): mặt cầu hạ bằng mặt ray, lát ván gỗ giữa 2 ray (kiểu đường ngang) → tàu chạy qua không vướng.
// Hình gộp vào lưới chung của waymarks.js → cả biển + cầu + bậc chỉ 1 draw call.
import * as THREE from 'three';
import { Batch } from './academy/geo.js';
import { PAL, ROADS, MOD } from './standard.js';
import { X as TX, Z as TZ, Y as TY, NS, STEP as TSTEP } from './train/route.js';

const C = n => PAL[n].hex;
// khoảng cách tới tim đường ray gần nhất (mẫu 1 m) + cao độ mặt ray ở đó
function railNear(x, z) { let d = 1e9, y = 0; for (let i = 0; i < NS; i += 2) { const q = Math.hypot(TX[i] - x, TZ[i] - z); if (q < d) { d = q; y = TY[i]; } } return { d, y }; }

export function createLinks(ctx) {
  const { terrain } = ctx, decks = [], geoms = ctx.unifyGeoms = ctx.unifyGeoms || [], H = (x, z) => terrain.heightAt(x, z);

  /** cầu thẳng A → B (A, B trên bờ). opt: { name, hump, w } */
  function bridge(A, B, opt = {}) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), D = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], N = [-D[1], D[0]];
    const w = (opt.w || ROADS.bridge) / 2, hump = opt.hump ?? 3, y0 = H(...A) + 0.1, y1 = H(...B) + 0.1;
    // đoạn băng ray: các mẫu cách tim ray < 3,4 m
    const N_S = Math.ceil(L), rail = []; let c0 = -1, c1 = -1, cy = 0;
    for (let i = 0; i <= N_S; i++) { const t = i / N_S * L, r = railNear(A[0] + D[0] * t, A[1] + D[1] * t); rail.push(r); if (r.d < 3.4) { if (c0 < 0) c0 = t; c1 = t; cy = r.y; } }
    // mặt cầu: (có đường ray) dốc đều tới mặt ray → phẳng qua ray ± 5 m → vồng hump tới bờ kia; (không ray) vồng cả nhịp
    const yc = cy + 0.02, p0 = c0 - 5, p1 = c1 + 5;
    const deckY = t => {
      if (c0 < 0) { const u = t / L; return y0 + (y1 - y0) * u + hump * Math.sin(Math.PI * u); }
      if (t < p0) return y0 + (yc - y0) * (t / Math.max(1, p0));
      if (t <= p1) return yc;
      const u = (t - p1) / Math.max(1, L - p1); return yc + (y1 - yc) * u + hump * Math.sin(Math.PI * u);
    };
    const d = { A, D, N, L, w, y: deckY, c0, c1 }; decks.push(d);
    // ---------- hình ----------
    const b = new Batch(), glow = new Batch(), onRail = t => c0 >= 0 && t >= c0 - 0.5 && t <= c1 + 0.5;
    for (let s = 0; s < L; s += 4) {
      const e = Math.min(L, s + 4.1), ya = deckY(s), yb = deckY(e), ym = (ya + yb) / 2, sl = Math.atan2(yb - ya, e - s), mid = (s + e) / 2;
      if (onRail(mid)) { for (let k = s; k < e; k += 0.5) b.add(new THREE.BoxGeometry(w * 2, 0.06, 0.4), C('wood'), 0, deckY(k) - 0.03, k + 0.25); continue; }   // ván đường ngang
      b.add(new THREE.BoxGeometry(w * 2, 0.36, e - s), C('stoneWarm'), 0, ym - 0.18, mid, 0, -sl);                       // mặt cầu
      b.add(new THREE.BoxGeometry(w * 2 + 0.3, 0.2, e - s), C('stoneWarmD'), 0, ym - 0.46, mid, 0, -sl);                 // gờ dưới (bóng viền)
      for (const sd of [-1, 1]) b.add(new THREE.BoxGeometry(0.12, 0.12, e - s), C('wood'), sd * (w - 0.08), ym + MOD.rail, mid, 0, -sl);   // tay vịn 0,9 m
    }
    for (let s = 0; s <= L; s += 3.4) { if (onRail(s) || onRail(s + 1) || onRail(s - 1)) continue; const y = deckY(s); for (const sd of [-1, 1]) b.cyl(sd * (w - 0.08), y, s, 0.07, MOD.rail + 0.06, C('woodD'), 5); }   // cột lan can
    for (let s = 6.5; s < L - 3; s += 13) { if (onRail(s)) continue; const y = deckY(s), g = H(A[0] + D[0] * s, A[1] + D[1] * s); if (g < y - 1.5) b.cyl(0, Math.min(g, -1) - 2, s, w * 0.42, y - 0.5 - Math.min(g, -1) + 2, C('stoneWarmD'), 8); }   // trụ đá
    for (let s = 10.5; s < L - 3; s += 21) { if (onRail(s)) continue; const y = deckY(s), sd = (Math.round(s / 21) % 2) ? 1 : -1; b.cyl(sd * (w + 0.15), y, s, 0.06, 2.6, C('iron'), 5); glow.box(sd * (w + 0.15) - 0.17, sd * (w + 0.15) + 0.17, y + 2.6, y + 2.95, s - 0.17, s + 0.17, C('lampGlow')); }
    // không tạo mesh riêng: đưa vào lưới chung của waymarks.js (biển + cầu + bậc = 1 draw call cả đảo; đèn cầu tô màu lampGlow, không emissive)
    const M = new THREE.Matrix4().makeRotationY(Math.atan2(D[0], D[1])).setPosition(A[0], 0, A[1]);
    for (const gg of [b.build(), glow.build()]) if (gg.attributes.position) geoms.push(gg.applyMatrix4(M));
    ctx.waymarks && ctx.waymarks.touch();
    if (ctx.waymarks && opt.signs) { ctx.waymarks.sign(A[0] - D[0] * 2 + N[0] * (w + 1), A[1] - D[1] * 2 + N[1] * (w + 1), opt.signs[0]); ctx.waymarks.sign(B[0] + D[0] * 2 - N[0] * (w + 1), B[1] + D[1] * 2 - N[1] * (w + 1), opt.signs[1]); }
    return d;
  }
  /** bậc/tấm đá thẳng trục: [[góc A (x,z), góc B (x,z), mặt y], …] — mặt đi + hình (stoneWarm, viền stoneWarmD) */
  const pads = [];
  function steps(list) {
    const b = new Batch();
    for (const [[ax, az], [bx, bz], y] of list) { const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz); pads.push({ x0, x1, z0, z1, y });
      b.box(x0, x1, y - 0.6, y, z0, z1, C('stoneWarm')); b.box(x0 - 0.03, x1 + 0.03, y - 0.66, y - 0.56, z0 - 0.03, z1 + 0.03, C('stoneWarmD')); }
    geoms.push(b.build()); ctx.waymarks && ctx.waymarks.touch();
  }
  // mặt đi
  const prevExtra = ctx.groundExtra;
  ctx.groundExtra = (x, z, y) => {
    let h = prevExtra ? prevExtra(x, z, y) : -99;
    for (const p of pads) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && (y === undefined || y > p.y - 2.5)) h = Math.max(h, p.y);
    for (const d of decks) { const dx = x - d.A[0], dz = z - d.A[1], t = dx * d.D[0] + dz * d.D[1]; if (t < 0 || t > d.L) continue; if (Math.abs(dx * d.N[0] + dz * d.N[1]) > d.w) continue; const yy = d.y(t); if (y === undefined || y > yy - 2.5) h = Math.max(h, yy); }
    return h;
  };
  return { bridge, steps, decks, pads };
}
