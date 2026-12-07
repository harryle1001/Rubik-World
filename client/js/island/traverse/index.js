// traverse/index.js — KIỂU DI CHUYỂN THẾ GIỚI MỞ (thiết kế riêng cho Đảo Rubik): leo mép, nhảy rào, lội/bơi, ngồi xổm/rón rén,
// trượt dốc, thang dây/thang leo, đứng vững trên phà/thuyền đang chạy. Nút điện thoại theo ngữ cảnh (chỉ hiện khi dùng được, tối đa 2 ≈ φ nút).
// Nối với player.js qua vài móc nhỏ (không viết lại phần di chuyển/hoạt ảnh sẵn có):
//   pre(dt, ix, iz, mag, running) — đầu mỗi khung: dò mép/rào/thang, bắt đầu hành động (T.act)
//   T.act = { name, step(dt), anim(hero), pose(hero, w, ap), ground } — đang leo/trèo: player.js bỏ qua đi bộ + trọng lực, act đặt vị trí
//   T.speedMul — hệ số tốc độ (rón rén, lội nước) · pose(hero, dt) — chỉnh xương sau anim.update · post(dt) cuối khung · late(dt) sau khi tàu thuyền di chuyển
import { PHI } from '../layout.js';
import { CFG } from '../config.js';
import { T as TM, damp } from '../motion.js';
import { apply } from './pose.js';
import { createLedge } from './ledge.js';
import { buildCourse } from './course.js';
import { createWater } from './water.js';
import { createCrouch } from './crouch.js';
import { createLadders } from './ladder.js';
import { placeSites } from './sites.js';
import { createDecks } from './deck.js';

