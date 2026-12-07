// bike-skins.js — vỏ Blender (.glb Draco) cho 20 xe đạp. bikes.js vẫn dựng "khung xương" (bánh quay, tay lái xoay,
// đùi đĩa, chân chống, mốc yên/ghi đông cho ride-pose.js + vật lý player.js); file này chỉ THAY HÌNH bằng mô hình Blender.
//
// Quy ước file /assets/models/bikes/NN.glb (NN = 00…19, đúng chỉ số trong BIKES):
//   • đơn vị mét, Y lên, đầu xe hướng +Z (y như hệ toạ độ group của makeBike); gốc = mặt đất dưới tâm xe.
//   • tên node gốc (con trực tiếp của scene): frame · steer · wheel0 · wheel1 · wheel2 · crank · stand · lod1 (tuỳ chọn).
//     Mọi node đặt trong HỆ XE (đỉnh lưới ở đúng toạ độ xe), KHÔNG dời về gốc riêng — file này tự đổi sang hệ nhóm của bikes.js.
//     wheel0 = bánh trước (xích lô/velomobile: wheel0 trái +x… theo đúng thứ tự addWheel trong bikes.js), stand = chân chống ĐÃ DỰNG.
//   • thiếu node nào → phần đó giữ hình dựng bằng code. Mốc chuẩn mỗi xe: tools/bike-anchors.mjs (xuất JSON + OBJ tham chiếu).
import * as THREE from 'three';
import { loadModel } from './models.js';
import { addOutline } from './style.js';
import { getAssetManifest } from './asset-manifest.js';

const N = 20, PARTS = ['frame', 'steer', 'wheel0', 'wheel1', 'wheel2', 'crank', 'stand'];
const skins = new Map();      // id → scene gốc đã nạp (null = không có file)
const waiting = new Map();    // id → Set<bike> tạo ra trước khi vỏ nạp xong
let started = false;
const pad = id => String(id).padStart(2, '0');

function preload() {
  if (started || typeof window === 'undefined' || typeof fetch !== 'function') return;
  started = true;
  getAssetManifest().then(mf => {
    const known = mf && Array.isArray(mf.bikes) ? new Set(mf.bikes) : null;
    for (let id = 0; id < N; id++) {
      if (known && !known.has(id)) {
        skins.set(id, null);
        waiting.delete(id);
        continue;
      }
      const p = known
        ? loadModel(`bikes/${pad(id)}`)
        : fetch(`/assets/models/bikes/${pad(id)}.glb`, { method: 'HEAD' }).then(r => (r.ok ? loadModel(`bikes/${pad(id)}`) : null));
      p.catch(() => null).then(m => {
        skins.set(id, m || null);
        const set = waiting.get(id); waiting.delete(id);
        if (m && set) for (const b of set) apply(b, id);
      });
    }
  });
}

// ma trận nhóm code (trong hệ xe) ở tư thế nghỉ: chân chống tính ở tư thế DỰNG (rotation 0) cho khớp node stand
function restMatrix(obj, unfoldStand) {
  const q = unfoldStand ? new THREE.Quaternion() : obj.quaternion;
  return new THREE.Matrix4().compose(obj.position, q, obj.scale);
}

const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
// ẩn hình code nhưng giữ nhóm (bánh xe code là 1 Mesh gốc chứa luôn vỏ mới → chỉ đổi vật liệu, không tắt visible)
function hideCode(root, skip) {
  if (root.isMesh) { root.material = HIDDEN; root.castShadow = false; for (const c of root.children) if (c.userData.outline) c.visible = false; return; }
  for (const o of root.children) if (o.isMesh && !skip.has(o)) o.visible = false;
}

function apply(b, id) {
  const src = skins.get(id); if (!src || b.skinned) return;
  const g = b.group, nodes = {};
  for (const c of src.children) if (PARTS.includes(c.name) || c.name === 'lod1') nodes[c.name] = c;
  const host = {
    frame: [g, null], steer: [b.ride.steer, b.ride.steer], crank: [b.crank, b.crank], stand: [b.stand, b.stand],
    wheel0: [b.wheels[0]?.m, b.wheels[0]?.m], wheel1: [b.wheels[1]?.m, b.wheels[1]?.m], wheel2: [b.wheels[2]?.m, b.wheels[2]?.m],
  };
  for (const name of PARTS) {
    const node = nodes[name], [parent, codeGroup] = host[name];
    if (!node || !parent) continue;
    const part = node.clone(true);
    part.updateMatrix();
    if (codeGroup) {   // đổi từ hệ xe sang hệ nhóm code (bánh/lái/đùi đĩa/chân chống)
      const inv = restMatrix(codeGroup, name === 'stand').invert();
      part.matrix.premultiply(inv); part.matrix.decompose(part.position, part.quaternion, part.scale);
      hideCode(codeGroup, new Set());
    } else hideCode(g, new Set(b.wheels.map(w => w.m)));   // frame: ẩn lưới khung code (con trực tiếp của group, trừ bánh)
    part.name = 'skin-' + name;
    part.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    addOutline(part);
    parent.add(part);
  }
  b.skinned = true;
  b.skin = { id, parts: Object.keys(nodes) };
  g.userData.skinned = true;
}

// gọi ở cuối makeBike: có vỏ thì mặc ngay, chưa nạp xong thì mặc khi nạp xong
export function skinBike(b, id) {
  preload();
  if (skins.has(id)) { if (skins.get(id)) apply(b, id); return b; }
  if (!started) return b;   // Node / kiểm thử không trình duyệt
  if (!waiting.has(id)) waiting.set(id, new Set());
  waiting.get(id).add(b);
  return b;
}

// kiểm thử trình duyệt: await window.__bikeSkins() → { '06': ['frame','steer',…], … } các xe đã có vỏ
if (typeof window !== 'undefined') window.__bikeSkins = async () => {
  preload();
  for (let t = 0; t < 200 && skins.size < N; t++) await new Promise(r => setTimeout(r, 50));
  const out = {}; for (const [id, m] of skins) if (m) out[pad(id)] = m.children.map(c => c.name); return out;
};

// kiểm thử Node (tools/bike-skin-test.mjs): gắn vỏ giả không cần nạp file
export function __setSkin(id, scene) { skins.set(id, scene); }
