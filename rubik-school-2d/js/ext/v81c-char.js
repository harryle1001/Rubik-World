// ================= v81c · NHÂN VẬT VẼ LẠI THEO NÉT v80 (4 hướng · ghép bộ phận · biểu cảm) =================
// Spec: docs/v81c-nhan-vat.md. Ảnh: assets/art-v81c/atlas.png sinh bằng tools/art/v81c-gen.js (32 màu v80, viền cùng tông, nắng trên-trái).
// - Thay ĐÚNG hàm v66cSprite: v66c vẫn đặt vị trí/bơi/nằm; v75w (đũa), v79k (nhảy) vẫn bọc ngoài drawBody như cũ.
//   v66cExtras (mũ, đồ cầm tay) + drawStyle (trang phục tủ đồ) vẽ đè, lệch theo nhịp thở/bước của v81c. Tóc tủ đồ do v81c vẽ (4 hướng).
// - Mỗi nhân vật: ghép 1 tấm 1:1 từ các lớp atlas + bảng đổi màu (da/tóc/áo/quần/cặp/giày → dải 32 màu gần nhất) — một lần.
//   Mỗi khung (hướng × dáng × biểu cảm) phóng ×4 vào canvas đệm (tối đa 700) → vòng vẽ chỉ còn 1 drawImage như v66c.
// - Hướng lên/xuống theo chuyển động thật (người chơi: phím đang giữ). Đứng: thở 2618 ms. Đi: 4 khung theo a.walk.
// - Biểu cảm: vui (chơi/hát/trò chuyện…), ngạc nhiên (điện giật/ngã/nhảy), buồn ngủ (đêm/ngủ trưa), chớp mắt 162 ms mỗi 4236 ms.
// Atlas không tải được → hình v66c như cũ. Tắt thử: ?nov81c. Thống kê: V81C.n tấm đã ghép, V81C.ms tổng ms ghép.
const V81C_MAP = /*V81C-MAP*/{"CW":24,"CH":40,"OX":12,"OY":38,"COLS":16,"cells":{"sh":0,"L.pants.d.0":1,"L.pants.d.1":2,"L.pants.d.2":3,"L.pants.d.3":4,"L.pants.d.4":5,"L.skirt.d.0":6,"L.skirt.d.1":7,"L.skirt.d.2":8,"L.skirt.d.3":9,"L.skirt.d.4":10,"B.shirt.d.0":11,"B.shirt.d.1":12,"B.shirt.d.2":13,"B.tee.d.0":14,"B.tee.d.1":15,"B.tee.d.2":16,"B.aodai.d.0":17,"B.aodai.d.1":18,"B.aodai.d.2":19,"G.d":20,"K.d":21,"HF.short.d":22,"HF.side.d":23,"HF.spiky.d":24,"HB.long.d":25,"HF.long.d":26,"HF.bob.d":27,"HB.pony.d":28,"HF.pony.d":29,"HF.bun.d":30,"HF.twin.d":31,"HF.afro.d":32,"F.n.d":33,"F.h.d":34,"F.s.d":35,"F.z.d":36,"F.b.d":37,"Q.d":38,"L.pants.u.0":39,"L.pants.u.1":40,"L.pants.u.2":41,"L.pants.u.3":42,"L.pants.u.4":43,"L.skirt.u.0":44,"L.skirt.u.1":45,"L.skirt.u.2":46,"L.skirt.u.3":47,"L.skirt.u.4":48,"B.shirt.u.0":49,"B.shirt.u.1":50,"B.shirt.u.2":51,"B.tee.u.0":52,"B.tee.u.1":53,"B.tee.u.2":54,"B.aodai.u.0":55,"B.aodai.u.1":56,"B.aodai.u.2":57,"G.u":58,"K.u":59,"HF.short.u":60,"HF.side.u":61,"HF.spiky.u":62,"HF.long.u":63,"HF.bob.u":64,"HF.pony.u":65,"HF.bun.u":66,"HF.twin.u":67,"HF.afro.u":68,"L.pants.l.0":69,"L.pants.l.1":70,"L.pants.l.2":71,"L.pants.l.3":72,"L.pants.l.4":73,"L.skirt.l.0":74,"L.skirt.l.1":75,"L.skirt.l.2":76,"L.skirt.l.3":77,"L.skirt.l.4":78,"B.shirt.l.0":79,"B.shirt.l.1":80,"B.shirt.l.2":81,"B.tee.l.0":82,"B.tee.l.1":83,"B.tee.l.2":84,"B.aodai.l.0":85,"B.aodai.l.1":86,"B.aodai.l.2":87,"G.l":88,"K.l":89,"HF.short.l":90,"HF.side.l":91,"HF.spiky.l":92,"HB.long.l":93,"HF.long.l":94,"HF.bob.l":95,"HF.pony.l":96,"HF.bun.l":97,"HF.twin.l":98,"HF.afro.l":99,"F.n.l":100,"F.h.l":101,"F.s.l":102,"F.z.l":103,"F.b.l":104,"Q.l":105,"L.pants.r.0":106,"L.pants.r.1":107,"L.pants.r.2":108,"L.pants.r.3":109,"L.pants.r.4":110,"L.skirt.r.0":111,"L.skirt.r.1":112,"L.skirt.r.2":113,"L.skirt.r.3":114,"L.skirt.r.4":115,"B.shirt.r.0":116,"B.shirt.r.1":117,"B.shirt.r.2":118,"B.tee.r.0":119,"B.tee.r.1":120,"B.tee.r.2":121,"B.aodai.r.0":122,"B.aodai.r.1":123,"B.aodai.r.2":124,"G.r":125,"K.r":126,"HF.short.r":127,"HF.side.r":128,"HF.spiky.r":129,"HB.long.r":130,"HF.long.r":131,"HF.bob.r":132,"HF.pony.r":133,"HF.bun.r":134,"HF.twin.r":135,"HF.afro.r":136,"F.n.r":137,"F.h.r":138,"F.s.r":139,"F.z.r":140,"F.b.r":141,"Q.r":142},"POSES":[[0,0,0],[0,0,1],[1,1,0],[2,0,-1],[3,2,0],[4,0,-1]],"HAIRS":["short","side","spiky","long","bob","pony","bun","twin","afro"],"TOPS":["shirt","tee","aodai"],"BOTTOMS":["pants","skirt"],"EXPR":["n","h","s","z","b"],"HOLD":{"skin":["#5a3b2e","#84553a","#b07a4c","#d3a46a"],"hair":["#4a5066","#6e7690","#9aa2b8","#c8cedd"],"shirt":["#2c5e3b","#3e8045","#5aa24d","#7fc25c"],"pants":["#1f4f8f","#2f74c0","#4aa3e0","#8fd3f4"],"bag":["#c75b2c","#e8913a","#f4c04e","#fbf1d3"],"shoe":["#7d8a3a","#a8a64a","#b4e07a","#f2dfac"]},"RAMPS":{"black":["#1f2433","#1f2433","#4a5066","#6e7690"],"coal":["#1f2433","#4a5066","#6e7690","#9aa2b8"],"gray":["#4a5066","#6e7690","#9aa2b8","#c8cedd"],"white":["#4a5066","#9aa2b8","#e4ecf4","#ffffff"],"dbrown":["#1f2433","#5a3b2e","#84553a","#b07a4c"],"brown":["#5a3b2e","#84553a","#b07a4c","#d3a46a"],"tan":["#5a3b2e","#b07a4c","#d3a46a","#e6c98a"],"cream":["#5a3b2e","#e6c98a","#f2dfac","#fbf1d3"],"gold":["#5a3b2e","#e8913a","#f4c04e","#f2dfac"],"orange":["#5a3b2e","#c75b2c","#e8913a","#f4c04e"],"red":["#1f2433","#6b2f4a","#d8483e","#ff9fc0"],"pink":["#6b2f4a","#d8483e","#ff9fc0","#fbf1d3"],"purple":["#1f2433","#6b2f4a","#8b5fc0","#ff9fc0"],"navy":["#1f2433","#1f4f8f","#2f74c0","#4aa3e0"],"blue":["#1f4f8f","#2f74c0","#4aa3e0","#8fd3f4"],"green":["#2c5e3b","#3e8045","#5aa24d","#7fc25c"],"lime":["#2c5e3b","#5aa24d","#7fc25c","#b4e07a"],"olive":["#2c5e3b","#7d8a3a","#a8a64a","#f4c04e"]},"SKINR":{"fair":["#5a3b2e","#e6c98a","#f2dfac","#fbf1d3"],"light":["#5a3b2e","#d3a46a","#e6c98a","#f2dfac"],"tan":["#5a3b2e","#b07a4c","#d3a46a","#e6c98a"],"brown":["#5a3b2e","#84553a","#b07a4c","#d3a46a"],"deep":["#1f2433","#5a3b2e","#84553a","#b07a4c"]},"SHOER":{"black":["#1f2433","#1f2433","#4a5066","#6e7690"],"brown":["#1f2433","#5a3b2e","#84553a","#b07a4c"],"white":["#4a5066","#9aa2b8","#e4ecf4","#ffffff"],"red":["#1f2433","#6b2f4a","#d8483e","#ff9fc0"]}}/*END*/;
const V81C = {on:false, A:null, AW:0, img:null, looks:new Map(), cells:new Map(), K:4, cur:null, last:null, lastOff:0, lastDir:'d', err:0, n:0, ms:0, built:0, frame:-1, why:'',
  DIRS:['d', 'u', 'l', 'r'], EX:['n', 'h', 's', 'z', 'b'], near:new Map(), MAXC:700};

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
  const hs = st && H.includes(st.hs) ? st.hs : a.long ? ['long', 'pony', 'twin', 'bob', 'bun', 'long'][seed % 6] : ['short', 'side', 'spiky', 'short', 'side'][seed % 5];
  const top = a.aodai ? 'aodai' : (a.student || (st && st.outfit === 'school')) ? 'shirt' : ((seed >>> 3) % 3 === 0 ? 'shirt' : 'tee');
  const own = (typeof PLAYER !== 'undefined' && a === PLAYER) || st || typeof SKINS === 'undefined' || !SKINS.includes(a.skin);
  const f = {hs, top, bottom:a.skirt ? 'skirt' : 'pants', bag:!!a.student, scarf:!!a.student,
    skin:own ? v81cNearest(a.skin || '#f2c9a0', 'SKINR') : ['fair', 'light', 'light', 'tan', 'fair', 'brown', 'tan', 'light'][(seed >>> 5) & 7],
    hair:v81cNearest(a.hair || '#1a1a1a', 'RAMPS'), shirt:team ? (team === 'L' ? 'red' : 'blue') : v81cNearest(a.shirt || '#f7f7f7', 'RAMPS'),
    pants:v81cNearest(a.pants || '#24356b', 'RAMPS'), bagC:v81cNearest(a.bag || '#3d7bff', 'RAMPS'), shoe:a.aodai ? 'white' : ['black', 'black', 'white', 'brown'][(seed >>> 7) & 3]};
  const key = [f.hs, f.top, f.bottom, f.bag ? 1 : 0, f.scarf ? 1 : 0, f.skin, f.hair, f.shirt, f.pants, f.bagC, f.shoe].join('|');
  let look = V81C.looks.get(key);
  if(!look){ if(V81C.looks.size > 240){ V81C.looks.clear(); V81C.cells.clear(); } V81C.uid = (V81C.uid || 0) + 1; look = Object.assign(f, {key, id:V81C.uid, sheet:null}); V81C.looks.set(key, look); }
  a._v81L = {look, k0:a.shirt, k1:a.pants, k2:a.skin, k3:a.hair, k4:a.bag, k5:st ? st.hs : '', k6:v81cFlags(a), k7:team};
  a._v81h = seed;
  return look;
}
// ---------- ghép tấm 1:1: 24 ô (4 hướng × 6 dáng) + 4 ô tóc trước + 4 ô bơi (nửa trên) ----------
function v81cSheet(look){
  const t0 = performance.now(), M = V81C_MAP, CW = M.CW, CH = M.CH, NC = 32, DW = NC*CW, dst = new Uint32Array(DW*CH), A = V81C.A, AW = V81C.AW;
  const lut = new Map(), put = (hold, ramp) => hold.forEach((h, i) => lut.set(v81cU32(h), v81cU32(ramp[i])));
  put(M.HOLD.skin, M.SKINR[look.skin]); put(M.HOLD.hair, M.RAMPS[look.hair]); put(M.HOLD.shirt, M.RAMPS[look.shirt]); put(M.HOLD.pants, M.RAMPS[look.pants]);
  put(M.HOLD.bag, M.RAMPS[look.bagC]); put(M.HOLD.shoe, M.SHOER[look.shoe]);
  const blit = (name, col, off) => { const idx = M.cells[name]; if(idx == null) return; const sx = (idx % M.COLS)*CW, sy = Math.floor(idx/M.COLS)*CH, dx = col*CW;
    for(let y = 0; y < CH; y++){ const ty = y + off; if(ty < 0 || ty >= CH) continue; const so = (sy + y)*AW + sx, to = ty*DW + dx;
      for(let x = 0; x < CW; x++){ const s = A[so + x]; if(!s) continue; if((s >>> 24) !== 255){ if(!dst[to + x]) dst[to + x] = s; continue; } const d = lut.get(s); dst[to + x] = d === undefined ? s : d; } } };
  V81C.DIRS.forEach((d, di) => {
    M.POSES.forEach((P, pi) => { const col = di*6 + pi, off = P[2];
      blit('sh', col, 0); if(d !== 'u') blit(`HB.${look.hs}.${d}`, col, off); blit(`L.${look.bottom}.${d}.${P[0]}`, col, 0); blit(`B.${look.top}.${d}.${P[1]}`, col, off);
      if(look.scarf) blit(`K.${d}`, col, off); if(look.bag) blit(`G.${d}`, col, off); });
    blit(`HF.${look.hs}.${d}`, 24 + di, 0);
    const sw = 28 + di; if(d !== 'u') blit(`HB.${look.hs}.${d}`, sw, 0); blit(`B.${look.top}.${d}.0`, sw, 0); if(look.scarf) blit(`K.${d}`, sw, 0);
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
  if((a.shocked && t < a.shocked) || (a.getUpT && t - a.getUpT < 1) || (typeof PLAYER !== 'undefined' && a === PLAYER && typeof V79K !== 'undefined' && V79K.jt >= 0)) return 2;
  if(typeof clock === 'number' && (clock < 330 || clock >= 1290)) return 3;
  if(a._v81tk !== task){ a._v81tk = task; a._v81th = V81C_HAPPY.test(task); }
  if(a._v81th || (typeof festival !== 'undefined' && festival)) return 1;
  return ((t*1000 + (a._v81h || 0)) % 4236) < 162 ? 4 : 0;
}
function v81cPose(a){
  if(a.moving) return 2 + (Math.floor(a.walk || 0) & 3);
  const t = typeof realT === 'number' ? realT : 0; return ((t*1000 + ((a._v81h || 0) >>> 9)) % 2618) < 1309 ? 0 : 1;
}
// ---------- khung cuối: phóng ×K (cùng cỡ v66c → drawBody của v66c vẽ y như cũ) ----------
function v81cCell(look, di, pose, ex, gl, swim){
  const key = look.id*4096 + di*1024 + pose*128 + ex*16 + (gl ? 2 : 0) + (swim ? 1 : 0); let c = V81C.cells.get(key); if(c) return c;
  if(!look.sheet){ if(V81C.built >= 8) return null; v81cSheet(look); }   // ≤ 8 tấm mới mỗi khung (~1,3 ms/tấm); phần lớn đã ghép sẵn ngầm (v81cWarm)
  if(V81C.cells.size >= V81C.MAXC){ let k = 0; for(const kk of V81C.cells.keys()){ V81C.cells.delete(kk); if(++k >= 270) break; } }
  const M = V81C_MAP, K = V81C.K, CW = M.CW, CH = M.CH, d = V81C.DIRS[di], off = swim ? -6 : M.POSES[pose][2];
  c = document.createElement('canvas'); c.width = CW*K; c.height = CH*K; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const at = (name, o) => { const idx = M.cells[name]; if(idx == null) return; g.drawImage(V81C.img, (idx % M.COLS)*CW, Math.floor(idx/M.COLS)*CH, CW, CH, 0, o*K, CW*K, CH*K); };
  g.drawImage(look.sheet, (swim ? 28 + di : di*6 + pose)*CW, 0, CW, CH, 0, swim ? off*K : 0, CW*K, CH*K);
  if(d !== 'u') at(`F.${V81C.EX[ex]}.${d}`, off);
  g.drawImage(look.sheet, (24 + di)*CW, 0, CW, CH, 0, off*K, CW*K, CH*K);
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
const v81cEX0 = v66cExtras;
v66cExtras = function(a, by){
  if(V81C.last !== a) return v81cEX0.apply(this, arguments);
  V81C.last = null; V81C.cur = a; try { return v81cEX0.call(this, a, V81C.lastOff); } finally { V81C.cur = null; }
};
// tóc tủ đồ: v81c đã vẽ 4 hướng → bỏ phần tóc nhìn ngang của drawStyle; quay lưng thì không vẽ kính râm
const v81cDS0 = drawStyle;
drawStyle = function(a, by){
  const L = a && a.style; if(!L || V81C.cur !== a) return v81cDS0.apply(this, arguments);
  const hs = L.hs, acc = L.acc;
  if(hs) L.hs = '';
  if(V81C.lastDir === 'u' && Array.isArray(acc) && acc.includes('sunglass')){ if(!L._v81acc || L._v81acc.src !== acc) L._v81acc = Object.assign(acc.filter(k => k !== 'sunglass'), {src:acc}); L.acc = L._v81acc; }
  try { return v81cDS0.apply(this, arguments); } finally { L.hs = hs; L.acc = acc; }
};
// ghép sẵn ngầm: mỗi 1618 ms ghép tối đa 6 tấm cho người đang hiện trên đảo → lúc vẽ gần như không phải ghép
function v81cWarm(){
  if(!V81C.on || typeof agents === 'undefined' || !agents) return; let k = 0;
  for(const a of agents){ if(k >= 6) break; if(!a || !a.visible || a.lion) continue; try { const l = v81cLook(a); if(!l.sheet){ v81cSheet(l); k++; } } catch(e){ return; } }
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
