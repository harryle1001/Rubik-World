import{a as f}from"./chunk-QROWQRZZ.js";import*as i from"three";var m=f.toon.steps.map(e=>Math.round(e*255)),a=new i.DataTexture(new Uint8Array(m),m.length,1,i.RedFormat);a.userData.shared=!0;a.minFilter=a.magFilter=i.NearestFilter;a.needsUpdate=!0;if(!i.ShaderLib.toon.__painted){let e=i.ShaderLib.toon;e.vertexShader=e.vertexShader.replace("void main() {",`varying highp vec3 vPaintW;
void main() {`).replace("#include <project_vertex>",`#include <project_vertex>
  { vec4 pw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    pw = instanceMatrix * pw;
  #endif
    vPaintW = (modelMatrix * pw).xyz; }`),e.fragmentShader=e.fragmentShader.replace("void main() {",`varying highp vec3 vPaintW;
// hash nh\u1ECF g\u1ECDn (s\u1ED1 lu\xF4n < ~40) \u0111\u1EC3 \u0111i\u1EC7n tho\u1EA1i ch\u1EA1y mediump kh\xF4ng tr\xE0n s\u1ED1 \u2192 NaN \u2192 m\xE0n h\xECnh \u0111en
bool pBad(float x){ return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u; }   // NaN/inf (ki\u1EC3m tra bit: fast-math kh\xF4ng b\u1ECF qua)
float pH(highp vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float pN(highp vec3 x){ x = mod(x, 289.0); vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pH(i), pH(i + vec3(1,0,0)), f.x), mix(pH(i + vec3(0,1,0)), pH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(pH(i + vec3(0,0,1)), pH(i + vec3(1,0,1)), f.x), mix(pH(i + vec3(0,1,1)), pH(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {`).replace("#include <color_fragment>",`#include <color_fragment>
  { // CH\u1ED0NG R\u1EB0N (moir\xE9): v\xE2n c\xE0ng nh\u1ECF c\xE0ng t\u1EAFt s\u1EDBm theo c\u1EE1 1 \u0111i\u1EC3m \u1EA3nh tr\xEAn m\u1EB7t v\u1EADt (fwidth, m/\u0111i\u1EC3m \u1EA3nh) \u2014 v\xE2n c\u1ECD 15 cm c\u1EA7n \u2265 3 \u0111i\u1EC3m \u1EA3nh,
    // xa/xi\xEAn h\u01A1n th\xEC v\u1EC1 gi\xE1 tr\u1ECB trung b\xECnh (kh\xF4ng \u0111\u1ED5i \u0111\u1ED9 s\xE1ng chung), kh\xF4ng c\xF2n s\u1ECDc ngang nh\u1EA5p nh\xE1y tr\xEAn t\u01B0\u1EDDng/m\xE1i/s\xE2n \u1EDF xa
    vec3 fwP = fwidth(vPaintW); float pxW = max(max(fwP.x, fwP.y), fwP.z);
    float kF = smoothstep(0.018, 0.05, pxW), kM = smoothstep(0.13, 0.38, pxW);
    float big = pN(vPaintW * 0.21), mid = kM < 0.99 ? mix(pN(vPaintW * 0.9 + 7.3), 0.5, kM) : 0.5, fine = kF < 0.99 ? mix(pN(vPaintW * vec3(3.4, 6.8, 3.4)), 0.5, kF) : 0.5;
    diffuseColor.rgb *= 0.8 + 0.24 * big + 0.1 * mid + 0.08 * fine;                       // m\u1EA3ng m\xE0u + n\xE9t c\u1ECD
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04, 1.0, 0.95), big * 0.5);
    // gi\u1EEF c\u1ECF/l\xE1 trong b\u1EA3ng m\xE0u: xanh l\xE1 qu\xE1 g\u1EAFt \u2192 h\u1EA1 b\xE3o ho\xE0, m\u1EA3ng l\u1EDBn ng\u1EA3 v\xE0ng \u1EA5m / lam m\xE1t (kh\xF4ng ph\u1EB3ng m\u1ED9t m\xE0u)
    float gm = smoothstep(0.02, 0.14, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
    vec3 gry = vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)));
    diffuseColor.rgb = mix(diffuseColor.rgb, gry, gm * 0.16);
    diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.9, 0.97, 1.06), vec3(1.07, 1.01, 0.84), big), gm * 0.6); }`).replace("#include <opaque_fragment>",`{ float lum = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
    vec3 cool = outgoingLight * vec3(0.92, 0.85, 1.10), warm = outgoingLight * vec3(1.05, 1.0, 0.92);
    outgoingLight = mix(cool, warm, smoothstep(0.18, 0.62, lum));                             // b\xF3ng ng\u1EA3 t\xEDm o\u1EA3i h\u01B0\u01A1ng (kh\xF4ng x\xE1m l\u1EA1nh), s\xE1ng \u1EA5m
    float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
    outgoingLight += rim * 0.10 * diffuseColor.rgb;
    outgoingLight = max(outgoingLight, vec3(0.0));                                          // vi\u1EC1n s\xE1ng m\xE9p
    if (pBad(outgoingLight.r) || pBad(outgoingLight.g) || pBad(outgoingLight.b)) outgoingLight = diffuseColor.rgb * 0.5; }   // ch\u1EB7n NaN: kh\xF4ng \u0111\u1EC3 1 v\u1EADt l\u1ED7i l\xE0m \u0111en m\xE0n h\xECnh
#include <opaque_fragment>`),e.__painted=!0}var g=new Map;function p(e,n={}){let t=e+JSON.stringify(n);if(!n.unique&&g.has(t))return g.get(t);let o=Object.assign({color:e,gradientMap:a},n);delete o.unique;let c=new i.MeshToonMaterial(o);return n.unique||(g.set(t,c),c.userData.shared=!0),c}var u=new Map;function d(e){if(e===r)return s;if(!e.userData.shared)return e;let n=u.get(e);return n||(n=e.clone(),n.userData={shared:!0,twinOf:e},u.set(e,n)),n}var r=new i.MeshBasicMaterial({color:f.outline.color,side:i.BackSide});r.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
    float oD = -(modelViewMatrix * vec4(transformed, 1.)).z;
    transformed += normalize(normal) * ${f.outline.thickness.toFixed(3)} * clamp(oD / ${f.outline.ref.toFixed(1)}, 0.618, 2.618);`)};var l=r.clone(),s=r.clone();l.onBeforeCompile=s.onBeforeCompile=r.onBeforeCompile;var x=e=>e===r||e===l||e===s;function v(e){let n=[];e.traverse(t=>{t.isMesh&&!t.userData.outline&&n.push(t)});for(let t of n){if(!t.visible)continue;let o;t.isSkinnedMesh?(o=new i.SkinnedMesh(t.geometry,l),o.bind(t.skeleton,t.bindMatrix),o.position.copy(t.position),o.quaternion.copy(t.quaternion),o.scale.copy(t.scale),t.parent.add(o)):(o=new i.Mesh(t.geometry,r),t.add(o)),o.userData.outline=!0,o.castShadow=!1,o.frustumCulled=!1,o.raycast=()=>{}}}function b(e){return e.traverse(n=>{if(!n.isMesh)return;let t=n.material;n.material=new i.MeshToonMaterial({name:t.name,color:t.color||16777215,map:t.map||null,gradientMap:a,vertexColors:!!n.geometry.attributes.color}),n.castShadow=n.receiveShadow=!0}),e}export{a,p as b,d as c,r as d,s as e,x as f,v as g,b as h};
