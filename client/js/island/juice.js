// juice.js — PHẢN HỒI THỐNG NHẤT (skill game-design · game-feel.md §3): ctx.juice(kind, { pos, el, text, n, power, color })
//   Mỗi sự kiện ≥ 3 kênh: hình (hạt lấp lánh / nảy nút) · chuyển động (rung camera, dừng khung) · âm (cao độ ngẫu nhiên ±8 %) · chữ bay · rung máy (theo cài đặt 📳).
//   Sự kiện càng hiếm càng to: nhặt đồ < đúng câu < xong bước nhiệm vụ < mở khoá < lên cấp. Sai câu: nhẹ nhàng, không chế giễu.
//   Không cấp phát mỗi khung: 1 THREE.Points pool 144 hạt (1 draw call, ẩn khi rảnh) + 8 thẻ chữ DOM dùng lại. Bảng số: docs/gd-audit-feel.md §4.
import * as THREE from 'three';
import { setQuizJuice } from './quiz-ui.js';

const N = 144, PHI = 1.618;
// kind: [số hạt, màu, rung camera (rad), dừng khung (s), âm, rung máy, chữ mặc định, chờ tối thiểu giữa 2 lần (s)]
const K = {
  pickup:  [8,  '#ffd34d', 0,     0,     'pop',     13,               '',        0.05],
  correct: [13, '#7cf09a', 0.004, 0,     'right',   21,               '✓',       0.2],
  wrong:   [0,  '#ffb36b', 0,     0,     'oops',    0,                '',        0.3],
  quest:   [21, '#7fe6ff', 0.006, 0,     'quest',   [21, 34, 21],     '✅',      0.3],
  unlock:  [34, '#ff8fd0', 0.012, 0.04,  'unlock',  [21, 34, 21, 34], '🔓',      0.5],
  levelup: [55, '#ffe27a', 0.018, 0.06,  null,      null,             '',        1],   // âm + rung: skills.js (màn lên cấp)
  land:    [0,  '#e8dcc0', 0,     0,     'land',    0,                '',        0.15],
  bump:    [8,  '#ffffff', 0.01,  0.03,  'bump',    40,               '',        0.4],
};

