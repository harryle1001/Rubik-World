// smooth.js — Chia việc nặng qua nhiều khung để không khựng (budget.md mục 2).
//   ctx.yieldFrame()        → Promise xong ở khung kế tiếp (dùng trong hàm async dựng khu: `await ctx.yieldFrame()`).
//   ctx.idle(fn)            → xếp việc vào hàng chờ; vòng lặp chính chạy dần, mỗi khung ≤ ngân sách ms (điện thoại 5 ms ≈ 1/φ³ của 21 ms).
//   ctx.slice(gen)          → chạy generator (`function*` có `yield` giữa các bước) theo ngân sách khung; trả Promise khi xong.
//   ctx.prewarm(obj, full)  → làm nóng shader bằng renderer.compileAsync + tải texture + bóng đổ MeshDepthMaterial theo thứ tự khu gần
//                             (dần dần theo ngân sách khung khi đang chơi; nhanh hơn khi đang có màn che).
//   ctx.prewarmNow(root)    → làm nóng một lần khi còn màn che lúc vào game (dùng renderer.compileAsync + bóng đổ).
import * as THREE from 'three';
import { CFG } from './config.js';

export function createSmooth(ctx) {
  const BUDGET = CFG.isMobile ? 5 : 8;
  const q = [], waiters = [];
  ctx.yieldFrame = () => new Promise(r => waiters.push(r));
  ctx.idle = fn => { q.push(fn); };
  // vẽ 2 khung dưới màn chuyển (shader bóng đổ/biến thể còn lại biên dịch lúc vẽ) rồi mới cho mở màn
  ctx.settle = () => ctx.yieldFrame().then(ctx.yieldFrame);
  ctx.slice = gen => new Promise((res, rej) => { const step = () => { try { const r = gen.next(); if (r.done) res(r.value); else q.unshift(step); } catch (e) { rej(e); } }; q.push(step); });
  const seenTex = new WeakMap(), texKeys = new WeakMap(), one = [null], isDraw = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  const _v = new THREE.Vector3(), _org = new THREE.Vector3();
  const seenDepth = new Set(), depthCache = new Map();
  // bảo vệ vật liệu đang chờ renderer.compileAsync khỏi bị dispose giữa chừng (three r169: currentProgram undefined → lỗi isReady)
  const busyRef = new WeakMap(), origDispose = new WeakMap(), deferredDispose = new WeakSet();
  const guardMat = m => {
    const n = (busyRef.get(m) || 0) + 1; busyRef.set(m, n);
    if (n === 1) { origDispose.set(m, m.dispose); m.dispose = () => { deferredDispose.add(m); }; }
  };
  const unguardMat = m => {
    const n = (busyRef.get(m) || 1) - 1;
    if (n > 0) { busyRef.set(m, n); return; }
    busyRef.delete(m);
    const fn = origDispose.get(m);
    if (fn) { m.dispose = fn; origDispose.delete(m); }
    if (deferredDispose.has(m)) { deferredDispose.delete(m); m.dispose(); }
  };
  const depthFor = (o, m) => {
    if (o.customDepthMaterial) return ['c:' + o.customDepthMaterial.id, o.customDepthMaterial, false];
    const hasMorph = !!(o.geometry && o.geometry.morphAttributes && Object.keys(o.geometry.morphAttributes).length);
    const hasAlpha = m.alphaTest > 0 && !!(m.map || m.alphaMap), hasDisp = !!(m.displacementMap && m.displacementScale !== 0);
    const k = `${o.isSkinnedMesh ? 1 : 0}|${o.isInstancedMesh ? 1 : 0}|${o.instanceColor ? 1 : 0}|${hasMorph ? 1 : 0}|${m.side}|${hasAlpha ? 1 : 0}|${hasDisp ? 1 : 0}`;
    if (!hasAlpha && !hasDisp) {
      let dm = depthCache.get(m.side);
      if (!dm) { dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: m.side }); depthCache.set(m.side, dm); }
      return [k, dm, false];
    }
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: m.side, alphaTest: m.alphaTest, map: m.map || null, alphaMap: m.alphaMap || null, displacementMap: m.displacementMap || null, displacementScale: m.displacementScale || 1 });
    return [k, dm, true];
  };
  const prewarmDepth = objs => {
    const R = ctx.renderer;
    if (!R.shadowMap || !R.shadowMap.enabled) return;
    for (const o of objs) {
      if (!o.castShadow || !o.material) continue;
      const ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
      const prevM = o.material;
      for (const m of ms) {
        if (!m) continue;
        const [dk, dm, temp] = depthFor(o, m);
        if (seenDepth.has(dk)) { if (temp) dm.dispose(); continue; }
        seenDepth.add(dk);
        try { o.material = dm; R.compile({ traverse: f => f(o), traverseVisible: f => f(o) }, ctx.camera, ctx.scene); }
        catch (e) {}
        finally { o.material = prevM; if (temp) dm.dispose(); }
      }
    }
  };
  const objPos = (o, out) => {
    if (o.isInstancedMesh && o.boundingSphere) { out.copy(o.boundingSphere.center).applyMatrix4(o.matrixWorld); return out; }
    if (o.geometry && o.geometry.boundingSphere) { out.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); return out; }
    return out.setFromMatrixPosition(o.matrixWorld);
  };
  // tải 1 texture lên GPU ngay (lượt rảnh) nếu ảnh đổi mà GPU còn bản cũ (biển chữ canvas thu nhỏ, ảnh model mới nạp) → lần vẽ đầu không phải chờ
  ctx.upload = t => { const R = ctx.renderer; if (t && t.version > 0 && R.properties.get(t).__version !== t.version) R.initTexture(t); };
  ctx.prewarmNow = (root = ctx.scene) => {
    const R = ctx.renderer, P = R.properties, post = ctx.post, rt = R.getRenderTarget();
    const objs = [], mats = [];
    root.traverse(o => {
      if (!isDraw(o) || !o.material) return;
      if (ctx.patchMesh) ctx.patchMesh(o);
      objs.push(o);
      for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m) { guardMat(m); mats.push(m); }
    });
    if (post) R.setRenderTarget(post.composer.readBuffer);
    let p;
    try {
      p = R.compileAsync(root, ctx.camera, ctx.scene);
      prewarmDepth(objs);
    } catch (e) { p = Promise.resolve(); }
    R.setRenderTarget(rt);
    return Promise.resolve(p).catch(() => {}).then(() => {
      for (const m of mats) {
        const pg = P.get(m) && P.get(m).currentProgram;
        if (pg && pg.isReady && pg.isReady()) try { pg.getUniforms(); } catch (e) {}
        unguardMat(m);
      }
    });
  };
  ctx.prewarm = (root = ctx.scene, full = false) => {
    const R = ctx.renderer, P = R.properties, items = [], texs = [];
    const src = (ctx.player && ctx.player.pos) || ctx.camera.position;
    _org.copy(src);
    if (root && root.updateMatrixWorld) root.updateMatrixWorld(false);
    root.traverse(o => {
      if (!isDraw(o) || !o.material) return;
      if (ctx.patchMesh) ctx.patchMesh(o);   // vá shader nền đất ('wet') TRƯỚC khi biên dịch → không biên dịch 2 lần
      let need = full;
      const ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
      for (const m of ms) {
        if (!P.get(m).currentProgram) need = true;
        let ks = texKeys.get(m); if (!ks) { ks = []; for (const k in m) { const v = m[k]; if (v && v.isTexture) ks.push(k); } texKeys.set(m, ks); }
        for (const k of ks) { const v = m[k]; if (v && v.isTexture && !v.isRenderTargetTexture && v.version > 0 && seenTex.get(v) !== v.version && P.get(v).__version !== v.version) { seenTex.set(v, v.version); texs.push(v); } }
      }
      if (need) items.push({ o, d2: objPos(o, _v).distanceToSquared(_org) });
    });
    // ưu tiên khu/vật gần người chơi trước (theo thứ tự khoảng cách tăng dần)
    items.sort((a, b) => a.d2 - b.d2);
    const objs = items.map(e => e.o);
    if (!objs.length && !texs.length) return Promise.resolve();
    const veiled = !!(ctx.veiled || (ctx.loading && ctx.loading.veil));
    const stepSize = veiled ? 13 : 1;   // đang che màn hình: gom 13 vật/lượt; đang chơi: 1 vật/lượt giữ chặt ngân sách khung
    const tasks = [];
    for (let i = 0; i < objs.length; i += stepSize) {
      const part = objs.slice(i, i + stepSize);
      tasks.push(new Promise(resolve => {
        q.push(() => {
          const post = ctx.post, rt = R.getRenderTarget();
          const live = part.filter(o => o.material && !deferredDispose.has(o.material));
          if (!live.length) { resolve(); return; }
          const partMats = [];
          for (const o of live) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m) { guardMat(m); partMats.push(m); }
          if (post) R.setRenderTarget(post.composer.readBuffer);
          let p;
          try {
            const it = f => live.forEach(f);
            p = R.compileAsync({ traverse: it, traverseVisible: it }, ctx.camera, ctx.scene);
            prewarmDepth(live);
          } catch (e) { p = Promise.resolve(); }
          R.setRenderTarget(rt);
          Promise.resolve(p).catch(() => {}).then(() => {
            for (const m of partMats) {
              const pg = P.get(m) && P.get(m).currentProgram;
              if (pg && pg.isReady && pg.isReady()) try { pg.getUniforms(); } catch (e) {}
              unguardMat(m);
            }
            resolve();
          });
        });
      }));
    }
    for (const t of texs) tasks.push(new Promise(resolve => q.push(() => { try { ctx.upload(t); } finally { resolve(); } })));
    return Promise.all(tasks).then(() => {});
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
