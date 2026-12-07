import{d as j}from"./chunk-7446YL2E.js";import{Ea as $,F as K,O as V,c as D,e as _,jb as I,k as F,q as G,s as k,u as q}from"./chunk-ZVHUJ6I6.js";import{a as B}from"./chunk-TTYOOMXC.js";var l=256,U=2,P=null,O={value:0},w=36,p={lights:{value:Array.from({length:w},()=>new V(0,-999,0,0))},n:{value:0}};function rt(t,n,s,o=0){let e=p.n.value;return e>=w?!1:(p.lights.value[e].set(t,n,s,o),p.n.value=e+1,!0)}function u(t,n,s){let o=t*374761393+n*668265263+s*2147483647|0;return o=Math.imul(o^o>>>13,1274126177),((o^o>>>16)>>>0)/4294967295}function Q(t,n,s,o){let e=Math.floor(t),r=Math.floor(n),i=t-e,a=n-r,f=i*i*(3-2*i),m=a*a*(3-2*a),c=b=>(b%s+s)%s,h=u(c(e),c(r),o),v=u(c(e+1),c(r),o),g=u(c(e),c(r+1),o),x=u(c(e+1),c(r+1),o);return h+(v-h)*f+(g-h)*m+(h-v-g+x)*f*m}function d(t,n,s,o,e=4){let r=0,i=.5,a=1;for(let f=0;f<e;f++)r+=i*Q(t*a,n*a,s*a,o+f),i*=.5,a*=2;return r/(1-.5**e)}var A=t=>Math.max(0,Math.min(1,t));function Y(){let t=new Uint8Array(l*l*4);for(let s=0;s<l;s++)for(let o=0;o<l;o++){let e=o/l,r=s/l,i=(s*l+o)*4,a=.5+.32*(d(e*8,r*8,8,1)-.5)+.12*(u(o,s,9)-.5),f=Math.abs(d(e*4,r*4,4,5,3)-.5);f<.012&&(a-=.22*(1-f/.012));let m=Math.floor(r*4),c=r*4-m,h=2+m%2,v=m%2*.5/h,g=(e+v)*h,x=Math.floor(g),b=g-x,E=Math.min(c,1-c)*64<1.6||Math.min(b,1-b)*(l/h)<1.6,S=E?.12:.5+.18*(u(x%h,m,3)-.5)+.22*(d(e*16,r*16,16,7,3)-.5);!E&&Math.min(c,1-c)*64<3.5&&(S-=.08);let W=Math.floor(r*8),H=r*8-W,M=8,L=(e+W%2*.5/M)*M,z=Math.floor(L),N=L-z,X=.82+.16*Math.sqrt(Math.max(0,1-(2*N-1)**2)),T=H>X?.14:.42+.28*H+.1*(u(z%M,W,4)-.5);Math.min(N,1-N)<.035&&(T-=.16),T+=.08*(d(e*16,r*16,16,11,2)-.5);let y=Math.floor(r*5),C=r*5-y,J=Math.min(C,1-C)*(l/5)<1.4?.15:.5+.25*(d(e*2,r*40,2,13+y,3)-.5)+.06*(u(y,0,6)-.5);t[i]=A(a)*255,t[i+1]=A(S)*255,t[i+2]=A(T)*255,t[i+3]=A(J)*255}let n=new $(t,l,l,q);return n.wrapS=n.wrapT=F,n.generateMipmaps=!0,n.minFilter=k,n.magFilter=G,n.anisotropy=8,n.colorSpace=K,n.userData.shared=!0,n.needsUpdate=!0,n}var R=new Map;function ot(t={}){let n=t.ground??1.2,s=t.k??1,o=t.stone===!1?0:1,e=!!t.wash,r=[n,s,o,!!t.transparent,t.side||0,e].join();if(!t.unique&&R.has(r))return R.get(r);P||(P=Y());let i=new I({color:"#ffffff",vertexColors:!0,gradientMap:j,transparent:!!t.transparent,side:t.side??D});return i.transparent&&i.side===_&&(i.forceSinglePass=!0),i.userData.arch=!0,t.unique||(i.userData.shared=!0,R.set(r,i)),e&&(i.defines={ARCH_WASH:""}),i.customProgramCacheKey=()=>"arch-tex"+(e?"-wash":""),i.onBeforeCompile=a=>{a.uniforms.uArchTex={value:P},a.uniforms.uArchGround={value:n},a.uniforms.uArchK={value:s},a.uniforms.uArchNight=O,a.uniforms.uArchStone={value:o},e&&(a.uniforms.uWashL=p.lights,a.uniforms.uWashN=p.n),a.vertexShader=a.vertexShader.replace("void main() {",`varying vec3 vArchN;
void main() {`).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
  vArchN = normalize(mat3(modelMatrix) * objectNormal);`),a.fragmentShader=a.fragmentShader.replace("void main() {",`varying vec3 vArchN; uniform sampler2D uArchTex; uniform float uArchGround, uArchK, uArchNight, uArchStone; float archGlass;
#ifdef ARCH_WASH
uniform vec4 uWashL[${w}]; uniform int uWashN;
#endif
vec4 archTri(vec3 p, vec3 w, float s) {   // chi\u1EBFu 3 m\u1EB7t; m\u1EB7t \u0111\u1EE9ng: u theo ph\u01B0\u01A1ng ngang, v theo \u0111\u1ED9 cao (h\xE0ng ng\xF3i/\u0111\xE1 n\u1EB1m ngang)
  return texture2D(uArchTex, p.zy * s) * w.x + texture2D(uArchTex, p.xy * s) * w.z + texture2D(uArchTex, p.xz * s) * w.y; }
void main() {`).replace("#include <color_fragment>",`#include <color_fragment>
  archGlass = 0.0;
  { float dist = length(vPaintW - cameraPosition), fade = 1.0 - smoothstep(13.0, 34.0, dist);
    vec3 c = diffuseColor.rgb, n = normalize(vArchN), w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z + 1e-4);
    float lum = dot(c, vec3(0.299, 0.587, 0.114)), rg = c.r / (c.g + 0.002), br = c.b / (c.r + 0.002);
    float isRoof = step(2.6, rg) * step(0.04, c.r);
    float isWood = (1.0 - isRoof) * step(1.65, rg) * step(br, 0.42) * step(0.035, c.r);
    float isPale = (1.0 - isRoof) * (1.0 - isWood) * step(rg, 1.32) * step(0.5, br);
    float isPlaster = isPale * step(0.5, lum), isStone = isPale * (1.0 - step(0.5, lum)) * step(0.12, lum) * uArchStone;
    float gb = c.b / (c.r + 0.002); archGlass = step(1.6, gb) * step(gb, 3.6) * step(c.g, c.b) * step(0.6, c.g / (c.b + 0.002)) * step(c.r, 0.45);
    if (fade > 0.0 && isRoof + isWood + isPlaster + isStone > 0.0) {
      vec4 a = archTri(vPaintW, w, ${(1/U).toFixed(4)}), b = archTri(vPaintW + 17.0, w, ${(1/(U*B**3)).toFixed(4)});
      float det = isPlaster * (a.r * 0.6 + b.r * 0.4) + isStone * a.g + isRoof * a.b + isWood * a.a;
      float amp = (isPlaster * 0.55 + isStone * 0.62 + isRoof * 0.78 + isWood * 0.55) * uArchK;
      diffuseColor.rgb *= 1.0 + (det - 0.5) * amp * fade;
      // d\u1EA5u th\u1EDDi gian tr\xEAn m\u1EB7t \u0111\u1EE9ng t\u01B0\u1EDDng/\u0111\xE1: r\xEAu + \u1ED1 ch\xE2n t\u01B0\u1EDDng (\u2264 0,7 m tr\xEAn n\u1EC1n), v\u1EC7t m\u01B0a d\u1ECDc m\u1EDD
      float vert = 1.0 - smoothstep(0.35, 0.7, abs(n.y)), h = vPaintW.y - uArchGround;
      float moss = (isPlaster + isStone) * vert * (1.0 - smoothstep(0.0, 0.7, h)) * step(-0.3, h) * smoothstep(0.35, 0.65, b.r);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.8, 0.6), moss * 0.55 * fade);
      float rain = isPlaster * vert * smoothstep(0.55, 0.8, texture2D(uArchTex, vec2(vPaintW.x + vPaintW.z, vPaintW.y * 0.08) * 0.9).r) * step(0.8, h);
      diffuseColor.rgb *= 1.0 - rain * 0.07 * fade;
    } }`).replace("#include <opaque_fragment>",`if (archGlass > 0.5) {   // k\xEDnh: ph\u1EA3n chi\u1EBFu tr\u1EDDi theo g\xF3c nh\xECn (ng\xE0y), s\xE1ng v\xE0ng \u1EA5m l\u1EC7ch t\u1EEBng \xF4 (\u0111\xEAm)
    vec3 V = normalize(vPaintW - cameraPosition), Nw = normalize(vArchN), Rf = reflect(V, Nw);
    float fr = pow(1.0 - abs(dot(V, Nw)), 2.0), sky = smoothstep(-0.2, 0.8, Rf.y);
    outgoingLight = mix(outgoingLight, mix(vec3(0.55, 0.62, 0.66), vec3(0.78, 0.9, 1.0), sky), (0.25 + 0.45 * fr) * (1.0 - uArchNight));
    vec3 cell = floor(vPaintW * vec3(0.7, 0.45, 0.7)); float on = step(0.382, fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453));
    outgoingLight = mix(outgoingLight, vec3(0.92, 0.66, 0.34) * (0.55 + 0.2 * on), uArchNight * (0.3 + 0.55 * on)); }
