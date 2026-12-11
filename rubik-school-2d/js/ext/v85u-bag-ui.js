// ================= v85u · GIAO DIỆN TÚI ĐỒ + THANH CÔNG CỤ NÉT FLOW (A7) =================
// Thay phần vẽ mặc định của lõi v85b-bag.js qua V85B.ve.thanh(el, s) và V85B.ve.tui(el, ngan).
// Dùng sprite atlas 'v85-dungcu' (khung-tui, o-trong, o-chon, ngan-*) khi có; chưa có → dựng khung CSS bảng màu ấm (#fff8e6, #6b4a2a, #ffd23f).
// Tỉ lệ φ = 1.618 · chữ ≥ 14 px · nút ≥ 44 px · điện thoại dọc/ngang không che cần điều khiển, nút E, nút nhảy.
(function(){
  if(typeof V85B !== 'object') return;
  const PHI = 1.61803;
  const BAC_MAU = ['#a67449', '#d9793a', '#ffd23f'];
  const MOTA = {
    'cuoc':'Cuốc đất trống trong vùng nông trại thành luống để gieo hạt.',
    'binh-tuoi':'Tưới nước giữ ẩm giúp cây trồng lớn nhanh gấp 1,618 lần.',
    'liem':'Cắt cỏ dại và thu hoạch nhanh các khóm cây chín.',
    'xeng':'Lấp luống trống hoặc nhổ bỏ cây khi muốn trồng loại khác.',
    'keo-cat-canh':'Tỉa cành cho cây ăn quả gọn gàng, khoẻ mạnh.',
    'can-cau':'Thả câu thư thả ở bờ ao, hồ, bến nước và bãi biển.',
    'vot-ca':'Vớt cá nhẹ nhàng hoặc thả cá về nước nhận thưởng.',
    'gio-ca':'Đựng cá tươi vừa câu được trên đảo.',
    'moi-giun':'Mồi câu tự nhiên dễ bắt các loài cá nước ngọt.',
    'moi-tom':'Mồi thơm hấp dẫn các loài cá biển quý hiếm.',
    'but-chi':'Bút chì gỗ dùng ghi chép, phác thảo bài học.',
    'thuoc-ke':'Thước kẻ thẳng giúp đo vẽ chính xác.',
    'compa':'Dụng cụ vẽ đường tròn trong giờ Hình học.',
    'sach-toan':'Sách bài tập Toán giúp rèn tư duy logic.',
    'sach-van':'Sách Văn học với những câu chuyện ấm áp.',
    'vo':'Quyển vở kẻ ngang để ghi chú điều hay trên đảo.',
    'rubik-3x3':'Khối Rubik 3×3 quen thuộc để luyện tay bất cứ lúc nào.',
    'kinh-lup':'Kính lúp soi hoa lá, côn trùng và chi tiết nhỏ.',
    'ong-nhom':'Ống nhòm ngắm chim trời và cảnh đảo từ xa.',
    'bao-thuc-an':'Thức ăn thơm ngon cho gà, vịt, bò, cừu và vật nuôi.',
    'choi-quet':'Quét dọn chuồng trại sạch sẽ mỗi ngày.',
    'luoc-chai-long':'Chải lông giúp vật nuôi thư giãn và vui vẻ hơn.',
    'noi':'Nồi nấu súp, canh, cháo ấm nóng từ nông sản tự trồng.',
    'chao':'Chảo chiên xào món ngon từ cá câu và rau củ tươi.'
  };
  const MUA_TEN = {xuan:'xuân', ha:'hạ', thu:'thu', dong:'đông'};

  function esc(s){
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function sprInfo(name){
    const A = typeof V83F === 'object' && V83F.at && V83F.at['v85-dungcu'];
    const im = typeof V83F === 'object' && V83F.img && V83F.img['v85-dungcu'];
    const q = A && A.spr && A.spr[name];
    return A && im && q ? {src:V83F.dir + 'v85-dungcu.png', w:A.w, h:A.h, q} : null;
  }
  function sprSpan(name, px, cls){
    const s = sprInfo(name);
    if(!s) return '';
    const q = s.q, sc = Math.min(px/q[2], px/q[3]);
    return `<i class="${cls || 'v85u-sp'}" aria-hidden="true" style="width:${Math.round(q[2]*sc)}px;height:${Math.round(q[3]*sc)}px;background-image:url(${s.src});background-position:-${(q[0]*sc).toFixed(1)}px -${(q[1]*sc).toFixed(1)}px;background-size:${(s.w*sc).toFixed(1)}px ${(s.h*sc).toFixed(1)}px"></i>`;
  }
  function sprBgStyle(name){
    const s = sprInfo(name);
    if(!s) return '';
    const q = s.q;
    // hiển thị trọn 1 ô sprite vừa khít khung nút (khi sprite vuông/gần vuông trong atlas)
    const sx = 100 / Math.max(1, q[2]) * s.w, sy = 100 / Math.max(1, q[3]) * s.h;
    const px = q[0] / Math.max(1, s.w - q[2]) * 100, py = q[1] / Math.max(1, s.h - q[3]) * 100;
    return `background-image:url(${s.src});background-size:${sx.toFixed(2)}% ${sy.toFixed(2)}%;background-position:${(s.w === q[2] ? 0 : px).toFixed(2)}% ${(s.h === q[3] ? 0 : py).toFixed(2)}%`;
  }

  function itemInfo(id){
    if(V85B.do && V85B.do[id]) return V85B.do[id];
    if(typeof itemOf === 'function'){
      const it = itemOf(id);
      if(it) return {id, ten:it.name || id, ngan:'suutam', ic:'🎁', gia:Math.max(0, Math.round((it.price || 0)/PHI))};
    }
    return {id, ten:id, ngan:'suutam', ic:'📦', gia:0};
  }
  function itemDesc(d){
    if(d.mota) return d.mota;
    if(MOTA[d.id]) return MOTA[d.id];
    if(d.id.startsWith('hat-') && typeof V85F_CAY === 'object'){
      const c = V85F_CAY[d.id.slice(4)];
      if(c){
        const mua = c.mua && c.mua.length ? 'Hợp mùa ' + c.mua.map(m => MUA_TEN[m] || m).join(', ') + '.' : 'Gieo được quanh năm.';
        return `Hạt giống ${c.ten.toLowerCase()} · lớn trong ${c.ngay} ngày game, thu ${c.sl || 1} phần. ${mua}`;
      }
    }
    if(d.id.startsWith('cay-con-') && typeof V85F_QUA === 'object'){
      const q = V85F_QUA[d.id.slice(8)];
      if(q){
        const mua = q.mua && q.mua.length ? 'Ra quả mùa ' + q.mua.map(m => MUA_TEN[m] || m).join(', ') + '.' : 'Ra quả bốn mùa.';
        return `Cây giống ${q.ten.toLowerCase()} · trồng vào hố đất trên đảo, thu hoạch dài lâu. ${mua}`;
      }
    }
    if(d.id.endsWith('-sp')) return `${d.ten} tươi thu hoạch từ nông trại — có thể ăn hồi sức, nấu ăn hoặc bán ở chợ.`;
    if(d.an) return `${d.ten} thơm ngon — ăn để khoẻ thêm ${d.an} năng lượng.`;
    return `${d.ten} — vật phẩm cất gọn trong túi đồ đảo Rubik.`;
  }

  function oCho(){
    try {
      const h = typeof v83fHere === 'function' ? v83fHere() : '';
      if(h === 'market' || h === 'cho-dem' || h === 'shopst' || h === 'cho') return true;
      if(typeof curRegion === 'function' && /market|cho|shopst/i.test(curRegion())) return true;
    } catch(e){}
    return false;
  }

  function banDo(id, soLuong){
    const d = itemInfo(id), sl = Math.min(soLuong || 1, v85bCo(id));
    if(!d || !d.gia || sl <= 0) return;
    if(!v85bBo(id, sl)) return;
    const thu = d.gia * sl;
    if(typeof PROF !== 'undefined' && PROF){
      PROF.money = (PROF.money || 0) + thu;
      try { saveProfile(); } catch(e){}
      try { if(typeof renderProfile === 'function') renderProfile(); } catch(e){}
      try { if(typeof renderProfHud === 'function') renderProfHud(); } catch(e){}
    }
    if(v85bCo(id) <= 0 && V85B.chon === id) V85B.chon = null;
    try { toast(`💰 Đã bán ${sl > 1 ? sl + ' × ' : ''}${d.ten} (+$${thu})`); } catch(e){}
    try { if(typeof v78fSfx === 'function') v78fSfx('coin'); } catch(e){}
    v85bTui();
  }

  // ---------- CSS ấm theo nét Flow + φ = 1.618 ----------
  function ensureCss(){
    if(document.getElementById('v85uCss')) return;
    const st = document.createElement('style');
    st.id = 'v85uCss';
    st.textContent = `
      :root{--v85u-bg:#fff8e6;--v85u-bg2:#f6e6c3;--v85u-slot:#fffcf2;--v85u-wood:#6b4a2a;--v85u-ink:#3a2410;--v85u-sub:#6d4c2b;--v85u-gold:#ffd23f;--v85u-rim:#c9a26a}
      #v85bBar{
        position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);transform:translateX(-50%);
        display:flex;align-items:center;gap:6px;z-index:54;padding:6px 10px;border-radius:16px;
        background:linear-gradient(180deg,#fff6df 0%,#f0d9ab 100%);
        border:3px solid var(--v85u-wood);
        box-shadow:0 6px 0 rgba(58,36,16,.38),0 10px 24px rgba(24,14,6,.28),inset 0 2px 0 rgba(255,255,255,.85);
        transition:bottom 262ms ease,transform 262ms ease,opacity 262ms ease;
        max-width:calc(100vw - 12px);box-sizing:border-box;
      }
      #v85bBar button{
        position:relative;flex:0 0 auto;width:52px;height:52px;min-width:44px;min-height:44px;
        border-radius:11px;border:2px solid #b58c56;background:linear-gradient(180deg,#fffdf6 0%,#f7e7c4 100%);
        display:grid;place-items:center;padding:0;cursor:pointer;color:var(--v85u-ink);
        box-shadow:inset 0 -2px 0 rgba(107,74,42,.18);
        transition:transform 162ms ease,border-color 162ms ease,box-shadow 162ms ease;
        background-repeat:no-repeat;
      }
      #v85bBar button:hover{transform:translateY(-2px);border-color:var(--v85u-wood)}
      #v85bBar button:active{transform:scale(.95)}
      #v85bBar button.on{
        border-color:var(--v85u-wood);background:linear-gradient(180deg,#fff7c2 0%,#ffe37a 100%);
        box-shadow:0 0 0 3px var(--v85u-gold),0 4px 0 rgba(107,74,42,.35);transform:translateY(-3px);
      }
      #v85bBar button.v85u-spbtn{background-color:#fff8e6;image-rendering:pixelated}
      #v85bBar button kbd{
        position:absolute;left:4px;top:2px;font:800 14px/1 Nunito,sans-serif;
        color:#6b4a2a;background:rgba(255,248,230,.85);border-radius:4px;padding:0 3px;pointer-events:none;
      }
      #v85bBar button small{
        position:absolute;right:3px;bottom:1px;font:800 14px/1 Nunito,sans-serif;
        color:var(--v85u-ink);text-shadow:0 1px 0 #fff8e6,1px 0 0 #fff8e6,-1px 0 0 #fff8e6;pointer-events:none;
      }
      #v85bBar .v85u-bac{
        position:absolute;right:4px;top:4px;width:9px;height:9px;border-radius:50%;
        border:1.5px solid var(--v85u-wood);pointer-events:none;
      }
      #v85bBar button[data-tui]{
        background:linear-gradient(180deg,#ffe074 0%,#f5b82e 100%);border-color:var(--v85u-wood);font-size:24px;
      }
      #v85bBar .v85u-sep{width:2px;height:34px;border-radius:2px;background:rgba(107,74,42,.28);margin:0 2px;flex:0 0 auto}
      @media (pointer:coarse){
        #v85bBar button kbd{display:none}
      }
      @media (max-width:520px){
        #v85bBar{padding:5px 7px;gap:4px;border-radius:14px}
        #v85bBar button{width:44px;height:44px;border-radius:10px}
        #v85bBar .v85u-sep{height:28px;margin:0 1px}
      }
      @media (orientation:portrait) and (max-width:520px){
        #v85bBar{bottom:calc(env(safe-area-inset-bottom,0px) + 174px)}
      }
      @media (orientation:landscape) and (max-height:500px){
        #v85bBar{bottom:calc(env(safe-area-inset-bottom,0px) + 4px);padding:3px 6px;gap:4px;border-width:2px;border-radius:12px}
        #v85bBar button{width:44px;height:44px}
      }

      /* ---------- Hộp túi đồ ---------- */
      #v85bTui{
        position:fixed;inset:0;z-index:70;display:none;place-items:center;padding:10px;
        background:rgba(28,18,8,.58);backdrop-filter:blur(3px);
      }
      #v85bTui.on{display:grid}
      #v85bTui .v85u-k{
        width:min(880px,96vw);max-height:90dvh;display:flex;flex-direction:column;gap:10px;
        border-radius:20px;background:linear-gradient(180deg,#fffaf0 0%,#fff3d6 100%);
        border:4px solid var(--v85u-wood);padding:16px;box-sizing:border-box;
        font:700 16px/1.618 Nunito,sans-serif;color:var(--v85u-ink);
        box-shadow:0 10px 0 #4d331a,0 20px 44px rgba(18,10,4,.48),inset 0 2px 0 rgba(255,255,255,.9);
        overflow:hidden;
      }
      #v85bTui .v85u-k.v85u-anim{animation:v85uPop 262ms cubic-bezier(.2,.85,.25,1)}
      @keyframes v85uPop{from{opacity:0;transform:scale(.95) translateY(10px)}to{opacity:1;transform:none}}
      .v85u-h{
        display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
        padding-bottom:10px;border-bottom:2px solid rgba(107,74,42,.22);
      }
      .v85u-ht{display:flex;align-items:center;gap:10px;font-size:26px;font-weight:900;line-height:1.2;color:var(--v85u-ink)}
      .v85u-hm{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .v85u-pill{
        display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:4px 12px;border-radius:999px;
        background:#fff;border:2px solid var(--v85u-rim);font:800 14px/1.3 Nunito,sans-serif;color:var(--v85u-ink);
      }
      .v85u-pill.cho{background:#fff3b0;border-color:var(--v85u-wood)}
      #v85bTui .v85u-x{
        min-width:46px;min-height:46px;padding:0 14px;border-radius:12px;border:2px solid var(--v85u-wood);
        background:#fff;font:800 16px/1 Nunito,sans-serif;color:var(--v85u-ink);cursor:pointer;
        box-shadow:0 3px 0 rgba(107,74,42,.25);transition:transform 162ms ease,background 162ms ease;
      }
      #v85bTui .v85u-x:hover{background:#ffefba;transform:translateY(-1px)}
      #v85bTui .v85u-x:active{transform:translateY(1px)}
      .v85u-tab{display:flex;gap:6px;flex-wrap:wrap}
      #v85bTui .v85u-tab button{
        display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:46px;padding:6px 12px;border-radius:12px;
        border:2px solid var(--v85u-rim);background:#fffcf4;font:800 14px/1.2 Nunito,sans-serif;white-space:nowrap;
        color:var(--v85u-ink);cursor:pointer;box-shadow:none;transition:background 162ms ease,transform 162ms ease,border-color 162ms ease;
      }
      #v85bTui .v85u-tab button:hover{border-color:var(--v85u-wood);background:#fff4d2}
      #v85bTui .v85u-tab button.on{
        background:linear-gradient(180deg,#ffe47a 0%,var(--v85u-gold) 100%);
        border-color:var(--v85u-wood);box-shadow:0 3px 0 rgba(107,74,42,.28);color:var(--v85u-ink);
      }
      .v85u-tab .v85u-cnt{
        display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:999px;
        background:rgba(107,74,42,.14);font-size:14px;font-weight:800;color:var(--v85u-ink);
      }
      /* Bố cục thân túi 61.8% lưới / 38.2% chi tiết */
      .v85u-body{display:flex;gap:14px;min-height:0;flex:1 1 auto;overflow:hidden}
      .v85u-gwrap{flex:61.8 1 0;min-width:0;overflow-y:auto;padding:4px 2px}
      .v85u-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:10px}
      #v85bTui .v85u-o{
        position:relative;min-height:88px;padding:8px 6px;border-radius:14px;
        border:2px solid #dfc18c;background:linear-gradient(180deg,#fff 0%,#fdf2d8 100%);
        display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
        font:800 14px/1.25 Nunito,sans-serif;color:var(--v85u-ink);text-align:center;cursor:pointer;
        box-shadow:0 3px 0 rgba(107,74,42,.16);transition:transform 162ms ease,border-color 162ms ease,box-shadow 162ms ease;
        background-repeat:no-repeat;
      }
      #v85bTui .v85u-o:hover{border-color:var(--v85u-wood);background:linear-gradient(180deg,#fffdf6 0%,#ffefc2 100%);transform:translateY(-2px)}
      #v85bTui .v85u-o.on{
        border:3px solid var(--v85u-wood);background:linear-gradient(180deg,#fff9cf 0%,#ffe680 100%);
        box-shadow:0 0 0 3px var(--v85u-gold),0 4px 0 rgba(107,74,42,.28);color:var(--v85u-ink);
      }
      .v85u-o .v85u-ten{
        display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
        font-size:14px;font-weight:800;word-break:break-word;
      }
      .v85u-o .v85u-sl{
        font-size:14px;font-weight:800;color:var(--v85u-sub);
        background:rgba(255,248,230,.85);padding:0 6px;border-radius:999px;
      }
      .v85u-o .v85u-pip{
        position:absolute;top:6px;right:6px;width:10px;height:10px;border-radius:50%;border:1.5px solid var(--v85u-wood);
      }
      .v85u-ct{
        flex:38.2 1 0;min-width:250px;overflow-y:auto;
        border-radius:16px;border:2px solid var(--v85u-rim);background:#fffdf6;
        padding:14px;display:flex;flex-direction:column;gap:10px;box-sizing:border-box;
      }
      .v85u-cth{display:flex;align-items:center;gap:12px}
      .v85u-ctico{
        width:60px;height:60px;flex:0 0 auto;border-radius:14px;border:2px solid var(--v85u-rim);
        background:#fff3d6;display:grid;place-items:center;
      }
      .v85u-cttitle{font-size:18px;font-weight:900;line-height:1.25;color:var(--v85u-ink)}
      .v85u-ctmeta{font-size:14px;font-weight:700;color:var(--v85u-sub);margin-top:2px}
      .v85u-mota{
        margin:0;padding:10px 12px;border-radius:12px;background:#fff8e6;border:1.5px solid #ead4a6;
        font-size:14px;font-weight:700;line-height:1.5;color:var(--v85u-ink);
      }
      .v85u-sec{font-size:14px;font-weight:800;color:var(--v85u-sub)}
      .v85u-slots{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
      #v85bTui .v85u-slots button{
        min-height:46px;padding:4px;border-radius:10px;border:2px solid var(--v85u-rim);
        background:#fff;font:800 14px/1.15 Nunito,sans-serif;color:var(--v85u-ink);cursor:pointer;box-shadow:none;
      }
      #v85bTui .v85u-slots button:hover{background:#fff4d2;border-color:var(--v85u-wood)}
      #v85bTui .v85u-slots button.on{background:var(--v85u-gold);border-color:var(--v85u-wood);color:var(--v85u-ink)}
      .v85u-acts{display:flex;gap:8px;flex-wrap:wrap}
      #v85bTui .v85u-btn{
        min-height:46px;padding:8px 14px;border-radius:12px;border:2px solid var(--v85u-wood);
        background:#fff;font:800 14px/1.2 Nunito,sans-serif;color:var(--v85u-ink);cursor:pointer;
        box-shadow:0 3px 0 rgba(107,74,42,.22);transition:transform 162ms ease,background 162ms ease;
      }
      #v85bTui .v85u-btn:hover{background:#fff4d2;transform:translateY(-1px)}
      #v85bTui .v85u-btn.gold{background:linear-gradient(180deg,#ffe47a 0%,var(--v85u-gold) 100%)}
      #v85bTui .v85u-btn.gold:hover{background:linear-gradient(180deg,#ffec9e 0%,#ffd852 100%)}
      #v85bTui .v85u-btn.eat{background:#dff6dd;border-color:#3a7d44}
      #v85bTui .v85u-btn.eat:hover{background:#ccf0c9}
      #v85bTui .v85u-btn.sell{background:#ffe9c2;border-color:#8a4f16}
      #v85bTui .v85u-btn.sell:hover{background:#ffdd9e}
      #v85bTui button:focus-visible,#v85bBar button:focus-visible{outline:3px solid var(--v85u-gold);outline-offset:2px}
      .v85u-empty{
        padding:26px 16px;text-align:center;border-radius:14px;border:2px dashed var(--v85u-rim);
        background:rgba(255,255,255,.6);font-size:15px;font-weight:700;color:var(--v85u-sub);margin:0;
      }
      .v85u-hint{font-size:14px;font-weight:700;color:var(--v85u-sub);margin:0}
      .v85u-sp{display:inline-block;image-rendering:pixelated;background-repeat:no-repeat;flex:0 0 auto}

      @media (max-width:720px){
        #v85bTui{padding:6px}
        #v85bTui .v85u-k{width:98vw;max-height:92dvh;padding:12px;gap:8px;border-radius:16px}
        .v85u-ht{font-size:22px}
        .v85u-tab{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;overflow:visible}
        #v85bTui .v85u-tab button{min-width:0;padding:4px 4px;gap:4px}
        .v85u-tab .v85u-cnt{display:none}
        .v85u-body{flex-direction:column;gap:8px}
        .v85u-gwrap{flex:1 1 auto;min-height:132px}
        .v85u-g{grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:8px}
        #v85bTui .v85u-o{min-height:80px;padding:6px 4px}
        .v85u-ct{flex:0 0 auto;min-width:0;max-height:45dvh;padding:10px;gap:8px}
        .v85u-slots{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
        #v85bTui .v85u-slots button{font-size:14px;padding:2px}
      }
      @media (orientation:landscape) and (max-height:500px){
        #v85bTui{padding:4px}
        #v85bTui .v85u-k{width:min(826px,97vw);max-height:95dvh;padding:8px 12px;gap:5px;border-radius:16px}
        .v85u-h{padding-bottom:4px}
        .v85u-ht{font-size:20px}
        .v85u-tab{display:flex;flex-wrap:nowrap;gap:5px;overflow-x:auto;padding-bottom:0}
        #v85bTui .v85u-tab button{flex:1 0 auto;min-height:44px;padding:4px 6px;gap:4px}
        .v85u-tab .v85u-cnt{display:none}
        .v85u-body{flex-direction:row;gap:10px}
        .v85u-gwrap{flex:61.8 1 0;min-height:0}
        .v85u-ct{flex:38.2 1 0;max-height:none;min-width:250px;padding:8px 10px;gap:4px}
        .v85u-cth{gap:8px}
        .v85u-ctico{width:42px;height:42px;border-radius:10px}
        .v85u-cttitle{font-size:16px}
        .v85u-mota{padding:5px 8px;line-height:1.35}
        #v85bTui .v85u-slots button,#v85bTui .v85u-btn{min-height:44px;padding:4px 10px}
      }
    `;
    document.head.appendChild(st);
  }

  // ---------- chống che nút điều khiển điện thoại (#mJoy, #mBtnE, #mBtnJump, #v85ePill) ----------
  function overlap(a, b, pad){
    return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
  }
  function v85uNeTranh(){
    const el = V85B.el;
    if(!el || el.style.display === 'none') return;
    el.style.bottom = '';
    el.style.left = '';
    el.style.transform = '';
    const vw = window.innerWidth, vh = window.innerHeight;
    if(vw > 960 && vh > 520) return;

    const vis = id => {
      const n = document.getElementById(id);
      if(!n) return null;
      const cs = getComputedStyle(n);
      if(cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null;
      const r = n.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? r : null;
    };
    const joy = vis('mJoy');
    const btns = ['mBtnE', 'mBtnJump', 'mBtnFly', 'mBtnMap'].map(vis).filter(Boolean);
    const pill = vis('v85ePill');
    const enters = ['v50Enter', 'v51tEnter', 'v70eGo', 'v53cEnter'].map(vis).filter(Boolean);
    const blockers = [joy, ...btns, pill, ...enters].filter(Boolean);
    if(!blockers.length) return;

    const r = el.getBoundingClientRect();
    const hit = () => {
      const cur = el.getBoundingClientRect();
      return blockers.some(b => overlap(cur, b, 6));
    };
    if(!hit()) return;

    // 1) Trong màn dọc: thử đặt giữa khoảng trống hoặc nâng lên ngay trên vật cản cao nhất dưới đáy
    if(vh >= vw){
      let minTop = vh;
      for(const b of blockers){ if(b.bottom > vh * 0.5 && b.top < minTop) minTop = b.top; }
      // Nếu chỉ vướng cột nút bên phải (4 nút cũ) → thử dịch ngang vào khoảng trống bên trái nút
      const rightMost = btns.reduce((m, b) => Math.min(m, b.left), vw);
      if(rightMost - r.width >= 12 && (!joy || r.top < joy.top - 6) && (!pill || r.top < pill.top - 6 || r.bottom > pill.bottom + 6)){
        el.style.left = Math.max(6, rightMost - r.width - 8) + 'px';
        el.style.transform = 'none';
        if(!hit()) return;
        el.style.left = '';
        el.style.transform = '';
      }
      const targetBottom = Math.max(12, Math.round(vh - minTop + 10));
      el.style.bottom = targetBottom + 'px';
      return;
    }

    // 2) Trong màn ngang: ưu tiên kẹp giữa #mJoy (trái) và .mbtns (phải), tránh #v85ePill
    const leftEdge = joy ? joy.right + 8 : 8;
    const rightEdge = btns.length ? Math.min(...btns.map(b => b.left)) - 8 : vw - 8;
    if(rightEdge - leftEdge >= r.width){
      const cx = Math.round((leftEdge + rightEdge) / 2);
      el.style.left = cx + 'px';
      el.style.transform = 'translateX(-50%)';
      if(!hit()) return;
    }
    el.style.bottom = 'calc(env(safe-area-inset-bottom, 0px) + 2px)';
    if(!hit()) return;
    if(pill){
      const tryX = [leftEdge, rightEdge - r.width].filter(x => x >= leftEdge && x + r.width <= rightEdge);
      for(const lx of tryX){
        el.style.left = Math.round(lx) + 'px';
        el.style.transform = 'none';
        if(!hit()) return;
      }
    }
  }

  // ---------- thanh công cụ 5 ô + nút túi ----------
  function v85uThanh(el, s){
    ensureCss();
    const hasEmpty = !!sprInfo('o-trong'), hasSel = !!sprInfo('o-chon');
    const emptyBg = hasEmpty ? sprBgStyle('o-trong') : '', selBg = hasSel ? sprBgStyle('o-chon') : '';
    const slotCls = (on) => (on ? 'on ' : '') + ((on ? hasSel : hasEmpty) ? 'v85u-spbtn' : '');
    const slotStyle = (on) => (on ? selBg : emptyBg);

    const slotsHtml = s.thanh.map((id, i) => {
      const on = i === s.cam;
      const sl = id ? v85bCo(id) : 0;
      const d = id ? itemInfo(id) : null;
      const bac = d && d.dc ? v85bBac(id) : 0;
      const nhan = d ? d.ten + (bac ? ' (bậc ' + V85B_BACTEN[bac - 1] + ')' : '') : 'Ô trống';
      const st = slotStyle(on);
      return `<button type="button" data-i="${i}" class="${slotCls(on)}"${st ? ` style="${st}"` : ''} title="${esc(nhan)}" aria-label="${esc(nhan)}">` +
        `<kbd>${i + 1}</kbd>` +
        (id && sl > 0 ? v85bHinh(id, 32) : '') +
        (bac ? `<span class="v85u-bac" style="background:${BAC_MAU[bac - 1] || BAC_MAU[0]}"></span>` : '') +
        (id && sl > 1 ? `<small>${sl}</small>` : '') +
      `</button>`;
    }).join('');

    const bagSp = sprSpan('khung-tui', 26, 'v85u-sp');
    el.innerHTML = slotsHtml +
      '<span class="v85u-sep" aria-hidden="true"></span>' +
      `<button type="button" data-tui="1" title="Mở túi đồ (I / B)" aria-label="Mở túi đồ">${bagSp || '🎒'}</button>`;

    requestAnimationFrame(v85uNeTranh);
  }

  // ---------- túi đồ 6 ngăn ----------
  function demTrongNgan(ngan){
    const bag = (typeof PROF !== 'undefined' && PROF && PROF.bag) || {};
    let n = 0;
    for(const id in bag){
      if(v85bCo(id) > 0 && (V85B.do[id] ? V85B.do[id].ngan : 'suutam') === ngan) n++;
    }
    return n;
  }

  function bindBagEvents(t){
    if(t.dataset.v85uBound) return;
    t.dataset.v85uBound = '1';
    t.addEventListener('click', e => {
      const b = e.target.closest('button');
      if(!b) return;
      if(b.dataset.ban){
        e.stopPropagation();
        banDo(V85B.chon, 1);
      } else if(b.dataset.banAll){
        e.stopPropagation();
        banDo(V85B.chon, v85bCo(V85B.chon));
      }
    });
  }

  function v85uTui(t, ngan){
    ensureCss();
    bindBagEvents(t);
    const bag = (typeof PROF !== 'undefined' && PROF && PROF.bag) || {};
    const ids = Object.keys(bag).filter(id => v85bCo(id) > 0 && (V85B.do[id] ? V85B.do[id].ngan : 'suutam') === ngan);
    if(V85B.chon && (!ids.includes(V85B.chon) || v85bCo(V85B.chon) <= 0)) V85B.chon = null;

    const s = typeof v85bS === 'function' ? v85bS() : null;
    const atMarket = oCho();
    const tien = (typeof PROF !== 'undefined' && PROF && typeof PROF.money === 'number') ? PROF.money : 0;
    const c = V85B.chon ? itemInfo(V85B.chon) : null;
    const cSl = c ? v85bCo(c.id) : 0;
    const cBac = c && c.dc ? v85bBac(c.id) : 0;

    const hasEmpty = !!sprInfo('o-trong'), hasSel = !!sprInfo('o-chon');
    const emptyBg = hasEmpty ? sprBgStyle('o-trong') : '', selBg = hasSel ? sprBgStyle('o-chon') : '';

    const tabsHtml = V85B_NGAN.map(n => {
      const sp = sprSpan('ngan-' + n[0], 20, 'v85u-sp');
      const cnt = demTrongNgan(n[0]);
      return `<button type="button" data-ng="${n[0]}" class="${n[0] === ngan ? 'on' : ''}">${sp || n[1]}<span>${esc(n[2])}</span><span class="v85u-cnt">${cnt}</span></button>`;
    }).join('');

    const gridHtml = ids.length ? `<div class="v85u-g">${ids.map(id => {
      const d = itemInfo(id), sl = v85bCo(id), on = V85B.chon === id, bac = d.dc ? v85bBac(id) : 0;
      const st = on ? selBg : emptyBg;
      return `<button type="button" class="v85u-o${on ? ' on' : ''}" data-chon="${esc(id)}"${st ? ` style="${st}"` : ''}>` +
        (bac ? `<span class="v85u-pip" style="background:${BAC_MAU[bac - 1] || BAC_MAU[0]}" title="Bậc ${V85B_BACTEN[bac - 1]}"></span>` : '') +
        v85bHinh(id, 38) +
        `<span class="v85u-ten">${esc(d.ten)}</span>` +
        `<span class="v85u-sl">×${sl}</span>` +
      `</button>`;
    }).join('')}</div>` : '<p class="v85u-empty">Ngăn này còn trống — đi trồng trọt, câu cá hoặc ghé cửa hàng nhé.</p>';

    let detailHtml = '<div class="v85u-ct"><p class="v85u-empty">Chạm một món đồ để xem mô tả, đưa lên thanh công cụ, nâng bậc, ăn hoặc bán.</p></div>';
    if(c){
      const giaNang = c.dc && cBac < 3 ? v85bGiaNang(c.id) : 0;
      const meta = [
        `Đang có: ×${cSl}`,
        c.dc ? `Bậc ${V85B_BACTEN[cBac - 1]}` : '',
        c.gia ? `Giá bán: $${c.gia}` : '',
        c.an ? `Ăn +${c.an} sức` : ''
      ].filter(Boolean).join(' · ');
      const slotsBtns = [0, 1, 2, 3, 4].map(i => {
        const dangO = s && s.thanh[i] === c.id;
        return `<button type="button" data-gan="${i}" class="${dangO ? 'on' : ''}">Ô ${i + 1}</button>`;
      }).join('');
      const acts = [];
      if(c.dc && cBac < 3) acts.push(`<button type="button" class="v85u-btn gold" data-nang="1">✨ Nâng bậc ($${giaNang})</button>`);
      else if(c.dc && cBac >= 3) acts.push('<span class="v85u-pill">⭐ Đã đạt bậc vàng</span>');
      if(c.an) acts.push(`<button type="button" class="v85u-btn eat" data-an="1">🍽️ Ăn (+${c.an})</button>`);
      if(atMarket && c.gia > 0){
        acts.push(`<button type="button" class="v85u-btn sell" data-ban="1">💰 Bán 1 ($${c.gia})</button>`);
        if(cSl > 1) acts.push(`<button type="button" class="v85u-btn sell" data-ban-all="1">💰 Bán hết ($${c.gia * cSl})</button>`);
      }

      detailHtml = `<div class="v85u-ct">
        <div class="v85u-cth">
          <div class="v85u-ctico">${v85bHinh(c.id, 44)}</div>
          <div>
            <div class="v85u-cttitle">${esc(c.ten)}</div>
            <div class="v85u-ctmeta">${esc(meta)}</div>
          </div>
        </div>
        <p class="v85u-mota">${esc(itemDesc(c))}</p>
        <div class="v85u-sec">Để vào thanh công cụ (ô 1–5):</div>
        <div class="v85u-slots">${slotsBtns}</div>
        ${acts.length ? `<div class="v85u-acts">${acts.join('')}</div>` : ''}
        ${!atMarket && c.gia > 0 ? `<p class="v85u-hint">💡 Đứng tại khu Chợ để hiện nút Bán ($${c.gia}/món).</p>` : ''}
      </div>`;
    }

    const khungSp = sprSpan('khung-tui', 28, 'v85u-sp');
    const firstOpen = !t.querySelector('.v85u-k');
    t.innerHTML = `<div class="v85u-k${firstOpen ? ' v85u-anim' : ''}" role="dialog" aria-label="Túi đồ">
      <div class="v85u-h">
        <div class="v85u-ht">${khungSp || '🎒'}<span>Túi đồ</span></div>
        <div class="v85u-hm">
          <span class="v85u-pill">💰 $${tien.toLocaleString('vi')}</span>
          ${atMarket ? '<span class="v85u-pill cho">🏪 Đang ở chợ</span>' : ''}
          <button type="button" class="v85u-x" data-x="1" aria-label="Đóng">✕</button>
        </div>
      </div>
      <div class="v85u-tab" role="tablist">${tabsHtml}</div>
      <div class="v85u-body">
        <div class="v85u-gwrap">${gridHtml}</div>
        ${detailHtml}
      </div>
    </div>`;
  }

  V85B.ve.thanh = v85uThanh;
  V85B.ve.tui = v85uTui;

  window.addEventListener('resize', () => requestAnimationFrame(v85uNeTranh));
  window.addEventListener('orientationchange', () => setTimeout(v85uNeTranh, 162));
  let tuiRaf = 0;
  window.addEventListener('v85:tui', () => {
    if(V85B.tui && V85B.tui.classList.contains('on') && !tuiRaf){
      tuiRaf = requestAnimationFrame(() => { tuiRaf = 0; if(V85B.tui && V85B.tui.classList.contains('on')) v85bTui(); });
    }
  });
  // Theo dõi khi #v85ePill / nút vào khu bật/tắt hoặc #v85bBar hiện lại để tránh che nút
  try {
    let lastBarDisp = '', neScheduled = false;
    const WATCH_IDS = {v85ePill:1, v50Enter:1, v51tEnter:1, mJoy:1, mBtnE:1, mBtnJump:1};
    const mo = new MutationObserver(muts => {
      let need = false;
      for(const m of muts){
        const t = m.target;
        if(t === V85B.el){
          const d = V85B.el.style.display;
          if(d !== lastBarDisp){ lastBarDisp = d; need = true; }
        } else if(t && (WATCH_IDS[t.id] || t === document.body)){
          need = true;
        } else if(m.addedNodes && m.addedNodes.length){
          for(const an of m.addedNodes){ if(an && (WATCH_IDS[an.id] || an.id === 'v70eGo' || an.id === 'v53cEnter')){ need = true; break; } }
        }
      }
      if(need && !neScheduled){
        neScheduled = true;
        requestAnimationFrame(() => { neScheduled = false; v85uNeTranh(); });
      }
    });
    mo.observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['class', 'style', 'hidden']});
    setTimeout(v85uNeTranh, 400);
  } catch(e){}
  if(V85B.el && typeof v85bVe === 'function') v85bVe();
})();
