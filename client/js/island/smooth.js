// smooth.js — Chia việc nặng qua nhiều khung để không khựng (budget.md mục 2).
//   ctx.yieldFrame()        → Promise xong ở khung kế tiếp (dùng trong hàm async dựng khu: `await ctx.yieldFrame()`).
//   ctx.idle(fn)            → xếp việc vào hàng chờ; vòng lặp chính chạy dần, mỗi khung ≤ ngân sách ms (điện thoại 5 ms ≈ 1/φ³ của 21 ms).
//   ctx.slice(gen)          → chạy generator (`function*` có `yield` giữa các bước) theo ngân sách khung; trả Promise khi xong.
//   ctx.prewarm(obj, full)  → biên dịch shader + tải texture lên GPU cho vật CHƯA vẽ lần nào (dần dần, ~20 vật/lượt) TRƯỚC khi hiện
//                             → không khựng lần đầu vật vào khung hình. full: xét lại mọi vật (đổi đèn đêm/bóng → biến thể shader mới).
import { CFG } from './config.js';

export function createSmooth(ctx) {
  const BUDGET = CFG.isMobile ? 2.5 : 3.5;
  const q = [], waiters = [];
  ctx.yieldFrame = () => new Promise(r => waiters.push(r));
  ctx.idle = fn => { q.push(fn); };
  // vẽ 2 khung dưới màn chuyển (shader bóng đổ/biến thể còn lại biên dịch lúc vẽ) rồi mới cho mở màn
  ctx.settle = () => { ctx.settling = (ctx.settling || 0) + 1; return ctx.yieldFrame().then(ctx.yieldFrame).finally(() => { ctx.settling--; }); };
  ctx.slice = gen => new Promise((res, rej) => { const step = () => { try { const r = gen.next(); if (r.done) res(r.value); else q.push(step); } catch (e) { rej(e); } }; q.push(step); });
  const seenTex = new WeakMap(), texKeys = new WeakMap(), one = [null], isDraw = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  // tải 1 texture lên GPU ngay (lượt rảnh) nếu ảnh đổi mà GPU còn bản cũ (biển chữ canvas thu nhỏ, ảnh model mới nạp) → lần vẽ đầu không phải chờ
  ctx.upload = t => { const R = ctx.renderer; if (t && t.version > 0 && R.properties.get(t).__version !== t.version) R.initTexture(t); };
  ctx.prewarm = (root = ctx.scene, full = false) => {
    const R = ctx.renderer, P = R.properties, objs = [], mats = new Set(), texs = [], seenMat = new Set();
    root.traverse(o => { if (!isDraw(o) || !o.material) return; let need = full;
      const ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one), attr = o.geometry && o.geometry.attributes;
      const gTag = (o.isInstancedMesh ? 'I' : o.isSkinnedMesh ? 'S' : 'M') + (attr && attr.color ? 'C' : '') + (attr && attr.uv ? 'U' : '');
      for (const m of ms) { if (!P.get(m).currentProgram) need = true;
        let ks = texKeys.get(m); if (!ks) { ks = []; for (const k in m) { const v = m[k]; if (v && v.isTexture) ks.push(k); } texKeys.set(m, ks); }   // khoá texture của vật liệu: tìm 1 lần
        for (const k of ks) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture && v.version > 0 && seenTex.get(v) !== v.version && P.get(v).__version !== v.version) { seenTex.set(v, v.version); texs.push(v); } } }
      if (need) {
        const key = ms.map(m => m.id).join(',') + ':' + gTag;
        if (!seenMat.has(key)) { seenMat.add(key); objs.push(o); }
      }
    });
    return new Promise(res => {
      for (let i = 0; i < objs.length; i += 3) { const part = objs.slice(i, i + 3), it = f => part.forEach(f);
        q.push(() => { const post = ctx.post, rt = R.getRenderTarget(); if (post) R.setRenderTarget(post.composer.readBuffer);   // đúng biến thể (vẽ vào render target hậu kỳ)
          try { for (const m of R.compile({ traverse: it, traverseVisible: it }, ctx.camera, ctx.scene)) mats.add(m); } catch (e) {} R.setRenderTarget(rt); }); }
      for (const t of texs) q.push(() => ctx.upload(t));   // 1 texture/lượt (ảnh lớn ~ vài ms)
      // ép liên kết TỪNG shader một mỗi lượt (getUniforms → three kiểm tra trạng thái liên kết): không có KHR_parallel_shader_compile thì việc chờ
      //   liên kết dồn hết vào khung vẽ đầu tiên (đo: 1,2 s khi vào Học viện); có thì chờ GPU xong (isReady) rồi mới lấy → không chặn
      // ép liên kết TỪNG shader một (gồm cả 2 mặt BackSide/FrontSide trong P.get(m).programs): chờ GPU xong (isReady) rồi mới getUniforms → không chặn
      q.push(() => { const pgs = new Set(); for (const m of mats) { const pm = P.get(m); if (pm.programs) for (const pg of pm.programs.values()) pgs.add(pg); else if (pm.currentProgram) pgs.add(pm.currentProgram); } if (!pgs.size) { res(); return; } for (const pg of pgs) { const link = () => { if (!pg.isReady()) { setTimeout(() => q.push(link), 16); return; } pg.getUniforms(); pgs.delete(pg); if (!pgs.size) res(); }; q.push(link); } });
    });
  };
  return {
    // gọi cuối mỗi khung (sau vẽ): chạy việc chờ tới khi hết ngân sách
    update() {
      if (waiters.length) { const w = waiters.splice(0); for (const r of w) r(); }
      if (!q.length) return;
      const t0 = performance.now(), veiledBusy = ctx.veiled && ctx.zoneBusy > 0;
      const cap = CFG.isMobile ? 1.5 : BUDGET, lim = CFG.isMobile ? 8.5 : 10.5;
      const B = veiledBusy ? 180 : (ctx.loading && ctx.loading.veil ? 55 : Math.min(cap, ctx.frameT0 ? Math.max(0, lim - (t0 - ctx.frameT0)) : cap));   // màn chuyển: 180 ms; tải đầu: 55 ms; đang chơi: nhường phần còn lại của khung để giữ 60 FPS
      while (q.length && performance.now() - t0 < B) { const fn = q.shift(); try { fn(); } catch (e) { console.error('smooth', e); } }
    },
    get pending() { return q.length; },   // ocean.js: còn việc → chưa vẽ dưới màn chuyển
  };
}
