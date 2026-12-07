// vrm/vrm-hero.js — Nhân vật VRM dùng chung giao diện với người chibi (characters.js: loadHero):
//   { model, anim{play,has,update,actions,current}, set, height, outlines, head, outlineOn, tris, happyUntil }
// → driveHero/drivePlayer/emote/actorLod/stepAnim/lookAtTarget chạy nguyên như cũ.
// Chế độ cập nhật (LOD): hero.vrmMode = 'full' (SpringBone + biểu cảm) | 'lite' (chỉ xương chính).
// Bí danh xương kiểu KayKit (head, chest, handr, lowerarmr, upperlegl/r) để các phần cũ (đũa, mũ, đạp xe…) dùng tiếp.
import * as THREE from 'three';
import { loadVrm, tint, hideParts, hasPart, cutBelow, outlineMats, BASES } from './vrm-core.js';
import { vrmClips, kaykitRest } from './vrm-anim.js';
import { dressVrm, PALETTE } from './vrm-outfit.js';
import { setHairStyle, HAIRS } from './vrm-hair.js';
import { emoteClips, makeBook } from './vrm-emotes.js';
import { CFG } from '../config.js';
import { animCtl } from '../models.js';

export const NAMES = { idle: 'Idle', walk: 'Walking_A', run: 'Running_A', jump: 'Jump_Idle', cheer: 'Cheer', interact: 'Interact', pickup: 'PickUp', sit: 'Sit_Chair', floor: 'Sit_Floor_Idle', no: 'Head_No', hit: 'Hit_A', use: 'Use_Item',
  wave: 'Wave', joy: 'Joy_Jump', read: 'Read', cast: 'Cast', celebrate: 'Celebrate', bow: 'Bow',
  nod: 'Head_Yes', talk: 'Talk', laugh: 'Laugh', lecture: 'Lecture' };   // vrm-emotes.js · cử chỉ NPC khi nói chuyện (people-model.js GESTURES)
// biểu cảm (VRoid: happy · sad · angry · relaxed · Surprised); 'surprised' kèm há miệng nhẹ
const FEEL = { happy: { happy: 1 }, surprised: { Surprised: 1, aa: 0.3 }, sad: { sad: 0.8 }, angry: { angry: 0.7 }, calm: { relaxed: 0.6 }, yawn: { aa: 0.8, relaxed: 0.5 } };   // yawn: emotes.js (ngáp)
const FEEL_KEYS = ['happy', 'Surprised', 'aa', 'sad', 'angry', 'relaxed'];
const JOY = /^(Cheer|Wave|Joy_Jump|Celebrate|Laugh)$/;   // clip vui → mắt cười
const exCache = new Map();
export const HAIR = ['#2a2230', '#4a3226', '#7a5236', '#9c4a32', '#d9b46a', '#3a4a78', '#e8a0b8', '#c8ccd8', '#2f6b64', '#6a3a7a', '#e07a3a'];   // + xanh rêu · tím mận · cam (thêm 3)
export const EYES = ['#6a4630', '#2a2a36', '#3a78c8', '#3f9a5a', '#8a5ac8', '#d89a3a', '#7a8a96', '#2fa3a0'];   // + xám · lam ngọc
export const SKINS = ['#ffffff', '#f1dccb', '#d9b496', '#c49a78', '#a87a5c'];   // nhân màu da gốc (sáng → ngăm, 5 mức)
// Bộ đồ mặc định theo vai: học sinh Học viện (phù thuỷ) · học sinh Trường Rubik (khăn quàng đỏ) · thầy cô
export function outfitFor(look) {
  const L = look || {};
  if (L.role === 'teacher') return { house: 'teacher', robe: L.robe !== false, hood: false, scarf: false, tie: false, hat: L.hat || false, glasses: L.glasses || 'none', wand: !!L.wand };
  if (L.outfit === 'school') return { house: 'school', robe: false, scarf: true, tie: false, hat: false, glasses: L.glasses || 'none', wand: false };
  const ad = L.robe === 'aodai';   // áo dài mua ở cửa hàng: dựng như áo đồng phục (ôm xương, có tay áo) + quần ống rộng
  return { house: L.house || 'long', robe: L.robe !== false, aodai: ad, hood: L.robe !== false && !ad, scarf: L.scarf === true, tie: L.tie !== false && !ad, hat: L.hat || false, glasses: L.glasses || 'none', wand: !!L.wand };
}

