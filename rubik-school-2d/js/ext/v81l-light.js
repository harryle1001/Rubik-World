// ================= v81l · ÁNH SÁNG, THỜI TIẾT, HIỆU ỨNG TOÀN CẢNH (docs/v81l-anh-sang.md) =================
// Lớp mở rộng — không sửa file cũ, chỉ bọc hàm có sẵn:
//  1. Màu theo giờ: 5 mốc (đêm · bình minh · ngày · nắng vàng · hoàng hôn) + trời u ám khi mưa.
//     GPU (v78w bật): bảng tra màu 3D (LUT 17³) dựng từ bảng 32 màu v80 → kéo màu về gần bảng, không phủ lớp mờ bẩn màu.
//     Canvas 2D: Mượt = gộp màu giờ vào lớp phủ mùa có sẵn (0 lượt tô thêm); Cân bằng/Đẹp = 1 lượt "multiply" lúc sáng sớm/chiều.
//  2. Đèn đêm: API nguồn sáng V81L.addLight(x, y, r, màu, tuỳ_chọn) (toạ độ đảo) → khoét lớp tối (v25) + quầng màu theo bảng
//     (canvas: sprite cộng sáng; GPU: lượt đèn của v78w). Vũng sáng dưới chân đèn đường đảo (Cân bằng/Đẹp).
//  3. Thời tiết: mưa có vệt + gợn tròn trên biển + giọt bắn, tuyết rơi + đọng nhẹ trên đảo, lá thu / cánh hoa rơi rồi nằm lại,
//     đom đóm đêm hè. Một pool hạt mảng cấp sẵn (không tạo đối tượng mỗi khung), trần số hạt theo bậc Mượt/Cân bằng/Đẹp.
//     Thay hạt mưa/tuyết/lá/hoa cũ của map.js (lọc bỏ khi sinh) → không vẽ hai lần.
//  4. Mọi chuyển đổi theo φ: thời tiết dâng/hạ τ = 686 ms, đèn bật dần lệch pha, pha trộn LUT cập nhật mỗi 162 ms.
// Tắt thử: ?nov81l. Thống kê: V81L.stat (localhost: window.__v81l). Tên toàn cục tiền tố v81l / V81L.
const V81L_PHI = 1.618033988749895;
const V81L_MS = [162, 262, 424, 686];
// bảng 32 màu v80 (docs/art-v80.md) — mọi màu v81l lấy từ đây
const V81L_HEX = ['#1f2433', '#2c5e3b', '#3e8045', '#5aa24d', '#7fc25c', '#b4e07a', '#7d8a3a', '#a8a64a', '#5a3b2e', '#84553a', '#b07a4c', '#d3a46a',
  '#e6c98a', '#f2dfac', '#fbf1d3', '#4a5066', '#6e7690', '#9aa2b8', '#c8cedd', '#e4ecf4', '#ffffff', '#1f4f8f', '#2f74c0', '#4aa3e0', '#8fd3f4',
  '#c75b2c', '#e8913a', '#f4c04e', '#d8483e', '#ff9fc0', '#8b5fc0', '#6b2f4a'];
const V81L_RGB = V81L_HEX.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const V81L_NAME = {am:27, vang:27, nang:27, cam:26, lua:26, do:28, hong:29, tim:30, man:31, lanh:24, xanh:24, nuoc:23, trang:14, kem:13, la:5, co:4};
// số hạt tối đa theo bậc [Mượt, Cân bằng, Đẹp]
const V81L_CAP = {rain:[96, 210, 360], snow:[80, 170, 300], leaf:[14, 34, 64], ff:[0, 18, 36]};
const V81L_PN = 640;
const V81L = {on:false, off:/[?&]nov81l/.test(location.search), q:1, t:0, dt:0, sdt:0, fk:1, gpu:false,
  // nguồn sáng: lưới ô 512 theo toạ độ đảo
  L:new Map(), byId:new Map(), nid:1, nL:0,
  // thời tiết hiện tại (0–1), dâng/hạ mượt
  wx:{rain:0, snow:0, leaf:0, ff:0, acc:0}, tg:{rain:0, snow:0, leaf:0, ff:0},
  // pool hạt
  P:{x:new Float32Array(V81L_PN), y:new Float32Array(V81L_PN), vx:new Float32Array(V81L_PN), vy:new Float32Array(V81L_PN), gy:new Float32Array(V81L_PN),
    t:new Float32Array(V81L_PN), s:new Float32Array(V81L_PN), k:new Uint8Array(V81L_PN), n:0},
  cnt:new Int32Array(12), FF:null, spr:null, grade:null, lut:null, stat:{ms:0, rain:0, snow:0, leaf:0, ff:0, lights:0, lut:false, mul:'', tier:''}};
const V81L_K = {RAIN:1, SNOW:2, LEAF:3, PETAL:4, RING:5, SPLAT:6, SNOWLIE:7, LEAFLIE:8};

// ---------- tiện ích ----------
const v81lSm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); };
function v81lNear(r, g, b){ let bi = 0, bd = 1e9; for(let i = 0; i < 32; i++){ const p = V81L_RGB[i], dr = r - p[0], dg = g - p[1], db = b - p[2], d = 2*dr*dr + 4*dg*dg + 3*db*db; if(d < bd){ bd = d; bi = i; } } return bi; }
// màu nguồn sáng → chỉ số trong bảng 32 màu (màu ngoài bảng được kéo về màu gần nhất)
function v81lColor(c){
  if(c == null) return 27; if(typeof c === 'number') return Math.max(0, Math.min(31, c|0));
  if(Array.isArray(c)) return v81lNear(c[0], c[1], c[2]);
  const s = String(c).toLowerCase().trim(); if(V81L_NAME[s] != null) return V81L_NAME[s];
  const i = V81L_HEX.indexOf(s); if(i >= 0) return i;
  const m = /^#([0-9a-f]{6})$/.exec(s); if(m) return v81lNear(parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16));
  return 27;
}
function v81lHash(x, y){ const h = Math.sin(x*12.9898 + y*78.233)*43758.5453; return h - Math.floor(h); }
function v81lQ(){ return typeof V70F === 'object' && V70F ? (V70F.q|0) : 1; }
function v81lRM(){ return typeof RM === 'object' && RM && RM.matches; }

