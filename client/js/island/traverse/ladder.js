// traverse/ladder.js — THANG LEO & THANG DÂY: đi vào chân thang (hoặc nút 🪜) → bám thang; ↑/W leo lên, ↓/S leo xuống,
// tới đỉnh tự bước lên sàn, tới chân thì đứng xuống (hoặc thả xuống nước bơi), Nhảy = buông tay.
// Đặt thang: T.addLadder({ x, z, fx, fz, y0, y1, rope }) — (x, z) chân thang sát mép, (fx, fz) hướng mặt khi leo (nhìn vào vách/sàn).
// T.ladderAtEdge({ x, z, ox, oz, rope }) — từ điểm (x, z) trên sàn đi ra theo (ox, oz) tới mép rơi > 0,6 m → đặt thang ở mép đó.
// Hình: greybox gộp 1 lưới/thang (2 tay vịn + bậc cách 0,3 m ≈ φ/5,4); thang dây: dây thừng + bậc gỗ, khẽ đung đưa.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PHI } from '../layout.js';
import { CFG } from '../config.js';

const W = CFG.island.waterLevel, SPD = PHI, RUNG = 0.3, OFF = 0.38;   // leo φ ≈ 1,6 m/s · bậc 0,3 m · người cách thang 0,38 m
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAT = { wood: new THREE.MeshLambertMaterial({ color: '#8a5a34' }), rope: new THREE.MeshLambertMaterial({ color: '#c8a46a' }) };

