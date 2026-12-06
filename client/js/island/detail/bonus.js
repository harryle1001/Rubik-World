// detail/bonus.js — lớp chi tiết BỔ SUNG nhóm N4 (vòng 2): học sinh nhỏ (chibi, mũ phù thuỷ) rải ở 5 khu Học viện + ga B,
// mỗi khu 6 em, gộp 1 lưới tĩnh (1 lần vẽ). Group '<khu>-detail-2', userData.detail = true → detail-layer.js tắt ở mức ≥ 2.
// Không va chạm (chỉ hình). Toạ độ cục bộ (u, v) theo academy/plan.js; gốc nhóm = tâm đảo C (x = C0 + v, z = C1 + u).
import { C, QUAY, VILLAGE as V, FOREST, BASE_Y as Y0, toWorld, quayY } from '../academy/plan.js';
import { GATE_PATH } from '../academy/forest.js';
import { vc } from '../academy/alley.js';
import { at, S_B, YB, PLAT_H } from '../train/route.js';
import { EDGE, SIDE_B } from '../train/stations.js';
import * as THREE from 'three';
import { Detail, P, kidBuilder, rng } from './kit.js';

const COATS = () => [P('rubikR'), P('rubikB'), P('rubikY')];
const add = (ctx, g, list) => { ctx.scene.add(g); list.push(g); };

export function createBonus(ctx) {
  let groups = [];
  const H = (u, v) => { const [x, z] = toWorld(u, v); return ctx.terrain.heightAt(x, z); };
  const kids = (name, pts, O = C) => {          // pts: [u, v, y, góc]
    const d = new Detail(name, O[0], O[1]), cs = COATS();
    pts.forEach(([u, v, y, a], i) => kidBuilder(d, v, y, u, a, cs[i % 3]));
    return d.finish();
  };
  function build() {
    if (groups.length) return;
    const r = rng(0x4e41);
    const tasks = [
      () => kids('acad-quay-detail-2', [[58.6, 3.6, QUAY.y, 2.4], [59.6, 14.4, QUAY.y, 4.0], [58.2, 18.8, QUAY.y, 3.3], [60.4, 8.2, QUAY.y, 0.7], [59.2, -4.0, quayY(59.2, -4) ?? QUAY.y, 1.5], [58.8, -11.5, quayY(58.8, -11.5) ?? QUAY.y, 4.5]]),
      () => kids('acad-castle-detail-2', [[-2, 6, 2.5], [-5, -9, 0.8], [8, -3, 4.1], [-20, 9, 5.2], [-24, -8, 1.9], [12, 11, 3.4]].map(([u, v, a]) => [u, v, Y0, a])),
      () => kids('alley-detail-2', [[18, 0.5, 4.7], [1, -0.7, 1.6], [-20, 1.1, 3.0], [-38, -0.9, 0.2], [-56, 0.6, 5.2], [-74, -0.3, 2.2]].map(([u, dv, a]) => { const v = vc(u) + dv; return [u, v, H(u, v), a]; })),
      () => {
        const curve = new THREE.CatmullRomCurve3(GATE_PATH.map(([u, v]) => new THREE.Vector3(v, 0, u)));
        const pts = [0.1, 0.26, 0.4, 0.55, 0.7, 0.85].map((t, i) => { const p = curve.getPointAt(t), tg = curve.getTangentAt(t), off = i % 2 ? -0.9 : 0.9; const u = p.z + tg.x * off, v = p.x - tg.z * off; return [u, v, H(u, v), r() * 6.28]; });
        return kids('acad-forest-detail-2', pts);
      },
      () => { const UP = V.u0 - 4.0, l0 = k => V.v0 + k * (V.lw + V.gap), g = k => l0(k) + V.lw + V.gap / 2;
        return kids('acad-village-detail-2', [[UP - 0.3, l0(0) + 9, 1.2], [UP - 1.5, g(1) + 1.5, 4.4], [UP - 1.2, l0(2) + V.lw / 2 + 3, 2.6], [UP - 2.5, g(2) - 1.5, 0.3], [UP - 0.6, l0(3) + 5, 5.0], [UP - 2.2, g(3), 3.4]].map(([u, v, a]) => [u, v, H(u, v), a])); },
      () => {   // ga B: gốc nhóm = at(S_B); x phải chiều đi, z dọc tuyến
        const p0 = at(S_B), top = YB + PLAT_H, d = new Detail('trainB-detail-2', p0.x, p0.z), cs = COATS();
        const F = (s, lat) => { const p = at(s); return [p.x - p.tz * lat - p0.x, p.z + p.tx * lat - p0.z]; }, LAT = k => SIDE_B * (EDGE + k);
        [[S_B - 14, LAT(1.2)], [S_B - 6, LAT(1.7)], [S_B + 3, LAT(1.3)], [S_B + 11, LAT(1.9)], [S_B + 18, LAT(1.4)], [S_B - 21, LAT(4.1)]]
          .forEach(([s, lat], i) => { const [x, z] = F(s, lat); kidBuilder(d, x, top, z, r() * 6.28, cs[i % 3]); });
        return d.finish();
      },
    ];
    for (const f of tasks) { try { add(ctx, f(), groups); } catch (e) { console.error('[detail-2]', e); } }
  }
  function unbuild() { for (const g of groups) { ctx.scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } groups = []; }
  return { build, unbuild, update() {} };
}
