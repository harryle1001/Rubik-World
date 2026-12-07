// paint/bamboo.js — BỤI TRE LÀNG QUÊ (nâng cấp 3h the-gioi): cây đặc trưng còn thiếu của đảo (thông Đà Lạt, phượng, dừa đã có).
// 1 bụi = 8 thân tre có đốt (trụ 5 cạnh, khấc đốt sẫm) cong vồng ra ngoài + chùm lá tre dạng tấm vẽ tay ở ngọn, gộp thành 1 hình.
// 34 bụi (điện thoại 21) mọc ở bìa Rừng Đền Tri Thức và quanh Đồi thông, xa đường/khu/nhà; 2 InstancedMesh (thân · lá) = 2 draw call,
// lay theo gió WIND, ẩn khi camera xa > 233 m. Số theo Fibonacci, tỉ lệ thân/ngọn theo φ.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CFG } from '../config.js';
import { gradientMap } from '../style.js';
import { WIND } from '../terrain.js';
import { TEMPLE_C, RING, zoneAngle, blocked, PHI } from '../layout.js';

const TAU = Math.PI * 2;
function leafTex() {
  const C = 128, cv = document.createElement('canvas'); cv.width = cv.height = C; const g = cv.getContext('2d');
  let s = 89; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 89; i++) {   // lá tre (dày: ở xa mipmap vẫn đủ đặc, không thành cây trụi): thuôn dài, mũi nhọn, rủ xuống
    const x = 10 + r() * 108, y = 8 + r() * 96, a = 1.2 + (r() - 0.5) * 1.4, L = 22 + r() * 14, w = 3.4 + r() * 1.6;
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.4, -w, L, 0); g.quadraticCurveTo(L * 0.4, w, 0, 0);
    g.fillStyle = ['#6fae4e', '#8cc45c', '#5a9a46', '#a5d070'][i % 4]; g.fill(); g.strokeStyle = 'rgba(46,58,40,.45)'; g.lineWidth = 1; g.stroke(); g.restore();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.shared = true; return t;
}

function clumpGeos(rnd) {
  const culms = [], leaves = [], col = new THREE.Color();
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8 + rnd() * 0.5, r0 = 0.15 + rnd() * 0.3, H = 5.5 + rnd() * 3.4, lean = 0.1 + rnd() * 0.16, segs = 8;
    const g = new THREE.CylinderGeometry(0.045, 0.06, H, 5, segs, true).translate(0, H / 2, 0), p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k), t = y / H, bend = lean * H * t * t;   // thân cong vồng ra ngoài
      p.setX(k, p.getX(k) + Math.cos(a) * (r0 + bend)); p.setZ(k, p.getZ(k) + Math.sin(a) * (r0 + bend));
      const node = Math.abs((t * segs) - Math.round(t * segs)) < 0.04 ? 0.7 : 1;   // khấc đốt sẫm
      col.set(t < 0.15 ? '#9a9a52' : '#7fae4a').multiplyScalar(node * (0.9 + 0.2 * t)); c.set([col.r, col.g, col.b], k * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); culms.push(g);
    const tip = [Math.cos(a) * (r0 + lean * H), H, Math.sin(a) * (r0 + lean * H)];
    for (let k = 0; k < 3; k++) {   // chùm lá: 3 tấm bắt chéo quanh ngọn, rủ dần xuống theo thân (từ H/φ lên ngọn)
      const y = H * (1 / PHI + (1 - 1 / PHI) * (k + 0.5) / 3), t = y / H, bend = lean * H * t * t, sz = (1.4 + 0.9 * (1 - k / 3)) * PHI;
      const q = new THREE.PlaneGeometry(sz * 1.3, sz).rotateY(a + k * 1.05).rotateX(0.2).translate(Math.cos(a) * (r0 + bend) * 1.15, y, Math.sin(a) * (r0 + bend) * 1.15);
      leaves.push(q);
    }
    leaves.push(new THREE.PlaneGeometry(1.6 * PHI, 1.3 * PHI).rotateX(-1.2).rotateY(a).translate(...tip));
  }
  return { culm: mergeGeometries(culms), leaf: mergeGeometries(leaves) };
}

