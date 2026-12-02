// traverse/crouch.js — NGỒI XỔM / ĐI RÓN RÉN & TRƯỢT DỐC CÁT/CỎ.
// - Rón rén (phím C bật/tắt, giữ Ctrl; điện thoại: nút 🐾 hiện khi có thú gần hoặc đang rón rén): người thấp xuống ≈ 1/φ² chiều cao,
//   đi chậm 1/φ, thú hoang bớt sợ (wildlife.js đọc player.crouch) → lại gần chụp ảnh/quan sát. Nhảy hoặc chạy thì đứng dậy.
// - Trượt dốc (đang đi xuống dốc cỏ/cát/bùn 14°–54° rồi bấm C hoặc nút 🛝): ngồi trượt, trọng lực kéo theo dốc, ma sát μ = 1/φ³,
//   nghiêng joystick để lái, Nhảy để bật ra giữ đà; hết dốc/chậm lại thì tự đứng dậy. Học vật lý: thành phần trọng lực dọc dốc g·sinθ.
import { PHI } from '../layout.js';
import { CFG } from '../config.js';
import { T as TM, damp } from '../motion.js';
import { apply } from './pose.js';

const G = CFG.player.gravity, MU = 1 / PHI ** 3, VMAX = 13, R0 = 0.35;   // 'gravel': audio.js gọi sườn cỏ dốc > 0,9 là sỏi
const S0 = Math.tan(14 * Math.PI / 180), S1 = Math.tan(54 * Math.PI / 180), SLIDE_ON = { grass: 1, sand: 1, mud: 1, gravel: 1 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createCrouch(ctx, T) {
  const pl = ctx.player, { terrain } = ctx; let on = false, w = 0, nearT = 0, beast = false, tip = false; const wS = { v: 0 };
  pl.crouch = false;
  const set = v => { on = !!v; pl.crouch = T.crouch = on; if (on && !tip) { tip = true; ctx.toast && ctx.toast('🐾 <b>Rón rén</b>: thú hoang ít sợ hơn — lại gần quan sát, chụp ảnh nhé! Bấm lại để đứng dậy.', 4200); } };
  const grad = (x, z) => { const e = 0.35, gx = (terrain.heightAt(x + e, z) - terrain.heightAt(x - e, z)) / (2 * e), gz = (terrain.heightAt(x, z + e) - terrain.heightAt(x, z - e)) / (2 * e); return [gx, gz, Math.hypot(gx, gz)]; };
  // dốc trượt được ngay dưới chân, đang đi xuống dốc?
  function slideOk() {
    const p = pl.pos; if (!pl.grounded || T.act || pl.vehicle || (ctx.dive && ctx.dive.swimming) || T.water.S.wade) return null;
    if (ctx.groundExtra && ctx.groundExtra(p.x, p.z, p.y) > terrain.heightAt(p.x, p.z) - 0.05) return null;   // sàn/bậc/cầu: không trượt
    const [gx, gz, gm] = grad(p.x, p.z); if (gm < S0 || gm > S1) return null;
    if (ctx.surfaceAt && !SLIDE_ON[ctx.surfaceAt(p.x, p.z, p.y)]) return null;
    const dx = -gx / gm, dz = -gz / gm; if ((pl.vel.x * dx + pl.vel.z * dz) < 1.2) return null;   // phải đang đi xuống dốc
    return [dx, dz];
  }
  function slide(d) {
    const p = pl.pos; let vx = pl.vel.x, vz = pl.vel.z, dustT = 0, slope = 0, low = 0;
    set(false); ctx.sfx && ctx.sfx('jump');
    const sup = (x, z, y) => Math.max(terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, y) : -99);
    return {
      name: 'slide', ground: true, k: 0,
      step(dt) {
        if (dt <= 0) return;
        const [gx, gz, gm] = grad(p.x, p.z), cs = 1 / Math.sqrt(1 + gm * gm), sn = gm * cs; slope = gm;
        // gia tốc dọc dốc g·sinθ − ma sát μ·g·cosθ (ngược chiều chuyển động)
        if (gm > 1e-3) { vx += -gx / gm * G * sn * dt; vz += -gz / gm * G * sn * dt; }
        let v = Math.hypot(vx, vz); const fr = MU * G * cs * dt; if (v > 1e-3) { const k = Math.max(0, v - fr) / v; vx *= k; vz *= k; v *= k; }
        if (v > VMAX) { vx *= VMAX / v; vz *= VMAX / v; v = VMAX; }
        const turn = clamp(T.ix || 0, -1, 1) * 1.6 * dt * (v > 0.5 ? 1 : 0), c = Math.cos(-turn), s = Math.sin(-turn), rx = vx * c - vz * s; vz = vx * s + vz * c; vx = rx;   // lái
        const ox = p.x, oz = p.z; let nx = ox + vx * dt, nz = oz + vz * dt;
        if (ctx.collide) { const r = ctx.collide.resolve(ox, oz, nx, nz, p.y, R0, sup); if (r.hit) { vx *= 0.4; vz *= 0.4; } nx = r.x; nz = r.z; }
        const N = ctx.grid ? ctx.grid.near(nx, nz) : { cols: ctx.colliders, boxes: [] };
        for (const c2 of N.cols) { const ddx = nx - c2.x, ddz = nz - c2.z, rr = c2.r + R0; if (ddx * ddx + ddz * ddz < rr * rr) { nx = ox; nz = oz; vx = vz = 0; } }
        for (const b of N.boxes) if (b.top > p.y + 0.6 && nx > b.x0 - R0 && nx < b.x1 + R0 && nz > b.z0 - R0 && nz < b.z1 + R0) { nx = ox; nz = oz; vx = vz = 0; }
        const ny = sup(nx, nz, p.y);
        if (ny > p.y + 0.45) { nx = ox; nz = oz; vx = vz = 0; }   // vấp bờ cao
        p.x = nx; p.z = nz;
        if (ny < p.y - 0.6) { T.end(this, { vx, vz, vy: 0 }); return; }   // trượt khỏi mép → rơi tự do (player.js)
        p.y = ny; if (v > 0.3) pl.setRot(Math.atan2(vx, vz));
        if (ctx.living && (dustT -= dt) <= 0 && v > 2) { dustT = 0.06; ctx.living.dust(p.x, p.y, p.z, 1); }
        low = gm < S0 * 0.8 && v < 1.6 ? low + dt : 0; this.k = v / VMAX;
        if (low > 0.25 || T.jumpReq || (ctx.dive && ctx.dive.swimming)) { const j = T.jumpReq; T.jumpReq = false; T.end(this, { vx, vz, vy: j ? CFG.player.jump * 0.8 : 0 }); }
      },
      anim(hero) { hero.anim.play(hero.anim.has('Sit_Floor_Idle') ? 'Sit_Floor_Idle' : hero.set.sit, 0.18); },
      pose(hero, w, ap) { ap({ spine: -0.25, armOutL: 0.7, armOutR: 0.7, armL: -0.4, armR: -0.4 }, w); hero.model.rotation.x -= Math.atan(slope) * 0.6 * w; },
    };
  }
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.repeat) return;
    if (e.code === 'Space' && T.act && T.act.name === 'slide') T.jumpReq = true;
    if (e.code === 'KeyC' && !pl.vehicle && !pl.frozen && !document.body.classList.contains('rs-modal')) toggle(); });
  const toggle = () => { if (T.act && T.act.name === 'slide') { T.end(T.act, { vx: pl.vel.x, vz: pl.vel.z }); return; } const d = slideOk(); if (d && T.mag > 0.3) { T.start(slide(d)); return; } if (!pl.vehicle && !T.act) set(!on); };
  const btnS = { ownKey: true, id: 'slide', icon: '🛝', text: 'Trượt', key: 'KeyC', prio: 3, fn: d => d && toggle() };
  const btnC = { ownKey: true, id: 'crouch', icon: '🐾', text: 'Rón rén', key: 'KeyC', prio: 1, fn: d => d && toggle() };
  const btnJ = { ownKey: true, id: 'sjump', icon: '⤴', text: 'Bật ra', key: 'Space', prio: 4, fn: d => { if (d) T.jumpReq = true; } };
  let ctrl = false;
  T.slideOk = slideOk; T.toggleCrouch = toggle;
  return T.use({
    get w() { return w; },
    pre(dt) {
      const k = T.keys;
      if (k.has('ControlLeft') !== ctrl) { ctrl = k.has('ControlLeft'); if (!pl.vehicle && !T.act) set(ctrl); }
      if (on && (pl.vehicle || (ctx.dive && ctx.dive.swimming) || !pl.grounded && pl.vy > 0.5 || T.act)) set(false);   // nhảy/bơi/lên xe/leo → đứng dậy
      if (on && (pl.input.run || k.has('ShiftLeft') || k.has('ShiftRight')) && !ctrl) set(false);
      if (on) T.speedMul *= (T.running ? CFG.player.walk / CFG.player.run : 1) / PHI;   // rón rén: 1/φ tốc độ đi bộ (≈ 3,4 m/s)
      if (pl.input.jump && T.act && T.act.name === 'slide') T.jumpReq = true;
      // nút theo ngữ cảnh
      if (pl.vehicle || pl.frozen) return;
      if (T.act && T.act.name === 'slide') { T.offer(btnJ); T.offer({ ...btnS, text: 'Đứng', on: true }); return; }
      if (T.act) return;
      if (slideOk() && T.mag > 0.3) T.offer(btnS);
      if ((nearT -= dt) <= 0) { nearT = 0.5; beast = false; const p = pl.pos; if (ctx.wild && ctx.wild.each) ctx.wild.each((S, x, y, z) => { if (!beast && S.shy > 0 && (x - p.x) ** 2 + (z - p.z) ** 2 < 21 * 21) beast = true; }); }
      if (on || beast) T.offer({ ...btnC, on, text: on ? 'Đứng' : 'Rón rén' });
    },
    pose(hero, dt) {
      w = clamp(damp(w, on && !T.act ? 1 : 0, wS, TM.quick, dt), 0, 1); if (w < 0.01) return;
      const m = hero.model, s = Math.min(1, pl.speed / 2) * Math.sin(performance.now() / 1000 * 7.5);
      m.position.y -= 0.3 * w;   // thấp xuống ≈ 1/φ² × 0,8 m
      apply(hero, { legL: -1.15 + 0.35 * s, legR: -1.15 - 0.35 * s, shinL: 1.85, shinR: 1.85, spine: 0.45, armL: -0.5, armR: -0.5, foreL: -0.6, foreR: -0.6 }, w);
    },
  });
}
