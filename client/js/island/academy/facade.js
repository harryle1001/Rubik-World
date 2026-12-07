// academy/facade.js — NGOẠI THẤT v3: nhịp đứng cho mặt tường ngoài lâu đài (thiết kế nguyên bản, không đổi khối castle.js).
//  · Trụ chống bậc 2 tầng (cao 13 + 6 m, nhô 2,6 m) cách 21 m, xen giữa các máng xối đầu rồng (exterior.js) ở mặt tiền, mặt sau, mặt tây
//    (mặt đông sát Phố Phép Thuật → để trống); mỗi trụ đội 1 tháp nhọn bát giác + nụ đồng vàng vượt mái 6,5 m.
//  · 2 gờ đá ngang (cao 8 và 16 m) chạy suốt 3 mặt, ngắt ở cổng chính, cổng sau, cửa ra cầu.
// Hình: 1 lưới đá (vật liệu đá vân tam phẳng của castle.js) + 1 lưới đồng/mái tô màu đỉnh → +2 draw call; tam giác ≈ 6k.
// Va chạm: chân trụ → ctx.boxes. Hiện cùng lâu đài (≤ 233 m quanh, như exterior.js).
import * as THREE from 'three';
import { Batch } from './geo.js';
import { matV } from '../sample/palette.js';
import { archMat } from '../arch-tex.js';
import { C, CASTLE_L as L, TOWERS } from './plan.js';
import { stoneMaterial, lookChoice } from './castle.js';
import { applyBaked } from '../baked.js';

const PI = Math.PI, BRASS = '#c9a24a', SLATE = '#3f4a56';

