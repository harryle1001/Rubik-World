// free.js — trả bộ nhớ GPU khi dỡ một khu/nhóm (vật đã gỡ mà chưa dispose: JS dọn được nhưng GPU giữ mãi).
// freeTex: mọi texture trong vật liệu/uniform của nhóm, trừ texture dùng chung (userData.shared: bộ đệm model, gradientMap toon).
// Lỡ dispose texture còn dùng ở nơi khác vẫn an toàn: three tự tải lại lên GPU lần vẽ sau.
const sharedMats = new WeakSet();
export const markSharedMat = m => { if (m) sharedMats.add(m); return m; };
export const isSharedMat = m => !!(m && (m.userData?.shared || sharedMats.has(m)));

export function freeTex(root) {
  if (!root) return;
  const seen = new Set();
  root.traverse(o => {
    const ms = o.material; if (!ms) return;
    for (const m of Array.isArray(ms) ? ms : [ms]) {
      if (!m || seen.has(m)) continue; seen.add(m);
      const drop = t => { if (t && t.isTexture && !seen.has(t) && !t.userData?.shared && !t.isRenderTargetTexture) { seen.add(t); t.dispose(); } };
      for (const k in m) drop(m[k]);
      if (m.uniforms) for (const k in m.uniforms) drop(m.uniforms[k] && m.uniforms[k].value);
    }
  });
}

// dỡ cả nhóm: lưới (trừ lưới dùng chung: userData.shared — bộ đệm model, người) + xương + InstancedMesh + vật liệu/texture không dùng chung + mixer
export function freeAll(root) {
  if (!root) return;
  freeTex(root);
  const mats = new Set();
  root.traverse(o => {
    const sp = o.userData && o.userData._sp;
    if (sp && sp.g) { sp.g.dispose(); sp.g = null; sp.kids = null; o.userData._sp = null; }
    const mx = o.userData && o.userData._mixer;
    if (mx) { mx.stopAllAction(); mx.uncacheRoot(o); o.userData._mixer = null; }
    const g = o.geometry;
    if (g && g.isBufferGeometry && !g.userData?.shared) g.dispose();
    if (o.isInstancedMesh) o.dispose();
    if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
    const ms = o.material;
    if (ms) for (const m of Array.isArray(ms) ? ms : [ms]) if (m && !isSharedMat(m)) mats.add(m);
  });
  for (const m of mats) m.dispose();
}

export function freeHero(h) {
  if (!h) return;
  if (typeof h.dispose === 'function') { h.dispose(); return; }
  if (h.model) h.model.removeFromParent();
  const mx = h.anim && h.anim.mixer;
  if (mx) { mx.stopAllAction(); if (h.model) mx.uncacheRoot(h.model); }
  if (h.model) freeAll(h.model);
}
