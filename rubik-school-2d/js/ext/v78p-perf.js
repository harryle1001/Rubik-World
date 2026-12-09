// ================= v78p · HIỆU NĂNG: ban đêm rẻ hơn, khởi động không tự hạ đồ hoạ oan, chế độ Mượt / Cân bằng / Đẹp =================
// Đo bằng tools/build/v78p-perf.js (giả đồng hồ + ép thời tiết, lấy trung vị). Nguyên nhân FPS "tụt" trong phonecheck:
// game chạy theo giờ thật → buổi tối luôn gặp ĐÊM (lớp tối + đèn) và thời tiết ngẫu nhiên; ban đêm tô cả màn hình nhiều lần hơn.
// Tên toàn cục tiền tố v78p / V78P.
const V78P = {vig:null, vigKey:'', t0:0, warm:6000, win:5000, acc:0, n:0, checked:false};

// ---------- 1. viền tối ban đêm (v70fSky): vẽ sẵn 1 lần đúng cỡ canvas, mỗi khung chỉ chép 4 dải mép (giữa trong suốt) ----------
// Trước: mỗi khung phóng ảnh 256×256 lên 124% màn hình (lọc song tuyến cả màn hình). Giờ: chép không phóng, bỏ ~17% giữa.
function v78pVig(g, img, a){
  const Wd = cvs.width, Hd = cvs.height, key = Wd + 'x' + Hd + ':' + cw + 'x' + ch + ':' + DPR;
  if(V78P.vigKey !== key){
    const c = V78P.vig || (V78P.vig = document.createElement('canvas')); c.width = Wd; c.height = Hd;
    const x = c.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0); x.drawImage(img, -cw*.12, -ch*.12, cw*1.24, ch*1.24); V78P.vigKey = key;
  }
  // vùng trong suốt: ảnh gốc trong suốt trong bán kính 60/256 → elip bán trục 0,29 màn hình; hình chữ nhật nội tiếp 0,30–0,70
  const x0 = Math.floor(Wd*.3), x1 = Math.ceil(Wd*.7), y0 = Math.floor(Hd*.3), y1 = Math.ceil(Hd*.7), c = V78P.vig;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a;
  g.drawImage(c, 0, 0, Wd, y0, 0, 0, Wd, y0); g.drawImage(c, 0, y1, Wd, Hd - y1, 0, y1, Wd, Hd - y1);
  g.drawImage(c, 0, y0, x0, y1 - y0, 0, y0, x0, y1 - y0); g.drawImage(c, x1, y0, Wd - x1, y1 - y0, x1, y0, Wd - x1, y1 - y0);
  g.restore();
}

// ---------- 2. gộp 2 lớp phủ màu đặc (A rồi B, cùng kiểu "source-over") thành 1 màu: alpha = a + b − ab ----------
var V78P_TINT;
function v78pTint(a, b){
  if(!b) return a; if(!V78P_TINT) V78P_TINT = new Map(); const k = a + '|' + b; let r = V78P_TINT.get(k); if(r) return r;
  const p = s => { const m = String(s).match(/rgba?\(([^)]+)\)/); const v = m ? m[1].split(',').map(Number) : [0, 0, 0, 0]; if(v.length < 4) v[3] = 1; return v; };
  const A = p(a), B = p(b), al = A[3] + B[3] - A[3]*B[3];
  if(al <= 0) r = 'rgba(0,0,0,0)';
  else { const c = i => Math.round((B[i]*B[3] + A[i]*A[3]*(1 - B[3]))/al); r = `rgba(${c(0)},${c(1)},${c(2)},${+al.toFixed(4)})`; }
  if(V78P_TINT.size > 64) V78P_TINT.clear(); V78P_TINT.set(k, r); return r;
}