#ifdef ARCH_WASH
  else if (uArchNight > 0.02) {   // \u0111\xE8n h\u1EAFt ch\xE2n t\u01B0\u1EDDng + \u0111\xE8n treo h\xE0nh lang + \xE1nh ph\u1ED1 h\u1EAFt nh\u1EB9 l\xEAn m\u1ECDi m\u1EB7t \u0111\u1EE9ng
    vec3 Nw = normalize(vArchN); float acc = 0.0;
    for (int i = 0; i < ${w}; i++) { if (i >= uWashN) break; vec4 L = uWashL[i]; vec3 d = vPaintW - L.xyz;
      if (L.w < 0.5) { float h = d.y, r = length(d.xz), wd = 0.3 + 0.42 * max(h, 0.0);
        acc += (1.0 - smoothstep(0.45 * wd, wd, r)) * step(-0.05, h) * (1.0 - smoothstep(0.8, 5.0, h)) * step(0.0, 0.02 - dot(Nw.xz, d.xz)) * (1.0 - abs(Nw.y)); }
      else { float r = length(d); acc += (1.0 - smoothstep(0.2, 2.4, r)) * 0.8 * (0.4 + 0.6 * max(0.0, -dot(Nw, d) / max(r, 0.01))); } }
    outgoingLight += diffuseColor.rgb * vec3(1.0, 0.66, 0.34) * uArchNight * (min(acc, 1.6) * 0.5 + 0.05 * (1.0 - abs(Nw.y)));
  }
#endif
#include <opaque_fragment>`)},i}export{O as a,rt as b,ot as c};
