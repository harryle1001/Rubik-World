// free.js — trả bộ nhớ GPU khi dỡ một khu/nhóm (vật đã gỡ mà chưa dispose: JS dọn được nhưng GPU giữ mãi).
// freeTex: mọi texture trong vật liệu/uniform của nhóm, trừ texture dùng chung (userData.shared: bộ đệm model, gradientMap toon).
// Lỡ dispose texture còn dùng ở nơi khác vẫn an toàn: three tự tải lại lên GPU lần vẽ sau.
const sharedMats = new WeakSet(), freeHooks = new WeakMap(), freedSet = new WeakSet();

// Đánh dấu vật liệu dùng chung theo danh tính đối tượng (WeakSet không bị sao chép khi gọi material.clone()).
export function markShared(m) {
  if (!m) return m;
  for (const x of Array.isArray(m) ? m : [m]) if (x) sharedMats.add(x);
  return m;
}
export const isSharedMat = m => !m || sharedMats.has(m) || (m.userData && m.userData.shared && !m.lightMap);
export const isFreed = o => !o || freedSet.has(o);

// Đăng ký hàm dọn dẹp chạy trước khi freeAll duyệt các con của obj (vd: ngắt VRM về pool, dừng AnimationMixer).
export function onFree(obj, fn) {
  if (!obj || !fn) return;
  const prev = freeHooks.get(obj);
  freeHooks.set(obj, prev ? o => { prev(o); fn(o); } : fn);
}

export function freeTex(root) {
  if (!root) return;
  const seen = new Set();
  root.traverse(o => {
    const ms = o.material; if (!ms) return;
    for (const m of Array.isArray(ms) ? ms : [ms]) {
      if (!m || seen.has(m)) continue; seen.add(m);
      const drop = t => { if (t && t.isTexture && !seen.has(t) && !t.userData.shared && !t.isRenderTargetTexture) { seen.add(t); t.dispose(); } };
      for (const k in m) drop(m[k]);
      if (m.uniforms) for (const k in m.uniforms) drop(m.uniforms[k] && m.uniforms[k].value);
    }
  });
}

// dỡ cả nhóm: chạy freeHooks trước (gỡ con dùng chung/VRM pool trước khi giải phóng), rồi dọn texture, lưới, InstancedMesh, xương, vật liệu riêng
export function freeAll(root) {
  if (!root) return;
  const stack = [root];
  while (stack.length) {
    const o = stack.pop();
    freedSet.add(o);
    const fn = freeHooks.get(o);
    if (fn) { freeHooks.delete(o); try { fn(o); } catch {} }
    for (let i = 0; i < o.children.length; i++) stack.push(o.children[i]);
  }
  freeTex(root);
  const mats = new Set();
  root.traverse(o => {
    const g = o.geometry;
    if (g && g.isBufferGeometry && !g.userData.shared) g.dispose();
    const sp = o.userData && o.userData._sp;
    if (sp && sp.g && sp.g.isBufferGeometry && !sp.g.userData.shared) { sp.g.dispose(); o.userData._sp = null; }
    if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
    if (o.isInstancedMesh) o.dispose();
    const ms = o.material;
    if (ms) for (const m of Array.isArray(ms) ? ms : [ms]) if (m && !isSharedMat(m)) mats.add(m);
  });
  for (const m of mats) m.dispose();
}

// Dọn một hero (từ loadHero / loadVrmHero) khi bỏ ra hoặc bị huỷ giữa lúc nạp
export function freeHero(hero) {
  if (!hero) return;
  if (hero.dispose) { hero.dispose(); return; }
  const m = hero.model;
  if (m) { m.removeFromParent(); freeAll(m); }
  const mx = hero.anim && hero.anim.mixer;
  if (mx && m) { mx.stopAllAction(); mx.uncacheRoot(m); }
}
