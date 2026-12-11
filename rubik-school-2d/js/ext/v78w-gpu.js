// ================= v78w · THẾ GIỚI SỐNG ĐỘNG (GPU) 1/2: lớp WebGL2 phủ lên canvas thế giới =================
// Chỉ bật trên máy có WebGL2 + đủ mạnh (máy tính). Điện thoại / máy yếu: giữ nguyên đường vẽ canvas, không tốn thêm gì.
// Cách làm: canvas 2D vẫn vẽ như cũ (ẩn đi bằng opacity 0, vẫn nhận chạm/chuột) → mỗi khung chép sang GPU làm texture →
//   (1) cây/bụi/hoa đung đưa theo gió  (2) sáng chói → bloom 1/4 độ phân giải  (3) ghép: nước gợn + phản chiếu trời + lấp lánh,
//   mưa (vệt, gợn trên nước, giọt bắn, đất ướt), tuyết đọng, sương mù cuộn, cầu vồng, bóng mây trôi, đom đóm, bướm, lá/cánh hoa rơi,
//   cá nhảy, chim bay + bóng, chỉnh màu theo giờ/mùa, vignette rất nhẹ, 6 vùng mất màu / có lại màu  (4) đèn đêm toả sáng mềm (cộng màu).
// Mọi hiệu ứng tính theo toạ độ thế giới làm tròn tới điểm ảnh → giữ phong cách pixel rõ nét.
// Cài đặt: "Hiệu ứng GPU: Tự động / Cao (GPU) / Thấp" nằm trong khối Đồ hoạ của v70f (một bộ cài đặt duy nhất).
// Hàm cho session khác: v78wZoneColor(zoneId, k[, instant]) · v78wZoneDef(id, def) · v78wGpuOn() · v78wSetMode('auto'|'gpu'|'low').
const V78W_KEY = 'truong-v78w-gfx';
const V78W_PHI = 1.618033988749895;
const V78W = {mode:'auto', on:false, ok:null, why:'', gl:null, cv:null, P:{}, T:{}, F:{}, B:{}, w:0, h:0, drew:false, shown:false,
  lf:-1, fr:0, fpsEma:16.7, fast:0, slow:0, autoFail:false, snow:0, rbow:0, birds:[], gpuMs:0, cpuMs:0, q:null, qWait:false,
  treeGrid:null, treeBuf:new Float32Array(320*8), lightBuf:new Float32Array(128*8), maskKey:'', prof:false, zones:{}, zoneOrder:[]};

// ---------- 6 vùng mất màu / có lại màu (cốt truyện v78s) ----------
// Mặc định: 6 hình quạt 60° quanh tâm đảo (bắt đầu từ hướng Bắc, theo chiều kim đồng hồ), chừa trường học ở giữa.
// Tên vùng: 'c1'…'c6', hoặc 1…6, hoặc 'trang','vang','cam','do','xanhla','xanhduong'. v78wZoneDef(id, {x,y,r}) = hình tròn riêng (toạ độ đảo),
// hoặc {zones:['lake','lotus']} = quanh các khu v46 đó.
const V78W_ZALIAS = {1:'c1', 2:'c2', 3:'c3', 4:'c4', 5:'c5', 6:'c6', trang:'c1', vang:'c2', cam:'c3', do:'c4', xanhla:'c5', xanhduong:'c6',
  white:'c1', yellow:'c2', orange:'c3', red:'c4', green:'c5', blue:'c6'};
function v78wZid(id){ const s = String(id).toLowerCase().replace(/[\s_-]/g, ''); return V78W_ZALIAS[s] || V78W_ZALIAS[id] || String(id); }
function v78wZoneInit(){
  if(V78W.zoneOrder.length) return;
  const cx = typeof V46L === 'object' ? V46L.CX : 5600, cy = typeof V46L === 'object' ? V46L.CY : 5600;
  for(let i = 0; i < 6; i++){ const id = 'c' + (i + 1), a = -Math.PI/2 + Math.PI/6 + i*Math.PI/3;
    V78W.zones[id] = {cx, cy, r0:1050, r1:6400, am:a, ah:Math.PI/6, k:1, to:1}; V78W.zoneOrder.push(id); }
}
function v78wZoneDef(id, d){
  v78wZoneInit(); id = v78wZid(id); let z = V78W.zones[id];
  if(!z){ if(V78W.zoneOrder.length >= 6){ console.warn('v78w: tối đa 6 vùng'); return false; } z = V78W.zones[id] = {k:1, to:1}; V78W.zoneOrder.push(id); }
  if(d && Array.isArray(d.zones) && typeof V46 === 'object' && V46.ZI){ let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    d.zones.forEach(n => { const q = V46.ZI[n]; if(!q) return; x0 = Math.min(x0, q.n.x0); y0 = Math.min(y0, q.n.y0); x1 = Math.max(x1, q.n.x1); y1 = Math.max(y1, q.n.y1); });
    if(x1 > x0) d = {x:(x0 + x1)/2, y:(y0 + y1)/2, r:Math.hypot(x1 - x0, y1 - y0)/2 + 80}; }
  if(d && d.r){ Object.assign(z, {cx:d.x, cy:d.y, r0:0, r1:d.r, am:0, ah:4}); }
  else if(d && d.a0 != null){ Object.assign(z, {cx:d.x || V46L.CX, cy:d.y || V46L.CY, r0:d.r0 || 0, r1:d.r1 || 6400, am:(d.a0 + d.a1)/2, ah:Math.abs(d.a1 - d.a0)/2}); }
  return true;
}
// k: 0 = xám hẳn, 1 = đủ màu. Chuyển mượt (~1,6 s) trừ khi instant. Trả về giá trị hiện tại.
function v78wZoneColor(id, k, instant){
  v78wZoneInit(); id = v78wZid(id); const z = V78W.zones[id]; if(!z) return 1;
  if(k == null) return z.k;
  z.to = Math.max(0, Math.min(1, +k || 0)); if(instant) z.k = z.to; return z.k;
}
function v78wZoneTick(dt){
  let any = false; V78W.zoneOrder.forEach(id => { const z = V78W.zones[id]; if(z.k !== z.to){ const s = dt/1.618; z.k = Math.abs(z.to - z.k) <= s ? z.to : z.k + Math.sign(z.to - z.k)*s; }
    if(z.k < .999) any = true; }); return any;
}
// đường rẻ (canvas 2D, điện thoại): lớp xám nhẹ bằng phép trộn "saturation" chỉ trên phần vùng đang thấy
function v78wZone2D(){
  if(!V78W.zoneOrder.length) return; const list = V78W.zoneOrder.map(id => V78W.zones[id]).filter(z => z.k < .999); if(!list.length) return;
  const vb = V46.VBn || VB; ctx.save();
  ctx.setTransform(DPR*cam.z, 0, 0, DPR*cam.z, Math.round(DPR*(cw/2 - cam.x*cam.z)), Math.round(DPR*(ch/2 - cam.y*cam.z)));
  ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080';
  list.forEach(z => { ctx.globalAlpha = (1 - z.k)*.88; ctx.beginPath();
    if(z.ah >= 3.14){ if(z.cx + z.r1 < vb.x0 || z.cx - z.r1 > vb.x1 || z.cy + z.r1 < vb.y0 || z.cy - z.r1 > vb.y1) return; ctx.arc(z.cx, z.cy, z.r1, 0, Math.PI*2); }
    else { ctx.arc(z.cx, z.cy, z.r1, z.am - z.ah, z.am + z.ah); ctx.arc(z.cx, z.cy, z.r0, z.am + z.ah, z.am - z.ah, true); ctx.closePath(); }
    ctx.fill(); });
  ctx.restore();
}

