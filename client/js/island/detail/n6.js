// detail/n6.js — nối lớp chi tiết nhóm N6 (spawn Cổng trường, plaza Quảng trường) vào cảnh: chờ thị trấn dựng xong (school.ready) rồi dựng 1 lần.
// Mỗi khu xuất buildDetail(ctx, root) → Group '<khu>-detail' (userData.detail = true); detail-layer.js lo hiện/ẩn theo mức chất lượng.
import { buildDetail as SPAWN } from './spawn.js';
import { buildDetail as PLAZA } from './plaza.js';

export function createDetailN6(ctx, school) {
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
    for (const [id, f] of [['spawn', SPAWN], ['plaza', PLAZA]]) {
      if (ctx.idle) ctx.idle(() => buildOne(id, f));
      else buildOne(id, f);
    }
  }, 400);
}