export function createLadders(ctx, T) {
  const pl = ctx.player, list = T.ladders = [];
  const root = new THREE.Group(); root.name = 'tr-ladders'; ctx.scene.add(root);

  function mesh(L) {
    const H = L.y1 - L.y0 + (L.rope ? 0.15 : 0.9), w = 0.5, gs = [], rx = -L.fz, rz = L.fx;   // r: ngang thang
    const put = (g, x, y, z, ry = 0) => { g.rotateY(ry); g.translate(x, y, z); gs.push(g); };
    for (const s of [-1, 1]) put(L.rope ? new THREE.CylinderGeometry(0.025, 0.025, H, 5) : new THREE.BoxGeometry(0.07, H, 0.07), s * w / 2, H / 2, 0);
    for (let y = 0.25; y < L.y1 - L.y0 + 0.05; y += RUNG) put(new THREE.BoxGeometry(w, L.rope ? 0.05 : 0.06, L.rope ? 0.07 : 0.06), 0, y, 0);
    const g = mergeGeometries(gs); for (const x of gs) x.dispose();
    const m = new THREE.Mesh(g, L.rope ? MAT.rope : MAT.wood); m.castShadow = true; m.name = 'tr-ladder';
    m.position.set(L.x, L.y0, L.z); m.rotation.y = Math.atan2(-rz, rx); root.add(m); L.mesh = m;
  }
  T.addLadder = o => {
    const n = Math.hypot(o.fx, o.fz) || 1, L = { ...o, fx: o.fx / n, fz: o.fz / n };
    L.sx = L.x - L.fx * OFF; L.sz = L.z - L.fz * OFF;   // chỗ người bám (ngoài thang)
    L.tx = L.x + L.fx * 0.55; L.tz = L.z + L.fz * 0.55;  // chỗ bước lên sàn ở đỉnh
    mesh(L); list.push(L); return L;
  };
  T.ladderAtEdge = o => {
    const L = T.ledge, n = Math.hypot(o.ox, o.oz) || 1, ox = o.ox / n, oz = o.oz / n, y = L.supAt(o.x, o.z, 99);
    for (let s = 0; s < 40; s += 0.1) { const x = o.x + ox * s, z = o.z + oz * s, h = L.supAt(x, z, y + 0.5);
      if (h < y - 0.6) { const ex = x - ox * 0.05, ez = z - oz * 0.05, fl = ctx.terrain.heightAt(ex + ox * 0.3, ez + oz * 0.3);
        return T.addLadder({ x: ex + ox * 0.12, z: ez + oz * 0.12, fx: -ox, fz: -oz, y0: Math.max(fl, W - 1.6), y1: y, rope: o.rope, name: o.name }); } }
    return null;
  };

  // ---------- leo ----------
  function climb(L, y) {
    const P = pl.pos, s0 = P.clone(); let ph = 0, top = -1, sway = 0, enter = 0;   // enter: trượt mượt từ chỗ đứng vào thang (≈ 1/φ² s)
    const face = Math.atan2(L.fx, L.fz);
    return {
      name: 'ladder', ground: true, k: 0, L,   // bám thang = đứng vững (nút Nhảy = buông tay, không bung diều)
      step(dt) {
        if (top >= 0) {   // bước lên sàn ở đỉnh (≈ 1/φ s)
          top = Math.min(1, top + dt / (1 / PHI)); const u = top * top * (3 - 2 * top);
          P.x = L.sx + (L.tx - L.sx) * u; P.z = L.sz + (L.tz - L.sz) * u; P.y = Math.min(L.y1, y + (L.y1 + 0.05 - y) * Math.min(1, top * 1.8)); this.k = 1;
          if (top >= 1) { P.y = L.y1; this.ground = true; T.end(this, { vx: L.fx, vz: L.fz }); }
          return;
        }
        const mv = T.mx * L.fx + T.mz * L.fz, up = T.hold ? T.hold : T.mag > 0.15 && Math.abs(mv) > 0.3 ? clamp(mv * 1.4, -1, 1) : 0;   // đẩy vào thang = lên, kéo ra = xuống (không phụ thuộc góc camera)
        if (T.jumpReq || pl.input.jump) { T.jumpReq = false; pl.input.jump = false; T.end(this, { vx: -L.fx * 2.5, vz: -L.fz * 2.5, vy: 3, cool: 0.6 }); return; }   // buông tay
        y += up * SPD * dt; ph += up * SPD * dt / RUNG * Math.PI; sway += dt;
        if (y >= L.y1 - 1.05 && up > 0) { y = L.y1 - 1.05; top = 0; ctx.sfx && ctx.sfx('step'); }
        if (y <= L.y0 && up < 0) {   // chân thang: đứng xuống đất hoặc thả xuống nước
          y = L.y0; const g = T.ledge.supAt(L.sx, L.sz, y + 0.3); this.ground = g > W - 0.3; T.end(this, { vx: -L.fx * 0.8, vz: -L.fz * 0.8, cool: 0.6 }); P.y = Math.max(g, Math.min(y, P.y)); return; }
        y = Math.max(y, L.y0); const sw = L.rope ? Math.sin(sway * 1.7) * 0.04 : 0;
        P.x = L.sx - L.fz * sw; P.z = L.sz + L.fx * sw; P.y = y; this.k = (y - L.y0) / (L.y1 - L.y0); this.ph = ph;
        if (enter < 1) { enter = Math.min(1, enter + dt * PHI ** 2); const u = enter * enter * (3 - 2 * enter); P.x = s0.x + (P.x - s0.x) * u; P.y = s0.y + (P.y - s0.y) * u; P.z = s0.z + (P.z - s0.z) * u; }
        pl.setRot(face); if (Math.abs(up) > 0.1 && Math.floor(ph / Math.PI) !== Math.floor((ph - up * SPD * dt / RUNG * Math.PI) / Math.PI)) ctx.sfx && ctx.sfx('step');
        if (L.mesh && L.rope) L.mesh.rotation.z = sw * 0.5;
      },
      anim(hero) { hero.anim.play(top >= 0 && hero.anim.has('Interact') ? 'Interact' : hero.set.idle, 0.15); },
      pose(hero, w, ap) {   // tay chân luân phiên: tay trái lên khi chân phải lên
        if (top >= 0) { const b = Math.sin(Math.PI * top); ap({ armL: -2.2 * (1 - top), armR: -2.2 * (1 - top), legL: -1.4 * b, shinL: 1.8 * b, spine: 0.35 * b }, w); return; }
        const s = Math.sin(ph || 0);
        ap({ armL: -2.5 - 0.45 * s, armR: -2.5 + 0.45 * s, foreL: -0.5, foreR: -0.5, legL: -0.7 + 0.55 * s, legR: -0.7 - 0.55 * s, shinL: 0.9 - 0.5 * s, shinR: 0.9 + 0.5 * s }, w);
      },
    };
  }

  const btnL = { id: 'ladder', icon: '🪜', text: 'Leo thang', key: 'KeyW', prio: 5, ownKey: true };   // máy tính: đi vào thang là bám
  const btnU = { id: 'lup', icon: '⬆', text: 'Lên', key: 'KeyW', prio: 6, ownKey: true }, btnD = { id: 'ldn', icon: '⬇', text: 'Xuống', key: 'KeyS', prio: 5, ownKey: true };
  let hold = 0;   // nút ⬆/⬇ trên điện thoại (giữ)
  btnU.fn = d => { if (d) hold = 1; }; btnU.up = () => { if (hold > 0) hold = 0; };
  btnD.fn = d => { if (d) hold = -1; }; btnD.up = () => { if (hold < 0) hold = 0; };
  return T.use({
    pre() {
      const A = T.act;
      if (A && A.name === 'ladder') {
        if (pl.input.jump) T.jumpReq = true;   // Nhảy = buông tay (player.js xoá input.jump trước khi act.step chạy)
        T.hold = hold;
        if (CFG.isMobile || matchMedia('(pointer:coarse)').matches) { T.offer(btnU); T.offer(btnD); }
        return;
      }
      hold = 0; T.hold = 0;
      if (A || pl.vehicle || pl.frozen || !list.length) return;
      const P = pl.pos, D = ctx.dive, swim = !!(D && D.swimming);
      for (const L of list) {
        const dx = P.x - L.sx, dz = P.z - L.sz; if (dx * dx + dz * dz > 6) continue;
        const along = dx * -L.fz + dz * L.fx, back = -(dx * L.fx + dz * L.fz);   // ngang thang · lùi ra khỏi thang
        const mv = T.mx * L.fx + T.mz * L.fz;
        // dưới chân thang / đang bơi cạnh thang → đi vào thang
        const low = P.y >= L.y0 - 1.6 && P.y <= L.y1 - 1.1 && Math.abs(along) < 0.6 && back > -0.3 && back < 0.9;
        // đứng trên sàn ở đỉnh, đi ra phía mép thang → leo xuống
        const tdx = P.x - L.tx, tdz = P.z - L.tz, high = Math.abs(P.y - L.y1) < 0.35 && tdx * tdx + tdz * tdz < 0.8 * 0.8;
        if (!low && !high) continue;
        const go = () => T.start(climb(L, low ? clamp(P.y, L.y0, L.y1 - 1.1) : L.y1 - 1.1));
        btnL.fn = d => d && go(); btnL.text = high ? 'Xuống thang' : 'Leo thang'; T.offer(btnL);
        if (T.mag > 0.3 && (low ? mv > 0.55 : mv < -0.55) && (low || pl.grounded || swim)) go();
        return;
      }
    },
  });
}