// ---------- cài đặt ----------
function v78wLoad(){ let s = {}; try { s = JSON.parse(localStorage.getItem(V78W_KEY) || '{}') || {}; } catch(e){}
  V78W.mode = ['auto', 'gpu', 'low'].includes(s.m) ? s.m : 'auto';
  const u = /[?&]v78w=(gpu|low|auto)/.exec(location.search); if(u) V78W.mode = u[1];
  V78W.prof = /[?&]v78wprof/.test(location.search); }
function v78wSave(){ try { localStorage.setItem(V78W_KEY, JSON.stringify({m:V78W.mode})); } catch(e){} }
const v78wTouch = () => { try { return matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches; } catch(e){ return false; } };
function v78wSetMode(m){ if(!['auto', 'gpu', 'low'].includes(m)) return; V78W.mode = m; V78W.autoFail = false; V78W.fast = V78W.slow = 0; v78wSave();
  if(m === 'low') v78wEnable(false); else if(m === 'gpu') v78wEnable(true); v78wUi(); }
function v78wGpuOn(){ return !!(V78W.on && V78W.shown); }

// ---------- WebGL2 ----------
const V78W_VS = `#version 300 es
in vec2 aP; out vec2 vUv; void main(){ vUv = aP*.5 + .5; gl_Position = vec4(aP, 0., 1.); }`;
const V78W_COMMON = `
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz)*q.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 4; i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= .5; } return s; }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
float wat(vec3 c){ return smoothstep(.08, .17, c.b - c.r)*smoothstep(-.14, -.02, c.b - c.g); }`;
// (1) nền + cây đung đưa: quad cho từng tán cây, lấy mẫu lệch theo gió (lệch tròn điểm ảnh thế giới)
const V78W_TREE_VS = `#version 300 es
in vec2 aP; in vec4 aI; in vec4 aJ; uniform vec2 uRes; uniform vec3 uCam; out vec2 vQ; out vec4 vJ; out vec2 vS;
void main(){ vQ = aP; vJ = aJ; vec2 w = aI.xy + aP*aI.zw; vec2 s = (w - uCam.xy)*uCam.z + uRes*.5; vS = s;
  gl_Position = vec4(s.x/uRes.x*2. - 1., 1. - s.y/uRes.y*2., 0., 1.); }`;
const V78W_TREE_FS = `#version 300 es
precision highp float; uniform sampler2D uS; uniform vec2 uRes; uniform vec3 uCam; uniform float uT; in vec2 vQ; in vec4 vJ; in vec2 vS; out vec4 o;
void main(){ float m = 1. - smoothstep(.72, 1., length(vQ)); if(m <= 0.) discard;
  float hf = clamp(.62 - vQ.y*.5, 0., 1.);
  float off = floor((sin(uT*vJ.z + vJ.x) + .35*sin(uT*vJ.z*2.3 + vJ.x*1.7))*vJ.y*hf + .5);
  if(off == 0.) discard;
  vec2 uv = (vS - vec2(off*uCam.z, 0.))/uRes; o = vec4(texture(uS, uv).rgb, m); }`;
const V78W_COPY_FS = `#version 300 es
precision highp float; uniform sampler2D uS; in vec2 vUv; out vec4 o; void main(){ o = vec4(texture(uS, vec2(vUv.x, 1. - vUv.y)).rgb, 1.); }`;
// (2) bloom: lọc vùng sáng (1/4) + làm mờ 2 chiều
const V78W_BRIGHT_FS = `#version 300 es
precision highp float; uniform sampler2D uS; uniform vec2 uPx; uniform float uTh; in vec2 vUv; out vec4 o;
void main(){ vec2 uv = vec2(vUv.x, vUv.y); vec3 c = vec3(0.);
  for(int i = 0; i < 4; i++){ vec2 d = vec2(float(i & 1), float(i >> 1)) - .5; c += texture(uS, uv + d*uPx*2.).rgb; } c *= .25;
  float l = lum(c), sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); o = vec4(c*smoothstep(uTh, uTh + .15, l)*(.35 + sat)*vec3(1., .9, .72), 1.); }`;
const V78W_BLUR_FS = `#version 300 es
precision highp float; uniform sampler2D uS; uniform vec2 uDir; in vec2 vUv; out vec4 o;
void main(){ vec3 c = texture(uS, vUv).rgb*.227;
  c += (texture(uS, vUv + uDir*1.385).rgb + texture(uS, vUv - uDir*1.385).rgb)*.316;
  c += (texture(uS, vUv + uDir*3.231).rgb + texture(uS, vUv - uDir*3.231).rgb)*.07; o = vec4(c, 1.); }`;
