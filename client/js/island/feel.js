// feel.js — "Cảm giác game" (juice): vệt gió khi bay nhanh · rung camera khi tiếp đất cao · đồng vàng bay vào HUD + chữ +XP · rung điện thoại
//   (tuỳ chọn, bảng 🎚️) · màn chuyển mượt khi vào/ra nhà, mini game, dịch chuyển xa · tên vùng mới hiện kiểu điện ảnh (khung đen trên/dưới).
//   (Bụi khi chạy: player.js · nước bắn khi lội: living.js — đã có, không làm trùng.) Thêm tối đa 1 draw call (vệt gió, chỉ khi bay nhanh).
import * as THREE from 'three';
import { BLOCKS, EXTRA, PHI } from './layout.js';

const VK = 'island.vibrate', SEEN = 'island.regions', FLY_KEY = 'island.flyover';
const N_STREAK = 89;   // Fibonacci
const FLY_DUR = PHI * PHI;   // 2,618 s (φ²)

export function createFeel(ctx) {
  const { camera, scene, player } = ctx;
  // ---------- rung điện thoại (mặc định tắt) ----------
  let vib = false; try { vib = localStorage.getItem(VK) === '1'; } catch (e) {}
  ctx.vibrateOn = () => vib;
  ctx.setVibrate = v => { vib = !!v; try { localStorage.setItem(VK, vib ? '1' : '0'); } catch (e) {} if (vib) ctx.vibrate(34); };
  ctx.vibrate = p => { if (vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };

  // ---------- cutscene giới thiệu vùng (tuỳ chọn trong menu ☰, tôn trọng cờ giảm chuyển động trợ năng) ----------
  let flyPref = true; try { flyPref = localStorage.getItem(FLY_KEY) !== '0'; } catch (e) {}
  const reducedMotion = () => !!(ctx.reducedMotion || ctx.a11y?.reducedMotion || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches));
  ctx.flyoverOn = () => flyPref && !reducedMotion();
  let flyBtn = null;
  const updateFlyBtn = () => { if (flyBtn) flyBtn.textContent = `🎬 Giới thiệu vùng: ${flyPref ? 'Bật' : 'Tắt'}`; };
  ctx.setFlyover = v => { flyPref = !!v; try { localStorage.setItem(FLY_KEY, flyPref ? '1' : '0'); } catch (e) {} updateFlyBtn(); };
  {
    const mMenu = document.getElementById('moreMenu');
    if (mMenu) { flyBtn = document.createElement('button'); flyBtn.id = 'bFlyover'; flyBtn.onclick = () => ctx.setFlyover(!flyPref); updateFlyBtn(); mMenu.appendChild(flyBtn); }
  }

  // ---------- DOM: lớp hiệu ứng HUD ----------
  const css = document.createElement('style');
  css.textContent = `#fxLayer{position:fixed;inset:0;pointer-events:none;z-index:28;overflow:hidden}
.fxCoin{position:absolute;left:0;top:0;font-size:21px;will-change:transform,opacity;filter:drop-shadow(0 2px 3px #0008)}
.fxPop{position:absolute;left:50%;top:50%;transform:translate(-50%,0);font:900 26px/1 system-ui;color:#ffe27a;text-shadow:0 2px 0 #7a4a00,0 0 13px #ffb30088;white-space:nowrap;animation:fxPop 1.618s cubic-bezier(.2,.8,.3,1) forwards}
.fxPop.xp{color:#9ff0ff;text-shadow:0 2px 0 #134a66,0 0 13px #3cd0ff88}.fxPop.lv{font-size:34px;color:#fff;text-shadow:0 2px 0 #a8326a,0 0 21px #ff6fb5}
@keyframes fxPop{0%{opacity:0;transform:translate(-50%,13px) scale(.6)}14%{opacity:1;transform:translate(-50%,0) scale(1.15)}24%{transform:translate(-50%,0) scale(1)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-55px) scale(1)}}
#fxVeil{position:fixed;inset:0;background:#0b0f1c;opacity:0;pointer-events:none;z-index:40;transition:opacity .236s ease-out}
.fxBar{position:fixed;left:0;right:0;height:9vh;background:#000;z-index:25;pointer-events:none;transition:transform .618s cubic-bezier(.4,0,.2,1)}
#fxBarT{top:0;transform:translateY(-100%)}#fxBarB{bottom:0;transform:translateY(100%)}body.fxCine #fxBarT,body.fxCine #fxBarB{transform:none}
#fxRegion{position:fixed;left:0;right:0;top:32%;text-align:center;z-index:31;pointer-events:none;color:#fff;opacity:0;transition:opacity .618s,top .424s}
body.fxFly #fxRegion{top:calc(9vh + 26px)}
#fxRegion small{display:block;font:600 13px/1 system-ui;letter-spacing:.38em;text-transform:uppercase;color:#ffe2a8;margin-bottom:10px}
#fxRegion b{display:inline-block;font:700 clamp(26px,6.18vw,47px)/1.15 'Times New Roman','Noto Serif','Segoe UI',Georgia,serif;letter-spacing:.03em;text-shadow:0 3px 13px #000a;padding:0 21px 10px;border-bottom:1px solid #ffe2a8aa}
body.fxCine #fxRegion{opacity:1}body.rs-modal #fxRegion,body.fxPhoto #fxRegion,body.fxPhoto .fxBar{display:none}
body.fxFly #hudBar,body.fxFly #hudPill,body.fxFly #hudPanel,body.fxFly #bAct,body.fxFly #bCam,body.fxFly #bMore,body.fxFly #moreMenu,body.fxFly .vbtns,body.fxFly .btns,body.fxFly #joy,body.fxFly #o2,body.fxFly #info,body.fxFly #bEmo,body.fxFly #emoWheel,body.fxFly #ldr,body.fxFly #whistle{opacity:0!important;pointer-events:none!important}
#fxSkip{position:fixed;left:50%;bottom:calc(9vh + 16px);transform:translateX(-50%);z-index:32;min-height:44px;min-width:44px;max-width:calc(100vw - 32px);padding:0 26px;border-radius:26px;border:1px solid #ffe2a888;background:#0b0f1cd9;color:#fff;font:700 16px/1 system-ui;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;pointer-events:auto;touch-action:manipulation;backdrop-filter:blur(6px);box-shadow:0 4px 16px #0008}
#fxSkip[hidden]{display:none!important}`;
  document.head.appendChild(css);
  const layer = document.createElement('div'); layer.id = 'fxLayer'; document.body.appendChild(layer);
  const veil = document.createElement('div'); veil.id = 'fxVeil'; document.body.appendChild(veil);
  for (const id of ['fxBarT', 'fxBarB']) { const b = document.createElement('div'); b.id = id; b.className = 'fxBar'; document.body.appendChild(b); }
  const reg = document.createElement('div'); reg.id = 'fxRegion'; document.body.appendChild(reg);
  const skipBtn = document.createElement('button'); skipBtn.id = 'fxSkip'; skipBtn.type = 'button'; skipBtn.hidden = true; skipBtn.textContent = 'Nhấn phím hoặc chạm để bỏ qua ⏭'; document.body.appendChild(skipBtn);

  // ---------- đồng vàng bay vào ví HUD + chữ +XP ----------
  const v3 = new THREE.Vector3();
  const playerScreen = () => { v3.copy(player.pos); v3.y += 1.6; v3.project(camera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
  function pop(text, cls = '') { const e = document.createElement('div'); e.className = 'fxPop ' + cls; e.textContent = text; layer.appendChild(e); setTimeout(() => e.remove(), 1700); }
  function coins(n) {
    if (ctx.eco) return ctx.eco.fly('gold', n, null, true);   // ví 🪙/💎 (economy/wallet.js)
    const t = document.getElementById('accChip'), r = t && t.getBoundingClientRect(); if (!r || !r.width) return;
    const [sx, sy] = playerScreen(), tx = r.right - 21, ty = r.top + r.height / 2, k = Math.min(13, Math.max(3, n));
    for (let i = 0; i < k; i++) {
      const e = document.createElement('div'); e.className = 'fxCoin'; e.textContent = '🪙'; layer.appendChild(e);
      const a = i * 2.39996, d = 21 + (i % 3) * 13, mx = sx + Math.cos(a) * d, my = sy + Math.sin(a) * d - 21;   // tung ra theo góc vàng rồi hút vào chip xu
      const an = e.animate([{ transform: `translate(${sx}px,${sy}px) scale(.4)`, opacity: 0 }, { transform: `translate(${mx}px,${my}px) scale(1.1)`, opacity: 1, offset: 0.3 }, { transform: `translate(${tx}px,${ty}px) scale(.7)`, opacity: 0.9 }],
        { duration: 618 + i * 55, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
      an.onfinish = () => { e.remove(); if (i === k - 1 && t.animate) t.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.13)' }, { transform: 'scale(1)' }], { duration: 236 }); };
    }
  }
  // tự bắt mọi lần cộng đồng vàng / kinh nghiệm / lên cấp (data/account.js) → không phải sửa từng nơi thưởng
  const reward0 = ctx.reward;   // thưởng ⭐ kiểu cũ ctx.reward(số sao, ghi chú) của teacher-quiz.js: giữ nguyên, không ghi đè mất
  ctx.reward = (o = {}, note) => { if (typeof o === 'number') { reward0 && reward0(o, note); return; } if (o.coins) { coins(o.coins); pop('+' + o.coins + ' 🪙'); } if (o.xp) setTimeout(() => pop('+' + o.xp + ' XP', 'xp'), o.coins ? 380 : 0); ctx.vibrate([21, 34, 21]); };
  let last = null;
  const watch = acc => {
    const p = acc.profile; if (!p) { last = null; return; }
    const now = { m: p.money | 0, e: p.exp | 0, l: p.level | 0 };
    if (last && acc.name === last.n) {
      const dm = now.m - last.m, dl = now.l - last.l, de = dl > 0 ? now.e + 1 : now.e - last.e;
      if (dm > 0) { coins(dm); pop('+' + dm + ' 🪙'); ctx.sfx && ctx.sfx('coin'); }
      if (de > 0) setTimeout(() => pop('+' + de + ' XP', 'xp'), dm > 0 ? 380 : 0);
      if (dl > 0 && !ctx.skills) setTimeout(() => { pop('⭐ Lên cấp ' + now.l + '!', 'lv'); ctx.sfx && ctx.sfx('open'); }, 760);   // có skills.js: màn lên cấp riêng
      if (dm > 0 || de > 0) ctx.vibrate(dl > 0 ? [34, 55, 34, 55, 89] : [21, 34, 21]);
    }
    last = Object.assign(now, { n: acc.name });
  };
  const hook = setInterval(() => { if (!ctx.account) return; clearInterval(hook); ctx.account.onChange(watch); watch(ctx.account); }, 500);

  // ---------- vệt gió khi bay nhanh: 89 đoạn thẳng trong không gian camera, chạy trên GPU (1 draw call, ẩn khi không bay) ----------
  const ga = new Float32Array(N_STREAK * 2 * 4);
  for (let i = 0; i < N_STREAK; i++) { const a = i * 2.39996, r = 0.9 + (i * 0.618 % 1) * 2.2, ph = Math.random(); for (let e = 0; e < 2; e++) ga.set([Math.cos(a) * r, Math.sin(a) * r * 0.62, ph, e], (i * 2 + e) * 4); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N_STREAK * 6), 3)); sg.setAttribute('a', new THREE.BufferAttribute(ga, 4));
  const SU = { uT: { value: 0 }, uOp: { value: 0 }, uLen: { value: 2 } };
  const streak = new THREE.LineSegments(sg, new THREE.ShaderMaterial({ uniforms: SU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 a; uniform float uT, uLen; varying float vA;
      void main(){ float L = 21., z = mod(a.z * L + uT, L); vec3 p = vec3(a.xy * (1. + z * .13), -z - 1.3 + a.w * uLen); vA = (1. - a.w * .9) * smoothstep(0., 3., z) * smoothstep(L, L - 5., z);
        gl_Position = projectionMatrix * vec4(p, 1.); }`,
    fragmentShader: 'uniform float uOp; varying float vA; void main(){ gl_FragColor = vec4(vec3(.92,.97,1.), vA * uOp); }' }));
  streak.frustumCulled = false; streak.visible = false; streak.renderOrder = 999; scene.add(streak);

  // ---------- tên vùng + cutscene flyover lần đầu (khu chính + đảo khác qua ctx.zoneAt) ----------
  const regionAt = (x, z) => { const zr = BLOCKS.find(b => x > b.r[0] && x < b.r[2] && z > b.r[1] && z < b.r[3]) || EXTRA.find(e => x > e.r[0] && x < e.r[2] && z > e.r[1] && z < e.r[3]); return zr ? zr.name : ctx.zoneAt ? ctx.zoneAt(x, z) : null; };
  ctx.regionAt = regionAt;
  let seen = {}; try { seen = JSON.parse(localStorage.getItem(SEEN) || '{}'); } catch (e) {}
  let curReg = undefined, candReg = null, candT = 0, cineT = 0;
  let fly = null, flyGrace = false, pendingArrive = null;
  const _camP = new THREE.Vector3(), _camL = new THREE.Vector3();
  const safeCamY = (x, z, y) => {
    const g = Math.max(ctx.terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 99) : -99, 0);
    let top = g + 2.618;
    const boxes = ctx.boxes;
    if (boxes) for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b && x > b.x0 - 0.6 && x < b.x1 + 0.6 && z > b.z0 - 0.6 && z < b.z1 + 0.6 && b.top < g + 42 && b.top + 1.618 > top) top = b.top + 1.618;
    }
    return Math.max(y, top);
  };
  const flyTarget = name => (ctx.unify && ctx.unify.flyTarget ? ctx.unify.flyTarget(name) : ctx.zoneFlyTargets && ctx.zoneFlyTargets[name]) || null;
  const canFly = name => {
    if (!ctx.flyoverOn() || !name || name.includes(' · ')) return null;
    if (window.__bench && !ctx._forceFlyover) return null;
    if (ctx.freeCam || ctx.photoMode || ctx.mgActive || ctx.indoor || ctx.mapOpen || ctx.intro?.open || ctx.opening?.active || ctx.story?.cut || (ctx.trailer && ctx.trailer.ready) || ctx.aircraft?.flying || ctx.chute?.active || document.body.classList.contains('rs-modal') || document.body.classList.contains('st-cut')) return null;
    return flyTarget(name);
  };
  const swallowNextClick = () => {
    const eat = e => { e.preventDefault(); e.stopImmediatePropagation(); };
    addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', eat, true), 400);
  };
  const onSkipKey = e => { if (!fly || e.repeat) return; e.preventDefault(); e.stopImmediatePropagation(); stopFly(true); };
  const onSkipPtr = e => { if (!fly) return; e.preventDefault(); e.stopPropagation(); swallowNextClick(); stopFly(true); };
  const onSkipTouch = e => { if (!fly) return; if (e.cancelable) e.preventDefault(); e.stopPropagation(); swallowNextClick(); stopFly(true); };
  skipBtn.onclick = e => { e.stopPropagation(); stopFly(true); };
  function stopFly(skipped) {
    if (!fly) return;
    removeEventListener('keydown', onSkipKey, true);
    removeEventListener('pointerdown', onSkipPtr, true);
    removeEventListener('touchstart', onSkipTouch, true);
    skipBtn.hidden = true;
    const { onDone: cb, prevFrozen: prevF, savedPos, savedQuat } = fly;
    fly = null; flyGrace = true;
    document.body.classList.remove('fxFly');
    if (skipped) { document.body.classList.remove('fxCine'); cineT = 0; veilT = 0; veil.style.transition = 'none'; veil.style.opacity = 0; }
    else transition();
    player.frozen = prevF;
    camera.position.copy(savedPos); camera.quaternion.copy(savedQuat); lastCam.copy(camera.position);
    if (player.snapCamera) player.snapCamera();
    if (player.shiftView) player.shiftView();
    if (!document.body.classList.contains('st-cut') && !ctx.intro?.open && !ctx.opening?.active && !ctx.photoMode && !(ctx.trailer && ctx.trailer.ready)) ctx.freeCam = false;
    cb && cb();
  }
  function startFly(name, tgt, onDone) {
    const c0 = new THREE.Vector3(...tgt.camStart), c1 = new THREE.Vector3(...tgt.camEnd);
    const l0 = new THREE.Vector3(...tgt.lookStart), l1 = new THREE.Vector3(...tgt.lookEnd);
    c0.y = safeCamY(c0.x, c0.z, c0.y); c1.y = safeCamY(c1.x, c1.z, c1.y);
    const dx = c1.x - c0.x, dz = c1.z - c0.z, dl = Math.hypot(dx, dz) || 1;
    const arc = new THREE.Vector3(-dz / dl * dl * 0.13, 0, dx / dl * dl * 0.13);
    const prevFrozen = player.frozen, savedPos = camera.position.clone(), savedQuat = camera.quaternion.clone();
    ctx.freeCam = true; player.frozen = true; player.vel.set(0, 0, 0);
    if (player.hero) player.hero.anim.play(player.hero.set.idle, 0.25);
    camera.clearViewOffset && camera.clearViewOffset();
    camera.up.set(0, 1, 0); camera.position.copy(c0); camera.lookAt(l0); lastCam.copy(camera.position);
    fly = { name, t: 0, c0, c1, l0, l1, arc, prevFrozen, savedPos, savedQuat, onDone };
    document.body.classList.add('fxFly'); skipBtn.hidden = false;
    addEventListener('keydown', onSkipKey, true);
    addEventListener('pointerdown', onSkipPtr, true);
    addEventListener('touchstart', onSkipTouch, { capture: true, passive: false });
  }
  function cinema(name, opts = {}) {
    const first = !seen[name]; seen[name] = 1; try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch (e) {}
    reg.innerHTML = `<small>${first ? '✦ Vùng mới khám phá ✦' : 'Bạn đang ở'}</small><b></b>`; reg.querySelector('b').textContent = name;
    document.body.classList.add('fxCine');
    const tgt = first && !opts.noFly ? canFly(name) : null;
    cineT = tgt ? FLY_DUR : (first ? 4.236 : 2.618);
    if (first && ctx.note) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => ctx.note(f, 0.07, 1.3), i * 144));   // hợp âm rải chào vùng mới
    if (tgt) startFly(name, tgt, opts.onDone);
    else if (opts.onDone) opts.onDone();
    return !!tgt;
  }

  // ---------- cập nhật ----------
  let vyPrev = 0, shake = 0, t = 0, veilT = 0, hold = 0, mgPrev = null, inPrev = null; let mv = 0; const lastP = new THREE.Vector3().copy(player.pos), lastCam = new THREE.Vector3().copy(camera.position), q = new THREE.Quaternion(), e3 = new THREE.Euler();
  ctx.camShake = a => { shake = Math.max(shake, a); };   // juice.js: rung camera (rad, xoay nhẹ)
  const transition = () => { veil.style.transition = 'none'; veil.style.opacity = 1; veilT = 0.146; };
  // biên dịch shader/tải texture phần chưa vẽ lần nào quanh chỗ mới (smooth.js) trong lúc màn còn che
  const warmHere = () => { if (!ctx.prewarm || !ctx.warmed) return; ctx.zoneBusy = (ctx.zoneBusy || 0) + 1; setTimeout(() => ctx.prewarm().then(ctx.settle).finally(() => { ctx.zoneBusy--; }), 0); };
  // dịch chuyển xa (bản đồ, cửa, phà…): che ngay lúc dịch chuyển (camera có thể bám theo từ từ → không thấy "nhảy" ở update)
  { const tp = player.teleport; player.teleport = function (...a) { const x = player.pos.x, z = player.pos.z, r = tp.apply(this, a); if ((player.pos.x - x) ** 2 + (player.pos.z - z) ** 2 > 21 * 21) { transition(); warmHere(); if (curReg !== undefined) { const nr = regionAt(player.pos.x, player.pos.z); if (nr && nr !== curReg) { candReg = nr; candT = 0.08; } } } return r; }; }
  function update(dt) {
    t += dt;
    if (curReg === undefined) {
      curReg = candReg = regionAt(player.pos.x, player.pos.z);
      if (curReg && !seen[curReg]) { seen[curReg] = 1; try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch (e) {} }
    }
    // màn chuyển: camera nhảy xa (vào nhà, lên tầng, dịch chuyển) hoặc vào/ra mini game, toà nhà → che tối rồi mở dần (~0,4 s)
    const mgk = ctx.mgActive || null, ink = ctx.indoor ? ctx.indoor.floor : null;
    if (fly || flyGrace) { flyGrace = false; if (mgk !== mgPrev || ink !== inPrev) transition(); }
    else if (camera.position.distanceToSquared(lastCam) > 21 * 21 || mgk !== mgPrev || ink !== inPrev) transition();
    mgPrev = mgk; inPrev = ink; lastCam.copy(camera.position);
    // khu đang dựng/biên dịch shader (ctx.zoneBusy, smooth.js) ngay sau dịch chuyển: giữ màn tối (≤ φ³ ≈ 4,2 s) → không thấy khựng/hiện dở
    if (veilT > 0 && (veilT -= dt) <= 0) { if (ctx.zoneBusy > 0 && (hold += dt) < 4.236) veilT = 1e-3; else { hold = 0; veil.style.transition = 'opacity .382s ease-out'; veil.style.opacity = 0; } }
    ctx.veiled = veilT > 0;
    // rung camera khi tiếp đất từ trên cao (xoay nhẹ, không dời vị trí → không lẫn với camera bám nhân vật)
    const vy = player.vy, p = player.pos;
    if (vyPrev < -10 && vy > -0.5 && !player.vehicle && ctx.terrain.heightAt(p.x, p.z) > 0.2) { const k = Math.min(1, (-vyPrev - 10) / 13); shake = Math.max(shake, 0.009 + k * 0.022); ctx.vibrate(Math.round(21 + k * 34)); }
    vyPrev = vy;
    if (shake > 1e-4 && !ctx.photoMode) {
      e3.set(Math.sin(t * 61) * shake, Math.sin(t * 47 + 1.3) * shake * 0.618, Math.sin(t * 73 + 2.1) * shake * 0.382); camera.quaternion.multiply(q.setFromEuler(e3)); shake *= Math.exp(-dt * 13);
    }
    // vệt gió: bay nhanh (máy bay, khinh khí cầu, chổi…) ≥ 21 m/s
    // tốc độ thật theo vị trí (máy bay tự dời nhân vật, player.speed = 0) → ctx.moveSpeed dùng chung (audio.js: gió, lớp nhịp)
    if (dt > 0) { const d = Math.hypot(p.x - lastP.x, p.y - lastP.y, p.z - lastP.z) / dt; mv += ((d > 200 ? mv : d) - mv) * Math.min(1, dt * 5); } lastP.copy(p); if (!Number.isFinite(mv)) mv = 0; ctx.moveSpeed = mv;
    const V = player.vehicle, sp = mv, want = V && V.fly && !ctx.photoMode ? Math.min(1, Math.max(0, (sp - 21) / 21)) : 0;
    SU.uOp.value += (want * 0.55 - SU.uOp.value) * Math.min(1, dt * 3); streak.visible = SU.uOp.value > 0.01;
    if (streak.visible) { SU.uT.value += dt * (13 + sp * 0.618); SU.uLen.value = 0.8 + Math.min(3, sp / 21); }
    // flyover giới thiệu vùng mới (2,618 s, lướt từ góc toàn cảnh xuống cổng vùng)
    if (fly) {
      if (document.body.classList.contains('st-cut') || ctx.intro?.open || ctx.opening?.active || ctx.photoMode || ctx.mgActive || ctx.mapOpen || document.body.classList.contains('rs-modal')) stopFly(true);
      else {
        fly.t += dt; player.frozen = true; player.root.position.copy(player.pos);
        if (player.hero) player.hero.anim.update(dt);
        const u = Math.min(1, fly.t / FLY_DUR), e = u * u * u * (u * (u * 6 - 15) + 10);
        _camP.lerpVectors(fly.c0, fly.c1, e).addScaledVector(fly.arc, Math.sin(Math.PI * e));
        _camP.y = safeCamY(_camP.x, _camP.z, _camP.y);
        _camL.lerpVectors(fly.l0, fly.l1, e);
        camera.up.set(0, 1, 0); camera.position.copy(_camP); camera.lookAt(_camL); lastCam.copy(camera.position);
        if (fly.t >= FLY_DUR) stopFly(false);
      }
    }
    // vùng mới: giữ ổn định 1 s rồi mới hiện (không nháy khi đi dọc mép)
    if (cineT > 0 && (cineT -= dt) <= 0) document.body.classList.remove('fxCine');
    const busyUI = ctx.veiled || ctx.loading?.veil || ctx.intro?.open || ctx.opening?.active || ctx.story?.cut || ctx.photoMode || ctx.mapOpen || ctx.mgActive || ctx.tutorial?.open || document.querySelector('#tut.on') || document.body.classList.contains('rs-modal');
    if (pendingArrive && !fly) {
      pendingArrive.t += dt;
      if (!busyUI && (!ctx.zoneBusy || pendingArrive.t > 2) && !ctx.freeCam) {
        const pa = pendingArrive; pendingArrive = null; curReg = candReg = pa.name;
        cinema(pa.name, { onDone: pa.onDone });
      }
    }
    if ((candT -= dt) <= 0) {
      const airHigh = ctx.aircraft?.flying || ctx.chute?.active || ctx.regions?.riding || (player.vehicle?.fly && p.y > ctx.terrain.heightAt(p.x, p.z) + 13);
      if (busyUI || ctx.freeCam || airHigh || fly || pendingArrive) { candT = 0.25; }
      else {
        candT = 0.5; const r = ctx.indoor || ctx.mgActive ? curReg : regionAt(p.x, p.z);
        if (r !== curReg) { if (r === candReg) { if (curReg !== undefined && r) cinema(r); curReg = r; } candReg = r; } else candReg = r;
      }
    }
  }
  return {
    update, pop, coins, transition, cinema, regionAt, streak,
    arrive: (name, onDone) => { pendingArrive = { name, onDone, t: 0 }; },
    skipFlyover: () => stopFly(true),
    get flying() { return !!fly; },
    get pending() { return !!pendingArrive; },
    seen: () => ({ ...seen }),
    resetSeen: () => { seen = {}; if (curReg) seen[curReg] = 1; try { localStorage.setItem(SEEN, JSON.stringify(seen)); } catch (e) {} },
    flyoverOn: () => ctx.flyoverOn(),
    setFlyover: v => ctx.setFlyover(v),
  };
}