const COOL = 1 / PHI ** 2;   // nghỉ ≈ 0,38 s giữa 2 lần leo (không leo liên tục khi đứng sát mép)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createTraverse(ctx) {
  const pl = ctx.player;
  const T = ctx.traverse = { ts: 1, act: null, speedMul: 1, crouch: false, stat: { mantle: 0, vault: 0 } };
  const ledge = T.ledge = createLedge(ctx, T);
  const mods = [];   // các phần cắm thêm (nước, rón rén, thang, boong): { pre, post, pose, late }
  T.use = m => { mods.push(m); return m; };
  let cool = 0, actW = 0; const actWS = { v: 0 };

  // ---------- phím ----------
  const keys = new Set();
  const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
  addEventListener('keydown', e => { if (typing()) return; if (!keys.has(e.code)) { keys.add(e.code); for (const b of slots) if (b.key === e.code && b.fn && !b.ownKey) b.fn(true); } });
  addEventListener('keyup', e => { keys.delete(e.code); for (const b of slots) if (b.key === e.code && b.up && !b.ownKey) b.up(); });
  addEventListener('blur', () => keys.clear());
  T.keys = keys;

  // ---------- nút theo ngữ cảnh (điện thoại: tròn 56 px trên nút Nhảy; máy tính: nhãn phím) ----------
  const st = document.createElement('style');
  // điện thoại: cột 2 nút ngay trên nút Chạy (không đè 📷/💬/cột phương tiện ở mép phải) · máy tính: nhãn phím giữa đáy, trên nút hành động
  st.textContent = `#trBtns{position:fixed;right:calc(max(16px,env(safe-area-inset-right)) + 104px);bottom:calc(max(18px,env(safe-area-inset-bottom)) + 83px);display:flex;flex-direction:column-reverse;gap:8px;pointer-events:none;z-index:26}
#trBtns button{pointer-events:auto;width:56px;height:56px;border-radius:50%;border:2px solid #fff8;background:#2c5f7acc;color:#fff;font:700 21px system-ui;line-height:1;touch-action:none;-webkit-user-select:none;user-select:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer}
#trBtns button small{font:700 11px system-ui;opacity:.9}#trBtns button.on{background:#c9962acc}
@media (pointer:fine){#trBtns{bottom:calc(max(13px,env(safe-area-inset-bottom)) + 74px);right:50%;transform:translateX(50%);flex-direction:row}#trBtns button{width:auto;height:44px;border-radius:22px;padding:0 14px;flex-direction:row;gap:6px;font:700 14px system-ui;background:#1b1626b0}#trBtns button small{font:700 12px system-ui;padding:1px 6px;border-radius:5px;background:#fff3}}
@media (pointer:coarse) and (max-height:500px) and (orientation:landscape){#trBtns{right:calc(max(16px,env(safe-area-inset-right)) + 183px);bottom:calc(max(18px,env(safe-area-inset-bottom)) + 91px)}}
body.rs-modal #trBtns,body.st-cut #trBtns{display:none}`;   /* màn ngang: nút phép 🪶 (magic.js) chiếm chỗ trên nút Chạy → cột ngữ cảnh lùi sang trái nút phép */
  document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'trBtns'; document.body.appendChild(box);
  const MAXB = Math.round(PHI);   // tối đa φ ≈ 2 nút cùng lúc
  const btn = [0, 1].map(() => { const b = document.createElement('button'); b.hidden = true; box.appendChild(b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const s = b._s; if (s && s.fn) s.fn(true); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { const s = b._s; if (s && s.up) s.up(); });
    return b; });
  let slots = [], want = [];
  // đề nghị 1 nút khung này: { id, icon, text, key, prio, fn(down), up(), on }
  T.offer = o => { want.push(o); };
  const KEYN = { KeyC: 'C', KeyE: 'E', KeyW: 'W', KeyS: 'S', Space: 'Space', KeyQ: 'Q', ControlLeft: 'Ctrl' };
  function drawBtns() {
    want.sort((a, b) => b.prio - a.prio); const n = Math.min(MAXB, want.length);
    for (let i = 0; i < 2; i++) {
      const b = btn[i], s = i < n ? want[i] : null, sig = s ? `${s.id}|${s.icon}|${s.text}|${!!s.on}` : '';
      b._s = s; if (b._sig === sig) continue; b._sig = sig; b.hidden = !s; if (!s) continue;
      b.classList.toggle('on', !!s.on);
      b.innerHTML = CFG.isMobile || matchMedia('(pointer:coarse)').matches ? `${s.icon}<small>${s.text}</small>` : `<small>${KEYN[s.key] || s.key}</small>${s.icon} ${s.text}`;
    }
    slots = want; want = [];
  }

  // ---------- hành động (leo, nhảy rào, thang, trượt) ----------
  T.start = a => { if (!a) return; T.jumpReq = false; T.act = a; pl.act = a; T.stat[a.name] = (T.stat[a.name] || 0) + 1; T.last = a.name; };
  T.end = (a, o = {}) => {
    if (T.act !== a) return; T.act = null; pl.act = null; cool = o.cool ?? COOL;
    if (o.vx != null) { pl.vel.x = o.vx; pl.vel.z = o.vz; }
    if (o.vy != null) pl.vy = o.vy;
  };
  T.cancel = () => { if (T.act) T.end(T.act, { cool: 0.2 }); };
  const free = () => !pl.vehicle && !pl.frozen && !(pl.glide && pl.glide.on) && pl.hover == null && !ctx.photoMode;

  T.pre = (dt, ix, iz, mag, running) => {
    cool -= dt; T.speedMul = 1;
    if (T.act && !free()) T.cancel();
    const yaw = pl.cam.yaw, n = Math.hypot(ix, iz) || 1, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    T.mx = (Math.cos(yaw) * ix - fx * iz) / n; T.mz = (-Math.sin(yaw) * ix - fz * iz) / n; T.mag = mag; T.ix = ix; T.iz = iz; T.running = running;
    for (const m of mods) if (m.pre) m.pre(dt);
    if (T.act || cool > 0 || !free() || mag < 0.3) return;
    const D = ctx.dive, swim = !!(D && D.swimming), dive = !!(D && D.diving);
    if (dive || (!pl.grounded && !swim)) return;
    // chỉ leo khi hướng đi gần trùng hướng mặt (không leo khi đi ngang dọc mép)
    const d = Math.atan2(T.mx, T.mz) - pl.rot; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 0.9) return;
    T.start(ledge.probe(T.mx, T.mz, Math.max(pl.speed, swim ? 0 : 2), swim));
  };
  T.post = dt => { for (const m of mods) if (m.post) m.post(dt); drawBtns(); };
  T.late = dt => { for (const m of mods) if (m.late) m.late(dt); };
  // chỉnh xương sau anim.update — w trộn mượt (vào/ra tư thế ≈ 1/φ⁴ s)
  T.pose = (hero, dt) => {
    actW = damp(actW, T.act && T.act.pose ? 1 : 0, actWS, TM.quick, dt); actW = clamp(actW, 0, 1);
    if (T.act && T.act.pose) T.act.pose(hero, actW, (P, w) => apply(hero, P, w));
    for (const m of mods) if (m.pose) m.pose(hero, dt);
  };
  T.water = createWater(ctx, T);   // lội nước, bơi sải, lặn (nối dive.js)
  T.crouchMod = createCrouch(ctx, T);   // rón rén (C) + trượt dốc cỏ/cát
  createLadders(ctx, T);   // thang leo / thang dây (T.addLadder, T.ladderAtEdge)
  placeSites(ctx, T);
  createDecks(ctx, T);     // đứng vững trên phà, ghe, thuyền buồm, ca nô đang chạy      // thang ở cầu tàu làng chài, bến hải đăng, bến hồ Học viện, chòi cây Rừng Thiên Định
  T.buildCourse = (x, z) => { let y = -99; for (let k = 0; k < 40; k++) y = Math.max(y, ledge.supAt(x + k, z, 99)); const C = T.course = buildCourse(ctx, x, z, y);
    T.addLadder({ x: C.tower.x - 0.12, z: C.Z, fx: 1, fz: 0, y0: y, y1: C.tower.top }); return C; };   // bãi tập greybox (kiểm thử)
  return T;
}
