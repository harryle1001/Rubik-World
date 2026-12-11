// ================= v83n · BỘ THIÊN NHIÊN FLOW phủ khắp đảo (lõi) =================
// Vật thiên nhiên pixel-art làm trong Flow, nằm trong atlas khu 'nature' (assets/art-v83/nature.png, khoá trong atlas.json).
// Rải 1 lần theo hạt giống cố định (ai chơi cũng thấy cùng một đảo), nướng vật tĩnh vào nền đảo qua v46Paint;
// thú vật (bướm, chim, thỏ, ếch, vịt…) vẽ mỗi khung có cử động nhẹ (tối đa 26 con/khung, máy yếu đứng yên);
// cây cao che nhân vật đi phía sau theo thứ tự y (chỉ vẽ lại cây đang che nhân vật trên màn hình).
// Đảo chia SINH CẢNH theo ô 610 px (= 377·φ) uốn cong + chuyển tiếp mềm: rừng (lõi dày – rìa thưa) · đồng cỏ hoa (vạt)
// · bãi đá (ổ) · nhiệt đới · ven nước (quanh ao/hồ/đầm sen) + vành bãi biển.
// Tránh: các khu (V46.Z + khu mới v83f), quảng trường + cổng trường, đường, công trình lớn, cây/hoa nền đã có (V46T.deco, v78w), và lẫn nhau.
// Thử: __dbg("v83nDem()") đếm vật theo sinh cảnh · ?nov83n tắt lớp · __dbg("v83nLai()") rải + nướng lại.
const V83N_PHI = 1.61803;
const V83N = {list:null, anim:null, animGrid:null, tallGrid:null, occ:[], occI:0, drawnAnim:0, seed:8301, cell:110, bio:610, on:true, n:{}, req:0};
// bảng sinh cảnh: [tên, trọng số, r chiếm chỗ (px), 'm' nếu có bản theo mùa]
const V83N_BIO = {
  rung:   [['cay-soi', 8, 26, 'm'], ['cay-bang', 5, 26, 'm'], ['cay-thong', 6, 20], ['cay-da', 2, 42], ['cay-anh-dao', 2, 24, 'm'], ['bui-xanh', 6, 14], ['duong-xi', 5, 10], ['nam-do', 3, 6], ['nam-nau', 3, 6],
           ['goc-cay', 2, 12], ['khuc-go', 2, 16], ['soc', 2, 7], ['chim-se', 2, 6], ['huou', 1, 14], ['to-chim', 1, 8]],
  dongco: [['hoa-cuc', 8, 7], ['hoa-huong-duong', 4, 9], ['hoa-tim', 6, 7], ['bui-hoa-hong', 4, 14], ['bui-hoa-vang', 4, 14], ['co-cao', 8, 8], ['buom', 4, 5], ['ong', 2, 5], ['tho', 2, 8], ['chuon-chuon', 2, 5],
           ['cay-phuong', 2, 26, 'm'], ['bui-qua', 2, 12, 'm'], ['boi-co-kho', 1, 16]],
  da:     [['da-lon', 5, 24], ['da-vua', 7, 14], ['da-nho', 8, 7], ['cum-da-reu', 4, 18], ['duong-xi', 4, 10], ['co-cao', 4, 8], ['cay-thong', 3, 20], ['than-lan', 1, 6], ['hang-da', 1, 34], ['hoa-da', 3, 6]],
  nhiet:  [['bui-tre', 6, 22], ['cay-chuoi', 6, 18], ['cay-dua', 3, 18], ['cay-cau', 3, 12], ['bui-rang', 5, 12], ['hoa-dam-but', 4, 12], ['hoa-giay', 3, 16], ['chim-vet', 1, 7], ['buom', 3, 5], ['khi', 1, 9]],
  nuoc:   [['khom-lau', 8, 14], ['co-lau', 6, 10], ['ech', 3, 5], ['vit', 3, 8], ['co-trang', 2, 9], ['da-vua', 3, 14], ['cay-lieu', 3, 26, 'm'], ['hoa-sung', 3, 9], ['chuon-chuon', 3, 5], ['rua', 1, 8], ['vung-nuoc', 2, 22]],
  bien:   [['cay-dua', 5, 18], ['vo-so', 7, 5], ['sao-bien', 4, 6], ['cua', 3, 6], ['da-nho', 4, 7], ['rong-bien', 3, 8], ['khuc-go-troi', 2, 16], ['rua-bien', 1, 10], ['hai-au', 2, 7], ['lau-dai-cat', 1, 12]]
};
// mật độ gốc mỗi ô 110 px (kết hợp rải cụm để vùng trống tự nhiên ≈ 61.8% = 1/φ)
const V83N_DENS = {rung:.55, dongco:.424, da:.382, nhiet:.45, nuoc:.618, bien:.262};
const V83N_WATER = ['pond', 'lake', 'lotus'];
const V83N_WATER_PAD = new Set(['pond', 'lake', 'lotus', 'pool', 'zen', 'botanic', 'garden', 'harbor']);
// thú vật tách khỏi nền nướng: [kiểu cử động: fly | hop | idle]
const V83N_ANIM = {
  buom:'fly', ong:'fly', 'chuon-chuon':'fly', 'chim-se':'fly', 'chim-vet':'fly', 'hai-au':'fly',
  tho:'hop', ech:'hop', soc:'hop', khi:'hop',
  vit:'idle', 'co-trang':'idle', huou:'idle', rua:'idle', 'rua-bien':'idle', cua:'idle', 'than-lan':'idle'
};
// cây cao / vật lớn có thể che nhân vật đi phía sau
const V83N_TALL = new Set(['cay-soi', 'cay-bang', 'cay-thong', 'cay-da', 'cay-anh-dao', 'cay-phuong', 'cay-chuoi', 'cay-dua', 'cay-cau', 'cay-lieu', 'bui-tre', 'hang-da']);
// vật phẳng trên mặt đất không vẽ bóng elip
const V83N_NO_SHAD = new Set(['vung-nuoc', 'hoa-sung', 'rong-bien', 'vo-so', 'sao-bien', 'boi-co-kho']);
// nhóm vật đi kèm để tạo cụm tự nhiên (rừng, vạt hoa, ổ đá, khóm lau...)
const V83N_SUB = {
  rung:   [['bui-xanh', 6, 14], ['duong-xi', 7, 10], ['nam-do', 4, 6], ['nam-nau', 4, 6], ['goc-cay', 2, 12], ['khuc-go', 2, 16]],
  dongco: [['hoa-cuc', 8, 6], ['hoa-tim', 7, 6], ['hoa-huong-duong', 4, 8], ['co-cao', 7, 7]],
  da:     [['da-vua', 6, 13], ['da-nho', 9, 7], ['hoa-da', 4, 6], ['duong-xi', 4, 9]],
  nhiet:  [['bui-rang', 6, 12], ['hoa-dam-but', 5, 11], ['hoa-giay', 4, 14], ['cay-chuoi', 3, 16]],
  nuoc:   [['khom-lau', 7, 13], ['co-lau', 8, 9], ['da-vua', 3, 13], ['hoa-sung', 3, 9]],
  bien:   [['vo-so', 8, 5], ['sao-bien', 5, 6], ['da-nho', 5, 7], ['rong-bien', 4, 8]]
};
const V83N_MAX_ANIM = 26;

