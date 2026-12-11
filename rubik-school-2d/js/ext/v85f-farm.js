// ================= v85f · NÔNG TRẠI CHILL (lõi) =================
// Không áp lực: cây KHÔNG bao giờ chết, quên tưới chỉ lớn chậm (×0,618), tưới thì nhanh (×φ trong nửa ngày); thời gian là giờ THẬT
// (tắt game cây vẫn lớn), 1 "ngày nông trại" = V85F_NGAY ms. Mọi hành động qua phím E (lõi v85e) + dụng cụ đang cầm (lõi v85b).
// Khai báo (file nội dung v85f-d-noidung.js của Anti):
//   v85fRuong({id, dx, dy, w, h})          vùng đất cuốc được (toạ độ đảo, tâm tính từ tâm đảo như v83fKhu; đất trống — kiểm bằng v83fTrong)
//   v85fGoc({id, dx, dy, loai})            hố trồng cây ăn quả (loai gợi ý; người chơi trồng cây con loại nào cũng được)
//   v85fChuong({id, dx, dy, w, h, loai, n}) chuồng thả n con vật loại loai (đi lại trong chuồng)
//   v85fCay(id, {...}) / v85fQua(id, {...}) / v85fVat(id, {...})  thêm/sửa loại cây, cây ăn quả, vật nuôi (bảng mặc định bên dưới)
// Ảnh (atlas): 'v85-cay' — '<cây>-1..5', '<cây>-sp', '<quả>-xuan|ha|thu|dong', 'luong-kho', 'luong-uot', 'luong-chua-cuoc';
//              'v85-vatnuoi' — '<con>-dung|di|an|vui', sản phẩm. Chưa có ảnh → vẽ tạm bằng khối màu + biểu tượng.
// Lưu: PROF.v85f = {o:{'gx,gy':{c, p, t, w}}, g:{id:{c, t, h}}, v:{id:{an, vui, sp}}}.  Thử: __dbg("v85fNhanh(60)") tua nhanh 60 lần · ?nov85f tắt.
const V85F_PHI = 1.61803, V85F_O = 26, V85F_NGAY = 24*60*1000;
const V85F = {ruong:[], goc:[], chuong:[], con:[], vis:[], vi:0, ripe:[], fx:[], on:true, tua:1, tt0:Date.now(), real0:Date.now(), dirty:null, vk:{}, gk:{}, ovT:0, profRef:null, initDone:false, sfxT:0};
// cây trồng: ten, ic, ngay (số ngày tới chín), sl (số nông sản mỗi lần thu), hat ($ mua hạt), gia ($ bán nông sản), mua (mùa gieo được; trống = mọi mùa), lai (ngày ra lứa sau, 0 = thu xong hết)
const V85F_CAY = {
  'ca-rot':{ten:'Cà rốt', ic:'🥕', ngay:1, sl:2, hat:3, gia:6}, 'cai-xanh':{ten:'Cải xanh', ic:'🥬', ngay:1, sl:2, hat:3, gia:5}, 'xa-lach':{ten:'Xà lách', ic:'🥗', ngay:1, sl:2, hat:3, gia:5},
  'hanh-la':{ten:'Hành lá', ic:'🌿', ngay:1, sl:3, hat:2, gia:3, lai:1}, 'ca-chua':{ten:'Cà chua', ic:'🍅', ngay:1.6, sl:3, hat:5, gia:8, lai:1},
  'dua-leo':{ten:'Dưa leo', ic:'🥒', ngay:1.6, sl:3, hat:5, gia:7, lai:1}, 'ot':{ten:'Ớt', ic:'🌶️', ngay:1.6, sl:4, hat:5, gia:6, lai:1},
  'dau-tay':{ten:'Dâu tây', ic:'🍓', ngay:2.6, sl:4, hat:8, gia:11, lai:1, mua:['xuan', 'dong']}, 'khoai-tay':{ten:'Khoai tây', ic:'🥔', ngay:1.6, sl:3, hat:4, gia:7},
  'khoai-lang':{ten:'Khoai lang', ic:'🍠', ngay:2.6, sl:3, hat:5, gia:10}, 'ngo':{ten:'Ngô', ic:'🌽', ngay:2.6, sl:2, hat:6, gia:13, mua:['ha', 'thu']},
  'dau-phong':{ten:'Đậu phộng', ic:'🥜', ngay:2.6, sl:4, hat:5, gia:8}, 'lua':{ten:'Lúa', ic:'🌾', ngay:4.2, sl:5, hat:6, gia:9, mua:['xuan', 'ha']},
  'dua-hau':{ten:'Dưa hấu', ic:'🍉', ngay:4.2, sl:1, hat:13, gia:42, mua:['ha']}, 'bi-ngo':{ten:'Bí ngô', ic:'🎃', ngay:4.2, sl:1, hat:13, gia:42, mua:['thu']},
  'hoa-huong-duong':{ten:'Hoa hướng dương', ic:'🌻', ngay:2.6, sl:1, hat:6, gia:16, mua:['ha']}, 'hoa-hong':{ten:'Hoa hồng', ic:'🌹', ngay:2.6, sl:2, hat:8, gia:13, lai:1.6},
  'hoa-tulip':{ten:'Hoa tulip', ic:'🌷', ngay:2.6, sl:2, hat:8, gia:13, mua:['xuan']}, 'hoa-cuc':{ten:'Hoa cúc', ic:'🌼', ngay:1.6, sl:2, hat:5, gia:8, mua:['thu']},
  'hoa-sen':{ten:'Hoa sen', ic:'🪷', ngay:4.2, sl:2, hat:13, gia:26, mua:['ha']}, 'nam-rom':{ten:'Nấm rơm', ic:'🍄', ngay:1, sl:3, hat:4, gia:5, lai:1}
};
// cây ăn quả: ten, ic, lon (ngày từ cây con tới trưởng thành), mua (mùa ra quả), lai (ngày ra lứa quả), sl, con ($ cây con), gia ($ quả)
const V85F_QUA = {
  tao:{ten:'Táo', ic:'🍎', mua:['thu'], gia:13}, cam:{ten:'Cam', ic:'🍊', mua:['dong'], gia:11}, xoai:{ten:'Xoài', ic:'🥭', mua:['ha'], gia:16}, chuoi:{ten:'Chuối', ic:'🍌', mua:['xuan', 'ha', 'thu', 'dong'], gia:6},
  mit:{ten:'Mít', ic:'🍈', mua:['ha'], gia:26, sl:1}, buoi:{ten:'Bưởi', ic:'🟢', mua:['thu'], gia:16}, nhan:{ten:'Nhãn', ic:'🟤', mua:['ha'], gia:11}, vai:{ten:'Vải', ic:'🔴', mua:['ha'], gia:13},
  oi:{ten:'Ổi', ic:'🍐', mua:['thu', 'dong'], gia:8}, 'du-du':{ten:'Đu đủ', ic:'🧡', mua:['xuan', 'ha', 'thu', 'dong'], gia:8}, chanh:{ten:'Chanh', ic:'🍋', mua:['xuan', 'ha', 'thu', 'dong'], gia:5},
  dao:{ten:'Đào', ic:'🍑', mua:['xuan'], gia:16}, man:{ten:'Mận', ic:'🟣', mua:['xuan', 'ha'], gia:11}
};
// vật nuôi: ten, ic, sp (sản phẩm mỗi ngày khi được cho ăn), gia ($ sản phẩm); sp trống = chỉ vuốt ve cho vui
const V85F_VAT = {
  ga:{ten:'Gà', ic:'🐔', sp:'trung-ga', spTen:'Trứng gà', spIc:'🥚', gia:5}, vit:{ten:'Vịt', ic:'🦆', sp:'trung-vit', spTen:'Trứng vịt', spIc:'🥚', gia:6},
  bo:{ten:'Bò', ic:'🐄', sp:'sua-bo', spTen:'Sữa bò', spIc:'🥛', gia:11}, de:{ten:'Dê', ic:'🐐', sp:'sua-de', spTen:'Sữa dê', spIc:'🥛', gia:13},
  cuu:{ten:'Cừu', ic:'🐑', sp:'long-cuu', spTen:'Lông cừu', spIc:'🧶', gia:16, ngay:1.6}, heo:{ten:'Heo', ic:'🐖', sp:'nam-truffle', spTen:'Nấm truffle', spIc:'🍄', gia:42, ngay:2.6},
  ong:{ten:'Ong', ic:'🐝', sp:'hu-mat', spTen:'Hũ mật ong', spIc:'🍯', gia:26, ngay:2.6}, tho:{ten:'Thỏ', ic:'🐇'}, ngua:{ten:'Ngựa', ic:'🐎'}, cho:{ten:'Chó', ic:'🐕'}, meo:{ten:'Mèo', ic:'🐈'}
};
function v85fCay(id, o){ V85F_CAY[id] = Object.assign(V85F_CAY[id] || {}, o); v85fDo(); }
function v85fQua(id, o){ V85F_QUA[id] = Object.assign(V85F_QUA[id] || {}, o); v85fDo(); }
function v85fVat(id, o){ V85F_VAT[id] = Object.assign(V85F_VAT[id] || {}, o); v85fDo(); }
function v85fRuong(r){ V85F.ruong.push(r); if(V85F.initDone && typeof V46L === 'object') v85fBan(V46L.CX + r.dx, V46L.CY + r.dy, (r.w || 80)/2 + 26, (r.h || 80)/2 + 26, true); }
function v85fGoc(g){ V85F.goc.push(g); if(V85F.initDone && typeof V46L === 'object') v85fBan(V46L.CX + g.dx, V46L.CY + g.dy, 68, 178, true); }
function v85fChuong(c){ V85F.chuong.push(c); V85F.con = null; if(V85F.initDone && typeof V46L === 'object') v85fBan(V46L.CX + c.dx, V46L.CY + c.dy, (c.w || 80)/2 + 26, (c.h || 80)/2 + 26, true); }
// đăng ký hạt giống / nông sản / cây con / sản phẩm vào túi đồ
function v85fDo(){
  if(typeof v85bDo !== 'function') return;
  for(const k in V85F_CAY){ const c = V85F_CAY[k]; v85bDo({id:'hat-' + k, ten:'Hạt ' + c.ten.toLowerCase(), ngan:'trong', ic:'🌱', spr:k + '-1', gia:Math.max(1, Math.round(c.hat/V85F_PHI))});
    v85bDo({id:k + '-sp', ten:c.ten, ngan:'trong', ic:c.ic, spr:k + '-sp', gia:c.gia, an:Math.round(c.gia/V85F_PHI)}); }
  for(const k in V85F_QUA){ const q = V85F_QUA[k]; v85bDo({id:'cay-con-' + k, ten:'Cây con ' + q.ten.toLowerCase(), ngan:'trong', ic:'🌳', gia:Math.round((q.gia || 10)*V85F_PHI*V85F_PHI)});
    v85bDo({id:k + '-sp', ten:'Quả ' + q.ten.toLowerCase(), ngan:'trong', ic:q.ic, spr:k + '-sp', gia:q.gia || 10, an:Math.round((q.gia || 10)/V85F_PHI)}); }
  for(const k in V85F_VAT){ const v = V85F_VAT[k]; if(v.sp) v85bDo({id:v.sp, ten:v.spTen || v.sp, ngan:'nuoi', ic:v.spIc || v.ic, spr:v.sp, gia:v.gia || 5}); }
}
// ---------- thời gian ----------
function v85fNow(){ return V85F.tt0 + (Date.now() - V85F.real0)*V85F.tua; }
function v85fNhanh(k){ const n = v85fNow(); V85F.real0 = Date.now(); V85F.tt0 = n; V85F.tua = k || 1; return 'tua ×' + V85F.tua; }
function v85fMua(){ return typeof season === 'string' ? season : 'ha'; }
function v85fS(){ if(typeof PROF === 'undefined' || !PROF) return null; return PROF.v85f || (PROF.v85f = {o:{}, g:{}, v:{}, so:{cay:{}, qua:{}, vat:{}}}); }
// tiến độ 1 luống tới lúc t (0..1), tính cả quãng được tưới
function v85fTien(o, t){
  const c = V85F_CAY[o.c]; if(!c) return 0; const T = c.ngay*V85F_NGAY, a = o.t, w0 = o.w || 0, w1 = w0 + V85F_NGAY/2;
  const uot = o.w ? Math.max(0, Math.min(t, w1) - Math.max(a, w0)) : 0, kho = Math.max(0, t - a - uot);
  return Math.min(1, (o.p || 0) + (uot*V85F_PHI + kho/V85F_PHI)/T);
}
function v85fGiai(p){ return p >= 1 ? 5 : p >= .7 ? 4 : p >= .45 ? 3 : p >= .2 ? 2 : 1; }
// dồn tiến độ vào p (gọi khi tưới / sửa) để quãng tưới cũ không bị tính lại
function v85fChot(o){ const t = v85fNow(); o.p = v85fTien(o, t); o.t = t; }
// ---------- toạ độ ----------
function v85fR(r){ const L = V46L; return {x0:L.CX + r.dx - r.w/2, y0:L.CY + r.dy - r.h/2, x1:L.CX + r.dx + r.w/2, y1:L.CY + r.dy + r.h/2}; }
function v85fO(x, y){ for(const r of V85F.ruong){ const b = v85fR(r); if(x >= b.x0 && x < b.x1 && y >= b.y0 && y < b.y1) return {r, gx:Math.floor(x/V85F_O), gy:Math.floor(y/V85F_O)}; } return null; }
function v85fCellOk(gx, gy){ const x0 = gx*V85F_O, y0 = gy*V85F_O, x1 = x0 + V85F_O, y1 = y0 + V85F_O; for(const r of V85F.ruong){ const b = v85fR(r); if(x1 > b.x0 && x0 < b.x1 && y1 > b.y0 && y0 < b.y1) return true; } return false; }
function v85fGocXY(g){ return [V46L.CX + g.dx, V46L.CY + g.dy]; }
// ---------- vẽ: luống + cây nướng vào nền; đổi trạng thái thì xoá đúng ô nền chứa nó ----------
function v85fSpr(k, n){ const A = typeof V83F === 'object' && V83F.at && V83F.at[k]; return A && A.spr[n] ? [V83F.img[k], A.spr[n]] : null; }
function v85fVeSpr(g, s, x, y){ if(!s || !s[0]) return false; const q = s[1]; g.drawImage(s[0], q[0], q[1], q[2], q[3], Math.round(x - q[2]/2), Math.round(y - q[3]), q[2], q[3]); return true; }
function v85fPaint(g, x0, y0, w, h, lod){
  const S = v85fS(); if(!V85F.on) return; const x1 = x0 + w, y1 = y0 + h, t = v85fNow(), O = V85F_O, ys = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  // vùng đất cuốc được & chuồng vật nuôi (nướng vào nền)
  for(const r of V85F.ruong){ const b = v85fR(r); if(b.x1 < x0 - 8 || b.x0 > x1 + 8 || b.y1 < y0 - 8 || b.y0 > y1 + 8) continue;
    g.fillStyle = lod === 2 ? 'rgba(154,106,63,.55)' : 'rgba(138,94,54,.26)'; g.fillRect(Math.round(b.x0), Math.round(b.y0), Math.round(b.x1 - b.x0), Math.round(b.y1 - b.y0));
    if(lod < 2){ const sp0 = v85fSpr('v85-cay', 'luong-chua-cuoc');
      if(sp0 && sp0[0]){ const gx0 = Math.floor(b.x0/O), gx1 = Math.floor((b.x1 - 1)/O), gy0 = Math.floor(b.y0/O), gy1 = Math.floor((b.y1 - 1)/O);
        for(let gy = gy0; gy <= gy1; gy++) for(let gx = gx0; gx <= gx1; gx++){ if(S && S.o[gx + ',' + gy]) continue; const cx = gx*O, cy = gy*O; if(cx + O < x0 || cx > x1 || cy + O < y0 || cy > y1) continue; g.drawImage(sp0[0], sp0[1][0], sp0[1][1], sp0[1][2], sp0[1][3], cx, cy, O, O); } }
      g.strokeStyle = 'rgba(107,74,42,.55)'; g.lineWidth = 2; g.strokeRect(Math.round(b.x0) + 1, Math.round(b.y0) + 1, Math.round(b.x1 - b.x0) - 2, Math.round(b.y1 - b.y0) - 2); } }
  for(const c of V85F.chuong){ const b = v85fR(c); if(b.x1 < x0 - 8 || b.x0 > x1 + 8 || b.y1 < y0 - 8 || b.y0 > y1 + 8) continue;
    const rw = Math.round(b.x1 - b.x0), rh = Math.round(b.y1 - b.y0), bx = Math.round(b.x0), by = Math.round(b.y0);
    g.fillStyle = lod === 2 ? 'rgba(196,160,92,.55)' : 'rgba(182,148,86,.24)'; g.fillRect(bx, by, rw, rh);
    g.strokeStyle = '#7a5230'; g.lineWidth = lod === 2 ? 4 : 3; g.beginPath();
    g.moveTo(bx + rw*.38, by + rh); g.lineTo(bx, by + rh); g.lineTo(bx, by); g.lineTo(bx + rw, by); g.lineTo(bx + rw, by + rh); g.lineTo(bx + rw*.62, by + rh); g.stroke();
    if(lod < 2){ g.fillStyle = '#5a3a1e'; for(let px = bx; px <= bx + rw; px += 26){ g.fillRect(px - 2, by - 5, 4, 8); if(px < bx + rw*.36 || px > bx + rw*.64) g.fillRect(px - 2, by + rh - 5, 4, 8); }
      for(let py = by + 26; py < by + rh; py += 26){ g.fillRect(bx - 2, py - 5, 4, 8); g.fillRect(bx + rw - 2, py - 5, 4, 8); } } }
  if(!S){ g.imageSmoothingEnabled = ys; return; }
  for(const key in S.o){ const o = S.o[key], [gx, gy] = key.split(',').map(Number), x = gx*O, y = gy*O; if(x + O < x0 || x > x1 || y + O < y0 - 42 || y > y1) continue;
    const uot = o.w && t - o.w < V85F_NGAY/2, nen = v85fSpr('v85-cay', uot ? 'luong-uot' : 'luong-kho');
    if(nen && nen[0]) g.drawImage(nen[0], nen[1][0], nen[1][1], nen[1][2], nen[1][3], x, y, O, O); else { g.fillStyle = uot ? '#6b4423' : '#9a6a3f'; g.fillRect(x + 1, y + 1, O - 2, O - 2); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 1, y + 7, O - 2, 2); g.fillRect(x + 1, y + 16, O - 2, 2); }
    if(!o.c || lod === 2) continue; const gi = v85fGiai(v85fTien(o, t)), c = V85F_CAY[o.c] || {};
    if(!v85fVeSpr(g, v85fSpr('v85-cay', o.c + '-' + gi), x + O/2, y + O - 2)){ g.fillStyle = gi >= 5 ? '#e8a33a' : '#4caf50'; const hh = 4 + gi*4; g.fillRect(x + O/2 - 3, y + O - 4 - hh, 6, hh);
      if(gi >= 4){ g.font = '14px sans-serif'; g.textAlign = 'center'; g.fillText(gi >= 5 ? c.ic : '🌼', x + O/2, y + O - 6 - hh); g.textAlign = 'left'; } } }
  const se = v85fMua();
  for(const gc of V85F.goc){ const [x, y] = v85fGocXY(gc); if(x < x0 - 68 || x > x1 + 68 || y < y0 || y > y1 + 178) continue; const st = S.g[gc.id];
    if(!st || !st.c){ g.fillStyle = '#7a5230'; g.beginPath(); g.ellipse(x, y - 4, 13, 6, 0, 0, Math.PI*2); g.fill(); g.fillStyle = '#5a3a1e'; g.beginPath(); g.ellipse(x, y - 5, 8, 3, 0, 0, Math.PI*2); g.fill(); continue; }
    const q = V85F_QUA[st.c] || {}, lon = (t - st.t)/((q.lon || 3)*V85F_NGAY);
    if(lon < 1){ const hh = 16 + lon*42; g.fillStyle = '#6b4423'; g.fillRect(x - 2, y - hh, 4, hh); g.fillStyle = '#4caf50'; g.beginPath(); g.arc(x, y - hh, 6 + lon*16, 0, Math.PI*2); g.fill(); continue; }
    const chin = v85fQuaChin(gc, st, t), ten = st.c + '-' + se;
    if(!v85fVeSpr(g, v85fSpr('v85-cay', ten), x, y)){ g.fillStyle = '#5a3a1e'; g.fillRect(x - 4, y - 42, 8, 42); g.fillStyle = se === 'dong' ? '#dfe8ec' : se === 'thu' ? '#d99a3a' : '#3f9a45'; g.beginPath(); g.arc(x, y - 58, 30, 0, Math.PI*2); g.fill();
      if(chin){ g.font = '14px sans-serif'; g.textAlign = 'center'; [[-14, -62], [10, -70], [16, -50], [-6, -46]].forEach(([a, b]) => g.fillText(q.ic || '🍎', x + a, y + b)); g.textAlign = 'left'; } } }
  g.imageSmoothingEnabled = ys;
}
function v85fQuaChin(gc, st, t){ if(!st || !st.c) return false; const q = V85F_QUA[st.c] || {}; if((t - st.t) < (q.lon || 3)*V85F_NGAY) return false; if(q.mua && !q.mua.includes(v85fMua())) return false; return t - (st.h || 0) >= (q.lai || 1)*V85F_NGAY; }
function v85fOvDirty(){ clearTimeout(V85F.ovT); V85F.ovT = setTimeout(() => { try { V46T.ov = null; } catch(e){} }, 686); }
function v85fBan(x, y, px, py, ov){   // xoá đúng ô nền (lod 0 + 1) + ô góc nhìn thứ 3 chứa vùng quanh (x, y) → tự vẽ lại
  px = px || 42; py = py || 110;
  try {
    const TS = V46T.TS, x0 = x - px, x1 = x + px, y0 = y - py, y1 = y + 26;
    const ix0 = Math.floor(x0/TS), ix1 = Math.floor(x1/TS), iy0 = Math.floor(y0/TS), iy1 = Math.floor(y1/TS);
    for(let iy = iy0; iy <= iy1; iy++) for(let ix = ix0; ix <= ix1; ix++) V46T.L0.delete(ix + ',' + iy);
    const jx0 = Math.floor(x0/(TS*2)), jx1 = Math.floor(x1/(TS*2)), jy0 = Math.floor(y0/(TS*2)), jy1 = Math.floor(y1/(TS*2));
    for(let jy = jy0; jy <= jy1; jy++) for(let jx = jx0; jx <= jx1; jx++) V46T.L1.delete(jx + ',' + jy);
  } catch(e){}
  try {
    if(typeof V60T_M === 'object' && V60T_M){
      const T3 = typeof V60T_TS === 'number' ? V60T_TS : 1024;
      const tx0 = Math.floor((x - px)/T3), tx1 = Math.floor((x + px)/T3), ty0 = Math.floor((y - py)/T3), ty1 = Math.floor((y + 26)/T3);
      for(let ty = ty0; ty <= ty1; ty++) for(let tx = tx0; tx <= tx1; tx++) V60T_M.T.delete(tx + ',' + ty);
      V60T_M.ngDirty = true;
    }
  } catch(e){}
  if(ov) v85fOvDirty();
}
function v85fBanAll(){
  const S = v85fS(); if(!S || typeof V46L !== 'object') return;
  for(const r of V85F.ruong) v85fBan(V46L.CX + r.dx, V46L.CY + r.dy, (r.w || 80)/2 + 26, (r.h || 80)/2 + 26, true);
  for(const c of V85F.chuong) v85fBan(V46L.CX + c.dx, V46L.CY + c.dy, (c.w || 80)/2 + 26, (c.h || 80)/2 + 26, true);
  for(const k in S.o){ const [gx, gy] = k.split(',').map(Number); v85fBan(gx*V85F_O + V85F_O/2, gy*V85F_O + V85F_O); }
  for(const gc of V85F.goc){ const [x, y] = v85fGocXY(gc); v85fBan(x, y, 68, 178, true); }
}
// ---------- vật nuôi: đi lại trong chuồng, vẽ mỗi khung (chỉ con trong khung nhìn, tối đa 26) ----------
function v85fCon(){
  if(V85F.con) return V85F.con; const out = []; let k = 1;
  for(const c of V85F.chuong){ const b = v85fR(c), pw = Math.max(4, b.x1 - b.x0 - 32), ph = Math.max(4, b.y1 - b.y0 - 42); for(let i = 0; i < (c.n || 3); i++){ k = (k*16807) % 2147483647;
    out.push({id:c.id + ':' + i, c, loai:c.loai, b, x:b.x0 + 16 + (k % 1000)/1000*pw, y:b.y0 + 26 + ((k >> 10) % 1000)/1000*ph, tx:0, ty:0, cho:0, hd:'dung', lat:false, vuiT:0}); } }
  return V85F.con = out;
}
function v85fConBuoc(dt){
  const list = v85fCon(); let nearAmb = null;
  const p = typeof PLAYER !== 'undefined' && PLAYER && typeof v46Pos === 'function' ? v46Pos(PLAYER) : null;
  for(const a of list){ a.cho -= dt; if(a.cho <= 0){ const r = Math.random(); if(r < .382){ const pw = Math.max(4, a.b.x1 - a.b.x0 - 32), ph = Math.max(4, a.b.y1 - a.b.y0 - 42); a.tx = a.b.x0 + 16 + Math.random()*pw; a.ty = a.b.y0 + 26 + Math.random()*ph; a.hd = 'di'; } else a.hd = r < .618 ? 'an' : 'dung'; a.cho = 1.618 + Math.random()*4.2; }
    if(a.hd === 'di'){ const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy); if(d < 2){ a.hd = 'dung'; continue; } const v = Math.min(d, 26*dt); a.x += dx/d*v; a.y += dy/d*v; a.lat = dx < 0; }
    if(!nearAmb && p && (a.loai === 'ga' || a.loai === 'vit') && Math.hypot(a.x - p[0], a.y - p[1]) < 210) nearAmb = a.loai; }
  if(nearAmb && typeof AC !== 'undefined' && AC && AC.state === 'running' && typeof realT === 'number' && realT > V85F.sfxT && Math.random() < .026){
    V85F.sfxT = realT + 6.86; v85fSfx(nearAmb);
  }
}
function v85fCoSp(v, st, t){ return !!(v && v.sp && st && st.an && t - (st.sp || 0) >= (v.ngay || 1)*V85F_NGAY && t - st.an < Math.max(2, (v.ngay || 1)*V85F_PHI)*V85F_NGAY); }
function v85fCollect(VBn){
  V85F.vis.length = 0; V85F.vi = 0; V85F.ripe.length = 0;
  const S = v85fS(); if(!S || !V85F.on) return;
  if(S !== V85F.profRef){ V85F.profRef = S; setTimeout(v85fBanAll, 0); }
  if(typeof cam === 'undefined' || cam.z < .3) return;
  const t = v85fNow();
  if(V85F.chuong.length){
    for(const a of v85fCon()){ if(a.x > VBn.x0 - 40 && a.x < VBn.x1 + 40 && a.y > VBn.y0 && a.y < VBn.y1 + 60) V85F.vis.push(a); }
    V85F.vis.sort((p, q) => p.y - q.y); if(V85F.vis.length > 26) V85F.vis.length = 26;
  }
  if(cam.z >= .4){
    for(const key in S.o){ const o = S.o[key]; if(!o.c) continue; const [gx, gy] = key.split(',').map(Number), x = gx*V85F_O + V85F_O/2, y = gy*V85F_O;
      if(x < VBn.x0 || x > VBn.x1 || y < VBn.y0 || y > VBn.y1) continue;
      if(v85fTien(o, t) >= 1){ V85F.ripe.push([x, y - 6]); if(V85F.ripe.length >= 26) break; } }
    if(V85F.ripe.length < 26) for(const gc of V85F.goc){ const st = S.g[gc.id]; if(!st || !st.c) continue; const [x, y] = v85fGocXY(gc);
      if(x < VBn.x0 - 68 || x > VBn.x1 + 68 || y < VBn.y0 || y > VBn.y1 + 178) continue;
      if(v85fQuaChin(gc, st, t)){ V85F.ripe.push([x, y - 58, 1]); if(V85F.ripe.length >= 26) break; } }
  }
}
function v85fDrawCon(a, S, t){
  const st = S.v[a.id] || {}, vui = (a.vuiT && realT < a.vuiT) || (st.vui && t - st.vui < 2618), hd = vui ? 'vui' : a.hd, s = v85fSpr('v85-vatnuoi', a.loai + '-' + hd) || v85fSpr('v85-vatnuoi', a.loai + '-dung');
  ctx.fillStyle = 'rgba(40,30,20,.18)'; ctx.beginPath(); ctx.ellipse(a.x, a.y, 9, 3, 0, 0, Math.PI*2); ctx.fill();
  if(s && s[0]){ const q = s[1]; ctx.save(); ctx.translate(Math.round(a.x), Math.round(a.y + (hd === 'vui' ? -Math.abs(Math.sin(realT*6))*4 : 0))); if(a.lat) ctx.scale(-1, 1); ctx.drawImage(s[0], q[0], q[1], q[2], q[3], -Math.round(q[2]/2), -q[3], q[2], q[3]); ctx.restore(); }
  else { const bob = hd === 'vui' ? -Math.abs(Math.sin(realT*6))*4 : a.hd === 'di' ? -Math.abs(Math.sin(realT*8))*2 : 0; ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText((V85F_VAT[a.loai] || {}).ic || '🐾', a.x, a.y - 2 + bob); ctx.textAlign = 'left'; }
  const v = V85F_VAT[a.loai] || {}; if(v85fCoSp(v, st, t)){ ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(v.spIc || '✨', a.x, a.y - 30 - Math.sin(realT*3)*2); ctx.textAlign = 'left'; }
}
function v85fFlushCon(y){
  const S = v85fS(); if(!S || !V85F.on || V85F.vi >= V85F.vis.length) return;
  const t = v85fNow(), ys = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  while(V85F.vi < V85F.vis.length && V85F.vis[V85F.vi].y <= y) v85fDrawCon(V85F.vis[V85F.vi++], S, t);
  ctx.imageSmoothingEnabled = ys;
}
function v85fVeConTps(g, o, C){
  const S = v85fS(); if(!S || !V85F.on || o.z < C.D*.6) return; const a = o.r, k = C.F/o.z, sx = C.bw/2 + ((o.x - C.cX)*C.rx + (o.y - C.cY)*C.ry)*k, sy = C.yh + C.H*k, t = v85fNow();
  if(sx < -40*k || sx > C.bw + 40*k || sy < 0 || sy > C.bh + 40*k) return;
  const st = S.v[a.id] || {}, vui = (a.vuiT && realT < a.vuiT) || (st.vui && t - st.vui < 2618), hd = vui ? 'vui' : a.hd, s = v85fSpr('v85-vatnuoi', a.loai + '-' + hd) || v85fSpr('v85-vatnuoi', a.loai + '-dung');
  const bob = hd === 'vui' ? -Math.abs(Math.sin(realT*6))*4*k : a.hd === 'di' ? -Math.abs(Math.sin(realT*8))*2*k : 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(40,30,20,.22)'; g.beginPath(); g.ellipse(sx, sy, Math.max(2, 9*k), Math.max(1, 3*k), 0, 0, Math.PI*2); g.fill();
  if(s && s[0]){ const q = s[1], sw = q[2]*k, sh = q[3]*k; g.save(); g.translate(Math.round(sx), Math.round(sy + bob)); if(a.lat) g.scale(-1, 1); g.drawImage(s[0], q[0], q[1], q[2], q[3], -Math.round(sw/2), -Math.round(sh), Math.round(sw), Math.round(sh)); g.restore(); }
  else { const px = Math.max(10, Math.round(20*k)); g.font = px + 'px sans-serif'; g.textAlign = 'center'; g.fillText((V85F_VAT[a.loai] || {}).ic || '🐾', sx, sy - 2*k + bob); g.textAlign = 'left'; }
  const v = V85F_VAT[a.loai] || {}; if(v85fCoSp(v, st, t)){ const px = Math.max(8, Math.round(14*k)); g.font = px + 'px sans-serif'; g.textAlign = 'center'; g.fillText(v.spIc || '✨', sx, sy - 28*k - Math.sin(realT*3)*2*k); g.textAlign = 'left'; }
}
// ---------- hành động E (nguồn điểm động cho v85e) ----------
function v85fHanh(){
  const S = v85fS(); if(!S || !V85F.on || typeof PLAYER === 'undefined' || !PLAYER) return []; const p = v46Pos(PLAYER), t = v85fNow(), cam = typeof v85bCamGoc === 'function' ? v85bCamGoc() : null, out = [];
  // luống: ô ngay chân nhân vật
  const hit = v85fO(p[0], p[1] - 6);
  if(hit){ const key = hit.gx + ',' + hit.gy, o = S.o[key], x = hit.gx*V85F_O + V85F_O/2, y = hit.gy*V85F_O + V85F_O, A = (nhan, ic, f) => out.push({x, y, r:30, kieu:'lam', nhan, ic, chay:f, id:'o:' + key});
    if(!o){ if(cam === 'cuoc') A('Cuốc đất', '⛏️', () => v85fCuoc(hit)); }
    else if(!o.c){ const hat = cam && cam.startsWith('hat-') ? cam.slice(4) : null; if(hat) A('Gieo ' + (V85F_CAY[hat] || {}).ten, '🌱', () => v85fGieo(key, hat)); else if(cam === 'xeng') A('Lấp luống', '🪏', () => { delete S.o[key]; v85fBan(x, y, 42, 110, true); v85fLuu(); }); }
    else { const pr = v85fTien(o, t); if(pr >= 1) A('Thu hoạch ' + (V85F_CAY[o.c] || {}).ten, '🧺', () => v85fThu(key));
      else if(cam === 'binh-tuoi') A('Tưới cây', '💧', () => v85fTuoi(hit)); else if(cam === 'xeng') A('Nhổ cây', '🪏', () => { o.c = null; o.p = 0; v85fBan(x, y); v85fLuu(); }); } }
  // hố / cây ăn quả gần
  for(const gc of V85F.goc){ const [x, y] = v85fGocXY(gc); if(Math.hypot(x - p[0], y - p[1]) > 68) continue; const st = S.g[gc.id];
    if(!st || !st.c){ const con = cam && cam.startsWith('cay-con-') ? cam.slice(8) : null; out.push({x, y, r:42, kieu:'lam', ic:'🌳', id:'g:' + gc.id, nhan:con ? 'Trồng cây ' + (V85F_QUA[con] || {}).ten : 'Hố trồng cây (cầm cây con)', chay:() => con ? v85fTrong(gc, con) : toast('Mua cây con ở chợ, cầm trên tay rồi bấm E để trồng.')}); }
    else if(v85fQuaChin(gc, st, t)) out.push({x, y, r:52, kieu:'lam', ic:'🧺', id:'g:' + gc.id, nhan:'Hái ' + (V85F_QUA[st.c] || {}).ten, chay:() => v85fHai(gc)}); }
  // vật nuôi gần
  let best = null, bd = 42; for(const a of v85fCon()){ const d = Math.hypot(a.x - p[0], a.y - p[1]); if(d < bd){ bd = d; best = a; } }
  if(best){ const a = best, v = V85F_VAT[a.loai] || {}, st = S.v[a.id] || (S.v[a.id] = {});
    const coSp = v85fCoSp(v, st, t);
    if(coSp) out.push({x:a.x, y:a.y, r:42, kieu:'lam', ic:v.spIc, id:'v:' + a.id, nhan:'Lấy ' + (v.spTen || 'sản phẩm'), chay:() => v85fLay(a)});
    else if(cam === 'bao-thuc-an' && !(st.an && t - st.an < V85F_NGAY/2)) out.push({x:a.x, y:a.y, r:42, kieu:'lam', ic:'🌽', id:'v:' + a.id, nhan:'Cho ' + v.ten + ' ăn', chay:() => v85fChoAn(a)});
    else out.push({x:a.x, y:a.y, r:42, kieu:'lam', ic:'💗', id:'v:' + a.id, nhan:'Vuốt ve ' + v.ten, chay:() => v85fVuot(a)}); }
  return out;
}
function v85fLuu(){ try { saveProfile(); } catch(e){} try { window.dispatchEvent(new CustomEvent('v85:farm')); } catch(e){} }
function v85fSuc(id){ return typeof v85bSuc === 'function' ? v85bSuc(id) : {toc:1, vung:1}; }
// dụng cụ bậc cao làm cả hàng ô (1 / 3 / 5 ô ngang)
function v85fHang(hit, f){ const n = v85fSuc(hit.cu).vung, h = (n - 1)/2; for(let i = -h; i <= h; i++){ const gx = hit.gx + i; if(i === 0 || v85fCellOk(gx, hit.gy)) f(gx + ',' + hit.gy, gx*V85F_O + V85F_O/2, hit.gy*V85F_O + V85F_O); } }
function v85fFx(k, x, y, n){
  if(!V85F.on || typeof cam !== 'undefined' && cam.z < .3) return;
  const cols = {cuoc:['#7a5230', '#9a6a3f'], gieo:['#e6d070', '#8bc34a'], tuoi:['#4fc3f7', '#b3e5fc'], thu:['#ffd23f', '#fff3b0'], an:['#ffd23f', '#ffa726']}[k] || ['#fff'];
  for(let i = 0; i < (n || 5); i++){
    if(V85F.fx.length >= 68) V85F.fx.shift();
    const ang = -Math.PI*.85 + Math.random()*Math.PI*.7, sp = k === 'thu' ? 14 + Math.random()*18 : 20 + Math.random()*28;
    V85F.fx.push({k, x:x + (Math.random() - .5)*10, y:y - (k === 'gieo' || k === 'tuoi' ? 14 : 6), vx:Math.cos(ang)*sp*(k === 'thu' ? .5 : 1), vy:k === 'vui' ? -22 : k === 'thu' ? -24 - Math.random()*18 : Math.sin(ang)*sp - 16, g:k === 'vui' || k === 'thu' ? -8 : 168, t:0, d:k === 'vui' ? .9 : k === 'thu' ? .686 : .424, c:cols[i % cols.length]});
  }
}
let v85fFxLast = 0;
function v85fDrawFx(){
  if(!V85F.on || typeof cam === 'undefined' || cam.z < .3) return;
  const now = performance.now(), dt = Math.min(.05, v85fFxLast ? (now - v85fFxLast)/1000 : .016); v85fFxLast = now;
  // cây chín lấp lánh
  if(V85F.ripe.length){
    for(let i = 0; i < V85F.ripe.length; i++){ const p = V85F.ripe[i], ph = Math.sin(realT*3.88 + i*1.618);
      if(ph < .25) continue; const a = (ph - .25)/.75, rx = Math.round(p[0] + Math.sin(i*2.4)*7), ry = Math.round(p[1] - 8 - (i % 3)*3);
      ctx.fillStyle = `rgba(255,244,160,${a.toFixed(2)})`; ctx.fillRect(rx - 2, ry, 5, 1); ctx.fillRect(rx, ry - 2, 1, 5);
      if(p[2]){ ctx.fillRect(rx + 12, ry + 10, 3, 1); ctx.fillRect(rx + 13, ry + 9, 1, 3); } }
  }
  // hạt giống / nước / thu hoạch bay
  for(let i = V85F.fx.length - 1; i >= 0; i--){ const f = V85F.fx[i]; f.t += dt; if(f.t >= f.d){ V85F.fx.splice(i, 1); continue; }
    f.vy += f.g*dt; f.x += f.vx*dt; f.y += f.vy*dt; const a = 1 - f.t/f.d; ctx.globalAlpha = a;
    if(f.k === 'vui'){ ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💗', f.x, f.y); ctx.textAlign = 'left'; }
    else { ctx.fillStyle = f.c; const sz = f.k === 'thu' ? 3 : 2; ctx.fillRect(Math.round(f.x), Math.round(f.y), sz, sz); }
  }
  ctx.globalAlpha = 1;
}
function v85fSfx(k){
  try { if(typeof ensureAC === 'function') ensureAC(); } catch(e){}
  try {
    if(typeof AC === 'undefined' || !AC || AC.state !== 'running' || typeof v39Bus !== 'function' || typeof V39S !== 'object' || !(V39S.vol.sfx > 0)) return;
    const out = v39Bus(), t = AC.currentTime + .005;
    const tone = (f0, f1, dt0, dur, type, v) => {
      const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'triangle';
      o.frequency.setValueAtTime(f0, t + dt0); if(f1) o.frequency.exponentialRampToValueAtTime(f1, t + dt0 + dur);
      g.gain.setValueAtTime(.0001, t + dt0); g.gain.exponentialRampToValueAtTime(v || .08, t + dt0 + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dt0 + dur);
      o.connect(g); g.connect(out); o.start(t + dt0); o.stop(t + dt0 + dur + .02);
    };
    if(k === 'ga'){ tone(680, 420, 0, .065, 'triangle', .09); tone(760, 460, .085, .07, 'triangle', .08); return; }
    if(k === 'vit'){ tone(490, 310, 0, .11, 'sawtooth', .045); tone(460, 290, .14, .12, 'sawtooth', .04); return; }
    if(k === 'bo'){ tone(142, 108, 0, .32, 'sawtooth', .05); return; }
    if(k === 'de' || k === 'cuu'){ tone(330, 270, 0, .11, 'triangle', .07); tone(310, 260, .12, .12, 'triangle', .06); return; }
    if(k === 'heo'){ tone(190, 260, 0, .08, 'sawtooth', .045); tone(200, 270, .1, .09, 'sawtooth', .04); return; }
    if(k === 'ong'){ tone(220, 235, 0, .16, 'sawtooth', .03); return; }
    if(k === 'cho'){ tone(260, 165, 0, .07, 'triangle', .08); tone(290, 175, .1, .08, 'triangle', .07); return; }
    if(k === 'meo'){ tone(520, 740, 0, .11, 'sine', .07); tone(740, 460, .11, .16, 'sine', .07); return; }
    if(k === 'cuoc'){ tone(120, 58, 0, .09, 'triangle', .09); return; }
    if(k === 'tuoi' && typeof noise === 'function'){
      const s = AC.createBufferSource(); s.buffer = noise(); const fl = AC.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 1800; fl.Q.value = 1.6;
      const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
      s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()*.4); s.stop(t + .24); return;
    }
    if(k === 'tho' || k === 'ngua'){ tone(340, 520, 0, .08, 'sine', .06); }
  } catch(e){}
}
// ---------- sổ nông trại (mục tiêu nhẹ, độ khó 0) ----------
const V85F_MOC = [[3, 8], [5, 13], [8, 16], [13, 21], [21, 26], [34, 42]];
function v85fSoData(){ const S = v85fS(); if(!S) return {cay:{}, qua:{}, vat:{}, moc:0}; return S.so || (S.so = {cay:{}, qua:{}, vat:{}, moc:0}); }
function v85fGhiSo(nhom, id, muc){
  const so = v85fSoData(), g = so[nhom] || (so[nhom] = {}), moi = !g[id];
  if((g[id] || 0) < (muc || 1)) g[id] = muc || 1;
  if(moi){
    const n = Object.keys(so.cay).length + Object.keys(so.qua).length + Object.keys(so.vat).length;
    const bag = nhom === 'cay' ? V85F_CAY : nhom === 'qua' ? V85F_QUA : V85F_VAT, item = bag[id] || {};
    try { toast('📖 Sổ nông trại: thêm ' + (item.ic || '') + ' ' + (item.ten || id) + ' (' + n + ' loại)'); } catch(e){}
    for(const [m, thuong] of V85F_MOC){
      if(n >= m && (so.moc || 0) < m){
        so.moc = m; try { if(typeof PROF === 'object' && PROF){ PROF.money = (PROF.money || 0) + thuong; renderProfile && renderProfile(); } } catch(e){}
        try { toast('🌟 Mục tiêu nông trại ' + m + ' loại! +$' + thuong); if(typeof v78fSfx === 'function') v78fSfx('sparkle'); } catch(e){}
      }
    }
  }
}
function v85fSoDem(){
  const so = v85fSoData();
  return {cay:Object.keys(so.cay).length, cayTong:Object.keys(V85F_CAY).length, qua:Object.keys(so.qua).length, quaTong:Object.keys(V85F_QUA).length, vat:Object.keys(so.vat).length, vatTong:Object.keys(V85F_VAT).length};
}
function v85fSo(){
  const so = v85fSoData(), d = v85fSoDem(), tong = d.cay + d.qua + d.vat, max = d.cayTong + d.quaTong + d.vatTong;
  let el = document.getElementById('v85fSoDlg');
  if(!document.getElementById('v85fSoCss')){
    const st = document.createElement('style'); st.id = 'v85fSoCss';
    st.textContent = '#v85fSoDlg{position:fixed;inset:0;z-index:74;display:none;place-items:center;background:rgba(20,14,8,.55)}' +
      '#v85fSoDlg.on{display:grid}#v85fSoDlg .k{width:min(610px,94vw);max-height:86vh;overflow:auto;border-radius:16px;background:#fff8e6;border:3px solid #6b4a2a;padding:16px;font:700 16px/1.618 Nunito,sans-serif;color:#3a2410}' +
      '#v85fSoDlg .h{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:24px}#v85fSoDlg .x{min-height:44px;min-width:44px;padding:0 12px;border-radius:10px;border:2px solid #c9a26a;background:#fff;font:800 14px Nunito,sans-serif;color:#3a2410;cursor:pointer}' +
      '#v85fSoDlg .sec{margin:12px 0 6px;font-size:16px;font-weight:800;color:#5a3a1e}#v85fSoDlg .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px}' +
      '#v85fSoDlg .it{padding:8px 6px;border-radius:10px;border:2px solid #e2c99a;background:#fff;font-size:14px;display:flex;align-items:center;gap:6px;opacity:.55}' +
      '#v85fSoDlg .it.ok{opacity:1;border-color:#7cb342;background:#f4fbe9}#v85fSoDlg .bar{height:10px;border-radius:6px;background:#ead8b6;overflow:hidden;margin:6px 0 10px}#v85fSoDlg .bar i{display:block;height:100%;background:#7cb342}';
    document.head.appendChild(st);
  }
  if(!el){ el = document.createElement('div'); el.id = 'v85fSoDlg'; document.body.appendChild(el);
    el.addEventListener('click', e => { if(e.target === el || e.target.closest('[data-x]')) el.classList.remove('on'); }); }
  const sec = (title, bag, map) => `<div class="sec">${title}</div><div class="gr">${Object.keys(bag).map(k => { const o = bag[k], v = map[k] || 0; return `<div class="it ${v ? 'ok' : ''}"><span>${v ? o.ic : '❔'}</span><span>${o.ten}${v >= 2 ? ' ✓' : ''}</span></div>`; }).join('')}</div>`;
  const nextM = V85F_MOC.find(([m]) => tong < m);
  el.innerHTML = `<div class="k" role="dialog" aria-label="Sổ nông trại"><div class="h"><span>📖 Sổ nông trại (${tong}/${max})</span><button type="button" class="x" data-x="1" aria-label="Đóng">✕</button></div>
    <div style="font-size:14px">Thư thả trồng trọt &amp; chăm vật nuôi — không thua, không hết giờ.${nextM ? ' Mục tiêu nhẹ tiếp theo: <b>' + nextM[0] + ' loại</b> (+$' + nextM[1] + ').' : ' Bạn đã mở hết các mốc!'}</div>
    <div class="bar"><i style="width:${Math.round(tong/Math.max(1, max)*100)}%"></i></div>
    ${sec('🌱 Cây trồng (' + d.cay + '/' + d.cayTong + ')', V85F_CAY, so.cay)}
    ${sec('🌳 Cây ăn quả (' + d.qua + '/' + d.quaTong + ')', V85F_QUA, so.qua)}
    ${sec('🐔 Vật nuôi (' + d.vat + '/' + d.vatTong + ')', V85F_VAT, so.vat)}</div>`;
  el.classList.add('on');
  return tong + '/' + max;
}
function v85fInjectBagBtn(){
  const t = document.getElementById('v85bTui'); if(!t) return; const h = t.querySelector('.h'); if(!h || h.querySelector('[data-v85fso]')) return;
  const x = h.querySelector('.x'), b = document.createElement('button'); b.type = 'button'; b.className = 'x'; b.dataset.v85fso = '1'; b.textContent = '📖 Sổ nông trại'; b.style.marginLeft = 'auto'; b.style.marginRight = '6px';
  b.addEventListener('click', e => { e.stopPropagation(); v85fSo(); });
  if(x) h.insertBefore(b, x); else h.appendChild(b);
}
function v85fCuoc(hit){ const S = v85fS(); hit.cu = 'cuoc'; let n = 0; v85fHang(hit, (k, x, y) => { if(!S.o[k]){ S.o[k] = {c:null, p:0, t:v85fNow(), w:0}; n++; v85fBan(x, y, 42, 110, true); v85fFx('cuoc', x, y, 4); } }); v85fSfx('cuoc'); v85fDong('⛏️', 'cuoc'); if(n) toast('⛏️ Cuốc xong ' + n + ' luống. Cầm hạt giống rồi bấm E để gieo.'); v85fLuu(); }
function v85fGieo(key, hat){
  const S = v85fS(), c = V85F_CAY[hat]; if(!c) return; if(c.mua && !c.mua.includes(v85fMua())){ toast(c.ic + ' ' + c.ten + ' hợp gieo vào mùa ' + c.mua.map(m => ({xuan:'xuân', ha:'hạ', thu:'thu', dong:'đông'})[m]).join(', ') + ' — giờ gieo vẫn lên nhưng chậm hơn nhé.'); }
  if(!v85bBo('hat-' + hat)) return; const o = S.o[key]; o.c = hat; o.p = 0; o.t = v85fNow(); if(c.mua && !c.mua.includes(v85fMua())) o.p = -.236;
  const [gx, gy] = key.split(',').map(Number), px = gx*V85F_O + V85F_O/2, py = gy*V85F_O + V85F_O;
  v85fBan(px, py); v85fFx('gieo', px, py, 6); v85fDong('🌱'); toast('🌱 Đã gieo ' + c.ten.toLowerCase() + '. Tưới nước để lớn nhanh hơn!'); v85fGhiSo('cay', hat, 1); v85fLuu();
}
function v85fTuoi(hit){ const S = v85fS(), t = v85fNow(); hit.cu = 'binh-tuoi'; let n = 0; v85fHang(hit, (k, x, y) => { const o = S.o[k]; if(o && o.c){ v85fChot(o); o.w = t; n++; v85fBan(x, y); v85fFx('tuoi', x, y, 6); } }); v85fSfx('tuoi'); v85fDong('💧', 'binh-tuoi'); if(n) toast('💧 Tưới ' + n + ' luống — cây sẽ lớn nhanh gấp rưỡi trong nửa ngày.'); v85fLuu(); }
function v85fThu(key){
  const S = v85fS(), o = S.o[key], c = V85F_CAY[o.c]; if(!c) return; const id = o.c; v85bThem(id + '-sp', c.sl || 1);
  if(c.lai){ o.p = Math.max(0, 1 - c.lai/c.ngay); o.t = v85fNow(); o.w = 0; } else { o.c = null; o.p = 0; }
  const [gx, gy] = key.split(',').map(Number), px = gx*V85F_O + V85F_O/2, py = gy*V85F_O + V85F_O;
  v85fBan(px, py); v85fFx('thu', px, py, 8); v85fDong('🧺'); v85fGhiSo('cay', id, 2); v85fLuu();
  try { window.dispatchEvent(new CustomEvent('v85:thu', {detail:{loai:'cay', id}})); } catch(e){}
}
function v85fTrong(gc, loai){ const S = v85fS(); if(!v85bBo('cay-con-' + loai)) return; S.g[gc.id] = {c:loai, t:v85fNow(), h:0}; const [x, y] = v85fGocXY(gc); v85fBan(x, y, 68, 178, true); v85fFx('gieo', x, y, 7); v85fDong('🌳'); toast('🌳 Đã trồng cây ' + (V85F_QUA[loai] || {}).ten.toLowerCase() + '. Vài ngày nữa cây lớn, tới mùa sẽ ra quả.'); v85fGhiSo('qua', loai, 1); v85fLuu(); }
function v85fHai(gc){ const S = v85fS(), st = S.g[gc.id], q = V85F_QUA[st.c] || {}; v85bThem(st.c + '-sp', q.sl || 3); st.h = v85fNow(); const [x, y] = v85fGocXY(gc); v85fBan(x, y, 68, 178); v85fFx('thu', x, y - 42, 10); v85fDong('🧺'); v85fGhiSo('qua', st.c, 2); v85fLuu();
  try { window.dispatchEvent(new CustomEvent('v85:thu', {detail:{loai:'qua', id:st.c}})); } catch(e){} }
