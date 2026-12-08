// doors.js — CỬA MỞ ĐƯỢC dùng chung (luật kiến trúc chủ dự án 05/12: "cửa có thể mở, đi vô trong không gian mở").
// Cánh cửa xoay bản lề: tự mở (đẩy ra phía xa người chơi) khi người chơi tới gần ≤ φ² m, tự đóng khi ra xa ≥ φ³ m.
// Cửa cổ điển châu Âu: 2 cánh (mặc định), mỗi cánh 2 ô panô nổi tỷ lệ φ, tay nắm đồng; khung + vòm do nơi gọi dựng.
// Dùng: const d = ctx.doors.add({ x, y, z, ry, w: 1.618, h: 2.618, double: true, parent });   d.open() / d.close() / d.auto() / d.remove()
//   (x, y, z) = tâm ngưỡng cửa (chân cửa) trong toạ độ của parent; ry = hướng (mặt cửa = +z cục bộ sau khi xoay).
// Va chạm: cánh cửa đánh dấu userData.noCollide (collide.js bỏ qua) — cửa tự mở trước khi người chơi chạm, đóng khi đã ra xa.
// Rẻ: chỉ xét cửa trong 34 m; chỉ cập nhật khi cánh đang xoay; hình học cánh dùng chung theo (w, h, màu).
import * as THREE from 'three';
import { Batch } from './academy/geo.js';
import { PAL, matV } from './sample/palette.js';

const PHI = (1 + Math.sqrt(5)) / 2, OPEN_R = PHI * PHI, CLOSE_R = PHI ** 3, NEAR_R = 34, SWING = Math.PI / 2 * 0.92;
const geoCache = new Map();
function leafGeo(w, h, col) {
  const k = `${w.toFixed(3)}|${h.toFixed(3)}|${col}`; if (geoCache.has(k)) return geoCache.get(k);
  const b = new Batch(), t = 0.07, m = w * 0.12, dark = PAL.woodD.hex, brass = PAL.brass ? PAL.brass.hex : '#c9a25a';
  b.box(0, w, 0, h, -t / 2, t / 2, col);                                   // tấm cánh: bản lề ở x = 0, cánh trải sang +x
  const ph = h - 3 * m, lo = ph / (PHI * PHI), hi = ph - lo;               // 2 ô panô: dưới nhỏ, trên lớn (dưới : trên = 1 : φ)
  for (const s of [1, -1]) {
    const z0 = s > 0 ? t / 2 : -t / 2 - 0.025, z1 = z0 + 0.025;
    b.box(m, w - m, m, m + lo, z0, z1, dark);                              // panô dưới
    b.box(m, w - m, 2 * m + lo, 2 * m + lo + hi, z0, z1, dark);            // panô trên
    b.add(new THREE.SphereGeometry(0.045, 8, 6), brass, w - m * 0.6, h * 0.47, s * (t / 2 + 0.05));   // tay nắm
  }
  const g = b.build(); geoCache.set(k, g); return g;
}

export function createDoors(ctx) {
  const list = [], _v = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion();
  function add({ x = 0, y = 0, z = 0, ry = 0, w = PHI, h = PHI * PHI, double = true, color = PAL.wood.hex, parent = ctx.scene, name = 'door' } = {}) {
    const root = new THREE.Group(); root.name = name; root.position.set(x, y, z); root.rotation.y = ry; parent.add(root);
    const lw = double ? w / 2 : w, leaves = [];
    for (const side of double ? [-1, 1] : [-1]) {
      const pivot = new THREE.Group(); pivot.position.set(side * w / 2, 0, 0); root.add(pivot);   // bản lề ở mép ngoài khung
      const leaf = new THREE.Mesh(leafGeo(lw, h, color), matV()); leaf.name = name + '-leaf'; leaf.userData.noCollide = true; leaf.userData.noCamOcc = true;
      leaf.castShadow = true; leaf.receiveShadow = true;
      if (side > 0) leaf.rotation.y = Math.PI;   // cánh phải: lật để trải về phía giữa
      pivot.add(leaf); leaves.push({ pivot, side });
    }
    const d = { root, leaves, t: 0, goal: 0, dir: 1, forced: null, w,
      open() { this.forced = 1; }, close() { this.forced = 0; }, auto() { this.forced = null; },
      remove() { const i = list.indexOf(d); if (i >= 0) list.splice(i, 1); root.removeFromParent(); } };
    list.push(d); return d;
  }
  function update(dt) {
    const p = ctx.player && ctx.player.pos; if (!p || !list.length) return;
    for (const d of list) {
      d.root.getWorldPosition(_v); if (ctx.renderToWorld) ctx.renderToWorld(_v, _v); const dx = p.x - _v.x, dz = p.z - _v.z, dist = Math.hypot(dx, dz);
      if (d.forced == null) {
        if (dist > NEAR_R && d.t === 0) continue;
        if (dist < OPEN_R && Math.abs(p.y - _v.y) < 3) {
          if (d.goal === 0) { _n.set(0, 0, 1).applyQuaternion(d.root.getWorldQuaternion(_q)); d.dir = (dx * _n.x + dz * _n.z) > 0 ? -1 : 1; }   // đẩy ra phía xa người chơi
          d.goal = 1;
        } else if (dist > CLOSE_R) d.goal = 0;
      } else d.goal = d.forced;
      if (d.t === d.goal) continue;
      const step = dt / 0.686;   // mở/đóng trong 686 ms (dải thời gian φ)
      d.t = d.goal > d.t ? Math.min(d.goal, d.t + step) : Math.max(d.goal, d.t - step);
      const e = d.t * d.t * (3 - 2 * d.t);
      for (const L of d.leaves) L.pivot.rotation.y = L.side * d.dir * SWING * e;   // dir −1 = người ở phía +z → cánh xoay về −z
    }
  }
  return { add, update, list };
}
