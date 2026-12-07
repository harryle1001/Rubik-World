// detail/n1.js — nối lớp chi tiết nhóm N1 (khu B, C, D, K) vào cảnh: chờ khu dựng xong (school.ready) rồi dựng 1 lần.
// Mỗi khu xuất buildDetail(ctx, root) → Group '<khu>-detail' (userData.detail = true); detail-layer.js lo hiện/ẩn theo mức chất lượng.
import { buildDetail as B } from './b.js';
import { buildDetail as C } from './c.js';
import { buildDetail as D } from './d.js';
import { buildDetail as K } from './k.js';

export function createDetailN1(ctx, school) {
  const iv = setInterval(() => {
    if (!school.ready) return; clearInterval(iv);
    for (const [id, f] of [['B', B], ['C', C], ['D', D], ['K', K]]) {
      try { const g = f(ctx, ctx.scene); if (g) { if ((ctx.qualityLevel || 0) >= 2) g.visible = false; if (ctx.detailLayer) ctx.detailLayer.add(g); } } catch (e) { console.warn('detail', id, e); }
    }
  }, 400);
}