function v85fChoAn(a){ const S = v85fS(); if(!v85bBo('bao-thuc-an')) return; const st = S.v[a.id] || (S.v[a.id] = {}); st.an = v85fNow(); if(!st.sp) st.sp = st.an - (V85F_VAT[a.loai].ngay || 1)*V85F_NGAY*.618; a.hd = 'an'; a.cho = 2.6; v85fFx('an', a.x, a.y - 6, 5); v85fSfx(a.loai); v85fDong('🌽'); toast('🌽 ' + V85F_VAT[a.loai].ten + ' ăn ngon lành!'); v85fGhiSo('vat', a.loai, 1); v85fLuu(); }
function v85fVuot(a){ const S = v85fS(); const st = S.v[a.id] || (S.v[a.id] = {}); st.vui = v85fNow(); a.vuiT = (typeof realT === 'number' ? realT : 0) + 2.6; a.hd = 'vui'; a.cho = 1.6; v85fFx('vui', a.x, a.y - 14, 2); v85fSfx(a.loai); toast('💗 ' + V85F_VAT[a.loai].ten + ' vui lắm!'); v85fGhiSo('vat', a.loai, 1); v85fLuu(); }
function v85fLay(a){ const S = v85fS(), st = S.v[a.id], v = V85F_VAT[a.loai]; v85bThem(v.sp, 1); st.sp = v85fNow(); v85fFx('thu', a.x, a.y - 14, 7); v85fSfx(a.loai); v85fDong('🧺'); v85fGhiSo('vat', a.loai, 2); v85fLuu(); try { window.dispatchEvent(new CustomEvent('v85:thu', {detail:{loai:'vat', id:a.loai}})); } catch(e){} }
// động tác cúi làm ngắn (tư thế cui-lam của v85e) + tiếng
function v85fDong(ic, cu){ try { if(typeof v78fSfx === 'function') v78fSfx('pop'); } catch(e){} try { if(typeof V85E === 'object' && !V85E.cur && typeof PLAYER !== 'undefined'){ const p = v46Pos(PLAYER), tag = Date.now() + Math.random(), ms = Math.round(424/v85fSuc(cu || 'cuoc').toc);
  V85E.cur = {q:{k:'lam', a:{}, b:null, ray:[[p[0], p[1], 0]], id:'lam'}, steps:[{tu:'cui-lam', ray:[[p[0], p[1], 0]], o:1}], i:0, k:0, t:0, lam:tag}; v85eLoop(); setTimeout(() => { if(V85E.cur && V85E.cur.lam === tag){ V85E.cur = null; try { v85eScan(); } catch(e){} } }, ms); } } catch(e){} }
