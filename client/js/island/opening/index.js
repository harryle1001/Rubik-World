// opening/index.js — 🧘 MÀN MỞ ĐẦU mỗi lần vào game: nhân vật của em ngồi thiền (kiết già) dưới gốc CÂY BỒ ĐỀ cổ thụ,
// camera điện ảnh chậm → mở mắt → đứng dậy → nhìn qua vai ra BÙNG BINH RUBIK và TRƯỜNG RUBIK (thẳng hàng, luật 1/3) → trả quyền điều khiển.
// Lần đầu: chạy ngay sau clip "giấc mơ lớp 5A" (intro.js) — giấc mơ hoá ra là lúc em đang thiền. Các lần sau: chạy thẳng.
// Bỏ qua: nút ⏭ (44 px), Esc / Space / Enter. ?test hoặc localStorage island.opening = '0' → không chạy (kiểm thử tự động).
// Nhịp Fibonacci: thiền 3 s · mở mắt 1,5 s · đứng dậy 2 s · nhìn ra 2 s = 8,5 s (tổng intro + opening ≤ 20 s). Bỏ qua sau 2,618 s.
// Dùng chung khe ctx.intro.tick (ocean.js gọi sau mọi cập nhật, trước khi vẽ) và cờ ctx.intro.open (cốt truyện chờ tới khi xong).
import * as THREE from 'three';
import { PHI, BODHI, PLAZA_C, GATE3 } from '../layout.js';

const CSS = `
body.op-on>*:not(canvas):not(#opening){visibility:hidden!important}
#opening{position:fixed;inset:0;z-index:60;pointer-events:auto;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff}
#opening .bar{position:absolute;left:0;right:0;height:8.3vh;background:#000;transition:transform .686s}#opening .bar.t{top:0}#opening .bar.b{bottom:0}
#opening.out .bar.t{transform:translateY(-100%)}#opening.out .bar.b{transform:translateY(100%)}
#opening .blk{position:absolute;inset:0;background:#000;transition:opacity .686s}
#opening .glow{position:absolute;inset:0;background:radial-gradient(ellipse at 62% 38%,#ffd98a33,transparent 61.8%);mix-blend-mode:screen}
#opening .cap{position:absolute;left:50%;bottom:calc(8.3vh + 26px);transform:translateX(-50%);width:min(92vw,610px);text-align:center;font:700 clamp(16px,4.2vw,21px)/1.618 system-ui;text-shadow:0 2px 8px #000,0 0 21px #000a;opacity:0;transition:opacity .424s}
#opening .ttl{position:absolute;left:0;right:0;top:21%;text-align:center;opacity:0;transition:opacity 1s;text-shadow:0 3px 21px #000c}
#opening .ttl b{display:block;font:900 clamp(26px,6.8vw,42px)/1.15 system-ui;letter-spacing:.08em;background:linear-gradient(#fff3c4,#ffb340);-webkit-background-clip:text;background-clip:text;color:transparent}
#opening .ttl small{display:block;margin-top:10px;font:700 13px system-ui;letter-spacing:.3em;opacity:.85}
#opening button{position:absolute;top:calc(max(10px,env(safe-area-inset-top)) + 8.3vh + 10px);right:max(16px,env(safe-area-inset-right));pointer-events:none;opacity:0;transition:opacity .382s;min-height:44px;min-width:44px;padding:0 16px;border-radius:22px;border:2px solid #fff8;background:#0009;color:#fff;font:800 15px system-ui;cursor:pointer;touch-action:manipulation}
#opening.can-skip button{opacity:1;pointer-events:auto}`;

const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const PH = [['meditate', 0, 1.8], ['open', 1.8, 3.0], ['rise', 3.0, 4.2], ['look', 4.2, 5.5]];
const END = 5.5, SKIP_AT = 2.618;
const CAPS = [[0.2, 'Sáng sớm trên Đảo Rubik, dưới gốc bồ đề cổ thụ…'], [1.0, 'Hít vào… 1 · 1 · 2 · 3 — thở ra… 5 · 8 <small style="opacity:.7">(nhịp Fibonacci)</small>'],
  [1.9, 'Em mở mắt. Lòng thật nhẹ nhàng, đầu óc thật sáng suốt.'], [3.1, 'Nào, đứng dậy thôi!'], [4.3, 'Phía trước: <b>Bùng binh Rubik</b> — và <b>Trường Rubik</b> đang chờ em!']];