function v83nHash(a, b, s){ let h = (a*374761393 + b*668265263 + s*974711) | 0; h = (h ^ (h >>> 13))*1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0)/4294967296; }
function v83nNoise(x, y, s){
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx*fx*(3 - 2*fx), v = fy*fy*(3 - 2*fy);
  const a = v83nHash(ix, iy, s), b = v83nHash(ix + 1, iy, s), c = v83nHash(ix, iy + 1, s), d = v83nHash(ix + 1, iy + 1, s);
  return (a + (b - a)*u) + ((c + (d - c)*u) - (a + (b - a)*u))*v;
}
function v83nBioCell(gx, gy){
  const u = v83nHash(gx, gy, V83N.seed);
  return u < .382 ? 'rung' : u < .618 ? 'dongco' : u < .786 ? 'nhiet' : 'da';
}
// sinh cảnh tại (x, y) toạ độ đảo; null = không rải. Uốn ranh giới + chuyển tiếp mềm quanh ô 610 px
function v83nBio(x, y){
  const L = V46L, r = Math.hypot(x - L.CX, y - L.CY);
  if(r > L.ISLAND - 58 || r < 340) return null;
  if(r > L.GRASS + 26) return 'bien';
  if(r > L.GRASS - 42) return null;
  for(const id of V83N_WATER){
    const z = V46.ZI[id]; if(!z) continue;
    const dx = Math.max(z.n.x0 - x, 0, x - z.n.x1), dy = Math.max(z.n.y0 - y, 0, y - z.n.y1), d = Math.hypot(dx, dy);
    if(d < 144) return 'nuoc';
    if(d < 262){ const t = (d - 144)/118, p = 1 - t*t*(3 - 2*t); if(v83nHash(Math.floor(x/42), Math.floor(y/42), V83N.seed + 31) < p) return 'nuoc'; }
  }
  const B = V83N.bio;
  const wx = x + (v83nNoise(x/377, y/377, V83N.seed + 11) - .5)*220 + (v83nNoise(x/144, y/144, V83N.seed + 12) - .5)*68;
  const wy = y + (v83nNoise(x/377, y/377, V83N.seed + 13) - .5)*220 + (v83nNoise(x/144, y/144, V83N.seed + 14) - .5)*68;
  const cx = Math.floor(wx/B), cy = Math.floor(wy/B);
  let d1 = 1e18, d2 = 1e18, b1 = 'rung', b2 = 'rung';
  for(let j = cy - 1; j <= cy + 1; j++) for(let i = cx - 1; i <= cx + 1; i++){
    const px = (i + .191 + .618*v83nHash(i, j, V83N.seed + 15))*B;
    const py = (j + .191 + .618*v83nHash(i, j, V83N.seed + 16))*B;
    const d = (wx - px)**2 + (wy - py)**2;
    if(d < d1){ d2 = d1; b2 = b1; d1 = d; b1 = v83nBioCell(i, j); }
    else if(d < d2){ d2 = d; b2 = v83nBioCell(i, j); }
  }
  if(b1 !== b2){
    const gap = Math.sqrt(d2) - Math.sqrt(d1);
    if(gap < 178){
      const t = gap/178, p = .5 + .5*(t*t*(3 - 2*t));
      if(v83nHash(Math.floor(x/68), Math.floor(y/68), V83N.seed + 17) > p) return b2;
    }
  }
  return b1;
}
function v83nPick(tab, u){ let s = 0; for(const t of tab) s += t[1]; u *= s; for(const t of tab){ if((u -= t[1]) <= 0) return t; } return tab[tab.length - 1]; }
function v83nHasSpr(A, k){ return !!(A[k] || A[k + '-ha'] || A[k + '-xuan'] || A[k + '-thu'] || A[k + '-dong']); }
function v83nSpr(A, k, m, se){ return (m && A[k + '-' + se]) || A[k] || A[k + '-ha'] || A[k + '-xuan'] || A[k + '-thu'] || A[k + '-dong']; }