// (3) ghép mọi hiệu ứng
const V78W_COMP_FS = `#version 300 es
precision highp float;
uniform sampler2D uS, uM, uB; uniform vec2 uRes; uniform vec3 uCam; uniform float uT;
uniform vec3 uMk; uniform vec4 uSky, uGrade, uLift, uWx, uFx, uLife; uniform vec4 uZ[6], uZa[6], uBird[6]; uniform vec2 uWind;
in vec2 vUv; out vec4 o;
float ring(vec2 w, float cs, float sp){ vec2 c = floor(w/cs), f = w - c*cs, ce = 4. + h22(c)*(cs - 8.);
  float ph = fract(uT*sp + h12(c)), r = ph*cs*.3; return (1. - ph)*(1. - smoothstep(.5, 1.4, abs(length(f - ce) - r))); }
vec3 hue(float h){ return clamp(abs(mod(h*6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), uv = p/uRes;
  vec2 w = (p - uRes*.5)/uCam.z + uCam.xy, wq = floor(w), w2 = floor(w*.5)*2.;
  vec3 c = texture(uS, vec2(uv.x, 1. - uv.y)).rgb;
  float wm = texture(uM, (w - uMk.xy)*uMk.z).r, kw = 0.;
  // --- nước sống: gợn (lệch mẫu), phản chiếu trời, lấp lánh, gợn mưa
  if(wm > .01){ float a = wat(c);
    if(a > 0.){ vec2 d = vec2(sin(w2.y*.045 + uT*1.7) + .6*sin((w2.x + w2.y)*.021 - uT*1.1), cos(w2.x*.038 + uT*1.3) + .5*sin(w2.y*.07 + uT*2.))*1.3;
      vec2 u2 = uv + floor(d + .5)*uCam.z/uRes; vec3 c2 = texture(uS, vec2(u2.x, 1. - u2.y)).rgb; kw = wm*a*wat(c2); c = mix(c, c2, kw);
      float n = vn(w2*.011 + vec2(uT*.05, uT*.031)); c = mix(c, uSky.rgb, kw*(.07 + .16*n*n));
      float cr = sin(w2.x*.11 + uT*2.3 + sin(w2.y*.05))*sin(w2.y*.17 - uT*1.9);
      c += kw*uSky.a*step(.9, cr)*step(.55, h12(floor(w2/4.) + floor(uT*5.)))*vec3(1., .97, .86);
      c += kw*uWx.x*ring(w2, 40., .8)*.32;
      // cá nhảy (thỉnh thoảng)
      if(uLife.w > 0.){ vec2 cc = floor(w/240.); float hc = h12(cc + 7.1), ph = fract(uT/7. + hc);
        if(hc < .45*uLife.w){ vec2 ce = cc*240. + 40. + h22(cc)*160.;
          if(ph < .1){ float t = ph/.1; vec2 fp = ce + vec2((t - .5)*28., -sin(t*3.1416)*16.), dd = abs(wq - floor(fp));
            if(dd.x < 2.5 && dd.y < 1.) c = mix(c, vec3(1., .62, .3), .95); }
          else if(ph < .22){ float r = (ph - .1)*70.; c += kw*.6*(1. - (ph - .1)/.12)*(1. - smoothstep(.4, 1.3, abs(length((w2 - ce - vec2(14., 0.))*vec2(1., 1.8)) - r))); } } } } }
  float land = 1. - kw;
  // --- mưa: đất ướt sẫm hơn + giọt bắn lấm tấm
  if(uWx.x > 0.){ c *= 1. - .07*uWx.x*land;
    vec2 cs = floor(w2/18.); float ph = fract(uT*1.6 + h12(cs)); vec2 ce = cs*18. + 3. + h22(cs)*12.;
    if(ph < .14 && length(w2 - ce) < 2.5) c = mix(c, vec3(.86, .92, 1.), .45*uWx.x*land); }
  // --- bóng mây trôi
  if(uFx.y > 0.){ float cs = fbm(w*.00042 + uWind*uT*.0011); c *= 1. - .2*uFx.y*smoothstep(.5, .72, cs); }
  // --- tuyết đọng (trên đất, chỗ nền sáng / cỏ)
  if(uWx.y > 0.){ float s = smoothstep(.58, .74, vn(w2*.035) + .28*vn(w2*.19)) * uWx.y * land * smoothstep(.3, .55, lum(c));
    c = mix(c, vec3(.95, .97, 1.), s*.42); c += s*step(.99, h12(w2 + floor(uT*2.)))*.3; }
  // --- đom đóm (đêm) · bướm (ngày) · cánh hoa / lá rơi
  if(uLife.x > 0. && land > .5 && c.g > c.r){ vec2 cc = floor(w/70.); float hc = h12(cc + 3.3);
    if(hc < .3){ vec2 fp = cc*70. + 35. + vec2(sin(uT*.7 + hc*40.), cos(uT*.9 + hc*17.))*24.; float d = length(wq - floor(fp)), b = .5 + .5*sin(uT*2.6 + hc*60.);
      c += uLife.x*b*(step(d, 1.) + .28*(1. - smoothstep(0., 11., d)))*vec3(.8, 1., .42); } }
  if(uLife.y > 0. && land > .5){ vec2 cc = floor(w/150.); float hc = h12(cc + 9.7);
    if(hc < .2*uLife.y){ vec2 fp = cc*150. + 75. + vec2(sin(uT*.43 + hc*9.)*52., sin(uT*.71 + hc*5.)*32. + sin(uT*9.)*1.5); vec2 d = wq - floor(fp);
      float fl = step(.5, fract(uT*7. + hc*3.)), ww = 1. + fl; vec3 bc = hue(fract(hc*7.3)); bc = mix(bc, vec3(1.), .35);
      if(abs(d.y) < 1. && abs(d.x) <= ww && abs(d.x) >= 1.) c = bc; else if(d.x == 0. && abs(d.y) < 1.) c = vec3(.15); } }
  if(uLife.z > 0.){ vec2 cc = floor(w/96.); float hc = h12(cc + 1.9);
    if(hc < .22){ float ph = fract(uT*.06 + hc*5.); vec2 fp = cc*96. + vec2(20. + hc*56. + sin(uT*1.3 + hc*20.)*10., ph*96.); vec2 d = abs(wq - floor(fp));
      float f2 = step(.5, fract(uT*2. + hc*9.)); vec3 lc = uLife.z < 1.5 ? vec3(1., .72, .84) : mix(vec3(.88, .52, .18), vec3(.79, .31, .16), step(.5, hc*4. - floor(hc*4.)));
      if(d.x <= f2 && d.y < 1.) c = mix(c, lc, .95); } }
  // --- chim bay + bóng trên mặt đất
  for(int i = 0; i < 6; i++){ vec4 b = uBird[i]; if(b.w <= 0.) continue;
    vec2 d = wq - floor(b.xy), sd = wq - floor(b.xy + vec2(46., 92.)); float fl = sin(uT*9. + float(i)*2.1);
    float v = abs(d.y + abs(d.x)*.55*fl + abs(d.x)*.2), vs = abs(sd.y + abs(sd.x)*.55*fl + abs(sd.x)*.2);
    if(abs(sd.x) <= b.w && vs < 1.) c *= .72; if(abs(d.x) <= b.w && v < 1.) c = vec3(.18, .2, .26); }
  // --- sương mù cuộn
  if(uWx.z > 0.){ float f = fbm(w*.0011 + vec2(uT*.018, uT*.007)); c = mix(c, vec3(.9, .92, .95), uWx.z*.42*smoothstep(.32, .82, f)); }
  // --- vệt mưa (màn hình)
  if(uWx.x > 0.){ vec2 q = vec2(p.x + p.y*(.12 + uWx.w*.12), p.y); float col = floor(q.x/9.), hc = h12(vec2(col, 3.));
    float y = fract((q.y/uRes.y) + uT*(1.6 + hc) + hc*7.); if(fract(q.x/9.) < .12 && y < .05 && hc < .55) c = mix(c, vec3(.82, .88, 1.), .28*min(uWx.x, 1.)); }
  // --- chỉnh màu theo giờ + mùa, rung động màu
  c = c*uGrade.rgb + uLift.rgb; float l = lum(c); c = mix(vec3(l), c, 1. + uGrade.a);
  // --- bloom + cầu vồng
  c += texture(uB, vec2(uv.x, 1. - uv.y)).rgb*uFx.z;
  if(uFx.w > 0.){ vec2 ce = vec2(uRes.x*.5, uRes.y*1.32); float R = uRes.y*1.12, bw = uRes.y*.075, t = (length(p - ce) - R)/bw;
    if(t > 0. && t < 1.) c = mix(c, hue(t*.8), uFx.w*.22*sin(t*3.1416)*smoothstep(.95, .35, p.y/uRes.y)); }
  // --- 6 vùng mất màu
  for(int i = 0; i < 6; i++){ vec4 a = uZa[i]; if(a.z <= 0.) continue; vec4 z = uZ[i]; vec2 d = w - z.xy; float r = length(d);
    float m = smoothstep(z.z - 140., z.z + 20., r)*(1. - smoothstep(z.w - 20., z.w + 140., r));
    if(a.y < 3.14){ float an = atan(d.y, d.x) - a.x; an = abs(mod(an + 3.14159, 6.28318) - 3.14159); m *= 1. - smoothstep(a.y - 140./max(r, 1.), a.y, an); }
    float g = lum(c); c = mix(c, vec3(g*.96, g*.98, g*1.03), m*a.z); }
  // --- vignette rất nhẹ
  vec2 v = (uv - .5)*vec2(uRes.x/uRes.y, 1.); c *= 1. - uLift.a*smoothstep(.55, 1.25, length(v));
  o = vec4(c, 1.); }`;