// ================= API nguồn sáng (dùng được ngay khi tải file, trước cả lúc khởi động) =================
// V81L.addLight(x, y, r, màu, {tag, kind:'cuaso'|'den'|'lua'|'phep', on:'dem'|'luon'|[phútBật, phútTắt], flick:0–1}) → id
//   x, y: toạ độ đảo (cùng hệ với cam.x/cam.y, V46T.lamps). r: bán kính quầng (px thế giới, 16–260).
//   màu: '#f4c04e' (màu ngoài bảng tự kéo về bảng 32 màu) · tên: am, cam, lua, do, hong, tim, lanh, xanh, trang, la · [r,g,b] · chỉ số 0–31.
//   on: mặc định 'dem' (bật dần 18:05–18:45, tắt 4:50–5:30, mỗi đèn lệch pha). kind 'lua' tự chập chờn.
// V81L.removeLight(id) · V81L.clearLights(tag) · V81L.setLights(tag, [[x, y, r, màu, tuỳ_chọn], …]) (thay cả nhóm) · V81L.count(tag?)
function v81lCell(x, y){ return (Math.floor(x/512) + 2048)*8192 + Math.floor(y/512) + 2048; }
function v81lAddLight(x, y, r, color, o){
  if(!(isFinite(x) && isFinite(y))) return 0; o = o || {};
  const kind = o.kind || 'cuaso', on = o.on || 'dem', seed = v81lHash(x*.37, y*.71);
  const L = {id:V81L.nid++, x:+x, y:+y, r:Math.max(16, Math.min(260, +r || 60)), ci:v81lColor(color), tag:o.tag || '', kind,
    always:on === 'luon', on0:Array.isArray(on) ? on[0] : 1085 + Math.floor(seed*40), on1:Array.isArray(on) ? on[1] : 330 - Math.floor(seed*40),
    flick:o.flick != null ? +o.flick : kind === 'lua' ? .6 : seed < .06 ? .25 : 0, seed, key:v81lCell(x, y)};
  let a = V81L.L.get(L.key); if(!a) V81L.L.set(L.key, a = []); a.push(L); V81L.byId.set(L.id, L); V81L.nL++; return L.id;
}
function v81lRemoveLight(id){ const L = V81L.byId.get(id); if(!L) return false; V81L.byId.delete(id); const a = V81L.L.get(L.key);
  if(a){ const i = a.indexOf(L); if(i >= 0) a.splice(i, 1); if(!a.length) V81L.L.delete(L.key); } V81L.nL--; return true; }
function v81lClearLights(tag){ let n = 0; for(const L of [...V81L.byId.values()]) if(tag == null || L.tag === tag){ v81lRemoveLight(L.id); n++; } return n; }
function v81lSetLights(tag, list){ v81lClearLights(tag); const ids = []; (list || []).forEach(q => { if(!q) return; const o = Object.assign({}, q[4] || {}, {tag}); ids.push(v81lAddLight(q[0], q[1], q[2], q[3], o)); }); return ids; }
function v81lCount(tag){ if(tag == null) return V81L.nL; let n = 0; for(const L of V81L.byId.values()) if(L.tag === tag) n++; return n; }
Object.assign(V81L, {addLight:v81lAddLight, removeLight:v81lRemoveLight, clearLights:v81lClearLights, setLights:v81lSetLights, count:v81lCount});
try { window.V81L = V81L; } catch(e){}
// độ bật của một nguồn sáng theo giờ (0–1), ramp 4 phút game, lệch pha từng đèn
function v81lOnK(L, t){
  if(L.always) return 1; const a = L.on0, b = L.on1;
  return a > b ? (t >= a ? Math.min(1, (t - a)/4) : t < b ? Math.min(1, (b - t)/4) : 0) : (t >= a && t < b ? Math.min(1, (t - a)/4, (b - t)/4) : 0);
}
// duyệt nguồn sáng trong khung nhìn → fn(L, độ sáng)
function v81lEachLight(V, fn){
  if(!V81L.nL) return 0; const t = typeof clock === 'number' ? clock : 720, rt = typeof realT === 'number' ? realT : 0, rm = v81lRM(); let n = 0;
  const gx0 = Math.floor((V.x0 - 260)/512), gx1 = Math.floor((V.x1 + 260)/512), gy0 = Math.floor((V.y0 - 260)/512), gy1 = Math.floor((V.y1 + 260)/512);
  for(let gx = gx0; gx <= gx1; gx++) for(let gy = gy0; gy <= gy1; gy++){ const a = V81L.L.get((gx + 2048)*8192 + gy + 2048); if(!a) continue;
    for(const L of a){ if(L.x + L.r < V.x0 || L.x - L.r > V.x1 || L.y + L.r < V.y0 || L.y - L.r > V.y1) continue;
      let k = v81lOnK(L, t); if(k <= 0) continue;
      if(L.flick && !rm){ const f = Math.sin(rt*13 + L.seed*90)*.5 + Math.sin(rt*7.3 + L.seed*31)*.5; k *= 1 - L.flick*.35*(.5 + .5*f); }
      fn(L, k); n++; } }
  return n;
}

// ================= 1. màu theo giờ =================
// mốc: [nhân rgb, cộng rgb, độ bão hoà, lực kéo về bảng 32 màu]
const V81L_KEYS = {
  day:  [[1, 1, 1],          [0, 0, 0],             1.06, .30],
  dawn: [[1.0, .90, .97],    [.035, .016, .042],    1.02, .22],
  gold: [[1.10, .98, .74],   [.04, .014, -.01],     1.16, .26],
  dusk: [[1.05, .86, .74],   [.035, .006, .02],     1.08, .22],
  night:[[.86, .92, 1.10],   [.012, .024, .055],    .92, .14],
  over: [[.86, .90, .98],    [0, .006, .02],        .78, .12]};
const V81L_SEA = {xuan:[[1.01, .99, 1.01], [.006, 0, .008]], ha:[[1.03, 1.01, .96], [.006, .004, 0]], thu:[[1.05, .99, .9], [.01, .004, -.006]], dong:[[.97, 1, 1.05], [0, .006, .014]]};
// trọng số 5 mốc theo phút trong ngày (tổng = 1)
const V81L_TW = {night:0, dawn:0, gold:0, dusk:0, day:1};
function v81lTimeW(t){
  const night = t < 330 ? 1 : t < 420 ? 1 - v81lSm(330, 420, t) : t < 1080 ? 0 : t < 1140 ? v81lSm(1080, 1140, t) : 1;
  const dawn = v81lSm(330, 362, t)*(1 - v81lSm(392, 452, t)), gold = v81lSm(962, 1012, t)*(1 - v81lSm(1042, 1072, t)), dusk = v81lSm(1040, 1074, t)*(1 - v81lSm(1110, 1150, t));
  const sum = night + dawn + gold + dusk, k = sum > 1 ? 1/sum : 1, day = Math.max(0, 1 - sum);
  const W = V81L_TW; W.night = night*k; W.dawn = dawn*k; W.gold = gold*k; W.dusk = dusk*k; W.day = day; return W;   // dùng lại 1 đối tượng
}
function v81lRainK(){ const w = typeof weather === 'string' ? weather : 'nang';
  return {mua:1, muaphun:.55, bao:1, sieubao:1, samset:.9, loc:.8, muada:.7, suongmu:.6, tuyet:.5, baotuyet:.8}[w] || 0; }
