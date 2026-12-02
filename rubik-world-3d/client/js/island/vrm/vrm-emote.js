// vrm/vrm-emote.js — Bộ hoạt ảnh cử chỉ cho nhân vật VRM (người chơi + bạn online):
//  1) Quaternius "Universal Animation Library" 1 & 2 (CC0) → models/ual-emotes.glb (tools/ual-strip.mjs), retarget như vrm-anim.js:
//     q_vrm = R_cha(nghỉ, thế giới) · q_local · R_xương(nghỉ, thế giới)⁻¹ (tư thế nghỉ UAL = T-pose, mặt +Z giống VRM 1.0).
//  2) Cử chỉ thiếu trong thư viện (vẫy tay, cúi chào, vỗ tay, chỉ tay…) dựng bằng khung hình xoay xương chuẩn hoá VRM.
// Hệ trục khi viết tư thế (VRM 1.0): +Y lên, +Z trước mặt, +X bên TRÁI nhân vật; VRM 0.x đảo dấu x, z như vrm-anim.js.
// Xương không nêu trong khung hình = khung 0 của Idle (KayKit) → chuyển mượt từ/về đứng yên.
import * as THREE from 'three';
import { loadAnimated } from '../models.js';

const UMAP = { pelvis: 'hips', spine_01: 'spine', spine_02: 'chest', spine_03: 'upperChest', neck_01: 'neck', Head: 'head',
  clavicle_l: 'leftShoulder', upperarm_l: 'leftUpperArm', lowerarm_l: 'leftLowerArm', hand_l: 'leftHand',
  clavicle_r: 'rightShoulder', upperarm_r: 'rightUpperArm', lowerarm_r: 'rightLowerArm', hand_r: 'rightHand',
  thigh_l: 'leftUpperLeg', calf_l: 'leftLowerLeg', foot_l: 'leftFoot', ball_l: 'leftToes', thigh_r: 'rightUpperLeg', calf_r: 'rightLowerLeg', foot_r: 'rightFoot', ball_r: 'rightToes' };
let srcP = null;
function source() {
  return srcP || (srcP = loadAnimated('ual-emotes').then(g => {
    if (!g) return null;
    const m = g.scene; m.updateMatrixWorld(true); const rest = {};
    for (const n of Object.keys(UMAP)) { const b = m.getObjectByName(n); if (b) rest[n] = { w: b.getWorldQuaternion(new THREE.Quaternion()), p: b.parent.getWorldQuaternion(new THREE.Quaternion()), pm: b.parent.matrixWorld.clone(), pos: b.getWorldPosition(new THREE.Vector3()) }; }
    return { clips: g.animations, rest, hipsY: rest.pelvis.pos.y };
  }));
}

const D = Math.PI / 180, _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
const qa = (ax, deg) => new THREE.Quaternion().setFromAxisAngle(ax, deg * D);
const eul = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(_e.set(x * D, y * D, z * D, 'YXZ'));
// cánh tay trên (s = 1 trái, −1 phải): xoắn quanh trục tay → hạ xuống trong mặt phẳng ngang vai (down°, âm = giơ lên) → đưa ra trước (fwd°)
const arm = (s, down, fwd = 0, twist = 0) => qa(Y, -s * fwd).multiply(qa(Z, -s * down)).multiply(qa(X, twist));
// cẳng tay: gập ra trước (bend°) · gập lên trên (up°) · xoắn
const fore = (s, bend, up = 0, twist = 0) => qa(Y, -s * bend).multiply(qa(Z, s * up)).multiply(qa(X, twist));
const BONE = { lA: 'leftUpperArm', rA: 'rightUpperArm', lF: 'leftLowerArm', rF: 'rightLowerArm', lH: 'leftHand', rH: 'rightHand', lS: 'leftShoulder', rS: 'rightShoulder',
  sp: 'spine', ch: 'chest', uc: 'upperChest', nk: 'neck', hd: 'head', lL: 'leftUpperLeg', rL: 'rightUpperLeg', lK: 'leftLowerLeg', rK: 'rightLowerLeg', lT: 'leftFoot', rT: 'rightFoot' };
