// academy/far.js — BÓNG LÂU ĐÀI TRONG SƯƠNG (lớp cảnh xa) + khối lâu đài greybox.
// Thế giới chỉ vẽ tới 296 m (sương đặc). Để thấy lâu đài từ ~1 km mà không tăng tầm nhìn cả game:
// một mesh bóng (~3 k tam giác, 1–2 draw call) được "kéo" về cách camera 233 m (Fibonacci, trong mặt cắt xa 296 m) và
// thu nhỏ đúng tỷ lệ khoảng cách (cùng góc nhìn, cùng hình chiếu) → nhìn y như vật thật ở xa.
// Màu = màu sương pha tối, càng xa càng nhạt (phối cảnh không khí); lại gần 377 → 296 m thì tan vào sương, khối thật hiện ra.
import * as THREE from 'three';
import { C, ROT, heightLocal, toWorld, ISLE } from './plan.js';
import { castleFarGeo } from './castle.js';
import { CFG } from '../config.js';
import { bakeOrthoAtlas } from '../terrain.js';

const NEAR = CFG.view.far, PULL = 233, FAR = 1597, CLEAR = NEAR + 89, IMP_FAR = 610;   // NEAR theo mặt cắt xa thật · > 610 m (chân trời đảo chính): dùng billboard impostor 2 tam giác thay proxy 3D ~4,7–14,7 k tam giác
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** gò đảo thô (lưới 21 m) cho bóng xa */
function moundGeo() {
  const st = 21, U0 = ISLE.u - ISLE.hu - 21, U1 = ISLE.u + ISLE.hu + 21, V = ISLE.hv + 21, nu = Math.ceil((U1 - U0) / st), nv = Math.ceil(2 * V / st);
  const pos = [], idx = [];
  for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) {
    const u = U0 + j * st, v = -V + i * st, [x, z] = toWorld(u, v);
    pos.push(v, Math.max(-2, heightLocal(u, v, x, z)), u);
  }
  const w = nv + 1;
  for (let j = 0; j < nu; j++) for (let i = 0; i < nv; i++) { const a = j * w + i, bb = a + w, c = a + 1, d = bb + 1; idx.push(a, bb, c, c, bb, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); ng.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(ng.attributes.position.count * 3).fill(0.82), 3));
  return ng;
}

// tô sáng/tối theo hướng mặt (nắng chiều từ tây nam) → bóng có khối, không phẳng như giấy
function shadeByNormal(g) {
  const n = g.attributes.normal, c = g.attributes.color, L = new THREE.Vector3(-0.5, 0.62, 0.6).normalize();
  for (let i = 0; i < n.count; i++) { const k = 0.78 + 0.22 * Math.max(0, n.getX(i) * L.x + n.getY(i) * L.y + n.getZ(i) * L.z); c.setXYZ(i, k, k, k); }
  return g;
}

