// ================= v81c · NHÂN VẬT VẼ LẠI THEO NÉT v80 (4 hướng · ghép bộ phận · biểu cảm) =================
// Spec: docs/v81c-nhan-vat.md. Ảnh: assets/art-v81c/atlas.png sinh bằng tools/art/v81c-gen.js (32 màu v80, viền cùng tông, nắng trên-trái).
// - Thay ĐÚNG hàm v66cSprite: v66c vẫn đặt vị trí/bơi/nằm; v75w (đũa), v79k (nhảy) vẫn bọc ngoài drawBody như cũ.
//   v66cExtras (mũ, đồ cầm tay) + drawStyle (trang phục tủ đồ) vẽ đè, lệch theo nhịp thở/bước của v81c. Tóc tủ đồ do v81c vẽ (4 hướng).
// - Mỗi nhân vật: ghép 1 tấm 1:1 từ các lớp atlas + bảng đổi màu (da/tóc/áo/quần/cặp/giày → dải 32 màu gần nhất) — một lần.
//   Mỗi khung (hướng × dáng × biểu cảm) phóng ×4 vào canvas đệm (tối đa 700) → vòng vẽ chỉ còn 1 drawImage như v66c.
// - Hướng lên/xuống theo chuyển động thật (người chơi: phím đang giữ). Đứng: thở 2618 ms. Đi: 4 khung theo a.walk.
// - Biểu cảm: vui (chơi/hát/trò chuyện…), ngạc nhiên (điện giật/ngã/nhảy), buồn ngủ (đêm/ngủ trưa), chớp mắt 162 ms mỗi 4236 ms.
// Atlas không tải được → hình v66c như cũ. Tắt thử: ?nov81c. Thống kê: V81C.n tấm đã ghép, V81C.ms tổng ms ghép.
const V81C_MAP = /*V81C-MAP*/{"CW":24,"CH":40,"OX":12,"OY":38,"COLS":16,"cells":{"sh":0,"L.pants.d.0":1,"L.pants.d.1":2,"L.pants.d.2":3,"L.pants.d.3":4,"L.pants.d.4":5,"L.skirt.d.0":6,"L.skirt.d.1":7,"L.skirt.d.2":8,"L.skirt.d.3":9,"L.skirt.d.4":10,"L.shorts.d.0":11,"L.shorts.d.1":12,"L.shorts.d.2":13,"L.shorts.d.3":14,"L.shorts.d.4":15,"B.shirt.d.0":16,"B.shirt.d.1":17,"B.shirt.d.2":18,"B.shirt.d.3":19,"B.tee.d.0":20,"B.tee.d.1":21,"B.tee.d.2":22,"B.tee.d.3":23,"B.aodai.d.0":24,"B.aodai.d.1":25,"B.aodai.d.2":26,"B.aodai.d.3":27,"G.d":28,"K.d":29,"HF.short.d":30,"HF.side.d":31,"HF.spiky.d":32,"HB.long.d":33,"HF.long.d":34,"HF.bob.d":35,"HB.pony.d":36,"HF.pony.d":37,"HF.bun.d":38,"HB.twin.d":39,"HF.twin.d":40,"HF.afro.d":41,"F.n.d":42,"F.h.d":43,"F.s.d":44,"F.z.d":45,"F.b.d":46,"Q.d":47,"L.pants.u.0":48,"L.pants.u.1":49,"L.pants.u.2":50,"L.pants.u.3":51,"L.pants.u.4":52,"L.skirt.u.0":53,"L.skirt.u.1":54,"L.skirt.u.2":55,"L.skirt.u.3":56,"L.skirt.u.4":57,"L.shorts.u.0":58,"L.shorts.u.1":59,"L.shorts.u.2":60,"L.shorts.u.3":61,"L.shorts.u.4":62,"B.shirt.u.0":63,"B.shirt.u.1":64,"B.shirt.u.2":65,"B.shirt.u.3":66,"B.tee.u.0":67,"B.tee.u.1":68,"B.tee.u.2":69,"B.tee.u.3":70,"B.aodai.u.0":71,"B.aodai.u.1":72,"B.aodai.u.2":73,"B.aodai.u.3":74,"G.u":75,"K.u":76,"HF.short.u":77,"HF.side.u":78,"HF.spiky.u":79,"HF.long.u":80,"HF.bob.u":81,"HF.pony.u":82,"HF.bun.u":83,"HB.twin.u":84,"HF.twin.u":85,"HF.afro.u":86,"L.pants.l.0":87,"L.pants.l.1":88,"L.pants.l.2":89,"L.pants.l.3":90,"L.pants.l.4":91,"L.skirt.l.0":92,"L.skirt.l.1":93,"L.skirt.l.2":94,"L.skirt.l.3":95,"L.skirt.l.4":96,"L.shorts.l.0":97,"L.shorts.l.1":98,"L.shorts.l.2":99,"L.shorts.l.3":100,"L.shorts.l.4":101,"B.shirt.l.0":102,"B.shirt.l.1":103,"B.shirt.l.2":104,"B.shirt.l.3":105,"B.tee.l.0":106,"B.tee.l.1":107,"B.tee.l.2":108,"B.tee.l.3":109,"B.aodai.l.0":110,"B.aodai.l.1":111,"B.aodai.l.2":112,"B.aodai.l.3":113,"G.l":114,"K.l":115,"HF.short.l":116,"HF.side.l":117,"HF.spiky.l":118,"HB.long.l":119,"HF.long.l":120,"HF.bob.l":121,"HF.pony.l":122,"HF.bun.l":123,"HB.twin.l":124,"HF.twin.l":125,"HF.afro.l":126,"F.n.l":127,"F.h.l":128,"F.s.l":129,"F.z.l":130,"F.b.l":131,"Q.l":132,"L.pants.r.0":133,"L.pants.r.1":134,"L.pants.r.2":135,"L.pants.r.3":136,"L.pants.r.4":137,"L.skirt.r.0":138,"L.skirt.r.1":139,"L.skirt.r.2":140,"L.skirt.r.3":141,"L.skirt.r.4":142,"L.shorts.r.0":143,"L.shorts.r.1":144,"L.shorts.r.2":145,"L.shorts.r.3":146,"L.shorts.r.4":147,"B.shirt.r.0":148,"B.shirt.r.1":149,"B.shirt.r.2":150,"B.shirt.r.3":151,"B.tee.r.0":152,"B.tee.r.1":153,"B.tee.r.2":154,"B.tee.r.3":155,"B.aodai.r.0":156,"B.aodai.r.1":157,"B.aodai.r.2":158,"B.aodai.r.3":159,"G.r":160,"K.r":161,"HF.short.r":162,"HF.side.r":163,"HF.spiky.r":164,"HB.long.r":165,"HF.long.r":166,"HF.bob.r":167,"HF.pony.r":168,"HF.bun.r":169,"HB.twin.r":170,"HF.twin.r":171,"HF.afro.r":172,"F.n.r":173,"F.h.r":174,"F.s.r":175,"F.z.r":176,"F.b.r":177,"Q.r":178},"POSES":[[0,0,0],[0,0,1],[1,1,0],[2,0,-1],[3,2,0],[4,0,-1],[2,3,-1]],"HAIRS":["short","side","spiky","long","bob","pony","bun","twin","afro"],"TOPS":["shirt","tee","aodai"],"BOTTOMS":["pants","skirt","shorts"],"EXPR":["n","h","s","z","b"],"HOLD":{"skin":["#5a3b2e","#84553a","#b07a4c","#d3a46a"],"hair":["#4a5066","#6e7690","#9aa2b8","#c8cedd"],"shirt":["#2c5e3b","#3e8045","#5aa24d","#7fc25c"],"pants":["#1f4f8f","#2f74c0","#4aa3e0","#8fd3f4"],"bag":["#c75b2c","#e8913a","#f4c04e","#fbf1d3"],"shoe":["#7d8a3a","#a8a64a","#b4e07a","#f2dfac"]},"RAMPS":{"black":["#1f2433","#1f2433","#4a5066","#6e7690"],"coal":["#1f2433","#4a5066","#6e7690","#9aa2b8"],"gray":["#4a5066","#6e7690","#9aa2b8","#c8cedd"],"white":["#4a5066","#9aa2b8","#e4ecf4","#ffffff"],"dbrown":["#1f2433","#5a3b2e","#84553a","#b07a4c"],"brown":["#5a3b2e","#84553a","#b07a4c","#d3a46a"],"tan":["#5a3b2e","#b07a4c","#d3a46a","#e6c98a"],"cream":["#5a3b2e","#e6c98a","#f2dfac","#fbf1d3"],"gold":["#5a3b2e","#e8913a","#f4c04e","#f2dfac"],"orange":["#5a3b2e","#c75b2c","#e8913a","#f4c04e"],"red":["#1f2433","#6b2f4a","#d8483e","#ff9fc0"],"pink":["#6b2f4a","#d8483e","#ff9fc0","#fbf1d3"],"purple":["#1f2433","#6b2f4a","#8b5fc0","#ff9fc0"],"navy":["#1f2433","#1f4f8f","#2f74c0","#4aa3e0"],"blue":["#1f4f8f","#2f74c0","#4aa3e0","#8fd3f4"],"green":["#2c5e3b","#3e8045","#5aa24d","#7fc25c"],"lime":["#2c5e3b","#5aa24d","#7fc25c","#b4e07a"],"olive":["#2c5e3b","#7d8a3a","#a8a64a","#f4c04e"]},"SKINR":{"fair":["#5a3b2e","#e6c98a","#f2dfac","#fbf1d3"],"light":["#5a3b2e","#d3a46a","#e6c98a","#f2dfac"],"tan":["#5a3b2e","#b07a4c","#d3a46a","#e6c98a"],"brown":["#5a3b2e","#84553a","#b07a4c","#d3a46a"],"deep":["#1f2433","#5a3b2e","#84553a","#b07a4c"]},"SHOER":{"black":["#1f2433","#1f2433","#4a5066","#6e7690"],"brown":["#1f2433","#5a3b2e","#84553a","#b07a4c"],"white":["#4a5066","#9aa2b8","#e4ecf4","#ffffff"],"red":["#1f2433","#6b2f4a","#d8483e","#ff9fc0"]}}/*END*/;
const V81C = {on:false, A:null, AW:0, img:null, looks:new Map(), cells:new Map(), K:4, cur:null, last:null, lastOff:0, lastDir:'d', err:0, n:0, ms:0, built:0, frame:-1, why:'',
  DIRS:['d', 'u', 'l', 'r'], EX:['n', 'h', 's', 'z', 'b'], near:new Map(), MAXC:700,
  HAIRV:['black', 'black', 'dbrown', 'brown', 'black', 'coal', 'dbrown', 'tan', 'black', 'orange', 'brown', 'gold', 'dbrown'],
  BAGV:['blue', 'red', 'pink', 'green', 'gold', 'purple', 'navy', 'orange', 'lime', 'brown'], pal:null, palC:new Map(), NOACC:[]};