// ---------- 3. chỉ ghi DOM khi giá trị đổi (updatePanel cũ ghi ~90 nút + chữ mỗi 0,3 s → tính lại CSS liên tục) ----------
function v78pText(el, v){ if(el && el.textContent !== v) el.textContent = v; }
function v78pAttr(el, k, v){ v = String(v); if(el && el.getAttribute(k) !== v) el.setAttribute(k, v); }
var V78P_HTML;   // var: các hàm này được gọi cả trước khi file này chạy tới (updatePanel lúc tải game)
function v78pHtml(el, v){ if(!el) return; const m = V78P_HTML || (V78P_HTML = new WeakMap()), o = m.get(el);
  if(o && o.v === v && el.innerHTML === o.h) return;   // chỗ khác có sửa ô này thì vẫn ghi lại
  el.innerHTML = v; m.set(el, {v, h:el.innerHTML}); }

// ---------- 4. đồ hoạ tự động: Mượt / Cân bằng / Đẹp (dùng lại bộ v70f) ----------
// Lỗi cũ: vừa vào game, máy bận dựng bộ nhớ đệm các khu (3–5 giây chậm) → v70f tưởng máy yếu, hạ mức đồ hoạ VÀ LƯU LẠI
// → lần sau vào game vẫn ở mức thấp (canvas mờ) dù máy chạy tốt. Sửa:
//  a) 6 giây đầu sau khi vào game là thời gian khởi động: không tự hạ (v70f) và không giảm độ nét (v26).
//  b) Sau đó đo 5 giây: FPS trung bình < 45 → hạ 1 mức (Đẹp → Cân bằng → Mượt). Sau đó v70f vẫn theo dõi như cũ.
//  c) Mức do máy TỰ hạ không lưu; chỉ lưu mức người chơi tự chọn → mỗi lần vào game máy được đo lại công bằng.
const V78P_PICK = 'truong-v78p-gfx-pick';
function v78pReady(now){
  if(typeof PLAYER === 'undefined' || !PLAYER || !PLAYER.visible){ V78P.t0 = 0; return false; }
  if(!V78P.t0) V78P.t0 = now; return now - V78P.t0 > V78P.warm;
}
function v78pGfxInit(){
  if(typeof V70F !== 'object' || typeof v70fSet !== 'function') return;
  V70F_QN[0] = 'Mượt'; V70F_QN[1] = 'Cân bằng'; V70F_QN[2] = 'Đẹp';
  let pick = null; try { pick = localStorage.getItem(V78P_PICK); } catch(e){}
  // máy từng bị hạ oan (bản cũ lưu mức tự hạ): người chơi chưa tự chọn lần nào → đo lại từ mức đoán theo máy
  if(V70F.auto && !pick && typeof v70fGuess === 'function'){ const g = v70fGuess(); if(g !== V70F.q){ V70F.q = g; try { v70fApply(); } catch(e){} } }
  const set0 = v70fSet; v70fSet = function(q, auto){ V78P.noSave = !!auto; if(!auto) try { localStorage.setItem(V78P_PICK, '1'); } catch(e){}
    try { return set0.apply(this, arguments); } finally { V78P.noSave = false; } };
  const sv0 = v70fSave; v70fSave = function(){ if(V78P.noSave) return; return sv0.apply(this, arguments); };
  const tk0 = v70fTick; v70fTick = function(now){ const r = tk0.apply(this, arguments);
    if(!v78pReady(now)){ V70F.slow = 0; V78P.acc = 0; V78P.n = 0; return r; }
    if(!V78P.checked && V70F.auto && V70F.on && !document.hidden && !(typeof openModal !== 'undefined' && openModal)){
      const dt = now - (V78P.last || now); V78P.last = now; if(dt > 0 && dt < 250){ V78P.acc += dt; V78P.n++; }
      if(V78P.acc >= V78P.win){ V78P.checked = true; V78P.fps5 = V78P.n*1000/V78P.acc; if(V78P.fps5 < 45 && V70F.q > 0){ V70F.down = now; V70F.slow = 0; v70fSet(V70F.q - 1, true); } }
    } else V78P.last = now;
    return r; };
  if(typeof v26Res === 'function'){ const r0 = v26Res; v26Res = function(){ if(!v78pReady(performance.now())) return; return r0.apply(this, arguments); }; }
}

function v78pInit(){
  try { v78pGfxInit(); } catch(e){ console.warn('v78p gfx', e); }
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v78p = V78P;
}