// ---------- khởi động ----------
function v85fTick(){
  const S = v85fS(); if(!S) return; const t = v85fNow(), se = v85fMua();
  if(S !== V85F.profRef){ V85F.profRef = S; v85fBanAll(); }
  for(const k in V85F.vk){ if(!S.o[k]) delete V85F.vk[k]; }
  for(const k in S.o){ const o = S.o[k], uot = o.w && t - o.w < V85F_NGAY/2 ? 1 : 0, key = (o.c ? o.c + ':' + v85fGiai(v85fTien(o, t)) : '0') + '|' + uot;
    if(V85F.vk[k] !== key){ const had = k in V85F.vk; V85F.vk[k] = key; if(had){ const [gx, gy] = k.split(',').map(Number); v85fBan(gx*V85F_O + V85F_O/2, gy*V85F_O + V85F_O); } } }
  for(const gc of V85F.goc){ const st = S.g[gc.id]; let key = '0';
    if(st && st.c){ const q = V85F_QUA[st.c] || {}, lon = (t - st.t)/((q.lon || 3)*V85F_NGAY);
      key = lon < 1 ? st.c + ':s' + Math.floor(lon*4) : st.c + ':' + (v85fQuaChin(gc, st, t) ? 'c' : 'm') + ':' + se; }
    if(V85F.gk[gc.id] !== key){ const had = gc.id in V85F.gk; V85F.gk[gc.id] = key; if(had){ const [x, y] = v85fGocXY(gc); v85fBan(x, y, 68, 178); } } }
}
function v85fInit(){
  if(/[?&]nov85f/.test(location.search)){ V85F.on = false; return; }
  V85F.initDone = true; v85fDo();
  try { Object.assign(V85B_MOI, {'hat-ca-rot':5, 'hat-cai-xanh':3, 'hat-hoa-cuc':3, 'cay-con-chuoi':1}); } catch(e){}   // đồ khởi đầu cho người chơi mới
  const p0 = v46Paint; v46Paint = function(g, x0, y0, w, h, lod){ p0(g, x0, y0, w, h, lod); try { v85fPaint(g, x0, y0, w, h, lod); } catch(e){ console.warn('v85f paint', e); } };
  if(typeof v46DrawGround === 'function'){ const dg0 = v46DrawGround; v46DrawGround = function(VBn){ const r = dg0.apply(this, arguments); try { v85fCollect(VBn); } catch(e){} return r; }; }
  if(typeof v46DrawRaw === 'function'){ const dr0 = v46DrawRaw; v46DrawRaw = function(a){ if(V85F.vi < V85F.vis.length){ try { v85fFlushCon(v46Pos(a)[1]); } catch(e){} } return dr0.apply(this, arguments); }; }
  if(typeof v47wWorld === 'function'){ const w0 = v47wWorld; v47wWorld = function(VBn){ try { v85fFlushCon(1e9); } catch(e){} const r = w0.apply(this, arguments); try { v85fDrawFx(); } catch(e){} return r; }; }
  if(typeof v60tBoxes === 'function' && typeof v60tDrawItem === 'function'){
    const tb0 = v60tBoxes; v60tBoxes = function(){ const B = tb0.apply(this, arguments); try { if(V85F.on && typeof V60T_M === 'object' && V60T_M.C && typeof v60tItem === 'function'){ const C = V60T_M.C; let n = 0; for(const a of v85fCon()){ const dx = a.x - C.cX, dy = a.y - C.cY, z = dx*C.fx + dy*C.fy; if(z > 14 && z < 1500 && Math.abs(dx*C.rx + dy*C.ry) < z*C.bw/2/C.F + 40){ v60tItem(z, 99, a, a.x, a.y); if(++n >= 26) break; } } } } catch(e){} return B; };
    const di0 = v60tDrawItem; v60tDrawItem = function(g, o, C, se, dt, dark){ if(o.t === 99){ try { v85fVeConTps(g, o, C); } catch(e){} return; } return di0.apply(this, arguments); };
  }
  if(typeof v85ActNguon === 'function') v85ActNguon(v85fHanh);
  if(typeof v85eE === 'function'){ const ve0 = v85eE; v85eE = function(){ if(typeof V85E === 'object' && V85E.cur && V85E.cur.lam){ V85E.cur = null; try { v85eScan(); } catch(e){} } return ve0.apply(this, arguments); }; }
  if(typeof v85bMo === 'function'){ const bm0 = v85bMo; v85bMo = function(){ const r = bm0.apply(this, arguments); try { v85fInjectBagBtn(); } catch(e){} return r; }; }
  if(typeof v85bTui === 'function'){ const bt0 = v85bTui; v85bTui = function(){ const r = bt0.apply(this, arguments); try { v85fInjectBagBtn(); } catch(e){} return r; }; }
  window.addEventListener('keydown', e => { if(e.code === 'Escape'){ const d = document.getElementById('v85fSoDlg'); if(d && d.classList.contains('on')){ e.preventDefault(); e.stopImmediatePropagation(); d.classList.remove('on'); } } }, true);
  let last = performance.now(); setInterval(() => { const n = performance.now(); try { v85fConBuoc(Math.min(.5, (n - last)/1000)); } catch(e){} last = n; }, 100);
  let tickAcc = 0; setInterval(() => { tickAcc += 424; if(V85F.tua > 1 || tickAcc >= 1618){ tickAcc = 0; try { v85fTick(); } catch(e){} } }, 424);
}
if(typeof v83fInit === 'function'){ const v85fPrev = v83fInit; v83fInit = function(){ const r = v85fPrev.apply(this, arguments); try { v85fInit(); } catch(e){ console.warn('v85f', e); } return r; }; }