function v83nBuild(){
  if(V83N.list) return V83N.list;
  const A = typeof V83F === 'object' && V83F.at && V83F.at.nature;
  if(!A || !V46.ready || !V83F.img.nature) return null;
  const L = V46L, C = V83N.cell, out = [], anim = [], G = new Map(), cs = 64, n = {};
  const animGrid = new Map(), tallGrid = new Map();
  const putGrid = (M, csz, x, y, o) => { const k = Math.floor(x/csz) + ',' + Math.floor(y/csz); let a = M.get(k); if(!a) M.set(k, a = []); a.push(o); };
  const add = (x, y, r) => putGrid(G, cs, x, y, [x, y, r]);
  const free = (x, y, r) => {
    const gx = Math.floor(x/cs), gy = Math.floor(y/cs);
    for(let i = gx - 2; i <= gx + 2; i++) for(let j = gy - 2; j <= gy + 2; j++){
      const a = G.get(i + ',' + j);
      if(a) for(const o of a) if((o[0] - x)**2 + (o[1] - y)**2 < (o[2] + r)**2) return false;
    }
    return true;
  };
  // chỗ đã có vật của lớp cũ (cây, bụi, đèn, biển chỉ đường, cây ăn quả, đá, gốc cây, lều trại — không chặn bởi cỏ/sỏi li ti)
  try { (V46T.deco || []).forEach(t => { if(t.k < 3 || t.k >= 8) add(t.x, t.y, t.k < 3 ? 24 : t.k === 9 ? 40 : 18); }); } catch(e){}
  try { if(typeof v78wdBuild === 'function' && !V78WD.list) v78wdBuild(); } catch(e){}
  try { if(Array.isArray(V46T.lamps)) V46T.lamps.forEach(p => add(p[0], p[1], 20)); } catch(e){}
  try { if(typeof V78WD === 'object' && V78WD.list) V78WD.list.forEach(t => { if(t.k === 'fruit' || t.k === 'berry' || t.k === 'rocks' || t.k === 'stump' || t.k === 'camp') add(t.x, t.y, t.r || 14); }); } catch(e){}
  // công trình lớn + khu V46.Z + khu mới v83f + cổng trường (đưa vào lưới ô 512 px để tra nhanh)
  const obGrid = new Map(), box = (b, p) => {
    if(!b || b.x1 <= b.x0) return;
    const r = [b.x0 - p, b.y0 - p, b.x1 + p, b.y1 + p];
    const gx0 = Math.floor(r[0]/512), gx1 = Math.floor(r[2]/512), gy0 = Math.floor(r[1]/512), gy1 = Math.floor(r[3]/512);
    for(let gy = gy0; gy <= gy1; gy++) for(let gx = gx0; gx <= gx1; gx++) putGrid(obGrid, 512, gx*512 + 1, gy*512 + 1, r);
  };
  try { if(typeof v66tGeo === 'function') box(v66tGeo().box, 110); } catch(e){}
  try { if(typeof v51tGeo === 'function') box(v51tGeo(), 110); } catch(e){}
  try { if(typeof v53cIds === 'function') v53cIds().forEach(i => box(v53cGeo(i), 110)); } catch(e){}
  try { if(typeof V64S === 'object' && V64S.block) V64S.block.forEach(b => box(b, 68)); } catch(e){}
  try { if(typeof v70eGeo === 'function'){ const g = v70eGeo(); box({x0:g.cx - g.R, y0:g.cy - g.R, x1:g.cx + g.R, y1:g.cy + g.R}, 68); } } catch(e){}
  try { if(typeof v46Gate === 'function'){ const g = v46Gate(); box({x0:g[0] - 110, y0:g[1] - 104, x1:g[0] + 110, y1:g[1] + 20}, 16); } } catch(e){}
  try { for(const z of V46.Z) box(z.n, V83N_WATER_PAD.has(z.id) ? 16 : 10); } catch(e){}
  try { for(const id in V83F.khu){ if(!V46.ZI[id]) box(v83fRect(id), 42); } } catch(e){}

  const hit = (x, y, hw, hh) => {
    const gx0 = Math.floor((x - hw)/512), gx1 = Math.floor((x + hw)/512), gy0 = Math.floor((y - hh)/512), gy1 = Math.floor((y + 6)/512);
    for(let gy = gy0; gy <= gy1; gy++) for(let gx = gx0; gx <= gx1; gx++){
      const a = obGrid.get(gx + ',' + gy); if(!a) continue;
      for(const b of a) if(x + hw > b[0] && x - hw < b[2] && y + 6 > b[1] && y - hh < b[3]) return true;
    }
    return false;
  };
  const road = (x, y, m) => typeof v78wdRoad === 'function' && v78wdRoad(x, y, m);
  // cầu (V52W): không mọc cây đè lên cầu
  const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx*dx + dy*dy, u = l ? Math.max(0, Math.min(1, ((px - ax)*dx + (py - ay)*dy)/l)) : 0; return Math.hypot(px - (ax + u*dx), py - (ay + u*dy)); };
  const bridge = (x, y, r) => {
    if(typeof V52W !== 'object' || !Array.isArray(V52W.bridges)) return false;
    for(const b of V52W.bridges){
      if(x < b.bx0 - 64 - r || x > b.bx1 + 64 + r || y < b.by0 - 64 - r || y > b.by1 + 80 + r) continue;
      const P = b.P; for(let i = 1; i < P.length; i++) if(segD(x, y, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]) < 64 + r) return true;
    }
    return false;
  };
  const maxR = L.ISLAND - 42;

  const tryPlace = (k, m, r, x, y, b, lat) => {
    const q = v83nSpr(A.spr, k, m, 'ha'); if(!q) return false;
    const hw = Math.max(r, Math.ceil(q[2]/2) + 2), hh = Math.max(r*2, q[3] + 2);
    const dist = Math.hypot(x - L.CX, y - L.CY);
    if(dist + r > maxR || dist < 340) return false;
    if(b !== 'bien' && dist > L.GRASS - 26) return false;
    if(b === 'bien' && dist < L.GRASS + 16) return false;
    if(!free(x, y, r) || road(x, y, Math.max(r, hw) + 34) || hit(x, y, hw, hh) || bridge(x, y, r)) return false;
    const ak = V83N_ANIM[k];
    if(ak){
      const it = {k, ak, x, y, r, lat, b, ph:v83nHash(x, y, V83N.seed + 41)*Math.PI*2};
      anim.push(it); putGrid(animGrid, 512, x, y, it);
    } else {
      const tall = V83N_TALL.has(k);
      const it = {k, m, tall, x, y, r, lat, b};
      out.push(it);
      if(tall) putGrid(tallGrid, 256, x, y, it);
    }
    add(x, y, r);
    n[b] = (n[b] || 0) + 1;
    return true;
  };

  const R = L.ISLAND, i0 = Math.floor((L.CX - R)/C), i1 = Math.ceil((L.CX + R)/C), j0 = Math.floor((L.CY - R)/C), j1 = Math.ceil((L.CY + R)/C);
  for(let j = j0; j <= j1; j++) for(let i = i0; i <= i1; i++){
    const x = Math.round((i + .15 + .7*v83nHash(i, j, V83N.seed + 1))*C);
    const y = Math.round((j + .15 + .7*v83nHash(i, j, V83N.seed + 2))*C);
    const dist = Math.hypot(x - L.CX, y - L.CY); if(dist > maxR || dist < 340) continue;
    const b = v83nBio(x, y); if(!b) continue;
    // lõi dày – rìa thưa theo nhiễu vĩ mô 233 px
    const core = v83nNoise(x/233, y/233, V83N.seed + 19);
    const dens = V83N_DENS[b]*(.618 + .764*core);
    if(v83nHash(i, j, V83N.seed + 3) > dens) continue;
    const t = v83nPick(V83N_BIO[b], v83nHash(i, j, V83N.seed + 4));
    if(!v83nHasSpr(A.spr, t[0])) continue;
    const lat = v83nHash(i, j, V83N.seed + 5) < .5;
    if(!tryPlace(t[0], t[3] === 'm', t[2], x, y, b, lat)) continue;
    // rải thành cụm tự nhiên quanh tâm (rừng: cây + bụi/dương xỉ/nấm; đồng cỏ: vạt hoa; đá: ổ đá; nước: khóm lau)
    const isAnim = !!V83N_ANIM[t[0]];
    if(isAnim) continue;
    let cnt = 0;
    if(b === 'rung') cnt = core > .5 ? 2 + Math.floor(v83nHash(i, j, V83N.seed + 6)*4) : (core > .35 ? 1 + Math.floor(v83nHash(i, j, V83N.seed + 6)*2) : 0);
    else if(b === 'dongco') cnt = t[2] <= 14 ? 3 + Math.floor(v83nHash(i, j, V83N.seed + 6)*5) : 2;
    else if(b === 'da') cnt = t[2] >= 14 ? 2 + Math.floor(v83nHash(i, j, V83N.seed + 6)*4) : 1;
    else if(b === 'nuoc') cnt = 2 + Math.floor(v83nHash(i, j, V83N.seed + 6)*3);
    else if(b === 'nhiet') cnt = 2 + Math.floor(v83nHash(i, j, V83N.seed + 6)*3);
    else if(b === 'bien') cnt = t[2] <= 12 ? 1 + Math.floor(v83nHash(i, j, V83N.seed + 6)*2) : 0;
    const subTab = V83N_SUB[b];
    for(let c = 0; c < cnt; c++){
      const ang = v83nHash(i*17 + c, j*31, V83N.seed + 7)*Math.PI*2;
      const dist = (t[2] >= 18 ? 26 : 16) + v83nHash(i*13, j*23 + c, V83N.seed + 8)*(t[2] >= 18 ? 42 : 26);
      const sx = Math.round(x + Math.cos(ang)*dist), sy = Math.round(y + Math.sin(ang)*dist*.76);
      // hoa cùng loại thành vạt, rừng có cây nhỏ/bụi, đá thành ổ đá nhỏ
      let st = null;
      if(b === 'dongco' && t[2] <= 9 && v83nHash(i + c, j, V83N.seed + 9) < .618) st = t;
      else if(b === 'rung' && core > .618 && c === 0 && t[2] >= 20 && v83nHash(i + c, j, V83N.seed + 9) < .5) st = v83nPick(V83N_BIO.rung, v83nHash(i, j + c, V83N.seed + 10));
      else st = v83nPick(subTab, v83nHash(i + c*3, j - c*5, V83N.seed + 10));
      if(!st || !v83nHasSpr(A.spr, st[0]) || V83N_ANIM[st[0]]) continue;
      tryPlace(st[0], st[3] === 'm', st[2], sx, sy, b, v83nHash(i + c, j + c, V83N.seed + 18) < .5);
    }
  }
  out.sort((a, b) => a.y - b.y);
  V83N.n = n; V83N.anim = anim; V83N.animGrid = animGrid; V83N.tallGrid = tallGrid;
  return V83N.list = out;
}

