// vrm/vrm-emotes.js — 6 hoạt ảnh biểu cảm soạn thẳng trên xương chuẩn hoá VRM (không cần file ngoài, 0 byte tải thêm):
//   Wave (vẫy tay) · Joy_Jump (nhảy vui) · Read (đọc sách) · Cast (vung đũa) · Celebrate (ăn mừng) · Bow (cúi chào).
// (Ngồi ghế dùng Sit_Chair dựng từ KayKit ở people-model.js.) Bộ Quaternius UAL (CC0) chưa tải được trong môi trường build —
// thêm sau bằng vrm-anim.js nếu cần; tên clip giữ nguyên để code gọi không đổi.
// Quy ước soạn: hệ VRM 1.0 (mặt nhìn +Z, tay trái +X); VRM 0.x đảo dấu x, z của quaternion (như vrm-anim.js).
// Xương chuẩn hoá nghỉ = T-pose đơn vị → xoay cục bộ tính theo trục thế giới của T-pose. Nhịp: Fibonacci / φ.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { markShared } from '../free.js';

const PHI = 1.618033988749895, D2R = Math.PI / 180;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const qa = (ax, deg) => new THREE.Quaternion().setFromAxisAngle(ax, deg * D2R);
// xoay ghép theo thứ tự áp dụng: rot([Z,a],[Y,b]) = Ry(b)·Rz(a)
const rot = (...steps) => steps.reduce((q, [ax, d]) => qa(ax, d).multiply(q), new THREE.Quaternion());
// tay phải chỉ −X, tay trái +X: cùng 1 động tác thì đảo dấu góc quanh Y, Z
const arm = (side, down, fwd = 0, twist = 0) => { const s = side === 'r' ? 1 : -1; return rot([X, twist], [Z, s * down], [Y, s * fwd]); };
const elbow = (side, bend, up = 0) => { const s = side === 'r' ? 1 : -1; return rot([Y, s * bend], [Z, -s * up]); };   // gập cẳng tay ra trước (+ nâng lên)
const smooth = t => t * t * (3 - 2 * t);

