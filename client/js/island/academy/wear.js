// academy/wear.js — ĐỒ MUA Ở PHỐ PHÉP THUẬT: áo choàng + mũ (model CC0 KayKit Mage, bám xương chest/head), chổi bay đeo lưng
// (Medieval Tools Pack, CC0), thú cưng đi theo (thú Quaternius CC0 có animation). Lưu localStorage 'academy.wear'.
// Cập nhật mỗi khung ở mọi nơi trên đảo (không phụ thuộc chunk Học viện). Chỉ đặt model + màu, không dựng hình.
import * as THREE from 'three';
import { loadModel, loadAnimated, animator } from '../models.js';
import { mountWear, unmountWear, swingWear, GLASS_ID, HAT_OFF, KEEP_UNIFORM } from '../economy/wear-art.js';   // đồ mặc mỗi món một kiểu (nhân vật VRM)
import { loadAvatar, saveAvatar } from '../vrm/avatar.js';
const freeObjs = objs => { for (const o of objs || []) { o.removeFromParent(); o.traverse(m => { if (m.isMesh && !m.userData.outline) m.geometry.dispose(); }); } };   // gỡ + giải phóng lưới đồ đã gắn

export const CAPES = [
  { id: 'cape-do', name: 'Múa Lân', col: '#9b2335' }, { id: 'cape-lam', name: 'Thiên Văn', col: '#24346b' }, { id: 'cape-luc', name: 'Áo tơi lá', col: '#2f6b45' },
  { id: 'cape-tim', name: 'Mũ Tai Cáo', col: '#5b3a8e' }, { id: 'cape-vang', name: 'Poncho Thổ Cẩm', col: '#c9962a' }, { id: 'cape-den', name: 'Cánh Đêm', col: '#26232b' },
];
export const HATS = [{ id: 'hat-tim', name: 'Mũ chóp Sao Chổi', col: '#6b4aa8' }, { id: 'hat-lam', name: 'Nón lá', col: '#2a3f7a' }, { id: 'hat-do', name: 'Mũ len Quả Bông', col: '#8e2433' }];
export const BROOMS = [{ id: 'broom', name: 'Chổi bay gỗ sồi', col: '#9a6a3e', price: 34 }, { id: 'broom-tre', name: 'Chổi Tre Gió Lộng', col: '#9cb85a', price: 44 }, { id: 'broom-vang', name: 'Chổi Đuôi Én cán vàng', col: '#e0b040', price: 55 }, { id: 'broom-sao', name: 'Chổi Sao Băng', col: '#8a7cff', price: 89 }];   // cưỡi được (brooms.js): 13 · 17 · 21 · 21×2 m/s
const RY0 = {};   // hướng mũi model → +z: Gobkit mặc định +z (riêng cua bò ngang xoay π/2; kiểm lưới tại /wear-lab.html?pets=1)
export const PETS = [
  { id: 'pet-meo', name: 'Mèo mướp', model: 'animal-cat', size: 0.5, walk: 'Walk', run: 'Run', idle: 'Idle' },                       // Gobkit chưa có mèo tự nhiên → giữ model cũ
  { id: 'pet-cun', name: 'Cún Corgi', model: 'pets/corgi', size: 0.48, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-cao', name: 'Cáo nhỏ', model: 'pets/cao', size: 0.5, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-ech', name: 'Ếch xanh', model: 'pets/ech', size: 0.28, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-heo', name: 'Heo con', model: 'pets/heo', size: 0.4, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-vit', name: 'Vịt con', model: 'pets/vit', size: 0.34, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-ga', name: 'Gà con', model: 'pets/ga', size: 0.28, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-tho', name: 'Thỏ nâu', model: 'pets/tho', size: 0.4, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-soc', name: 'Sóc nâu', model: 'pets/soc', size: 0.36, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-rua', name: 'Rùa núi vàng', model: 'wild/tortoise', size: 0.16, walk: 'Walking-loop', run: 'Walking-loop', idle: 'Walking-loop', sp: 2.6, still: true },   // Gobkit chưa có rùa → giữ model cũ
  { id: 'pet-cut', name: 'Chim cánh cụt', model: 'pets/cut', size: 0.4, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-de', name: 'Dê con', model: 'pets/de', size: 0.46, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-cua', name: 'Cua đá', model: 'wild/redcrab', size: 0.12, walk: 'walk', run: 'walk', idle: 'idle', sp: 3.4, ry: Math.PI / 2 },   // Gobkit chưa có cua → giữ model cũ (bò ngang)
  { id: 'pet-ngua', name: 'Ngựa lùn', model: 'pets/ngua', size: 0.56, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-buom', name: 'Bướm phượng vàng', model: 'pets/buom', size: 0.09, walk: 'fly', run: 'fly', idle: 'fly', fly: true, flyH: 1.45, flyA: 0.08 },
  { id: 'pet-cu', name: 'Cú mèo nhỏ', model: 'pets/cu', size: 0.34, walk: 'idle', run: 'idle', idle: 'idle', fly: true },
  // 5 thú cưng mới từ bộ Gobkit CC0
  { id: 'pet-gau-do', name: 'Gấu trúc đỏ', model: 'pets/gau-do', size: 0.42, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-koala', name: 'Gấu túi Koala', model: 'pets/koala', size: 0.42, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-nhim', name: 'Nhím gai nhỏ', model: 'pets/nhim', size: 0.3, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-cuu', name: 'Cừu non', model: 'pets/cuu', size: 0.42, walk: 'walk', run: 'walk', idle: 'idle' },
  { id: 'pet-ong', name: 'Ong mật', model: 'pets/ong', size: 0.16, walk: 'idle', run: 'idle', idle: 'idle', fly: true, flyH: 1.5, flyA: 0.09 },
];
const load = () => { try { return JSON.parse(localStorage.getItem('academy.wear')) || null; } catch (e) { return null; } };
const clean = n => n.split('|').pop();

const tint = (obj, col) => obj.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(col); o.castShadow = true; } });
// vị trí gắn (đơn vị xương của people-model, đã căn bằng ảnh chụp)
const MOUNT = {
  hat: { bone: 'head', file: 'alley/wiz-hat', p: [0, 0.2, -0.01], s: 0.42, r: [-0.12, 0, 0] },
  cape: { bone: 'chest', file: 'alley/wiz-cape', p: [0, 0.32, -0.3], s: [0.62, 0.46, 0.5], r: [0.1, 0, 0] },
  broom: { bone: 'chest', file: 'alley/broom', p: [0.04, 0.1, -0.42], s: 1, r: [Math.PI / 2, 0, 0.62] },
};
const FINGERS = ['Index', 'Middle', 'Ring', 'Little'], JOINTS = ['Proximal', 'Intermediate', 'Distal'];
const Z_AX = new THREE.Vector3(0, 0, 1), X_AX = new THREE.Vector3(1, 0, 0), restFingers = new WeakMap();
function updateGrip(hero, grip) {
  const H = hero && hero.vrm && hero.vrm.humanoid; if (!H) return;
  let st = restFingers.get(hero);
  if (!st) {
    const bones = [];
    for (const f of [...FINGERS, 'Thumb']) for (const j of JOINTS) { const b = H.getNormalizedBoneNode('right' + f + j); if (b) bones.push({ b, thumb: f === 'Thumb', rest: b.quaternion.clone() }); }
    st = { bones, grip: false }; restFingers.set(hero, st);
  }
  if (!grip && !st.grip) return; st.grip = grip;
  const vf = hero.vrm.meta && hero.vrm.meta.metaVersion === '0' ? -1 : 1;
  for (const { b, thumb, rest } of st.bones) {
    if (!grip) b.quaternion.copy(rest);
    else if (thumb) b.quaternion.setFromAxisAngle(X_AX, -0.6);
    else b.quaternion.setFromAxisAngle(Z_AX, 1.2 * vf);
  }
  H.update();
}

