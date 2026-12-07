// interiors/pockets.js — QUẢN LÝ "PHÒNG TÚI" cho nội thất vào được (tiệm thị trấn, nhà ga, sảnh sân bay…).
// Kỹ thuật như Toà học tập: nội thất dựng ở vùng biển xa (ngoài tầm nhìn 296 m của đảo, hộp tối bao quanh) → khi ở trong,
// đảo tự bị cắt khỏi khung hình, chỉ vẽ đúng 1 phòng. Phòng ẩn khi ở ngoài; tới gần cửa ≤ 34 m thì dựng sẵn dần qua nhiều khung
// (ctx.slice, generator) → bước vào không khựng; ra xa ≥ 144 m quá 21 s thì dỡ hẳn (freeAll + gỡ hộp/sàn) để trả bộ nhớ.
// def: { id, name, icon, door: { x, z, ry, y } (cửa ngoài trời, ry = hướng mặt tiền nhìn ra, y = cao độ nền cửa), origin: [x, z] (gốc túi),
//        y (cao sàn túi), spawn: [x, z, yaw] (cục bộ), exit: [x, z, r] (cục bộ: đứng vào là ra), build: function*(K, ctx) }
//        Nhiều cửa: doors: [door…], spawns: [spawn…], exits: [[x, z, r, i]…] (ra ở cửa ngoài thứ i).
import * as THREE from 'three';
import { roomKit, tickCut, offerSpots } from './build.js';
import { freeAll } from '../free.js';
import { TOWN_Y } from '../layout.js';

const NEAR = 34, FAR = 144, IDLE_S = 21;
export function createPockets(ctx) {
  const defs = [], st = new Map();   // id → { g, K, it, ready, far }
  let cur = null, back = null;
  const add = def => { def.doors = def.doors || [def.door]; def.spawns = def.spawns || [def.spawn]; def.exits = def.exits || [[...def.exit, 0]]; defs.push(def); return def; };
  const dy = d => d.y ?? TOWN_Y;
  function* make(def) {
    const g = new THREE.Group(); g.name = 'pocket-' + def.id; g.position.set(def.origin[0], def.y ?? TOWN_Y, def.origin[1]); g.visible = false; ctx.scene.add(g);
    const K = roomKit(ctx, g, 'pk-' + def.id); yield;
    yield* def.build(K, ctx);
    const vb = new THREE.Mesh(new THREE.BoxGeometry(def.void[0], def.void[1], def.void[2]), new THREE.MeshBasicMaterial({ color: '#3a3140', side: THREE.BackSide, fog: false }));
    vb.position.set(def.void[3] || 0, def.void[1] / 2 - 0.4, def.void[4] || 0); vb.name = 'pocket-void'; vb.userData.noCamOcc = true; vb.userData.noCollide = true; g.add(vb);
    yield;
    if (def.rotSun !== undefined) K.rotSun = def.rotSun;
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
    ctx.slice(it).then(v => { const s = st.get(def.id); if (v && s && s.it === it) { st.set(def.id, v); if (ctx.prewarm) ctx.prewarm(v.g); console.info('[pocket] dựng trước', def.id, Math.round(performance.now() - t0), 'ms (chia khung)'); } }).catch(() => {});
  }
  function unload(def) {
    const s = st.get(def.id); if (!s || !s.g) return;
    s.K.unlink(); ctx.scene.remove(s.g); freeAll(s.g); st.delete(def.id); console.info('[pocket] dỡ', def.id);
  }
  const outOf = d => [d.x + Math.sin(d.ry) * 1.9, d.z + Math.cos(d.ry) * 1.9, d.ry, dy(d)];
  function enter(def, i = 0) {
    const s = ensure(def), P = ctx.player; if (P.vehicle && P.exitVehicle) P.exitVehicle();
    back = outOf(def.doors[i]); const sp = def.spawns[i] || def.spawns[0];
    s.g.visible = true; cur = def;
    if (ctx.prewarm) { ctx.zoneBusy = (ctx.zoneBusy || 0) + 1; ctx.prewarm(s.g).then(ctx.settle).finally(() => { ctx.zoneBusy--; }); }
    P.teleport(s.g.position.x + sp[0], s.g.position.z + sp[1], s.g.position.y); P.cam.yaw = sp[2]; P.cam.pitch = Math.max(P.cam.pitch, 0.5); P.snapCamera && P.snapCamera();
    ctx.indoor = { name: def.name, pocket: def.id };
    ctx.toast && ctx.toast(`${def.icon || '🚪'} <b>${def.name}</b>${def.hint ? '<br><small>' + def.hint + '</small>' : ''}`, 3800); ctx.sfx && ctx.sfx('open');
  }
  function exit() {
    const s = cur && st.get(cur.id); if (s && s.g) s.g.visible = false; cur = null; if (ctx.indoor && ctx.indoor.pocket) ctx.indoor = null;
    if (back) { const P = ctx.player; P.teleport(back[0], back[1], back[3]); P.cam.yaw = back[2] + Math.PI; P.snapCamera && P.snapCamera(); }
  }
  function update(dt) {
    const p = ctx.player.pos;
    if (cur) {
      const s = st.get(cur.id), o = s.g.position, lx = p.x - o.x, lz = p.z - o.z;
      if (Math.abs(lx) > 80 || Math.abs(lz) > 80) { s.g.visible = false; cur = null; if (ctx.indoor && ctx.indoor.pocket) ctx.indoor = null; return; }   // bị dịch chuyển đi nơi khác
      for (const [ex, ez, er, i] of cur.exits) if (Math.hypot(lx - ex, lz - ez) < er) { back = outOf(cur.doors[i || 0]); exit(); return; }
      tickCut(ctx); offerSpots(ctx, s.K.spots); s.K.tick && s.K.tick(); cur.tick && cur.tick(s, p.y - o.y);
      return;
    }
    for (const def of defs) {
      const s = st.get(def.id); let near = 1e9;
      def.doors.forEach((d, i) => {
        const dist = Math.hypot(p.x - d.x, p.z - d.z); near = Math.min(near, dist);
        if (dist < NEAR && Math.abs(p.y - dy(d)) < 4) pre(def);
        if (dist < 2.4 && !ctx.player.vehicle && Math.abs(p.y - dy(d)) < 1.5) ctx.offer && ctx.offer(`${def.icon || '🚪'} Vào ${def.name}`, () => enter(def, i), 2);
      });
      if (s && s.g) { if (near > FAR) { s.far += dt; if (s.far > IDLE_S) unload(def); } else s.far = 0; }
    }
  }
  return ctx.pockets = { add, update, enter, exit, defs, get cur() { return cur; }, state: st };
}