// Mỗi clip: dur, loop, keys(t∈[0,1]) → { bone: quat (tuyệt đối) | ['+', quat] (cộng lên dáng nghỉ) , hipsY: m }
const EMOTES = {
  Wave: { dur: 1.618 * 1.3, n: 21, keys: t => {
    const up = smooth(Math.min(1, t * 5)) * smooth(Math.min(1, (1 - t) * 5)), sw = Math.sin(t * Math.PI * 2 * 3) * up;
    return { rightUpperArm: arm('r', 72 - 118 * up, 13 * up), rightLowerArm: elbow('r', 8 * up, 30 * up + 26 * sw), rightHand: rot([Z, -8 * sw]),
      leftUpperArm: arm('l', 72), leftLowerArm: elbow('l', 8), head: ['+', rot([Z, 6 * up], [X, -3 * up])], spine: ['+', rot([Z, -3 * up])] };
  } },
  Joy_Jump: { dur: 1.618, n: 34, keys: t => {
    // 2 cú bật: ngồi thụp (−) → bay (+) → tiếp đất; tay vung lên khi bay
    const ph = (t * 2) % 1, air = ph > 0.2 && ph < 0.75 ? Math.sin((ph - 0.2) / 0.55 * Math.PI) : 0, crouch = ph <= 0.2 ? Math.sin(ph / 0.2 * Math.PI) : ph >= 0.75 ? Math.sin((ph - 0.75) / 0.25 * Math.PI) * 0.6 : 0;
    const a = air;
    return { hipsY: 0.21 * a - 0.08 * crouch,
      rightUpperArm: arm('r', 70 - 125 * a, 13 * a), leftUpperArm: arm('l', 70 - 125 * a, 13 * a), rightLowerArm: elbow('r', 21 * a, 13 * a), leftLowerArm: elbow('l', 21 * a, 13 * a),
      leftUpperLeg: rot([X, -34 * crouch - 21 * a]), rightUpperLeg: rot([X, -34 * crouch - 21 * a]), leftLowerLeg: rot([X, 55 * crouch + 34 * a]), rightLowerLeg: rot([X, 55 * crouch + 34 * a]),
      leftFoot: rot([X, -21 * crouch + 13 * a]), rightFoot: rot([X, -21 * crouch + 13 * a]), spine: ['+', rot([X, 13 * crouch - 5 * a])], head: ['+', rot([X, -8 * a])] };
  } },
  Read: { dur: 1.618 * 5, n: 13, loop: true, keys: t => {
    // 2 tay đỡ sách trước ngực, cúi đầu đọc; giữa chu kỳ lật trang (tay phải đưa sang)
    const flip = Math.max(0, Math.sin((t - 0.55) / 0.2 * Math.PI)) * (t > 0.55 && t < 0.75 ? 1 : 0), br = Math.sin(t * Math.PI * 2) * 2;
    return { leftUpperArm: arm('l', 68, 21), leftLowerArm: elbow('l', 89, 21), leftHand: rot([X, -13]),
      rightUpperArm: arm('r', 68, 21 + 8 * flip), rightLowerArm: elbow('r', 89 + 13 * flip, 21), rightHand: rot([X, -13], [Y, 21 * flip]),
      head: ['+', rot([X, 21 + br * 0.5], [Y, -8 * flip])], neck: ['+', rot([X, 5])], spine: ['+', rot([X, 3 + br * 0.3])] };
  } },
  Cast: { dur: 1.618 * 0.8, n: 21, keys: t => {
    // giơ đũa ra sau đầu → vung mạnh về trước → giữ, thu về
    const w = t < 0.38 ? smooth(t / 0.38) : 1, s = t < 0.38 ? 0 : t < 0.55 ? smooth((t - 0.38) / 0.17) : 1, back = t > 0.8 ? smooth((t - 0.8) / 0.2) : 0;
    const k = 1 - back;
    return { rightUpperArm: arm('r', (72 - 140 * w + 68 * s) * k + 72 * back, (-21 * w + 105 * s) * k), rightLowerArm: elbow('r', (34 * w - 34 * s) * k + 8 * back, (55 * w - 55 * s) * k), rightHand: rot([X, (-21 * w + 34 * s) * k]),
      leftUpperArm: arm('l', 72 - 13 * s * k, 13 * s * k), leftLowerArm: elbow('l', 21 * s * k + 8),
      spine: ['+', rot([Y, (13 * w - 21 * s) * k], [X, 8 * s * k])], head: ['+', rot([Y, (-8 * w + 13 * s) * k])] };
  } },
  Celebrate: { dur: 1.618 * 1.618, n: 34, keys: t => {
    // 2 tay giơ chữ V, đấm lên xen kẽ + nhún 3 nhịp
    const up = smooth(Math.min(1, t * 6)) * smooth(Math.min(1, (1 - t) * 6)), pl = Math.max(0, Math.sin(t * Math.PI * 6)), pr = Math.max(0, Math.sin(t * Math.PI * 6 + Math.PI)), hop = Math.abs(Math.sin(t * Math.PI * 3)) * up;
    return { hipsY: 0.08 * hop - 0.03 * up,
      rightUpperArm: arm('r', 72 - up * (125 + 21 * pr), 8 * up), leftUpperArm: arm('l', 72 - up * (125 + 21 * pl), 8 * up),
      rightLowerArm: elbow('r', 21 * up, up * (34 - 34 * pr)), leftLowerArm: elbow('l', 21 * up, up * (34 - 34 * pl)),
      leftLowerLeg: rot([X, 21 * (1 - hop) * up]), rightLowerLeg: rot([X, 21 * (1 - hop) * up]), leftUpperLeg: rot([X, -13 * (1 - hop) * up]), rightUpperLeg: rot([X, -13 * (1 - hop) * up]),
      head: ['+', rot([X, -13 * up], [Z, 5 * (pl - pr)])], spine: ['+', rot([X, -5 * up])] };
  } },
  Bow: { dur: 1.618, n: 13, keys: t => {
    const b = Math.sin(Math.min(1, t * 1.2) * Math.PI);
    return { spine: ['+', rot([X, 21 * b])], chest: ['+', rot([X, 13 * b])], head: ['+', rot([X, 13 * b])],
      rightUpperArm: arm('r', 75, 8 * b), leftUpperArm: arm('l', 75, 8 * b), rightLowerArm: elbow('r', 21 * b), leftLowerArm: elbow('l', 21 * b) };
  } },
};
export const EMOTE_NAMES = Object.keys(EMOTES);