function v83nDrawOne(g, im, q, x, y, lat, shad, sy){
  if(shad){ g.fillStyle = 'rgba(40,30,20,.16)'; g.beginPath(); g.ellipse(x, y - 1, q[2]*.5/V83N_PHI + 2, Math.max(2, q[2]*.1), 0, 0, Math.PI*2); g.fill(); }
  const h = sy ? Math.max(1, Math.round(q[3]*sy)) : q[3];
  const dx = Math.round(x - q[2]/2), dy = Math.round(y - h);
  if(lat){ g.save(); g.translate(dx + q[2], dy); g.scale(-1, 1); g.drawImage(im, q[0], q[1], q[2], q[3], 0, 0, q[2], h); g.restore(); }
  else g.drawImage(im, q[0], q[1], q[2], q[3], dx, dy, q[2], h);
}

function v83nPaint(g, x0, y0, w, h, lod){
  if(!V83N.on) return;
  if(typeof V80A === 'object' && V80A.ok && V80A.defer) return;
  const Ls = v83nBuild(); if(!Ls || !Ls.length) return;
  const A = V83F.at.nature.spr, im = V83F.img.nature, x1 = x0 + w, y1 = y0 + h, se = typeof season === 'string' ? season : 'ha';
  const ys = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  for(const t of Ls){
    const q = v83nSpr(A, t.k, t.m, se); if(!q) continue;
    if(lod === 2 && q[3] < 42) continue; if(lod === 1 && q[3] < 10) continue;
    const hw = q[2]*.5 + 4;
    if(t.x + hw < x0 || t.x - hw > x1 || t.y + 6 < y0 || t.y - q[3] - 2 > y1) continue;
    v83nDrawOne(g, im, q, t.x, t.y, t.lat, lod !== 2 && q[3] > 10 && !V83N_NO_SHAD.has(t.k), 0);
  }
  g.imageSmoothingEnabled = ys;
}

