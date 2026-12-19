// smooth.js — Chia việc nặng qua nhiều khung để không khựng (budget.md mục 2).
//   ctx.yieldFrame()        → Promise xong ở khung kế tiếp (dùng trong hàm async dựng khu: `await ctx.yieldFrame()`).
//   ctx.idle(fn)            → xếp việc vào hàng chờ; vòng lặp chính chạy dần, mỗi khung ≤ ngân sách ms (điện thoại 5 ms ≈ 1/φ³ của 21 ms).
//   ctx.slice(gen)          → chạy generator (`function*` có `yield` giữa các bước) theo ngân sách khung; trả Promise khi xong.
//   ctx.prewarm(obj, full)  → biên dịch shader + tải texture lên GPU cho vật CHƯA vẽ lần nào (dần dần, ~20 vật/lượt) TRƯỚC khi hiện
//                             → không khựng lần đầu vật vào khung hình. full: xét lại mọi vật (đổi đèn đêm/bóng → biến thể shader mới).
import { CFG } from './config.js';
import { Object3D } from 'three';

export function createSmooth(ctx) {
  const BUDGET = CFG.isMobile ? 5 : 8;
  const q = [], waiters = [];
  ctx.yieldFrame = () => new Promise(r => waiters.push(r));
  ctx.idle = fn => { q.push(fn); };
  // vẽ 2 khung dưới màn chuyển (shader bóng đổ/biến thể còn lại biên dịch lúc vẽ) rồi mới cho mở màn
  ctx.settle = () => ctx.yieldFrame().then(ctx.yieldFrame);
  ctx.slice = gen => new Promise((res, rej) => { const step = () => { try { const r = gen.next(); if (r.done) res(r.value); else q.unshift(step); } catch (e) { rej(e); } }; q.push(step); });
  const seenTex = new WeakMap(), texKeys = new WeakMap(), one = [null], isDraw = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  // tải 1 texture lên GPU ngay (lượt rảnh) nếu ảnh đổi mà GPU còn bản cũ (biển chữ canvas thu nhỏ, ảnh model mới nạp) → lần vẽ đầu không phải chờ
  ctx.upload = t => { const R = ctx.renderer; if (t && t.version > 0 && R.properties.get(t).__version !== t.version) R.initTexture(t); };
  ctx.prewarm = (root = ctx.scene, full = false) => {
    const R = ctx.renderer, P = R.properties, objs = [], mats = new Set(), texs = [];
    root.traverse(o => { if (!isDraw(o) || !o.material) return; let need = full;
      const ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
      for (const m of ms) { if (!P.get(m).currentProgram) need = true;
        let ks = texKeys.get(m); if (!ks) { ks = []; for (const k in m) { const v = m[k]; if (v && v.isTexture) ks.push(k); } texKeys.set(m, ks); }   // khoá texture của vật liệu: tìm 1 lần
        for (const k of ks) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture && v.version > 0 && seenTex.get(v) !== v.version && P.get(v).__version !== v.version) { seenTex.set(v, v.version); texs.push(v); } } }
      if (need) objs.push(o); });
    for (const t of texs) q.push(() => ctx.upload(t));   // 1 texture/lượt (ảnh lớn ~ vài ms)
    return new Promise(res => { if (!objs.length) { q.push(res); return; } objs.forEach((o, i) => cq.push({ o, release: i === objs.length - 1 ? res : null })); });
  };
  // ── Hàng biên dịch TUẦN TỰ: mỗi lúc chỉ 1 vật có shader đang biên dịch ở nền (KHR_parallel_shader_compile), xong (isReady) mới tới vật kế.
  //    Lý do (đo 12/12): hàng biên dịch của trình điều khiển là nối đuôi — dồn 13 shader MToon của nhân vật vào một lượt thì bất kỳ shader nào
  //    được DÙNG lần đầu trong lúc đó phải chờ cả hàng (đứng hình 1,8 s). Tuần tự → chờ tối đa 1 shader. Vật đã có sẵn shader thì đi tiếp ngay.
  const cq = [], GATE_MS = 2618; let fly = null;
  const settle = j => { const P = ctx.renderer.properties; for (const m of j.mats) { const pg = P.get(m).currentProgram; if (pg && pg.isReady()) try { pg.getUniforms(); } catch (e) {} } if (j.release) j.release(); };
  const pump = () => {
    const R = ctx.renderer, P = R.properties, now = performance.now();
    if (fly) { if (now - fly.t0 < GATE_MS) for (const m of fly.mats) { const pg = P.get(m).currentProgram; if (pg && !pg.isReady()) return; } settle(fly); fly = null; }
    const B = ctx.veiled || (ctx.loading && ctx.loading.veil) ? 34 : CFG.isMobile ? 3 : 5, post = ctx.post, rt = R.getRenderTarget();
    if (post) R.setRenderTarget(post.composer.readBuffer);   // đúng biến thể (vẽ vào render target hậu kỳ)
    try { while (cq.length && performance.now() - now < B) { const j = cq.shift(), it = f => f(j.o); let busy = false;
      try { j.mats = R.compile({ traverse: it, traverseVisible: it }, ctx.camera, ctx.scene); } catch (e) { j.mats = []; }
      for (const m of j.mats) { const pg = P.get(m).currentProgram; if (pg && !pg.isReady()) { busy = true; break; } }
      if (busy) { j.t0 = performance.now(); fly = j; break; } settle(j); }
    } finally { R.setRenderTarget(rt); }
  };
  // ── Cổng shader: vật thêm vào cảnh SAU khi mở màn (khu/NPC/chi tiết nạp dần) trước đây biên dịch shader đồng bộ ngay khung đầu nó được vẽ
  //    (đo: 22 shader, đứng hình tổng 3,7 s, cú dài nhất 1,4 s). Nay: lúc add() vật có biến thể chưa gặp → tạm ẩn bằng layers (không đụng .visible
  //    của mã khác), biên dịch song song ở nền (KHR_parallel_shader_compile), xong mới hiện (hàng tuần tự ở trên). Quá 2,6 s chưa xong vẫn hiện (không bao giờ mất vật).
  const known = new WeakMap();
  const kindOf = o => { const g = o.geometry, a = (g && g.attributes) || one; return (o.isSkinnedMesh ? 1 : 0) | (o.isInstancedMesh ? 2 : 0) | (o.instanceColor ? 4 : 0) | (a.color ? 8 : 0) | (o.receiveShadow ? 16 : 0) | (a.tangent ? 32 : 0) | (a.uv1 ? 64 : 0) | (g && g.morphAttributes && g.morphAttributes.position ? 128 : 0) | (o.isPoints ? 256 : 0) | (o.isLine ? 512 : 0) | (o.isSprite ? 1024 : 0); };
  const gate = o => { if (!isDraw(o) || !o.material) return; const k = kindOf(o); let fresh = false;
    const ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
    for (const m of ms) { if (!m) continue; let ks = known.get(m); if (!ks) known.set(m, ks = []); if (!ks.includes(k)) { ks.push(k); fresh = true; } }
    if (!fresh) return;
    const hide = !(ctx.veiled || (ctx.loading && ctx.loading.veil)) && o.layers.mask !== 0;   // màn đang che: khỏi ẩn, chỉ biên dịch trước
    const mask = hide ? o.layers.mask : 0; if (hide) o.layers.mask = 0;
    cq.push({ o, release: mask ? () => { if (o.layers.mask === 0) o.layers.mask = mask; } : null }); };
  const add0 = Object3D.prototype.add;
  Object3D.prototype.add = function (...xs) { add0.apply(this, xs);
    if (ctx.warmed) { let p = this; while (p.parent) p = p.parent; if (p === ctx.scene) for (const x of xs) if (x && x.isObject3D && x.parent === this) x.traverse(gate); }
    return this; };
  return {
    // gọi cuối mỗi khung (sau vẽ): chạy việc chờ tới khi hết ngân sách
    update() {
      if (waiters.length) { const w = waiters.splice(0); for (const r of w) r(); }
      if (fly || cq.length) try { pump(); } catch (e) { console.error('smooth: biên dịch', e); fly = null; }
      if (!q.length) return;
      const t0 = performance.now(), B = ctx.veiled || (ctx.loading && ctx.loading.veil) ? 55 : BUDGET;   // màn chuyển/màn tải đang che: không ai thấy khựng → làm nhanh
      while (q.length && performance.now() - t0 < B) { const fn = q.shift(); try { fn(); } catch (e) { console.error('smooth', e); } }
    },
    get pending() { return q.length + cq.length + (fly ? 1 : 0); },   // ocean.js: còn việc → chưa vẽ dưới màn chuyển
  };
}
