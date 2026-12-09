// post.js — Hậu kỳ gộp 1 pass: làm nét thích ứng + tia nắng + chỉnh màu theo giờ + vignette + tone mapping ACES + sRGB (trước: 2 pass toàn màn hình,
//   pass sau đọc lại cả ảnh half-float chỉ để tone map) · MSAA trong render target (máy yếu tự giảm 2x → tắt) · lọc dị hướng · bloom nhẹ
//   (điện thoại: chỉ ở ✨ Đẹp, tính ở 1/4 độ phân giải). Không SSAO cho nhẹ máy. MSAA tắt → FXAA rút gọn trong pass cuối (hết răng cưa nhấp nháy).
//   Không có UnrealBloom (điện thoại, máy hạ mức 1) → bloom nhẹ gộp vào pass chỉnh màu (uGlow) từ ảnh điểm sáng 1/8 (glowPass, 1/64 số điểm ảnh):
//   điện thoại đúng 1 lớp hậu kỳ toàn màn hình.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { CFG } from './config.js';

export function createPost(renderer, scene, camera) {
  const Q = CFG.quality;
  // lọc dị hướng: texture tạo SAU dòng này (model, biển chữ canvas) tự nhận; texture có sẵn được quét bù ở render()
  const ANISO = Math.min(Q.anisotropy, renderer.capabilities.getMaxAnisotropy()); THREE.Texture.DEFAULT_ANISOTROPY = ANISO;
  const basePR = renderer.getPixelRatio();
  // CHẶN NaN/inf: render target half-float tràn (> 65504 → inf) hoặc shader lỗi (pow số âm, chia 0) cho NaN → tone mapping
  // NaN → điểm đen; bloom/làm nét lan NaN sang cả vùng → màn hình đen. Kiểm tra bằng bit (isnan bị fast-math của Metal/ANGLE bỏ qua).
  const FIN = `bool nfBad(float x){ return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u; }
      vec3 fin(vec3 c){ return (nfBad(c.r) || nfBad(c.g) || nfBad(c.b)) ? vec3(0.) : min(c, vec3(64.)); }`;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = Q.exposure;   // pass cuối áp dụng (đọc mỗi khung: brightness.js đổi)
  // khử răng cưa MSAA ngay trong render target của hậu kỳ (sắc nét, không nhoè như FXAA)
  const pr = renderer.getPixelRatio(), rt = new THREE.WebGLRenderTarget(innerWidth * pr, innerHeight * pr, { type: THREE.HalfFloatType, samples: Q.msaa });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  // bloom tính ở nửa độ phân giải (điện thoại 1/4: 5 tầng mờ × 2 lượt rất tốn băng thông)
  const BD = CFG.isMobile ? 4 : 2;
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / BD, innerHeight / BD), Q.bloomStrength, Q.bloomRadius, Q.bloomThreshold);
  composer.addPass(bloom);
  // bloom lấy điểm sáng → làm mờ rộng: 1 điểm NaN thành cả vùng đen → lọc NaN ngay ở bước lấy điểm sáng
  { const m = bloom.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('void main() {', FIN + '\n void main() {').replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); texel.rgb = fin( texel.rgb );'); m.needsUpdate = true;
    if (!m.fragmentShader.includes('fin( texel.rgb )')) console.warn('post.js: không chèn được lọc NaN vào bloom'); }
  // Hậu kỳ cuối (vẽ thẳng ra màn hình): tia nắng xuyên khe (god rays, 12 mẫu) + chỉnh màu + vignette + tone mapping + sRGB — 1 pass
  const grade = {
    tDiffuse: { value: null }, uAmt: { value: Q.vignette },
    uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1 }, uCon: { value: 1 }, uWarm: { value: Q.warmth }, uSat0: { value: Q.saturation },
    uSunUV: { value: new THREE.Vector2(0.5, 0.5) }, uRays: { value: 0 }, uSharp: { value: 0.18 }, uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) }, uRayCol: { value: new THREE.Color('#ffe2a8') }, uAsp: { value: 1 }, uAA: { value: Q.msaa ? 0 : 1 }, uDof: { value: 0 }, uGlow: { value: 0 }, uSplit: { value: Q.split ?? 0.382 }, tGlow: { value: null }, uGlowTx: { value: new THREE.Vector2(1 / 64, 1 / 64) },
    toneMappingExposure: { value: 1 },
  };
  const vignette = new ShaderPass({
    uniforms: grade,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse, tGlow; uniform float uAmt, uSat, uCon, uRays, uAsp, uWarm, uSat0, uSharp, uAA, uDof, uGlow, uSplit; uniform vec3 uLift, uGain, uRayCol; uniform vec2 uSunUV, uTexel, uGlowTx; varying vec2 vUv;
      ${FIN}
      vec3 tx(vec2 q){ return fin(texture2D(tDiffuse, q).rgb); }
      float lu(vec3 v){ v = v / (1. + v); return dot(v, vec3(0.299, 0.587, 0.114)); }   // độ sáng sau nén (HDR → gần mắt nhìn)
      void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb = fin(c.rgb);
        if (uAA > 0.5) {   // KHỬ RĂNG CƯA FXAA rút gọn (Lottes: 4 mẫu chéo + 4 mẫu dọc cạnh) — chỉ khi MSAA tắt (điện thoại mức 1–3, chế độ Mượt):
          // mép mái ngói, lan can, khung cửa hết nhấp nháy "rằn rằn" khi camera trôi; không làm nét chồng lên (làm nét khuếch đại bậc thang)
          vec2 t = uTexel; float lM = lu(c.rgb), lNW = lu(tx(vUv + vec2(-.5, .5) * t)), lNE = lu(tx(vUv + vec2(.5, .5) * t)), lSW = lu(tx(vUv + vec2(-.5, -.5) * t)), lSE = lu(tx(vUv + vec2(.5, -.5) * t));
          float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
          if (lMax - lMin > max(0.0312, lMax * 0.125)) {
            vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
            float red = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125), rcp = 1. / (min(abs(dir.x), abs(dir.y)) + red);
            dir = clamp(dir * rcp, -8., 8.) * t;
            vec3 A = 0.5 * (tx(vUv - dir * 0.1667) + tx(vUv + dir * 0.1667)), B = A * 0.5 + 0.25 * (tx(vUv - dir * 0.5) + tx(vUv + dir * 0.5));
            float lB = lu(B); c.rgb = (lB < lMin || lB > lMax) ? A : B;
          }
        } else if (uSharp > 0.01) {   // làm nét nhẹ (4 mẫu chữ thập, giới hạn biên độ để không viền sáng): ảnh hết nhoè khi máy hạ độ phân giải
          vec3 n = fin(texture2D(tDiffuse, vUv + vec2(0., uTexel.y)).rgb), s = fin(texture2D(tDiffuse, vUv - vec2(0., uTexel.y)).rgb), e = fin(texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.)).rgb), w = fin(texture2D(tDiffuse, vUv - vec2(uTexel.x, 0.)).rgb);
          vec3 mn = min(c.rgb, min(min(n, s), min(e, w))), mx = max(c.rgb, max(max(n, s), max(e, w)));
          c.rgb = clamp(c.rgb + (4. * c.rgb - n - s - e - w) * uSharp * 0.25, mn, mx);
        }
        if (uRays > 0.003) {   // tia nắng: cộng dồn chỗ sáng (trời) dọc đường về phía mặt trời → vệt sáng lọt qua cây, mái nhà
          vec2 dv = (uSunUV - vUv) / 12.; vec2 q = vUv; float acc = 0., w = 1.;
          for (int i = 0; i < 12; i++) { q += dv; vec3 s = fin(texture2D(tDiffuse, clamp(q, 0., 1.)).rgb); acc += smoothstep(0.78, 1.0, max(s.r, max(s.g, s.b))) * w; w *= 0.9; }
          vec2 o = (vUv - uSunUV) * vec2(uAsp, 1.); float fall = exp(-dot(o, o) * 2.2);
          c.rgb += uRayCol * acc / 7.2 * fall * uRays;
        }
        if (uGlow > 0.003) {   // BLOOM NHẸ GỘP (điện thoại / máy hạ mức): đọc ảnh điểm sáng 1/8 độ phân giải (glowPass, ~1/64 số điểm ảnh)
          // bằng lọc lều 9 mẫu × 2 bán kính (1 và φ² ô) → quầng mịn quanh đèn/mặt trời, thay UnrealBloom (≈ 10 pass toàn màn hình)
          vec2 o = uGlowTx; vec3 g = vec3(0.);
          for (int k = 0; k < 2; k++) { vec2 r = o * (k == 0 ? 1. : 2.618); float wk = k == 0 ? 1. : 0.618;
            g += wk * (4. * texture2D(tGlow, vUv).rgb
              + 2. * (texture2D(tGlow, vUv + vec2(r.x, 0.)).rgb + texture2D(tGlow, vUv - vec2(r.x, 0.)).rgb + texture2D(tGlow, vUv + vec2(0., r.y)).rgb + texture2D(tGlow, vUv - vec2(0., r.y)).rgb)
              + texture2D(tGlow, vUv + r).rgb + texture2D(tGlow, vUv - r).rgb + texture2D(tGlow, vUv + vec2(r.x, -r.y)).rgb + texture2D(tGlow, vUv + vec2(-r.x, r.y)).rgb) / 16.; }
          c.rgb += fin(g) * uGlow;
        }
        if (uDof > 0.005) {
          vec2 dd = (vUv - vec2(0.5, 0.48)) * vec2(1.0, 0.9);
          float blurK = smoothstep(0.24, 0.68, length(dd)) * uDof;
          if (blurK > 0.004) {
            vec2 off = uTexel * (2.6 * blurK);
            vec3 bcol = 0.25 * (tx(vUv + vec2(off.x, off.y)) + tx(vUv + vec2(-off.x, off.y)) + tx(vUv + vec2(off.x, -off.y)) + tx(vUv + vec2(-off.x, -off.y)));
            c.rgb = mix(c.rgb, bcol, min(0.75, blurK));
          }
        }
        c.rgb = uLift + c.rgb * uGain;                                         // tông màu theo giờ (sáng ấm, đêm lam)
        float l = dot(c.rgb, vec3(0.299, 0.587, 0.114)); c.rgb = max(mix(vec3(l), c.rgb, uSat * uSat0), 0.);
        c.rgb = max(vec3(0.), (c.rgb - 0.18) * uCon + 0.18);                  // tương phản quanh xám giữa (không gian tuyến tính)
        c.rgb *= vec3(1. + uWarm, 1. + uWarm * 0.35, 1. - uWarm);            // ấm nhẹ (nền cozy; bộ lọc ảnh photo.js đổi được)
        if (uSplit > 0.003) {   // ẤM sáng / LẠNH tối (công thức grade v3.7, threejs-cinematic-skill — MIT): nắng & da ấm, bóng râm hơi lam → không ngả sepia cả cảnh
          float ls = lu(c.rgb);
          c.rgb *= mix(vec3(1.), mix(vec3(0.98, 1.0, 1.03), vec3(1.045, 1.0, 0.91), smoothstep(0.12, 0.70, ls)), uSplit);
          c.rgb = mix(c.rgb, c.rgb * vec3(0.90, 0.985, 1.10), (1. - smoothstep(0.0, 0.38, ls)) * 0.65 * uSplit);
        }
        vec2 d = vUv - .5; c.rgb *= 1. - uAmt * smoothstep(0.25, 0.8, dot(d, d) * 2.);
        gl_FragColor = vec4(fin(c.rgb), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,   // vẽ ra màn hình: three tự chèn ACES + sRGB (như OutputPass) → không cần pass riêng
  });
  vignette.name = 'grade+tonemap';
  // glow: lượng bloom gộp mong muốn; tự về 0 khi UnrealBloom đang bật (PC / ✨ Đẹp / trailer) → không bao giờ 2 lớp bloom chồng nhau
  let glow = 0; const GD = 8;   // ảnh điểm sáng 1/8 mỗi chiều: 16 mẫu song tuyến phủ đủ 8×8 điểm ảnh → đèn nhỏ không nhấp nháy khi camera trôi
  const glowRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const glowQuad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uThr: { value: Q.bloomThreshold }, uTx: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uThr; uniform vec2 uTx; varying vec2 vUv; ${FIN}
      void main(){ vec3 s = vec3(0.);
        for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += fin(texture2D(tDiffuse, vUv + (vec2(float(x), float(y)) * 2. - 3.) * uTx).rgb);
        s /= 16.; float m = max(s.r, max(s.g, s.b));
        gl_FragColor = vec4(s * smoothstep(uThr, uThr + 0.618, m), 1.); }`,   // chỉ giữ phần vượt ngưỡng (đèn, mặt trời, kính loá), ngưỡng mềm 1/φ
    depthTest: false, depthWrite: false,
  }));
  const glowPass = new Pass(); glowPass.needsSwap = false; glowPass.name = 'glow 1/8';
  glowPass.render = function (rd, w, rb) { if (!(glow > 0) || bloom.enabled) return; const m = glowQuad.material; m.uniforms.tDiffuse.value = rb.texture;
    m.uniforms.uTx.value.set(1 / rb.width, 1 / rb.height); const prev = rd.getRenderTarget(); rd.setRenderTarget(glowRT); glowQuad.render(rd); rd.setRenderTarget(prev); };
  glowPass.setSize = (w, h) => { glowRT.setSize(Math.max(1, Math.ceil(w / GD)), Math.max(1, Math.ceil(h / GD))); grade.uGlowTx.value.set(1 / glowRT.width, 1 / glowRT.height); };
  grade.tGlow.value = glowRT.texture;
  composer.addPass(glowPass);
  { const r = vignette.render; vignette.render = function (rd, w, rb, dt, m) { this.uniforms.toneMappingExposure.value = rd.toneMappingExposure; this.uniforms.uGlow.value = bloom.enabled ? 0 : glow; return r.call(this, rd, w, rb, dt, m); }; }
  composer.addPass(vignette);
  bloom.enabled = Q.bloom;
  vignette.uniforms.uTexel.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr));
  composer.setSize(innerWidth, innerHeight);   // đúng kích thước theo pixelRatio khi tự tạo render target
  let frame = 0; const seen = new WeakSet();
  function sweepAniso() {
    scene.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) { if (seen.has(m)) continue; seen.add(m);
      for (const k of ['map', 'emissiveMap', 'alphaMap']) { const t = m[k]; if (t && t.anisotropy < ANISO && t.minFilter !== THREE.NearestFilter) { t.anisotropy = ANISO; t.needsUpdate = true; } } } });
  }
  return {
    composer, bloom, grade: vignette.uniforms,   // grade: ambience.js chỉnh theo giờ/thời tiết
    setGlow(v) { glow = v; }, get glow() { return glow; },   // bloom nhẹ gộp trong pass chỉnh màu (ocean.js applyQuality)
    // composer giữ pixelRatio riêng (lấy lúc tạo) → phải đồng bộ, nếu không hạ chất lượng không giảm độ phân giải thật
    setSize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); bloom.resolution.set(w / BD, h / BD); const pr = renderer.getPixelRatio(); vignette.uniforms.uTexel.value.set(1 / (w * pr), 1 / (h * pr)); },
    // đổi số mẫu MSAA (0 = tắt) khi máy yếu: cấp phát lại 2 render target ở lần vẽ sau
    // (độ phân giải đã hạ vì máy chậm → MSAA giảm còn 2x trước khi tắt hẳn)
    setMSAA(n) { if (n && renderer.getPixelRatio() < basePR) n = Math.min(n, 2); vignette.uniforms.uAA.value = n ? 0 : 1; for (const t of [composer.renderTarget1, composer.renderTarget2]) if (t.samples !== n) { t.samples = n; t.dispose(); } },
    render() { if (frame++ % 144 === 0 && frame < 144 * 21) sweepAniso(); composer.render(); },   // quét texture mới nạp trong ~1 phút đầu (Fibonacci 144 khung × 21)
  };
}
