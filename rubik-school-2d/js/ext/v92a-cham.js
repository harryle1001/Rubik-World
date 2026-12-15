// v92 · giao diện chạm; các giá trị kích thước theo thang φ.
const V92 = {on: !/[?&]nov92(&|$)/.test(location.search), PHI: 1.61803};
(function v92Init(){
 if(!V92.on) return;
 const css=document.createElement('style'); css.textContent=`
 #v92Thanh,#v92Gio,#v92So{display:none;position:fixed;z-index:60;box-sizing:border-box;font:16px/1.1 sans-serif}
 body.v89g #v92Thanh{display:flex;left:max(6px,env(safe-area-inset-left));top:50%;transform:translateY(-50%);flex-direction:column;gap:6px}
 #v92Thanh button,#v92So{width:46px;height:46px;box-sizing:border-box;border:2px solid #5a3b2e;border-radius:6px;background:#fbf1d3;padding:0;cursor:pointer}
 #v92Thanh button.on{border-color:#f4c04e}
 body.v89g #v92So{display:block;right:max(16px,env(safe-area-inset-right));bottom:calc(max(16px,env(safe-area-inset-bottom)) + 62px);font-size:26px}
 body.v89g #v92Gio{display:block;right:calc(max(10px,env(safe-area-inset-right)) + 84px);top:max(6px,env(safe-area-inset-top));width:110px;height:68px;background:#fbf1d3;border:2px solid #5a3b2e;border-radius:6px;padding:2px;color:#352515;pointer-events:none}
 #v92Gio small{display:block;font-size:16px} #v92Gio progress{display:block;width:100%;height:6px}
 body.v89g #v89Btn{border:2px solid #5a3b2e;border-radius:6px;background:#fbf1d3;box-shadow:none}
 body.v88mv #v92Thanh,body.v88mv #v92Gio,body.v88mv #v92So{opacity:.382}
 `;document.head.appendChild(css);
 const thanh=document.createElement('div');thanh.id='v92Thanh';
 for(let i=0;i<5;i++){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Chọn ô dụng cụ '+(i+1));b.onclick=()=>{v85bChon(i);ve()};thanh.appendChild(b)}
 const gio=document.createElement('div');gio.id='v92Gio';gio.setAttribute('aria-label','Giờ và sức');
 const so=document.createElement('button');so.id='v92So';so.type='button';so.textContent='📔';so.setAttribute('aria-label','Sổ Khám Phá');so.onclick=()=>{if(typeof v91So==='function') v91So();else v89Mo('do')};
 document.body.append(thanh,gio,so);
 // Bắt phím trước lớp túi cũ, chỉ khi đang chơi và không nhập chữ.
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||!['KeyI','Tab','KeyJ'].includes(e.code))return;
  const t=e.target;if(t&&( /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;
  if(!v89Choi())return;
  if(!V89.mo&&typeof v70sUiBusy==='function'&&v70sUiBusy())return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='KeyJ'){if(typeof v91So==='function')v91So();else v89Mo('do');}
  else if(V89.mo)v89Dong();else v89Mo();
 },true);
 function ve(){try{const s=v85bS();if(!s)return;thanh.querySelectorAll('button').forEach((b,i)=>{const id=s.thanh[i];b.innerHTML=id?v85bHinh(id,26):'';b.classList.toggle('on',i===s.cam)});const suc=Math.round(v86dSuc());gio.dataset.suc=String(suc);gio.innerHTML='<b>'+fmt(clock)+'</b><small>'+v89Esc(v89Chu('#v86lChip'))+'</small><progress max="100" value="'+suc+'"></progress>'}catch(e){}}
 setInterval(ve,1000);ve();
 if(typeof v91So==='function'){const cu=v91So;v91So=function(){const k=cu.apply(this,arguments);const mon={'sinh-hoc':'Sinh học','moi-truong':'Môi trường','khoa-hoc':'Khoa học',toan:'Toán','dia-li':'Địa lí','tieng-viet':'Tiếng Việt'},goi={farm:'trồng cây',cau:'câu cá',nau:'nấu ăn',ban:'bán hàng',ngam:'ngắm cảnh','ban-be':'kết bạn'};const nd=document.querySelector('#v89Tui .nd');if(nd)nd.querySelectorAll('p').forEach(p=>{p.textContent=p.textContent.replace(/^🔒 ([\w-]+) · Thử hoạt động ([\w-]+)$/,(_,m,g)=>'🔒 '+(mon[m]||m)+' · Hãy thử '+(goi[g]||g))});return k}}
})();