export function createFacade(ctx, { Y }) {
  let G = null, boxes = [], stone = null;
  const X = L.box, H = L.H;
  // chỗ cấm đặt trụ: cổng, tháp (r + 4), cửa ra cầu
  const nearTower = (u, v) => TOWERS.some(t => Math.hypot(u - t[0], v - t[1]) < t[2] + 4);
  function* buildSteps() {
    if (G) return;
    G = new THREE.Group(); G.name = 'academy-facade'; G.position.set(C[0], 0, C[1]);
    const S = new Batch(), A = new Batch();
    // trụ: (u, v) chân trên mặt tường, (nu, nv) pháp tuyến ra ngoài
    const pier = (u, v, nu, nv) => {
      if (nearTower(u, v)) return;
      const tu = Math.abs(nv) > 0.5 ? 1 : 0;   // tường chạy theo u (mặt tây) → trụ rộng theo u
      const W1 = 0.8, D1 = 2.6, W2 = 0.65, D2 = 1.6, h1 = 13, h2 = 19;
      const bx = (w, d, y0, y1) => { const cu = u + nu * d / 2, cv = v + nv * d / 2, hu = tu ? w : d / 2, hv = tu ? d / 2 : w; S.box(cv - hv, cv + hv, Y + y0, Y + y1, cu - hu, cu + hu, '#9f9a92'); return [cu - hu, cu + hu, cv - hv, cv + hv]; };
      const [u0, u1, v0, v1] = bx(W1, D1, 0, h1); boxes.push({ x0: C[0] + v0, x1: C[0] + v1, z0: C[1] + u0, z1: C[1] + u1, top: Y + h1 });
      bx(W1 + 0.15, D1 + 0.3, 0, 0.8);                                  // chân đế
      bx(W2, D2, h1, h2);                                               // tầng trên
      // mái dốc chụp đầu 2 tầng (nêm 4 mặt dẹt)
      for (const [hh, d] of [[h1, D1], [h2, D2]]) A.add(new THREE.ConeGeometry(0.9, 1.1, 4).rotateY(PI / 4), SLATE, v + nv * d / 2, Y + hh + 0.45, u + nu * d / 2, 0, 0, 0, tu ? d * 0.62 : 1.0, 1, tu ? 1.0 : d * 0.62);
      // tháp nhọn bát giác trên đỉnh trụ: thân 19 → 25, chóp 25 → 28,4, nụ đồng
      const pu = u + nu * 0.8, pv = v + nv * 0.8;
      S.add(new THREE.CylinderGeometry(0.42, 0.5, 6, 8), '#8f8a82', pv, Y + h2 + 3, pu);
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; S.add(new THREE.ConeGeometry(0.16, 1.3, 4), '#8f8a82', pv + Math.cos(a) * 0.55, Y + h2 + 6.1, pu + Math.sin(a) * 0.55); }   // 4 chóp con
      A.add(new THREE.ConeGeometry(0.62, 3.4, 8), SLATE, pv, Y + h2 + 7.7, pu);
      A.add(new THREE.SphereGeometry(0.22, 8, 6), BRASS, pv, Y + h2 + 9.6, pu); A.add(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 4), BRASS, pv, Y + h2 + 10.1, pu);
    };
    const gargV = []; for (let v = -X.hv + 13; v <= X.hv - 13; v += 21) gargV.push(v);
    for (let i = 0; i + 1 < gargV.length; i++) { const v = (gargV[i] + gargV[i + 1]) / 2; if (Math.abs(v) > L.gate + 6) pier(X.u1, v, 1, 0); if (Math.abs(v) > L.back + 6) pier(X.u0, v, -1, 0); }
    yield;
    const gargU = []; for (let u = X.u0 + 13; u <= X.u1 - 13; u += 21) gargU.push(u);
    for (let i = 0; i + 1 < gargU.length; i++) { const u = (gargU[i] + gargU[i + 1]) / 2; if (Math.abs(u - L.bridge.u) > 6) pier(u, -X.hv, 0, -1); }
    yield;
    // gờ đá ngang 2 tầng: mặt tiền / mặt sau (theo v), mặt tây (theo u); ngắt ở lỗ cổng
    const band = (y, along, at, n, a0, a1, gaps) => {
      let s = a0; const cuts = [...gaps].sort((p, q) => p[0] - q[0]);
      for (const [g0, g1] of [...cuts, [a1, a1]]) { if (g0 > s) { if (along === 'v') S.box(s, g0, Y + y, Y + y + 0.42, Math.min(at, at + n * 0.38), Math.max(at, at + n * 0.38), '#7f7a73'); else S.box(Math.min(at, at + n * 0.38), Math.max(at, at + n * 0.38), Y + y, Y + y + 0.42, s, g0, '#7f7a73'); } s = Math.max(s, g1); }
    };
    for (const y of [8, 16]) {
      band(y, 'v', X.u1, 1, -X.hv + 7, X.hv - 7, y < 13 ? [[-L.gate - 0.5, L.gate + 0.5]] : []);
      band(y, 'v', X.u0, -1, -X.hv + 7, X.hv - 7, y < 8.5 ? [[-L.back - 0.5, L.back + 0.5]] : []);
      band(y, 'u', -X.hv, -1, X.u0 + 7, X.u1 - 7, y < 8.5 ? [[L.bridge.u - 4, L.bridge.u + 4]] : []);
    }
    yield;
    stone = stone || stoneMaterial(lookChoice());
    const ms = new THREE.Mesh(yield* S.buildSteps(), stone); yield;
    const ma = new THREE.Mesh(yield* A.buildSteps(), archMat({ ground: -99 }));
    for (const m of [ms, ma]) { m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = false; m.receiveShadow = false; G.add(m); }
    ctx.scene.add(G); ctx.boxes = ctx.boxes || []; ctx.boxes.push(...boxes);
    applyBaked('academy-facade', G);
  }
  function build() { for (const _ of buildSteps()); }
  function unbuild() {
    if (!G) return; ctx.scene.remove(G);
    G.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    for (const b of boxes) { const i = ctx.boxes.indexOf(b); if (i >= 0) ctx.boxes.splice(i, 1); }
    G = null; boxes = [];
  }
  const hc = [C[0], C[1] - 34];
  function update() { if (!G) return; const cam = ctx.camera.position; G.visible = Math.hypot(cam.x - hc[0], cam.z - hc[1]) < 233 + 89 && cam.y < 600; }
  return { build, buildSteps, unbuild, update };
}