export function createOpening(ctx) {
  const op = ctx.opening = ctx.opening || {};
  Object.assign(op, { active: false, phase: null, phaseT: 0, t: 0, play: o => playOpening(ctx, o) });
  return op;
}

export async function playOpening(ctx, { fromIntro = false } = {}) {
  const op = ctx.opening || createOpening(ctx);
  if (op.active || (ctx.intro && ctx.intro.open)) return;
  const P = ctx.player, camera = ctx.camera, tmo = ms => new Promise(r => setTimeout(r, ms));
  // chờ cây bồ đề (dựng cùng khu trường) và nhân vật (tối đa 3 s)
  for (let i = 0; i < 15 && !(ctx.bodhi && P.hero); i++) await tmo(200);
  if (!ctx.bodhi || !P.hero) return;
  if (P.vehicle && P.exitVehicle) P.exitVehicle();
  if (ctx.indoorExit) ctx.indoorExit();
  op.active = true; op.phase = 'meditate'; op.phaseT = 0; op.t = 0; ctx.intro.open = true;

  // ---------- giao diện ----------
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const ui = document.createElement('div'); ui.id = 'opening';
  ui.innerHTML = `<div class="glow"></div><div class="bar t"></div><div class="bar b"></div><div class="ttl"><b>ĐẢO RUBIK</b><small>MỘT NGÀY MỚI BẮT ĐẦU</small></div><div class="cap"></div><div class="blk"></div><button type="button">Bỏ qua ⏭</button>`;
  document.body.appendChild(ui); document.body.classList.add('st-cut', 'op-on');
  const $ = s => ui.querySelector(s), cap = $('.cap'), blk = $('.blk'), ttl = $('.ttl');
  let done = false, t = 0, skipShown = false;
  const canSkip = () => t >= SKIP_AT;
  $('button').onclick = e => { e.stopPropagation(); if (canSkip()) finish(true); };
  ui.onclick = () => { if (canSkip()) finish(true); };
  const keySkip = e => { if ((e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') && canSkip()) { e.stopImmediatePropagation(); e.preventDefault(); finish(true); } };
  addEventListener('keydown', keySkip, true);

  // ---------- đặt nhân vật lên bồ đoàn ----------
  const [SX, SY, SZ] = ctx.bodhi.seat, yStand = SY - 0.15, DIR = new THREE.Vector3(1, 0, 0), RIGHT = new THREE.Vector3(0, 0, 1);
  const save = { pitch: P.cam.pitch, dist: P.cam.dist };
  ctx.freeCam = true; P.frozen = true;
  P.teleport(SX, SZ, yStand); P.pos.set(SX, yStand, SZ);
  const hero = () => P.hero;
  const place = y => { P.root.position.set(SX, y, SZ); const h = hero(); if (h) { h.model.position.set(0, 0, 0); h.model.rotation.set(0, 0, 0); } };
  // hướng mặt: đo từ 2 vai (VRM và chibi khác quy ước) → lật π nếu đang không nhìn về +x
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let baseRy = Math.PI / 2, faced = null;
  const bones = () => { const h = hero(); if (!h) return null; if (h._ob) return h._ob; const H = h.vrm && h.vrm.humanoid, n = k => H ? H.getRawBoneNode(k) : null, o = k => h.model.getObjectByName(k);
    return (h._ob = { spine: n('spine'), chest: n('upperChest') || n('chest') || o('chest') || o('torso'), neck: n('neck'), head: n('head') || o('head'),
      armL: n('leftUpperArm') || o('upperarml') || o('arm-left'), armR: n('rightUpperArm') || o('upperarmr') || o('arm-right'), foreL: n('leftLowerArm') || o('lowerarml'), foreR: n('rightLowerArm') || o('lowerarmr') }); };
  const face = () => { const h = hero(); if (!h || faced === h) return; faced = h; P.root.rotation.set(0, baseRy, 0); h.anim.update(0); const B = bones(); if (!B || !B.armL || !B.armR) return;
    P.root.updateMatrixWorld(true); B.armL.getWorldPosition(_a); B.armR.getWorldPosition(_b); _a.sub(_b).cross(UP); if (_a.x * DIR.x + _a.z * DIR.z < 0) { baseRy += Math.PI; P.root.rotation.y = baseRy; } };
  // xoay xương sau animation mỗi khung (quanh trục thế giới, đổi sang hệ cha), khôi phục trước khung sau
  const qa = new THREE.Quaternion(), qp = new THREE.Quaternion(), ax = new THREE.Vector3(), bent = new Map();
  const unbend = () => { for (const [b, q] of bent) b.quaternion.copy(q); bent.clear(); };
  const bend = (b, a, axis) => { if (!b || !a) return; if (!bent.has(b)) bent.set(b, b.quaternion.clone()); b.parent.getWorldQuaternion(qp); ax.copy(axis).applyQuaternion(qp.invert()); qa.setFromAxisAngle(ax, a); b.quaternion.premultiply(qa); b.updateMatrixWorld(true); };
  let anim = null, animH = null; const play = (n, f = 0.3) => { const h = hero(); if (!h) return; const k = h.set[n] || (n === 'floor' && h.set.sit) || h.set.idle; if (anim !== k || animH !== h) { anim = k; animH = h; h.anim.play(k, animH === h && f ? f : 0); } };
  const eyes = w => { const h = hero(), E = h && h.vrm && h.vrm.expressionManager; if (E) { E.setValue('blink', w); E.update(); } };
  const head = () => { const B = bones(); return B && B.head ? B.head.getWorldPosition(new THREE.Vector3()) : P.root.position.clone().setY(P.root.position.y + 1.1); };
  place(SY); play('floor', 0); face();

  // ---------- camera ----------
  const C0 = new THREE.Vector3(), L0 = new THREE.Vector3(), _p = new THREE.Vector3(), _l = new THREE.Vector3();
  const rubik = new THREE.Vector3(PLAZA_C[0], SY + 3.2, PLAZA_C[1]), gate = new THREE.Vector3(GATE3[0], SY + 5, GATE3[1]);
  const orbit = (ang, r, h) => _p.set(SX + Math.cos(ang) * r, SY + h, SZ + Math.sin(ang) * r);   // ang = 0: trước mặt (+x)
  let last = performance.now(), ci = 0, sfxd = false;
  const sfx = k => (!ctx.audio || ctx.audio.on) && ctx.sfx && ctx.sfx(k);
  blk.style.opacity = fromIntro ? 1 : 0.85; requestAnimationFrame(() => { blk.style.opacity = 0; });
  ctx.intro.tick = tick;

  function shot(pos, look) { camera.up.set(0, 1, 0); camera.position.copy(pos); camera.lookAt(look); }
  function tick() {
    if (done) return;
    const now = performance.now(), step = window.__openDt || (now - last) / 1000, dt = Math.min(0.05, step); last = now; t += Math.min(step, 1.5);   // giữ đúng nhịp thời gian thực khi fps thấp, chỉ chặn khựng đột ngột >1,5 s
    if (!skipShown && t >= SKIP_AT) { skipShown = true; ui.classList.add('can-skip'); }
    const ph = PH.find(p => t < p[2]) || PH[PH.length - 1]; op.t = t; op.phase = ph[0]; op.phaseT = Math.min(1, (t - ph[1]) / (ph[2] - ph[1]));
    ttl.style.opacity = t > 0.2 && t < 2.2 ? 1 : 0;
    while (ci < CAPS.length && t >= CAPS[ci][0]) { const x = CAPS[ci++][1]; cap.style.opacity = 0; setTimeout(() => { if (!done) { cap.innerHTML = x; cap.style.opacity = 1; } }, 150); }
    unbend(); const h = hero(); if (h && faced !== h) { faced = null; face(); }
    // ----- nhân vật -----
    const rise = ease((t - 3.0) / 1.2);
    if (t < 3.0) play('floor', 0.3); else play('idle', PHI);
    place(lerp(SY, yStand, rise));
    if (h) h.anim.update(dt);
    const B = bones();
    if (B) {   // thiền: lưng thẳng, đầu cúi nhẹ, 2 tay hạ đặt trên gối; thở theo nhịp 4,24 s (φ³); đứng dậy: nghiêng người tới trước rồi thẳng
      const med = 1 - ease((t - 1.8) / 0.8) * 0.6 - rise * 0.4, br = Math.sin(t * 2 * Math.PI / PHI ** 3);
      bend(B.chest, -0.06 * med + 0.025 * br * med, RIGHT); bend(B.neck, 0.12 * med, RIGHT); bend(B.head, 0.16 * med * (1 - ease((t - 1.8) / 0.7)), RIGHT);
      const lean = Math.sin(Math.max(0, Math.min(1, (t - 3.0) / 1.2)) * Math.PI) * 0.42; bend(B.spine, lean, RIGHT);
    }
    eyes(t < 2.0 ? 1 : 1 - ease((t - 2.0) / 0.4));
    if (t > 2.0 && !sfxd) { sfxd = true; sfx('open'); }
    // ----- camera -----
    const hd = head();
    if (t < 1.8) {   // trước mặt chéo 3/4, thấp, trôi chậm sang phải + hạ dần: thấy người + thân cây + tán
      const k = ease(t / 1.8); orbit(lerp(0.55, 0.22, k), lerp(7.2, 4.4, k), lerp(0.75, 0.62, k)); _l.set(SX - 0.9, lerp(SY + 2.1, SY + 1.05, k), SZ - 0.15); shot(_p, _l);   // thấp, ngước lên: người 1/3 dưới, thân + tán bồ đề phía trên
    } else if (t < 3.0) {   // cận mặt
      const k = ease((t - 1.8) / 1.2); _l.copy(hd); _p.copy(hd).addScaledVector(DIR, lerp(1.25, 0.95, k)).addScaledVector(RIGHT, 0.28).y += 0.06; shot(_p, _l);
    } else if (t < 4.2) {   // lùi ra nghiêng: thấy cả dáng đứng dậy
      const k = ease((t - 3.0) / 1.2); C0.copy(hd).addScaledVector(DIR, 0.95).addScaledVector(RIGHT, 0.28); orbit(0.42, 4.8, 0.7); _p.lerpVectors(C0, _p.clone(), k);
      L0.copy(hd); _l.set(SX - 0.6, yStand + 1.6, SZ); _l.lerpVectors(L0, _l.clone(), k); shot(_p, _l);
    } else {   // qua vai phải: nhân vật ở 1/3 trái, tượng Rubik giữa khung, trường phía sau
      const k = ease((t - 4.2) / 1.3); orbit(0.42, 4.8, 0.7); C0.copy(_p);
      _p.set(SX - 3.2, yStand + 2.35, SZ + 1.6); _p.lerpVectors(C0, _p.clone(), k);
      L0.set(SX, yStand + 1.05, SZ); _l.lerpVectors(rubik, gate, 0.38); _l.lerpVectors(L0, _l.clone(), k); shot(_p, _l);
    }
    if (t >= END) finish(false);
  }

  async function finish(skip) {
    if (done) return; done = true; if (ctx.intro.tick === tick) ctx.intro.tick = null; removeEventListener('keydown', keySkip, true);
    if (skip) { blk.style.opacity = 1; await tmo(200); }
    unbend(); eyes(0);
    // trao quyền: đứng trên bệ thiền, nhìn về bùng binh + trường (camera sau lưng, yaw −π/2 = nhìn về +x)
    P.root.rotation.set(0, 0, 0); P.teleport(SX + 0.6, SZ, yStand); P.pos.y = Math.max(P.pos.y, yStand);
    if (P.setRot) P.setRot(baseRy);
    const h = hero(); if (h) h.anim.play(h.set.idle, 0.3);
    Object.assign(P.cam, { yaw: -Math.PI / 2, pitch: Math.min(save.pitch, 0.24), dist: Math.max(6, Math.min(save.dist, 8)) }); P.snapCamera && P.snapCamera();
    camera.up.set(0, 1, 0); ctx.freeCam = false; P.frozen = false;
    const a = ctx.account; if (a && a.profile) { a.profile.openingSeen = Date.now(); a.save(); }
    try { localStorage.setItem('island.openingSeen', '1'); } catch (e) {}
    ui.classList.add('out'); blk.style.opacity = 0; cap.style.opacity = 0; ttl.style.opacity = 0;
    document.body.classList.remove('st-cut', 'op-on');
    op.active = false; op.phase = 'done'; ctx.intro.open = false;
    setTimeout(() => { ui.remove(); st.remove(); }, 500);
    if (ctx.toast && !skip) ctx.toast('🧭 Đi qua bùng binh Rubik để vào <b>Trường Rubik</b> nhé!', 3200);
  }
}
