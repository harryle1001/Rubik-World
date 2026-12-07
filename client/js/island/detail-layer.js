// detail-layer.js — Lớp chi tiết đợt 2 (docs/nang-cap-do-hoa-dot2.md, "Ngân sách theo mức chất lượng").
// Mỗi khu đặt mọi chi tiết THÊM của đợt 2 vào một Group riêng: name = '<khu>-detail', userData.detail = true.
//  · Máy tính, mức 0–1 (Cao): luôn hiện, không giới hạn lần vẽ.
//  · Điện thoại mức 0–1 (Vừa): chỉ hiện khi người chơi cách MÉP khu ≤ φ⁵·φ⁴ ≈ 68 m (vào trong φ⁵ ≈ 11 m quanh tâm thì chắc chắn hiện);
//    có trễ φ (hiện ở 68 m, ẩn ở 68·φ^0.5 ≈ 86 m) để không nhấp nháy khi đứng ở ranh.
//  · Mức ≥ 2 (Thấp, hoặc tự hạ chất lượng vì FPS < 40): tắt hẳn.
// Chỉ đụng .visible của chính group chi tiết (không file nào khác điều khiển nó). Quét cảnh tìm group mới mỗi 3 s; xét khoảng cách
// xoay vòng, mỗi khung 1/8 danh sách. Không tạo object trong vòng lặp.
import * as THREE from 'three';
import { PHI } from './layout.js';
import { CFG } from './config.js';

const NEAR = PHI ** 5, SHOW = CFG.isMobile ? 34 : 42, HIDE = SHOW * Math.sqrt(PHI), SCAN = 3;
const _s = new THREE.Sphere(), _b = new THREE.Box3();

export function createDetailLayer(ctx) {
  const list = [], seen = new WeakSet();
  let tScan = 1.5, cur = 0;
  // 0 = luôn hiện · 1 = theo khoảng cách (kể cả máy tính để tránh vẽ chi tiết khu xa) · 2 = tắt
  const mode = () => { const L = ctx.qualityLevel || 0; return L >= 2 ? 2 : 1; };
  const inScene = o => { while (o) { if (o === ctx.scene) return true; o = o.parent; } return false; };
  function fit(e) {
    e.g.updateWorldMatrix(true, true); _b.setFromObject(e.g);
    if (!_b.isEmpty()) { _b.getBoundingSphere(_s); e.c.copy(_s.center); e.r = _s.radius; }
    e.ch = e.g.children.length;
  }
  const setVis = e => {
    if (e.warming) { e.g.visible = false; return; }
    const m = mode(), P = ctx.player && ctx.player.pos;
    if (m === 2) e.g.visible = false;
    else if (m === 1 && P) { const d = P.distanceTo(e.c); e.g.visible = d <= NEAR || d - e.r <= SHOW; }   // tránh loé 1–7 khung khi khu xa vừa tải
    else e.g.visible = true;
  };
  // tâm + bán kính của group tính lúc đăng ký (và khi số con đổi, vd bonus.js gắn thêm); group trống → bán kính 0
  function add(g) {
    if (seen.has(g)) return; seen.add(g);
    g.traverse(o => { if (o.isMesh && o.castShadow) o.castShadow = false; });
    const e = { g, c: new THREE.Vector3(), r: 0, ch: 0, warming: !!ctx.prewarm };
    fit(e); list.push(e);
    if (e.warming) {
      g.visible = false;
      ctx.prewarm(g).then(() => { e.warming = false; if (inScene(g)) setVis(e); });
    } else setVis(e);
  }
  const pending = [];
  function scan() {
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      if (!inScene(e.g)) { seen.delete(e.g); list[i] = list[list.length - 1]; list.pop(); continue; }   // khu đã dỡ (kể cả khi cha bị gỡ khỏi scene)
      if (e.ch !== e.g.children.length) fit(e);
    }
    ctx.scene.traverse(o => { if (o.userData && o.userData.detail && !seen.has(o)) pending.push(o); });
  }
  function update(dt) {
    if (pending.length) { const o = pending.shift(); if (o && inScene(o) && !seen.has(o)) add(o); }
    if ((tScan -= dt) <= 0) { tScan = SCAN; scan(); }
    const m = mode(), n = list.length; if (!n) return;
    if (m !== 1) { const v = m === 0; for (const e of list) if (!e.warming && e.g.visible !== v) e.g.visible = v; return; }   // cả group mới quét được
    const P = ctx.player && ctx.player.pos; if (!P) return;
    const k = Math.max(1, Math.ceil(n / 8));
    for (let j = 0; j < k; j++) {
      const e = list[cur = (cur + 1) % n];
      if (e.warming) continue;
      const d = P.distanceTo(e.c), edge = d - e.r;
      e.g.visible = d <= NEAR || edge <= (e.g.visible ? HIDE : SHOW);
    }
  }
  return { update, add, list };
}