// vẽ thú vật mỗi khung hình (tách khỏi nền nướng; tối đa 26 con trong khung nhìn; điện thoại yếu đứng yên)
function v83nPaintAnim(VBn){
  V83N.drawnAnim = 0;
  if(!V83N.on || !V83N.animGrid || typeof cam !== 'object' || cam.z < .35) return;
  const A = V83F.at && V83F.at.nature && V83F.at.nature.spr, im = V83F.img && V83F.img.nature; if(!A || !im) return;
  const gx0 = Math.floor((VBn.x0 - 26)/512), gx1 = Math.floor((VBn.x1 + 26)/512), gy0 = Math.floor((VBn.y0 - 26)/512), gy1 = Math.floor((VBn.y1 + 26)/512);
  let vis = [];
  for(let gy = gy0; gy <= gy1; gy++) for(let gx = gx0; gx <= gx1; gx++){
    const cell = V83N.animGrid.get(gx + ',' + gy); if(!cell) continue;
    for(const t of cell) if(t.x >= VBn.x0 - 26 && t.x <= VBn.x1 + 26 && t.y >= VBn.y0 - 26 && t.y <= VBn.y1 + 26) vis.push(t);
  }
  if(!vis.length) return;
  if(vis.length > V83N_MAX_ANIM){
    vis.sort((a, b) => ((a.x - cam.x)**2 + (a.y - cam.y)**2) - ((b.x - cam.x)**2 + (b.y - cam.y)**2));
    vis.length = V83N_MAX_ANIM;
  }
  vis.sort((a, b) => a.y - b.y);
  V83N.drawnAnim = vis.length;
  const still = (typeof RM === 'object' && RM && RM.matches) || (typeof V70F === 'object' && V70F && V70F.q === 0) || (typeof V60T_M === 'object' && V60T_M && V60T_M.slow);
  const rt = typeof realT === 'number' ? realT : 0;
  const ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  for(const t of vis){
    const q = A[t.k]; if(!q) continue;
    let dx = 0, dy = 0, sy = 0, lat = t.lat;
    if(!still){
      const ph = t.ph;
      if(t.ak === 'fly'){
        const s = Math.sin(rt*1.618 + ph), c = Math.cos(rt*1.618 + ph);
        dx = c*10; dy = -4 + Math.sin(rt*2.618 + ph)*4; sy = .85 + .15*Math.sin(rt*16 + ph);
        if(s > 0) lat = !t.lat;
      } else if(t.ak === 'hop'){
        const cy = (rt*.618 + ph) % 2.618;
        if(cy < .424){ const u = cy/.424; dy = -Math.sin(u*Math.PI)*6; dx = Math.sin(ph*7)*4*u; }
      } else {
        const amp = (t.k === 'cua' || t.k === 'vit') ? 5 : 2;
        dx = Math.sin(rt*.618 + ph)*amp; dy = Math.sin(rt*1.618 + ph);
        if(Math.cos(rt*.618 + ph) < 0) lat = !t.lat;
      }
    }
    if(q[3] > 6){ ctx.fillStyle = 'rgba(40,30,20,.16)'; ctx.beginPath(); ctx.ellipse(t.x + dx, t.y - 1, q[2]*.42 + 1, Math.max(1.5, q[2]*.1), 0, 0, Math.PI*2); ctx.fill(); }
    v83nDrawOne(ctx, im, q, t.x + dx, t.y + dy, lat, false, sy);
  }
  ctx.imageSmoothingEnabled = ys;
}