// màu nhân tổng hợp cho canvas 2D. Không tính đêm: từ v81 (main) lớp tối v25 đã NHÂN màu tím-lam (giữ màu, không bẩn),
// và v76t giữ đêm sáng (40%) → v81l không phủ thêm tông đêm, chỉ thêm quầng đèn / đom đóm sau lớp tối.
function v81lAddMul(m, key, w){ if(w <= 0) return; const K = V81L_KEYS[key][0]; for(let i = 0; i < 3; i++) m[i] += (K[i] - 1)*w; }
const V81L_M = [1, 1, 1];
function v81lMul2D(W, rk){
  const m = V81L_M; m[0] = m[1] = m[2] = 1; 
  const sun = 1 - rk*.8;   // mưa che nắng: tắt dần tông bình minh / nắng vàng / hoàng hôn
  v81lAddMul(m, 'dawn', W.dawn*sun); v81lAddMul(m, 'gold', W.gold*sun); v81lAddMul(m, 'dusk', W.dusk*sun); v81lAddMul(m, 'over', rk*.7*(1 - W.night)); return m;
}
const V81L_TCI = {dawn:29, gold:27, dusk:25, over:15}, V81L_TA = {dawn:.09, gold:.09, dusk:.11, over:.14};
// lớp phủ màu giờ cho bậc Mượt (gộp vào lớp phủ mùa — không tốn thêm lượt tô)
function v81lTint0(W){
  const rk = v81lRainK(), sun = 1 - rk*.8; let best = 'gold', bw = W.gold*sun; if(W.dawn*sun > bw){ best = 'dawn'; bw = W.dawn*sun; } if(W.dusk*sun > bw){ best = 'dusk'; bw = W.dusk*sun; }
  if(rk*(1 - W.night) > bw){ best = 'over'; bw = rk*(1 - W.night); }   // mưa: u ám xám-lam #4a5066
  if(bw < .03) return null; const c = V81L_RGB[V81L_TCI[best]], a = Math.round(bw*V81L_TA[best]*200)/200;
  const key = best + a; if(V81L.t0K !== key){ V81L.t0K = key; V81L.t0S = `rgba(${c[0]},${c[1]},${c[2]},${a})`; } return V81L.t0S;   // chuỗi chỉ dựng lại khi đổi
}

// ---------- LUT 3D cho GPU ----------
const V81L_LN = 17;
function v81lBuildKey(key, se){
  const N = V81L_LN, K = V81L_KEYS[key], S = V81L_SEA[se] || V81L_SEA.ha, out = new Float32Array(N*N*N*3); let o = 0;
  for(let b = 0; b < N; b++) for(let g = 0; g < N; g++) for(let r = 0; r < N; r++){
    let c0 = r/(N - 1), c1 = g/(N - 1), c2 = b/(N - 1);
    c0 = c0*K[0][0]*S[0][0] + K[1][0] + S[1][0]; c1 = c1*K[0][1]*S[0][1] + K[1][1] + S[1][1]; c2 = c2*K[0][2]*S[0][2] + K[1][2] + S[1][2];
    const l = .299*c0 + .587*c1 + .114*c2; c0 = l + (c0 - l)*K[2]; c1 = l + (c1 - l)*K[2]; c2 = l + (c2 - l)*K[2];
    c0 = Math.max(0, Math.min(1, c0)); c1 = Math.max(0, Math.min(1, c1)); c2 = Math.max(0, Math.min(1, c2));
    // kéo về màu gần nhất của bảng 32 màu (chỉ khi đủ gần → màu lạ / chữ / giao diện trong thế giới giữ nguyên)
    const pi = v81lNear(c0*255, c1*255, c2*255), p = V81L_RGB[pi], d = Math.hypot(c0 - p[0]/255, c1 - p[1]/255, c2 - p[2]/255), w = K[3]*(1 - v81lSm(.06, .26, d));
    out[o++] = c0 + (p[0]/255 - c0)*w; out[o++] = c1 + (p[1]/255 - c1)*w; out[o++] = c2 + (p[2]/255 - c2)*w; }
  return out;
}
function v81lLutKeys(){ const se = typeof season === 'string' ? season : 'ha'; const G = V81L.grade || (V81L.grade = {se:'', K:{}});
  if(G.se !== se){ G.se = se; Object.keys(V81L_KEYS).forEach(k => { G.K[k] = v81lBuildKey(k, se); }); G.sig = ''; } return G; }
// pha trộn các mốc → mảng 8 bit (chỉ khi trọng số đổi đủ nhiều)
function v81lLutBlend(W, rk){
  const G = v81lLutKeys(), N3 = V81L_LN*V81L_LN*V81L_LN, wo = rk*.7*(1 - W.night), sc = 1 - wo;
  const sun = 1 - rk*.8, lost = (W.dawn + W.gold + W.dusk)*(1 - sun);   // mưa che nắng → phần màu nắng trả về "ngày"
  const ws = [['day', (W.day + lost)*sc], ['dawn', W.dawn*sun*sc], ['gold', W.gold*sun*sc], ['dusk', W.dusk*sun*sc], ['night', W.night], ['over', wo]].filter(x => x[1] > .004);
  const sig = G.se + ':' + ws.map(x => x[0] + Math.round(x[1]*64)).join(','); if(sig === G.sig) return null; G.sig = sig;
  const tot = ws.reduce((s, x) => s + x[1], 0) || 1, u8 = G.u8 || (G.u8 = new Uint8Array(N3*4));
  for(let i = 0; i < N3; i++){ let r = 0, g = 0, b = 0; for(const [k, w] of ws){ const a = G.K[k]; r += a[i*3]*w; g += a[i*3 + 1]*w; b += a[i*3 + 2]*w; }
    u8[i*4] = Math.round(r/tot*255); u8[i*4 + 1] = Math.round(g/tot*255); u8[i*4 + 2] = Math.round(b/tot*255); u8[i*4 + 3] = 255; }
  return u8;
}
// vá shader ghép của v78w: sau bước chỉnh màu → tra LUT; viền tối tăng thêm theo đêm
function v81lPatchGpu(){
  if(typeof V78W !== 'object' || !V78W.gl || !V78W.P || !V78W.P.comp || V78W.P.comp.v81l) return;
  const gl = V78W.gl; let src = V78W_COMP_FS;
  const A = 'c = mix(vec3(l), c, 1. + uGrade.a);', B = 'c *= 1. - uLift.a*smoothstep(.55, 1.25, length(v));';
  if(src.indexOf(A) < 0 || src.indexOf(B) < 0){ V81L.stat.lut = false; V81L.stat.why = 'shader v78w đã đổi'; return; }
  src = src.replace('uniform vec2 uWind;', 'uniform vec2 uWind; uniform highp sampler3D uLut; uniform float uLk, uVg;')
    .replace(A, A + ' c = mix(c, texture(uLut, clamp(c, 0., 1.)*(16./17.) + .5/17.).rgb, uLk);')
    .replace(B, 'c *= 1. - (uLift.a + uVg)*smoothstep(.55, 1.25, length(v));');
  const p = v78wProg(gl, V78W_VS, src.replace('precision highp float;', 'precision highp float;' + V78W_COMMON));
  const old = V78W.P.comp; V78W.P.comp = p; p.v81l = true; try { gl.deleteProgram(old.p); } catch(e){}
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, t);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T', 'TEXTURE_WRAP_R'].forEach(k => gl.texParameteri(gl.TEXTURE_3D, gl[k], gl.CLAMP_TO_EDGE));
  const N = V81L_LN, id = new Uint8Array(N*N*N*4); let o = 0; for(let b = 0; b < N; b++) for(let g = 0; g < N; g++) for(let r = 0; r < N; r++){ id[o++] = r*255/16; id[o++] = g*255/16; id[o++] = b*255/16; id[o++] = 255; }
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, N, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, id); gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(p.p); gl.uniform1i(p.u.uLut, 3); gl.uniform1f(p.u.uLk, 0); gl.uniform1f(p.u.uVg, 0);
  V81L.lut = {t, k:0, T:0}; if(V81L.grade) V81L.grade.sig = ''; V81L.stat.lut = true;
}
function v81lGpuFrame(){
  if(typeof V90 === 'object' && V90.on){
    const gl = V78W.gl, p = V78W.P.comp;
    if(gl && p && p.v81l){ gl.useProgram(p.p); gl.uniform1f(p.u.uLk, 0); gl.uniform1f(p.u.uVg, 0); }
    return;
  }
  const gl = V78W.gl, p = V78W.P.comp, Lt = V81L.lut; if(!gl || !p || !p.v81l || !Lt) return;
  const now = performance.now(), W = v81lTimeW(typeof clock === 'number' ? clock : 720), rk = v81lRainK();
  if(now - Lt.T > V81L_MS[0]){ Lt.T = now; const u8 = v81lLutBlend(W, rk);
    if(u8){ gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, Lt.t); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, V81L_LN, V81L_LN, V81L_LN, gl.RGBA, gl.UNSIGNED_BYTE, u8); gl.activeTexture(gl.TEXTURE0); } }
  // LUT dâng dần khi vừa bật GPU (424 ms), viền tối theo đêm
  Lt.k = Math.min(1, Lt.k + V81L.dt*1000/V81L_MS[2]);
  gl.useProgram(p.p); gl.uniform1f(p.u.uLk, Lt.k); gl.uniform1f(p.u.uVg, .08*W.night + .04*W.dusk);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, Lt.t); gl.activeTexture(gl.TEXTURE0);
}