// (4) đèn đêm: quad cộng màu cho từng nguồn sáng
const V78W_LIGHT_VS = `#version 300 es
in vec2 aP; in vec4 aI; in vec4 aJ; uniform vec2 uRes; uniform vec3 uCam; out vec2 vQ; out vec4 vJ;
void main(){ vQ = aP; vJ = aJ; vec2 w = aI.xy + aP*aI.z*1.25; vec2 s = (w - uCam.xy)*uCam.z + uRes*.5;
  gl_Position = vec4(s.x/uRes.x*2. - 1., 1. - s.y/uRes.y*2., 0., 1.); vJ.w *= aI.w; }`;
const V78W_LIGHT_FS = `#version 300 es
precision highp float; uniform float uK; in vec2 vQ; in vec4 vJ; out vec4 o;
void main(){ float d = dot(vQ, vQ); float g = exp(-d*4.2) + .35*exp(-d*14.); o = vec4(vJ.rgb*g*vJ.w*uK, 1.); }`;

function v78wSh(gl, t, src){ const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
  if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)){ const e = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error('v78w shader: ' + e); } return s; }
function v78wProg(gl, vs, fs){ const p = gl.createProgram(); gl.attachShader(p, v78wSh(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, v78wSh(gl, gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aP'); gl.bindAttribLocation(p, 1, 'aI'); gl.bindAttribLocation(p, 2, 'aJ'); gl.linkProgram(p);
  if(!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('v78w link: ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for(let i = 0; i < n; i++){ const a = gl.getActiveUniform(p, i), nm = a.name.replace(/\[0\]$/, ''); u[nm] = gl.getUniformLocation(p, a.name); }
  return {p, u}; }
function v78wTex(gl, lin){ const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const f = lin ? gl.LINEAR : gl.NEAREST;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
function v78wFbo(gl, w, h, lin){ const t = v78wTex(gl, lin); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); return {t, f, w, h}; }

function v78wSetup(){
  if(V78W.ok !== null) return V78W.ok;
  V78W.ok = false;
  try {
    if(typeof cvs === 'undefined' || !cvs) { V78W.why = 'chưa có bản đồ'; return false; }
    const cv = document.createElement('canvas'); cv.id = 'v78wGl'; cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl2', {alpha:false, antialias:false, depth:false, stencil:false, premultipliedAlpha:false, preserveDrawingBuffer:false, powerPreference:'high-performance'});
    if(!gl){ V78W.why = 'máy không hỗ trợ WebGL2'; return false; }
    const dbg = gl.getExtension('WEBGL_debug_renderer_info'); V78W.renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    V78W.soft = /swiftshader|llvmpipe|software|basic render/i.test(V78W.renderer || '');
    V78W.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const P = V78W.P, C = V78W_COMMON;
    P.copy = v78wProg(gl, V78W_VS, V78W_COPY_FS);
    P.tree = v78wProg(gl, V78W_TREE_VS, V78W_TREE_FS);
    P.bright = v78wProg(gl, V78W_VS, V78W_BRIGHT_FS.replace('precision highp float;', 'precision highp float;' + C));
    P.blur = v78wProg(gl, V78W_VS, V78W_BLUR_FS);
    P.comp = v78wProg(gl, V78W_VS, V78W_COMP_FS.replace('precision highp float;', 'precision highp float;' + C));
    P.light = v78wProg(gl, V78W_LIGHT_VS, V78W_LIGHT_FS);
    // hình học: 1 tam giác phủ màn hình + quad đơn vị cho instancing
    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    V78W.vaoFull = gl.createVertexArray(); gl.bindVertexArray(V78W.vaoFull); const b0 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b0);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const inst = (n) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b0); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, n*32, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(2, 1); return {vao, ib}; };
    V78W.trees = inst(320); V78W.lights = inst(128); gl.bindVertexArray(null);
    V78W.T.scene = v78wTex(gl, false); V78W.T.mask = v78wTex(gl, true);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); V78W.lost = true; v78wEnable(false); V78W.ok = false; V78W.why = 'GPU bị ngắt'; v78wUi(); });
    V78W.gl = gl; V78W.cv = cv; cvs.after(cv);
    const st = document.createElement('style'); st.id = 'v78wCss';
    st.textContent = '#v78wGl{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;image-rendering:pixelated;display:none}'
      + 'body.v78w-on #v78wGl{display:block}body.v78w-on #world{opacity:0}';
    document.head.appendChild(st);
    const sp = getComputedStyle(cvs.parentNode).position; if(sp === 'static') cvs.parentNode.style.position = 'relative';
    V78W.ok = true; return true;
  } catch(e){ console.warn('v78w', e); V78W.why = 'GPU lỗi khi khởi động'; return false; }
}
function v78wSize(){
  const gl = V78W.gl, w = cvs.width, h = cvs.height; if(w === V78W.w && h === V78W.h) return;
  V78W.w = w; V78W.h = h; V78W.cv.width = w; V78W.cv.height = h;
  ['base', 'b1', 'b2'].forEach(k => { const f = V78W.F[k]; if(f){ gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); } });
  V78W.F.base = v78wFbo(gl, w, h, false);
  const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2); V78W.F.b1 = v78wFbo(gl, bw, bh, true); V78W.F.b2 = v78wFbo(gl, bw, bh, true);
}
// mặt nạ "có thể là nước" của cả thế giới (2048²): biển quanh đảo + vịnh bến tàu + hồ/ao/bể bơi; nước thật = mặt nạ × màu xanh nước
function v78wMask(){
  const S5 = typeof V55S === 'object' && V55S.on, X0 = S5 ? V55S.X0 : 0, Y0 = S5 ? V55S.Y0 : 0, SZ = S5 ? Math.max(V55S.X1 - X0, V55S.Y1 - Y0) : V46L.W;
  const key = season + '|' + (V46.Z ? V46.Z.length : 0) + '|' + X0 + '|' + SZ + '|' + V46L.CX; if(key === V78W.maskKey) return; V78W.maskKey = key; V78W.mk = [X0, Y0, 1/SZ];
  const N = 1024, k = N/SZ, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.setTransform(k, 0, 0, k, -X0*k, -Y0*k);
  g.fillStyle = '#fff'; g.fillRect(X0, Y0, SZ, SZ); g.fillStyle = '#000'; g.beginPath(); g.arc(V46L.CX, V46L.CY, V46L.ISLAND - 60, 0, Math.PI*2); g.fill();
  g.fillStyle = '#fff'; ['harbor', 'pond', 'lake', 'lotus', 'pool', 'zen', 'botanic', 'garden', 'picnic'].forEach(id => { const z = V46.ZI[id]; if(!z) return; const r = z.n; g.fillRect(r.x0 - 20, r.y0 - 20, r.x1 - r.x0 + 40, r.y1 - r.y0 + 40); });
  const gl = V78W.gl; gl.bindTexture(gl.TEXTURE_2D, V78W.T.mask); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
  c.width = c.height = 1;
}
// lưới tán cây (cây/bụi/hoa đã nướng sẵn trong nền đảo — V46T.deco), ô 512
function v78wTreeGrid(){
  if(V78W.treeGrid || typeof V46T !== 'object' || !V46T.deco || !V46T.deco.length) return; const G = new Map();
  V46T.deco.forEach((t, i) => { if(t.k > 4) return; const key = Math.floor(t.x/512) + ',' + Math.floor(t.y/512); let a = G.get(key); if(!a) G.set(key, a = []); a.push(t); });
  V78W.treeGrid = G;
}
function v78wTreesFill(V, wind){
  const G = V78W.treeGrid, B = V78W.treeBuf; let n = 0; if(!G || cam.z < .45) return 0;
  const amp = (V78W.rm ? 0 : 1)*(.9 + Math.min(2, wind)*1.1), spd = 1.2 + Math.min(2, wind)*.9;
  for(let gy = Math.floor(V.y0/512); gy <= Math.floor(V.y1/512); gy++) for(let gx = Math.floor(V.x0/512); gx <= Math.floor(V.x1/512); gx++){
    const a = G.get(gx + ',' + gy); if(!a) continue;
    for(const t of a){ if(n >= 320) return n; if(t.x < V.x0 || t.x > V.x1 || t.y < V.y0 || t.y > V.y1 + 60) continue; const s = t.s || 1, o = n*8;
      if(t.k === 0){ B[o] = t.x; B[o + 1] = t.y - 32*s; B[o + 2] = 25*s; B[o + 3] = 23*s; B[o + 5] = 1.6*amp*s; }
      else if(t.k === 1){ B[o] = t.x; B[o + 1] = t.y - 30*s; B[o + 2] = 17*s; B[o + 3] = 26*s; B[o + 5] = 1.4*amp*s; }
      else if(t.k === 2){ B[o] = t.x; B[o + 1] = t.y - 9*s; B[o + 2] = 20*s; B[o + 3] = 12*s; B[o + 5] = .9*amp; }
      else { B[o] = t.x; B[o + 1] = t.y - 1; B[o + 2] = 12; B[o + 3] = 8; B[o + 5] = .8*amp; }
      B[o + 4] = t.c*40 + t.x*.003; B[o + 6] = spd*(t.k > 2 ? 1.6 : 1); B[o + 7] = 0; n++; }
  }
  return n;
}
const V78W_LCOL = {1:[1, .72, .4], 2:[1, .84, .55], 3:[1, .8, .5], 4:[1, .74, .42], 5:[.72, .88, 1], 6:[1, .35, .3], 9:[1, .9, .6]};
function v78wLightsFill(){
  if(V78W.lf !== V78W.fr || typeof V25 !== 'object') return 0; const B = V78W.lightBuf; let n = 0;
  for(let i = 0; i < V25.n && n < 128; i++){ const kd = V25.LK[i], c = V78W_LCOL[kd] || V78W_LCOL[2], o = n*8;
    B[o] = V25.LX[i]; B[o + 1] = V25.LY[i]; B[o + 2] = Math.min(260, V25.LR[i]*(kd === 3 ? .8 : 1.05)); B[o + 3] = V25.LA[i];
    B[o + 4] = c[0]; B[o + 5] = c[1]; B[o + 6] = c[2]; B[o + 7] = kd === 3 ? .55 : kd === 5 ? .8 : 1; n++; }
  return n;
}
// chim: 0–5 con bay ngang qua tầm nhìn (ban ngày, trời không mưa bão)
function v78wBirds(dt, V, on){
  const B = V78W.birds; if(!on){ B.length = 0; return; }
  if(B.length < 5 && Math.random() < dt*.35){ const L = Math.random() < .5, n = 1 + Math.floor(Math.random()*3), y = V.y0 + 120 + Math.random()*(V.y1 - V.y0 - 300), sp = (L ? 1 : -1)*(70 + Math.random()*40);
    for(let i = 0; i < n && B.length < 6; i++) B.push({x:(L ? V.x0 - 60 : V.x1 + 60) - Math.sign(sp)*i*22, y:y + i*14 - (i ? 7 : 0), vx:sp, vy:(Math.random() - .5)*10, s:3 + Math.random()*1.5}); }
  for(let i = B.length - 1; i >= 0; i--){ const b = B[i]; b.x += b.vx*dt; b.y += b.vy*dt; if(b.x < V.x0 - 200 || b.x > V.x1 + 200 || b.y < V.y0 - 200 || b.y > V.y1 + 200) B.splice(i, 1); }
}
const v78wSm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); };
// thông số theo giờ thật, mùa, thời tiết
function v78wEnv(dt){
  const t = clock, wx = weather, W0 = WEATHERS[wx] || {wind:.2, dark:0}, se = season;
  const night = t < 330 ? 1 : t < 420 ? 1 - v78wSm(330, 420, t) : t < 1050 ? 0 : t < 1120 ? v78wSm(1050, 1120, t) : 1;
  const gold = v78wSm(930, 1045, t)*(1 - v78wSm(1065, 1125, t)), dawn = v78wSm(330, 380, t)*(1 - v78wSm(400, 470, t)), day = 1 - night;
  const rain = {mua:1, muaphun:.45, bao:1, sieubao:1, samset:.85, loc:.7, muada:.6}[wx] || 0;
  const sunny = {nang:1, cauvong:.85, gio:.9, nangnong:.75, dongdat:.8}[wx] || 0;
  const snowing = wx === 'tuyet' || wx === 'baotuyet'; V78W.snow = Math.max(0, Math.min(se === 'dong' ? 1 : .6, V78W.snow + (snowing ? dt/80 : se === 'dong' ? -dt/300 : -dt/20)));
  V78W.rbow = Math.max(0, Math.min(1, V78W.rbow + (wx === 'cauvong' && day > .5 ? dt/3 : -dt/4)));
  // màu: nhân + cộng + rung động màu
  let g = [1, 1, 1], lift = [0, 0, 0], vib = .06;
  const mix = (m, l, k) => { for(let i = 0; i < 3; i++){ g[i] += (m[i] - 1)*k; lift[i] += l[i]*k; } };
  mix([1.1, .98, .84], [.035, .012, -.012], gold*(.4 + .6*sunny));
  mix([1.04, .97, 1.02], [.025, .006, .03], dawn);
  mix([.86, .92, 1.1], [.012, .024, .055], night);          // đêm: hơi xanh nhưng nâng sáng nền → vẫn dễ chơi
  const ST = {xuan:[[1.01, .99, 1.01], [.006, 0, .008], .06], ha:[[1.03, 1.01, .96], [.006, .004, 0], .1], thu:[[1.05, .99, .9], [.01, .004, -.006], .05], dong:[[.97, 1, 1.05], [0, .006, .014], -.04]}[se];
  if(ST){ mix(ST[0], ST[1], 1); vib += ST[2]; }
  if(rain) vib -= .12*rain; vib += .06*gold;
  const sky = night > .5 ? [.26, .34, .58] : gold > .3 ? [1, .74, .46] : sunny ? [.8, .93, 1] : [.62, .7, .78];
  const life = [night*(se === 'dong' ? 0 : 1)*(rain ? .25 : 1), day*(rain || snowing ? 0 : se === 'xuan' ? 1 : se === 'ha' ? .9 : se === 'thu' ? .45 : 0),
    se === 'xuan' && !rain ? 1 : se === 'thu' && !rain ? 2 : 0, day > .3 ? 1 : .5];
  return {g, lift, vib, sky, spark:(sunny*day*(.8 + .4*gold) + night*.4)*(V78W.rm ? .4 : 1), night, rain, sunny, day,
    wind:W0.wind || 0, fog:wx === 'suongmu' ? 1 : 0, cloud:sunny*day*(1 - gold*.5), bloom:.08 + .5*night + .16*gold, bth:.8 + .08*day, life};
}
function v78wDraw(dt){
  const gl = V78W.gl, P = V78W.P; if(!gl || gl.isContextLost()) return;
  const t0 = performance.now(); v78wSize(); v78wMask(); v78wTreeGrid();
  const w = V78W.w, h = V78W.h, z = cam.z*(w/Math.max(1, cw)), T = realT % 3600, E = v78wEnv(dt), V = V46.VBn || v46View();
  let tq = null; if(V78W.tq && !V78W.qWait){ tq = gl.createQuery(); gl.beginQuery(V78W.tq.TIME_ELAPSED_EXT, tq); }
  gl.bindTexture(gl.TEXTURE_2D, V78W.T.scene); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
  // 1. nền + cây đung đưa
  const F = V78W.F; gl.bindFramebuffer(gl.FRAMEBUFFER, F.base.f); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND);
  gl.useProgram(P.copy.p); gl.uniform1i(P.copy.u.uS, 0); gl.bindVertexArray(V78W.vaoFull); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const nt = v78wTreesFill(V, E.wind);
  if(nt){ gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P.tree.p); const u = P.tree.u;
    gl.uniform1i(u.uS, 0); gl.uniform2f(u.uRes, w, h); gl.uniform3f(u.uCam, cam.x, cam.y, z); gl.uniform1f(u.uT, T);
    gl.bindVertexArray(V78W.trees.vao); gl.bindBuffer(gl.ARRAY_BUFFER, V78W.trees.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, V78W.treeBuf, 0, nt*8);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nt); gl.disable(gl.BLEND); }
  // 2. bloom (1/4)
  gl.bindVertexArray(V78W.vaoFull); gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.b1.f); gl.viewport(0, 0, F.b1.w, F.b1.h); gl.useProgram(P.bright.p); gl.bindTexture(gl.TEXTURE_2D, F.base.t);
  gl.uniform1i(P.bright.u.uS, 0); gl.uniform2f(P.bright.u.uPx, 1/w, 1/h); gl.uniform1f(P.bright.u.uTh, E.bth); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.useProgram(P.blur.p); gl.uniform1i(P.blur.u.uS, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.b2.f); gl.bindTexture(gl.TEXTURE_2D, F.b1.t); gl.uniform2f(P.blur.u.uDir, 1.6/F.b1.w, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindFramebuffer(gl.FRAMEBUFFER, F.b1.f); gl.bindTexture(gl.TEXTURE_2D, F.b2.t); gl.uniform2f(P.blur.u.uDir, 0, 1.6/F.b1.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // 3. ghép
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); const C = P.comp, u = C.u; gl.useProgram(C.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F.base.t); gl.uniform1i(u.uS, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, V78W.T.mask); gl.uniform1i(u.uM, 1);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, F.b1.t); gl.uniform1i(u.uB, 2); gl.activeTexture(gl.TEXTURE0);
  gl.uniform2f(u.uRes, w, h); gl.uniform3f(u.uCam, cam.x, cam.y, z); gl.uniform1f(u.uT, T); gl.uniform3f(u.uMk, V78W.mk[0], V78W.mk[1], V78W.mk[2]);
  gl.uniform4f(u.uSky, E.sky[0], E.sky[1], E.sky[2], E.spark); gl.uniform4f(u.uGrade, E.g[0], E.g[1], E.g[2], E.vib);
  gl.uniform4f(u.uLift, E.lift[0], E.lift[1], E.lift[2], .1);
  gl.uniform4f(u.uWx, E.rain, V78W.snow, E.fog, E.wind); gl.uniform4f(u.uFx, E.night, E.cloud, E.bloom, V78W.rbow);
  const lf = V78W.rm ? E.life.map((v, i) => i === 0 ? v*.6 : 0) : E.life; gl.uniform4f(u.uLife, lf[0], lf[1], lf[2], lf[3]);
  const wa = (realT*.013) % 6.283; gl.uniform2f(u.uWind, 6 + E.wind*14, 3 + Math.sin(wa)*2);
  v78wBirds(dt, V, !V78W.rm && E.day > .6 && !E.rain && !E.fog && cam.z > .35);
  const bz = V78W._bz || (V78W._bz = new Float32Array(24)); bz.fill(0);
  V78W.birds.forEach((b, i) => { if(i < 6){ bz[i*4] = b.x; bz[i*4 + 1] = b.y; bz[i*4 + 3] = b.s; } }); gl.uniform4fv(u.uBird, bz);
  const zz = V78W._zz || (V78W._zz = new Float32Array(24)), za = V78W._za || (V78W._za = new Float32Array(24));
  zz.fill(0); za.fill(0);
  V78W.zoneOrder.forEach((id, i) => { const q = V78W.zones[id]; if(i > 5) return;
    zz.set([q.cx, q.cy, q.r0, q.r1], i*4); za.set([q.am, q.ah, 1 - q.k, 0], i*4); }); gl.uniform4fv(u.uZ, zz); gl.uniform4fv(u.uZa, za);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // 4. đèn đêm toả sáng mềm
  const nl = E.night > .05 ? v78wLightsFill() : 0;
  if(nl){ gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.light.p); const L = P.light.u;
    gl.uniform2f(L.uRes, w, h); gl.uniform3f(L.uCam, cam.x, cam.y, z); gl.uniform1f(L.uK, .3*E.night);
    gl.bindVertexArray(V78W.lights.vao); gl.bindBuffer(gl.ARRAY_BUFFER, V78W.lights.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, V78W.lightBuf, 0, nl*8);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nl); gl.disable(gl.BLEND); }
  gl.bindVertexArray(null);
  if(tq){ gl.endQuery(V78W.tq.TIME_ELAPSED_EXT); V78W.qWait = true; const q = tq, poll = () => { if(!V78W.gl || gl.isContextLost()){ V78W.qWait = false; return; }
      if(gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)){ if(!gl.getParameter(V78W.tq.GPU_DISJOINT_EXT)) V78W.gpuMs += (gl.getQueryParameter(q, gl.QUERY_RESULT)/1e6 - V78W.gpuMs)*.1; gl.deleteQuery(q); V78W.qWait = false; }
      else setTimeout(poll, 30); }; setTimeout(poll, 30); }
  if(V78W.prof){ gl.finish(); }
  V78W.cpuMs += (performance.now() - t0 - V78W.cpuMs)*.1;
}
function v78wShow(on){ if(on === V78W.shown) return; V78W.shown = on; document.body.classList.toggle('v78w-on', on); }
function v78wEnable(on){
  if(on && !v78wSetup()){ V78W.on = false; v78wShow(false); return false; }
  V78W.on = !!on; if(!on) v78wShow(false); V78W.fast = V78W.slow = 0; return V78W.on;
}
// sau mỗi lần vẽ thế giới: chạy lớp GPU (nếu bật), hoặc lớp xám rẻ (canvas) nếu tắt
function v78wAfter(dt){
  V78W.fr++;
  const d = Math.max(0, Math.min(.1, dt || 0)), zAny = v78wZoneTick(d || 1/60);
  if(V78W.on && V78W.drew && !V78W.lost){
    try { v78wDraw(d); v78wShow(true); } catch(e){ console.warn('v78w draw', e); V78W.why = 'GPU lỗi khi vẽ'; V78W.ok = false; v78wEnable(false); v78wUi(); }
  } else if(V78W.shown) v78wShow(false);
  return zAny;
}
// tự động: bật GPU khi có WebGL2 + FPS ≥ 55 sau 5 giây; tụt < 45 trong 4 giây thì tự tắt
function v78wAuto(){
  const fps = (typeof V70F === 'object' && V70F.fps) ? V70F.fps : 1000/V78W.fpsEma;
  if(V78W.mode === 'gpu' && !V78W.on && V78W.ok !== false) v78wEnable(true);
  if(V78W.mode !== 'auto') return;
  const inGame = typeof PLAYER !== 'undefined' && PLAYER && PLAYER.visible && !document.hidden;
  if(!V78W.on){
    if(V78W.autoFail || !inGame || v78wTouch() || V78W.ok === false) { V78W.fast = 0; return; }
    if(fps >= 55) V78W.fast++; else V78W.fast = 0;
    if(V78W.fast >= 5){ if(v78wEnable(true) && V78W.soft && !V78W.prof && !/[?&]v78w=/.test(location.search)){ v78wEnable(false); V78W.autoFail = true; V78W.why = 'GPU giả lập bằng phần mềm — giữ đồ hoạ thường'; } v78wUi(); }
  } else {
    if(fps < 45) V78W.slow++; else V78W.slow = Math.max(0, V78W.slow - 1);
    if(V78W.slow >= 4){ v78wEnable(false); V78W.autoFail = true; V78W.why = 'tự tắt vì máy hơi chậm'; v78wUi(); try { toast('⚙️ Hiệu ứng GPU tạm tắt cho mượt hơn. Bật lại trong Cài đặt → Đồ hoạ.'); } catch(e){} }
  }
}

