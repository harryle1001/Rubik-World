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

const NEAR = PHI ** 5, SHOW = 68, HIDE = 68 * Math.sqrt(PHI), SCAN = 3;
const _s = new THREE.Sphere(), _b = new THREE.Box3();

export function createDetailLayer(ctx) {
  const list = [], seen = new WeakSet();
  let tScan = 1.5, cur = 0;
  // tâm + bán kính của group tính một lần lúc đăng ký (group tĩnh); group trống → bán kính 0
  function add(g) {
    if (seen.has(g)) return; seen.add(g);
    g.updateWorldMatrix(true, true); _b.setFromObject(g);
    const e = { g, c: new THREE.Vector3(), r: 0 };
    if (!_b.isEmpty()) { _b.getBoundingSphere(_s); e.c.copy(_s.center); e.r = _s.radius; }
    list.push(e);
  }
  const inScene = o => { while (o.parent) o = o.parent; return o === ctx.scene; };
  function scan() {
    for (let i = list.length - 1; i >= 0; i--) if (!inScene(list[i].g)) { seen.delete(list[i].g); list[i] = list[list.length - 1]; list.pop(); }   // khu đã dỡ (cha bị gỡ khỏi scene)
    ctx.scene.traverse(o => { if (o.userData && o.userData.detail) add(o); });
  }
  // 0 = luôn hiện · 1 = theo khoảng cách · 2 = tắt
  const mode = () => { const L = ctx.qualityLevel || 0; return L >= 2 ? 2 : CFG.isMobile ? 1 : 0; };
  function update(dt) {
    if ((tScan -= dt) <= 0) { tScan = SCAN; scan(); }
    const m = mode(), n = list.length; if (!n) return;
    if (m !== 1) { const v = m === 0; for (const e of list) if (e.g.visible !== v) e.g.visible = v; return; }   // cả group mới quét được
    const P = ctx.player && ctx.player.pos; if (!P) return;
    const k = Math.max(1, Math.ceil(n / 8));
    for (let j = 0; j < k; j++) {
      const e = list[cur = (cur + 1) % n], d = P.distanceTo(e.c), edge = d - e.r;
      e.g.visible = d <= NEAR || edge <= (e.g.visible ? HIDE : SHOW);
    }
  }
  return { update, add, list };
}