export function createBamboo(ctx) {
  const { scene, terrain, camera } = ctx, MOB = CFG.isMobile, W0 = CFG.island.waterLevel;
  let sd = 1597; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const { culm, leaf } = clumpGeos(rnd);
  const sway = (mat, key) => { mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime: WIND.uTime, uWind: WIND.uWind });
    sh.vertexShader = 'uniform float uTime, uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float hh = max(position.y, 0.) / 8.; hh *= hh;
      transformed.x += (sin(uTime * 1.3 + ip.x * 0.3) * 0.18 + uWind * 0.5) * hh; transformed.z += cos(uTime * 1.1 + ip.z * 0.3) * 0.12 * hh;`); };
    mat.customProgramCacheKey = () => key; return mat; };
  const cMat = sway(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap }), 'bamboo-culm');
  const lMat = sway(new THREE.MeshToonMaterial({ map: leafTex(), gradientMap, alphaTest: 0.382, side: THREE.DoubleSide }), 'bamboo-leaf');
  // chỗ mọc: bìa rừng quanh Đền (vòng 55–89 m) và quanh Đồi thông (khu B, vòng 55–89 m)
  const centers = [TEMPLE_C, [RING * Math.cos(zoneAngle(0)), RING * Math.sin(zoneAngle(0))]], spots = [], N = MOB ? 21 : 34;
  for (let i = 0; i < N * 21 && spots.length < N; i++) {
    const c = centers[i % 2], a = rnd() * TAU, r = 55 + rnd() * 34, x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r, h = terrain.heightAt(x, z);
    if (h < W0 + 1.6 || terrain.slopeAt(x, z) > 0.6 || blocked(x, z, 4) || Math.hypot(x, z) > 290 || spots.some(p => Math.hypot(p[0] - x, p[2] - z) < 8)) continue;
    spots.push([x, h - 0.1, z]);
  }
  const o = new THREE.Object3D(), mk = (geo, mat, name) => { const m = new THREE.InstancedMesh(geo, mat, spots.length); m.name = name;
    spots.forEach((p, i) => { o.position.set(...p); o.rotation.set(0, (i * 2.399) % TAU, 0); o.scale.setScalar(0.85 + ((i * 0.618) % 1) * 0.3); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = !MOB; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); return m; };
  const culms = mk(culm, cMat, 'nature-bamboo'), leaves = mk(leaf, lMat, 'nature-bamboo-leaf'); leaves.raycast = () => {};
  // collide.js bỏ qua mọi mesh tên nature-* → đăng ký collider tròn cho từng bụi tre theo bán kính thân tre ở tầm người (0,15–2,0 m)
  if (ctx.colliders && spots.length) {
    const p = culm.attributes.position; let rCulm = 0;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y >= 0.15 && y <= 2.0) rCulm = Math.max(rCulm, Math.hypot(p.getX(i), p.getZ(i))); }
    rCulm += 0.04;
    spots.forEach((pt, i) => { const sc = 0.85 + ((i * 0.618) % 1) * 0.3; ctx.colliders.push({ x: pt[0], z: pt[2], r: rCulm * sc, h: 7 }); });
    ctx.grid && ctx.grid.invalidate && ctx.grid.invalidate();
  }
  function update() {
    const c = camera.position, far = !spots.length || ctx.underwater && ctx.underwater.on || ctx.mgActive;
    let near = 1e9; if (!far) for (const ce of centers) near = Math.min(near, Math.hypot(c.x - ce[0], c.z - ce[1]) - 89);
    const v = !far && near < 233; if (culms.visible !== v) culms.visible = leaves.visible = v;
  }
  return { update, n: spots.length };
}