// Di chuyển bằng cùng các phím và va chạm của người chơi; không dịch chuyển nhân vật.
function v92Huy(){
 if(!V92.dang) return;
 V92.dang = null;
 keys.left = keys.right = keys.up = keys.down = false;
}
function v92ChamToi(wx, wy){
 if(!V92.on || !PLAYER || !PLAYER.visible || !Number.isFinite(wx) || !Number.isFinite(wy)) return null;
 v92Huy();
 const p = v46Pos(PLAYER); let vat = null, best = 22 / Math.max(cam.z, .382);
 for(const a of agents){
  if(!a || a === PLAYER || a.isPlayer || a.hidden || !a.visible || a.inSub) continue;
  const q = v46Pos(a), d = Math.hypot(q[0] - wx, q[1] - wy);
  if(d < best){ best = d; vat = a; }
 }
 let dich = [wx, wy];
 if(vat){ const q = v46Pos(vat), d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, cach = 26;
  dich = [q[0] + (p[0] - q[0])*cach/d, q[1] + (p[1] - q[1])*cach/d]; }
 const o = v46ToOld(dich[0], dich[1]);
 if(typeof LOCKS !== 'undefined' && PROF && LOCKS.some(z => inside(z.r, o[0], o[1]) && PROF.level < z.lvl)) return {dich, vat: vat && (vat.id || vat.name || 'người')};
 V92.dang = {dich, vat, den: performance.now() + 6000};
 return {dich, vat: vat && (vat.id || vat.name || 'người')};
}
if(V92.on){
 const v92HuyTuDongCu = cancelAuto;
 cancelAuto = function(){ v92Huy(); return v92HuyTuDongCu.apply(this, arguments); };
 const v92CapNhatCu = extUpdate;
 extUpdate = function(dt){
  const d = V92.dang;
  if(d){
   if(!PLAYER || !PLAYER.visible || !PLAYER.controlled || performance.now() > d.den || (typeof v79kWorld === 'function' && !v79kWorld()) || V89.mo || document.getElementById('v91Hoi') || (typeof v70sUiBusy === 'function' && v70sUiBusy())) v92Huy();
   else { const p = v46Pos(PLAYER), dx = d.dich[0] - p[0], dy = d.dich[1] - p[1];
    if(Math.hypot(dx, dy) < 10){ const a = d.vat; v92Huy(); if(a && typeof V78R_FR !== 'undefined' && V78R_FR.some(f => f.id === a.id)) v78rTalk(a.id); }
    else { keys.left = dx < -6; keys.right = dx > 6; keys.up = dy < -6; keys.down = dy > 6; }
   }
  }
  return v92CapNhatCu.apply(this, arguments);
 };
 let bam = null, truoc = 0;
 cvs.addEventListener('pointerdown', e => { if(e.button !== 0 || !v89Choi()) return; bam = {id:e.pointerId, x:e.clientX, y:e.clientY}; }, true);
 cvs.addEventListener('pointermove', e => { if(bam && e.pointerId === bam.id && Math.hypot(e.clientX-bam.x,e.clientY-bam.y) > 16){ bam = null; v92Huy(); } }, true);
 cvs.addEventListener('pointercancel', () => { bam = null; v92Huy(); }, true);
 cvs.addEventListener('pointerup', e => {
  if(!bam || e.pointerId !== bam.id) return;
  const b = bam; bam = null;
  if(Math.hypot(e.clientX-b.x,e.clientY-b.y) > 16 || !v89Choi() || (typeof v79kWorld === 'function' && !v79kWorld()) || V89.mo || document.getElementById('v91Hoi') || (typeof v70sUiBusy === 'function' && v70sUiBusy())) return;
  const now = performance.now();
  if(e.pointerType !== 'mouse' && now-truoc < 262){ truoc = 0; v92Huy(); v79kJump(); return; }
  truoc = now;
  const r = cvs.getBoundingClientRect(), q = toWorldRaw(e.clientX-r.left,e.clientY-r.top);
  v92ChamToi(q[0],q[1]);
 }, true);
 window.addEventListener('keydown', e => { if(/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)) v92Huy(); }, true);
 window.addEventListener('blur', v92Huy);
}