// Dựng clip cho 1 VRM. idle: clip Idle đã chuyển (vrm-anim.js) → lấy dáng khung đầu làm nền cho các xương không soạn.
export function emoteClips(vrm, idle) {
  const H = vrm.humanoid, v0 = vrm.meta.metaVersion === '0', hips = H.getNormalizedBoneNode('hips');
  const base = new Map();   // tên node → giá trị khung 0 của Idle
  for (const t of idle.tracks) base.set(t.name, Array.from(t.values.subarray(0, t.getValueSize())));
  const fix = q => { if (v0) { q.x = -q.x; q.z = -q.z; } return q; };
  const out = [];
  for (const [name, E] of Object.entries(EMOTES)) {
    const n = E.n, times = new Float32Array(n), vals = new Map(), hy = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1); times[i] = t * E.dur; const K = E.keys(t);
      for (const [bone, v] of Object.entries(K)) {
        if (bone === 'hipsY') { hy.push(v); continue; }
        const node = H.getNormalizedBoneNode(bone); if (!node) continue;
        let q;
        if (Array.isArray(v)) { const b0 = base.get(node.name + '.quaternion'); q = fix(v[1].clone()).multiply(b0 ? new THREE.Quaternion().fromArray(b0) : new THREE.Quaternion()); }   // cộng lên dáng nghỉ
        else q = fix(v.clone());
        if (!vals.has(node.name)) vals.set(node.name, new Float32Array(n * 4));
        q.toArray(vals.get(node.name), i * 4);
      }
    }
    const tracks = [];
    // xương không soạn: giữ dáng khung 0 của Idle (2 khoá) → không bị "đứng cứng T-pose"
    for (const [tn, v] of base) { const nn = tn.split('.')[0]; if (tn.endsWith('.quaternion') && !vals.has(nn)) tracks.push(new THREE.QuaternionKeyframeTrack(tn, [0, E.dur], [...v, ...v])); }
    for (const [nn, v] of vals) tracks.push(new THREE.QuaternionKeyframeTrack(nn + '.quaternion', times, v));
    const hp = base.get(hips.name + '.position') || [hips.position.x, hips.position.y, hips.position.z];
    if (hy.length) { const pv = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pv[i * 3] = hp[0]; pv[i * 3 + 1] = hp[1] + hy[i]; pv[i * 3 + 2] = hp[2]; } tracks.push(new THREE.VectorKeyframeTrack(hips.name + '.position', times, pv)); }
    else tracks.push(new THREE.VectorKeyframeTrack(hips.name + '.position', [0, E.dur], [...hp, ...hp]));
    const c = new THREE.AnimationClip(name, E.dur, tracks); c.userData = { loop: !!E.loop }; out.push(c);
  }
  return out;
}

// Quyển sách nhỏ (đọc sách): 2 khối, 1 vật liệu dùng chung — chỉ hiện khi đang đọc
let bookGeo = null, bookMat = null;
export function makeBook() {
  if (!bookGeo) {
    const cover = new THREE.BoxGeometry(0.21 * PHI, 0.01, 0.21), pages = new THREE.BoxGeometry(0.21 * PHI - 0.02, 0.018, 0.2).translate(0, 0.012, 0);   // sách mở: rộng φ × cao
    const col = (g, c) => { const a = new Float32Array(g.attributes.position.count * 3); const k = new THREE.Color(c); for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    bookGeo = mergeGeometries([col(cover, '#7a3b2a'), col(pages, '#f6efdc')]); bookGeo.userData.shared = true;   // 1 lần vẽ
    bookMat = new THREE.MeshLambertMaterial({ vertexColors: true }); bookMat.userData.shared = true; markShared(bookMat);
  }
  const m = new THREE.Mesh(bookGeo, bookMat); m.name = 'vrm-book'; m.userData.shared = true; m.visible = false; m.frustumCulled = false; return m;
}
