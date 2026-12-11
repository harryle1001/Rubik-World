// v87p — lõi mượt cho điện thoại yếu (đo bằng CPU ×4, màn dọc; khung 45 ms → 31 ms):
//  1) Luật CSS kiểu `body:has(.modal:not([hidden])) …` (11 luật): MỖI lần HUD đổi một chữ, trình duyệt phải xét lại
//     :has cho cả trang → tính lại style toàn trang ~3 lần mỗi khung (≈ 10 ms/khung trên máy yếu).
//     Đổi lúc chạy: `CHỦ:has(ĐỐI)` → `CHỦ.v87hN`, `CHỦ:not(:has(ĐỐI))` → `CHỦ:not(.v87hN)`; lớp v87hN do JS bật/tắt
//     mỗi khung bằng querySelector (không ép tính style). Kết quả hiển thị y như cũ, trễ tối đa 1 khung.
//  2) v79kWorld() và v70sUiBusy() hỏi trạng thái DOM (elementFromPoint, getBoundingClientRect, offsetParent,
//     querySelector dài) hàng chục lần mỗi giây từ ~10 bộ hẹn giờ HUD + mỗi khung → nhớ kết quả 100 ms (162/φ),
//     xoá nhớ ngay khi người chơi chạm/bấm phím hoặc khi openModal / PLAYER đổi trạng thái.
// Tắt thử: ?nov87p
const V87P = {on: !/[?&]nov87p/.test(location.search), TTL: 100, w: null, b: null, has: [], map: new Map(), seen: new WeakMap(), n: 0, hit: 0, miss: 0, fr: 0};

