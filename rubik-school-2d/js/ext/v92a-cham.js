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