// ================= 2. sprite (vẽ 1 lần) =================
function v81lMk(w, h, f){ const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function v81lSpr(){
  if(V81L.spr) return V81L.spr; const S = V81L.spr = {halo:[], leaf:[], petal:[]};
  // quầng: 64×64, tâm màu bảng → trong suốt (mỗi màu tạo khi cần)
  S.haloOf = i => S.halo[i] || (S.halo[i] = v81lMk(64, 64, x => { const c = V81L_RGB[i], g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},.9)`); g.addColorStop(.32, `rgba(${c[0]},${c[1]},${c[2]},.42)`); g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
  // vũng sáng dưới chân đèn (elip dẹt, vàng nắng #f4c04e)
  S.pool = v81lMk(96, 32, x => { const c = V81L_RGB[27], g = x.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},.85)`); g.addColorStop(.5, `rgba(${c[0]},${c[1]},${c[2]},.3)`); g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
    x.save(); x.scale(1, 1/3); x.fillStyle = g; x.fillRect(0, 0, 96, 96); x.restore(); });
  // đom đóm: chấm sáng lá non #b4e07a, lõi kem
  S.ff = v81lMk(12, 12, x => { const c = V81L_RGB[5], g = x.createRadialGradient(6, 6, 0, 6, 6, 6); g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},1)`); g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`); x.fillStyle = g; x.fillRect(0, 0, 12, 12); x.fillStyle = V81L_HEX[14]; x.fillRect(5, 5, 2, 2); });
  // lá thu 4 khung lật (7×6 điểm ảnh, viền tối cùng tông), cánh hoa hồng / kem
  [[25, 31], [26, 8], [27, 9], [6, 8]].forEach(([f, e]) => S.leaf.push([0, 1, 2, 3].map(fr => v81lMk(7, 6, x => { const w = [6, 4, 2, 4][fr], x0 = Math.floor((7 - w)/2);
    x.fillStyle = V81L_HEX[e]; x.fillRect(x0, 1, w, 4); x.fillStyle = V81L_HEX[f]; if(w > 2) x.fillRect(x0 + 1, 1, w - 2, 3); else x.fillRect(3, 1, 1, 3); }))));
  [29, 14].forEach(f => S.petal.push([0, 1, 2, 3].map(fr => v81lMk(5, 4, x => { const w = [4, 3, 1, 3][fr], x0 = Math.floor((5 - w)/2); x.fillStyle = V81L_HEX[31]; x.fillRect(x0, 3, w, 1); x.fillStyle = V81L_HEX[f]; x.fillRect(x0, 0, w, 3); }))));
  // tuyết đọng: 4 mức dày, ô 64×64 lặp (chấm Bayer 4×4 theo băm — đúng phong cách v80)
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // góc nắng chiều (concept C2/C6): quạt sáng góc trên-trái, chấm Bayer 4×4 màu nắng #f4c04e / #e8913a (không gradient mịn)
  S.sun = v81lMk(160, 120, x => { for(let y = 0; y < 120; y++) for(let X = 0; X < 160; X++){ const d = Math.hypot(X/160, y/120*.8), v = 1 - d/1.02, th = (BY[(y & 3)*4 + (X & 3)] + .5)/16;
    if(v > th){ x.fillStyle = v > th + .35 ? V81L_HEX[27] : V81L_HEX[26]; x.fillRect(X, y, 1, 1); } } });
  S.snowT = [.05, .09, .14, .2].map(lv => v81lMk(256, 256, x => { for(let y = 0; y < 64; y += 2) for(let X = 0; X < 64; X += 2){ const h = v81lHash(X*1.3 + 7, y*2.1 + 3), th = (BY[((y >> 1) & 3)*4 + ((X >> 1) & 3)] + .5)/16;
    if(h*.7 + th*.3 < lv){ x.fillStyle = h < lv*.5 ? V81L_HEX[20] : V81L_HEX[19]; for(let oy = 0; oy < 256; oy += 64) for(let ox = 0; ox < 256; ox += 64) x.fillRect(ox + X, oy + y, 2, 2); } } }));
  // Cached Bayer halos for v90; legacy gradients remain available.
  S.v90Halo = [];
  S.v90HaloOf = i => S.v90Halo[i] || (S.v90Halo[i] = v81lMk(64, 64, x => {
    x.fillStyle = V81L_HEX[i];
    for(let y = 0; y < 64; y++) for(let X = 0; X < 64; X++){
      const k = Math.max(0, 1 - Math.hypot(X - 31.5, y - 31.5)/32);
      if(k > (BY[(y & 3)*4 + (X & 3)] + .5)/16) x.fillRect(X, y, 1, 1);
    }
  }));
  S.v90Pool = v81lMk(96, 32, x => {
    x.fillStyle = V81L_HEX[27];
    for(let y = 0; y < 32; y++) for(let X = 0; X < 96; X++){
      const k = Math.max(0, 1 - Math.hypot((X - 47.5)/48, (y - 15.5)/16));
      if(k > (BY[(y & 3)*4 + (X & 3)] + .5)/16) x.fillRect(X, y, 1, 1);
    }
  });
  return S;
}

