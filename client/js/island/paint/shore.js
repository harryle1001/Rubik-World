// paint/shore.js — BỜ HỒ SỐNG ĐỘNG quanh hồ bán nguyệt phía nam trường (nâng cấp 3h the-gioi):
// • Bờ đá cuội: viên cuội dẹt màu đá ấm rải dọc mép nước (1 InstancedMesh, toon).
// • Lau sậy + cỏ nến (bông nâu): tấm vẽ tay bắt chéo, lay theo gió WIND (1 InstancedMesh, alphaTest).
// • Lá súng + hoa súng hồng/trắng nổi, dập dềnh nhẹ (1 InstancedMesh, tranh vẽ canvas).
// • Chuồn chuồn: 8 con bay lượn trên mặt hồ, tính hoàn toàn trên GPU (1 InstancedMesh).
// Tổng 4 draw call, chỉ vẽ khi camera trong 144 m quanh hồ; không cấp phát mỗi khung. Số lượng theo Fibonacci, bán kính theo φ.
import * as THREE from 'three';
import { CFG } from '../config.js';
import { gradientMap, toon } from '../style.js';
import { WIND } from '../terrain.js';
import { LAGOON, blocked } from '../layout.js';

const TAU = Math.PI * 2;
function paintAtlas() {   // 4 ô 128²: 0 lau sậy · 1 cỏ nến · 2 lá súng · 3 hoa súng
  const C = 128, cv = document.createElement('canvas'); cv.width = C * 4; cv.height = C;
  const g = cv.getContext('2d'); let s = 377; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const INK = 'rgba(61,43,63,.45)';
  const blade = (ox, x0, x1, y1, w, c0, c1) => { const bx = ox + x0, by = C - 2, tx = ox + x1, ty = y1, mx = (bx + tx) / 2 + (x1 - x0) * 0.3, my = (by + ty) / 2;
    const gr = g.createLinearGradient(0, by, 0, ty); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.beginPath(); g.moveTo(bx - w, by); g.quadraticCurveTo(mx - w * 0.6, my, tx, ty); g.quadraticCurveTo(mx + w * 0.6, my, bx + w, by); g.closePath(); g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); };
  for (let i = 0; i < 13; i++) { const x0 = 34 + r() * 60; blade(0, x0, x0 + (r() - 0.5) * 40, 4 + r() * 30, 2.4 + r() * 1.4, '#5d8a45', i % 3 ? '#b7cf7a' : '#d7d79a'); }
  for (let i = 0; i < 7; i++) { const x0 = 36 + r() * 56; blade(C, x0, x0 + (r() - 0.5) * 50, 20 + r() * 40, 3.2, '#4f7f42', '#9cc067'); }
  for (let i = 0; i < 3; i++) { const x = 42 + i * 22 + (r() - 0.5) * 8, y = 14 + r() * 20; blade(C, x + 1, x, y + 26, 1.2, '#6a7d44', '#8a9a55');
    g.beginPath(); g.ellipse(C + x, y + 12, 4.2, 12, 0, 0, TAU); g.fillStyle = '#7a4f2e'; g.fill(); g.strokeStyle = INK; g.stroke(); }
  { const cx = C * 2.5, cy = C / 2, R = 56; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, 0.18, TAU - 0.18); g.closePath();
    const gr = g.createRadialGradient(cx - 12, cy - 12, 6, cx, cy, R); gr.addColorStop(0, '#8fc66a'); gr.addColorStop(1, '#4f8f4a'); g.fillStyle = gr; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(40,80,40,.35)'; g.lineWidth = 1.2; for (let k = 0; k < 9; k++) { const a = 0.5 + k * 0.62; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9); g.stroke(); } }
  { const cx = C * 3.5, cy = C / 2; for (let ring = 0; ring < 2; ring++) for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + ring * 0.39, R = ring ? 26 : 42;
      g.beginPath(); g.ellipse(cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55, R * 0.5, R * 0.2, a, 0, TAU); g.fillStyle = ring ? '#fff3f6' : '#f6a8c4'; g.fill(); g.strokeStyle = 'rgba(120,50,80,.4)'; g.lineWidth = 1; g.stroke(); }
    g.beginPath(); g.arc(cx, cy, 8, 0, TAU); g.fillStyle = '#ffd23f'; g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.shared = true; return t;
}

