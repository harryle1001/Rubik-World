// post.js — Hậu kỳ gộp 1 pass: làm nét thích ứng + tia nắng + chỉnh màu theo giờ + vignette + tone mapping ACES + sRGB (trước: 2 pass toàn màn hình,
//   pass sau đọc lại cả ảnh half-float chỉ để tone map) · MSAA trong render target (máy yếu tự giảm 2x → tắt) · lọc dị hướng · bloom nhẹ
//   (điện thoại: chỉ ở ✨ Đẹp, tính ở 1/4 độ phân giải). Không SSAO cho nhẹ máy. MSAA tắt → FXAA rút gọn trong pass cuối (hết răng cưa nhấp nháy).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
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
  // bloom tính ở 1/4 độ phân giải, 3 tầng mip thay vì 5 (giảm 4 fullscreen render-target pass mỗi khung)
  const BD = 4;
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / BD, innerHeight / BD), Q.bloomStrength, Q.bloomRadius, Q.bloomThreshold);
  {
    bloom.nMips = 3;
    for (let i = 3; i < 5; i++) { bloom.renderTargetsHorizontal[i]?.dispose(); bloom.renderTargetsVertical[i]?.dispose(); bloom.separableBlurMaterials[i]?.dispose(); }
    bloom.renderTargetsHorizontal.length = 3; bloom.renderTargetsVertical.length = 3; bloom.separableBlurMaterials.length = 3;
    bloom.compositeMaterial.dispose();
    bloom.compositeMaterial = new THREE.ShaderMaterial({
      defines: { NUM_MIPS: 3 },
      uniforms: {
        blurTexture1: { value: bloom.renderTargetsVertical[0].texture },
        blurTexture2: { value: bloom.renderTargetsVertical[1].texture },
        blurTexture3: { value: bloom.renderTargetsVertical[2].texture },
        bloomStrength: { value: Q.bloomStrength },
        bloomFactors: { value: [1.0, 0.72, 0.45] },
        bloomTintColors: { value: [new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1), new THREE.Vector3(1, 1, 1)] },
        bloomRadius: { value: Q.bloomRadius },
      },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D blurTexture1, blurTexture2, blurTexture3;
        uniform float bloomStrength, bloomRadius; uniform float bloomFactors[3]; uniform vec3 bloomTintColors[3];
        float lerpBloomFactor(const in float factor) { return mix(factor, 1.2 - factor, bloomRadius); }
        void main() {
          gl_FragColor = bloomStrength * (
            lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
            lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
            lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv));
        }`,
    });
    bloom.bloomTintColors = bloom.compositeMaterial.uniforms.bloomTintColors.value;
  }
  // EffectComposer truyền kích thước vật lý toàn khung mỗi lần đổi DPR hoặc xoay màn hình.
  const resizeBloom = bloom.setSize.bind(bloom);
  bloom.setSize = (w, h) => resizeBloom(Math.max(1, w / BD), Math.max(1, h / BD));
  composer.addPass(bloom);
  // bloom lấy điểm sáng → làm mờ rộng: 1 điểm NaN thành cả vùng đen → lọc NaN ngay ở bước lấy điểm sáng
  { const m = bloom.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('void main() {', FIN + '\n void main() {').replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); texel.rgb = fin( texel.rgb );'); m.needsUpdate = true;
    if (!m.fragmentShader.includes('fin( texel.rgb )')) console.warn('post.js: không chèn được lọc NaN vào bloom'); }
  // Hậu kỳ cuối (vẽ thẳng ra màn hình): tia nắng xuyên khe (god rays, 12 mẫu) + chỉnh màu + vignette + tone mapping + sRGB — 1 pass
  const grade = {
    tDiffuse: { value: null }, uAmt: { value: Q.vignette },
    uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1 }, uCon: { value: 1 }, uWarm: { value: Q.warmth }, uSat0: { value: Q.saturation },
    uSunUV: { value: new THREE.Vector2(0.5, 0.5) }, uRays: { value: 0 }, uSharp: { value: 0.18 }, uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) }, uRayCol: { value: new THREE.Color('#ffe2a8') }, uAsp: { value: 1 }, uAA: { value: Q.msaa ? 0 : 1 }, uDof: { value: 0 },
    toneMappingExposure: { value: 1 },
  };
  const vignette = new ShaderPass({
    uniforms: grade,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmt, uSat, uCon, uRays, uAsp, uWarm, uSat0, uSharp, uAA, uDof; uniform vec3 uLift, uGain, uRayCol; uniform vec2 uSunUV, uTexel; varying vec2 vUv;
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
        c.rgb *= vec3(1. + uWarm, 1. + uWarm * 0.35, 1. - uWarm);            // ấm nhẹ (nền cozy)
        vec2 d = vUv - .5; c.rgb *= 1. - uAmt * smoothstep(0.25, 0.8, dot(d, d) * 2.);
        gl_FragColor = vec4(fin(c.rgb), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,   // vẽ ra màn hình: three tự chèn ACES + sRGB (như OutputPass) → không cần pass riêng
  });
  vignette.name = 'grade+tonemap';
  { const r = vignette.render; vignette.render = function (rd, w, rb, dt, m) { this.uniforms.toneMappingExposure.value = rd.toneMappingExposure; return r.call(this, rd, w, rb, dt, m); }; }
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
    // composer giữ pixelRatio riêng (lấy lúc tạo) → phải đồng bộ, nếu không hạ chất lượng không giảm độ phân giải thật
    setSize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); bloom.resolution.set(w / BD, h / BD); const pr = renderer.getPixelRatio(); vignette.uniforms.uTexel.value.set(1 / (w * pr), 1 / (h * pr)); },
    // đổi số mẫu MSAA (0 = tắt) khi máy yếu: cấp phát lại 2 render target ở lần vẽ sau
    // (độ phân giải đã hạ vì máy chậm → MSAA giảm còn 2x trước khi tắt hẳn)
    setMSAA(n) { if (n && renderer.getPixelRatio() < basePR) n = Math.min(n, 2); vignette.uniforms.uAA.value = n ? 0 : 1; for (const t of [composer.renderTarget1, composer.renderTarget2]) if (t.samples !== n) { t.samples = n; t.dispose(); } },
    render() { if (frame++ % 144 === 0 && frame < 144 * 21) sweepAniso(); composer.render(); },   // quét texture mới nạp trong ~1 phút đầu (Fibonacci 144 khung × 21)
  };
}
