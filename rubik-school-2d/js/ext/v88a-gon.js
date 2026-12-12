// v88a — điện thoại: (1) cần điều khiển cố định để đi LÊN/XUỐNG chắc chắn (vuốt vẫn dùng được),
//  (2) HUD gọn theo φ (thang 1/φ = .618, vùng 61.8/38.2) + tự mờ khi đang đi, (3) camera KHOÁ cứng vào nhân vật (không lerp/trôi).
// Tắt thử: ?nov88
const V88 = {on: !/[?&]nov88/.test(location.search), lock: true, mv: false, idle: 0, PHI: 1.61803};
(function v88Init(){
  if(!V88.on){ V88.lock = false; return; }
  const φ = V88.PHI, S = [6, 10, 16, 26, 42, 68, 110];
  const css = `
body.v32phone.v88 #stage .mjoy{display:block!important;width:${S[6]}px!important;height:${S[6]}px!important;left:max(${S[2]}px,env(safe-area-inset-left))!important;bottom:max(${S[2]}px,env(safe-area-inset-bottom))!important;top:auto!important;opacity:.55;z-index:125}
body.v32phone.v88 #stage .mjoy.on{opacity:.95}
body.v32phone.v88 #stage .mjoyk{width:${S[4]}px!important;height:${S[4]}px!important;margin:-${S[4]/2}px 0 0 -${S[4]/2}px!important}
body.v88 #v85bBar,body.v88 #v70eGo,body.v88 #v41Col,body.v88 #v75uFab,body.v88 #v70sIc,body.v88 #v32MisBtn,body.v88 #v32LogBtn,body.v88 #toast,body.v88 #mentor,body.v88 #v85ePill,body.v88 #v76gChip{transition:opacity 262ms ease}
body.v88.v88mv #v85bBar,body.v88.v88mv #v70eGo,body.v88.v88mv #v41Col,body.v88.v88mv #v75uFab,body.v88.v88mv #v70sIc,body.v88.v88mv #v32MisBtn,body.v88.v88mv #v32LogBtn,body.v88.v88mv #toast,body.v88.v88mv #mentor,body.v88.v88mv #v85ePill,body.v88.v88mv #v76gChip{opacity:.236!important}
body.v32phone.v88 #v78sCard,body.v32phone.v88 #v70sCard{inset:auto!important;left:50%!important;top:38.2vh!important;transform:translateX(-50%);width:min(61.8vw,420px);max-height:23.6vh;overflow:hidden;padding:${S[2]}px!important;border-radius:${S[2]}px;pointer-events:none!important;background:rgba(8,12,30,.78)!important;place-items:center}
body.v32phone.v88 #v78sCard .t{font-size:${S[3]}px!important;margin:${S[0]}px 0!important}
body.v32phone.v88 #v78sCard .g{display:none}
body.v32phone.v88 #toast{left:${S[6]+S[3]}px!important;right:${S[5]}px!important;width:auto!important;max-width:none!important;pointer-events:none!important;z-index:40!important}
@media (max-height:500px){
  body.v32phone.v88 #toast{zoom:${(1/φ*1.2).toFixed(3)}}
  body.v32phone.v88 #v70eGo{min-height:44px}
  body.v32phone.v88 #v70sDlg .v70sBox{width:min(61.8vw,560px);grid-template-columns:${S[5]-6}px 1fr;gap:${S[1]}px;padding:${S[1]}px ${S[1]}px ${S[0]}px}
  body.v32phone.v88 #v70sDlg .v70sPor{width:${S[5]-6}px;height:${S[5]-6}px}
  body.v32phone.v88 #v70sDlg .v70sTx{font-size:16px;line-height:1.3;min-height:0;max-height:38.2vh;overflow:auto}
  body.v32phone.v88 #v70sDlg{justify-content:flex-end;padding-right:${S[2]}px}
}
@media (orientation:portrait){
  body.v32phone.v88 #v70sDlg .v70sBox{max-height:38.2vh;grid-template-columns:${S[5]}px 1fr;gap:${S[1]}px;padding:${S[1]}px}
  body.v32phone.v88 #v70sDlg .v70sPor{width:${S[5]}px;height:${S[5]}px}
  body.v32phone.v88 #v70sDlg .v70sTx{font-size:16px;line-height:1.4;min-height:0;max-height:22vh;overflow:auto}
}`;
  const st = document.createElement('style'); st.id = 'v88Css'; st.textContent = css; document.head.appendChild(st);
  document.body.classList.add('v88');
  // chống kéo/cuộn trang làm ngắt vuốt (kéo-làm-mới, thanh địa chỉ co giãn)
  document.documentElement.style.overscrollBehavior = 'none'; document.body.style.overscrollBehavior = 'none';
  // mờ HUD khi đang đi, hiện lại sau 1618 ms đứng yên
  setInterval(() => {
    const k = typeof keys !== 'undefined' && (keys.up || keys.down || keys.left || keys.right), mv = !!(k || (typeof PLAYER !== 'undefined' && PLAYER && PLAYER.controlled && PLAYER.moving));
    if(mv){ V88.idle = 0; if(!V88.mv){ V88.mv = true; document.body.classList.add('v88mv'); } }
    else if(V88.mv && (V88.idle += 162) >= 1618){ V88.mv = false; document.body.classList.remove('v88mv'); }
  }, 162);
  // vuốt: lắng nghe cả lớp phủ HUD trong sân khấu (không chỉ canvas) khi ngón bắt đầu ở vùng trống
  // lời NPC/thầy: tự mở rộng 7 giây để đọc được (trước đây chỉ thấy 1 dòng cụt), rồi tự thu lại
  if(typeof mentorSay === 'function'){ const ms = mentorSay;
    mentorSay = function(){ const r = ms.apply(this, arguments);
      if(document.body.classList.contains('v32phone')){ const b = document.getElementById('mentor');
        setTimeout(() => { if(b && !b.hidden && !b.classList.contains('v75uOpen') && b.classList.contains('v75uFit')) b.click(); }, 240);
        clearTimeout(V88.mt); V88.mt = setTimeout(() => { if(b && b.classList.contains('v75uOpen')) b.click(); }, 7000); }
      return r; }; }
  window.V88 = V88;
})();
