// free.js — trả bộ nhớ GPU khi dỡ một khu/nhóm (vật đã gỡ mà chưa dispose: JS dọn được nhưng GPU giữ mãi).
// freeTex: mọi texture trong vật liệu/uniform của nhóm, trừ texture dùng chung (userData.shared: bộ đệm model, gradientMap toon).
// Lỡ dispose texture còn dùng ở nơi khác vẫn an toàn: three tự tải lại lên GPU lần vẽ sau.
export function freeTex(root) {
  if (!root) return;
  const seen = new Set();
  root.traverse(o => {
    const ms = o.material; if (!ms) return;
    for (const m of Array.isArray(ms) ? ms : [ms]) {
      if (!m || seen.has(m)) continue; seen.add(m);
      const drop = t => { if (t && t.isTexture && !seen.has(t) && !(t.userData && t.userData.shared) && !t.isRenderTargetTexture) { seen.add(t); t.dispose(); } };
      for (const k in m) drop(m[k]);
      if (m.uniforms) for (const k in m.uniforms) drop(m.uniforms[k] && m.uniforms[k].value);
      if (!(m.userData && m.userData.shared)) m.dispose?.();
    }
  });
}

// ghi nhận hộp/vòng va chạm đẩy thêm trong khi dựng chi tiết khu → tự rút khỏi ctx khi dỡ (freeAll(root, ctx))
export function trackBounds(ctx, root, fn) {
  const c0 = ctx && ctx.colliders ? ctx.colliders.length : 0, b0 = ctx && ctx.boxes ? ctx.boxes.length : 0;
  fn();
  if (root && ctx) {
    if (ctx.colliders && ctx.colliders.length > c0) (root.userData._cols = root.userData._cols || []).push(...ctx.colliders.slice(c0));
    if (ctx.boxes && ctx.boxes.length > b0) (root.userData._boxes = root.userData._boxes || []).push(...ctx.boxes.slice(b0));
  }
}

// dỡ cả nhóm: lưới (trừ lưới dùng chung: userData.shared — bộ đệm model, người) + texture xương + InstancedMesh + texture + va chạm như trên
export function freeAll(root, ctx) {
  if (!root) return;
  const drop = (dst, src) => { if (!dst || !src) return; for (const it of src) { const i = dst.indexOf(it); if (i >= 0) dst.splice(i, 1); } };
  root.traverse(o => {
    const g = o.geometry; if (g && g.isBufferGeometry && !(g.userData && g.userData.shared)) g.dispose();
    if (o.isInstancedMesh) o.dispose();
    if (o.isSkinnedMesh && o.skeleton && !o.skeleton.__gone) { o.skeleton.__gone = true; o.skeleton.dispose(); }
    if (ctx && o.userData) { drop(ctx.colliders, o.userData._cols); drop(ctx.boxes, o.userData._boxes); }
  });
  freeTex(root);
}
