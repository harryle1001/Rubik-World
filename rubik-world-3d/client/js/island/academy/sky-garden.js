// academy/sky-garden.js — VƯỜN HÀNH TINH BAY (khu phép mới, Khoa học — concept docs/giam-doc/concept/04-khu-phep-moi-a.jpg).
// Vào bằng TRANH-CỔNG: bức "Đêm đầy sao" trong Hội Trường Vạn Đăng (grand-hall.js gọi enter()). Ra: khung tranh ngược ở mép sân.
// Sân thượng tròn r 34 lơ lửng ở Tầng Mây (OY 2584, cách hội trường 610 m → không vẽ chồng), giữa là Mặt Trời pha lê trên hồ sen,
// 8 hành tinh bay theo quỹ đạo phát sáng (bán kính 5,5 … 31, chu kỳ theo tỉ lệ thật rút gọn), lầu ngắm sao mái cong kiểu Việt ở mép bắc.
// Lại gần hành tinh (≤ 3,4 m) → nút 🪐 nghe hành tinh kể (1 điều đúng khoa học, hợp lứa tuổi). Trời sao quanh sân = 1 khối cầu shader.
// Draw call ≈ 9; dựng khi người chơi ở Hội Trường (sẵn để bước vào không khựng); xa 89 s → freeAll.
import * as THREE from 'three';
import { Batch } from './geo.js';
import { stoneMaterial, lookChoice } from './castle.js';
import { C } from './plan.js';
import { mat } from '../sample/palette.js';
import { freeAll } from '../free.js';

const PI = Math.PI, OY = 2584, R = 34;
// [tên, màu, bán kính khối, bán kính quỹ đạo, chu kỳ (giây/vòng), cao bay, chuyện kể]
const PLANETS = [
  ['Sao Thuỷ', '#b8a99a', 0.55, 5.5, 8, 2.1, 'Em là hành tinh gần Mặt Trời nhất và nhỏ nhất. Một năm của em chỉ dài 88 ngày Trái Đất!'],
  ['Sao Kim', '#e8c27a', 0.85, 8, 13, 2.4, 'Em sáng nhất trên bầu trời sau Mặt Trăng — người ta gọi em là sao Mai (sáng sớm) và sao Hôm (chiều tối).'],
  ['Trái Đất', '#4a90d9', 0.9, 10.5, 21, 2.6, 'Đây là nhà của chúng ta: hành tinh duy nhất biết có sự sống, 71% bề mặt là nước.'],
  ['Sao Hoả', '#d0603a', 0.65, 13, 34, 2.3, 'Em có màu đỏ vì đất đá chứa nhiều gỉ sắt. Núi Olympus Mons của em cao gấp gần 3 lần đỉnh Everest.'],
  ['Sao Mộc', '#d9a66b', 2.1, 18, 55, 3.6, 'Em lớn nhất Hệ Mặt Trời — hơn 1.300 Trái Đất chui vừa trong em. Vết Đỏ Lớn là một cơn bão khổng lồ.'],
  ['Sao Thổ', '#e6cf8f', 1.8, 23, 89, 3.4, 'Vành đai đẹp của em làm từ hàng tỉ mẩu băng và đá. Em nhẹ đến mức nếu có bồn nước đủ lớn, em sẽ nổi!'],
  ['Sao Thiên Vương', '#8fd6e0', 1.3, 27, 144, 3.0, 'Em quay nằm nghiêng gần như lăn trên quỹ đạo, nên mỗi cực có 42 năm ngày rồi 42 năm đêm.'],
  ['Sao Hải Vương', '#4a6fe0', 1.25, 31, 233, 3.0, 'Em xa Mặt Trời nhất, gió trên em mạnh nhất Hệ Mặt Trời — hơn 2.000 km/giờ.'],
];