export function createShore(ctx) {
  const { scene, terrain, camera } = ctx, MOB = CFG.isMobile, W0 = CFG.island.waterLevel, L = LAGOON, h = (x, z) => terrain.heightAt(x, z);
  let sd = 610; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const group = new THREE.Group(); group.name = 'lagoon-shore'; scene.add(group);
  const atlas = paintAtlas(), o = new THREE.Object3D(), col = new THREE.Color();
  const arcPt = (rr, a) => [L.x + Math.cos(a) * rr, L.z + Math.sin(a) * rr];   // nửa vòng phía nam: a ∈ (0, π)

  // --- bờ đá cuội ---
  const nPeb = MOB ? 233 : 377, peb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), toon('#ffffff'), nPeb); peb.name = 'shore-pebbles';
  let n = 0;
  for (let i = 0; i < nPeb * 3 && n < nPeb; i++) {
    const a = 0.03 + rnd() * (Math.PI - 0.06), [x, z] = arcPt(L.r - 0.6 + rnd() * 2.8, a), y = h(x, z);
    if (y > W0 + 1.3 || (y > W0 + 0.2 && blocked(x, z, -1.4))) continue;
    const s = 0.12 + rnd() * rnd() * 0.42; o.position.set(x, Math.max(y, W0 - 0.15) + s * 0.12, z); o.rotation.set(rnd() * 0.4, rnd() * TAU, rnd() * 0.4); o.scale.set(s * (1 + rnd() * 0.618), s * 0.42, s); o.updateMatrix();
    peb.setMatrixAt(n, o.matrix); peb.setColorAt(n, col.set(['#ad9a82', '#c9b89a', '#8f8576', '#d8cbb0'][Math.floor(rnd() * 4)])); n++;
  }
  peb.count = n; peb.receiveShadow = true; group.add(peb);

  // --- lau sậy & cỏ nến (tấm bắt chéo) ---
  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), cross = quad.clone().rotateY(Math.PI / 2), reedGeo = new THREE.BufferGeometry();
  { const p = [], u = [], ix = []; let b = 0;
    for (const q of [quad, cross]) { p.push(...q.attributes.position.array); u.push(...q.attributes.uv.array); for (const v of q.index.array) ix.push(v + b); b += 4; }
    reedGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); reedGeo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); reedGeo.setIndex(ix); reedGeo.computeVertexNormals(); }
  const nReed = MOB ? 89 : 144, aCell = new Float32Array(nReed), reedMat = new THREE.MeshToonMaterial({ map: atlas, gradientMap, alphaTest: 0.5, side: THREE.DoubleSide });
  reedMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime: WIND.uTime, uWind: WIND.uWind });
    sh.vertexShader = 'attribute float aCell; uniform float uTime, uWind;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = vec2((uv.x + aCell) * 0.25, uv.y);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float sw = sin(uTime * 1.9 + ip.x * 0.7 + ip.z * 0.5) * (0.06 + uWind * 0.14);
        transformed.x += sw * position.y * position.y; transformed.z += sw * 0.5 * position.y * position.y;`); };
  reedMat.customProgramCacheKey = () => 'shore-reed';
  const reeds = new THREE.InstancedMesh(reedGeo, reedMat, nReed); reeds.name = 'shore-reeds'; n = 0;
  for (let i = 0; i < nReed * 4 && n < nReed; i++) {   // mọc thành 13 khóm theo phương vị, chỗ nước nông sát bờ
    const clump = Math.floor(rnd() * 13), a = 0.12 + (clump + 0.5) / 13 * (Math.PI - 0.24) + (rnd() - 0.5) * 0.11, [x, z] = arcPt(L.r - 2.2 + rnd() * 2.6, a), y = h(x, z);
    if (y < W0 - 0.9 || y > W0 + 0.8 || (y > W0 && blocked(x, z, -1.6))) continue;
    const s = 1.2 + rnd() * 0.9; o.position.set(x, Math.max(y, W0 - 0.6) - 0.05, z); o.rotation.set(0, rnd() * TAU, 0); o.scale.set(s * 0.8, s, s * 0.8); o.updateMatrix();
    reeds.setMatrixAt(n, o.matrix); aCell[n] = rnd() < 0.62 ? 0 : 1; n++;
  }
  reeds.count = n; reedGeo.setAttribute('aCell', new THREE.InstancedBufferAttribute(aCell, 1)); group.add(reeds);

  // --- lá súng + hoa súng nổi (polygonOffset: không z-fighting với mặt nước) ---
  const nPad = MOB ? 55 : 89, padCell = new Float32Array(nPad), padGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshToonMaterial({ map: atlas, gradientMap, alphaTest: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  padMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime: WIND.uTime });
    sh.vertexShader = 'attribute float aCell; uniform float uTime;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = vec2((uv.x + aCell) * 0.25, uv.y);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; transformed.y += (aCell > 2.5 ? 0.06 : 0.) + sin(uTime * 1.3 + ip.x * 1.7 + ip.z) * 0.012;`); };
  padMat.customProgramCacheKey = () => 'shore-pad';
  const pads = new THREE.InstancedMesh(padGeo, padMat, nPad); pads.name = 'water-lilies'; n = 0;
  for (let i = 0; i < nPad * 4 && n < nPad; i++) {
    const grp = Math.floor(rnd() * 5), a = 0.35 + grp * 0.6 + (rnd() - 0.5) * 0.34, [x, z] = arcPt(L.r * (0.62 + 0.26 * rnd()), a);
    if (h(x, z) > W0 - 0.35) continue;
    const flower = rnd() < 0.236, s = flower ? 0.42 + rnd() * 0.2 : 0.55 + rnd() * 0.5;
    o.position.set(x, W0 + 0.04, z); o.rotation.set(0, rnd() * TAU, 0); o.scale.setScalar(s); o.updateMatrix();
    pads.setMatrixAt(n, o.matrix); padCell[n] = flower ? 3 : 2; n++;
  }
  pads.count = n; padGeo.setAttribute('aCell', new THREE.InstancedBufferAttribute(padCell, 1)); pads.renderOrder = 2; group.add(pads);

  // --- chuồn chuồn (thân + 2 cặp cánh trong 1 hình), quỹ đạo số 8 tính trên GPU ---
  const nFly = 8, flyGeo = (() => { const parts = [new THREE.BoxGeometry(0.05, 0.05, 0.42).translate(0, 0, -0.06)];
    for (const zz of [0.04, -0.06]) for (const sx of [-1, 1]) parts.push(new THREE.PlaneGeometry(0.34, 0.07).rotateX(-Math.PI / 2).translate(sx * 0.19, 0.02, zz));
    const out = new THREE.BufferGeometry(), p = [], wing = [];
    parts.forEach((q, k) => { const P = q.toNonIndexed().attributes.position.array; p.push(...P); for (let j = 0; j < P.length / 3; j++) wing.push(k ? 1 : 0); });
    out.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); out.setAttribute('aWing', new THREE.Float32BufferAttribute(wing, 1)); return out; })();
  const flyMat = new THREE.MeshBasicMaterial({ color: '#2fa8c9', side: THREE.DoubleSide });
  const fU = { uTime: WIND.uTime, uC: { value: new THREE.Vector3(L.x, W0, L.z + L.r * 0.5) }, uR: { value: L.r * 0.62 } };
  flyMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, fU);
    sh.vertexShader = 'attribute float aWing; uniform float uTime, uR; uniform vec3 uC;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      float id = float(gl_InstanceID), t = uTime * (0.38 + 0.05 * id) + id * 2.4;
      vec2 p = vec2(sin(t) * uR * (0.4 + 0.1 * mod(id, 3.)), sin(t * 2.) * uR * 0.27) + vec2(sin(id * 3.1) * 6., cos(id * 1.7) * 4.);
      vec2 v = vec2(cos(t) * (0.4 + 0.1 * mod(id, 3.)), cos(t * 2.) * 0.54);
      float ya = atan(v.x, v.y), cy = cos(ya), sy = sin(ya);
      vec3 transformed = position; transformed.y += aWing * abs(position.x) * sin(uTime * 55. + id) * 0.45;
      transformed = vec3(transformed.x * cy + transformed.z * sy, transformed.y, -transformed.x * sy + transformed.z * cy);
      transformed += vec3(uC.x + p.x, uC.y + 0.55 + 0.25 * sin(t * 1.7 + id), uC.z + p.y);`)
      .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(transformed, 1.); gl_Position = projectionMatrix * mvPosition;'); };
  flyMat.customProgramCacheKey = () => 'shore-dragonfly';
  const flies = new THREE.InstancedMesh(flyGeo, flyMat, nFly); flies.name = 'water-dragonflies'; flies.frustumCulled = false;
  flies.boundingSphere = new THREE.Sphere(new THREE.Vector3(L.x, W0 + 0.5, L.z + L.r * 0.5), L.r * 0.75 + 8);
  flies.userData._fixedBS = 1; group.add(flies);

  for (const m of [peb, reeds, pads]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); m.castShadow = false; m.raycast = () => {}; }
  flies.raycast = () => {};
  function update() {
    const c = camera.position, d = Math.hypot(c.x - L.x, c.z - (L.z + L.r * 0.5)), want = d < 144 && !(ctx.underwater && ctx.underwater.on) && !ctx.mgActive;
    if (group.visible !== want) group.visible = want;
    if (want) flies.visible = (ctx.sky ? ctx.sky.state.night : 0) < 0.5 && d < 89;   // chuồn chuồn chỉ bay ban ngày, gần hồ
  }
  return { group, update };
}