// ---------- giao diện: thêm vào khối "Đồ hoạ" của v70f ----------
const V78W_MN = [['auto', 'Tự động'], ['gpu', 'Cao (GPU)'], ['low', 'Thấp']];
function v78wUi(){
  const host = document.getElementById('v70fGfx'); if(!host) return; let d = document.getElementById('v78wGpu');
  if(!d){ if(!document.getElementById('v78wUiCss')){ const st = document.createElement('style'); st.id = 'v78wUiCss';
      st.textContent = '.v78wgpu{margin-top:16px}.v78wgpu h3{margin:0 0 10px;font-size:18px}.v78wgpu .v70fseg button{min-height:44px}'; document.head.appendChild(st); }
    d = document.createElement('div'); d.id = 'v78wGpu'; d.className = 'v78wgpu';
    d.innerHTML = '<h3>Hiệu ứng GPU (thế giới sống động)</h3><div class="v70fseg" role="radiogroup" aria-label="Hiệu ứng GPU">'
      + V78W_MN.map(([k, n]) => `<button type="button" role="radio" data-v78w="${k}">${n}</button>`).join('') + '</div><p class="v70fnote" id="v78wNote"></p>';
    host.appendChild(d); d.querySelectorAll('[data-v78w]').forEach(b => b.onclick = () => { v78wSetMode(b.dataset.v78w); try { v39Sfx('select', .4); } catch(e){} }); }
  d.querySelectorAll('[data-v78w]').forEach(b => b.setAttribute('aria-checked', b.dataset.v78w === V78W.mode));
  const n = document.getElementById('v78wNote'); if(!n) return;
  n.textContent = V78W.on ? 'Đang bật: ánh sáng ngày/đêm, nước gợn sóng, cây đung đưa, mây trôi, đom đóm, chim bay.'
    : V78W.mode === 'low' ? 'Tắt — vẽ như thường, nhẹ nhất cho điện thoại và máy yếu.'
    : V78W.why ? 'Chưa bật: ' + V78W.why + '.' : V78W.mode === 'auto' ? (v78wTouch() ? 'Điện thoại: giữ đồ hoạ thường cho mượt.' : 'Sẽ tự bật nếu máy có GPU và chạy mượt (≥ 55 khung/giây).') : 'Đang khởi động…';
}