// chuẩn bị danh sách cây cao cần vẽ đè khi có nhân vật ngoài khu đi phía sau
function v83nPrepOcc(VBn){
  V83N.occ.length = 0; V83N.occI = 0;
  if(!V83N.on || !V83N.tallGrid || typeof cam !== 'object' || cam.z < .35 || typeof agents === 'undefined') return;
  const A = V83F.at && V83F.at.nature && V83F.at.nature.spr; if(!A) return;
  const se = typeof season === 'string' ? season : 'ha', seen = new Set();
  for(const a of agents){
    if(!a || !a.visible || a.inSub || !v46Raw(a.x)) continue;
    const p = v46Pos(a), px = p[0], py = p[1];
    if(px < VBn.x0 || px > VBn.x1 || py < VBn.y0 || py > VBn.y1) continue;
    const gx = Math.floor(px/256), gy = Math.floor(py/256);
    for(let j = gy; j <= gy + 1; j++) for(let i = gx - 1; i <= gx + 1; i++){
      const cell = V83N.tallGrid.get(i + ',' + j); if(!cell) continue;
      for(const t of cell){
        if(seen.has(t) || py >= t.y) continue;
        const q = v83nSpr(A, t.k, t.m, se); if(!q) continue;
        if(Math.abs(px - t.x) < q[2]*.5 + 16 && py > t.y - q[3] - 26){ seen.add(t); V83N.occ.push(t); }
      }
    }
  }
  if(V83N.occ.length > 1) V83N.occ.sort((a, b) => a.y - b.y);
}
function v83nFlushOcc(maxY){
  if(!V83N.occ.length || V83N.occI >= V83N.occ.length) return;
  const A = V83F.at && V83F.at.nature && V83F.at.nature.spr, im = V83F.img && V83F.img.nature; if(!A || !im) return;
  const se = typeof season === 'string' ? season : 'ha', ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  while(V83N.occI < V83N.occ.length && V83N.occ[V83N.occI].y <= maxY){
    const t = V83N.occ[V83N.occI++], q = v83nSpr(A, t.k, t.m, se);
    if(q) v83nDrawOne(ctx, im, q, t.x, t.y, t.lat, false, 0);
  }
  ctx.imageSmoothingEnabled = ys;
}

