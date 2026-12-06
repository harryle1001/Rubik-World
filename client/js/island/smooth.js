// smooth.js — Chia việc nặng qua nhiều khung để không khựng (budget.md mục 2).
//   ctx.yieldFrame()        → Promise xong ở khung kế tiếp (dùng trong hàm async dựng khu: `await ctx.yieldFrame()`).
//   ctx.idle(fn)            → xếp việc vào hàng chờ; vòng lặp chính chạy dần, mỗi khung ≤ ngân sách ms (điện thoại 5 ms ≈ 1/φ³ của 21 ms).
//   ctx.slice(gen)          → chạy generator (`function*` có `yield` giữa các bước) theo ngân sách khung; trả Promise khi xong.
//   ctx.prewarm(obj, full)  → biên dịch shader + tải texture lên GPU cho vật CHƯA vẽ lần nào (dần dần, ~20 vật/lượt) TRƯỚC khi hiện
//                             → không khựng lần đầu vật vào khung hình. full: xét lại mọi vật (đổi đèn đêm/bóng → biến thể shader mới).
import { CFG } from './config.js';

// Hàng chờ tài nguyên nặng dùng chung (GLB / VRM / InstancedMesh): sau khi mở màn che, tối đa 1 tài nguyên nặng / khung hình
const _hq = [];
let _veil = () => true, _heavyHooked = false;
export function enqueueHeavy(fn) {
  if (!_heavyHooked || _veil()) return Promise.resolve().then(fn);
  return new Promise((res, rej) => _hq.push(() => Promise.resolve().then(fn).then(res, rej)));
}

export function createSmooth(ctx) {
  const BUDGET = CFG.isMobile ? 5 : 8;
  const q = [], waiters = [];
  const veiled = () => !!(ctx.veiled || (ctx.loading && ctx.loading.veil));
  _veil = veiled; _heavyHooked = true;
  ctx.heavy = enqueueHeavy;
  ctx.yieldFrame = () => new Promise(r => waiters.push(r));
  ctx.idle = fn => { q.push(fn); };
  // vẽ 2 khung dưới màn chuyển (shader bóng đổ/biến thể còn lại biên dịch lúc vẽ) rồi mới cho mở màn
  ctx.settle = () => ctx.yieldFrame().then(ctx.yieldFrame);
  ctx.slice = gen => new Promise((res, rej) => { const step = () => { try { const r = gen.next(); if (r.done) res(r.value); else q.unshift(step); } catch (e) { rej(e); } }; q.push(step); });
  const seenTex = new WeakMap(), texKeys = new WeakMap(), one = [null], isDraw = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  // tải 1 texture lên GPU ngay (lượt rảnh) nếu ảnh đổi mà GPU còn bản cũ → lần vẽ đầu không phải chờ
  ctx.upload = t => { const R = ctx.renderer; if (t && t.version > 0 && R.properties.get(t).__version !== t.version) R.initTexture(t); };
  const compilePart = (part, full) => {
    const R = ctx.renderer, P = R.properties, post = ctx.post, rt = R.getRenderTarget();
    const alive = part.filter(o => o.material && (full || [].concat(o.material).some(m => m && !P.get(m).currentProgram)));
    if (!alive.length) return Promise.resolve();
    const it = f => alive.forEach(f), proxy = { traverse: it, traverseVisible: it };
    if (post) R.setRenderTarget(post.composer.readBuffer);   // đúng biến thể (vẽ vào render target hậu kỳ)
    let p;
    try {
      if (typeof R.compileAsync === 'function' && !ctx.mgActive) p = R.compileAsync(proxy, ctx.camera, ctx.scene);
      else { R.compile(proxy, ctx.camera, ctx.scene); p = Promise.resolve(); }
    } catch (e) { p = Promise.resolve(); }
    R.setRenderTarget(rt);
    return Promise.resolve(p).catch(() => {});
  };
  ctx.prewarm = (root = ctx.scene, full = false) => {
    const R = ctx.renderer, P = R.properties, objs = [], texs = [];
    root.traverse(o => { if (!isDraw(o) || !o.material) return; let need = full;
      const ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
      for (const m of ms) { if (!m) continue; if (!P.get(m).currentProgram) need = true;
        let ks = texKeys.get(m); if (!ks) { ks = []; for (const k in m) { const v = m[k]; if (v && v.isTexture) ks.push(k); } texKeys.set(m, ks); }
        for (const k of ks) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture && v.version > 0 && seenTex.get(v) !== v.version && P.get(v).__version !== v.version) { seenTex.set(v, v.version); texs.push(v); } } }
      if (need) objs.push(o); });
    const tasks = [];
    // tối đa 2 lưới mỗi lượt compileAsync + tối đa 1 texture/lượt → không đóng băng khung hình (0 khung > 100 ms)
    for (let i = 0; i < objs.length; i += 2) {
      const part = objs.slice(i, i + 2);
      tasks.push(() => enqueueHeavy(() => compilePart(part, full)));
    }
    for (const t of texs) tasks.push(() => enqueueHeavy(() => ctx.upload(t)));
    if (!tasks.length) return Promise.resolve();
    return tasks.reduce((prev, run) => prev.then(() => new Promise(r => q.push(() => run().then(r, r)))), Promise.resolve());
  };
  let heavyBusy = false;
  return {
    // gọi cuối mỗi khung (sau vẽ): chạy việc chờ tới khi hết ngân sách + tối đa 1 việc nặng / khung
    update() {
      if (waiters.length) { const w = waiters.splice(0); for (const r of w) r(); }
      const isV = veiled();
      if (_hq.length) {
        if (isV) { const t0h = performance.now(); while (_hq.length && performance.now() - t0h < 34) { const fn = _hq.shift(); try { fn(); } catch (e) { console.error('heavy', e); } } }
        else if (!heavyBusy) { heavyBusy = true; const fn = _hq.shift(); Promise.resolve().then(fn).catch(e => console.error('heavy', e)).finally(() => { heavyBusy = false; }); }
      }
      if (!q.length) return;
      const t0 = performance.now(), B = isV ? 55 : BUDGET;   // màn chuyển/màn tải đang che: không ai thấy khựng → làm nhanh
      while (q.length && performance.now() - t0 < B) { const fn = q.shift(); try { fn(); } catch (e) { console.error('smooth', e); } }
    },
    get pending() { return q.length + _hq.length; },   // ocean.js: còn việc → chưa vẽ dưới màn chuyển
  };
}
