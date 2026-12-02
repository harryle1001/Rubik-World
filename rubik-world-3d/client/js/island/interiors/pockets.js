// interiors/pockets.js — QUẢN LÝ "PHÒNG TÚI" cho nội thất vào được (tiệm thị trấn, nhà ga, sảnh sân bay…).
// Kỹ thuật như Toà học tập: nội thất dựng ở vùng biển xa (ngoài tầm nhìn 296 m của đảo, hộp tối bao quanh) → khi ở trong,
// đảo tự bị cắt khỏi khung hình, chỉ vẽ đúng 1 phòng. Phòng ẩn khi ở ngoài; tới gần cửa ≤ 34 m thì dựng sẵn dần qua nhiều khung
// (ctx.slice, generator) → bước vào không khựng; ra xa ≥ 144 m quá 21 s thì dỡ hẳn (freeAll + gỡ hộp/sàn) để trả bộ nhớ.
// def: { id, name, icon, door: { x, z, ry } (cửa ngoài trời, ry = hướng mặt tiền nhìn ra), origin: [x, z] (gốc túi), y (cao sàn),
//        spawn: [x, z, yaw] (cục bộ), exit: [x, z, r] (cục bộ: đứng vào là ra), build: function*(K, ctx) }
import * as THREE from 'three';
import { roomKit, tickCut, offerSpots } from './build.js';
import { freeAll } from '../free.js';
import { TOWN_Y } from '../layout.js';

const NEAR = 34, FAR = 144, IDLE_S = 21;
export function createPockets(ctx) {
  const defs = [], st = new Map();   // id → { g, K, it, ready, far }
  let cur = null, back = null;
  const add = def => { defs.push(def); return def; };
  function* make(def) {
    const g = new THREE.Group(); g.name = 'pocket-' + def.id; g.position.set(def.origin[0], def.y ?? TOWN_Y, def.origin[1]); g.visible = false; ctx.scene.add(g);
    const K = roomKit(ctx, g, 'pk-' + def.id); yield;
    yield* def.build(K, ctx);
    const vb = new THREE.Mesh(new THREE.BoxGeometry(def.void[0], def.void[1], def.void[2]), new THREE.MeshBasicMaterial({ color: '#3a3140', side: THREE.BackSide, fog: false }));
    vb.position.set(def.void[3] || 0, def.void[1] / 2 - 0.4, def.void[4] || 0); vb.name = 'pocket-void'; vb.userData.noCamOcc = true; vb.userData.noCollide = true; g.add(vb);
    yield;
    const ready = K.finish({ wallCollide: def.wallCollide });
    return { g, K, ready, far: 0 };
  }
  const drain = it => { let r; while (!(r = it.next()).done); return r.value; };
  function ensure(def) {
    const s = st.get(def.id);
    if (s && s.g) return s;
    const t0 = performance.now(), v = drain((s && s.it) || make(def)); st.set(def.id, v); console.info('[pocket] dựng', def.id, Math.round(performance.now() - t0), 'ms'); return v;
  }
  function pre(def) {
    if (st.has(def.id) || !ctx.slice) return;
    const it = make(def), t0 = performance.now(); st.set(def.id, { it });
    ctx.slice(it).then(v => { const s = st.get(def.id); if (v && s && s.it === it) { st.set(def.id, v); console.info('[pocket] dựng trước', def.id, Math.round(performance.now() - t0), 'ms (chia khung)'); } }).catch(() => {});
  }
  function unload(def) {
    const s = st.get(def.id); if (!s || !s.g) return;
    s.K.unlink(); ctx.scene.remove(s.g); freeAll(s.g); st.delete(def.id); console.info('[pocket] dỡ', def.id);
  }
  function enter(def) {
    const s = ensure(def), P = ctx.player; if (P.vehicle && P.exitVehicle) P.exitVehicle();
    const d = def.door, ox = Math.sin(d.ry), oz = Math.cos(d.ry);
    back = [d.x + ox * 1.9, d.z + oz * 1.9, d.ry];
    s.g.visible = true; cur = def;
    P.teleport(s.g.position.x + def.spawn[0], s.g.position.z + def.spawn[1], s.g.position.y); P.cam.yaw = def.spawn[2]; P.cam.pitch = Math.max(P.cam.pitch, 0.5); P.snapCamera && P.snapCamera();
    ctx.indoor = { name: def.name, pocket: def.id };
    ctx.toast && ctx.toast(`${def.icon || '🚪'} <b>${def.name}</b>${def.hint ? '<br><small>' + def.hint + '</small>' : ''}`, 3800); ctx.sfx && ctx.sfx('open');
  }
  function exit() {
    const s = cur && st.get(cur.id); if (s && s.g) s.g.visible = false; cur = null; if (ctx.indoor && ctx.indoor.pocket) ctx.indoor = null;
    if (back) { const P = ctx.player; P.teleport(back[0], back[1], TOWN_Y); P.cam.yaw = back[2] + Math.PI; P.snapCamera && P.snapCamera(); }
  }
  function update(dt) {
    const p = ctx.player.pos;
    if (cur) {
      const s = st.get(cur.id), o = s.g.position, lx = p.x - o.x, lz = p.z - o.z;
      if (Math.abs(lx) > 80 || Math.abs(lz) > 80) { s.g.visible = false; cur = null; if (ctx.indoor && ctx.indoor.pocket) ctx.indoor = null; return; }   // bị dịch chuyển đi nơi khác
      const [ex, ez, er] = cur.exit; if (Math.hypot(lx - ex, lz - ez) < er) { exit(); return; }
      tickCut(ctx); offerSpots(ctx, s.K.spots);
      return;
    }
    for (const def of defs) {
      const d = def.door, dx = p.x - d.x, dz = p.z - d.z, dist = Math.hypot(dx, dz), s = st.get(def.id);
      if (dist < NEAR && Math.abs(p.y - TOWN_Y) < 4) pre(def);
      if (s && s.g) { if (dist > FAR) { s.far += dt; if (s.far > IDLE_S) unload(def); } else s.far = 0; }
      if (dist < 2.4 && !ctx.player.vehicle && Math.abs(p.y - TOWN_Y) < 1.5) ctx.offer && ctx.offer(`${def.icon || '🚪'} Vào ${def.name}`, () => enter(def), 2);
    }
  }
  return ctx.pockets = { add, update, enter, exit, defs, get cur() { return cur; }, state: st };
}