// ================= 3. thời tiết: pool hạt =================
function v81lTargets(){
  const w = typeof weather === 'string' ? weather : 'nang', se = typeof season === 'string' ? season : 'ha', W0 = (typeof WEATHERS === 'object' && WEATHERS[w]) || {wind:.2};
  const wind = W0.wind || 0, T = V81L.tg, t = typeof clock === 'number' ? clock : 720;
  let rain = {mua:.6, muaphun:.3, bao:1, sieubao:1, loc:.8, samset:.75, muada:.4}[w] || 0, snow = {tuyet:.7, baotuyet:1}[w] || 0;
  if(se === 'dong' && w === 'mua'){ snow = Math.max(snow, .6); rain = 0; }
  if(se === 'dong' && !rain) snow = Math.max(snow, .12 + (w === 'gio' ? .2 : 0));
  let leaf = 0; if(!rain && !snow){ if(se === 'thu') leaf = Math.min(1, .35 + wind*.45); else if(se === 'xuan') leaf = Math.min(1, .3 + wind*.3); else if(w === 'gio') leaf = .3; }
  const night = t >= 1125 || t < 300 ? 1 : 0;
  T.rain = rain; T.snow = snow; T.leaf = leaf; T.ff = night*(rain || snow ? 0 : {ha:1, xuan:.6, thu:.3, dong:0}[se] || 0)*(w === 'gio' ? .4 : 1);
  T.wind = wind; T.season = se;
}
function v81lAdd(k, x, y, vx, vy, gy, life, s){
  const P = V81L.P; if(P.n >= V81L_PN) return; const i = P.n++;
  P.k[i] = k; P.x[i] = x; P.y[i] = y; P.vx[i] = vx; P.vy[i] = vy; P.gy[i] = gy; P.t[i] = life; P.s[i] = s; V81L.cnt[k]++;
}
function v81lKill(i){ const P = V81L.P, j = --P.n; V81L.cnt[P.k[i]]--;
  if(i !== j){ P.k[i] = P.k[j]; P.x[i] = P.x[j]; P.y[i] = P.y[j]; P.vx[i] = P.vx[j]; P.vy[i] = P.vy[j]; P.gy[i] = P.gy[j]; P.t[i] = P.t[j]; P.s[i] = P.s[j]; } }
