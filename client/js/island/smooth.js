// smooth.js — Chia việc nặng qua nhiều khung để không khựng (budget.md mục 2).
//   ctx.yieldFrame()        → Promise xong ở khung kế tiếp (dùng trong hàm async dựng khu: `await ctx.yieldFrame()`).
//   ctx.idle(fn)            → xếp việc vào hàng chờ; vòng lặp chính chạy dần, mỗi khung ≤ ngân sách ms (điện thoại 5 ms ≈ 1/φ³ của 21 ms).
//   ctx.slice(gen)          → chạy generator (`function*` có `yield` giữa các bước) theo ngân sách khung; trả Promise khi xong.
//   ctx.prewarm(obj, full)  → biên dịch shader + tải texture lên GPU cho vật CHƯA vẽ lần nào (dần dần, ~20 vật/lượt) TRƯỚC khi hiện
//                             → không khựng lần đầu vật vào khung hình. full: xét lại mọi vật (đổi đèn đêm/bóng → biến thể shader mới).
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
  const seenTex = new WeakMap(), texKeys = new WeakMap(), shWarmed = new WeakSet(), shVars = new Set(), warmedVars = new Set(), matVersions = new WeakMap(), warmedProgs = new WeakSet(), one = [null], isDraw = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  let linking = 0;
  const shDepthCache = new Map(); let shFallback = null, shScene = null, varState = '';
  const SH_SIDE = [THREE.BackSide, THREE.FrontSide, THREE.DoubleSide];
  const shadowSideOf = mt => (mt.shadowSide !== null && mt.shadowSide !== undefined ? mt.shadowSide : SH_SIDE[mt.side ?? 0]);
  const shadowMatFor = (o, mt) => {
    if (o.customDepthMaterial) return o.customDepthMaterial;
    // khớp perf.js:52-55 (không array, không alphaTest/displacement → MeshDepthMaterial mặc định)
    if ((o.isInstancedMesh || o.isSkinnedMesh) && !Array.isArray(o.material) && !(mt.alphaTest > 0) && !mt.alphaMap && !mt.displacementMap) {
      let dm = shDepthCache.get('perf');
      if (!dm) { dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); shDepthCache.set('perf', dm); }
      return dm;
    }
    const side = shadowSideOf(mt);
    const hasAlpha = !!(mt.alphaTest > 0 && (mt.map || mt.alphaMap));
    const hasDisp = !!(mt.displacementMap && mt.displacementScale !== 0);
    const k = `${side}|${hasAlpha ? mt.alphaTest : 0}|${hasAlpha && mt.map ? mt.map.id : 0}|${hasAlpha && mt.alphaMap ? mt.alphaMap.id : 0}|${hasDisp ? mt.displacementMap.id : 0}`;
    let dm = shDepthCache.get(k);
    if (!dm) {
      dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side });
      if (hasAlpha) { dm.alphaTest = mt.alphaTest; dm.map = mt.map || null; dm.alphaMap = mt.alphaMap || null; }
      if (hasDisp) { dm.displacementMap = mt.displacementMap; dm.displacementScale = mt.displacementScale; dm.displacementBias = mt.displacementBias; }
      shDepthCache.set(k, dm);
    }
    return dm;
  };
  // tải 1 texture lên GPU ngay (lượt rảnh) nếu ảnh đổi mà GPU còn bản cũ (biển chữ canvas thu nhỏ, ảnh model mới nạp) → lần vẽ đầu không phải chờ
  ctx.upload = t => { const R = ctx.renderer; if (t && t.version > 0 && R.properties.get(t).__version !== t.version) R.initTexture(t); };
  const inScene = o => { while (o) { if (o === ctx.scene) return true; o = o.parent; } return false; };
  ctx.prewarm = (root = ctx.scene, full = false) => {
    if (ctx.perf && ctx.perf.registerTree && (root === ctx.scene || (root && root.isObject3D && inScene(root)))) ctx.perf.registerTree(root);   // gán instancedTwin + customDepthMaterial cho vật trong cảnh trước khi biên dịch shader
    const R = ctx.renderer, P = R.properties, objs = [], shCand = [], progs = new Set(), owners = new Map(), texs = [], fullSeen = full ? new Set() : null;
    const collectProgs = m => {
      const mp = P.get(m); if (!mp) return;
      const add = pg => { if (pg && !warmedProgs.has(pg)) { progs.add(pg); let ms = owners.get(pg); if (!ms) owners.set(pg, ms = new Set()); ms.add(m); } };
      if (mp.programs) { for (const pg of mp.programs.values()) add(pg); }
      else add(mp.currentProgram);
    };
    const stateSig = `${ctx.post && ctx.post.direct ? 1 : 0}:${R.shadowMap && R.shadowMap.enabled ? 1 : 0}:${ctx.sky && ctx.sky.state && ctx.sky.state.night > 0.5 ? 1 : 0}`;
    if (full || stateSig !== varState) { warmedVars.clear(); varState = stateSig; }
    root.traverse(o => { if (!isDraw(o) || !o.material) return; let need = false;
      const ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
      const g = o.geometry, a = g && g.attributes, ma = g && g.morphAttributes;
      const gSig = (o.isInstancedMesh ? (o.instanceColor ? 'ic' : 'i') : o.isSkinnedMesh ? 's' : 'm')
        + (o.receiveShadow ? 'r' : '') + (o.castShadow ? 'c' : '')
        + (a && a.uv ? 'u' : '') + (a && a.uv1 ? 'v' : '') + (a && a.color ? a.color.itemSize : 0) + (a && a.tangent ? 't' : '')
        + (ma && ma.position ? ma.position.length : 0) + (ma && ma.normal ? 'n' : '') + (ma && ma.color ? 'k' : '');
      for (const m of ms) {
        if (!m) continue;
        const prev = matVersions.get(m);
        if (prev && prev.version !== m.version) { for (const key of prev.keys) warmedVars.delete(key); matVersions.delete(m); }
        let entry = matVersions.get(m); if (!entry) matVersions.set(m, entry = { version: m.version, keys: new Set() });
        const vk = m.id + '|' + m.version + '|' + m.side + '|' + (m.alphaTest > 0 ? 1 : 0) + '|' + (m.map ? 1 : 0) + '|' + gSig;
        entry.keys.add(vk);
        if (!P.get(m).currentProgram) { need = true; warmedVars.add(vk); }
        else if (fullSeen) {
          if (!fullSeen.has(vk)) { fullSeen.add(vk); warmedVars.add(vk); need = true; }
        } else if (!warmedVars.has(vk)) {
          warmedVars.add(vk); need = true;
        }
        let ks = texKeys.get(m); if (!ks) { ks = []; for (const k in m) { const v = m[k]; if (v && v.isTexture) ks.push(['p', k]); } if (m.uniforms) for (const k in m.uniforms) { const u = m.uniforms[k]; if (u && u.value && u.value.isTexture) ks.push(['u', k]); } texKeys.set(m, ks); }   // khoá texture của vật liệu + uniforms (MToon/ShaderMaterial)
        for (const [kind, k] of ks) { const v = kind === 'u' ? (m.uniforms[k] && m.uniforms[k].value) : m[k]; if (v && v.isTexture && !v.isRenderTargetTexture && v.version > 0 && seenTex.get(v) !== v.version && P.get(v).__version !== v.version) { seenTex.set(v, v.version); texs.push(v); } } }
      if (need) objs.push(o);
      if (o.castShadow && !shWarmed.has(o)) { shWarmed.add(o); shCand.push(o); }
      if (o.isSkinnedMesh && o.skeleton && !o.skeleton.boneTexture && o.skeleton.computeBoneTexture) o.skeleton.computeBoneTexture(); });
    return new Promise(res => {
      if (!objs.length && !shCand.length && !texs.length) { res(); return; }
      for (let i = 0; i < objs.length; i += 21) { const part = objs.slice(i, i + 21), it = f => part.forEach(f);
        q.push(() => { const post = ctx.post, rt = R.getRenderTarget(); if (post) R.setRenderTarget(post.direct ? null : post.composer.readBuffer);   // đúng biến thể (render target đang vẽ: trực tiếp hoặc hậu kỳ)
          try { for (const m of R.compile({ traverse: it, traverseVisible: it }, ctx.camera, ctx.scene)) collectProgs(m); } catch (e) {} R.setRenderTarget(rt); }); }
      const sun = ctx.sky && ctx.sky.sun, shOn = R.shadowMap && R.shadowMap.enabled && sun && sun.castShadow;
      const shMap = shOn ? (sun.shadow && sun.shadow.map || (shFallback ||= new THREE.WebGLRenderTarget(1, 1))) : null;
      if (shMap && shCand.length) {
        const shProxies = [];
        for (const o of shCand) {
          const ms = Array.isArray(o.material) ? o.material : (one[0] = o.material, one);
          const ma = o.geometry && o.geometry.morphAttributes;
          const mSig = (ma && ma.position ? ma.position.length : 0) + (ma && ma.normal ? 'n' : '') + (ma && ma.color ? 'c' : '');
          for (const mt of ms) {
            if (!mt) continue;
            const dm0 = shadowMatFor(o, mt), side = shadowSideOf(mt);
            const hasAlpha = !!(mt.alphaTest > 0 && (mt.map || mt.alphaMap));
            const sk = (o.customDepthMaterial ? 'cd:' + dm0.id : dm0.id) + '|' + side + '|' + (o.isSkinnedMesh ? 's' : o.isInstancedMesh ? (o.instanceColor ? 'ic' : 'i') : 'm') + (hasAlpha && o.geometry && o.geometry.attributes.uv ? 'u' : '') + '|' + mSig;
            if (!full && shVars.has(sk)) continue;
            shVars.add(sk);
            const dm = dm0.clone(); dm.side = side; dm.map = dm0.map; dm.alphaMap = dm0.alphaMap; dm.displacementMap = dm0.displacementMap;
            if (dm0.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) dm.onBeforeCompile = dm0.onBeforeCompile;
            if (dm0.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) dm.customProgramCacheKey = dm0.customProgramCacheKey;
            const pm = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, dm) : o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, dm, o.count) : new THREE.Mesh(o.geometry, dm);
            if (o.isInstancedMesh && o.instanceColor) pm.instanceColor = o.instanceColor;   // giữ USE_INSTANCING_COLOR cho pass bóng đổ
            if (o.isSkinnedMesh && o.skeleton) { pm.skeleton = o.skeleton; pm.bindMatrix.copy(o.bindMatrix); pm.bindMatrixInverse.copy(o.bindMatrixInverse); }
            if (o.morphTargetInfluences) { pm.morphTargetInfluences = o.morphTargetInfluences; pm.morphTargetDictionary = o.morphTargetDictionary; }
            shProxies.push(pm);
          }
        }
        if (shProxies.length) q.push(() => {
          // WebGLShadowMap.render gọi renderBufferDirect(shadowCamera, null, ...): scene = _emptyScene (fog = null, environment = null).
          // Truyền ctx.scene làm targetScene khiến parameters.fog = true nên programCacheKey lệch bit 0 với pass bóng đổ thật!
          if (!shScene) {
            shScene = new THREE.Scene();
            shScene.traverseVisible = cb => ctx.scene.traverseVisible(cb);
            shScene.traverse = cb => ctx.scene.traverse(cb);
          }
          const rt = R.getRenderTarget(), it = f => shProxies.forEach(f); R.setRenderTarget(shMap);
          try { for (const m of R.compile({ traverse: it, traverseVisible: it }, sun.shadow.camera, shScene)) collectProgs(m); } catch (e) {} R.setRenderTarget(rt);
        });
      }
      let waitLinks = 1, waitTex = texs.length;
      const checkDone = () => { if (!waitLinks && !waitTex) res(); };
      // ép liên kết TỪNG WebGLProgram ngay sau biên dịch (chờ ~120 ms để driver biên dịch nền, ưu tiên q.unshift trước hàng upload texture)
      q.push(() => {
        if (!progs.size) { waitLinks = 0; checkDone(); return; }
        linking++;
        const done = () => { linking = Math.max(0, linking - 1); waitLinks = 0; checkDone(); };
        const readyAt = performance.now() + 120;
        const deadline = readyAt + 1000 * 1.61803 * 1.61803;
        const scheduleLinks = () => {
          if (!progs.size) { done(); return; }
          for (const pg of progs) {
            const link = () => {
              if (!progs.has(pg)) return;
              const alive = [...owners.get(pg)].some(m => { const p = P.get(m); return p.currentProgram === pg || (p.programs && [...p.programs.values()].includes(pg)); });
              if (!alive || performance.now() >= deadline) { progs.delete(pg); if (!progs.size) done(); return; }
              try {
                if (!pg.isReady()) { setTimeout(() => q.unshift(link), 34); return; }
                pg.getUniforms(); warmedProgs.add(pg);
              } catch (e) { console.error('smooth shader', e); }
              progs.delete(pg); if (!progs.size) done();
            };
            q.unshift(link);
          }
        };
        setTimeout(() => q.unshift(scheduleLinks), Math.max(16, readyAt - performance.now()));
      });
      for (const t of texs) {
        if (t.image && typeof t.image.decode === 'function') t.image.decode().catch(() => {});
        q.push(() => { try { ctx.upload(t); } finally { waitTex--; checkDone(); } });   // giải mã ảnh nền + 1 texture/lượt
      }
    });
  };
  return {
    // gọi cuối mỗi khung (sau vẽ): chạy việc chờ tới khi hết ngân sách
    update() {
      if (waiters.length) { const w = waiters.splice(0); for (const r of w) r(); }
      if (!q.length) return;
      const t0 = performance.now(), B = ctx.veiled || (ctx.loading && ctx.loading.veil) ? 25 : BUDGET;   // màn chuyển/màn tải đang che: làm nhanh nhưng không vượt ngưỡng 50ms
      while (q.length && performance.now() - t0 < B) { const fn = q.shift(); try { fn(); } catch (e) { console.error('smooth', e); } }
    },
    get pending() { return q.length + linking; },   // ocean.js: còn việc → chưa vẽ dưới màn chuyển
  };
}
