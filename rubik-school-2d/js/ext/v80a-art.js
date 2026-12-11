// ================= v80a · MỘT NÉT VẼ CHO CẢ THẾ GIỚI (nền + cây cối + đồ vật cùng 1 bảng 32 màu) =================
// Vấn đề cũ: cỏ ô cờ xanh ngoài đảo, cỏ vàng úa trong khu, cát trắng phẳng, đường be… mỗi chỗ một nguồn (v46, map.js, v65b, v78w-deco, ảnh CC0).
// Cách làm (docs/art-v80.md): ảnh assets/art-v80/atlas.png tự sinh bằng tools/art/v80-gen.js.
//  1. Mỗi ô nền đảo (đã nướng sẵn, v46Paint) sau khi mọi lớp vẽ xong → đổi màu MỘT lần: mỗi điểm ảnh được xếp vào chất liệu
//     (cỏ · đất · cát · đá · tuyết · nước · khác) rồi lấy màu từ ô 32×32 của atlas theo toạ độ thế giới → cùng hoa văn, cùng màu ở mọi khu.
//     Sáng/tối lệch nhiều so với nền chính của ô (bóng, viền…) thì giữ bậc sáng tương ứng trong dải màu. Ranh giới 2 chất liệu = viền tối 1px.
//     "Khác" (mái, sân bóng, biển hiệu…) → màu gần nhất trong 32 màu.
//  2. Cây, bụi, hoa, cỏ, đá, gốc cây, nấm, đèn đường → vẽ lại bằng sprite atlas (theo mùa) SAU bước đổi màu.
// Không tốn thêm gì mỗi khung khi ô đã có cache. Ô mới: đổi màu từng dải 64 hàng, tối đa ~5 ms/khung (ảnh toàn cảnh lót bên dưới trong lúc chờ).
// Atlas không tải được → giữ nguyên cách vẽ cũ. Tắt thử: ?nov80a · thống kê: V80A.ms/V80A.n = ms đổi màu trung bình mỗi ô.
const V80A_MAP = /*ATLAS*/{"T":32,"ground":{"grass":[[0,0],[32,0],[64,0],[96,0]],"grassThu":[[128,0],[160,0],[192,0],[224,0]],"dirt":[[256,0],[288,0],[320,0],[352,0]],"sand":[[384,0],[416,0],[448,0],[480,0]],"stone":[[0,32],[32,32],[64,32],[96,32]],"wood":[[128,32],[160,32],[192,32],[224,32]],"snow":[[256,32],[288,32],[320,32],[352,32]],"water0":[[384,32],[416,32],[448,32],[480,32]],"water1":[[0,64],[32,64],[64,64],[96,64]],"water2":[[128,64],[160,64],[192,64],[224,64]],"water3":[[256,64],[288,64],[320,64],[352,64]]},"trans":{"grass-dirt":{"N":[0,96],"E":[32,96],"S":[64,96],"W":[96,96],"NE":[128,96],"NW":[160,96],"SE":[192,96],"SW":[224,96],"iNE":[256,96],"iNW":[288,96],"iSE":[320,96],"iSW":[352,96]},"grass-sand":{"N":[384,96],"E":[416,96],"S":[448,96],"W":[480,96],"NE":[0,128],"NW":[32,128],"SE":[64,128],"SW":[96,128],"iNE":[128,128],"iNW":[160,128],"iSE":[192,128],"iSW":[224,128]},"grass-water":{"N":[256,128],"E":[288,128],"S":[320,128],"W":[352,128],"NE":[384,128],"NW":[416,128],"SE":[448,128],"SW":[480,128],"iNE":[0,160],"iNW":[32,160],"iSE":[64,160],"iSW":[96,160]},"grass-stone":{"N":[128,160],"E":[160,160],"S":[192,160],"W":[224,160],"NE":[256,160],"NW":[288,160],"SE":[320,160],"SW":[352,160],"iNE":[384,160],"iNW":[416,160],"iSE":[448,160],"iSW":[480,160]}},"spr":{"tree_xuan_0":[0,192,48,64],"tree_xuan_1":[48,192,48,64],"pine_xuan":[96,192,40,64],"fruit_xuan":[144,192,48,64],"tree_ha_0":[192,192,48,64],"tree_ha_1":[240,192,48,64],"pine_ha":[288,192,40,64],"fruit_ha":[336,192,48,64],"tree_thu_0":[384,192,48,64],"tree_thu_1":[432,192,48,64],"pine_thu":[0,256,40,64],"fruit_thu":[48,256,48,64],"tree_dong_0":[96,256,48,64],"tree_dong_1":[144,256,48,64],"pine_dong":[192,256,40,64],"fruit_dong":[240,256,48,64],"bush_xuan":[288,256,32,32],"berry_xuan":[320,256,32,32],"tuft_xuan_0":[352,256,16,16],"tuft_xuan_1":[368,256,16,16],"tuft_xuan_2":[384,256,16,16],"bush_ha":[400,256,32,32],"berry_ha":[432,256,32,32],"tuft_ha_0":[464,256,16,16],"tuft_ha_1":[480,256,16,16],"tuft_ha_2":[496,256,16,16],"bush_thu":[0,320,32,32],"berry_thu":[32,320,32,32],"tuft_thu_0":[64,320,16,16],"tuft_thu_1":[80,320,16,16],"tuft_thu_2":[96,320,16,16],"bush_dong":[112,320,32,32],"berry_dong":[144,320,32,32],"tuft_dong_0":[176,320,16,16],"tuft_dong_1":[192,320,16,16],"tuft_dong_2":[208,320,16,16],"flower_0":[224,320,16,16],"flower_1":[240,320,16,16],"flower_2":[256,320,16,16],"flower_3":[272,320,16,16],"flower_4":[288,320,16,16],"flower_5":[304,320,16,16],"flower_6":[320,320,16,16],"flower_7":[336,320,16,16],"rock_0":[352,320,32,32],"rock_1":[384,320,32,32],"pebble_0":[416,320,16,16],"pebble_1":[432,320,16,16],"pebble_2":[448,320,16,16],"pebble_3":[464,320,16,16],"stump":[480,320,32,32],"mush_0":[0,352,16,16],"mush_1":[16,352,16,16],"mush_2":[32,352,16,16],"house_red":[48,352,98,104],"house_red_1":[160,352,98,104],"house_red_2":[272,352,98,104],"house_blue":[384,352,98,104],"house_blue_1":[0,464,98,104],"house_blue_2":[112,464,98,104],"house_green":[224,464,98,104],"house_green_1":[336,464,98,104],"house_green_2":[0,576,98,104],"house_orange":[112,576,98,104],"house_orange_1":[224,576,98,104],"house_orange_2":[336,576,98,104],"house_purple":[0,688,98,104],"house_purple_1":[112,688,98,104],"house_purple_2":[224,688,98,104],"shop_red":[336,688,98,104],"shop_blue":[0,800,98,104],"planter_xuan":[112,800,24,40],"planter_ha":[144,800,24,40],"planter_thu":[176,800,24,40],"planter_dong":[208,800,24,40],"shell_0":[240,800,16,16],"shell_1":[256,800,16,16],"reed_0":[272,800,16,24],"reed_1":[288,800,16,24],"fence_h":[304,800,32,32],"fence_post":[336,800,16,32],"bench":[352,800,48,32],"lamp":[400,800,16,56]},"RAMP":{"grass":["#2c5e3b","#3e8045","#5aa24d","#7fc25c","#b4e07a"],"grassThu":["#2c5e3b","#7d8a3a","#a8a64a","#f4c04e","#f2dfac"],"dirt":["#5a3b2e","#84553a","#b07a4c","#d3a46a"],"sand":["#b07a4c","#e6c98a","#f2dfac","#fbf1d3"],"stone":["#84553a","#b07a4c","#e6c98a","#f2dfac"],"wood":["#5a3b2e","#84553a","#b07a4c","#d3a46a"],"snow":["#9aa2b8","#c8cedd","#e4ecf4","#ffffff"],"water":["#1f4f8f","#2f74c0","#4aa3e0","#8fd3f4"]},"BASE":{"grass":2,"grassThu":2,"dirt":2,"sand":2,"stone":2,"wood":2,"snow":2,"water":2},"PAL":["#1f2433","#2c5e3b","#3e8045","#5aa24d","#7fc25c","#b4e07a","#7d8a3a","#a8a64a","#5a3b2e","#84553a","#b07a4c","#d3a46a","#e6c98a","#f2dfac","#fbf1d3","#4a5066","#6e7690","#9aa2b8","#c8cedd","#e4ecf4","#ffffff","#1f4f8f","#2f74c0","#4aa3e0","#8fd3f4","#c75b2c","#e8913a","#f4c04e","#d8483e","#ff9fc0","#8b5fc0","#6b2f4a"]}/*ATLAS*/;
const V80A = {ok:false, img:null, lut:null, near:null, tex:{}, pal:null, palU:null, rampU:null, lv:null, n:0, ms:0, hold:false, defer:false, newJob:null, jobs:new Map(), rwPool:[], spent:0, budget:3, why:''};
function v80aGetRw(S){
  if(S.rg) return S.rg;
  const W = S.W, H = S.H; let c = null;
  if(W <= 512 && H <= 512 && V80A.rwPool.length) c = V80A.rwPool.pop();
  if(!c){ c = document.createElement('canvas'); c.width = Math.max(512, W); c.height = Math.max(512, H); }
  else if(c.width < W || c.height < H){ c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); }
  const rg = c.getContext('2d', {willReadFrequently:true});
  rg.setTransform(1, 0, 0, 1, 0, 0); rg.clearRect(0, 0, W, H);
  rg.drawImage(S.g.canvas, S.px0, S.py0, W, H, 0, 0, W, H);
  S.rw = c; return (S.rg = rg);
}
function v80aDropRw(S, commit){
  if(!S || !S.rw) return;
  if(commit){ const M = S.g.getTransform(); S.g.setTransform(1, 0, 0, 1, 0, 0); S.g.clearRect(S.px0, S.py0, S.W, S.H); S.g.drawImage(S.rw, 0, 0, S.W, S.H, S.px0, S.py0, S.W, S.H); S.g.setTransform(M); }
  if(S.rw.width <= 512 && S.rw.height <= 512 && V80A.rwPool.length < 12) V80A.rwPool.push(S.rw);
  S.rw = null; S.rg = null;
}
const V80A_ROADC = ['#e6d5ab', '#efe2be', '#c3a874', '#c9c4b8', '#ece8e0', '#f4f2ec'];
// chất liệu: số lớn hơn = "nằm trên" (được viền khi giáp chất liệu nhỏ hơn)
const V80A_OTHER = 0, V80A_WATER = 1, V80A_STONE = 2, V80A_SAND = 3, V80A_DIRT = 4, V80A_SNOW = 5, V80A_GRASS = 6;
// [vùng chết, bước] theo độ sáng 0–255: lệch ít hơn vùng chết → coi là nền chính (cùng hoa văn); hơn → lùi/tiến bậc trong dải
const V80A_DZ = [0, [90, 40], [24, 26], [60, 30], [24, 26], [18, 16], [48, 30]];