// mặt nước = biển quanh đảo (gợn tròn); trên đảo = giọt bắn
function v81lSea(x, y){ if(typeof V46L !== 'object') return false; const dx = x - V46L.CX, dy = y - V46L.CY, R = V46L.ISLAND - 30; return dx*dx + dy*dy > R*R; }
const V81L_WK = ['rain', 'snow', 'leaf', 'ff'];
// số hạt mong muốn theo bậc × cường độ × hệ số máy chậm / giảm chuyển động
function v81lWant(cap, w){ return Math.round(cap[V81L.q]*w*V81L.fk); }
// số hạt sinh khung này: tối đa phần thiếu; hạt mưa sống ~0,2 s → cần sinh ~5 lần trần mỗi giây
function v81lSpawnN(kind, n){ const dt = V81L.sdt, c = V81L.cnt, miss = n - c[kind] - (kind === V81L_K.SNOW ? c[V81L_K.SNOWLIE] : kind === V81L_K.LEAF || kind === V81L_K.PETAL ? c[V81L_K.LEAFLIE] : 0); if(miss <= 0) return 0; return Math.min(miss, Math.max(1, Math.ceil(n*dt*6))); }
function v81lStep(V, dt){
  const q = V81L.q, wx = V81L.wx, T = V81L.tg, kT = 1 - Math.exp(-dt*1000/V81L_MS[3]);
  for(let i = 0; i < 4; i++){ const k = V81L_WK[i]; wx[k] += (T[k] - wx[k])*kT; }
  // tuyết đọng: dày dần khi tuyết rơi (~40 s), tan dần khi tạnh (~2 phút)
  wx.acc = Math.max(0, Math.min(1, wx.acc + (T.snow > .3 ? dt/40*T.snow : -dt/120)));
  V81L.fk = (v81lRM() ? .3 : 1)*((typeof V70F === 'object' && V70F.fps < 38) ? .55 : 1); const wind = T.wind || 0;
  const want = v81lWant, spawn = v81lSpawnN, ww = V.x1 - V.x0, hh = V.y1 - V.y0; V81L.sdt = dt;
  let m = spawn(V81L_K.RAIN, want(V81L_CAP.rain, wx.rain));
  for(let i = 0; i < m; i++){ const gy = V.y0 + Math.random()*hh, fall = 90 + Math.random()*80, vy = 560 + Math.random()*120, vx = 150 + wind*160;
    v81lAdd(V81L_K.RAIN, V.x0 - vx*.2 + Math.random()*(ww + vx*.2), gy - fall, vx, vy, gy, 2, 0); }
  m = spawn(V81L_K.SNOW, want(V81L_CAP.snow, wx.snow));
  for(let i = 0; i < m; i++){ const gy = V.y0 + Math.random()*hh, fall = 50 + Math.random()*110;
    v81lAdd(V81L_K.SNOW, V.x0 + Math.random()*ww, gy - fall, 12 + wind*40, 34 + Math.random()*26, gy, 30, Math.random()*6.283); }
  const leafK = T.season === 'xuan' ? V81L_K.PETAL : V81L_K.LEAF;
  m = spawn(leafK, want(V81L_CAP.leaf, wx.leaf));
  for(let i = 0; i < m; i++){ const gy = V.y0 + Math.random()*hh, fall = 70 + Math.random()*120;
    v81lAdd(leafK, V.x0 - 40 + Math.random()*(ww + 40), gy - fall, 14 + wind*60, 22 + Math.random()*16, gy, 30, Math.random()*6.283); }
  const P = V81L.P;
  for(let i = P.n - 1; i >= 0; i--){ const k = P.k[i];
    // hạt ra khỏi khung nhìn quá xa (camera chạy) → bỏ
    if(P.x[i] < V.x0 - 240 || P.x[i] > V.x1 + 240 || P.y[i] < V.y0 - 300 || P.y[i] > V.y1 + 120){ v81lKill(i); continue; }
    if(k === V81L_K.RAIN){ P.x[i] += P.vx[i]*dt; P.y[i] += P.vy[i]*dt;
      if(P.y[i] >= P.gy[i]){ const x = P.x[i], y = P.gy[i]; v81lKill(i);
        if(v81lSea(x, y)){ if(q > 0 || Math.random() < .5) v81lAdd(V81L_K.RING, x, y, 0, 0, y, V81L_MS[2]/1000, 0); }
        else if(q > 0) v81lAdd(V81L_K.SPLAT, x, y, (Math.random() - .5)*30, -40 - Math.random()*30, y, V81L_MS[1]/1000, 0); } }
    else if(k === V81L_K.SNOW){ P.s[i] += dt*2; P.x[i] += (P.vx[i] + Math.sin(P.s[i])*14)*dt; P.y[i] += P.vy[i]*dt;
      if(P.y[i] >= P.gy[i]){ P.k[i] = V81L_K.SNOWLIE; V81L.cnt[k]--; V81L.cnt[V81L_K.SNOWLIE]++; P.t[i] = 1.6 + Math.random()*1.6; P.y[i] = P.gy[i]; } }
    else if(k === V81L_K.LEAF || k === V81L_K.PETAL){ P.s[i] += dt*(3 + (P.vx[i] > 40 ? 2 : 0)); P.x[i] += (P.vx[i] + Math.sin(P.s[i]*.62)*22)*dt; P.y[i] += P.vy[i]*dt*(.7 + .3*Math.abs(Math.sin(P.s[i]*.5)));
      if(P.y[i] >= P.gy[i]){ P.k[i] = V81L_K.LEAFLIE; V81L.cnt[k]--; V81L.cnt[V81L_K.LEAFLIE]++; P.t[i] = 2.6 + Math.random()*1.6; P.y[i] = P.gy[i]; P.vx[i] = k; } }
    else { P.t[i] -= dt*((k === V81L_K.SNOWLIE && T.snow === 0) || (k === V81L_K.LEAFLIE && T.leaf === 0) ? 4 : 1); if(P.t[i] <= 0){ v81lKill(i); continue; } if(k === V81L_K.SPLAT){ P.vy[i] += 300*dt; P.x[i] += P.vx[i]*dt; P.y[i] += P.vy[i]*dt; } } }
  // đom đóm (pool riêng, vẽ sau lớp tối)
  const nf = want(V81L_CAP.ff, wx.ff); let F = V81L.FF; if(!F) F = V81L.FF = {x:new Float32Array(48), y:new Float32Array(48), p:new Float32Array(48), n:0};
  while(F.n < nf && F.n < 48){ const i = F.n++; F.x[i] = V.x0 + Math.random()*ww; F.y[i] = V.y0 + Math.random()*hh; F.p[i] = Math.random()*60; }
  if(F.n > nf) F.n = nf;
  for(let i = 0; i < F.n; i++){ F.p[i] += dt; F.x[i] += Math.sin(F.p[i]*.7 + i)*14*dt; F.y[i] += Math.cos(F.p[i]*.9 + i*1.7)*10*dt;
    if(F.x[i] < V.x0 - 60 || F.x[i] > V.x1 + 60 || F.y[i] < V.y0 - 60 || F.y[i] > V.y1 + 60){ F.x[i] = V.x0 + Math.random()*ww; F.y[i] = V.y0 + Math.random()*hh; } }
}
// vẽ hạt (toạ độ thế giới, trước lớp tối → tối theo đêm như mọi vật)
function v81lDrawP(V){
  const g = ctx, P = V81L.P, S = v81lSpr(), q = V81L.q; if(!P.n && V81L.wx.acc < .02) return;
  // tuyết đọng trên đảo (Cân bằng/Đẹp, cả khi bật GPU — lớp tuyết đọng riêng của v78w bị tắt ở v78wEnv để không chồng 2 lớp)
  if(q > 0 && V81L.wx.acc > .02 && typeof V46L === 'object'){ const lv = Math.min(3, Math.floor(V81L.wx.acc*4)), pat = S.snowP || (S.snowP = []);
    if(!pat[lv]) pat[lv] = g.createPattern(S.snowT[lv], 'repeat');
    const R = V46L.ISLAND - 40, cx = V46L.CX, cy = V46L.CY;
    const needClip = Math.max(Math.abs(V.x0 - cx), Math.abs(V.x1 - cx))**2 + Math.max(Math.abs(V.y0 - cy), Math.abs(V.y1 - cy))**2 > R*R;
    g.save(); if(needClip){ g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.clip(); }
    g.globalAlpha = Math.min(1, .4 + V81L.wx.acc); g.fillStyle = pat[lv]; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); g.restore(); }
  // vệt mưa: 1 đường gộp, 1 lần vẽ (nước nhạt #8fd3f4)
  if(V81L.cnt[V81L_K.RAIN]){ g.strokeStyle = 'rgba(74,163,224,.8)'; g.lineWidth = 1.5; g.beginPath();
    for(let i = 0; i < P.n; i++){ if(P.k[i] !== V81L_K.RAIN) continue; const x = Math.round(P.x[i]) + .5, y = Math.round(P.y[i]); g.moveTo(x, y); g.lineTo(Math.round(x - P.vx[i]*.05) + .5, y - Math.round(P.vy[i]*.05)); }
    g.stroke(); }
  // gợn tròn trên biển — 2 lô theo tuổi (tuyết nhạt rồi nước nhạt)
  if(V81L.cnt[V81L_K.RING]){ const life = V81L_MS[2]/1000;
    for(let pass = 0; pass < 2; pass++){ g.strokeStyle = pass ? 'rgba(143,211,244,.28)' : 'rgba(228,236,244,.6)'; g.beginPath();
      for(let i = 0; i < P.n; i++){ if(P.k[i] !== V81L_K.RING) continue; const u = 1 - P.t[i]/life; if((u > .5) !== !!pass) continue; const r = 1.5 + u*8;
        g.moveTo(P.x[i] + r, P.y[i]); g.ellipse(P.x[i], P.y[i], r, r*.42, 0, 0, 6.2832); }
      g.stroke(); } }
  // giọt bắn
  if(V81L.cnt[V81L_K.SPLAT]){ g.fillStyle = V81L_HEX[19]; for(let i = 0; i < P.n; i++) if(P.k[i] === V81L_K.SPLAT) g.fillRect(Math.round(P.x[i]), Math.round(P.y[i]), 2, 2); }
  // tuyết rơi + tuyết nằm (mờ dần 424 ms cuối)
  if(V81L.cnt[V81L_K.SNOW] || V81L.cnt[V81L_K.SNOWLIE]){
    for(let i = 0; i < P.n; i++){ const k = P.k[i]; if(k !== V81L_K.SNOW && k !== V81L_K.SNOWLIE) continue; const s = q === 2 && (i & 3) === 0 ? 3 : 2;
      if(k === V81L_K.SNOWLIE){ g.globalAlpha = Math.min(1, P.t[i]/(V81L_MS[2]/1000)); g.fillStyle = V81L_HEX[19]; }
      else { g.globalAlpha = 1; g.fillStyle = V81L_HEX[20]; }
      g.fillRect(Math.round(P.x[i]), Math.round(P.y[i]), s, s); }
    g.globalAlpha = 1; }
  // lá / cánh hoa (rơi: lật 4 khung; nằm: khung 0, mờ dần 424 ms cuối)
  if(V81L.cnt[V81L_K.LEAF] || V81L.cnt[V81L_K.PETAL] || V81L.cnt[V81L_K.LEAFLIE]){
    for(let i = 0; i < P.n; i++){ const k = P.k[i]; if(k !== V81L_K.LEAF && k !== V81L_K.PETAL && k !== V81L_K.LEAFLIE) continue;
      const pk = k === V81L_K.LEAFLIE ? P.vx[i] : k, set = pk === V81L_K.PETAL ? S.petal : S.leaf, arr = set[(i*7) % set.length];
      const fr = k === V81L_K.LEAFLIE ? 0 : Math.floor(P.s[i]*1.3) & 3; g.globalAlpha = k === V81L_K.LEAFLIE ? Math.min(1, P.t[i]/(V81L_MS[2]/1000)) : 1;
      const im = arr[fr]; g.drawImage(im, Math.round(P.x[i]), Math.round(P.y[i]), im.width*2, im.height*2); }   // ×2: điểm ảnh to như các sprite atlas v80
    g.globalAlpha = 1; }
}