export function createSkyGarden(ctx) {
  const player = ctx.player, O = [C[0] + 610, C[1]];   // tâm sân (thế giới)
  let G = null, building = false, lastIn = 0, inside = false, planets = [], back = null, U = null, toHall = null;
  const loc = (x, z) => [x - O[0], z - O[1]];
  const isIn = (x, z, y) => { const [dx, dz] = loc(x, z); return y > OY - 40 && Math.hypot(dx, dz) < R + 2; };

  const prev = ctx.groundExtra;
  ctx.groundExtra = (x, z, y) => {
    const h0 = prev ? prev(x, z, y) : -99;
    if (!G || y === undefined || !isIn(x, z, y)) return h0;
    const [dx, dz] = loc(x, z), r = Math.hypot(dx, dz);
    let best = 0;
    if (Math.hypot(dx, dz + 28) < 6.2 && 0.55 <= y - OY + 1) best = Math.max(best, 0.55);   // nền lầu ngắm sao
    return Math.max(h0, OY + best);
  };

  function* steps() {
    const U0 = U = { uTime: { value: 0 } }, g = new THREE.Group(); g.name = 'academy-sky-garden'; g.position.set(O[0], OY, O[1]); g.visible = false;
    const stone = stoneMaterial(lookChoice()), S = new Batch(), GL = new Batch();
    // sân: đĩa đá + viền + lan can đá (con tiện mỗi 1,3 m) + lối 4 hướng; hồ sen vòng 13…21 m
    S.add(new THREE.CylinderGeometry(R, R - 2, 3.4, 55), '#d9cfbd', 0, -1.7, 0);
    S.add(new THREE.CylinderGeometry(R - 2, 5.5, 13, 34, 1, true), '#a3978a', 0, -10.1, 0);   // đáy nổi thuôn (nhìn từ mép thấy đảo bay)
    S.add(new THREE.TorusGeometry(R - 0.3, 0.3, 4, 89).rotateX(PI / 2), '#c9a24a', 0, 1.1, 0);
    for (let i = 0; i < 89; i++) { const t = i / 89 * 2 * PI; S.box(Math.cos(t) * (R - 0.3) - 0.1, Math.cos(t) * (R - 0.3) + 0.1, 0, 1.0, Math.sin(t) * (R - 0.3) - 0.1, Math.sin(t) * (R - 0.3) + 0.1, '#d9cfbd'); }
    S.add(new THREE.RingGeometry(21, 21.6, 55).rotateX(-PI / 2), '#c9a24a', 0, 0.03, 0); S.add(new THREE.RingGeometry(12.4, 13, 55).rotateX(-PI / 2), '#c9a24a', 0, 0.03, 0);
    GL.add(new THREE.RingGeometry(13, 21, 55).rotateX(-PI / 2), '#3fb8c8', 0, 0.02, 0);   // mặt hồ (phủ trên mặt sân, đi qua được như lội nước nông)
    for (let i = 0; i < 21; i++) { const t = i / 21 * 2 * PI + 0.3, r = 15 + (i % 3) * 2.1; GL.add(new THREE.CircleGeometry(0.8, 7).rotateX(-PI / 2), '#3f8a4c', Math.cos(t) * r, 0.04, Math.sin(t) * r); if (i % 2) GL.add(new THREE.ConeGeometry(0.34, 0.55, 6), '#ff9ab8', Math.cos(t) * r, 0.3, Math.sin(t) * r); }
    S.cyl(0, 0, 0, 4.2, 1.6, '#d9cfbd', 21); S.cyl(0, 1.6, 0, 3.4, 0.4, '#c9a24a', 21);   // bệ Mặt Trời
    yield;
    // lầu ngắm sao (mép bắc, tâm (0, −28)): nền r 6,2 cao 0,55, 8 cột, mái cong 2 tầng, kính thiên văn đồng
    S.cyl(0, 0, -28, 6.2, 0.55, '#c9bca6', 13);
    for (let i = 0; i < 8; i++) { const t = i / 8 * 2 * PI; S.cyl(Math.cos(t) * 5.2, 0.55, -28 + Math.sin(t) * 5.2, 0.26, 4.2, '#8a2a2a', 8); }
    S.add(new THREE.ConeGeometry(8.2, 2.6, 8, 1, true), '#3f4a56', 0, 6.05, -28); S.add(new THREE.ConeGeometry(4.6, 2.1, 8), '#3f4a56', 0, 8.1, -28); S.add(new THREE.SphereGeometry(0.42, 8, 6), '#c9a24a', 0, 9.4, -28);
    S.cyl(1.6, 0.55, -27, 0.08, 1.4, '#3a3344', 5); S.add(new THREE.CylinderGeometry(0.22, 0.3, 2.6, 10).rotateX(1.0), '#c9a24a', 1.6, 2.4, -27.6);
    // khung tranh-cổng về hội trường (mép nam, (0, 30)) — mặt là "Đêm đầy sao" xoáy
    S.box(-2.2, -1.8, 0, 5.4, 29.8, 30.2, '#c9a24a'); S.box(1.8, 2.2, 0, 5.4, 29.8, 30.2, '#c9a24a'); S.box(-2.2, 2.2, 5.4, 5.8, 29.8, 30.2, '#c9a24a');
    const mm = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, side: THREE.DoubleSide });
    mm.onBeforeCompile = sh => { Object.assign(sh.uniforms, U0); sh.vertexShader = 'varying vec2 vQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = uv;');
      sh.fragmentShader = 'uniform float uTime; varying vec2 vQ;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 p = vQ - vec2(0.5, 0.62); float r = length(p), a = atan(p.y, p.x) + uTime * 0.6 + r * 14.0;
          diffuseColor.rgb = mix(vec3(0.08, 0.12, 0.42), vec3(0.5, 0.62, 0.95), 0.5 + 0.5 * sin(a * 3.0)) + vec3(1.0, 0.9, 0.4) * smoothstep(0.05, 0.0, abs(r - 0.18 - 0.03 * sin(a * 5.0))); }`); };
    mm.customProgramCacheKey = () => 'sky-garden-portal';
    back = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5.4), mm); back.position.set(0, 2.7, 30); back.rotation.y = PI; back.userData.noCollide = true; g.add(back);
    const sm = new THREE.Mesh(S.build(), stone); sm.receiveShadow = true; g.add(sm);
    const gm = new THREE.Mesh(GL.build(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); gm.userData.noCollide = true; g.add(gm);
    yield;
    // trời sao quanh sân (khối cầu r 233, mặt trong) + Mặt Trời pha lê + quỹ đạo + 8 hành tinh
    const skyM = new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, depthWrite: false, fog: false });
    skyM.onBeforeCompile = sh => { Object.assign(sh.uniforms, U0); sh.vertexShader = 'varying vec3 vD;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vD = normalize(position);');
      sh.fragmentShader = 'uniform float uTime; varying vec3 vD;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 q = vD * 160.0; vec3 id = floor(q); float h = fract(sin(dot(id, vec3(127.1, 311.7, 74.7))) * 43758.5453);
          float star = step(0.985, h) * (0.6 + 0.4 * sin(uTime * (1.0 + h * 3.0) + h * 50.0));
          float band = exp(-pow(vD.y * 3.2 - sin(vD.x * 2.0) * 0.6, 2.0)) * 0.35;   // dải ngân hà
          diffuseColor.rgb = mix(vec3(0.05, 0.04, 0.14), vec3(0.2, 0.12, 0.36), clamp(vD.y * 0.5 + 0.5, 0.0, 1.0) * 0.4) + vec3(0.55, 0.45, 0.85) * band + vec3(1.0) * star; }`); };
    skyM.customProgramCacheKey = () => 'sky-garden-sky';
    const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(233, 34, 21), skyM); skyMesh.userData.noCollide = true; skyMesh.frustumCulled = false; skyMesh.renderOrder = -1; g.add(skyMesh);
    const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), mat('lampGlow')); sun.position.set(0, 5.5, 0); sun.userData.noCollide = true; g.add(sun);
    const OR = new Batch(); for (const P of PLANETS) OR.add(new THREE.TorusGeometry(P[3], 0.05, 3, 89).rotateX(PI / 2), '#9fe6ff', 0, P[5], 0);
    const om = new THREE.Mesh(OR.build(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.55 })); om.userData.noCollide = true; g.add(om);
    planets = PLANETS.map(P => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(P[2], 2), new THREE.MeshToonMaterial({ color: P[1], emissive: new THREE.Color(P[1]).multiplyScalar(0.45) })); m.castShadow = false; m.userData.noCollide = true; g.add(m);
      if (P[0] === 'Sao Thổ') { const ring = new THREE.Mesh(new THREE.RingGeometry(P[2] * 1.4, P[2] * 2.3, 34), new THREE.MeshBasicMaterial({ color: '#e8d9a8', side: THREE.DoubleSide, transparent: true, opacity: 0.8 })); ring.rotation.x = -PI / 2 + 0.4; m.add(ring); }
      return { P, m, ph: Math.random() * 2 * PI }; });
    ctx.scene.add(g); G = g; sunMesh = sun;
    yield;
  }
  let sunMesh = null;
  async function ensure() { if (G || building) return; building = true; try { await ctx.slice(steps()); if (ctx.prewarm && G) { G.visible = true; await ctx.prewarm(G); G.visible = inside; } } finally { building = false; } }
  let fadeEl = null;
  const fade = fn => { if (!fadeEl) { fadeEl = document.createElement('div'); Object.assign(fadeEl.style, { position: 'fixed', inset: 0, background: '#0c0a2a', opacity: 0, pointerEvents: 'none', transition: 'opacity .26s', zIndex: 40 }); document.body.appendChild(fadeEl); }
    fadeEl.style.opacity = 1; setTimeout(() => { fn(); setTimeout(() => { fadeEl.style.opacity = 0; }, 160); }, 262); };
  async function enter(backFn) {
    toHall = backFn || toHall; await ensure(); if (!G) return;
    fade(() => { player.vehicle = null; player.teleport(O[0], O[1] + 26, OY + 0.05); player.cam.yaw = 0; player.snapCamera && player.snapCamera(); ctx.sfx && ctx.sfx('magic');
      ctx.toast && ctx.toast('🌌 <b>Vườn Hành Tinh Bay</b> — em vừa bước vào bức tranh "Đêm đầy sao"! Lại gần từng hành tinh để nghe chúng kể chuyện.', 6500); });
  }
  const leave = () => fade(() => { if (toHall) toHall(); });

  const prevZone = ctx.zoneAt;
  ctx.zoneAt = (x, z) => { if (inside) return 'Học viện Pha Lê · Vườn Hành Tinh Bay'; return prevZone ? prevZone(x, z) : null; };
  function update(dt, wantReady) {
    const p = player.pos, now = performance.now(), t = Date.now() / 1000;
    if (wantReady) ensure();
    inside = !!G && isIn(p.x, p.z, p.y);
    if (!G) return;
    if (inside || wantReady) lastIn = now; else if (now - lastIn > 89000 && !building) { ctx.scene.remove(G); freeAll(G); G = null; planets = []; return; }
    G.visible = inside; if (!inside) return;
    U.uTime.value = t % 10000;
    if (ctx.weather && ctx.weather.cur) { const w = ctx.weather.cur; w.r = 0; w.f = 0; }
    if (sunMesh) { sunMesh.rotation.y = t * 0.2; sunMesh.position.y = 5.5 + Math.sin(t * 0.8) * 0.21; }
    const [dx, dz] = loc(p.x, p.z), r = Math.hypot(dx, dz);
    if (r > R - 1.0) { const k = (R - 1.0) / r; p.x = O[0] + dx * k; p.z = O[1] + dz * k; }   // lan can mép sân
    let near = null, nd = 3.4;
    for (const q of planets) { const [name, , rad, orb, per, hy] = q.P, a = q.ph + t * 2 * PI / per; q.m.position.set(Math.cos(a) * orb, hy + Math.sin(t + orb) * 0.13, Math.sin(a) * orb); q.m.rotation.y = t * 0.5;
      const d = Math.hypot(dx - q.m.position.x, dz - q.m.position.z) - rad; if (d < nd) { nd = d; near = q; } }
    if (near && ctx.offer) { const [name, , , , , , fact] = near.P; ctx.offer('🪐 Nghe ' + name + ' kể', () => { ctx.sfx && ctx.sfx('magic'); ctx.toast && ctx.toast(`🪐 <b>${name}</b>: ${fact}`, 7000); }, 8); }
    if (Math.hypot(dx, dz - 29.4) < 2.6 && ctx.offer) ctx.offer('🖼️ Bước ra khỏi tranh', leave, 9);
    if (p.y < OY - 30) player.teleport(O[0], O[1] + 26, OY + 0.05);
  }
  function unbuild() { if (G) { ctx.scene.remove(G); freeAll(G); G = null; planets = []; } }
  return { enter, update, unbuild, get inside() { return inside; } };
}