const _q = new THREE.Quaternion(), _qa = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
/**
 * look: { base:'victoria'|'vivi'|'shino'|'hair-m'|'fumiriya', hair, eye, skin(0..2), glasses, hat, house, role, outfit, wand }
 * opt: { set:'full'|'mobile', height }
 */
export async function loadVrmHero(look = {}, opt = {}) {
  const base = BASES[look.base] ? look.base : 'victoria', set = opt.set || 'mobile';
  const t0 = performance.now();
  const { vrm, tris: bodyTris, prims } = await loadVrm(base, set);
  if (look.hairStyle && look.hairStyle !== base && HAIRS[look.hairStyle]) await setHairStyle(vrm, look.hairStyle, set).catch(e => console.warn('Tóc', e));   // ghép kiểu tóc từ mẫu khác (vrm-hair.js)
  const model = new THREE.Group(); model.name = 'vrm-' + base; model.add(vrm.scene);
  const out = outfitFor(look), neck = hasPart(vrm, 'neck');
  if ((neck && !out.scarf) || (BASES[base].gender === 'f' && look.tie !== true)) out.tie = false;   // nữ: giữ nơ/cà vạt in sẵn của đồng phục VRoid   // có nơ cổ gốc VRoid (sắc nét) → giữ nơ, đổi màu theo nhà thay cho cà vạt
  const bowOf = h => (PALETTE[h] || PALETTE.long).bow;
  tint(vrm, { hair: look.hair, eye: look.eye, skin: SKINS[look.skin | 0], bow: bowOf(out.house) });
  if (out.robe && !out.aodai && !hasPart(vrm, 'bottoms')) {   // váy liền (Victoria, Vivi): cắt váy dưới eo, khép vạt trước áo choàng
    const hy = vrm.humanoid.getRawBoneNode('hips').getWorldPosition(new THREE.Vector3()).y; cutBelow(vrm, 'tops', hy + 0.05); out.closed = true;
  }
  const fit = dressVrm(vrm, model, out);
  if (out.scarf) hideParts(vrm, ['neck']);
  if (out.aodai) hideParts(vrm, ['tops', 'bottoms', 'neck']);   // áo/váy/quần/nơ gốc → áo dài + quần ống rộng
  // cỡ: chiều cao tự nhiên của mẫu (đỉnh tóc) → height mong muốn
  const nat = Math.max(fit.headTop, 1.2), height = opt.height || nat; model.userData.k = height / nat;
  vrm.scene.scale.setScalar(1); model.scale.setScalar(1);
  const { clips, statics } = await vrmClips(vrm, base + set);
  for (const [b, q] of statics) b.quaternion.copy(q);
  // ngón tay khép nhẹ (KayKit không có xương ngón): gập quanh trục trước–sau theo hệ thế giới, VRM 0.x đảo dấu z → tay cầm đũa tự nhiên
  { const vf = vrm.meta.metaVersion === '0' ? -1 : 1, Zq = new THREE.Vector3(0, 0, 1), Xq = new THREE.Vector3(1, 0, 0);
    for (const [side, sg] of [['left', -1], ['right', 1]]) for (const f of ['Index', 'Middle', 'Ring', 'Little', 'Thumb']) ['Proximal', 'Intermediate', 'Distal'].forEach((j, k) => {
      const b = vrm.humanoid.getNormalizedBoneNode(side + f + j); if (!b) return;
      const a = f === 'Thumb' ? [0.25, 0.35, 0.3][k] : [0.7, 0.85, 0.6][k] * (f === 'Index' ? 0.85 : 1);
      if (f === 'Thumb') b.quaternion.setFromAxisAngle(Xq, -a * 0.8); else b.quaternion.setFromAxisAngle(Zq, sg * a * vf);
    }); }
  // khung bọc ngoài để code cũ đặt vị trí/xoay/scale (model) mà không đè phép xoay 180° của VRM 0.x
  const outer = new THREE.Group(); outer.name = 'vrm-hero'; outer.add(model); model.scale.setScalar(height / nat);
  outer.updateMatrixWorld(true); if (vrm.springBoneManager) vrm.springBoneManager.setInitState();
  const mixer = new THREE.AnimationMixer(vrm.scene), actions = {};
  for (const c of clips) actions[c.name] = mixer.clipAction(c);
  const exKey = base + set; if (!exCache.has(exKey)) exCache.set(exKey, emoteClips(vrm, clips.find(c => c.name === 'Idle')));
  for (const c of exCache.get(exKey)) actions[c.name] = mixer.clipAction(c);
  for (const [k, v] of Object.entries({ ...NAMES, drive: NAMES.sit })) if (!actions[k] && actions[v]) actions[k] = actions[v];
  const ctl = animCtl(mixer, actions);
  // bí danh xương KayKit: hướng như KayKit lúc nghỉ, gắn vào xương thật của VRM
  const S0 = await kaykitRest(), H = vrm.humanoid, alias = {};
  for (const [kay, vb] of [['head', 'head'], ['chest', 'upperChest'], ['handr', 'rightHand'], ['handl', 'leftHand'], ['lowerarmr', 'rightLowerArm'], ['upperlegl', 'leftUpperLeg'], ['upperlegr', 'rightUpperLeg']]) {
    const b = H.getRawBoneNode(vb) || H.getRawBoneNode('chest'); if (!b) continue;
    const o = new THREE.Object3D(); o.name = kay; b.add(o);
    const kw = S0.model.getObjectByName(kay); if (kw) o.quaternion.copy(b.getWorldQuaternion(_q).invert().multiply(kw.getWorldQuaternion(_qa)));
    alias[kay] = o;
  }
  // đạp xe (vehicles.js gọi L.rotateX(a) mỗi khung lên xương đùi KayKit) → xoay xương đùi thật quanh trục X của KayKit;
  // xương thật được chép lại từ xương chuẩn hoá ở mỗi lần cập nhật nên không cộng dồn
  for (const [k, vb] of [['upperlegl', 'leftUpperLeg'], ['upperlegr', 'rightUpperLeg']]) { const o = alias[k], b = H.getRawBoneNode(vb); if (o && b) { const ax = X.clone().applyQuaternion(o.quaternion); o.rotateX = a => { b.rotateOnAxis(ax, a); return o; }; } }
  const exprs = vrm.expressionManager;
  const hero = {
    vrm, model: outer, set: NAMES, height, outlines: [...outlineMats(vrm), ...fit.outlines], head: H.getRawBoneNode('head'), outlineOn: true,
    tris: bodyTris + fit.tris, prims, happyUntil: 0, vrmMode: 'full', look: { ...look, base }, fit, isVrm: true, loadMs: 0,
    setHouse: id => { fit.setHouse(id); tint(vrm, { bow: bowOf(id) }); },
    setLook(L) { tint(vrm, { hair: L.hair, eye: L.eye, skin: SKINS[L.skin | 0], bow: L.house ? bowOf(L.house) : null }); if (L.house) fit.setHouse(L.house); Object.assign(hero.look, L); },
    dispose() { outer.removeFromParent(); mixer.stopAllAction(); vrm.scene.traverse(o => { if (o.isMesh && !o.geometry.userData.shared) { o.geometry.dispose(); } }); for (const me of fit.group) me.geometry.dispose(); },
    // biểu cảm trong sec giây: 'happy' | 'surprised' | 'sad' | 'angry' | 'calm' (trả lời đúng/sai, chào…)
    feel(name, sec = 1.618) { hero.feelName = FEEL[name] ? name : null; hero.feelUntil = performance.now() + sec * 1000; },
    // mắt nhìn theo điểm (thế giới) — đầu do lookAtTarget (characters.js) xoay; null = nhìn thẳng
    eyeAt(p) { if (p) { eyeWant.set(p.x, p.y ?? eyeWant.y, p.z); hero.eyeOn = true; } else hero.eyeOn = false; },
  };
  // sách (đọc) gắn tay trái · mắt nhìn theo (vrm.lookAt) qua 1 điểm đích làm mượt
  // (gắn vào khung model — mặt nhìn +Z — giữa 2 bàn tay ở dáng Read, nghiêng về phía mặt; model đã co theo height/nat)
  const book = makeBook(), kS = height / nat; model.add(book); book.position.set(0, 0.6 * height / kS, 0.24 / kS); book.rotation.x = -0.75; book.scale.setScalar(1 / kS);
  const eyeObj = new THREE.Object3D(), eyeWant = new THREE.Vector3(), _hp = new THREE.Vector3(), _fw = new THREE.Vector3(), _fv = new THREE.Vector3(), _fl = new THREE.Vector3();
  const legNodes = fit.aodaiFlaps ? [['leftUpperLeg', 0.105], ['leftLowerLeg', 0.115], ['leftFoot', 0.11], ['leftToes', 0.095], ['rightUpperLeg', 0.105], ['rightLowerLeg', 0.115], ['rightFoot', 0.11], ['rightToes', 0.095]].map(([n, r]) => [H.getRawBoneNode(n), r * fit.S]).filter(x => x[0]) : null;
  function updateAoDaiFlaps(dt) {
    const F = fit.aodaiFlaps; if (!F || !legNodes) return;
    F.hips.updateMatrixWorld(true);
    let wantF = 0, wantB = 0;
    for (const [b, r] of legNodes) {
      b.getWorldPosition(_fv); F.hips.worldToLocal(_fv);
      _fl.copy(_fv).sub(F.pF);
      const duF = -_fl.dot(F.up), dfF = _fl.dot(F.fwd);
      if (duF > 0.06 * F.S) {
        const t = Math.min(1, duF / F.flapLen), zF = (F.zf0 + (F.zf1 - F.zf0) * t) * 0.65;
        if (dfF + r > zF) wantF = Math.max(wantF, (Math.atan2(dfF + r, duF) - Math.atan2(zF, duF)) * 1.28);
      }
      _fl.copy(_fv).sub(F.pB);
      const duB = -_fl.dot(F.up), dbB = -_fl.dot(F.fwd);
      if (duB > 0.06 * F.S) {
        const t = Math.min(1, duB / F.flapLen), zB = (F.zb0 + (F.zb1 - F.zb0) * t) * 0.72;
        if (dbB + r > zB) wantB = Math.max(wantB, (Math.atan2(dbB + r, duB) - Math.atan2(zB, duB)) * 1.15);
      }
    }
    wantF = Math.min(1.15, wantF); wantB = Math.min(1.15, wantB);
    const k = dt > 0 ? 1 - Math.exp(-dt * 28) : 1;
    F.fAng += (wantF - F.fAng) * k; F.bAng += (wantB - F.bAng) * k;
    F.front.quaternion.setFromAxisAngle(F.axis, F.fAng);
    F.back.quaternion.setFromAxisAngle(F.axis, -F.bAng);
  }
  if (vrm.lookAt) { vrm.lookAt.target = eyeObj; vrm.lookAt.autoUpdate = true; }
  const feelW = Object.fromEntries(FEEL_KEYS.map(k => [k, 0]));
  // chi tiết nhỏ chỉ cần khi ở gần (LOD 'lite': ẩn ánh mắt, kẻ mắt, đũa → bớt 3 lần vẽ/người)
  const detail = []; vrm.scene.traverse(o => { if (o.isMesh && /EyeHighlight|FaceEyeline/.test([].concat(o.material)[0].name)) detail.push(o); });
  hero.setLod = mode => { if (hero.vrmMode === mode) return; hero.vrmMode = mode; const near = mode === 'full'; for (const o of detail) o.visible = near; if (fit.parts.wand) fit.parts.wand.visible = near && hero.wandOn !== false; };
  hero.setWand = on => { hero.wandOn = !!on; fit.setWand(on && hero.vrmMode === 'full'); };
  let blinkT = 1 + Math.random() * 3, t = 0, sbT = 0, sbF = 0;
  hero.anim = {
    mixer, actions, has: n => !!actions[n], get current() { return ctl.current; },
    play(n, fade = 0.2, once = false) {
      const prev = ctl.current, a = ctl.play(n, fade, once); if (!a || a === prev) return a;
      book.visible = n === 'Read' || n === 'read'; if (n === 'Cast' || n === 'cast') { hero.setWand(true); hero.castWand = true; } else if (hero.castWand) { hero.castWand = false; hero.setWand(!!look.wand); }
      if (JOY.test(a.getClip().name)) hero.happyUntil = Math.max(hero.happyUntil, performance.now() + a.getClip().duration * 1000 / (a.timeScale || 1) - 200);
      return a;
    },
    blend(list, fade, dt) { const a = ctl.blend(list, fade, dt); if (book.visible) book.visible = false; if (hero.castWand) { hero.castWand = false; hero.setWand(!!look.wand); } return a; },
    update(dt) {
      mixer.update(dt); t += dt;
      if (hero.vrmMode === 'full') {
        if (exprs) {   // chớp mắt 2–5 s/lần · mắt cười khi reo/chào · biểu cảm feel() chuyển mượt (≈ 0,2 s)
          const now = performance.now(), fz = now < (hero.feelUntil || 0) && FEEL[hero.feelName], happy = !fz && now < hero.happyUntil;
          const want = fz || (happy ? { happy: 0.8 } : null), k = 1 - Math.exp(-dt * 13);
          let shut = 0; for (const n of FEEL_KEYS) { feelW[n] += ((want && want[n] || 0) - feelW[n]) * k; exprs.setValue(n, feelW[n]); if (n === 'happy' || n === 'Surprised') shut = Math.max(shut, feelW[n]); }
          let b = 0;
          if (shut < 0.3 && t > blinkT) { const q = (t - blinkT) / 0.14; if (q >= 1) { t = 0; blinkT = 2 + Math.random() * 3; } else b = 1 - Math.abs(q * 2 - 1); }
          exprs.setValue('blink', b * (1 - shut));
          // mắt: đích làm mượt; không nhìn gì → điểm trước mặt 3 m
          if (vrm.lookAt) { hero.head.getWorldPosition(_hp); if (!hero.eyeOn) { _fw.set(0, 0, 3).applyQuaternion(outer.getWorldQuaternion(_q)); eyeWant.copy(_hp).add(_fw); } eyeObj.position.lerp(eyeWant, 1 - Math.exp(-dt * 8)); }
        }
        if (CFG.isMobile && vrm.springBoneManager) {   // điện thoại: tóc/áo (lò xo) 30 Hz với bước 2·dt — khung bỏ qua tóc vẫn bám đầu; thân, mặt, mắt vẫn mỗi khung
          vrm.humanoid.update(); if (vrm.lookAt) vrm.lookAt.update(dt); if (vrm.expressionManager) vrm.expressionManager.update(); if (vrm.nodeConstraintManager) vrm.nodeConstraintManager.update();
          sbT += dt; if ((sbF ^= 1) === 0) { vrm.springBoneManager.update(sbT); sbT = 0; }
          if (vrm.materials) for (const m of vrm.materials) if (m.update) m.update(dt);
        } else vrm.update(dt);
        updateAoDaiFlaps(dt);
      } else { vrm.humanoid.update(); updateAoDaiFlaps(dt); if (exprs && exprs.getValue('blink')) { exprs.setValue('blink', 0); exprs.update(); } }
    },
  };
  hero.anim.play('Idle', 0); hero.anim.update(0);
  hero.loadMs = Math.round(performance.now() - t0);
  return hero;
}
export { BASES, HAIRS };
