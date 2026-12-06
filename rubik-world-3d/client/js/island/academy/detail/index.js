// academy/detail/index.js — LỚP CHI TIẾT đợt 2 nhóm N4 trên đảo Học viện: bến, lâu đài, Phố Phép Thuật, Rừng Phép Thuật, Làng Học viện.
// Khung cắm như các mô-đun khác (index.js của academy): { build(), unbuild(), update() }. Mỗi khu 1 Group '<khu>-detail' (userData.detail = true)
// → detail-layer.js tự bật/tắt theo mức chất lượng. Gốc nhóm = tâm đảo (x = C0 + v, z = C1 + u). Ga B: train/detail-b.js.
import { C } from '../plan.js';
import { buildQuay, jettyY } from './quay.js';
import { buildCastle } from './castle.js';
import { buildAlley } from './alley.js';
import { buildForest } from './forest.js';
import { buildVillage } from './village.js';

// BẢN DỰNG DỰ PHÒNG: đang TẮT vì bản trong client/js/island/detail/*.js (hợp đồng spec) đã đảm nhiệm cùng 6 khu. Bật bằng ?detailAlt=1 để so sánh.
const ALT = typeof location !== 'undefined' && /[?&]detailAlt=1/.test(location.search);
export const DETAIL_NAMES = ['acad-quay-detail', 'acad-castle-detail', 'alley-detail', 'acad-forest-detail', 'acad-village-detail'];
export function createAcademyDetail(ctx) {
  let groups = [];
  // cầu tàu mới đi được (cùng độ cao mặt bến 1,6 m)
  const prev = ctx.groundExtra;
  if (ALT) ctx.groundExtra = (x, z, y) => { const h = prev ? prev(x, z, y) : -99, k = jettyY(z - C[1], x - C[0]); return k === null ? h : Math.max(h, k); };
  function build() {
    if (!ALT || groups.length) return;
    for (const f of [buildQuay, buildCastle, buildAlley, buildForest, buildVillage]) {
      try { const g = f(ctx, C); if (g) { ctx.scene.add(g); groups.push(g); } } catch (e) { console.error('[detail]', f.name, e); }
    }
  }
  function unbuild() {
    for (const g of groups) { ctx.scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
    groups = [];
  }
  return { build, unbuild, update() {}, get groups() { return groups; } };
}