function v78wInit(){
  v78wLoad(); v78wZoneInit(); V78W.rm = typeof RM === 'object' && RM && RM.matches;
  if(typeof render !== 'function' || typeof v46Render !== 'function') return;
  const vr0 = v46Render; v46Render = function(dt){ const r = vr0.apply(this, arguments); V78W.drew = true; if(!V78W.on) try { v78wZone2D(); } catch(e){} return r; };
  // lớp GPU chạy SAU pháo giấy (drawConfetti vẽ thẳng lên canvas thế giới sau render) để không mất hình nào
  const r0 = render; render = function(dt){ V78W.drew = false; const t = performance.now(), r = r0.apply(this, arguments); if(V78W.drew){ const fd = t - (V78W.lastT || t); if(fd > 0 && fd < 250) V78W.fpsEma += (fd - V78W.fpsEma)*.05; V78W.lastT = t; }
    if(V78W.on && typeof drawConfetti === 'function'){ V78W.pend = true; V78W.pdt = dt; } else v78wAfter(dt); return r; };
  if(typeof drawConfetti === 'function'){ const dc0 = drawConfetti; drawConfetti = function(){ const r = dc0.apply(this, arguments); if(V78W.pend){ V78W.pend = false; v78wAfter(V78W.pdt); } return r; }; }
  if(typeof v25Collect === 'function'){ const c0 = v25Collect; v25Collect = function(){ const r = c0.apply(this, arguments); V78W.lf = V78W.fr; return r; }; }
  if(typeof v70fSetUi === 'function'){ const u0 = v70fSetUi; v70fSetUi = function(){ const r = u0.apply(this, arguments); try { v78wUi(); } catch(e){} return r; }; }
  setInterval(() => { try { v78wAuto(); } catch(e){ console.warn('v78w auto', e); } }, 1000);
  if(V78W.mode === 'gpu') v78wEnable(true);
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname === '127.0.0.2') window.__v78w = V78W;
}