function v83nDem(){ v83nBuild(); return JSON.stringify(Object.assign({tong:V83N.list ? V83N.list.length : 0, thu:V83N.anim ? V83N.anim.length : 0}, V83N.n)); }
function v83nLai(){
  V83N.list = null; V83N.anim = null; V83N.animGrid = null; V83N.tallGrid = null;
  try { if(typeof v80aRebake === 'function') v80aRebake(); } catch(e){}
  try { V46T.L0.clear(); V46T.L1.clear(); V46T.ov = null; } catch(e){}
  try { if(typeof V60T_M === 'object'){ V60T_M.T.clear(); V60T_M.ngDirty = true; } } catch(e){}
  return v83nDem();
}
function v83nInit(){
  if(typeof v46Paint !== 'function' || typeof V83F !== 'object' || !V83F.on || /[?&]nov83n/.test(location.search)){ V83N.on = false; return; }
  const p0 = v46Paint; v46Paint = function(g, x0, y0, w, h, lod){ p0(g, x0, y0, w, h, lod); try { v83nPaint(g, x0, y0, w, h, lod); } catch(e){ console.warn('v83n paint', e); } };
  // vẽ sau khi v80aFinish kết thúc đổi màu ô nền → không bị v80aStrip uốn méo/nhiễu màu
  if(typeof v80aFinish === 'function'){
    const f0 = v80aFinish;
    v80aFinish = function(J){
      const r = f0.apply(this, arguments);
      try {
        if(V83N.on && J && J.g && J.M){
          const M = J.g.getTransform();
          J.g.setTransform(J.M[0], J.M[1], J.M[2], J.M[3], J.M[4], J.M[5]);
          const was = typeof V80A === 'object' ? V80A.defer : false;
          if(typeof V80A === 'object') V80A.defer = false;
          try { v83nPaint(J.g, J.x0, J.y0, J.w, J.h, J.lod); } finally { if(typeof V80A === 'object') V80A.defer = was; J.g.setTransform(M); }
        }
      } catch(e){ console.warn('v83n finish', e); }
      return r;
    };
  }
  // vẽ thú vật mỗi khung sau v46Shore + chuẩn bị danh sách cây cao che người
  if(typeof v46Shore === 'function'){
    const s0 = v46Shore;
    v46Shore = function(VBn){ const r = s0.apply(this, arguments); try { v83nPaintAnim(VBn); v83nPrepOcc(VBn); } catch(e){} return r; };
  }
  if(typeof v46DrawRaw === 'function'){
    const d0 = v46DrawRaw;
    v46DrawRaw = function(a){ try { v83nFlushOcc(v46Pos(a)[1]); } catch(e){} return d0.apply(this, arguments); };
  }
  if(typeof v47wWorld === 'function'){
    const w0 = v47wWorld;
    v47wWorld = function(VBn){ try { v83nFlushOcc(1e9); } catch(e){} return w0.apply(this, arguments); };
  }
  // atlas + ảnh 'nature' do lõi v83f nạp; có ảnh rồi mới rải, rồi nướng lại nền 1 lần
  const t = setInterval(() => {
    if(!V83F.at) return;
    if(!V83F.at.nature){ clearInterval(t); return; }
    if(!V83F.img.nature){
      if(!V83N.req && document.readyState === 'complete'){ // tải dần: chờ trang tải xong
        V83N.req = 1;
        const im = new Image();
        im.onload = () => { if(im.naturalWidth > 0){ V83F.img.nature = im; clearInterval(t); v83nLai(); } };
        im.onerror = () => clearInterval(t);
        im.src = V83F.dir + 'nature.png';
      }
      return;
    }
    clearInterval(t); v83nLai();
  }, 686);
}
if(typeof v83fInit === 'function'){ const v83nPrev = v83fInit; v83fInit = function(){ const r = v83nPrev.apply(this, arguments); try { v83nInit(); } catch(e){ console.warn('v83n', e); } return r; }; }