function v80aHex(h){ return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function v80aClass(r, g, b){
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = .299*r + .587*g + .114*b, s = mx ? (mx - mn)/mx : 0;
  let h = 0; if(mx !== mn){ const d = mx - mn; h = mx === r ? ((g - b)/d + 6) % 6 : mx === g ? (b - r)/d + 2 : (r - g)/d + 4; h *= 60; }
  if(s < .16){ if(l > 196) return r > b + 8 ? V80A_SAND : V80A_SNOW; if(l > 72) return V80A_STONE; return V80A_OTHER; }
  if(h >= 168 && h < 250 && b > 80 && s > .22) return V80A_WATER;
  if(h >= 56 && h < 165 && s > .2 && l > 55) return V80A_GRASS;
  if(h >= 18 && h < 56 && s < .62){ if(l > 176) return V80A_SAND; if(l > 64) return V80A_DIRT; }
  return V80A_OTHER;
}
function v80aBuildLut(){
  const P = V80A_MAP.PAL.map(v80aHex), lut = new Uint16Array(32768), near = new Uint8Array(32768);
  for(let k = 0; k < 32768; k++){ const r = ((k >> 10) & 31)*8 + 4, g = ((k >> 5) & 31)*8 + 4, b = (k & 31)*8 + 4;
    const l = Math.round(.299*r + .587*g + .114*b); lut[k] = (v80aClass(r, g, b) << 8) | Math.min(255, l);
    let bi = 0, bd = 1e9; for(let i = 0; i < P.length; i++){ const dr = r - P[i][0], dg = g - P[i][1], db = b - P[i][2], d = dr*dr*3 + dg*dg*4 + db*db*2; if(d < bd){ bd = d; bi = i; } } near[k] = bi; }
  const pk = c => (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
  // v81: đường chính của đảo (màu v46) → đá lát; đường vàng đậm trong khu → đất (lấy độ sáng chuẩn để ra đúng ô atlas)
  const key = h => { const c = v80aHex(h); return ((c[0] >> 3) << 10) | ((c[1] >> 3) << 5) | (c[2] >> 3); };
  V80A_ROADC.forEach(h => { lut[key(h)] = (V80A_STONE << 8) | 160; });
  for(let k = 0; k < 32768; k++){ const r = ((k >> 10) & 31)*8 + 4, g = ((k >> 5) & 31)*8 + 4, b = (k & 31)*8 + 4, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sv = mx ? (mx - mn)/mx : 0;
    if(r >= g && g > b && sv >= .55 && sv <= .72 && mx > 236){ const h = 60*(g - b)/(mx - mn); if(h >= 26 && h < 35) lut[k] = (V80A_DIRT << 8) | 128; } }   // chỉ màu đường đất trang trại (~#ffad5c), không đụng vàng tươi #ffd23f/#e8b04a/#d4a52c
  const pk0 = new Uint8Array(32768); P.forEach((c, i) => { pk0[((c[0] >> 3) << 10) | ((c[1] >> 3) << 5) | (c[2] >> 3)] = i + 1; }); V80A.palK = pk0;
  V80A.lut = lut; V80A.near = near; V80A.pal = P; V80A.palU = Uint32Array.from(P.map(pk)); V80A.rampU = {};
  Object.keys(V80A_MAP.RAMP).forEach(m => V80A.rampU[m] = Uint32Array.from(V80A_MAP.RAMP[m].map(v80aHex).map(pk)));
}
// hoa văn ô nền: mảng 32×32 "lệch bậc so với màu nền chính" lấy từ atlas
function v80aBuildTex(){
  const A = V80A_MAP, c = document.createElement('canvas'); c.width = V80A.img.width; c.height = V80A.img.height;
  const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(V80A.img, 0, 0); const D = g.getImageData(0, 0, c.width, c.height).data;
  const grp = {grass:'grass', grassThu:'grassThu', dirt:'dirt', sand:'sand', stone:'stone', snow:'snow', water0:'water'};
  Object.keys(grp).forEach(name => { const ramp = A.RAMP[grp[name]].map(h => h.toLowerCase()), base = A.BASE[grp[name]];
    V80A.tex[name] = A.ground[name].map(([x0, y0]) => { const t = new Int8Array(1024);
      for(let y = 0; y < 32; y++) for(let x = 0; x < 32; x++){ const o = ((y0 + y)*c.width + x0 + x)*4, hx = '#' + [D[o], D[o + 1], D[o + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
        const k = ramp.indexOf(hx); t[y*32 + x] = k < 0 ? 0 : k - base; }
      return t; }); });
  v80aBuildProf(D, c.width);
  c.width = c.height = 1;
}
// độ rủ (0–3px) của mép cỏ theo từng cột, đọc từ ô chuyển tiếp "N" của atlas (cỏ↔đất/cát/nước/đá)
function v80aBuildProf(D, cw){
  const gr = V80A_MAP.RAMP.grass.map(h => h.toLowerCase()), P = [];
  [[V80A_DIRT, 'grass-dirt'], [V80A_SAND, 'grass-sand'], [V80A_WATER, 'grass-water'], [V80A_STONE, 'grass-stone']].forEach(([m, k]) => {
    const t = V80A_MAP.trans && V80A_MAP.trans[k] && V80A_MAP.trans[k].N; if(!t) return; const a = new Uint8Array(32);
    for(let x = 0; x < 32; x++){ let n = 0; for(let y = 0; y < 32; y++){ const o = ((t[1] + y)*cw + t[0] + x)*4, hx = '#' + [D[o], D[o + 1], D[o + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); if(gr.indexOf(hx) < 0) break; n++; }
      a[x] = Math.max(0, Math.min(3, n - 10)); }
    P[m] = a; });
  V80A.prof = P;
}
function v80aRampOf(m){ const thu = season === 'thu';
  return m === V80A_GRASS ? (thu ? 'grassThu' : 'grass') : m === V80A_WATER ? 'water' : m === V80A_STONE ? 'stone' : m === V80A_SAND ? 'sand' : m === V80A_DIRT ? 'dirt' : 'snow'; }
function v80aTexOf(m){ const r = v80aRampOf(m); return r === 'water' ? 'water0' : r; }

// ---------- 1. đổi màu một vùng đã vẽ trong ô nền (chuẩn bị 1 lần + xử lý từng dải hàng) ----------
// Chuẩn bị: độ sáng nền chính mỗi chất liệu lấy từ ảnh thu nhỏ 64×64 của cả vùng (rẻ) → mọi dải dùng chung → không lộ vết dải.
function v80aPrep(g, x0, y0, w, h, lod){
  const M = g.getTransform(), a = M.a; if(!(a > 0) || M.b || M.c || Math.abs(M.d - a) > 1e-6) return null;
  const cv = g.canvas, px0 = Math.max(0, Math.floor(a*x0 + M.e)), py0 = Math.max(0, Math.floor(a*y0 + M.f));
  const px1 = Math.min(cv.width, Math.ceil(a*(x0 + w) + M.e)), py1 = Math.min(cv.height, Math.ceil(a*(y0 + h) + M.f)), W = px1 - px0, H = py1 - py0;
  if(W < 2 || H < 2) return null;
  const S = {g, M:[M.a, M.b, M.c, M.d, M.e, M.f], a, inv:1/a, px0, py0, W, H, y:0, x0, y0, w, h, lod, mode:new Int32Array(7), ramps:[], texs:[], bases:[], ns:[], dz0:new Int32Array(7), dz1:new Float32Array(7),
    texOn:a >= .4, dong:season === 'dong', se:season, WZ:v80aWaterZones(x0, y0, w, h), pr:null, colW:new Int32Array(W), colC:new Int32Array(W)};
  const ref = v80aRefs();
  for(let m = 1; m < 7; m++){
    S.mode[m] = ref[m]; const r = v80aRampOf(m); S.ramps[m] = V80A.rampU[r]; S.ns[m] = S.ramps[m].length; S.bases[m] = V80A_MAP.BASE[r]; S.texs[m] = V80A.tex[v80aTexOf(m)]; S.dz0[m] = V80A_DZ[m][0]; S.dz1[m] = 1/V80A_DZ[m][1]; }
  S.extra = []; S.colX = new Int32Array(W);
  const prot = V80A.prot; if(prot && prot.x1 > x0 && prot.x0 < x0 + w && prot.y1 > y0 && prot.y0 < y0 + h) S.pr = prot;   // cổng trường có chữ: giữ nguyên
  for(let x = 0; x < W; x++){ const wx = Math.floor((px0 + x + .5 - M.e)*S.inv); S.colW[x] = wx & 31; S.colC[x] = wx >> 5; S.colX[x] = wx; }
  return S;
}
// độ sáng "nền chuẩn" mỗi chất liệu: CỐ ĐỊNH cho cả đảo theo màu mùa (không tính riêng từng ô → không lộ vệt lưới giữa các ô)
function v80aRefs(){ const se = S(), key = season; if(V80A.refK === key) return V80A.ref;
  const L = h => { const c = v80aHex(h); return Math.round(.299*c[0] + .587*c[1] + .114*c[2]); };
  V80A.ref = [0, L(se.sea), 160, L(se.sand), 128, 214, L(se.grass)]; V80A.refK = key; return V80A.ref; }
// xử lý hàng [S.y, S.y + rows): đọc thêm 1 hàng trên/dưới để vẽ viền đúng ở mép dải
function v80aStrip(S, rows){
  const t0 = performance.now(), W = S.W, y0 = S.y, y1 = Math.min(S.H, y0 + rows), ra = Math.max(0, y0 - 12), rb = Math.min(S.H, y1 + 12), RH = rb - ra, N = W*RH;
  const rg = v80aGetRw(S), im = rg.getImageData(0, ra, W, RH), u = new Uint32Array(im.data.buffer);
  if(!V80A.lv || V80A.lv.length < N) V80A.lv = new Uint16Array(Math.max(N, 512*72));
  const lv = V80A.lv, lut = V80A.lut; for(let i = 0; i < N; i++){ const p = u[i]; lv[i] = lut[((p & 0xf8) << 7) | ((p >> 6) & 0x3e0) | ((p >> 19) & 31)]; }
  let lvx = lv; if(S.a >= .4 && S.WZ){   // chỉ uốn ở ô có nước (biển, hồ); đường mòn hẹp giữa đảo giữ nguyên
    if(!V80A.lw || V80A.lw.length < N) V80A.lw = new Uint16Array(V80A.lv.length); v80aWarp(S, lv, V80A.lw, ra, RH); lvx = V80A.lw; }
  const {mode, ramps, texs, bases, ns, dz0, dz1, texOn, dong, WZ, pr, colW, colC, inv} = S, PU = V80A.palU, near = V80A.near, e = S.M[4], f = S.M[5], px0 = S.px0, py0 = S.py0;
  const PR = V80A.prof, G = V80A_GRASS, edgeOn = S.a >= .4, palK = V80A.palK;
  for(let y = y0 - ra; y < y1 - ra; y++){
    const wy = Math.floor((py0 + ra + y + .5 - f)*inv), ty = (wy & 31)*32, cyh = ((wy >> 5)*19349663) | 0, row = y*W, top = y > 0, bot = y < RH - 1;
    const pRow = pr && wy >= pr.y0 && wy < pr.y1;
    for(let x = 0; x < W; x++){ const i = row + x, p = u[i]; if(p < 0x01000000) continue; const L = lvx[i]; let m = L >> 8;
      { const pi = palK[((p & 0xf8) << 7) | ((p >> 6) & 0x3e0) | ((p >> 19) & 31)]; if(pi && PU[pi - 1] === (p | 0xff000000) >>> 0 ) continue; }   // đã đúng bảng màu (sprite atlas) → giữ
      if(pRow){ const wx = (px0 + x + .5 - e)*inv; if(wx >= pr.x0 && wx < pr.x1) continue; }
      // nước chỉ có ở biển + khu có hồ; tuyết chỉ mùa đông → chỗ khác (mái xanh, tường trắng…) chỉ lấy màu gần nhất, không hoa văn
      // nét đen mảnh vẽ tay nằm giữa cỏ (cỏ cũ, ranh giới 1px) → cỏ
      if(m === 0 && (L & 255) < 90 && edgeOn){ const ng = (x > 0 && (lvx[i - 1] >> 8) === G) + (x < W - 1 && (lvx[i + 1] >> 8) === G) + (top && (lvx[i - W] >> 8) === G) + (bot && (lvx[i + W] >> 8) === G);
        if(ng >= 2) m = G; }   // nét đen vẽ tay / ranh giới 1px giữa cỏ → cụm cỏ sẫm cùng tông
      if(m === 0 || (m === V80A_SNOW && !dong) || (m === V80A_WATER && WZ !== true && !(WZ && v80aInWater(WZ, (px0 + x + .5 - e)*inv, wy)))){
        u[i] = PU[near[((p & 0xf8) << 7) | ((p >> 6) & 0x3e0) | ((p >> 19) & 31)]]; continue; }
      let dl = m === (L >> 8) ? (L & 255) - mode[m] : 0, sh = 0;
      // bờ nước: bọt trắng đứt quãng sát bờ + dải nước nông sáng hơn (2–4px)
      if(m === V80A_WATER && edgeOn){ let dd = 0; for(let d = 1; d <= 4 && !dd; d++){ if((y - d >= 0 && (lvx[i - d*W] >> 8) > m) || (x - d >= 0 && (lvx[i - d] >> 8) > m) || (x + d < W && (lvx[i + d] >> 8) > m)) dd = d; }
        if(dd === 1 && ((colC[x]*7 + wy*3 + (colW[x] >> 2)) % 5) > 1){ u[i] = ramps[m][3]; continue; }
        if(dd){ sh = 1; dl = 0; } }
      // cát ướt: dải 1–3px sát mép nước tối hơn một bậc
      if(m === V80A_SAND && edgeOn){ for(let d = 1; d <= 3; d++){ if((bot && y + d < RH && (lvx[i + d*W] >> 8) === V80A_WATER) || (x - d >= 0 && (lvx[i - d] >> 8) === V80A_WATER) || (x + d < W && (lvx[i + d] >> 8) === V80A_WATER)){ sh = -1; dl = 0; break; } }
        // đồ bờ biển: mỗi ô thế giới 72×72 có thể có 1 món, đặt đúng chỗ cát gần nước (vỏ sò, sao biển, đá, sỏi)
        if(sh && S.a >= .9 && x > 10 && x < W - 10){ const wx = S.colX[x]; if((wx & 7) === 0 && (wy & 3) === 0){ const hh = (((wx >> 3)*73856093) ^ ((wy >> 2)*19349663)) >>> 0;
          if(hh % 6 === 0){ const q = (hh >> 12) % 7; S.extra.push([wy - 6, wx + ((hh >> 4) % 2 ? -14 : 14), q < 3 ? 'shell_' + (q % 2) : q < 5 ? 'pebble_' + (hh % 4) : 'rock_1', q >= 5 ? 12 : 0]); } } } }
      if(edgeOn){
        const mu = top ? lvx[i - W] >> 8 : m, md = bot ? lvx[i + W] >> 8 : m;
        // ô chuyển tiếp (atlas): mép cỏ phía trên rủ xuống đất/cát/nước/đá theo đường lượn của ô chuyển tiếp "N"
        if(m !== G && PR[m]){ const dep = PR[m][colW[x]]; let k = 0;
          for(let d = 1; d <= 4 && y - d >= 0; d++){ const q = lvx[i - d*W] >> 8; if(q === G){ k = d; break; } if(q !== m) break; }
          if(k){ if(k < dep){ m = G; dl = 0; } else if(k === dep){ u[i] = ramps[G][0]; continue; } else if(k === dep + 1) sh = -1; } }
        if(m === G && L >> 8 === G){
          if(md !== G && md < G && PR[md] && PR[md][colW[x]] > 0){ /* mép cỏ còn rủ tiếp xuống dưới → tô cỏ */ }
          else if((x > 0 && (lvx[i - 1] >> 8) < m) || (x < W - 1 && (lvx[i + 1] >> 8) < m) || md < m){ u[i] = ramps[m][0]; continue; }
          else if(mu < m){ u[i] = ramps[m][3]; continue; }   // mép trên của cỏ: sáng (nắng trên-trái)
          if(md === V80A_SAND && S.a >= .9 && x > 10 && x < W - 10 && ((S.colX[x] % 40) + 40) % 40 === 20){ const wx = S.colX[x], cx = Math.floor(wx/40), hh = ((cx*83492791) ^ (wy*2654435761)) >>> 0; if(hh % 9 === 0) S.extra.push([wy + 2, wx, 'reed_' + (hh % 2), 0]); }   // cỏ lau ở mép bãi cát
        } else if(m !== G){
          if((x > 0 && (lvx[i - 1] >> 8) < m) || (x < W - 1 && (lvx[i + 1] >> 8) < m) || mu < m || md < m){ u[i] = ramps[m][0]; continue; }
          if(!sh && mu > m) sh = -1;   // bóng đổ xuống dưới chất liệu cao hơn
        }
      }
      const z = dz0[m]; let k = bases[m] + sh;
      if(dl > z || dl < -z){ const q = Math.round(dl*dz1[m]); k += q < -3 ? -3 : q > 2 ? 2 : q; }
      if(texOn) k += texs[m][((colC[x]*73856093) ^ cyh) & 3][ty + colW[x]];
      const n = ns[m]; k = k < 1 ? (dl < -z*2 ? 0 : 1) : k > n - 1 ? n - 1 : k; u[i] = ramps[m][k]; }
  }
  // ghi lại đúng các hàng của dải (không ghi đè hàng đệm)
  rg.putImageData(im, 0, ra, 0, y0 - ra, W, y1 - y0);
  S.y = y1; V80A.ms += performance.now() - t0; return S.y >= S.H;
}
function v80aRemap(g, x0, y0, w, h, lod){ const S = v80aPrep(g, x0, y0, w, h, lod); if(!S) return; try { while(!v80aStrip(S, 128)); V80A.n++; v80aDropRw(S, true); } finally { v80aDropRw(S, false); } }

// ---------- v81: ranh giới cỏ/cát/nước lượn tự nhiên (uốn nền) ----------
// Mép thẳng như kẻ thước (bờ biển, bãi cát, mép cỏ) → mỗi điểm cỏ/cát/nước lấy chất liệu ở vị trí lệch theo sóng nhiễu của toạ độ thế giới
// (lệch ngang theo y, lệch dọc theo x). Chỉ đổi giữa 3 chất liệu này với nhau — đường, khu, toà nhà giữ nguyên.
const V80A_WX = 30, V80A_WY = 10;
function v80aWarpX(wy){ return Math.round(Math.sin(wy*.013 + 1.7)*V80A_WX*.35 + Math.sin(wy*.047 + .3)*V80A_WX*.4 + Math.sin(wy*.13 + 2.1)*V80A_WX*.25); }
function v80aWarpY(wx){ return Math.round(Math.sin(wx*.029 + .9)*V80A_WY*.55 + Math.sin(wx*.077 + 2.6)*V80A_WY*.3 + Math.sin(wx*.21 + 1.2)*V80A_WY*.15); }
function v80aWarp(S, lv, lw, ra, RH){
  const W = S.W, inv = S.inv, e = S.M[4], f = S.M[5], ref = v80aRefs(), G = V80A_GRASS, SA = V80A_SAND, WA = V80A_WATER, sc = S.a;
  const dxR = new Int32Array(RH), dyC = new Int32Array(W);
  // độ uốn giảm dần về 0 ở mép ô (64px cuối) → hai ô cạnh nhau gặp nhau đúng chỗ, không gãy ở ranh giới ô
  const fade = (p, n) => Math.max(0, Math.min(1, Math.min(p, n - 1 - p)/64));
  for(let y = 0; y < RH; y++) dxR[y] = Math.round(v80aWarpX(Math.floor((S.py0 + ra + y + .5 - f)*inv))*sc*fade(ra + y, S.H));
  for(let x = 0; x < W; x++) dyC[x] = Math.round(v80aWarpY(Math.floor((S.px0 + x + .5 - e)*inv))*sc*fade(x, W));
  for(let y = 0; y < RH; y++){ const row = y*W;
    for(let x = 0; x < W; x++){ const i = row + x, L = lv[i], m = L >> 8; lw[i] = L; if(m !== G && m !== SA && m !== WA) continue;
      const sx = x + dxR[y], sy = y + dyC[x]; if(sx < 0 || sx >= W || sy < 0 || sy >= RH) continue;
      const mj = lv[sy*W + sx] >> 8; if(mj !== m && (mj === G || mj === SA || mj === WA)) lw[i] = (mj << 8) | ref[mj]; } }
}

// vùng có nước thật (giống mặt nạ nước của v78w): biển quanh đảo + các khu có hồ/ao/bể. true = cả vùng là biển · null = không có nước
const V80A_WATERZ = ['harbor', 'pond', 'lake', 'lotus', 'pool', 'zen', 'botanic', 'garden', 'picnic'];
function v80aWaterZones(x0, y0, w, h){
  const L = V46L, R = L.ISLAND - 60, cx = L.CX, cy = L.CY, nx = Math.max(x0, Math.min(cx, x0 + w)), ny = Math.max(y0, Math.min(cy, y0 + h));
  const far = Math.max(Math.hypot(x0 - cx, y0 - cy), Math.hypot(x0 + w - cx, y0 - cy), Math.hypot(x0 - cx, y0 + h - cy), Math.hypot(x0 + w - cx, y0 + h - cy));
  if(Math.hypot(nx - cx, ny - cy) > R) return true;
  const out = {sea:far > R, R2:R*R, cx, cy, r:[]};
  V80A_WATERZ.forEach(id => { const z = V46.ZI && V46.ZI[id]; if(!z) return; const n = z.n; if(n.x1 + 20 < x0 || n.x0 - 20 > x0 + w || n.y1 + 20 < y0 || n.y0 - 20 > y0 + h) return; out.r.push([n.x0 - 20, n.y0 - 20, n.x1 + 20, n.y1 + 20]); });
  return out.sea || out.r.length ? out : null;
}
function v80aInWater(Z, x, y){ if(Z.sea && (x - Z.cx)**2 + (y - Z.cy)**2 > Z.R2) return true; for(const r of Z.r) if(x >= r[0] && x < r[2] && y >= r[1] && y < r[3]) return true; return false; }

// ---------- 2. đồ vật từ atlas ----------
const V80A_ANCHOR = {shell:3, reed:2, planter:2, house:1, shop:1, tree:3, pine:3, fruit:3, bush:3, berry:3, flower:2, tuft:2, rock:3, pebble:3, stump:7, mush:2, lamp:2, fence:4, bench:3};
function v80aSpr(g, name, x, y){ const r = V80A_MAP.spr[name]; if(!r) return; const t = name.split('_')[0], ay = r[3] - (V80A_ANCHOR[t] || 2);
  g.drawImage(V80A.img, r[0], r[1], r[2], r[3], Math.round(x - r[2]/2), Math.round(y - ay), r[2], r[3]); }
function v80aShadow(g, x, y, rw){ g.beginPath(); g.ellipse(x, y, rw, rw*.32, 0, 0, Math.PI*2); g.fill(); }
// món vẽ lại: [y, x, tên sprite, bóng]. held = món gốc của v46 đã giấu, ks = loại gốc của chúng
function v80aItems(held, ks, x0, y0, w, h, lod, se){
  const out = [], x1 = x0 + w, y1 = y0 + h, inR = t => t.x > x0 - 60 && t.x < x1 + 60 && t.y > y0 - 10 && t.y < y1 + 80;
  for(let n = 0; n < held.length; n++){ const t = held[n], k = ks[n]; if(!inR(t)) continue;
    if(k === 0) out.push([t.y, t.x, 'tree_' + se + '_' + ((t.s || 1) > 1.05 ? 1 : 0), 20]);
    else if(k === 1) out.push([t.y, t.x, 'pine_' + se, 15]);
    else if(k === 2) out.push([t.y, t.x, 'bush_' + se, 14]);
    else if(lod === 0 && k === 3){ if(se !== 'dong') out.push([t.y, t.x, 'flower_' + (se === 'thu' ? 6 + Math.floor(t.c*2) : Math.floor(t.c*6)), 0]); else out.push([t.y, t.x, 'tuft_dong_' + Math.floor(t.c*3), 0]); }
    else if(lod === 0 && k === 4) out.push([t.y, t.x, 'tuft_' + se + '_' + Math.floor(t.c*3), 0]);
    else if(k === 8 && lod < 2) out.push([t.y + 1, t.x, 'lamp', 6]); }
  const L = typeof V78WD === 'object' && V78WD.list;
  if(L && lod < 2) for(const t of L){ if(!inR(t)) continue; const v = t.v || 0;
    if(t.k === 'fruit') out.push([t.y, t.x, 'fruit_' + se, 22]);
    else if(t.k === 'berry') out.push([t.y, t.x, 'berry_' + se, 14]);
    else if(t.k === 'rocks') out.push([t.y, t.x, 'rock_' + (v % 2), 14]);
    else if(t.k === 'stump') out.push([t.y, t.x, 'stump', 12]);
    else if(lod === 0 && t.k === 'tuft') out.push([t.y, t.x, 'tuft_' + se + '_' + (v % 3), 0]);
    else if(lod === 0 && t.k === 'flower' && se !== 'dong') out.push([t.y, t.x, 'flower_' + (se === 'thu' ? 6 + (v % 2) : v % 6), 0]);
    else if(lod === 0 && t.k === 'pebble') out.push([t.y, t.x, 'pebble_' + (v % 4), 0]);
    else if(lod === 0 && t.k === 'mush' && se !== 'dong') out.push([t.y, t.x, 'mush_' + (v % 3), 0]); }
  return out.sort((p, q) => p[0] - q[0]);
}
function v80aProps(g, it){
  if(!it || !it.length) return; const ys = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  g.fillStyle = 'rgba(31,36,51,.2)'; for(const p of it) if(p[3]) v80aShadow(g, p[1], p[0] + 1, p[3]);
  for(const p of it) v80aSpr(g, p[2], p[1], p[0]);
  g.imageSmoothingEnabled = ys;
}

// ---------- bọc v46Paint (lớp ngoài cùng) ----------
// Gọi từ ô nền đảo (V80A.defer): chỉ chuẩn bị việc, phần đổi màu + đồ vật chạy dần trong v80aRun. Gọi chỗ khác (ảnh toàn cảnh, v60t): làm ngay.
function v80aPaintWrap(p0){
  return function(g, x0, y0, w, h, lod){
    if(!V80A.ok) return p0.apply(this, arguments);
    // tạm "giấu" cây/hoa/đèn gốc trong vùng (k → k+100: v46Paint bỏ qua), vẽ lại bằng sprite sau khi đổi màu
    const D = (typeof V46T === 'object' && V46T.deco) || [], held = [], ks = [];
    for(const t of D){ if((t.k <= 4 || t.k === 8) && t.x > x0 - 60 && t.x < x0 + w + 60 && t.y > y0 - 10 && t.y < y0 + h + 80){ held.push(t); ks.push(t.k); t.k += 100; } }
    V80A.hold = true;
    try { p0.apply(this, arguments); }
    finally { V80A.hold = false; for(let n = 0; n < held.length; n++) held[n].k = ks[n]; }
    let S = null, it = null;
    try { S = v80aPrep(g, x0, y0, w, h, lod); it = v80aItems(held, ks, x0, y0, w, h, lod, season); } catch(e){ if(!V80A.warned){ V80A.warned = 1; console.warn('v80a prep', e); } }
    if(V80A.defer && S){ S.it = it; V80A.newJob = S; return; }
    try { if(S){ while(!v80aStrip(S, 128)); V80A.n++; v80aDropRw(S, true); } } catch(e){ v80aDropRw(S, false); if(!V80A.warned2){ V80A.warned2 = 1; console.warn('v80a remap', e); } }
    try { v80aProps(g, S ? it.concat(S.extra).sort((p, q) => p[0] - q[0]) : it); } catch(e){}
  };
}
// chạy tiếp một ô đang đổi màu, trong ngân sách thời gian của khung (ít nhất 1 dải để chắc chắn tiến lên)
function v80aRun(J){
  try {
    while(!J.done && V80A.spent < V80A.budget){ const t = performance.now();
      if(v80aStrip(J, 64)) v80aFinish(J);
      V80A.spent += performance.now() - t; }
  } catch(e){ J.done = true; if(!V80A.warned3){ V80A.warned3 = 1; console.warn('v80a run', e); } }
}
// mọi chỗ xoá cache ô nền (đổi mùa, nạp ảnh, dựng lại đường…) cũng bỏ các ô đang làm dở
function v80aHookMaps(){ [V46T.L0, V46T.L1].forEach(m => { if(!m || m._v80a) return; m._v80a = 1; m.clear = function(){ for(const J of V80A.jobs.values()) v80aDropRw(J, false); V80A.jobs.clear(); return Map.prototype.clear.call(this); }; }); }
function v80aTileWrap(t0){
  return function(lod, i, j){
    if(!V80A.ok) return t0.apply(this, arguments);
    v80aHookMaps(); const key = lod + '|' + i + ',' + j, M = lod ? V46T.L1 : V46T.L0;
    let J = V80A.jobs.get(key);
    if(J && (J.map !== M || J.se !== season)){ v80aDropRw(J, false); V80A.jobs.delete(key); J = null; }
    if(J){ v80aRun(J); if(!J.done) return null; V80A.jobs.delete(key); M.set(i + ',' + j, J.c); return J.c; }
    V80A.defer = true; V80A.newJob = null; let c;
    try { c = t0.apply(this, arguments); } finally { V80A.defer = false; }
    const N = V80A.newJob; V80A.newJob = null; if(!c || !N || N.g.canvas !== c) return c;   // ô có sẵn trong cache
    N.c = c; N.map = M; N.ij = i + ',' + j; N.se = season; M.delete(i + ',' + j); v80aRun(N);
    if(N.done){ M.set(i + ',' + j, c); return c; }
    V80A.jobs.set(key, N); while(V80A.jobs.size > 10){ const fk = V80A.jobs.keys().next().value; v80aDropRw(V80A.jobs.get(fk), false); V80A.jobs.delete(fk); }
    return null;
  };
}
// chạy dần các ô đang chờ lúc trình duyệt rảnh (ngoài khung hình) → ô thường đã xong trước khi lọt vào màn hình
function v80aIdle(dl){
  try {
    if(V80A.ok && V80A.jobs.size){ for(const [key, J] of V80A.jobs){ const M = J.lod ? V46T.L1 : V46T.L0;
        if(J.map !== M || J.se !== season){ v80aDropRw(J, false); V80A.jobs.delete(key); continue; }
        while(!J.done && dl.timeRemaining() > 3){ if(v80aStrip(J, 64)) v80aFinish(J); }
        if(J.done){ V80A.jobs.delete(key); M.set(J.ij, J.c); }
        if(dl.timeRemaining() <= 3) break; } }
  } catch(e){ console.warn('v80a idle', e); }
  v80aIdleArm();
}
function v80aIdleArm(){ if(typeof requestIdleCallback === 'function') requestIdleCallback(v80aIdle, {timeout:400}); else setTimeout(() => v80aIdle({timeRemaining:() => 6}), 60); }
function v80aFinish(J){ v80aDropRw(J, true); const M = J.g.getTransform(); J.g.setTransform(J.M[0], J.M[1], J.M[2], J.M[3], J.M[4], J.M[5]); v80aProps(J.g, (J.it || []).concat(J.extra).sort((p, q) => p[0] - q[0])); J.g.setTransform(M); J.done = true; V80A.n++; }
// cây cũ trong các khu (drawTree / drawPine của map.js, ảnh CC0 của v64s/v65c) → cây atlas cùng nét
function v80aTreeHook(){
  if(typeof drawTree === 'function'){ const t0 = drawTree; drawTree = function(t, i){ if(!V80A.ok) return t0.apply(this, arguments);
    try { ctx.fillStyle = 'rgba(31,36,51,.2)'; v80aShadow(ctx, t[0], t[1] + 1, 20); const ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; v80aSpr(ctx, 'tree_' + season + '_' + ((i || 0) % 2), t[0], t[1]); ctx.imageSmoothingEnabled = ys; } catch(e){ return t0.apply(this, arguments); } }; }
  if(typeof drawPine === 'function'){ const p0 = drawPine; drawPine = function(x, y, i){ if(!V80A.ok) return p0.apply(this, arguments);
    try { ctx.fillStyle = 'rgba(31,36,51,.2)'; v80aShadow(ctx, x, y + 1, 15); const ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; v80aSpr(ctx, 'pine_' + season, x, y); ctx.imageSmoothingEnabled = ys; } catch(e){ return p0.apply(this, arguments); } }; }
}
// toà nhà / đồ vật trong cache khu: mọi màu tô (fillStyle/strokeStyle) đổi về màu gần nhất trong 32 màu lúc vẽ — không tốn đọc điểm ảnh
const V80A_CM = new Map();
function v80aPalColor(v){
  if(typeof v !== 'string' || !V80A.ok) return v; let r = V80A_CM.get(v); if(r !== undefined) return r;
  const g = V80A.cg || (V80A.cg = document.createElement('canvas').getContext('2d')); g.fillStyle = '#000'; g.fillStyle = v; const n = g.fillStyle; let c, a = 1;
  if(n[0] === '#') c = v80aHex(n); else { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(n); if(!m){ V80A_CM.set(v, v); return v; } c = [+m[1], +m[2], +m[3]]; a = m[4] == null ? 1 : +m[4]; }
  if(a < .99){ V80A_CM.set(v, v); return v; }   // lớp phủ trong suốt (bóng, ánh sáng): giữ nguyên
  const k = ((c[0] >> 3) << 10) | ((c[1] >> 3) << 5) | (c[2] >> 3), q = V80A.pal[V80A.near[k]];
  r = '#' + q.map(x => x.toString(16).padStart(2, '0')).join(''); if(V80A_CM.size > 4000) V80A_CM.clear(); V80A_CM.set(v, r); return r;
}
function v80aPalCtx(g){
  if(!g || g._v80a) return; g._v80a = 1; const P = CanvasRenderingContext2D.prototype;
  ['fillStyle', 'strokeStyle'].forEach(k => { const d = Object.getOwnPropertyDescriptor(P, k); if(!d) return;
    Object.defineProperty(g, k, {configurable:true, get(){ return d.get.call(this); }, set(v){ d.set.call(this, v80aPalColor(v)); }}); });
}
function v80aZoneHook(){
  if(typeof v46ZoneCache !== 'function') return; const z0 = v46ZoneCache;
  v46ZoneCache = function(z, force){ if(!V80A.ok || !z) return z0.apply(this, arguments); let c = V46ZC[z.id];
    if(!c){ const e = z.e; c = V46ZC[z.id] = {cv:document.createElement('canvas'), t:0}; c.cv.width = Math.ceil(e.x1 - e.x0); c.cv.height = Math.ceil(e.y1 - e.y0); force = true; }
    v80aPalCtx(c.cv.getContext('2d')); return z0.call(this, z, force); };
}
function v80aRebake(){
  try { V80A.jobs.clear(); V46T.L0.clear(); V46T.L1.clear(); V46T.ov = null; } catch(e){}
  try { if(typeof V60T_M === 'object'){ V60T_M.T.clear(); V60T_M.ngDirty = true; } } catch(e){}
}
function v80aReady(){
  try { v80aBuildLut(); v80aBuildTex(); } catch(e){ V80A.why = 'atlas lỗi'; console.warn('v80a', e); return; }
  try { const G = v46Gate(); V80A.prot = {x0:G[0] - 106, y0:G[1] - 98, x1:G[0] + 106, y1:G[1] - 64}; } catch(e){}
  V80A.ok = true; v80aRebake();
  try { for(const k in V46ZC) delete V46ZC[k]; } catch(e){}   // dựng lại cache khu với 32 màu
  // ảnh đệm của các lớp cũ vẽ trước khi atlas tải xong → dựng lại (v64s, v65d, v65e)
  try { if(typeof V64S === 'object') V64S.spr = {}; } catch(e){}
  try { if(typeof V65D === 'object'){ V65D.spr = {}; V65D.gen = (V65D.gen || 0) + 1; } } catch(e){}
  try { if(typeof v65eFlush === 'function') v65eFlush(); } catch(e){}
}
function v80aInit(){
  if(typeof v46Paint !== 'function' || typeof v46Tile !== 'function' || typeof V46T !== 'object' || /[?&]nov80a/.test(location.search) || !V80A_MAP.spr) return;
  v46Paint = v80aPaintWrap(v46Paint); v46Tile = v80aTileWrap(v46Tile);
  // ngân sách đổi màu mỗi khung: đặt lại mỗi lần vẽ mặt đất
  if(typeof v46DrawGround === 'function'){ const dg0 = v46DrawGround; v46DrawGround = function(){ V80A.spent = 0; return dg0.apply(this, arguments); }; }
  // đồ trang trí v78w-deco: món dùng ảnh CC0 → vẽ bằng sprite atlas (lều trại tự vẽ giữ nguyên, được đổi màu chung)
  v80aTreeHook(); v80aZoneHook(); v80aIdleArm();
  if(typeof v78wdItem === 'function'){ const it0 = v78wdItem; v78wdItem = function(g, t){ if(V80A.hold && t.k !== 'camp') return; return it0.apply(this, arguments); }; }
  const im = new Image(); im.onload = () => { V80A.img = im; v80aReady(); }; im.onerror = () => { V80A.why = 'không tải được atlas'; };
  im.src = 'assets/art-v80/atlas.png';
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname === '127.0.0.2') window.__v80a = V80A;
}