// ================= 4. sau lớp tối: đèn, vũng sáng, đom đóm =================
// gọi lại cho v81lEachLight (hàm cố định, không tạo closure mỗi khung)
function v81lNoop(){}
function v81lHalo(L, k){ const r = L.r*(L.kind === 'cuaso' ? .72 : 1); ctx.globalAlpha = Math.min(1, k*V81L.nk*(L.kind === 'cuaso' ? .24 : .4)); ctx.drawImage(typeof V90 === 'object' && V90.on ? V81L.spr.v90HaloOf(L.ci) : V81L.spr.haloOf(L.ci), L.x - r, L.y - r, r*2, r*2); }
function v81lPushV25(L, k){ v25Push(L.x, L.y, L.r*(L.kind === 'cuaso' ? .7 : 1), k, 20 + L.ci); }
const V81L_TN = ['Mượt', 'Cân bằng', 'Đẹp'];
// chuỗi màu "rgb(…)" chỉ dựng lại khi màu đổi
function v81lRgb(m){ const r = Math.round(Math.min(1, m[0])*255), g = Math.round(Math.min(1, m[1])*255), b = Math.round(Math.min(1, m[2])*255), k = (r << 16) | (g << 8) | b;
  if(V81L.mulK !== k){ V81L.mulK = k; V81L.mulS = `rgb(${r},${g},${b})`; } return V81L.mulS; }
// góc nắng: chiều (nắng vàng mạnh nhất), hoàng hôn, mùa thu buổi chiều; mưa/sương che mất
function v81lSun(W, rk){
  if(typeof V90 === 'object' && V90.on) return;
  const se = typeof season === 'string' ? season : 'ha', t = typeof clock === 'number' ? clock : 720;
  const k = (W.gold*.62 + W.dusk*.38 + (se === 'thu' ? .24*v81lSm(780, 900, t)*(1 - W.night) : 0))*(1 - rk)*(1 - W.night);
  if(k < .02) return; const S = V81L.spr, g = ctx; g.save(); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.imageSmoothingEnabled = false;
  g.setTransform(1, 0, 0, 1, 0, 0);   // vẽ theo điểm ảnh THIẾT BỊ: bội nguyên ≥ 2 → chấm Bayer vuông, khớp lưới kể cả DPR lẻ (1,5; 2,625)
  const sc = Math.max(2, Math.round(Math.min(cvs.width*.62/160, cvs.height*.5/120)));
  g.globalAlpha = Math.min(.8, k*.95); g.drawImage(S.sun, 0, 0, 160*sc, 120*sc); g.restore(); }
function v81lNight(V){
  const g = ctx, q = V81L.q, t = typeof clock === 'number' ? clock : 720, W = v81lTimeW(t), nk = Math.max(W.night, W.dusk*.6);
  if(nk < .05) return 0; const S = v81lSpr(), rt = typeof realT === 'number' ? realT : 0, rm = v81lRM(); let nl = 0;
  g.save(); g.globalCompositeOperation = 'lighter';
  // quầng màu các nguồn sáng đăng ký (GPU tự vẽ quầng bằng lượt đèn của v78w → bỏ ở đây)
  V81L.nk = nk; nl = v81lEachLight(V, V81L.gpu ? v81lNoop : v81lHalo);
  // vũng sáng dưới chân đèn đường đảo (Cân bằng/Đẹp); ~6% số đèn chập chờn
  if(typeof V46T === 'object' && V46T.lamps){ const on = typeof v25Ramp === 'function' ? v25Ramp(t, 1080, 330) : W.night, A = V46T.lamps; let n = 0;
    if(on > 0) for(let j = 0; j < A.length; j++){ const x = A[j][0], y = A[j][1]; if(x < V.x0 - 60 || x > V.x1 + 60 || y < V.y0 - 40 || y > V.y1 + 40) continue;
      const h = v81lHash(x, y), fl = h < .06 && !rm ? (Math.sin(rt*17 + h*90) > .2 ? 1 : .45) : 1;
      g.globalAlpha = .46*on*nk*fl; g.drawImage(typeof V90 === 'object' && V90.on ? S.v90Pool : S.pool, x - 72, y - 16, 144, 48); if(++n >= (q === 2 ? 64 : q === 1 ? 32 : 16)) break; } }
  // đom đóm (canvas; GPU có đom đóm riêng trong shader)
  const F = V81L.FF; if(F && F.n && !V81L.gpu){
    for(let i = 0; i < F.n; i++){ const b = .5 + .5*Math.sin(F.p[i]*2.6 + i*1.7); if(b < .15) continue; g.globalAlpha = b*nk; g.drawImage(S.ff, Math.round(F.x[i]) - 6, Math.round(F.y[i]) - 6); } }
  g.restore(); g.globalAlpha = 1;
  return nl;
}