// mặc đồ cho nhân vật bất kỳ (người chơi khác qua mạng, NPC): eq = { cape, hat, shoes, pack, glasses, scarf, acc, hand } (id món) → gắn đồ
// dựng bằng code (economy/wear-art.js, mỗi món một kiểu) vào xương; trả về các phần đã gắn để lần sau gỡ
export async function dressHero(hero, eq, old = []) {
  freeObjs(old);
  if (!hero || !eq) return [];
  const root = hero.model.parent || hero.model, hasHat = !!eq.hat;
  const ids = ['cape', 'hat', 'shoes', 'pack', 'glasses', 'scarf', 'acc', 'hand'].map(k => eq[k]).filter(id => id && !(hasHat && HAT_OFF.has(id)));
  return mountWear(hero, root, ids).objs;
}

export function createWear(ctx) {
  const st = load() || { own: [], eq: {} }; st.bag = st.bag || {};   // bag: đồ tiêu hao { id: số lượng } (pháo hoa phép…)
  const save = () => { try { localStorage.setItem('academy.wear', JSON.stringify(st)); } catch (e) {} };
  const parts = { cape: null, hat: null, broom: null }, ids = { cape: null, hat: null, broom: null };
  let pet = null, petId = null, heroRef = null, avatarHat = false, instUntil = 0;
  if (typeof ctx.toast === 'function' && !ctx.toast._wearWrapped) {
    const origToast = ctx.toast;
    ctx.toast = (msg, ...rest) => {
      if (/(🪈|🪕|🥁).*🎶/.test(String(msg))) instUntil = performance.now() + 4500;
      return origToast(msg, ...rest);
    };
    ctx.toast._wearWrapped = true;
  }
  const isHatOff = id => HAT_OFF.has(id) || !!(ctx.eco && ctx.eco.ITEM && ctx.eco.ITEM[id]?.hatOff);
  // ---- đồ mặc dựng bằng code gắn lên nhân vật VRM: áo choàng, mũ (đồ Phố Phép Thuật/cửa hàng) + giày, ba lô (hồ sơ wx), kính (hồ sơ nhân vật) ----
  const art = { w: null, key: '', hero: null, t: 0 };
  function artIds() {
    const P = ctx.account && ctx.account.profile, wx = (P && P.wx) || {}, L = loadAvatar(ctx);
    return [st.eq.cape, st.eq.hat, wx.shoes, wx.pack, wx.acc, wx.hand, L && GLASS_ID[L.glasses], L && typeof L.scarf === 'string' && L.scarf].filter(Boolean);   // khăn rằn: dựng ở wear-art; khăn sọc: vrm-outfit
  }
  // bộ đồ gửi cho người chơi khác (net.js sendLook): id từng món
  function lookIds() { const P = ctx.account && ctx.account.profile, wx = (P && P.wx) || {}, L = loadAvatar(ctx); return { cape: st.eq.cape || null, hat: st.eq.hat || null, shoes: wx.shoes || null, pack: wx.pack || null, acc: wx.acc || null, hand: wx.hand || null, glasses: (L && GLASS_ID[L.glasses]) || null, scarf: L && L.scarf ? (typeof L.scarf === 'string' ? L.scarf : 'scarf-fibo') : null }; }
  function refreshArt() {
    const hero = ctx.player.hero; if (!hero || !hero.isVrm) { if (art.w) { unmountWear(art.w); art.w = null; art.key = ''; art.hero = null; } return; }   // nhân vật chibi: gỡ đồ VRM
    // áo choàng mua THAY áo đồng phục nhà (không khoác chồng) trừ món có cờ keepUniform (áo phao): dựng lại nhân vật không áo đồng phục → giữ váy/áo VRoid gốc bên trong
    const L = loadAvatar(ctx), keepUniform = !!(ctx.eco?.ITEM?.[st.eq.cape]?.keepUniform || KEEP_UNIFORM.has(st.eq.cape)), want = st.eq.cape === 'cape-ao-dai' ? 'aodai' : !st.eq.cape || keepUniform, cur = L && (L.robe === 'aodai' ? 'aodai' : L.robe !== false);   /* áo dài: dựng như áo đồng phục trong vrm-outfit.js (ôm xương, tay áo, quần ống rộng) */
    avatarHat = !!(L && L.hat);
    if (L && L.role !== 'teacher' && cur !== want && ctx.onAvatar) { if (want === true) delete L.robe; else L.robe = want; saveAvatar(ctx, L); ctx.onAvatar(L); return; }   // nhân vật mới → update() gọi lại refreshArt
    const ids = artIds().filter(id => id !== 'cape-ao-dai'), key = ids.join(','); if (art.hero === hero && art.key === key) return;
    unmountWear(art.w); art.w = mountWear(hero, ctx.player.root, ids); art.key = key; art.hero = hero;
    if (ctx.net && ctx.net.sendLook) ctx.net.sendLook();   // người chơi khác thấy ngay bộ đồ mới
    const shoes = ids.some(id => id.startsWith('shoe-'));     // giày mua: ẩn giày gốc VRM
    hero.model.traverse(o => { if (o.isMesh && o.userData.vrmKind === 'shoes') o.visible = !shoes; });
  }

  async function mount(slot, id) {
    const hero = ctx.player.hero; if (!hero) return;
    if (parts[slot]) { parts[slot].removeFromParent(); parts[slot] = null; }
    ids[slot] = id;
    if (hero.isVrm && (slot === 'hat' || slot === 'cape')) return refreshArt();   // nhân vật anime: mỗi món một kiểu riêng (economy/wear-art.js)
    if (!id) return;
    const M = MOUNT[slot], bone = hero.model.getObjectByName(M.bone), src = await loadModel(M.file);
    if (!src || !bone || ids[slot] !== id) return;
    const item = [...CAPES, ...HATS, ...BROOMS].find(x => x.id === id) || (ctx.eco && ctx.eco.ITEM[id]) || { col: '#888' };
    const g = new THREE.Group(); g.add(src); src.position.set(0, 0, 0); src.rotation.set(0, 0, 0); src.scale.setScalar(1);
    g.position.fromArray(M.p); g.rotation.set(...M.r); [].concat(M.s).length > 1 ? g.scale.fromArray(M.s) : g.scale.setScalar(M.s); tint(g, item.col);
    bone.add(g); parts[slot] = g;
  }
  async function spawnPet(id) {
    if (pet) { ctx.scene.remove(pet.root); pet = null; }
    petId = id; if (!id) return;
    const P = PETS.find(x => x.id === id), g = P.fly && !P.walk ? { scene: await loadModel(P.model), animations: [] } : await loadAnimated(P.model, true); if (!g || !g.scene || petId !== id) return;   // thú bay có động tác (bướm) vẫn nạp animation
    const root = new THREE.Group(), src = g.scene, model = new THREE.Group(); model.add(src); root.add(model); if (P.col) tint(src, P.col); model.rotation.y = P.ry || 0;   // mũi hướng +z (xoay nhóm bọc: động tác ghi đè hướng của chính model)
    model.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(model), h = box.max.y - box.min.y || 1;
    model.scale.setScalar(P.size / h); model.position.y = -box.min.y * P.size / h; model.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const p = ctx.player.pos; root.position.set(p.x - 1, p.y, p.z - 1); ctx.scene.add(root);
    const anim = !g.animations.length ? { play() {}, update() {} } : animator(src, g.animations, clean); anim.play(P.idle, 0);
    pet = { P, root, anim, rot: 0, sp: 0, hop: 0 };
  }
  function equip(slot, id) {
    if (slot === 'pet') { st.eq.pet = id; spawnPet(id); }
    else { st.eq[slot] = id; mount(slot, id); const vr = ctx.player.hero && ctx.player.hero.isVrm; if (slot === 'hat' && ctx.onWearHat && !(vr && !id)) ctx.onWearHat(vr ? false : !!id); }   // VRM: mũ mua thay mũ chóp của bộ VRM
    save(); if (ctx.net && ctx.net.sendLook) ctx.net.sendLook();
  }
  const own = id => st.own.includes(id);
  function give(slot, id) { if (!own(id)) st.own.push(id); if (MOUNT[slot] || slot === 'pet') equip(slot, id); else save(); }   // sách, nhạc cụ, đồ dùng: chỉ cất vào túi

  const v = new THREE.Vector3();
  function update(dt) {
    const hero = ctx.player.hero;
    if (hero && hero !== heroRef) { heroRef = hero; for (const s of ['cape', 'hat', 'broom']) if (st.eq[s]) mount(s, st.eq[s]); refreshArt(); if (ctx.net && ctx.net.sendLook) ctx.net.sendLook(); }
    if (art.w && (art.w.swings.length || (art.w.spins && art.w.spins.length))) { art.t += dt; swingWear(art.w, ctx.player.vehicle ? Math.max(ctx.player.speed, 8) : ctx.player.speed || 0, art.t); }
    if (parts.broom) parts.broom.visible = !(ctx.vehicles && ctx.vehicles.riding === 'broom');   // đang cưỡi chổi: chổi sau lưng ẩn
    const now = performance.now(), hatOn = !!(st.eq.hat || (hero && hero.look && hero.look.hat) || avatarHat);
    const hideHand = !!(ctx.player.vehicle || (ctx.vehicles && ctx.vehicles.riding) || (ctx.ferry && ctx.ferry.riding)
      || (ctx.magic && ctx.magic.hasWand && ((hero && hero.castWand) || ctx.magic.aiming || (typeof document !== 'undefined' && document.getElementById('mgRing')) || (ctx.playerEmote && ctx.playerEmote.name === 'cast' && now - ctx.playerEmote.t < 1400)))
      || (ctx.bag && ctx.bag.playing) || now < instUntil);
    let hasHand = false;
    if (art.w) for (const o of art.w.objs) {
      if (o.name.startsWith('wear-hand-')) { o.visible = !hideHand; hasHand = true; }
      else if (o.name.startsWith('wear-') && isHatOff(o.name.slice(5))) o.visible = !hatOn;
    }
    updateGrip(hero, hasHand && !hideHand);
    if (!pet && st.eq.pet && petId !== st.eq.pet) spawnPet(st.eq.pet);
    if (!pet) return;
    const pp = ctx.player.pos, R = pet.root, yaw = ctx.player.cam ? ctx.player.cam.yaw : 0;
    pet.root.visible = !ctx.player.vehicle && !(ctx.ferry && ctx.ferry.riding);
    // điểm đi theo: sau-bên trái người chơi 1,3 m (nếu kẹt vật cản/nước thì hướng về vị trí chủ); xa quá 45 m hoặc > 21 m khi chưa có đường → dịch chuyển tới gần
    v.set(pp.x - Math.sin(yaw) * 1.3 + Math.cos(yaw) * 0.8, 0, pp.z - Math.cos(yaw) * 1.3 - Math.sin(yaw) * 0.8);
    if (!pet.P.fly && ctx.collide && ctx.collide.navBlocked && ctx.collide.navBlocked(v.x, v.z, 0.28)) v.set(pp.x, 0, pp.z);
    const dx = v.x - R.position.x, dz = v.z - R.position.z, d = Math.hypot(dx, dz);
    if (d > 45 || (d > 21 && (!pet.nav || ((!pet.nav.path || !pet.nav.path.length) && !pet.nav.req)))) { R.position.set(v.x, pp.y, v.z); if (pet.nav) { if (pet.nav.req) { pet.nav.req.cancel(); pet.nav.req = null; } pet.nav.x = v.x; pet.nav.z = v.z; pet.nav.path = null; pet.nav.stuckT = 0; } return; }
    if (!pet.P.fly && ctx.collide && ctx.collide.stepNavAgent) {
      if (!pet.nav) pet.nav = { x: R.position.x, z: R.position.z, rot: pet.rot };
      else { pet.nav.x = R.position.x; pet.nav.z = R.position.z; }
      const stN = ctx.collide.stepNavAgent(pet.nav, v.x, v.z, R.position.y, pet.P.sp || 6, dt, { radius: Math.max(0.24, pet.P.size * 0.45), arriveR: 0.6 });
      R.position.x = stN.x; R.position.z = stN.z; pet.sp = stN.sp; pet.rot = stN.rot;
      if (pet.sp > 0.05) pet.anim.play(pet.sp > 3 ? pet.P.run : pet.P.walk, 0.25); else pet.anim.play(pet.P.idle, 0.4);
    } else {
      const want = d > 0.6 ? Math.min(pet.P.sp || 6, d * 2.2) : 0; pet.sp += (want - pet.sp) * Math.min(1, dt * 5);
      if (pet.sp > 0.05) { pet.rot = Math.atan2(dx, dz); R.position.x += Math.sin(pet.rot) * pet.sp * dt; R.position.z += Math.cos(pet.rot) * pet.sp * dt; pet.anim.play(pet.sp > 3 ? pet.P.run : pet.P.walk, 0.25); }
      else pet.anim.play(pet.P.idle, 0.4);
    }
    R.rotation.y += (((pet.rot - R.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 8);
    if (pet.P.fly) {                       // cú: lượn trên vai, nhấp nhô, nghiêng theo hướng bay
      pet.hop += dt; pet.anim.update(dt); const want = pp.y + (pet.P.flyH || 1.75) + Math.sin(pet.hop * 2.4) * (pet.P.flyA || 0.12);
      R.position.y += (want - R.position.y) * Math.min(1, dt * 4); R.rotation.z = Math.sin(pet.hop * 1.3) * 0.12 - Math.min(0.3, pet.sp * 0.05);
      return;
    }
    const gy = Math.max(ctx.terrain.heightAt(R.position.x, R.position.z), ctx.groundExtra ? ctx.groundExtra(R.position.x, R.position.z, pp.y + 0.5) : -99);
    R.position.y += (Math.min(gy, pp.y + 0.6) - R.position.y) * Math.min(1, dt * 10);
    if (!(pet.P.still && pet.sp <= 0.05)) pet.anim.update(dt);   // rùa đứng yên: dừng bước
  }
  const count = id => st.bag[id] || 0;
  const addItem = (id, n = 1) => { st.bag[id] = Math.max(0, count(id) + n); if (!st.bag[id]) delete st.bag[id]; save(); };
  return { update, give, equip, own, count, addItem, refreshArt, lookIds, spawnPet, get pet() { return pet; }, get artKey() { return art.key; }, get eq() { return st.eq; }, get owned() { return st.own.slice(); }, get bag() { return { ...st.bag }; } };
}
