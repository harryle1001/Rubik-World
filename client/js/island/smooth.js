// smooth.js — Chia việc nặng qua nhiều khung để không khựng (budget.md mục 2).
//   ctx.yieldFrame()        → Promise xong ở khung kế tiếp (dùng trong hàm async dựng khu: `await ctx.yieldFrame()`).
//   ctx.idle(fn)            → xếp việc vào hàng chờ; vòng lặp chính chạy dần, mỗi khung ≤ ngân sách ms (điện thoại 5 ms ≈ 1/φ³ của 21 ms).
//   ctx.slice(gen)          → chạy generator (`function*` có `yield` giữa các bước) theo ngân sách khung; trả Promise khi xong.
//   ctx.prewarm(obj, full)  → biên dịch shader + tải texture lên GPU cho vật CHƯA vẽ lần nào (dần dần, ~20 vật/lượt) TRƯỚC khi hiện
//                             → không khựng lần đầu vật vào khung hình. full: xét lại mọi vật (đổi đèn đêm/bóng → biến thể shader mới).
import * as THREE from 'three';
import { CFG } from './config.js';
import { instancedTwin } from './style.js';

// Hàng chờ tài nguyên nặng dùng chung (GLB / VRM / InstancedMesh): sau khi mở màn che, tối đa 1 tài nguyên nặng / khung hình
const _hq = [];
let _veil = () => true, _heavyHooked = false, _pw = null;
export function enqueueHeavy(fn) {
  if (!_heavyHooked || _veil()) return Promise.resolve().then(fn);
  return new Promise((res, rej) => _hq.push(() => Promise.resolve().then(fn).then(res, rej)));
}
export function prewarmAny(root) { return _pw ? _pw(root) : Promise.resolve(); }