// giá trị khung hình → quaternion (hệ VRM 1.0)
function poseQ(k, v) {
  if (k === 'lA' || k === 'rA') return arm(k[0] === 'l' ? 1 : -1, ...v);
  if (k === 'lF' || k === 'rF') return fore(k[0] === 'l' ? 1 : -1, ...v);
  if (k[0] === 'r' && (k === 'rH' || k === 'rS')) return eul(v[0], -(v[1] || 0), -(v[2] || 0));   // tay phải: soi gương trục X
  return eul(...v);
}
// ngón tay: 0 = duỗi thẳng, 1 = khép như lúc thường (vrm-hero.js đặt sẵn), >1 = nắm chặt hơn
const FING = { rI: ['right', 'Index'], rM: ['right', 'Middle'], rR: ['right', 'Ring'], rL: ['right', 'Little'], rT: ['right', 'Thumb'], lI: ['left', 'Index'], lM: ['left', 'Middle'], lR: ['left', 'Ring'], lL: ['left', 'Little'], lT: ['left', 'Thumb'] };

// ---------- thư viện cử chỉ dựng bằng code: { dur, keys: [[t, { xương: [..], hy: dy hông, hx, f: { ngón: mức } }], ...] } ----------
const DOWN = 72;   // tay buông (độ hạ so với ngang vai)
const rep = (n, t0, dt, a, b) => Array.from({ length: n }, (_, i) => [t0 + i * dt, i % 2 ? b : a]);
export const PROC = {
  wave: { dur: 2.6, keys: [[0, {}], [0.35, { rA: [-4, 14, 0], rF: [0, 88, 0], rH: [0, 0, 0], hd: [0, -8, -6] }],
    ...rep(6, 0.55, 0.28, { rA: [-4, 14, 0], rF: [0, 72, 0], rH: [0, 0, 16], hd: [0, -8, -6] }, { rA: [-4, 14, 0], rF: [0, 104, 0], rH: [0, 0, -16], hd: [0, -8, -6] }), [2.25, { rA: [-2, 12, 0], rF: [0, 88, 0] }], [2.6, {}]] },
  bow: { dur: 2.2, keys: [[0, {}], [0.55, { sp: [22, 0, 0], ch: [14, 0, 0], nk: [8, 0, 0], hd: [10, 0, 0], lA: [DOWN + 8, 22, 0], rA: [DOWN + 8, 22, 0], lF: [18, 0, 0], rF: [18, 0, 0] }],
    [1.35, { sp: [24, 0, 0], ch: [15, 0, 0], nk: [8, 0, 0], hd: [10, 0, 0], lA: [DOWN + 8, 24, 0], rA: [DOWN + 8, 24, 0], lF: [20, 0, 0], rF: [20, 0, 0] }], [2.2, {}]] },
  clap: { dur: 2.6, keys: [[0, {}], [0.3, { lA: [58, 52, 0], rA: [58, 52, 0], lF: [78, 0, 0], rF: [78, 0, 0], lH: [80, 0, 0], rH: [80, 0, 0] }],
    ...rep(10, 0.45, 0.19, { lA: [58, 40, 0], rA: [58, 40, 0], lF: [80, 0, 0], rF: [80, 0, 0], lH: [80, 0, 0], rH: [80, 0, 0], hy: -0.02 }, { lA: [58, 58, 0], rA: [58, 58, 0], lF: [76, 0, 0], rF: [76, 0, 0], lH: [80, 0, 0], rH: [80, 0, 0], hy: 0 }), [2.6, {}]] },
  // điệu 2 "Sóng Lúa": hai tay giơ cao lắc theo nhịp, hông lắc ngang
  dance2: { dur: 2, loop: true, keys: [0, 0.5, 1, 1.5, 2].map((t, i) => [t, i % 2
    ? { lA: [-55, 10, 0], rA: [-40, 10, 0], lF: [0, 25, 0], rF: [0, 10, 0], sp: [0, 0, 8], ch: [0, 0, 6], hd: [0, 0, -8], hx: -0.05, hy: -0.03 }
    : { lA: [-40, 10, 0], rA: [-55, 10, 0], lF: [0, 10, 0], rF: [0, 25, 0], sp: [0, 0, -8], ch: [0, 0, -6], hd: [0, 0, 8], hx: 0.05, hy: -0.03 }]).map(([t, p], i) => [t, i === 1 || i === 3 ? p : { ...p, hy: 0 }]) },
  // điệu 3 "Rubik Xoay": nhún gối, tay gập đấm nhẹ ra trước luân phiên, thân xoay
  dance3: { dur: 1.6, loop: true, keys: [0, 0.4, 0.8, 1.2, 1.6].map((t, i) => [t, {
    lA: [62, i % 2 ? 60 : 30, 0], rA: [62, i % 2 ? 30 : 60, 0], lF: [i % 2 ? 40 : 100, 0, 0], rF: [i % 2 ? 100 : 40, 0, 0], sp: [0, i % 2 ? -14 : 14, 0], hd: [0, i % 2 ? 10 : -10, 0],
    lL: [i % 2 ? -14 : -4, 0, 0], rL: [i % 2 ? -4 : -14, 0, 0], lK: [i % 2 ? 26 : 8, 0, 0], rK: [i % 2 ? 8 : 26, 0, 0], hy: i % 2 ? -0.05 : -0.015 }]) },
  point: { dur: 2.4, keys: [[0, {}], [0.35, { rA: [-8, 80, 0], rF: [6, 0, 0], rH: [0, 0, 0], hd: [0, 14, 0], sp: [0, 8, 0], f: { rI: 0, rM: 1.5, rR: 1.5, rL: 1.5 } }],
    [1.9, { rA: [-10, 80, 0], rF: [6, 0, 0], hd: [0, 14, 0], sp: [0, 8, 0], f: { rI: 0, rM: 1.5, rR: 1.5, rL: 1.5 } }], [2.4, {}]] },
  thumb: { dur: 2.2, keys: [[0, {}], [0.3, { rA: [62, 48, -70], rF: [95, 0, 0], rH: [0, 0, 0], hd: [0, 0, -8], f: { rI: 1.6, rM: 1.6, rR: 1.6, rL: 1.6, rT: 0 } }],
    [1.75, { rA: [60, 50, -70], rF: [100, 0, 0], hd: [0, 0, -8], f: { rI: 1.6, rM: 1.6, rR: 1.6, rL: 1.6, rT: 0 } }], [2.2, {}]] },
  think: { dur: 3.4, keys: [[0, {}], [0.45, { rA: [66, 34, -40], rF: [138, 0, 0], rH: [0, 0, 20], lA: [70, 28, 0], lF: [100, 0, 0], hd: [-6, 0, 12], nk: [0, 0, 4] }],
    [1.6, { rA: [66, 34, -40], rF: [140, 0, 0], rH: [0, 0, 20], lA: [70, 28, 0], lF: [100, 0, 0], hd: [-10, -6, 14], nk: [0, 0, 4] }],
    [2.9, { rA: [66, 34, -40], rF: [138, 0, 0], rH: [0, 0, 20], lA: [70, 28, 0], lF: [100, 0, 0], hd: [-6, 6, 10], nk: [0, 0, 4] }], [3.4, {}]] },
  yawn: { dur: 3.2, keys: [[0, {}], [0.6, { lA: [-70, 10, 0], rA: [-70, 10, 0], lF: [0, 30, 0], rF: [0, 30, 0], sp: [-8, 0, 0], ch: [-6, 0, 0], hd: [-14, 0, 0] }],
    [1.8, { lA: [-78, 6, 0], rA: [-78, 6, 0], lF: [0, 16, 0], rF: [0, 16, 0], sp: [-10, 0, 0], ch: [-8, 0, 0], hd: [-18, 0, 0] }], [2.5, { rA: [62, 40, 0], rF: [120, 0, 0], hd: [-4, 0, 0] }], [3.2, {}]] },
  read: { dur: 3, loop: true, keys: [[0, { lA: [64, 40, 0], rA: [64, 40, 0], lF: [88, 0, 0], rF: [88, 0, 0], lH: [70, 0, 0], rH: [70, 0, 0], hd: [24, 0, 0], nk: [6, 0, 0] }],
    [1.5, { lA: [64, 40, 0], rA: [64, 40, 0], lF: [90, 0, 0], rF: [90, 0, 0], lH: [70, 0, 0], rH: [70, 0, 0], hd: [26, 4, 0], nk: [6, 0, 0] }],
    [3, { lA: [64, 40, 0], rA: [64, 40, 0], lF: [88, 0, 0], rF: [88, 0, 0], lH: [70, 0, 0], rH: [70, 0, 0], hd: [24, 0, 0], nk: [6, 0, 0] }]] },
  selfie: { dur: 3, loop: true, keys: [[0, { rA: [-34, 34, -20], rF: [10, 0, 0], rH: [0, -30, -60], lA: [-20, 30, 0], lF: [0, 110, 0], hd: [0, 18, -12], f: { lI: 0, lM: 0, lR: 1.6, lL: 1.6, lT: 1.4 } }],
    [1.5, { rA: [-36, 36, -20], rF: [10, 0, 0], rH: [0, -30, -60], lA: [-18, 30, 0], lF: [0, 112, 0], hd: [0, 18, -16], f: { lI: 0, lM: 0, lR: 1.6, lL: 1.6, lT: 1.4 } }],
    [3, { rA: [-34, 34, -20], rF: [10, 0, 0], rH: [0, -30, -60], lA: [-20, 30, 0], lF: [0, 110, 0], hd: [0, 18, -12], f: { lI: 0, lM: 0, lR: 1.6, lL: 1.6, lT: 1.4 } }]] },
  sad: { dur: 3, loop: true, keys: [[0, { hd: [24, 0, 4], nk: [10, 0, 0], ch: [10, 0, 0], sp: [6, 0, 0], lA: [DOWN + 10, 8, 0], rA: [DOWN + 10, 8, 0], lF: [6, 0, 0], rF: [6, 0, 0], lS: [0, 0, -8], rS: [0, 0, -8] }],
    [1.5, { hd: [26, 0, -3], nk: [10, 0, 0], ch: [11, 0, 0], sp: [6, 0, 0], lA: [DOWN + 10, 8, 0], rA: [DOWN + 10, 8, 0], lF: [8, 0, 0], rF: [8, 0, 0], lS: [0, 0, -8], rS: [0, 0, -8], hy: -0.01 }],
    [3, { hd: [24, 0, 4], nk: [10, 0, 0], ch: [10, 0, 0], sp: [6, 0, 0], lA: [DOWN + 10, 8, 0], rA: [DOWN + 10, 8, 0], lF: [6, 0, 0], rF: [6, 0, 0], lS: [0, 0, -8], rS: [0, 0, -8] }]] },
  // gõ cửa: tay phải nắm, gõ 3 cái
  knock: { dur: 2, keys: [[0, {}], [0.35, { rA: [30, 70, -60], rF: [70, 0, 0], f: { rI: 1.6, rM: 1.6, rR: 1.6, rL: 1.6, rT: 1.2 } }],
    ...rep(6, 0.5, 0.16, { rA: [30, 70, -60], rF: [70, 0, 0], f: { rI: 1.6, rM: 1.6, rR: 1.6, rL: 1.6, rT: 1.2 } }, { rA: [30, 76, -60], rF: [56, 0, 0], f: { rI: 1.6, rM: 1.6, rR: 1.6, rL: 1.6, rT: 1.2 } }), [2, {}]] },
  // idle sống động: vươn vai · chỉnh tóc · nhìn quanh · đổi chân
  stretch: { dur: 2.8, keys: [[0, {}], [0.7, { lA: [-62, 0, 0], rA: [-62, 0, 0], lF: [0, 35, 0], rF: [0, 35, 0], sp: [-6, 0, 0], hd: [-10, 0, 0] }],
    [1.3, { lA: [-66, 0, 0], rA: [-66, 0, 0], lF: [0, 30, 0], rF: [0, 30, 0], sp: [-6, 0, 10], ch: [0, 0, 8], hd: [-10, 0, 0] }],
    [1.9, { lA: [-66, 0, 0], rA: [-66, 0, 0], lF: [0, 30, 0], rF: [0, 30, 0], sp: [-6, 0, -10], ch: [0, 0, -8], hd: [-10, 0, 0] }], [2.8, {}]] },
  hair: { dur: 2.4, keys: [[0, {}], [0.45, { rA: [-10, 10, 0], rF: [0, 140, 0], rH: [0, 0, 30], hd: [0, 0, -10] }],
    [0.9, { rA: [-14, 4, 0], rF: [0, 146, 0], rH: [0, 0, 10], hd: [0, 0, -12] }], [1.35, { rA: [-8, 12, 0], rF: [0, 138, 0], rH: [0, 0, 30], hd: [0, 0, -10] }], [2.4, {}]] },
  look: { dur: 3.2, keys: [[0, {}], [0.8, { hd: [0, 40, 0], nk: [0, 14, 0], ch: [0, 8, 0] }], [1.6, { hd: [0, 40, 0], nk: [0, 14, 0], ch: [0, 8, 0] }],
    [2.4, { hd: [0, -40, 0], nk: [0, -14, 0], ch: [0, -8, 0] }], [3.2, {}]] },
  shift: { dur: 2.6, keys: [[0, {}], [0.8, { hx: 0.04, sp: [0, 0, -4], lL: [0, 0, -4], rL: [0, 0, -4], rK: [8, 0, 0] }], [1.8, { hx: 0.04, sp: [0, 0, -4], lL: [0, 0, -4], rL: [0, 0, -4], rK: [8, 0, 0] }], [2.6, {}]] },
};