export function createJuice(ctx) {
  const { scene, camera, player } = ctx;
  // ---------- hạt: pool vòng, mô phỏng trên CPU (≤ 144 điểm) ----------
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), life = new Float32Array(N), vel = new Float32Array(N * 3), size = new Float32Array(N);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('life', new THREE.BufferAttribute(life, 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float life, size; attribute vec3 color; varying float vL; varying vec3 vC; void main(){ vL = life; vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = size * (0.4 + life * 0.6) * 300. / -mv.z * step(0.001, life); }',
    fragmentShader: 'varying float vL; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - .5; float r = length(d), s = max(0., 1. - abs(d.x * d.y) * 60.); float a = smoothstep(.5, .1, r) * .7 + smoothstep(.5, 0., r) * s * .5; gl_FragColor = vec4(vC, a * vL); }' }));
  // hiện sẵn (0 hạt, cỡ 0) tới khi game làm nóng shader xong (ctx.warmed, smooth.js) → lần nổ hạt đầu không biên dịch shader giữa chừng (đo: khựng 2,3 s khi dịch chuyển)
  pts.frustumCulled = false; pts.visible = true; pts.renderOrder = 998; scene.add(pts);
  let head = 0, alive = 0; const c3 = new THREE.Color(), v3 = new THREE.Vector3();
  function burst(at, n, color, spread = 1) {
    c3.set(color);
    for (let k = 0; k < n; k++) {
      const i = head; head = (head + 1) % N; if (life[i] <= 0) alive++;
      const a = k * 2.39996, up = 0.5 + (k * 0.618 % 1);   // góc vàng: tung đều quanh vòng
      pos[i * 3] = at.x; pos[i * 3 + 1] = at.y; pos[i * 3 + 2] = at.z;
      vel[i * 3] = Math.cos(a) * spread * (1.3 + up); vel[i * 3 + 1] = 2.2 + up * 2.6 * spread; vel[i * 3 + 2] = Math.sin(a) * spread * (1.3 + up);
      col[i * 3] = c3.r; col[i * 3 + 1] = c3.g; col[i * 3 + 2] = c3.b; life[i] = 1; size[i] = (0.21 + (k % 3) * 0.08) * (spread > 1 ? PHI : 1);   // sự kiện lớn: hạt to ×φ
    }
    g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = true; pts.visible = true;
  }

  // ---------- chữ bay: 13 thẻ DOM dùng lại qua style.transform (--x/--y) ----------
  const TAG_N = 13;
  const css = document.createElement('style');
  css.textContent = `.jxT{position:fixed;left:0;top:0;z-index:33;pointer-events:none;font:900 21px/1 system-ui;color:#fff;white-space:nowrap;text-shadow:0 2px 0 #0008,0 0 13px var(--c,#ffe27a);opacity:0;display:none}
.jxT.go{display:block;will-change:transform,opacity;animation:jxUp 1.236s cubic-bezier(.2,.8,.3,1) forwards}.jxT.big{font-size:34px}
@keyframes jxUp{0%{opacity:0;transform:translate3d(var(--x,0px),var(--y,0px),0) translate(-50%,8px) scale(.5)}16%{opacity:1;transform:translate3d(var(--x,0px),var(--y,0px),0) translate(-50%,0) scale(1.2)}28%{transform:translate3d(var(--x,0px),var(--y,0px),0) translate(-50%,0) scale(1)}72%{opacity:1}100%{opacity:0;transform:translate3d(var(--x,0px),var(--y,0px),0) translate(-50%,-55px)}}
.jxOk{animation:jxOk .382s cubic-bezier(.3,1.6,.5,1)}@keyframes jxOk{0%{transform:scale(1)}40%{transform:scale(1.13)}100%{transform:scale(1)}}
.jxNo{animation:jxNo .382s ease-out}@keyframes jxNo{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}}`;
  document.head.appendChild(css);
  const tagSlots = Array.from({ length: TAG_N }, () => {
    const el = document.createElement('div');
    el.className = 'jxT';
    el.appendChild(document.createTextNode(''));
    document.body.appendChild(el);
    return { el, t: 0, active: false, text: '', color: '' };
  });
  let tagI = 0;
  function text(s, x, y, color, big) {
    let slot = null;
    for (let i = 0; i < TAG_N; i++) {
      const q = tagSlots[(tagI + i) % TAG_N];
      if (!q.active) { slot = q; tagI = (tagI + i + 1) % TAG_N; break; }
    }
    if (!slot) { slot = tagSlots[tagI]; tagI = (tagI + 1) % TAG_N; }
    const e = slot.el, hadGo = e.classList.contains('go');
    if (hadGo) e.className = 'jxT';
    if (slot.text !== s) { slot.text = s; e.firstChild.nodeValue = s; }
    e.style.setProperty('--x', x.toFixed(1) + 'px');
    e.style.setProperty('--y', y.toFixed(1) + 'px');
    if (slot.color !== color) { slot.color = color; e.style.setProperty('--c', color); }
    if (hadGo) void e.offsetWidth;
    e.className = big ? 'jxT go big' : 'jxT go';
    slot.active = true; slot.t = 1.25;
  }
  const _xy = [0, 0];
  const screenOf = p => { v3.copy(p).project(camera); if (v3.z > 1) return null; _xy[0] = (v3.x + 1) / 2 * innerWidth; _xy[1] = (1 - v3.y) / 2 * innerHeight; return _xy; };
  const pulse = (el, cls) => { if (!el || !el.classList) return; el.classList.remove('jxOk', 'jxNo'); void el.offsetWidth; el.classList.add(cls); };

  // ---------- âm tổng hợp thân thiện trẻ em (Web Audio, không cần file) ----------
  const RIGHT_F = [523, 659, 784], QUEST_F = [523, 659, 784, 1047], UNLOCK_S = [0, 4, 7, 12, 16, 19];
  const bell = (ac, out, t, f, v, d = 0.7, type = 'sine') => { const o = ac.createOscillator(), gn = ac.createGain(); o.type = type; o.frequency.value = f; gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(v, t + 0.008); gn.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(gn).connect(out); o.start(t); o.stop(t + d + 0.05); };
  const SYN = {
    pop: (ac, out, r) => { const t = ac.currentTime; bell(ac, out, t, 1319 * r, 0.12, 0.18, 'triangle'); bell(ac, out, t + 0.05, 1760 * r, 0.09, 0.25); },   // lách cách đồng xu
    right: (ac, out, r) => { const t = ac.currentTime; for (let i = 0; i < RIGHT_F.length; i++) { const f = RIGHT_F[i]; bell(ac, out, t + i * 0.07, f * 2 * r, 0.11, 0.6); bell(ac, out, t + i * 0.07, f * 4 * r, 0.03, 0.4); } },   // Đô–Mi–Son đi lên, sáng
    oops: (ac, out, r) => { const t = ac.currentTime; bell(ac, out, t, 440 * r, 0.07, 0.35, 'triangle'); bell(ac, out, t + 0.13, 392 * r, 0.06, 0.45, 'triangle'); },   // 2 nốt mềm đi xuống, nhỏ, không chói
    quest: (ac, out, r) => { const t = ac.currentTime; for (let i = 0; i < QUEST_F.length; i++) bell(ac, out, t + i * 0.08, QUEST_F[i] * r, 0.1, 0.8, 'triangle'); },
    unlock: (ac, out, r) => { const t = ac.currentTime; for (let i = 0; i < UNLOCK_S.length; i++) bell(ac, out, t + i * 0.055, 784 * 2 ** (UNLOCK_S[i] / 12) * r, 0.08, 0.9); bell(ac, out, t, 196 * r, 0.12, 1.1, 'triangle'); },
    bump: (ac, out, r) => { const t = ac.currentTime, o = ac.createOscillator(), gn = ac.createGain(); o.frequency.setValueAtTime(150 * r, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.16); gn.gain.setValueAtTime(0.32, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(gn).connect(out); o.start(t); o.stop(t + 0.25); },
  };
  let lastAns = 0;
  function sound(kind, power) {
    const A = ctx.audio; if (!A || !A.on || !A.bus) return; const ac = A.listener.context; if (ac.state !== 'running') return;
    const r = 1 + (Math.random() - 0.5) * 0.16;   // cao độ ±8 %
    if (kind === 'land') { ctx.sfx && ctx.sfx(power > 9 ? 'land' : 'step'); if (power > 9) ctx.sfx('step'); return; }   // tiếng chân theo mặt đất (audio.js surfaceAt) + uỵch khi rơi cao
    if (SYN[kind]) { SYN[kind](ac, A.bus.sfx, r); if (kind === 'right' || kind === 'oops') lastAns = performance.now(); }
  }
  // các nơi gọi sẵn ctx.sfx('ok'/'bad') ngay sau khi trả lời → bỏ để không chồng tiếng với chuông đúng/sai mới
  { const f = ctx.sfx; if (f) ctx.sfx = (k, ...a) => (k === 'ok' || k === 'bad') && performance.now() - lastAns < 250 ? undefined : f(k, ...a); }

  // ---------- API ----------
  const last = {}, at = new THREE.Vector3(), _emptyO = {}, _burstO = { pos: v3 };
  function juice(kind, o = _emptyO) {
    const D = K[kind]; if (!D) return; const now = performance.now() / 1000;
    if (now - (last[kind] || -9) < D[7]) return; last[kind] = now;
    const [n, color0, shake, stop, snd, vib, txt0] = D, color = o.color || color0, power = o.power || 0;
    // hình: hạt tại vật / người chơi
    if (o.pos) at.copy(o.pos); else { at.copy(player.pos); at.y += 1.2; }
    if (kind === 'land') { at.y -= 1.1; if (power > 6 && !ctx.photoMode) burst(at, Math.min(13, power | 0), color, 0.5); }   // bụi chân (player.js thêm bụi lớn khi rơi cao)
    else if (n && !ctx.photoMode) burst(at, n, color, kind === 'levelup' || kind === 'unlock' ? PHI : 1);
    if (o.el) pulse(o.el, kind === 'wrong' ? 'jxNo' : 'jxOk');
    // chuyển động
    const sh = kind === 'land' ? (power > 6 && power <= 10 ? 0.003 + (power - 6) * 0.0012 : 0) : shake;   // rơi cao > 10 m/s: feel.js rung mạnh hơn
    if (sh && ctx.camShake) ctx.camShake(sh);
    if (stop) ctx.hitStop = Math.max(ctx.hitStop || 0, stop);
    // âm
    if (snd) sound(snd, power);
    // chữ bay
    const s = o.text ?? txt0;
    if (s) { let xy = null; if (o.el && o.el.getBoundingClientRect) { const r = o.el.getBoundingClientRect(); _xy[0] = r.left + r.width / 2; _xy[1] = r.top; xy = _xy; } else xy = screenOf(at); if (xy) text(s, xy[0], xy[1] - 13, color, kind === 'levelup' || kind === 'unlock'); }
    // rung máy (tắt theo mặc định, bảng 🎚️)
    if (kind === 'land' ? power > 8 && power <= 10 : vib) ctx.vibrate && ctx.vibrate(kind === 'land' ? 13 : vib);   // rơi > 10 m/s: feel.js rung mạnh hơn
  }
  setQuizJuice((ok, el) => juice(ok ? 'correct' : 'wrong', { el }));
  ctx.juice = juice; ctx.juiceFx = { get alive() { return alive; } };
  if (ctx.feel) ctx.feel.burst = p => { v3.copy(p); v3.y += 0.3; juice('pickup', _burstO); };   // economy/pickups.js gọi sẵn feel.burst

  function update(dt) {
    for (let i = 0; i < TAG_N; i++) {
      const s = tagSlots[i];
      if (s.active && (s.t -= dt) <= 0) { s.active = false; s.el.className = 'jxT'; }
    }
    if (!alive) { if (pts.visible && ctx.warmed) pts.visible = false; return; }
    const G = 6.5, drag = Math.exp(-dt * 2.2); let live = 0;
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt / 0.9; if (life[i] <= 0) { life[i] = 0; continue; } live++;
      vel[i * 3] *= drag; vel[i * 3 + 2] *= drag; vel[i * 3 + 1] = vel[i * 3 + 1] * drag - G * dt;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
    }
    alive = live; g.attributes.position.needsUpdate = g.attributes.life.needsUpdate = true; if (!alive) pts.visible = false;
  }
  return { update, juice, burst, get alive() { return alive; } };
}
