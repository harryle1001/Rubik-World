// ================= v78h · NÉT 2K: nâng trần mật độ điểm ảnh của bản đồ lên ~2K (tối đa 3×), v26 vẫn tự hạ theo FPS =================
// Trước: DPR bị chặn ở 2 (Cao) / 1.5 (Vừa) → điện thoại màn 3× bị mờ. Giờ: Cao = "2K" (≤ 2560×1440 điểm ảnh, tối đa 3×), Vừa = 2×.
// v26 hạ dần 3 → 2.5 → 2 → 1.5 → 1.25 → 1 khi FPS < 50 và nâng lại khi mượt. Mọi tên toàn cục có tiền tố v78h / V78H.
const V78H_BUDGET = 2560*1440;                 // "2K" ≈ 3,7 triệu điểm ảnh mỗi khung hình
const V78H_Q = [.85, 2, 3];                    // trần DPR theo mức đồ hoạ Thấp / Vừa / Cao (Cao còn bị giới hạn bởi ngân sách 2K)
const V78H = {on:false, real:1, cap:2};

function v78hReal(){
  let m = 1; for(const r of [3, 2.75, 2.625, 2.5, 2.25, 2, 1.75, 1.5, 1.25]) try { if(matchMedia(`(min-resolution: ${r}dppx)`).matches){ m = r; break; } } catch(e){}
  return Math.max(m, (typeof V26 === 'object' && V26.real) || 1);     // devicePixelRatio có thể đã bị chặn ở 2 từ trước
}
// trần theo màn hình: không vượt DPR thật, không vượt 3×; trên 2× thì chỉ khi còn trong ngân sách 2K
function v78hCap(){
  const a = Math.max(1, (cw || innerWidth)*(ch || innerHeight));
  if(typeof v78wGpuOn === 'function' && v78wGpuOn()) return Math.max(1, Math.min(2, V78H.real));   // v78w chép canvas sang GPU mỗi khung → giữ ≤ 2×
  return Math.max(1, Math.min(3, V78H.real, Math.max(2, Math.sqrt(V78H_BUDGET/a))));
}
// resize() gốc chặn DPR ở 2 → nới ra theo V26.dpr (đã gồm trần 2K và mức v26 tự hạ)
function v78hFix(){
  if(!V78H.on || typeof V26 !== 'object' || !V26ON) return;
  const cap = v78hCap(); if(cap !== V78H.cap){ V78H.cap = cap; return v78hApply(); }
  const d = Math.max(.5, V26.dpr || 1); if(Math.abs(d - DPR) < .01) return;
  DPR = d; cvs.width = Math.round(cw*DPR); cvs.height = Math.round(ch*DPR);
}
function v78hApply(){
  if(typeof V26 !== 'object' || !V26ON) return;
  const q = typeof V70F === 'object' ? V70F.q : 1; V78H.cap = v78hCap();
  V26.native = Math.min(V78H.cap, V78H_Q[q] || 2);
  if(typeof V90 !== "undefined" && V90.on) V26.native = Math.max(1, Math.floor(V26.native));
  if(V26.native <= 1) V26.li = V26.levels.length - 1; else if(V26.levels[V26.li] > V26.native) V26.li = V26.levels.findIndex(l => l <= V26.native);
  V26.dpr = Math.min(V26.native, V26.levels[V26.li] || V26.native);
  try { resize(); } catch(e){}
}
function v78hNote(){ const n = document.getElementById('v70fNote'); if(!n || !V78H.on) return; const px = Math.round(cw*DPR) + '×' + Math.round(ch*DPR);
  if(!n.dataset.v78) n.dataset.v78 = 1; n.textContent = n.textContent.replace(/ · Ảnh .*$/, '') + ' · Ảnh ' + px + (V26.dpr < V26.native ? ' (tự hạ cho mượt)' : ''); }

function v78hInit(){
  if(typeof V26 !== 'object' || !V26ON) return;
  V78H.real = v78hReal(); V78H.on = true;
  V26.levels = (typeof V90 !== "undefined" && V90.on) ? [3, 2, 1] : [3, 2.5, 2, 1.5, 1.25, 1]; V26.li = 0;
  if(typeof V70F === 'object') V70F.realDpr = Math.min(3, V78H.real);
  const r0 = resize; resize = function(){ const r = r0.apply(this, arguments); v78hFix(); return r; };
  new ResizeObserver(() => v78hFix()).observe(stage);          // ResizeObserver gốc gọi thẳng resize cũ → sửa lại ngay sau nó
  addEventListener('orientationchange', () => setTimeout(v78hFix, 300));
  if(typeof v70fApply === 'function'){ const a0 = v70fApply; v70fApply = function(){ const r = a0.apply(this, arguments); v78hApply(); return r; }; }
  if(typeof v70fSetUi === 'function'){ const u0 = v70fSetUi; v70fSetUi = function(){ const r = u0.apply(this, arguments); try { v78hNote(); } catch(e){} return r; }; }
  v78hApply();
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v78h = {V78H, V26, dpr:() => DPR};
}
