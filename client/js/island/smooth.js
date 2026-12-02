// smooth.js — Chia việc nặng qua nhiều khung để không khựng (budget.md mục 2).
//   ctx.yieldFrame()        → Promise xong ở khung kế tiếp (dùng trong hàm async dựng khu: `await ctx.yieldFrame()`).
//   ctx.idle(fn)            → xếp việc vào hàng chờ; vòng lặp chính chạy dần, mỗi khung ≤ ngân sách ms (điện thoại 5 ms ≈ 1/φ³ của 21 ms).
//   ctx.slice(gen)          → chạy generator (`function*` có `yield` giữa các bước) theo ngân sách khung; trả Promise khi xong.
//   ctx.prewarm(obj, full)  → biên dịch shader + tải texture lên GPU cho vật CHƯA vẽ lần nào (dần dần, ~20 vật/lượt) TRƯỚC khi hiện
//                             → không khựng lần đầu vật vào khung hình. full: xét lại mọi vật (đổi đèn đêm/bóng → biến thể shader mới).
import { CFG } from './config.js';

export function createSmooth(ctx) {
  const BUDGET = CFG.isMobile ? 5 : 8;
  const q = [], waiters = [];
  ctx.yieldFrame = () => new Promise(r => waiters.push(r));
  ctx.idle = fn => { q.push(fn); };
  // vẽ 2 khung dưới màn chuyển (shader bóng đổ/biến thể còn lại biên dịch lúc vẽ) rồi mới cho mở màn
  ctx.settle = () => ctx.yieldFrame().then(ctx.yieldFrame);
  ctx.slice = gen => new Promise((res, rej) => { const step = () => { try { const r = gen.next(); if (r.done) res(r.value); else q.unshift(step); } catch (e) { rej(e); } }; q.push(step); });
  const seenTex = new WeakSet(), isDraw = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  ctx.prewarm = (root = ctx.scene, full = false) => {
    const R = ctx.renderer, P = R.properties, objs = [], mats = new Set(), texs = [];
    root.traverse(o => { if (!isDraw(o) || !o.material) return; let need = full;
      for (const m of [].concat(o.material)) { if (!P.get(m).currentProgram) need = true;
        for (const k in m) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture && v.version > 0 && !seenTex.has(v)) { seenTex.add(v); texs.push(v); } } }
      if (need) objs.push(o); });
    return new Promise(res => {
      for (let i = 0; i < objs.length; i += 21) { const part = objs.slice(i, i + 21), it = f => part.forEach(f);
        q.push(() => { const post = ctx.post, rt = R.getRenderTarget(); if (post) R.setRenderTarget(post.composer.readBuffer);   // đúng biến thể (vẽ vào render target hậu kỳ)
          try { for (const m of R.compile({ traverse: it, traverseVisible: it }, ctx.camera, ctx.scene)) mats.add(m); } catch (e) {} R.setRenderTarget(rt); }); }
      for (const t of texs) q.push(() => { if (t.version > 0 && !P.get(t).__webglTexture) R.initTexture(t); });   // 1 texture/lượt (ảnh lớn ~ vài ms)
      // ép liên kết TỪNG shader một mỗi lượt (getUniforms → three kiểm tra trạng thái liên kết): không có KHR_parallel_shader_compile thì việc chờ
      //   liên kết dồn hết vào khung vẽ đầu tiên (đo: 1,2 s khi vào Học viện); có thì chờ GPU xong (isReady) rồi mới lấy → không chặn
      q.push(() => { for (const m of mats) { const link = () => { const pg = P.get(m).currentProgram; if (!pg) return; if (!pg.isReady()) { setTimeout(() => q.push(link), 16); return; } pg.getUniforms(); mats.delete(m); if (!mats.size) res(); }; q.push(link); } if (!mats.size) res(); });
    });
  };
  return {
    // gọi cuối mỗi khung (sau vẽ): chạy việc chờ tới khi hết ngân sách
    update() {
      if (waiters.length) { const w = waiters.splice(0); for (const r of w) r(); }
      if (!q.length) return;
      const t0 = performance.now(), B = ctx.veiled || (ctx.loading && ctx.loading.veil) ? 55 : BUDGET;   // màn chuyển/màn tải đang che: không ai thấy khựng → làm nhanh
      while (q.length && performance.now() - t0 < B) { const fn = q.shift(); try { fn(); } catch (e) { console.error('smooth', e); } }
    },
    get pending() { return q.length; },   // ocean.js: còn việc → chưa vẽ dưới màn chuyển
  };
}
