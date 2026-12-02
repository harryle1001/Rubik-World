// traverse/pose.js — Chỉnh xương thủ công SAU anim.update (leo, trèo thang, bơi sải, ngồi xổm, trượt) — dùng chung hệ hoạt ảnh characters.js.
// Góc tính theo khung NHÂN VẬT (x = sang trái/phải, z = phía trước): quay quanh trục X âm = vung tay/chân ra trước.
// Trộn theo w (0..1) → vào/ra tư thế mượt, không giật. Không cấp phát mỗi khung.
import * as THREE from 'three';

const _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _ax = new THREE.Vector3(), _qm = new THREE.Quaternion();
const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const cache = new WeakMap();
export function bones(hero) {
  let b = cache.get(hero); if (b) return b;
  const m = hero.model, H = hero.isVrm && hero.vrm && hero.vrm.humanoid;
  // VRM (anime): xương thật được chép lại từ xương chuẩn hoá mỗi lần anim.update → chỉnh sau đó không cộng dồn
  const g = H ? (n => H.getRawBoneNode({ hips: 'hips', spine: 'spine', chest: 'chest', 'upperarm.l': 'leftUpperArm', 'upperarm.r': 'rightUpperArm', 'lowerarm.l': 'leftLowerArm', 'lowerarm.r': 'rightLowerArm',
    'upperleg.l': 'leftUpperLeg', 'upperleg.r': 'rightUpperLeg', 'lowerleg.l': 'leftLowerLeg', 'lowerleg.r': 'rightLowerLeg' }[n]) || null) : (n => m.getObjectByName(n) || m.getObjectByName(n.replace('.', '')) || null);   // three.js bỏ dấu '.' trong tên xương glTF
  b = { hips: g('hips'), spine: g('spine'), chest: g('chest'), armL: g('upperarm.l'), armR: g('upperarm.r'), foreL: g('lowerarm.l'), foreR: g('lowerarm.r'),
    legL: g('upperleg.l'), legR: g('upperleg.r'), shinL: g('lowerleg.l'), shinR: g('lowerleg.r') };
  b.ok = !!(b.armL && b.legL && b.hips); cache.set(hero, b); return b;
}
// quay xương quanh trục (khung nhân vật) góc a — cộng thêm vào tư thế animation hiện tại
export function turn(hero, bone, axis, a) {
  if (!bone || !bone.parent || Math.abs(a) < 1e-4) return;
  hero.model.getWorldQuaternion(_qm); _ax.copy(AX[axis]).applyQuaternion(_qm);
  bone.parent.getWorldQuaternion(_qp); _q.setFromAxisAngle(_ax, a); _qi.copy(_qp).invert();
  bone.quaternion.premultiply(_qi.multiply(_q).multiply(_qp));
}
// tư thế dựng sẵn: { armL, armR, foreL, foreR, legL, legR, shinL, shinR, spine, armOutL, armOutR } (rad, quanh X; armOut quanh Z) × w
export function apply(hero, P, w = 1) {
  const B = bones(hero); if (!B.ok || w <= 0.001) return;
  const k = v => (v || 0) * w;
  turn(hero, B.spine, 'x', k(P.spine));
  turn(hero, B.armL, 'x', k(P.armL)); turn(hero, B.armR, 'x', k(P.armR));
  turn(hero, B.armL, 'z', k(P.armOutL)); turn(hero, B.armR, 'z', -k(P.armOutR));
  turn(hero, B.foreL, 'x', k(P.foreL)); turn(hero, B.foreR, 'x', k(P.foreR));
  turn(hero, B.legL, 'x', k(P.legL)); turn(hero, B.legR, 'x', k(P.legR));
  turn(hero, B.shinL, 'x', k(P.shinL)); turn(hero, B.shinR, 'x', k(P.shinR));
}
