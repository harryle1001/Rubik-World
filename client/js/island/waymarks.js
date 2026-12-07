// waymarks.js — BIỂN CHỈ ĐƯỜNG + CỘT MỐC dùng chung cả thế giới (docs/world-standard.md §4).
// Một kiểu duy nhất: cột gỗ sẫm (woodD) cao 2,6 m, mũ đồng (brass), các tấm mũi tên gỗ (wood) quay đúng hướng tới khu.
// Cả đảo chỉ 1 draw call (gộp 1 lưới, không đổ bóng), không texture. Chữ hiện bằng thẻ HUD khi đứng gần (≤ 8 m):
// "⬆️ 🛫 Sân bay Cánh Diều · 89 m" — mũi tên theo hướng camera, đọc rõ trên điện thoại.
// Vị trí đặt: mọi ngã rẽ của mạng đường (đường vòng × 8 tia, cuối tia), đầu cầu, bến phà/thuyền, ga tàu, cổng khu (sign()).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, matV, MOD } from './standard.js';

const POST_H = 2.6, R = 8;
const ARROWS = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];

function paint(g, col) { const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function postGeo() {
  const parts = [
    paint(new THREE.BoxGeometry(0.34, 0.15, 0.34).translate(0, 0.075, 0), PAL.stoneWarm.hex),            // đế đá
    paint(new THREE.BoxGeometry(0.14, POST_H, 0.14).translate(0, POST_H / 2, 0), PAL.woodD.hex),          // thân
    paint(new THREE.ConeGeometry(0.13, 0.21, 4).rotateY(Math.PI / 4).translate(0, POST_H + 0.1, 0), PAL.brass.hex),   // mũ đồng
  ];
  return mergeGeometries(parts.map(g => g.toNonIndexed()));
}
function boardGeo() {   // tấm mũi tên dài 0,89 m (Fibonacci), cao 0,21 m, đầu nhọn — gốc ở tim cột, hướng +x
  const s = new THREE.Shape(); const L = 0.89, h = 0.105, t = 0.21;
  s.moveTo(0.06, -h); s.lineTo(L - t, -h); s.lineTo(L, 0); s.lineTo(L - t, h); s.lineTo(0.06, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02);
  return paint(g.toNonIndexed(), PAL.wood.hex);
}

export function createWaymarks(ctx) {
  const { scene, terrain } = ctx, signs = [], places = new Map();
  const ground = (x, z) => Math.max(terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 999) : -99);
  let dirty = true;

  /** khai báo 1 điểm đến: id, tên, biểu tượng, toạ độ */
  function place(id, n, ic, x, z) { places.set(id, { id, n, ic, x, z }); dirty = true; }
  /** cắm biển ở (x, z), chỉ tới các điểm đến (id) — tối đa 4 tấm */
  function sign(x, z, to) { signs.push({ x, z, to: to.slice(0, 4) }); dirty = true; }

  // gộp cột + tấm của MỌI biển vào 1 lưới (toạ độ thế giới) → 1 draw call cả đảo, không đổ bóng (ngân sách điện thoại)
  const PG = postGeo(), BG = boardGeo();
  let mesh = null;
  function build() {
    dirty = false;
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); }
    const live = signs.filter(s => s.to.some(id => places.has(id))), parts = [], o = new THREE.Object3D();
    for (const s of live) {
      s.y = ground(s.x, s.z); o.position.set(s.x, s.y, s.z); o.rotation.set(0, 0, 0); o.updateMatrix(); parts.push(PG.clone().applyMatrix4(o.matrix));
      s.to.filter(id => places.has(id)).forEach((id, k) => { const P = places.get(id); o.position.set(s.x, s.y + POST_H - 0.34 - k * 0.3, s.z); o.rotation.set(0, -Math.atan2(P.z - s.z, P.x - s.x), 0); o.updateMatrix(); parts.push(BG.clone().applyMatrix4(o.matrix)); });
    }
    for (const g of ctx.unifyGeoms || []) parts.push(g.index ? g.toNonIndexed() : g.clone());   // cầu bộ hành + bậc đá (links.js)
    if (!parts.length) return;
    for (const g of parts) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);   // cùng bộ thuộc tính để gộp
    mesh = new THREE.Mesh(mergeGeometries(parts), matV()); mesh.name = 'waymarks'; mesh.castShadow = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
    parts.forEach(g => g.dispose()); scene.add(mesh); ctx.waymarkList = live;
  }

  // ---------- thẻ HUD ----------
  const css = document.createElement('style');
  css.textContent = `#wmk{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 232px);z-index:24;background:#fff3d6ee;color:#4a3218;border:2px solid #7a5a2e;border-radius:13px;padding:6px 13px;font:800 14px/1.5 system-ui;box-shadow:0 3px 0 #7a5a2e;pointer-events:none;white-space:nowrap;max-width:calc(100vw - 84px);overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}#wmk b{font-size:12px;color:#7a5a2e;display:block;text-align:center}
@media (pointer:coarse) and (max-height:750px) and (orientation:portrait){#wmk{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 215px)}}
@media (max-height:500px) and (orientation:landscape){#wmk{left:max(12px,env(safe-area-inset-left));top:calc(max(8px,env(safe-area-inset-top)) + 84px);bottom:auto;max-width:min(320px,36vw)}}
@media (pointer:fine){#wmk{left:50%;transform:translateX(-50%);top:auto;bottom:calc(max(13px,env(safe-area-inset-bottom)) + 128px);max-width:92vw}}
body.rs-modal #wmk,body.st-cut #wmk,body.hudOpen #wmk,body.mg-on #wmk{display:none}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'wmk'; el.hidden = true; document.body.appendChild(el);
  let near = null, tick = 0, lastHtml = '';
  function update(dt) {
    if (dirty) build();
    if ((tick -= dt) > 0) return; tick = 0.2;
    const p = ctx.player.pos; near = null; let bd = R;
    for (const s of ctx.waymarkList || []) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd && Math.abs(p.y - s.y) < 4) { bd = d; near = s; } }
    if (!near || ctx.mapOpen || ctx.mgActive) { el.hidden = true; return; }
    const yaw = ctx.player.cam ? ctx.player.cam.yaw : 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw);   // hướng nhìn camera
    const rows = near.to.filter(id => places.has(id)).map(id => { const P = places.get(id), dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
      const a = Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz), k = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
      return `${ARROWS[k]} ${P.ic} ${P.n} · ${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'}`; });
    const html = '<b>🪧 Biển chỉ đường</b>' + rows.join('<br>');
    if (html !== lastHtml) { el.innerHTML = html; lastHtml = html; } el.hidden = false;
  }
  return { place, sign, update, places, signs, touch: () => { dirty = true; }, get near() { return near; } };
}
export { MOD };