function v81cU32(h){ const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; }
function v81cHash(s){ let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// dải gần nhất (so với bậc tối + bậc giữa của dải), có nhớ
function v81cNearest(hex, group){
  const key = group + (hex || ''); let r = V81C.near.get(key); if(r) return r;
  const R = V81C_MAP[group], m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim()); let best = Object.keys(R)[0];
  if(m){ const n = parseInt(m[1], 16), cr = n >> 16, cg = n >> 8 & 255, cb = n & 255; let bd = 1e12;
    for(const name in R){ for(const i of [1, 2]){ const h = R[name][i], dr = cr - parseInt(h.slice(1, 3), 16), dg = cg - parseInt(h.slice(3, 5), 16), db = cb - parseInt(h.slice(5, 7), 16);
      const d = dr*dr*3 + dg*dg*4 + db*db*2; if(d < bd){ bd = d; best = name; } } } }
  V81C.near.set(key, best); return best;
}
// ---------- nhân vật → bộ phận (chỉ tính lại khi màu/kiểu đổi; không tạo object mỗi khung) ----------
function v81cTeam(a){ return (a.planKey && typeof a.planKey === 'string' && a.planKey.startsWith('fb-')) ? (a.team || '') : ''; }
function v81cFlags(a){ return (a.long ? 1 : 0) | (a.skirt ? 2 : 0) | (a.student ? 4 : 0) | (a.aodai ? 8 : 0); }
function v81cLook(a){
  const o = a._v81L, st = a.style;
  if(o && o.k0 === a.shirt && o.k1 === a.pants && o.k2 === a.skin && o.k3 === a.hair && o.k4 === a.bag && o.k5 === (st ? st.hs : '') && o.k6 === v81cFlags(a) && o.k7 === v81cTeam(a)) return o.look;
  const H = V81C_MAP.HAIRS, team = v81cTeam(a);
  const seed = v81cHash(String(a.id || a.name || a.idx || '') + '|' + (a.id || a.name ? '' : [a.shirt, a.pants, a.hair].join()));
  const hs = a.v81hs && H.includes(a.v81hs) ? a.v81hs : st && H.includes(st.hs) ? st.hs : a.long ? ['long', 'pony', 'twin', 'bob', 'bun', 'long'][seed % 6] : ['short', 'side', 'spiky', 'short', 'side'][seed % 5];
  const top = a.aodai ? 'aodai' : (a.student || (st && st.outfit === 'school')) ? 'shirt' : ((seed >>> 3) % 3 === 0 ? 'shirt' : 'tee');
  const own = (typeof PLAYER !== 'undefined' && a === PLAYER) || st || typeof SKINS === 'undefined' || !SKINS.includes(a.skin);
  const f = {hs, top, bottom:a.skirt ? 'skirt' : (!a.student && !st && !a.aodai && (seed >>> 9) % 3 === 0) ? 'shorts' : 'pants', bag:!!a.student, scarf:!!a.student,
    skin:own ? v81cNearest(a.skin || '#f2c9a0', 'SKINR') : ['fair', 'light', 'light', 'tan', 'fair', 'brown', 'tan', 'light'][(seed >>> 5) & 7],
    hair:v81cNearest(a.hair || '#1a1a1a', 'RAMPS'), shirt:team ? (team === 'L' ? 'red' : 'blue') : v81cNearest(a.shirt || '#f7f7f7', 'RAMPS'),
    pants:v81cNearest(a.pants || '#24356b', 'RAMPS'), bagC:v81cNearest(a.bag || '#3d7bff', 'RAMPS'), shoe:a.aodai ? 'white' : ['black', 'black', 'white', 'brown'][(seed >>> 7) & 3]};
  // NPC đám đông (không phải người chơi/thầy cô có màu riêng): tóc tối mặc định → xoay vài màu tóc tự nhiên; học sinh → màu cặp theo người
  if(!own){ if(f.hair === 'black' || f.hair === 'dbrown') f.hair = V81C.HAIRV[(seed >>> 11) % V81C.HAIRV.length];
    if(a.student) f.bagC = V81C.BAGV[(seed >>> 15) % V81C.BAGV.length]; }
  const key = [f.hs, f.top, f.bottom, f.bag ? 1 : 0, f.scarf ? 1 : 0, f.skin, f.hair, f.shirt, f.pants, f.bagC, f.shoe].join('|');
  let look = V81C.looks.get(key);
  if(!look){ if(V81C.looks.size > 240){ V81C.looks.clear(); V81C.cells.clear(); } V81C.uid = (V81C.uid || 0) + 1; look = Object.assign(f, {key, id:V81C.uid, sheet:null}); V81C.looks.set(key, look); }
  a._v81L = {look, k0:a.shirt, k1:a.pants, k2:a.skin, k3:a.hair, k4:a.bag, k5:st ? st.hs : '', k6:v81cFlags(a), k7:team};
  a._v81h = seed;
  return look;
}
// ---------- ghép tấm 1:1: 24 ô (4 hướng × 6 dáng) + 4 ô tóc trước + 4 ô bơi (nửa trên) ----------
function v81cSheet(look){
  const t0 = performance.now(), M = V81C_MAP, CW = M.CW, CH = M.CH, NP = M.POSES.length, NC = 4*NP + 8, DW = NC*CW, dst = new Uint32Array(DW*CH), A = V81C.A, AW = V81C.AW;
  const lut = new Map(), put = (hold, ramp) => hold.forEach((h, i) => lut.set(v81cU32(h), v81cU32(ramp[i])));
  put(M.HOLD.skin, M.SKINR[look.skin]); put(M.HOLD.hair, M.RAMPS[look.hair]); put(M.HOLD.shirt, M.RAMPS[look.shirt]); put(M.HOLD.pants, M.RAMPS[look.pants]);
  put(M.HOLD.bag, M.RAMPS[look.bagC]); put(M.HOLD.shoe, M.SHOER[look.shoe]);
  const blit = (name, col, off) => { const idx = M.cells[name]; if(idx == null) return; const sx = (idx % M.COLS)*CW, sy = Math.floor(idx/M.COLS)*CH, dx = col*CW;
    for(let y = 0; y < CH; y++){ const ty = y + off; if(ty < 0 || ty >= CH) continue; const so = (sy + y)*AW + sx, to = ty*DW + dx;
      for(let x = 0; x < CW; x++){ const s = A[so + x]; if(!s) continue; if((s >>> 24) !== 255){ if(!dst[to + x]) dst[to + x] = s; continue; } const d = lut.get(s); dst[to + x] = d === undefined ? s : d; } } };
  V81C.DIRS.forEach((d, di) => {
    M.POSES.forEach((P, pi) => { const col = di*NP + pi, off = P[2];
      blit('sh', col, 0); if(d !== 'u') blit(`HB.${look.hs}.${d}`, col, off); blit(`L.${look.bottom}.${d}.${P[0]}`, col, 0); blit(`B.${look.top}.${d}.${P[1]}`, col, off);
      if(d === 'u') blit(`HF.${look.hs}.u`, col, off);   // lưng: tóc dưới cặp (cặp không bị tóc dài che)
      if(look.scarf) blit(`K.${d}`, col, off); if(look.bag) blit(`G.${d}`, col, off); });
    if(d !== 'u') blit(`HF.${look.hs}.${d}`, 4*NP + di, 0);
    const sw = 4*NP + 4 + di; if(d !== 'u') blit(`HB.${look.hs}.${d}`, sw, 0); blit(`B.${look.top}.${d}.0`, sw, 0); if(d === 'u') blit(`HF.${look.hs}.u`, sw, 0); if(look.scarf) blit(`K.${d}`, sw, 0);
  });
  const c = document.createElement('canvas'); c.width = DW; c.height = CH; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(dst.buffer), DW, CH), 0, 0);
  look.sheet = c; V81C.n++; V81C.built++; V81C.ms += performance.now() - t0;
  return c;
}
// ---------- hướng, dáng, biểu cảm ----------
function v81cFacing(a){
  if(typeof a.x !== 'number') return 'd';   // ảnh chân dung (v70s…): nhìn thẳng
  let f = a._v81f || 'd'; const side = a.dir < 0 ? 'l' : 'r', px = a._v81x, py = a._v81y; a._v81x = a.x; a._v81y = a.y;
  if(a.controlled && typeof keys === 'object' && keys && a.moving){ const h = keys.left || keys.right, v = keys.up ? 'u' : keys.down ? 'd' : '';
    if(v && !h) return (a._v81f = v); if(h) return (a._v81f = side); }
  if(a.moving && px != null){ const dx = a.x - px, dy = a.y - py, ax = Math.abs(dx), ay = Math.abs(dy);
    if(ax + ay > .01 && ax + ay < 40) f = ay > ax*1.25 ? (dy < 0 ? 'u' : 'd') : side; else if(f === 'l' || f === 'r') f = side; }
  else if(f === 'l' || f === 'r') f = side;
  return (a._v81f = f);
}
const V81C_HAPPY = /(Chơi|chơi|Hát|hát|Trò chuyện|trò chuyện|Nhảy|Múa|bóng|Rubik|Lễ|Ăn|vui|Câu cá|Vẽ|Đàn|đàn)/;
function v81cExpr(a){
  const t = typeof realT === 'number' ? realT : performance.now()/1000, task = typeof a.task === 'string' ? a.task : '';
  if(task.startsWith('Ngủ') || (typeof down === 'function' && typeof a.x === 'number' && down(a))) return 3;
  if((a.shocked && t < a.shocked) || (a.getUpT && t - a.getUpT < 1)) return 2;
  if(v81cJump(a)) return 1;
  if(typeof clock === 'number' && (clock < 330 || clock >= 1290)) return 3;
  if(a._v81tk !== task){ a._v81tk = task; a._v81th = V81C_HAPPY.test(task); }
  if(a._v81th || (typeof festival !== 'undefined' && festival)) return 1;
  return ((t*1000 + (a._v81h || 0)) % 4236) < 162 ? 4 : 0;
}
function v81cJump(a){ return typeof PLAYER !== 'undefined' && a === PLAYER && typeof V79K !== 'undefined' && V79K.jt >= 0; }
function v81cPose(a){
  if(v81cJump(a)) return 6;
  if(a.moving) return 2 + (Math.floor(a.walk || 0) & 3);
  const t = typeof realT === 'number' ? realT : 0; return ((t*1000 + ((a._v81h || 0) >>> 9)) % 2618) < 1309 ? 0 : 1;
}
// ---------- khung cuối: phóng ×K (cùng cỡ v66c → drawBody của v66c vẽ y như cũ) ----------
function v81cCell(look, di, pose, ex, gl, swim){
  const key = look.id*4096 + di*1024 + pose*128 + ex*16 + (gl ? 2 : 0) + (swim ? 1 : 0); let c = V81C.cells.get(key); if(c) return c;
  if(!look.sheet){ if(V81C.built >= 8) return null; v81cSheet(look); }   // ≤ 8 tấm mới mỗi khung (~1,3 ms/tấm); phần lớn đã ghép sẵn ngầm (v81cWarm)
  if(V81C.cells.size >= V81C.MAXC){ let k = 0; for(const kk of V81C.cells.keys()){ V81C.cells.delete(kk); if(++k >= 270) break; } }
  const M = V81C_MAP, K = V81C.K, CW = M.CW, CH = M.CH, NP = M.POSES.length, d = V81C.DIRS[di], off = swim ? -6 : M.POSES[pose][2];
  c = document.createElement('canvas'); c.width = CW*K; c.height = CH*K; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const at = (name, o) => { const idx = M.cells[name]; if(idx == null) return; g.drawImage(V81C.img, (idx % M.COLS)*CW, Math.floor(idx/M.COLS)*CH, CW, CH, 0, o*K, CW*K, CH*K); };
  g.drawImage(look.sheet, (swim ? 4*NP + 4 + di : di*NP + pose)*CW, 0, CW, CH, 0, swim ? off*K : 0, CW*K, CH*K);
  if(d !== 'u') at(`F.${V81C.EX[ex]}.${d}`, off);
  g.drawImage(look.sheet, (4*NP + di)*CW, 0, CW, CH, 0, off*K, CW*K, CH*K);
  if(gl && d !== 'u') at(`Q.${d}`, off);
  V81C.cells.set(key, c); return c;
}
function v81cSprite(a, swim){
  const now = typeof realT === 'number' ? realT : 0; if(V81C.frame !== now){ V81C.frame = now; V81C.built = 0; }
  const look = v81cLook(a), di = V81C.DIRS.indexOf(v81cFacing(a)), pose = swim ? 0 : v81cPose(a), ex = v81cExpr(a);
  const c = v81cCell(look, di, pose, ex, !!a.glasses, !!swim); if(!c) return null;
  V81C.last = a; V81C.lastOff = swim ? -6 : V81C_MAP.POSES[pose][2]; V81C.lastDir = V81C.DIRS[di];
  return {c, W:V81C_MAP.CW, H:V81C_MAP.CH};
}
// ---------- nối vào v66c (thay hàm, không sửa file cũ) ----------
const v81cSP0 = v66cSprite;
v66cSprite = function(a, swim){
  if(V81C.on && a && !a.lion){ try { const s = v81cSprite(a, swim); if(s) return s; } catch(e){ if(++V81C.err > 20){ V81C.on = false; V81C.why = 'lỗi: ' + e.message; } console.warn('v81c', e); } }
  V81C.last = null; return v81cSP0.apply(this, arguments);
};
// màu bất kỳ → màu gần nhất trong 32 màu v80 (đồ vẽ đè: mũ, trang phục tủ đồ). Màu trong suốt (rgba) → bỏ.
function v81cPal(c){
  if(typeof c !== 'string' || c[0] !== '#') return null;
  let m = V81C.palC.get(c); if(m) return m;
  if(!V81C.pal){ const s = new Set(); for(const g of ['RAMPS', 'SKINR', 'SHOER']) for(const k in V81C_MAP[g]) V81C_MAP[g][k].forEach(h => s.add(h));
    V81C.pal = [...s].map(h => [h, parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]); }
  const h = c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(0, 7), n = parseInt(h.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; let bd = 1e12;
  for(const p of V81C.pal){ const d = (r - p[1])*(r - p[1])*3 + (g - p[2])*(g - p[2])*4 + (b - p[3])*(b - p[3])*2; if(d < bd){ bd = d; m = p[0]; } }
  V81C.palC.set(c, m); return m;
}
// mũ lưỡi trai 1px, 4 hướng, đúng bảng màu (thay mũ ½ px của v66c)
function v81cCap(col, brim, by){
  const R = V81C_MAP.RAMPS, c = R[v81cNearest(col, 'RAMPS')], q = brim ? R[v81cNearest(brim, 'RAMPS')] : c, d = V81C.lastDir;
  rect(c[0], -5, -37 + by, 11, 1); rect(c[0], -7, -36 + by, 15, 1); rect(c[0], -8, -35 + by, 17, 4);
  rect(c[2], -5, -36 + by, 11, 1); rect(c[2], -7, -35 + by, 15, 3); rect(c[1], -7, -32 + by, 15, 1);
  rect(c[3], -5, -36 + by, 4, 1); rect(c[3], -7, -35 + by, 2, 1);
  if(d === 'd'){ rect(q[0], -7, -31 + by, 15, 2); rect(q[2], -6, -31 + by, 13, 1); rect(q[3], -6, -31 + by, 3, 1); }
  else if(d === 'l'){ rect(q[0], -12, -32 + by, 7, 2); rect(q[2], -11, -32 + by, 5, 1); }
  else if(d === 'r'){ rect(q[0], 5, -32 + by, 7, 2); rect(q[2], 6, -32 + by, 5, 1); }
}
const v81cEX0 = v66cExtras;
v66cExtras = function(a, by){
  if(V81C.last !== a) return v81cEX0.apply(this, arguments);
  V81C.last = null; V81C.cur = a;
  const cp = a.cap, own = cp && !(a.id === 'nam' && typeof festival !== 'undefined' && festival && festival.kind === 'noel');
  if(own) a.cap = null;
  try { v81cEX0.call(this, a, V81C.lastOff); if(own) v81cCap(cp, a.brim, V81C.lastOff); } finally { a.cap = cp; V81C.cur = null; }
};
// trang phục tủ đồ nhìn từ lưng: chỉ màu/khối, không vẽ chi tiết mặt trước (cà vạt, khoá, túi…)
const V81C_BACK = {knight:'#b0bec5', astro:'#eceff1', royal:'#6a1b9a', suit:'#1d1d2b', jacket:'#1565c0', chef:'#fafafa', cardigan:'#6d4c2e', chess:'#222222', rubik:'#3d7bff'};
function v81cBack(a, L, by, ds){
  const o = L.outfit, c = V81C_BACK[o];
  if(o === 'hoodie') rect(L.shirt, -5, -24 + by, 11, 4);   // mũ trùm sau gáy
  else if(o === 'ninja') ds.call(this, a, by);
  else if(c){ const q = V81C_MAP.RAMPS[v81cNearest(c, 'RAMPS')]; rect(c, -5, -21 + by, 11, 13); rect(q[3], -5, -21 + by, 1, 12); rect(q[1], 5, -21 + by, 1, 13); rect(q[1], -5, -9 + by, 11, 1);   // khối: mép trái sáng, phải/dưới tối
    if(o === 'royal') rect('#ffd23f', -5, -21 + by, 11, 2); }   // không vẽ ống quần tĩnh: chân v81c tự bước
}
// chữ số 3×5 bằng ô 1px (thay fillText khử răng cưa)
const V81C_DIG = {'1':['010', '110', '010', '010', '111'], '0':['111', '101', '101', '101', '111']};
function v81cDigits(s, x, y, c){ for(let i = 0; i < s.length; i++) V81C_DIG[s[i]].forEach((row, j) => { for(let k = 0; k < 3; k++) if(row[k] === '1') rect(c, x + i*4 + k, y + j, 1, 1); }); }
// trang phục v81c tự vẽ (mọi hướng): áo đấu (số 1px), váy công chúa / áo phù thuỷ (từng hàng 1px), góc ngang của hoodie/jacket/vest (khoá, cà vạt ở mép trước)
function v81cOwn(a, L, by, dir, sd){
  const o = L.outfit, sh = L.shirt, lead = dir === 'l' ? -4 : 4, back = -lead, s = Math.sign(lead);
  if(o === 'jersey'){ rect('#fff', -5, -21 + by, 11, 2); if(!sd) v81cDigits('10', -4, -17 + by, '#fff'); return true; }
  if(o === 'princess' || o === 'wizard'){
    const pr = o === 'princess', y0 = pr ? -14 : -21, w0 = pr ? 5 : 6, w1 = pr ? 10 : 9, k = sd ? .8 : 1;
    for(let y = y0; y <= -1; y++){ const hw = Math.round((w0 + (w1 - w0)*(y - y0)/(-1 - y0))*k); rect(sh, -hw, y + (y < -8 ? by : 0), hw*2 + 1, 1); }
    if(pr){ rect('#fff59d', -5, -15 + by, 11, 1); if(dir !== 'u') for(let i = 0; i < 5; i++) rect('#fff59d', -8 + i*4, -4 - (i % 2)*4, 1, 1); }
    else if(dir !== 'u'){ rect('#ffd23f', -4, -12 + by, 1, 1); rect('#ffd23f', 3, -7, 1, 1); rect('#ffd23f', -2, -4, 1, 1); rect('#ffd23f', 5, -16 + by, 1, 1); }
    return true;
  }
  if(!sd) return false;
  if(o === 'hoodie'){ rect(sh, -7, -23 + by, 14, 3); return true; }
  if(o === 'jacket'){ rect('#1565c0', -6, -21 + by, 12, 12); rect('#0d47a1', back - (s > 0 ? 1 : 0), -21 + by, 2, 12); rect('#fff', lead, -21 + by, 1, 12); return true; }
  if(o === 'suit'){ rect('#1d1d2b', -6, -21 + by, 12, 12); rect('#fff', lead, -21 + by, 1, 4); return true; }   // góc ngang: chỉ cổ áo trắng ở mép trước (cà vạt khuất sau tay)
  return false;
}
// tủ đồ: (1) trang phục cắt theo đúng thân v81c (áo 11px trước/lưng, 9px ngang; phần dưới hông được rộng cho váy/áo choàng),
// quay lưng thì vẽ mặt sau; (2) mũ + phụ kiện không cắt. Mọi màu kéo về 32 màu, toạ độ làm tròn 1px. Tóc tủ đồ do v81c vẽ (4 hướng).
const v81cDS0 = drawStyle;
drawStyle = function(a, by){
  const L = a && a.style; if(!L || V81C.cur !== a) return v81cDS0.apply(this, arguments);
  const hs = L.hs, acc = L.acc, o = L.outfit, hat = L.hat, dir = V81C.lastDir, sd = dir === 'l' || dir === 'r', r0 = rect, t0 = tri, c0 = circ;
  rect = (c, x, y, w, h) => { const k = v81cPal(c); if(k) r0(k, Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  tri = (x1, y1, x2, y2, x3, y3, c) => { const k = v81cPal(c); if(k) t0(x1, y1, x2, y2, x3, y3, k); };
  circ = (x, y, r, c) => { const k = v81cPal(c); if(k) c0(x, y, r, k); };
  L.hs = '';
  try {
    if(o){
      L.hat = ''; L.acc = V81C.NOACC; const hw = sd ? 4 : 5, top = dir === 'u' ? -24 : -21, wide = o === 'princess' || o === 'wizard';
      // vùng cắt: thân áo; dưới hông chỉ mở cho váy/áo choàng (ống quần tĩnh của vest/giáp… không đè lên chân đang bước)
      ctx.save(); ctx.beginPath(); ctx.rect(-hw, top + by, hw*2 + 1, -8 - top); if(wide) ctx.rect(-10, -8 + by, 21, 9 - by); ctx.clip();
      try { if(!v81cOwn(a, L, by, dir, sd)){ if(dir === 'u') v81cBack.call(this, a, L, by, v81cDS0); else v81cDS0.call(this, a, by); } } finally { ctx.restore(); L.hat = hat; L.acc = acc; }
    }
    // mũ tủ đồ khi quay lưng: bỏ chi tiết mặt trước (đá quý vương miện, mặt nạ ninja)
    if(dir === 'u' && (hat === 'crown' || hat === 'ninja')){
      L.hat = '';
      if(hat === 'ninja'){ rect('#222', -6, -34 + by, 12, 5); rect('#c62828', -1, -31 + by, 3, 3); }
      else { const cc = L.hatC || '#ffd23f'; rect(cc, -6, -37 + by, 12, 4); tri(-6, -37 + by, -2, -37 + by, -4, -41 + by, cc); tri(-2, -37 + by, 2, -37 + by, 0, -42 + by, cc); tri(2, -37 + by, 6, -37 + by, 4, -41 + by, cc); }
    }
    L.outfit = '';
    if(dir === 'u' && Array.isArray(acc) && acc.includes('sunglass')){ if(!L._v81acc || L._v81acc.src !== acc) L._v81acc = Object.assign(acc.filter(k => k !== 'sunglass'), {src:acc}); L.acc = L._v81acc; }
    return v81cDS0.call(this, a, by);
  } finally { rect = r0; tri = t0; circ = c0; L.hs = hs; L.acc = acc; L.outfit = o; L.hat = hat; }
};
// ghép sẵn ngầm: mỗi 1618 ms ghép tối đa 6 tấm cho người đang hiện trên đảo → lúc vẽ gần như không phải ghép
function v81cWarm(){
  if(!V81C.on || typeof agents === 'undefined' || !agents) return; let k = 0;
  for(const a of agents){ if(k >= 6) break; if(!a || !a.visible || a.lion) continue; try { const l = v81cLook(a); if(!l.sheet){ v81cSheet(l); k++; } } catch(e){ return; } }
}
// ---------- v53v: khi v81c bật, nhân vật KHÔNG qua lớp vẽ lại của v53v (mắt/má/miệng vẽ đè, viền đôi, phóng 1,25×) ----------
// → đúng mật độ v80 (1 điểm ảnh = 1 đơn vị thế giới), mặt theo hướng/biểu cảm của v81c. Giữ vòng sáng dưới chân người chơi.
if(typeof v53vDrawPerson === 'function'){
  const v81cVP0 = v53vDrawPerson;
  v53vDrawPerson = function(a, dp0){
    const VV = typeof V53V === 'object' ? V53V : null;
    if(!V81C.on || !a || a.lion || a.inSub || !a.visible || (a === PLAYER && typeof V51P === 'object' && V51P.on)){   // đường cũ: giữ phóng 1,25× của v53v
      const k = VV && VV.K; if(VV && VV.K0) VV.K = VV.K0; try { return v81cVP0.apply(this, arguments); } finally { if(VV && V81C.on) VV.K = k; } }
    if(VV && VV.K !== 1){ VV.K0 = VV.K; VV.K = 1; }   // nhãn tên, bóng… theo cỡ thật của nhân vật v81c
    if(a === PLAYER){ const m = ctx.getTransform(), s = Math.hypot(m.a, m.b), sx = m.a*Math.round(a.x) + m.e, sy = m.d*Math.round(a.y) + m.f, pu = .5 + .5*Math.sin(realT*2.2);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.strokeStyle = `rgba(255,236,150,${.55 + .3*pu})`; ctx.lineWidth = Math.max(1.5, s*.9);
      ctx.beginPath(); ctx.ellipse(sx, sy, 11*s, 4*s, 0, 0, Math.PI*2); ctx.stroke(); ctx.restore(); }
    if(a._v53r && a._v53r.sit){ const x = Math.round(a.x), y = Math.round(a.y); ctx.save(); ctx.translate(x, y); ctx.scale(1, .78); ctx.translate(-x, -y); try { return dp0(a); } finally { ctx.restore(); } }   // ngồi: hạ chiều cao, vẫn nét v81c
    return dp0(a);
  };
}
if(typeof v53vDetail === 'function'){ const v81cVD0 = v53vDetail; v53vDetail = function(g, a){ if(V81C.on && a && !a.lion) return; return v81cVD0.apply(this, arguments); }; }
// ---------- v62k: thầy cô đi dạo trên đảo vẽ bằng v81c (cùng nét, 4 hướng, biểu cảm) ----------
const V81C_THS = {bald:'short', beret:'bob', curly:'afro', bob:'bob', bun:'bun', long:'long', pony:'pony', short:'short', side:'side', spiky:'spiky'};
function v81cTeach(t){
  let a = t._v81a; if(a) return a; const L = (t.def || t).L || {};
  a = t._v81a = {id:'v62k-' + t.id, name:(t.def || t).n, skin:L.sk, hair:L.hs === 'bald' ? '#c8cedd' : L.hr, shirt:L.coat ? '#f4f4f4' : L.sh, pants:L.pa, bag:L.sh,
    skirt:!!L.sk2, long:L.hs === 'long' || L.hs === 'pony', glasses:!!L.gl, cap:L.hat || null, v81hs:V81C_THS[L.hs] || 'short', task:'', x:0, y:0, dir:1, moving:false, walk:0, visible:true};
  return a;
}
if(typeof v62kDraw === 'function'){
  const v81cKD0 = v62kDraw;
  v62kDraw = function(VBn){
    if(!V81C.on || !V62K.ready) return v81cKD0.apply(this, arguments);
    if(cam.z < .22) return;
    const L = V62K.T.filter(t => t.p[0] > VBn.x0 && t.p[0] < VBn.x1 && t.p[1] > VBn.y0 && t.p[1] < VBn.y1).sort((p, q) => p.p[1] - q.p[1]);
    let near = null, nd = 150; const sm = ctx.imageSmoothingEnabled;
    for(const t of L){
      const x = Math.round(t.p[0]), y = Math.round(t.p[1]), a = v81cTeach(t); a.x = x; a.y = y; a.dir = t.dir < 0 ? -1 : 1; a.moving = !!t.mv; a.walk = t.ph || 0;
      let s = null; try { s = v81cSprite(a, false); } catch(e){ s = null; }   // lỗi 1 người: bỏ qua người đó, không vẽ lại cả nhóm
      V81C.last = null;
      if(!s) continue;
      ctx.imageSmoothingEnabled = true; ctx.drawImage(s.c, x - 12, y - 38, 24, 40); ctx.imageSmoothingEnabled = sm;
      if(a.cap){ try { ctx.save(); ctx.translate(x, y); v81cCap(a.cap, null, V81C.lastOff); } finally { ctx.restore(); } }
      const d = v62kPlayerD(t); if(d < nd){ nd = d; near = t; }
    }
    V62K.near = near;
    if(near && !(V62K.dlg && !V62K.dlg.hidden)){   // bong bóng nhỏ trên đầu thầy cô gần nhất (thấp hơn vì nhân vật v81c cao 40)
      const x = Math.round(near.p[0]), y = Math.round(near.p[1]) - 52 + Math.sin(realT*3)*2;
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.ellipse(x, y, 11, 9, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 3, y + 7); ctx.lineTo(x + 2, y + 13); ctx.lineTo(x + 4, y + 6); ctx.fill();
      ctx.fillStyle = '#3a86ff'; [-5, 0, 5].forEach((o, k) => { ctx.beginPath(); ctx.arc(x + o, y, 1.8 + ((realT*3 + k) % 3 < 1 ? .6 : 0), 0, 7); ctx.fill(); });
    }
  };
}
// ---------- nạp atlas ----------
(function v81cBoot(){
  if(typeof location !== 'undefined' && /[?&]nov81c\b/.test(location.search)){ V81C.why = 'tắt bằng ?nov81c'; return; }
  if(!V81C_MAP.cells){ V81C.why = 'chưa có bảng ô (chạy tools/art/v81c-gen.js)'; return; }
  const im = new Image();
  im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(im, 0, 0);
    V81C.A = new Uint32Array(g.getImageData(0, 0, c.width, c.height).data.buffer); V81C.AW = c.width; V81C.img = im; V81C.on = true; V81C.why = ''; setInterval(v81cWarm, 1618); } catch(e){ V81C.why = 'atlas lỗi: ' + e.message; } };
  im.onerror = () => { V81C.why = 'không tải được atlas'; };
  im.src = 'assets/art-v81c/atlas.png';
})();
