// detail/n1.js — nối lớp chi tiết nhóm N1 (khu B, C, D, K) vào cảnh: chờ khu dựng xong (school.ready) rồi dựng 1 lần.
// Mỗi khu xuất buildDetail(ctx, root) → Group '<khu>-detail' (userData.detail = true); detail-layer.js lo hiện/ẩn theo mức chất lượng.
import { buildDetail as B } from './b.js';
import { buildDetail as C } from './c.js';
import { buildDetail as D } from './d.js';
import { buildDetail as K } from './k.js';

export function createDetailN1(ctx, school) {
  const iv = setInterval(() => {
    if (!school.ready) return; clearInterval(iv);
    const buildOne = (id, f) => {
      try {
        const g = f(ctx, ctx.scene);
        if (!g) return;
        if (ctx.prewarm) {
          g.visible = false;
          ctx.prewarm(g).then(() => { g.visible = true; if (ctx.detailLayer) ctx.detailLayer.add(g); });
        } else if (ctx.detailLayer) ctx.detailLayer.add(g);
      } catch (e) { console.warn('detail', id, e); }
    };
    for (const [id, f] of [['B', B], ['C', C], ['D', D], ['K', K]]) {
      if (ctx.idle) ctx.idle(() => buildOne(id, f));
      else buildOne(id, f);
    }
  }, 400);
}