export function createFar(ctx) {
  const { scene, camera } = ctx;
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const FG = castleFarGeo(), castle = new THREE.Mesh(shadeByNormal(FG.geo), mat), mound = new THREE.Mesh(shadeByNormal(moundGeo()), mat);
  const winMat = new THREE.MeshBasicMaterial({ color: '#ffd98a', fog: false, transparent: true }), wins = new THREE.Mesh(FG.win, winMat);   // đốm cửa sổ ban đêm
  const g = new THREE.Group(); g.add(castle, mound, wins); g.rotation.y = ROT; g.name = 'academy-far';
  for (const m of [castle, mound, wins]) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.updateMatrix(); }
  scene.add(g);
  const C3 = new THREE.Vector3(C[0], 0, C[1]), d3 = new THREE.Vector3(), sil = new THREE.Color(), slate = new THREE.Color('#3e4656');
  const self = { group: g, dist: 1e9, moundOn: true };
  // Billboard Impostor 8 góc (4×2 trong atlas 1024×128): nướng lười khi đứng từ xa để không ảnh hưởng thời gian vào game
  let imp = null, impU = null, impDone = false;
  function buildImpostor() {
    const TW = 256, TH = 64, COLS = 4, ROWS = 2, ANGLES = 8;
    const { rgba, w, h, y0 } = bakeOrthoAtlas(
      [{ geo: castle.geometry, mode: 'shade' }, { geo: mound.geometry, mode: 'shade' }, { geo: wins.geometry, mode: 'win' }],
      { angles: ANGLES, tileW: TW, tileH: TH, cols: COLS, atlasW: TW * COLS, atlasH: TH * ROWS }
    );
    const tex = new THREE.DataTexture(rgba, TW * COLS, TH * ROWS, THREE.RGBAFormat);
    tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    impU = { uTex: { value: tex }, uTint: { value: mat.color }, uWinCol: { value: winMat.color }, uWinOp: { value: 0 }, uTile: { value: new THREE.Vector2(0, 0) } };
    const impMat = new THREE.ShaderMaterial({
      uniforms: impU, fog: false,
      vertexShader: `uniform vec2 uTile; varying vec2 vUv;
        void main(){
          vec2 c = clamp(uv, vec2(${(0.5 / TW).toFixed(5)}, ${(0.5 / TH).toFixed(5)}), vec2(${(1 - 0.5 / TW).toFixed(5)}, ${(1 - 0.5 / TH).toFixed(5)}));
          vUv = (uTile + c) / vec2(${COLS}., ${ROWS}.);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `uniform sampler2D uTex; uniform vec3 uTint, uWinCol; uniform float uWinOp; varying vec2 vUv;
        void main(){
          vec4 t = texture2D(uTex, vUv);
          if (t.a < 0.45) discard;
          vec3 col = mix(uTint * t.r, uWinCol, t.g * uWinOp);
          gl_FragColor = vec4(col, 1.);
          #include <colorspace_fragment>
        }`,
    });
    imp = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, y0 + h * 0.5, 0), impMat);
    imp.frustumCulled = false; imp.name = 'academy-far-impostor'; imp.visible = false;
    g.add(imp);
  }
  self.update = () => {
    const cam = camera.position, fog = scene.fog;
    d3.subVectors(C3, cam); const d = Math.hypot(d3.x, d3.z); self.dist = d;
    if (d < NEAR || !fog) { g.visible = false; return; }
    g.visible = true;
    const s = Math.min(1, PULL / d); g.position.copy(cam).addScaledVector(d3, s); g.scale.setScalar(s);
    // phối cảnh không khí: 296 m tan hẳn vào sương → 377 m rõ nhất → xa dần nhạt lại (tối đa 1/φ)
    const k = 1 - (1 - (0.38 + 0.24 * smooth(CLEAR, FAR, d))) * smooth(NEAR, CLEAR, d);
    sil.copy(fog.color).multiplyScalar(0.56).lerp(slate, 0.38); mat.color.copy(sil).lerp(fog.color, k);
    const n = ctx.sky && ctx.sky.state ? ctx.sky.state.night || 0 : 0;
    const wOp = n > 0.15 ? Math.min(1, (n - 0.15) * 2) * (1 - k * 0.6) : 0;
    winMat.opacity = wOp;
    const useImp = d >= IMP_FAR && self.moundOn;
    if (useImp && !impDone) { impDone = true; buildImpostor(); }
    if (useImp && imp) {
      castle.visible = mound.visible = wins.visible = false; imp.visible = true;
      const localAng = Math.atan2(-d3.x, -d3.z) - ROT;
      const idx = ((Math.round(localAng / (Math.PI / 4)) % 8) + 8) % 8;
      imp.rotation.y = localAng;
      impU.uTile.value.set(idx % 4, Math.floor(idx / 4));
      impU.uWinOp.value = wOp;
    } else {
      if (imp) imp.visible = false;
      castle.visible = true; mound.visible = self.moundOn; wins.visible = n > 0.15;
    }
  };
  return self;
}
