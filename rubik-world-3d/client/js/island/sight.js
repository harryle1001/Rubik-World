// sight.js — 🔍 MẮT TRI THỨC: câu hỏi thành CÔNG CỤ để chơi (docs/gd-audit-loop.md §5.5, skill edu-games §1 "kiến thức là công cụ").
// Mỗi câu ĐÚNG ở bất kỳ đâu (learn.js phát 'learn:answer') → 21 s em "nhìn thấu": nhặt giọt màu cốt truyện, pha lê nhiệm vụ ngày,
// đồng vàng/đồ rải trên đảo từ xa ×φ³ (≈ 4,2 lần bán kính). Phản hồi NGAY TRONG THẾ GIỚI: vòng sáng 7 màu Rubik quay quanh chân em,
// mờ dần khi sắp hết. Câu sai: không mất gì (thẻ đã giải thích + hẹn hỏi lại) — sai không bị phạt, đúng thì chơi nhanh hơn.
// API: ctx.sightR(r) → bán kính nhặt (đã nhân khi đang bật) · ctx.sightOn() → bool. Đồ hoạ: 1 draw call (vòng, chỉ hiện khi bật).
import * as THREE from 'three';
import { PHI } from './layout.js';

const DUR = 21, K = PHI ** 3;

export function createSight(ctx) {
  let left = 0, told = false;
  const geo = new THREE.TorusGeometry(K * 0.55, 0.089, 6, 55); geo.rotateX(Math.PI / 2);
  const col = []; const C = ['#ff5a4e', '#ffa23a', '#ffd23f', '#4cd964', '#3aa0ff', '#a78bfa', '#ffffff'].map(h => new THREE.Color(h));
  const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getZ(i), pos.getX(i)); const c = C[Math.floor(((a / (Math.PI * 2)) + 1) * 7) % 7]; col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
  const ring = new THREE.Mesh(geo, mat); ring.visible = false; ring.frustumCulled = false; ring.renderOrder = 3; ring.userData.noCollide = true; ctx.scene.add(ring);
  addEventListener('learn:answer', e => {
    if (!e.detail || !e.detail.ok) return;
    const was = left > 0; left = DUR;
    if (!was) ctx.toast(`🔍 <b>Mắt Tri Thức</b> ${DUR} s: trả lời đúng nên em nhặt được đồ từ xa!${told ? '' : '<br><small>Mỗi câu đúng lại bật thêm 21 giây.</small>'}`, 3400);
    told = true;
  });
  ctx.sightOn = () => left > 0;
  ctx.sightR = r => left > 0 ? r * K : r;
  function update(dt) {
    if (left <= 0) { if (ring.visible) ring.visible = false; return; }
    left -= dt; const p = ctx.player.pos;
    ring.visible = !ctx.player.frozen; ring.position.set(p.x, p.y + 0.08, p.z); ring.rotation.y += dt * PHI;
    mat.opacity = 0.9 * Math.min(1, left / 3) * (0.8 + 0.2 * Math.sin(left * 2 * Math.PI / PHI));
  }
  return ctx.sight = { update, get left() { return left; } };
}
