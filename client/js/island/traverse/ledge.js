// traverse/ledge.js — LEO MÉP & NHẢY RÀO (thiết kế riêng cho Đảo Rubik).
// - Leo mép: đi/chạy vào bờ, bến, bậc đá, nóc hộp cao 0,6–1,6 m (dưới nước: tới 2,4 m) → bám mép, đu người lên, bước lên mặt.
// - Nhảy rào (vault): chạy vào hàng rào/ghế/tường thấp 0,35–1,25 m, dày ≤ 0,9 m → chống tay vọt qua, giữ đà chạy.
// Dò bằng mẫu dọc hướng đi (5 mẫu, không cấp phát): mặt đỡ (địa hình + groundExtra + nóc hộp) và lưới va chạm chung (collide.js).
// Số đo theo φ: thời gian leo 1/φ ≈ 0,62 s (+ theo độ cao), nhảy rào 1/φ² ≈ 0,38–0,62 s; mép quá 1,6 m thì phải dùng thang.
import { PHI } from '../layout.js';
import { CFG } from '../config.js';

const W = CFG.island.waterLevel, Q = 32;   // Q: lượng tử độ cao của collide.js (1/32 m)
const LAND = [0.6, 1.6], WATER = [0.25, 2.4], VAULT = [0.35, 1.25];
const ease = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createLedge(ctx, T) {
  const { terrain } = ctx, pl = ctx.player;
  // mặt đứng được cao nhất tại (x, z) mà ≤ yq (địa hình, sàn/bến/cầu groundExtra, nóc hộp)
  const supAt = (x, z, yq) => {
    let h = terrain.heightAt(x, z); if (ctx.groundExtra) { const e = ctx.groundExtra(x, z, yq - 1.1); if (e > h) h = e; }
    const B = ctx.grid ? ctx.grid.near(x, z).boxes : ctx.boxes || [];
    for (const b of B) if (b.top <= yq && b.top > h && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) h = b.top;
    return h;
  };
  // có vật (tường, mái, cột) chiếm chỗ thân người đứng ở (x, z) trên mặt y?
  const roomAt = (x, z, y) => {
    if (ctx.collide && ctx.collide.blocked(x, z, y, y)) return false;
    const B = ctx.grid ? ctx.grid.near(x, z).boxes : ctx.boxes || [];
    for (const b of B) if (b.top > y + 0.5 && x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3) return false;
    return true;
  };

  // ---------- LEO MÉP ----------
  function probeMantle(px, pz, dx, dz, y0, water) {
    const [lo, hi] = water ? WATER : LAND, base = water ? W - 0.3 : y0, yq = base + hi + 0.05;
    let prev = supAt(px + dx * 0.1, pz + dz * 0.1, yq);
    for (let s = 0.3; s <= 0.95; s += 0.2) {
      const x = px + dx * s, z = pz + dz * s, h = supAt(x, z, yq), d = h - base;
      if (d > lo - 0.05 && h - prev > 0.35) {   // mép đứng (chênh > 0,35 m trong 0,2 m ≈ vách > 60°), không phải dốc thoải
        if (d > hi) return null;
        if (water && h < W + 0.2) return null;
        const lx = x + dx * 0.45, lz = z + dz * 0.45, h2 = supAt(lx, lz, yq);
        if (Math.abs(h2 - h) > 0.35) return null;   // mặt trên phải đủ rộng (không phải cọc/cột mảnh)
        if (!roomAt(lx, lz, h) || !roomAt(x + dx * 0.1, z + dz * 0.1, h)) return null;   // trên mép có tường/mái chắn → không leo
        return { ex: x - dx * 0.2, ez: z - dz * 0.2, top: h, lx, lz, d };
      }
      if (h > prev) prev = h;
    }
    return null;
  }
  function mantle(p, dx, dz, water) {
    const P = pl.pos, y0 = P.y, dur = (water ? 0.85 : 1 / PHI) + 0.25 * p.d / 1.6;
    const ax = p.ex - dx * 0.3, az = p.ez - dz * 0.3, x0 = P.x, z0 = P.z;   // chỗ bám: lưng cách vách ~0,3 m (không xuyên vách)
    let t = 0;
    pl.setRot(Math.atan2(dx, dz)); ctx.sfx && ctx.sfx('jump');
    return {
      name: 'mantle', ground: true, k: 0,   // ground: player.js coi như đứng đất (không hiện nút 🪁 Bung diều, không bật diều khi bấm Nhảy)
      step(dt) {
        t += dt / dur; const k = this.k = Math.min(1, t);
        if (k < 0.55) { const u = ease(k / 0.55); P.x = x0 + (ax - x0) * u; P.z = z0 + (az - z0) * u; P.y = y0 + (p.top - y0) * (u * u * (2 - u)) - 0.05 * (1 - u); }
        else { const u = ease((k - 0.55) / 0.45); P.x = ax + (p.lx - ax) * u; P.z = az + (p.lz - az) * u; P.y = p.top; }
        pl.setRot(Math.atan2(dx, dz));
        if (k >= 1) { this.ground = true; T.end(this, { vx: dx * 1.5, vz: dz * 1.5 }); }
      },
      anim(hero) { hero.anim.play(this.k < 0.55 ? hero.set.jump : hero.anim.has('Interact') ? 'Interact' : hero.set.idle, 0.12); },
      pose(hero, w, ap) {   // pha 1: hai tay vươn bám mép, chân đạp vách · pha 2: co gối bước lên, lưng chúi
        const k = this.k, a = clamp(1 - Math.abs(k - 0.4) / 0.4, 0, 1), b = clamp((k - 0.45) / 0.3, 0, 1) * clamp((1 - k) / 0.25, 0, 1);
        ap({ armL: -2.7 * a - 0.6 * b, armR: -2.7 * a - 0.6 * b, foreL: -0.3 * a, foreR: -0.3 * a, legL: -0.5 * a - 1.5 * b, shinL: 0.7 * a + 1.9 * b, legR: -0.2 * a - 0.4 * b, shinR: 0.5 * a + 0.6 * b, spine: 0.15 * a + 0.4 * b }, w);
        hero.model.rotation.x += 0.25 * b;
      },
    };
  }

  // ---------- NHẢY RÀO ----------
  function probeVault(px, pz, dx, dz, y0) {
    const C = ctx.collide; if (!C) return null;
    let top = -1, sA = -1, sB = -1, free = 0;
    for (let s = 0.4; s <= 2.2; s += 0.125) {
      const x = px + dx * s, z = pz + dz * s, ci = Math.floor(x / C.CS), cj = Math.floor(z / C.CS), a = C.cellAt(ci, cj);
      let hit = false;
      if (a) { const i = C.idx(ci, cj);
        for (let k = 0; k < 4; k += 2) { if (a[i + k] > a[i + k + 1]) continue; const l = a[i + k] / Q + (C.cb || 0), h = a[i + k + 1] / Q + (C.cb || 0);   /* lưới lưu độ cao tương đối gốc chunk */
          if (h <= y0 + VAULT[0] || l >= y0 + 2.0) continue;          // vật thấp bước qua / treo trên đầu
          if (h > y0 + VAULT[1] || l > y0 + 0.6) return null;           // tường cao hoặc thanh ngang giữa người (lan can) → không nhảy
          hit = true; if (h > top) top = h; } }
      if (hit) { if (sA < 0) { if (s > 0.8) return null; sA = s; } sB = s; free = 0; continue; }
      if (sA < 0) continue;
      if (++free >= 3) {   // 3 ô trống liền nhau sau vật cản → chỗ đáp
        if (sB - sA > 0.9) return null;
        const ls = sB + 1 / PHI, lx = px + dx * ls, lz = pz + dz * ls, g = supAt(lx, lz, y0 + 0.8);
        if (Math.abs(g - y0) > 0.35 || (g < W - 0.3 && !ctx.dive)) return null;   // đáp xuống mặt ngang chân (cao hơn thì là bậc/mép → leo)
        if (!roomAt(lx, lz, g)) return null;
        // chỗ đáp phải đủ cho cả người (2 bên ± 0,4 m) và còn lối đi tiếp ≥ 1,35 m: khe hẹp giữa vành bồn cây và gốc cây → nhảy vào kẹt cứng không ra được
        for (const [ox, oz] of [[-dz * 0.4, dx * 0.4], [dz * 0.4, -dx * 0.4], [-dx * 0.35, -dz * 0.35], [dx * 0.45, dz * 0.45], [dx * 0.9, dz * 0.9], [dx * 1.35, dz * 1.35]]) if (!roomAt(lx + ox, lz + oz, g) || Math.abs(supAt(lx + ox, lz + oz, y0 + 0.8) - g) > 0.35) return null;
        // không nhảy xuyên tường/cột/cây dọc đường nhảy tới chỗ đáp
        for (let t = 0.25; t <= ls + 0.45; t += 0.15) {
          const tx = px + dx * t, tz = pz + dz * t, ti = Math.floor(tx / C.CS), tj = Math.floor(tz / C.CS);
          const near = ctx.grid ? ctx.grid.near(tx, tz) : null;
          const boxes = near ? near.boxes : (ctx.boxes || []);
          for (const b of boxes) { if (b.top > y0 + VAULT[1] && tx > b.x0 - 0.32 && tx < b.x1 + 0.32 && tz > b.z0 - 0.32 && tz < b.z1 + 0.32) return null; }
          const cols = near ? near.cols : (ctx.colliders || []);
          for (const q of cols) { const rx = tx - q.x, rz = tz - q.z; if (rx * rx + rz * rz < (q.r + 0.28) * (q.r + 0.28)) return null; }
          if (t > sB + 0.08) {
            const ta = C.cellAt(ti, tj);
            if (ta) { const k0 = C.idx(ti, tj); for (let k = 0; k < 4; k += 2) { if (ta[k0 + k] > ta[k0 + k + 1]) continue; const l = ta[k0 + k] / Q + (C.cb || 0), h = ta[k0 + k + 1] / Q + (C.cb || 0); if (h > y0 + VAULT[1] && l < y0 + 2.0) return null; } }
          }
        }
        return { top, lx, lz, g, ls };
      }
    }
    return null;
  }
  function vault(p, dx, dz, speed) {
    const P = pl.pos, x0 = P.x, z0 = P.z, y0 = P.y, dur = clamp(p.ls / Math.max(speed, 4.5), 1 / PHI ** 2, 1 / PHI), side = Math.random() < 0.5 ? -1 : 1;
    let t = 0; pl.setRot(Math.atan2(dx, dz)); ctx.sfx && ctx.sfx('jump');
    return {
      name: 'vault', ground: true, k: 0,
      step(dt) {
        t += dt / dur; const k = this.k = Math.min(1, t), m = y0 + (p.g - y0) * k;
        P.x = x0 + (p.lx - x0) * k; P.z = z0 + (p.lz - z0) * k;
        P.y = m + Math.max(0, p.top + 0.12 - (y0 + p.g) / 2) * Math.sin(Math.PI * k) ** 0.7;
        pl.setRot(Math.atan2(dx, dz));
        if (k >= 1) { this.ground = true; P.y = p.g; T.end(this, { vx: dx * speed, vz: dz * speed }); }
      },
      anim(hero) { hero.anim.play(hero.anim.has('Jump_Idle') ? 'Jump_Idle' : hero.set.jump, 0.08); },
      pose(hero, w, ap) {   // chống 1 tay lên rào, 2 chân co nghiêng sang bên, người nghiêng
        const s = Math.sin(Math.PI * this.k);
        ap({ armL: side < 0 ? -1.0 * s : -0.3 * s, armR: side > 0 ? -1.0 * s : -0.3 * s, armOutL: 0.6 * s, armOutR: 0.6 * s, legL: -1.3 * s, shinL: 1.7 * s, legR: -1.1 * s, shinR: 1.5 * s, spine: 0.2 * s }, w);
        hero.model.rotation.z += side * 0.45 * s;
      },
    };
  }

  // gọi mỗi khung từ traverse.pre: trả về hành động mới hoặc null
  function probe(dx, dz, speed, swimming) {
    const P = pl.pos, m = probeMantle(P.x, P.z, dx, dz, P.y, swimming);
    if (m) return mantle(m, dx, dz, swimming);
    if (swimming || speed < CFG.player.walk * 1.2 || T.crouch) return null;   // nhảy rào chỉ khi CHẠY vào (docs/traverse.md); đi bộ va ghế/thùng rác thì bị chặn như vật thường
    const v = probeVault(P.x, P.z, dx, dz, P.y);
    return v ? vault(v, dx, dz, speed) : null;
  }
  return { probe, supAt, roomAt, mantle, probeMantle };
}