export function createSmooth(ctx) {
  const BUDGET = CFG.isMobile ? 2.5 : 3.5;
  const q = [], waiters = [], _waitM = [];
  const veiled = () => !!(ctx.veiled || (ctx.loading && ctx.loading.veil));
  _veil = veiled; _heavyHooked = true;
  ctx.heavy = enqueueHeavy;
  ctx.yieldFrame = () => new Promise(r => waiters.push(r));
  ctx.idle = fn => { q.push(fn); };
  // vẽ 2 khung dưới màn chuyển (shader bóng đổ/biến thể còn lại biên dịch lúc vẽ) rồi mới cho mở màn
  ctx.settle = () => ctx.yieldFrame().then(ctx.yieldFrame);
  ctx.slice = gen => new Promise((res, rej) => { const step = () => { try { const r = gen.next(); if (r.done) res(r.value); else q.push(step); } catch (e) { rej(e); } }; q.push(step); });
  const seenTex = new WeakMap(), texKeys = new WeakMap(), seenObjMat = new WeakMap(), seenVar = new WeakMap(), one = [null], isDraw = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  const varBit = o => 1 | (o.isInstancedMesh ? 2 : 0) | (o.isSkinnedMesh ? 4 : 0) | (o.receiveShadow ? 8 : 0) | (ctx.sky && ctx.sky.state && ctx.sky.state.night > 0.5 ? 16 : 0);
  const shMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  let shRt = null; const shDone = new Set();
  // tải 1 texture lên GPU ngay (lượt rảnh) nếu ảnh đổi mà GPU còn bản cũ → lần vẽ đầu không phải chờ
  ctx.upload = t => { const R = ctx.renderer; if (t && t.version > 0 && R.properties.get(t).__version !== t.version) R.initTexture(t); };
  const readyAll = (P, m) => {
    const mp = P.get(m);
    if (!mp) return true;
    const list = mp.programs ? [...mp.programs.values()] : (mp.currentProgram ? [mp.currentProgram] : []);
    for (const pg of list) {
      if (!pg) continue;
      if (!pg.isReady()) return false;
      try { pg.getUniforms(); pg.getAttributes(); } catch {}
    }
    return true;
  };
  const compilePart = (part, full) => {
    const R = ctx.renderer, P = R.properties, post = ctx.post, rt = R.getRenderTarget();
    for (const o of part) if (o.isInstancedMesh && !Array.isArray(o.material) && o.material) o.material = instancedTwin(o.material);
    const alive = part.filter(o => {
      if (!o.material) return false;
      if (full) return true;
      const vk = varBit(o), ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
      return ms.some(m => m && (!P.get(m).currentProgram || ((seenVar.get(m) || 0) & vk) !== vk));
    });
    if (!alive.length) return Promise.resolve();
    for (const o of alive) {
      const vk = varBit(o), ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
      for (const m of ms) if (m) seenVar.set(m, (seenVar.get(m) || 0) | vk);
    }
    const it = f => alive.forEach(f), proxy = { traverse: it, traverseVisible: it };
    if (post) R.setRenderTarget(post.composer.readBuffer);   // đúng biến thể (vẽ vào render target hậu kỳ)
    let mats = null;
    try { mats = R.compile(proxy, ctx.camera, ctx.scene); } catch (e) { console.warn('prewarm', e); mats = null; }
    // Biên dịch thêm shader bóng đổ (MeshDepthMaterial / customDepthMaterial) cho vật có castShadow
    const shCam = ctx.sky && ctx.sky.sun && ctx.sky.sun.shadow && ctx.sky.sun.shadow.camera;
    if (shCam) {
      const shKey = o => ((o.customDepthMaterial || shMat).id << 3) | (o.isSkinnedMesh ? 4 : o.isInstancedMesh ? 2 : 1) | (o.material && o.material.alphaTest > 0 ? 8 : 0);
      const shNeed = alive.filter(o => o.castShadow && !shDone.has(shKey(o)));
      if (shNeed.length) {
        if (!shRt) shRt = new THREE.WebGLRenderTarget(1, 1);
        R.setRenderTarget(shRt);
        for (const o of shNeed) {
          const k = shKey(o);
          if (shDone.has(k)) continue;
          shDone.add(k);
          const dm = o.customDepthMaterial || shMat;
          const orig = o.material; o.material = dm;
          try { const sm = R.compile({ traverse: f => f(o), traverseVisible: f => f(o) }, shCam, ctx.scene); if (sm && mats) for (const m of sm) mats.add(m); } catch {}
          o.material = orig;
        }
      }
    }
    R.setRenderTarget(rt);
    if (!mats || !mats.size) return Promise.resolve();
    const P2 = P;
    return new Promise(res => _waitM.push({ mats, P: P2, res }));
  };
  ctx.prewarm = (root = ctx.scene, full = false) => {
    const R = ctx.renderer, P = R.properties, objs = [], texs = [];
    const roots = Array.isArray(root) ? root : [root];
    const visit = o => { if (!isDraw(o) || !o.material) return;
      if (o.isInstancedMesh && !Array.isArray(o.material)) o.material = instancedTwin(o.material);
      const vk = varBit(o);
      if (!full && seenObjMat.get(o) === o.material) {
        const ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
        if (ms.every(m => !m || (P.get(m).currentProgram && ((seenVar.get(m) || 0) & vk) === vk))) return;
      }
      seenObjMat.set(o, o.material);
      let need = full;
      const ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
      for (const m of ms) { if (!m) continue; if (!P.get(m).currentProgram || ((seenVar.get(m) || 0) & vk) !== vk) need = true;
        let ks = texKeys.get(m); if (!ks) { ks = []; for (const k in m) { const v = m[k]; if (v && v.isTexture) ks.push(k); } texKeys.set(m, ks); }
        for (const k of ks) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture && v.version > 0 && seenTex.get(v) !== v.version && P.get(v).__version !== v.version) { seenTex.set(v, v.version); texs.push(v); } } }
      if (need) objs.push(o); };
    for (const r of roots) if (r && r.traverse) r.traverse(visit);
    const waits = [];
    // chia thành lô ≤ 3 lưới mỗi bước trên q (chạy theo ngân sách 4–6 ms/khung, liên kết song song bất đồng bộ → không khựng)
    for (let i = 0; i < objs.length; i += 3) {
      const part = objs.slice(i, i + 3);
      waits.push(new Promise(r => q.push(() => compilePart(part, full).then(r, r))));
    }
    for (const t of texs) waits.push(new Promise(r => q.push(() => { ctx.upload(t); r(); })));
    if (!waits.length) return Promise.resolve();
    return Promise.all(waits);
  };
  _pw = ctx.prewarm;
  let heavyBusy = false;
  const stepWaitM = (isV, budgetMs) => {
    const t0 = performance.now(); let did = false;
    for (let i = _waitM.length - 1; i >= 0; i--) {
      const w = _waitM[i], { mats, P, res } = w;
      for (const m of mats) {
        if (readyAll(P, m)) { mats.delete(m); did = true; if (!isV && performance.now() - t0 >= budgetMs) break; }
      }
      if (!mats.size) { _waitM.splice(i, 1); res(); }
      if (!isV && did && performance.now() - t0 >= budgetMs) break;
    }
    return did;
  };
  return {
    // gọi cuối mỗi khung (sau vẽ): chạy việc chờ tới khi hết ngân sách + tối đa 1 việc nặng / khung
    update() {
      if (waiters.length) { const w = waiters.splice(0); for (const r of w) r(); }
      const isV = veiled();
      const didM = _waitM.length ? stepWaitM(isV, isV ? 10 : BUDGET) : false;
      let didH = false;
      if (_hq.length) {
        if (isV) { const t0h = performance.now(); while (_hq.length && performance.now() - t0h < 10) { const fn = _hq.shift(); try { fn(); } catch (e) { console.error('heavy', e); } } }
        else if (!didM && !heavyBusy) { didH = true; heavyBusy = true; const fn = _hq.shift(); Promise.resolve().then(fn).catch(e => console.error('heavy', e)).finally(() => { heavyBusy = false; }); }
      }
      if (!q.length || (!isV && (didM || didH))) return;
      const t0 = performance.now(), B = isV ? 12 : BUDGET;
      while (q.length && performance.now() - t0 < B) { const fn = q.shift(); try { fn(); } catch (e) { console.error('smooth', e); } }
    },
    get pending() { return q.length + _hq.length + _waitM.length; },   // ocean.js: còn việc → chưa vẽ dưới màn chuyển
  };
}