const cache = new Map();
// clip cho 1 mẫu VRM (cache theo key: mẫu + bộ tải) — base: clip Idle đã retarget (khung 0 = tư thế gốc)
async function buildClips(hero, key) {
  if (cache.has(key)) return cache.get(key);
  const p = (async () => {
    const vrm = hero.vrm, H = vrm.humanoid, v0 = vrm.meta.metaVersion === '0', node = n => H.getNormalizedBoneNode(n);
    const flip = q => { if (v0) { q.x = -q.x; q.z = -q.z; } return q; };
    const out = [];
    // --- 1) UAL ---
    const S = await source();
    if (S) {
      const hips = node('hips'), k = hips.position.y / S.hipsY, h0 = hips.position.clone();
      for (const c of S.clips) {
        const tracks = [];
        for (const t of c.tracks) {
          const [n, pr] = t.name.split('.'), b = UMAP[n] && node(UMAP[n]), R = S.rest[n]; if (!b || !R) continue;
          if (pr === 'quaternion') {
            const v = t.values.slice();
            for (let i = 0; i < v.length; i += 4) { _q.fromArray(v, i).premultiply(R.p).multiply(new THREE.Quaternion().copy(R.w).invert()); flip(_q).toArray(v, i); }
            tracks.push(new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', t.times, v));
          } else if (pr === 'position' && n === 'pelvis') {
            const v = t.values.slice();
            for (let i = 0; i < v.length; i += 3) { _v.fromArray(v, i).applyMatrix4(R.pm).sub(R.pos).multiplyScalar(k); if (v0) { _v.x = -_v.x; _v.z = -_v.z; } _v.add(h0).toArray(v, i); }
            tracks.push(new THREE.VectorKeyframeTrack(b.name + '.position', t.times, v));
          }
        }
        const clip = new THREE.AnimationClip(c.name, c.duration, tracks); out.push(clip);
        if (c.name === 'U_LayToIdle' || c.name === 'U_Sitting_Enter') {   // tư thế giữ nguyên: khung đầu của "nằm → đứng" (nằm ngửa) · khung cuối của "ngồi xuống"
          const last = c.name === 'U_Sitting_Enter';
          out.push(new THREE.AnimationClip(last ? 'U_Sit_Hold' : 'U_Lay', 1, tracks.map(tr => { const n = tr.getValueSize(), i = last ? tr.values.length - n : 0, v = tr.values.slice(i, i + n);
            return new tr.constructor(tr.name, [0, 1], [...v, ...v]); })));
        }
      }
    }
    // --- 2) dựng bằng code ---
    const idle = hero.anim.actions.Idle && hero.anim.actions.Idle.getClip(), base = new Map();
    if (idle) for (const t of idle.tracks) base.set(t.name, t.values.slice(0, t.getValueSize()));
    const hipsN = node('hips'), hp = base.get(hipsN.name + '.position') || hipsN.position.toArray();
    const fingers = {}; for (const [f, [side, nm]] of Object.entries(FING)) fingers[f] = ['Proximal', 'Intermediate', 'Distal', 'Metacarpal'].map(j => node(side + nm + j)).filter(Boolean).map(b => [b, b.quaternion.clone()]);
    for (const [name, P] of Object.entries(PROC)) {
      const keys = P.keys, times = keys.map(k => k[0]), used = new Set(), fUsed = new Set();
      for (const [, p] of keys) { for (const k of Object.keys(p)) if (BONE[k]) used.add(k); if (p.f) for (const f of Object.keys(p.f)) fUsed.add(f); }
      const tracks = [], mine = new Set();
      for (const k of used) {
        const b = node(BONE[k]); if (!b) continue; const nm = b.name + '.quaternion', b0 = base.get(nm) || b.quaternion.toArray(), v = [];
        for (const [, p] of keys) (p[k] ? flip(poseQ(k, p[k])) : _q.fromArray(b0)).toArray(v, v.length);
        tracks.push(new THREE.QuaternionKeyframeTrack(nm, times, v)); mine.add(nm);
      }
      // xương Idle có track mà khung hình không nêu: giữ tư thế Idle (không thì khi Idle mờ hẳn, xương về T-pose)
      for (const [nm, v0q] of base) if (!mine.has(nm) && nm.endsWith('.quaternion')) tracks.push(new THREE.QuaternionKeyframeTrack(nm, [0, P.dur], [...v0q, ...v0q]));
      for (const f of fUsed) for (const [b, q0] of fingers[f] || []) {
        const v = []; for (const [, p] of keys) { const m = p.f && p.f[f] != null ? p.f[f] : 1; _q.identity().slerp(q0, Math.min(m, 1)); if (m > 1) _q.multiply(new THREE.Quaternion().identity().slerp(q0, m - 1)); _q.toArray(v, v.length); }
        tracks.push(new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, v));
      }
      { const v = []; for (const [, p] of keys) { const x = (p.hx || 0) * (v0 ? -1 : 1); v.push(hp[0] + x, hp[1] + (p.hy || 0), hp[2]); } tracks.push(new THREE.VectorKeyframeTrack(hipsN.name + '.position', times, v)); }
      out.push(new THREE.AnimationClip('E_' + name, P.dur, tracks));
    }
    return out;
  })();
  cache.set(key, p); return p;
}
// Gắn clip cử chỉ vào nhân vật VRM (loadVrmHero) — gọi 1 lần/nhân vật; trả về true khi xong
export async function addEmoteClips(hero) {
  if (!hero || !hero.isVrm || hero._emo) return !!(hero && hero._emo);
  hero._emo = buildClips(hero, hero.look.base + ':' + hero.tris).then(clips => { for (const c of clips) if (!hero.anim.actions[c.name]) hero.anim.actions[c.name] = hero.anim.mixer.clipAction(c); return true; })
    .catch(e => { console.warn('Cử chỉ VRM', e); return false; });
  return hero._emo;
}
