// ================= v83f · ĐỒ HOẠ FLOW CHO TỪNG KHU (lõi) =================
// Vật pixel-art làm trong Google Flow, cắt sẵn bằng tools/art/v83-atlas.js → assets/art-v83/<khu>.png + atlas.json.
// Lõi này: nạp atlas; khu cũ → vật vẽ cùng lượt với người, xếp theo y (bọc extSprites); khu mới trên đất trống → nướng vào nền đảo
// (bọc v46Paint); thẻ cảnh khi bước vào khu.
// Chỗ đặt vật nằm ở các file dữ liệu js/ext/v83f-d-*.js (mỗi nhóm khu 1 file) — chỉ gọi v83fDat / v83fKhu:
//   v83fDat('rubik', [ ['ke-rubik', .12, .2], ['cay-chau', .9, .95, {s:1.2, lat:1}] ]);
//     tên vật = khoá trong atlas.json của khu đó; (u, v) = vị trí CHÂN vật (giữa đáy) theo tỉ lệ 0..1 trong
//     hình chữ nhật thật của khu (z.nr: u trái→phải, v trên→dưới; được phép hơi ra ngoài, vd -0.05 / 1.05)
//     tuỳ chọn: s cỡ (mặc định 1) · lat:1 lật ngang · bong:0 bỏ bóng · nen:1 vật nằm sát đất (thảm, vạch sân — luôn dưới chân người)
//               · tu:'khu-khac' lấy vật của khu khác
//   v83fKhu('playground', 'Sân chơi', dx, dy, w, h, {ic:'🛝', desc:'Cầu trượt, xích đu', cat:'park'})  → khu MỚI chưa có trong V46.Z:
//     tâm (dx, dy) tính từ tâm đảo, rộng w cao h; tự hiện trên bản đồ + danh sách đi tới (mapPlaces) với ic/desc/cat (mặc định 📍 · world)
// Thử trên localhost: __dbg("v83fDi('rubik')") đưa nhân vật tới khu · __dbg("v83fNap()") nướng lại nền sau khi sửa dữ liệu
// · __dbg("v83fTen('rubik')") liệt kê tên vật + cỡ · __dbg("v83fTrong(dx, dy, w, h)") đất đó có trống không · thêm ?nov83f vào địa chỉ để tắt cả lớp (so trước/sau).
const V83F_PHI = 1.61803;
const V83F = {dir:V90.on ? 'assets/art-v90/' : 'assets/art-v83/', at:null, img:{}, timg:{}, timgT:{}, winSpr:{}, winItems:null, lampItems:null, scanCv:null, dat:{}, khu:{}, list:null, on:true, cur:'', seen:{}, cardT:0, nen:null, nimg:{}, _baked:{}};
const V83F_TINT = {thu:'rgba(220,136,40,.15)', dong:'rgba(202,226,252,.22)'};
const V83F_BLD = /^(nha-|choi-|gian-hang-|leu-|chuong-|tram-cap-treo|cong-tam-quan|nha-kinh)/;
const V83F_LAMP = /^(cot-den|den-|day-den-long|lua-trai|bep-bbq)/;
function v83fSheet(src){
  const im = V83F.img[src]; if(!im) return null;
  const se = typeof season === 'string' ? season : 'ha', col = V83F_TINT[se];
  if(!col) return im;
  const k = src + '|' + se; if(V83F.timg[k]){ V83F.timgT[k] = typeof realT === 'number' ? realT : 0; return V83F.timg[k]; }
  for(const old in V83F.timg) if(old.startsWith(src + '|') && old !== k){ const oc = V83F.timg[old]; if(oc) oc.width = oc.height = 1; delete V83F.timg[old]; delete V83F.timgT[old]; }
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  V83F.timgT[k] = typeof realT === 'number' ? realT : 0;
  return (V83F.timg[k] = c);
}
function v83fWinSpr(t){
  const key = t.src + '|' + t.k; if(V83F.winSpr[key] !== undefined) return V83F.winSpr[key];
  const im = V83F.img[t.src]; if(!im){ return null; }
  const [sx, sy, sw, sh] = t.q;
  let sc = V83F.scanCv; if(!sc){ sc = V83F.scanCv = document.createElement('canvas'); }
  if(sc.width < sw || sc.height < sh){ sc.width = Math.max(256, sw); sc.height = Math.max(256, sh); }
  const sg = sc.getContext('2d', {willReadFrequently:true});
  sg.clearRect(0, 0, sw, sh); sg.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
  const d = sg.getImageData(0, 0, sw, sh).data;
  const c = document.createElement('canvas'); c.width = sw; c.height = sh; const g = c.getContext('2d');
  const y0 = Math.floor(sh*.28), y1 = Math.floor(sh*.88), x0 = Math.floor(sw*.1), x1 = Math.ceil(sw*.9);
  let hits = 0; g.fillStyle = '#ffdf73';
  for(let y = y0; y < y1; y++) for(let x = x0; x < x1; x++){
    const o = (y*sw + x)*4; if(d[o + 3] < 200) continue;
    const r = d[o], gr = d[o + 1], b = d[o + 2];
    if((b >= r + 14 && b >= gr - 4 && b < 238) || (r < 60 && gr < 68 && b < 92 && b - r >= 8) || (r > 210 && gr > 170 && b < 130)){
      g.fillRect(x, y, 1, 1); hits++;
    }
  }
  if(hits < 6){
    g.clearRect(0, 0, sw, sh);
    const gw = Math.max(4, Math.round(sw*.22)), gh = Math.max(4, Math.round(sh*.16));
    const gx = Math.round(sw/2 - gw/2), gy = Math.round(sh*.62 - gh/2);
    g.fillStyle = 'rgba(255,198,74,.42)'; g.fillRect(gx - 1, gy - 1, gw + 2, gh + 2);
    g.fillStyle = '#ffe588'; g.fillRect(gx, gy, gw, gh);
  }
  return (V83F.winSpr[key] = c);
}
function v83fNightPass(VBn){
  if(typeof FEED !== 'undefined' && FEED) return;
  const dl = typeof lightLevel === 'function' ? lightLevel() : 0; if(dl <= .12) return;
  const da = typeof v25Ramp === 'function' ? v25Ramp(typeof clock === 'number' ? clock : 720, 1080, 330) : Math.min(1, dl*1.6);
  if(da <= .04) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  const W = V83F.winItems, L = V83F.lampItems; let built = 0;
  if(W) for(let i = 0; i < W.length; i++){ const t = W[i];
    if(t.wx + t.w/2 < VBn.x0 || t.wx - t.w/2 > VBn.x1 || t.wy < VBn.y0 || t.wy - t.h > VBn.y1) continue;
    const key = t.src + '|' + t.k;
    if(V83F.winSpr[key] === undefined && built >= 1) continue;
    if(V83F.winSpr[key] === undefined) built++;
    const spr = v83fWinSpr(t); if(!spr) continue;
    ctx.globalAlpha = da*.8; const dx = Math.round(t.wx - t.w/2), dy = Math.round(t.wy - t.h);
    if(t.lat){ ctx.save(); ctx.translate(dx + t.w, dy); ctx.scale(-1, 1); ctx.drawImage(spr, 0, 0, t.w, t.h); ctx.restore(); }
    else ctx.drawImage(spr, dx, dy, t.w, t.h);
  }
  if(L) for(let i = 0; i < L.length; i++){ const p = L[i];
    if(p.wx + p.r < VBn.x0 || p.wx - p.r > VBn.x1 || p.wy + p.r < VBn.y0 || p.wy - p.r > VBn.y1) continue;
    ctx.globalAlpha = da*.65; ctx.fillStyle = p.red ? '#ff7b54' : p.fire ? '#ffaa44' : '#ffe484';
    ctx.beginPath(); ctx.arc(p.wx, p.wy, p.r*.42, 0, Math.PI*2); ctx.fill();
  }
  ctx.imageSmoothingEnabled = ys; ctx.restore();
}
function v83fDat(id, items){ (V83F.dat[id] = V83F.dat[id] || []).push(...items); V83F.list = null; }
function v83fKhu(id, name, dx, dy, w, h, o){ V83F.khu[id] = Object.assign({name, dx, dy, w, h}, o || {}); V83F.list = null; if(MAP && MAP.places) MAP.places.v83f = 0; }
// khu cũ (có trong V46.Z): vật nằm trong toạ độ CŨ của khu, vẽ mỗi khung cùng lượt với người (xếp theo y → người đi sau vật bị che đúng).
// khu mới (v83fKhu, đất trống trên đảo): vật nướng vào nền đảo (v46Paint).
function v83fZone(id){ const z = typeof V46 === 'object' && V46.ZI[id]; return z && !z.flip ? z : null; }
function v83fRect(id){
  const z = v83fZone(id); if(z) return {x0:z.o.x, x1:z.o.x + z.o.w, y0:z.o.y, y1:z.o.y + z.o.h};
  const k = V83F.khu[id]; if(!k) return null; const cx = V46L.CX + k.dx, cy = V46L.CY + k.dy;
  return {x0:cx - k.w/2, x1:cx + k.w/2, y0:cy - k.h/2, y1:cy + k.h/2};
}
function v83fName(id){ const k = V83F.khu[id]; if(k) return k.name; try { return (R[id] && R[id].name) || id; } catch(e){ return id; } }
function v83fBuild(){
  if(V83F.list) return V83F.list; if(!V83F.at || !V46.ready) return null; const out = [], zo = [], wins = [], lamps = [], lights = [];
  for(const id in V83F.dat){ const r = v83fRect(id); if(!r) continue; const z = v83fZone(id), old = !!z;
    for(const it of V83F.dat[id]){ const o = it[3] || {}, src = o.tu || id, A = V83F.at[src], q = A && A.spr[it[0]];
      if(!q){ if(!V83F['w_' + src + it[0]]){ V83F['w_' + src + it[0]] = 1; console.warn('v83f: không có vật "' + it[0] + '" trong khu ' + src); } continue; }
      const s = o.s || 1, w = q[2]*s, h = q[3]*s, x = Math.round(r.x0 + (r.x1 - r.x0)*it[1]), y = Math.round(r.y0 + (r.y1 - r.y0)*it[2]);
      const obj = {src, q, x, y, w, h, lat:!!o.lat, bong:o.bong !== 0, nen:!!o.nen, k:it[0], khu:id, old};
      (old ? zo : out).push(obj);
      const wx = old ? x + z.d[0] : x, wy = old ? y + z.d[1] : y;
      if(V83F_BLD.test(obj.k)){ wins.push({src, k:obj.k, q, wx, wy, w, h, lat:obj.lat}); lights.push([wx, wy - h*.35, Math.max(54, Math.min(130, Math.round(w*1.05))), 'am', {kind:'cuaso'}]); }
      else if(V83F_LAMP.test(obj.k)){ const fire = /^(lua-trai|bep-bbq)/.test(obj.k), red = /^den-(long-do|ong-sao)/.test(obj.k);
        lamps.push({wx, wy:wy - h*.58, r:fire ? 14 : 9, red, fire}); lights.push([wx, wy - h*.58, fire ? 88 : 66, fire ? 'lua' : red ? 'do' : 'am', {kind:fire ? 'lua' : 'den'}]); }
    } }
  out.sort((a, b) => a.y - b.y); V83F.zo = zo; V83F.winItems = wins; V83F.lampItems = lamps;
  if(typeof V81L === 'object' && typeof V81L.setLights === 'function') try { V81L.setLights('v83f', lights); } catch(e){}
  return V83F.list = out;
}
function v83fDraw(g, t, lod){
  const im = v83fSheet(t.src); if(!im) return;
  if(t.bong && lod !== 2){ g.fillStyle = 'rgba(40,30,20,.18)'; g.beginPath(); g.ellipse(t.x, t.y - 1, t.w*.5/V83F_PHI + 3, Math.max(2, t.w*.1), 0, 0, Math.PI*2); g.fill(); }
  const dx = Math.round(t.x - t.w/2), dy = Math.round(t.y - t.h);
  if(t.lat){ g.save(); g.translate(dx + t.w, dy); g.scale(-1, 1); g.drawImage(im, t.q[0], t.q[1], t.q[2], t.q[3], 0, 0, t.w, t.h); g.restore(); }
  else g.drawImage(im, t.q[0], t.q[1], t.q[2], t.q[3], dx, dy, t.w, t.h);
}
function v83fPaint(g, x0, y0, w, h, lod){
  if(!V83F.on) return; const L = v83fBuild(); if(!L || !L.length) return; const x1 = x0 + w, y1 = y0 + h;
  const ys = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  for(const t of L){ if(t.x + t.w/2 < x0 || t.x - t.w/2 > x1 || t.y < y0 || t.y - t.h > y1 + 6) continue; if(lod === 2 && t.h < 26) continue; v83fDraw(g, t, lod); }
  g.imageSmoothingEnabled = ys;
}
// vật trong khu cũ: thêm vào danh sách vẽ theo y của lượt vẽ khu (extSprites; VB + ctx đang ở toạ độ cũ)
// TẤM NỀN KHU (v84): assets/art-v84/nen/<khu>.png — cả khu vẽ lại trong Flow đúng góc nhìn game, phủ kín hình chữ nhật thật của khu (z.o),
// vẽ đè lên nền + đồ cũ, dưới mọi vật và người. Khai trong atlas.json: "_nen": {"<khu>": 1} (hoặc [lề trái, trên, phải, dưới] px nếu tấm rộng hơn khu).
function v83fNenGet(id, k){
  let im = V83F.nimg[k];
  if(im === undefined){ if(document.readyState !== 'complete') return null; // tải dần: tấm nền khu nạp sau khi trang tải xong
    V83F.nimg[k] = null;
    const i2 = new Image();
    i2.onload = () => {
      V83F.nimg[k] = i2;
      try { if(typeof V46ZC === 'object' && V46ZC[id]){ V46ZC[id].cv.width = V46ZC[id].cv.height = 1; delete V46ZC[id]; delete V83F._baked[id]; } } catch(e){}
    };
    v90Anh(i2, 'assets/art-v90/nen/' + k + '.png', 'assets/art-v84/nen/' + k + '.png');
  }
  return im || null;
}
function v83fZoneStatic(z){
  if(!V83F.on || !z) return;
  const id = z.id, N = V83F.nen, se = typeof season === 'string' ? season : '';
  let hasNen = false;
  if(N && N[id]){
    const m = Array.isArray(N[id]) ? N[id] : [0, 0, 0, 0], o = z.o, x = o.x - m[0], y = o.y - m[1], w = o.w + m[0] + m[2], h = o.h + m[1] + m[3];
    const mua = V83F.nenMua && V83F.nenMua[id] && V83F.nenMua[id].includes(se) ? '-' + se : '';
    const im = v83fNenGet(id, id + mua) || (mua ? v83fNenGet(id, id) : null);
    if(im){ const ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, x, y, w, h); ctx.imageSmoothingEnabled = ys; hasNen = true; }
  }
  if(v83fBuild() && V83F.zo){
    const ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
    for(const t of V83F.zo) if(t.khu === id && t.nen) v83fDraw(ctx, t, 0);
    ctx.imageSmoothingEnabled = ys;
  }
  V83F._baked[id] = (hasNen ? 1 : 0) + '|' + se;
}
function v83fNen(sp){
  const N = V83F.nen; if(!N) return;
  const se = typeof season === 'string' ? season : '';
  for(const id in N){ const z = v83fZone(id); if(!z) continue; const m = Array.isArray(N[id]) ? N[id] : [0, 0, 0, 0], o = z.o, x = o.x - m[0], y = o.y - m[1], w = o.w + m[0] + m[2], h = o.h + m[1] + m[3];
    if(x > VB.x1 || x + w < VB.x0 || y > VB.y1 || y + h < VB.y0) continue;
    const baked = typeof V46ZC === 'object' && V46ZC[id] && V83F._baked[id];
    const mua = V83F.nenMua && V83F.nenMua[id] && V83F.nenMua[id].includes(se) ? '-' + se : '';
    const im = baked ? null : (v83fNenGet(id, id + mua) || (mua ? v83fNenGet(id, id) : null));
    let dem = null, da = 0; if(V83F.nenDem && V83F.nenDem[id]){ try { da = Math.max(0, Math.min(1, lightLevel())); } catch(e){} if(da > .05) dem = v83fNenGet(id, id + '-dem'); }
    if(!im && !dem) continue;
    sp.push({y:-2e9, f:() => { const ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; if(im) ctx.drawImage(im, x, y, w, h);
      if(dem){ const ga = ctx.globalAlpha; ctx.globalAlpha = ga*da; ctx.drawImage(dem, x, y, w, h); ctx.globalAlpha = ga; } ctx.imageSmoothingEnabled = ys; }}); }
}
function v83fSprites(sp){
  if(!V83F.on) return; try { v83fNen(sp); } catch(e){}
  if(!v83fBuild()) return; const Z = V83F.zo, ys = ctx.imageSmoothingEnabled;
  for(const t of Z){ if(t.nen && typeof V46ZC === 'object' && V46ZC[t.khu] && V83F._baked[t.khu]) continue;
    if(t.x + t.w/2 < VB.x0 || t.x - t.w/2 > VB.x1 || t.y < VB.y0 || t.y - t.h > VB.y1) continue;
    sp.push({y:t.nen ? -1e9 + t.y : t.y, f:() => { ctx.imageSmoothingEnabled = false; v83fDraw(ctx, t, 0); ctx.imageSmoothingEnabled = ys; }}); }
}
function v83fNap(){ V83F.list = null; V83F._baked = {}; try { V46T.L0.clear(); V46T.L1.clear(); if(V46T.ov){ if(typeof V61F !== 'object' || V61F.lastOv !== V46T.ov){ V46T.ov.width = V46T.ov.height = 1; } V46T.ov = null; } if(typeof V46ZC === 'object') for(const k in V46ZC){ V46ZC[k].cv.width = V46ZC[k].cv.height = 1; delete V46ZC[k]; } } catch(e){} return v83fBuild() ? V83F.list.length : 0; }
// đất trống? hình chữ nhật tâm (dx, dy) tính từ tâm đảo, rộng w cao h: nằm trong vùng cỏ, không đè khu nào, không đè đường
function v83fTrong(dx, dy, w, h){
  const L = V46L, cx = L.CX + dx, cy = L.CY + dy;
  for(let i = 0; i <= 4; i++) for(let j = 0; j <= 4; j++){ const x = cx - w/2 + w*i/4, y = cy - h/2 + h*j/4;
    if((x - L.CX)**2 + (y - L.CY)**2 > (L.GRASS - 90)**2 || v46ZoneNew(x, y) || (typeof v78wdRoad === 'function' && v78wdRoad(x, y, 60))) return false; }
  for(const id in V83F.khu){ const k = V83F.khu[id]; if(Math.abs(k.dx - dx) < (k.w + w)/2 + 42 && Math.abs(k.dy - dy) < (k.h + h)/2 + 42 && !(k.dx === dx && k.dy === dy)) return false; }
  return true;
}
function v83fTen(id){ const A = V83F.at && V83F.at[id]; return A ? Object.keys(A.spr).map(k => k + ' ' + A.spr[k][2] + '×' + A.spr[k][3]).join(' · ') : 'chưa có atlas khu ' + id; }
function v83fDi(id){ const r = v83fRect(id); if(!r) return false; const x = (r.x0 + r.x1)/2, y = r.y1 - 26, p = v83fZone(id) ? [x, y] : v46ToOld(x, y); PLAYER.x = p[0]; PLAYER.y = p[1]; PLAYER.v46p = null; PLAYER._z = null; PLAYER.path = []; return true; }
// khu nhân vật đang đứng (id) — khu cũ theo V46, khu mới theo hình chữ nhật
function v83fHere(){
  let p; try { p = v46Pos(PLAYER); } catch(e){ return ''; }
  for(const id in V83F.khu){ if(v83fZone(id)) continue; const r = v83fRect(id); if(r && p[0] > r.x0 && p[0] < r.x1 && p[1] > r.y0 && p[1] < r.y1) return id; }
  const z = v46ZoneNew(p[0], p[1]); return z && !z.flip && p[0] > z.nr.x0 && p[0] < z.nr.x1 && p[1] > z.nr.y0 && p[1] < z.nr.y1 ? z.id : '';
}
// ---------- thẻ cảnh: ảnh toàn cảnh Flow của khu hiện 1 lần mỗi phiên khi bước vào ----------
function v83fCard(id){
  if(V83F.seen[id] || !V83F.canh || !V83F.canh[id]) return; V83F.seen[id] = 1;
  let el = document.getElementById('v83fCard');
  if(!el){
    const st = document.createElement('style');
    st.textContent = ':root{--phi:1.61803}' +
      '#v83fCard{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 68px);width:min(288px,61.8vw);transform:translate(-50%,-16px);opacity:0;pointer-events:none;z-index:60;' +
      'border-radius:16px;overflow:hidden;background:#fff8e6;border:3px solid #6b4a2a;box-shadow:0 6px 0 rgba(60,40,20,.35);transition:opacity 424ms ease,transform 424ms ease}' +
      '#v83fCard.on{opacity:1;transform:translate(-50%,0)}' +
      '#v83fCard img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;image-rendering:pixelated}' +
      '#v83fCard b{display:block;padding:6px 10px;font:800 16px/1.618 Nunito,sans-serif;color:#4a2f14;text-align:center}' +
      '@media (orientation:landscape) and (max-height:480px){#v83fCard{top:10px;width:min(178px,38.2vw)}#v83fCard b{font-size:14px;padding:2px 6px}}';
    document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'v83fCard'; el.innerHTML = '<img alt=""><b></b>'; document.body.appendChild(el);
  }
  const im = el.firstChild; im.onload = () => { el.classList.add('on'); clearTimeout(V83F.cardT); V83F.cardT = setTimeout(() => el.classList.remove('on'), 2618); };
  el.lastChild.textContent = v83fName(id); im.src = 'assets/art-v83/canh/' + id + '.jpg';
}
function v83fTick(){
  try { if(typeof PLAYER !== 'object' || !PLAYER || !V46.on || !V83F.on) return; const id = v83fHere(); if(id === V83F.cur) return; V83F.cur = id; if(id) v83fCard(id); } catch(e){}
}
function v83fInit(){
  if(typeof v46Paint !== 'function' || typeof V46 !== 'object' || /[?&]nov83f/.test(location.search)){ V83F.on = false; return; }
  // dọn cây/hoa cũ (V46T.deco, V78WD) lọt vào lòng khu mới V83F.khu
  try {
    if(typeof V46T === 'object' && Array.isArray(V46T.deco)){
      const rects = [];
      for(const id in V83F.khu){ if(!v83fZone(id)){ const r = v83fRect(id); if(r) rects.push(r); } }
      if(rects.length){
        V46T.deco = V46T.deco.filter(t => t.k > 4 || !rects.some(r => t.x > r.x0 - 20 && t.x < r.x1 + 20 && t.y > r.y0 - 20 && t.y < r.y1 + 20));
        if(typeof V78WD === 'object') V78WD.list = null;
      }
    }
  } catch(e){}
  const p0 = v46Paint; v46Paint = function(g, x0, y0, w, h, lod){ p0(g, x0, y0, w, h, lod); try { v83fPaint(g, x0, y0, w, h, lod); } catch(e){ console.warn('v83f paint', e); } };
  if(typeof extSprites === 'function'){ const e0 = extSprites; extSprites = function(sp){ const r = e0.apply(this, arguments); try { v83fSprites(sp); } catch(e){} return r; }; }
  if(typeof v46Lighting === 'function'){ const l0 = v46Lighting; v46Lighting = function(VBn){ const r = l0.apply(this, arguments); try { if(V83F.on) v83fNightPass(VBn); } catch(e){} return r; }; }
  // khu mới lên bản đồ / lộ trình: toạ độ đảo mã hoá kiểu "đất mở" (x + V46E) như các lớp v52w/v53c
  if(typeof mapPlaces === 'function'){ const mp0 = mapPlaces; mapPlaces = function(){ const P = mp0(); if(!V46.on || !Array.isArray(P) || P.v83f) return P;
    for(const id in V83F.khu){ if(v83fZone(id) || P.some(p => p.k === 'v83f-' + id)) continue; const k = V83F.khu[id], r = v83fRect(id); if(!r) continue;
      P.push({k:'v83f-' + id, name:k.name, x:(r.x0 + r.x1)/2 + V46E, y:(r.y0 + r.y1)/2, ic:k.ic || '📍', desc:k.desc || k.name, cat:k.cat || 'world'}); }
    P.v83f = 1; return P; }; }
  fetch(V83F.dir + 'atlas.json').then(r => r.json()).then(A => {
    V83F.canh = A._canh || {}; delete A._canh; V83F.nen = A._nen || null; delete A._nen; V83F.nenMua = A._nenMua || null; delete A._nenMua; V83F.nenDem = A._nenDem || null; delete A._nenDem; V83F.at = A;
    // chỉ nạp ảnh của khu có dùng; nạp xong hết mới nướng lại nền 1 lần
    const need = new Set(); for(const id in V83F.dat) for(const it of V83F.dat[id]) need.add((it[3] && it[3].tu) || id);
    let left = need.size; if(!left) return; const done = () => { if(--left === 0) v83fNap(); };
    // tải dần: chỉ nạp ảnh vật Flow sau khi trang đã tải xong (giảm gói tải đầu cho điện thoại)
    const go = () => need.forEach(id => { if(!A[id]){ done(); return; } const im = new Image(); im.onload = () => { V83F.img[id] = im; done(); }; v90Anh(im, 'assets/art-v90/' + id + '.png', 'assets/art-v83/' + id + '.png', done); });
    if(document.readyState === 'complete') setTimeout(go, 1618); else addEventListener('load', () => setTimeout(go, 1618), { once: true });
  }).catch(e => console.warn('v83f: không nạp được atlas', e));
  setInterval(v83fTick, 424);
}
// chạy sau v80a/v81l (lớp vẽ cuối) → vật Flow nằm trên mọi lớp nền khác
if(typeof v80aInit === 'function'){ const v83fPrev = v80aInit; v80aInit = function(){ try { return v83fPrev.apply(this, arguments); } finally { try { v83fInit(); } catch(e){ console.warn('v83f', e); } } }; }