// ================= 5. móc vào khung hình =================
function v81lFrame(){
  const now = performance.now(); V81L.dt = Math.min(.1, V81L.t ? (now - V81L.t)/1000 : .016); V81L.t = now;
  if(typeof paused !== 'undefined' && paused) V81L.dt = 0;
  V81L.q = v81lQ(); V81L.gpu = typeof v78wGpuOn === 'function' && v78wGpuOn();
}
function v81lInit(){
  if(V81L.off){ V81L.stat.why = 'tắt bằng ?nov81l'; return; }
  if(V81L.on || typeof drawParticles !== 'function' || typeof v46Lighting !== 'function') return;
  V81L.on = true; v81lSpr();
  // (a) hạt mưa/tuyết/lá/hoa cũ (map.js) → lọc bỏ ngay khi sinh; v81l vẽ thay (mưa đá, gió, sao băng, nốt nhạc giữ nguyên)
  if(typeof spawnParticles === 'function'){ const s0 = spawnParticles, OWN = new Set(['rain', 'snow', 'petal', 'leaf']);
    spawnParticles = function(){ const n0 = parts.length, r = s0.apply(this, arguments);
      if(V81L.on && typeof V46 === 'object' && V46.on && !V46.sky && parts.length > n0){ let w = n0; for(let i = n0; i < parts.length; i++){ const p = parts[i]; if(!OWN.has(p.k)) parts[w++] = p; } parts.length = w; }
      return r; }; }
  // (b) hạt của v81l: vẽ ngay sau hạt cũ (trước lớp tối)
  const dp0 = drawParticles; drawParticles = function(){ const r = dp0.apply(this, arguments);
    if(V81L.on && typeof V46 === 'object' && V46.on && !V46.sky && !(typeof FEED !== 'undefined' && FEED)){ const t0 = performance.now();
      try { v81lFrame(); const V = V46.VBn || VB; v81lTargets(); v81lStep(V, V81L.dt); v81lDrawP(V); } catch(e){ if(!V81L.e1){ V81L.e1 = 1; console.warn('v81l hạt', e); } }
      V81L.ms0 = performance.now() - t0; }
    return r; };
  // (c) màu giờ bậc Mượt: gộp vào lớp phủ mùa của v46Lighting (cùng 1 lượt tô)
  if(typeof v78pTint === 'function'){ const t0 = v78pTint; v78pTint = function(a, b){ const r = t0.apply(this, arguments);
    if(!V81L.on || V81L.q !== 0 || V81L.gpu || (typeof V90 === 'object' && V90.on)) return r; const c = v81lTint0(v81lTimeW(clock)); return c ? t0(r, c) : r; }; }
  // (d) sau toàn bộ ánh sáng: màu giờ (multiply) + quầng đèn + đom đóm
  const L0 = v46Lighting; v46Lighting = function(VBn){ const r = L0.apply(this, arguments);
    if(!V81L.on || (typeof FEED !== 'undefined' && FEED)) return r; const t0 = performance.now();
    try { const W = v81lTimeW(clock), rk = v81lRainK();
      if(V81L.q > 0 && !V81L.gpu && !(typeof V90 === 'object' && V90.on)){ const m = v81lMul2D(W, rk); if(Math.abs(m[0] - 1) + Math.abs(m[1] - 1) + Math.abs(m[2] - 1) > .015){
        const col = v81lRgb(m); V81L.stat.mul = col;
        ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = col; ctx.fillRect(VBn.x0, VBn.y0, VBn.x1 - VBn.x0, VBn.y1 - VBn.y0); ctx.restore(); } else V81L.stat.mul = ''; }
      v81lSun(W, rk);
      V81L.stat.lights = v81lNight(VBn); } catch(e){ if(!V81L.e2){ V81L.e2 = 1; console.warn('v81l ánh sáng', e); } }
    const ms = (V81L.ms0 || 0) + performance.now() - t0; V81L.ms0 = 0; V81L.stat.ms += (ms - V81L.stat.ms)*.1;
    const st = V81L.stat, c = V81L.cnt; st.rain = c[1]; st.snow = c[2] + c[7]; st.leaf = c[3] + c[4] + c[8]; st.ff = V81L.FF ? V81L.FF.n : 0; st.tier = V81L_TN[V81L.q]; st.gpu = V81L.gpu;
    return r; };
  // (e) nguồn sáng đăng ký → khoét lớp tối (v25) + lượt đèn GPU (v78w): loại 20 + chỉ số màu
  if(typeof v25Collect === 'function' && typeof v25Push === 'function'){ const c0 = v25Collect; v25Collect = function(){ const r = c0.apply(this, arguments);
    if(V81L.on && V81L.nL && typeof V46 === 'object' && V46.on && !V46.sky){ try { v81lEachLight(V46.VBn || VB, v81lPushV25); } catch(e){} }
    return r; }; }
  if(typeof V78W_LCOL === 'object') for(let i = 0; i < 32; i++){ const c = V81L_RGB[i]; V78W_LCOL[20 + i] = [(c[0]*.75 + 64)/255, (c[1]*.75 + 64)/255, (c[2]*.75 + 64)/255]; }
  // (f) GPU: vá shader ghép (LUT) khi v78w dựng xong; tắt chỉnh màu cũ của v78w để không chỉnh 2 lần
  if(typeof V78W === 'object' && typeof v78wSetup === 'function'){
    const su0 = v78wSetup; v78wSetup = function(){ const r = su0.apply(this, arguments); if(r) try { v81lPatchGpu(); } catch(e){ console.warn('v81l gpu', e); V81L.stat.lut = false; } return r; };
    if(V78W.ok) try { v81lPatchGpu(); } catch(e){ console.warn('v81l gpu', e); }
    if(typeof v78wEnv === 'function'){ const e0 = v78wEnv; v78wEnv = function(){ const E = e0.apply(this, arguments);
      if(V81L.on && V81L.lut && V78W.P.comp && V78W.P.comp.v81l){ E.g = [1, 1, 1]; E.lift = [0, 0, 0]; E.vib = 0; }
      if(V81L.on && V81L.q > 0) V78W.snow = 0;   // tuyết đọng: chỉ 1 lớp (chấm Bayer của v81l)
      return E; }; }
    if(typeof v78wDraw === 'function'){ const d0 = v78wDraw; v78wDraw = function(){
      try { if(V81L.on) v81lGpuFrame(); else if(V81L.lut && V78W.P.comp && V78W.P.comp.v81l && V81L.lut.k){ V81L.lut.k = 0; V78W.gl.useProgram(V78W.P.comp.p); V78W.gl.uniform1f(V78W.P.comp.u.uLk, 0); V78W.gl.uniform1f(V78W.P.comp.u.uVg, 0); } }
      catch(e){ if(!V81L.e3){ V81L.e3 = 1; console.warn('v81l lut', e); } }
      return d0.apply(this, arguments); }; }
  }
  if(/^(localhost|127\.0\.0\.[12])$/.test(location.hostname)) window.__v81l = V81L;
}
// tự khởi động ngay sau v80a (lớp cuối hiện có) — không phải sửa dòng extFinalInit dùng chung trong js/main.js
if(typeof v80aInit === 'function'){ const v81lPrev = v80aInit; v80aInit = function(){ try { return v81lPrev.apply(this, arguments); } finally { try { v81lInit(); } catch(e){ console.warn('v81l', e); } } }; }