// ---------- 1) :has → lớp do JS giữ ----------
function v87pClose(s, i){ let d = 0; for(; i < s.length; i++){ const c = s[i]; if(c === '(') d++; else if(c === ')'){ if(--d === 0) return i; } } return -1; }   // i trỏ vào '(' mở
function v87pCls(subj, arg){
  const k = subj + '|' + arg; let h = V87P.map.get(k);
  if(!h){ h = {subj, arg, cls: 'v87h' + V87P.map.size, body: subj === 'body', on: false, parts: []}; V87P.map.set(k, h); V87P.has.push(h);
    // giữ nguyên độ ưu tiên (specificity) của :has(ĐỐI): thêm từng vế của ĐỐI kèm :not(*) (không bao giờ khớp) vào :is()
    const P = []; let d = 0, q = '', a0 = 0; for(let i = 0; i <= arg.length; i++){ const c = arg[i]; if(q){ if(c === q) q = ''; continue; } if(c === '"' || c === "'"){ q = c; continue; }
      if(c === '(' || c === '[') d++; else if(c === ')' || c === ']') d--; else if((c === ',' && d === 0) || i === arg.length){ const t = arg.slice(a0, i).trim(); if(t){ P.push(t + ':not(*)'); h.parts.push(t); } a0 = i + 1; } }
    h.is = ':is(.' + h.cls + (P.length ? ', ' + P.join(', ') : '') + ')'; }
  return h;
}
function v87pSel(sel){
  let out = sel, guard = 0;
  while(guard++ < 24){
    const p = out.indexOf(':has('); if(p < 0) break;
    const e = v87pClose(out, p + 4); if(e < 0) return null;
    const arg = out.slice(p + 5, e).trim(); let a = p, b = e + 1, neg = false;
    if(out.slice(Math.max(0, p - 5), p) === ':not(' && out[e + 1] === ')'){ neg = true; a = p - 5; b = e + 2; }
    let s = a; while(s > 0 && /[\w#.\-]/.test(out[s - 1])) s--;
    const subj = out.slice(s, a); if(!subj || /:has\(/.test(arg)) return null;       // chủ thể lạ → để nguyên luật
    const h = v87pCls(subj, arg);
    out = out.slice(0, a) + (neg ? ':not(' + h.is + ')' : h.is) + out.slice(b);
  }
  return out.includes(':has(') ? null : out;
}
function v87pRules(list){
  let n = 0;
  for(let i = 0; i < list.length; i++){ const r = list[i];
    if(r.cssRules && r.cssRules.length && !r.selectorText){ n += v87pRules(r.cssRules); continue; }
    const s = r.selectorText; if(!s || s.indexOf(':has(') < 0) continue;
    const t = v87pSel(s); if(t){ try { r.selectorText = t; n++; } catch(e){} } }
  return n;
}
function v87pScan(){
  let n = 0;
  for(const sh of document.styleSheets){ let R; try { R = sh.cssRules; } catch(e){ continue; }
    const node = sh.ownerNode, sig = R.length + ':' + (node && node.tagName === 'STYLE' ? node.textContent.length : 0);
    if(V87P.seen.get(sh) === sig) continue; V87P.seen.set(sh, sig);
    try { n += v87pRules(R); } catch(e){} }
  if(n){ V87P.n += n; v87pPoll(); }
}
// một vế của ĐỐI có khớp phần tử nào dưới root không — đi đường nhanh (#id → getElementById, .lớp → danh sách sống) thay vì quét cả trang
function v87pHit(root, part){
  const m = /^([#.])([\w-]+)/.exec(part);
  if(m && m[1] === '#'){ const el = document.getElementById(m[2]); return !!el && el.matches(part) && (root === document || root.contains(el)); }
  if(m){ const L = root.getElementsByClassName(m[2]); for(let i = 0; i < L.length; i++) if(L[i].matches(part)) return true; return false; }
  return !!root.querySelector(part);
}
function v87pAny(root, h){ for(let i = 0; i < h.parts.length; i++) if(v87pHit(root, h.parts[i])) return true; return false; }
function v87pPoll(all){
  const H = V87P.has;
  for(let i = 0; i < H.length; i++){ const h = H[i];
    try {
      if(h.body){ const on = v87pAny(document, h); if(on !== h.on || document.body.classList.contains(h.cls) !== on){ h.on = on; document.body.classList.toggle(h.cls, on); } }
      else if(all !== false){ const L = document.querySelectorAll(h.subj); for(let j = 0; j < L.length; j++){ const on = v87pAny(L[j], h); if(L[j].classList.contains(h.cls) !== on) L[j].classList.toggle(h.cls, on); } }
    } catch(e){ }
  }
}
function v87pBeat(){
  requestAnimationFrame(v87pBeat);
  if((++V87P.fr & 63) === 0) v87pScan();          // style chèn muộn (phần tải dần) → quét lại ~1 lần/giây, chỉ tờ mới/đổi
  v87pPoll((V87P.fr & 3) === 0);       // chủ thể không phải body (ít đổi) → 1 lần mỗi 4 khung
}

// ---------- 2) nhớ kết quả các câu hỏi trạng thái DOM ----------
function v87pKey(){
  let k = 0;
  try { if(typeof openModal !== 'undefined' && openModal) k |= 1; } catch(e){}
  try { if(typeof PLAYER !== 'undefined' && PLAYER){ if(PLAYER.visible) k |= 2; if(PLAYER.controlled) k |= 4; } } catch(e){}
  return k;
}
function v87pMemo(fn){
  const m = {t: -1e9, k: -1, v: undefined};
  const f = function(){
    if(arguments.length) return fn.apply(this, arguments);
    const now = performance.now(), k = v87pKey();
    if(now - m.t < V87P.TTL && k === m.k){ V87P.hit++; return m.v; }
    V87P.miss++; m.v = fn.apply(this, arguments); m.t = now; m.k = k; return m.v;
  };
  f.v87p = m; return f;
}
function v87pDrop(){ if(V87P.w && V87P.w.v87p) V87P.w.v87p.t = -1e9; if(V87P.b && V87P.b.v87p) V87P.b.v87p.t = -1e9; setTimeout(v87pPoll, 0); }
function v87pWrap(){
  if(typeof v79kWorld === 'function' && v79kWorld !== V87P.w){ V87P.w = v87pMemo(v79kWorld); v79kWorld = V87P.w; }
  if(typeof v70sUiBusy === 'function' && v70sUiBusy !== V87P.b){ V87P.b = v87pMemo(v70sUiBusy); v70sUiBusy = V87P.b; }
}
function v87pInit(){
  if(!V87P.on) return;
  v87pWrap();
  // file khác có thể bọc lại sau (init trễ) → bọc lại lớp ngoài cùng trong 16 giây đầu
  let n = 0; const id = setInterval(() => { try { v87pWrap(); } catch(e){} if(++n > 16) clearInterval(id); }, 1000);
  for(const ev of ['pointerdown', 'pointerup', 'keydown', 'keyup', 'click', 'touchstart', 'touchend']) window.addEventListener(ev, v87pDrop, {capture: true, passive: true});
  try { v87pScan(); } catch(e){ console.warn('v87p scan', e); }
  requestAnimationFrame(v87pBeat);
}
if(typeof v83fInit === 'function'){ const v87pPrev = v83fInit; v83fInit = function(){ const r = v87pPrev.apply(this, arguments); try { v87pInit(); } catch(e){ console.warn('v87p', e); } return r; }; }
