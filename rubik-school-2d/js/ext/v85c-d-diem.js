// ================= v85c-d-diem · ĐIỂM NGẮM CẢNH (A13) =================
// Khai ≥ 21 điểm v85Act({..., kieu:'ngam', nhan:'Nằm ngắm mây' | 'Ngắm biển', bien:1 khi nhìn ra biển}).
// Bao phủ: bãi cỏ, đồi, bờ biển, cầu cảng, ngọn hải đăng, nhà trên cây, mái nhà văn hoá, ghế đá công viên, thuyền neo…
// Mỗi khu thiên nhiên có ít nhất 1 điểm; toạ độ đều đi bộ tới được và tránh cửa ra vào (DOORS).
(() => {
  // 1. Các điểm theo khu cố định (tự quy đổi qua v83fRect + v46N khi v85eBuild chạy)
  const KHU_DIEM = [
    // Khu thiên nhiên
    {id:'v85c-pond',        khu:'pond',        u:.36, v:.93, nhan:'Nằm ngắm mây', ic:'🪑', loi:'Ngồi ghế đá bên hồ câu, mây trôi soi bóng nước.'},
    {id:'v85c-flowerfield', khu:'flowerfield', u:.35, v:.52, nhan:'Nằm ngắm mây', ic:'🌸', loi:'Nằm giữa cánh đồng hoa, hương thơm dịu nhẹ theo gió.'},
    {id:'v85c-garden',      khu:'garden',      u:.27, v:1.06, nhan:'Nằm ngắm mây', ic:'💐', loi:'Ghế đá vườn hoa Đà Lạt, ngước nhìn bầu trời trong xanh.'},
    {id:'v85c-picnic',      khu:'picnic',      u:.50, v:.52, nhan:'Nằm ngắm mây', ic:'🧺', loi:'Trải thảm trên bãi cỏ khu picnic, ngắm mây trôi qua ngọn thông.'},
    {id:'v85c-lotus',       khu:'lotus',       u:.20, v:1.02, nhan:'Nằm ngắm mây', ic:'🪷', loi:'Ngồi ghế đá ngắm mây soi bóng xuống đầm sen thơm ngát.'},
    {id:'v85c-lake',        khu:'lake',        u:.10, v:.78, nhan:'Nằm ngắm mây', ic:'🏕️', loi:'Nằm cạnh bờ cỏ hồ cá Koi, nghe gió thổi qua mặt nước.'},
    {id:'v85c-forest',      khu:'forest',      u:.20, v:.88, nhan:'Nằm ngắm mây', ic:'🌲', loi:'Nằm dưới tán thông rì rào, nhìn mây trôi qua kẽ lá.'},
    {id:'v85c-hills',       khu:'hills',       u:.50, v:.14, nhan:'Nằm ngắm mây', ic:'⛰️', loi:'Trên đỉnh đồi thông lộng gió, nghe tiếng thác xa và ngắm trời cao.'},
    {id:'v85c-ski',         khu:'ski',         u:.50, v:.22, nhan:'Nằm ngắm mây', ic:'🏔️', loi:'Trên sườn đồi tuyết trắng, ngắm bầu trời trong vắt.'},
    {id:'v85c-dalat',       khu:'dalat',       u:.42, v:.78, nhan:'Nằm ngắm mây', ic:'🏡', loi:'Đứng trên con dốc phố Đà Lạt đầy hoa, ngắm mây bay ngang đồi.'},
    {id:'v85c-botanic',     khu:'botanic',     u:.32, v:.62, nhan:'Nằm ngắm mây', ic:'🔭', loi:'Bãi cỏ đài thiên văn vườn bách thảo — lý tưởng để ngắm trời sao.'},
    {id:'v85c-zen',         khu:'zen',         u:.26, v:.72, nhan:'Nằm ngắm mây', ic:'🪷', loi:'Ngồi tĩnh lặng giữa vườn thiền, lắng nghe tiếng gió qua rặng trúc.'},
    {id:'v85c-farm',        khu:'farm',        u:.89, v:.95, nhan:'Nằm ngắm mây', ic:'🌾', loi:'Nghỉ chân bên góc đồng cỏ nông trại, ngắm mây trắng bồng bềnh.'},
    {id:'v85c-art',         khu:'art',         u:.52, v:.50, nhan:'Nằm ngắm mây', ic:'🎨', loi:'Nằm trên bãi cỏ góc hoạ sĩ, tìm cảm hứng từ sắc mây trời.'},
    {id:'v85c-opera',       khu:'opera',       u:.22, v:.78, nhan:'Nằm ngắm mây', ic:'🎶', loi:'Nằm nghe gió ngân trên Đồi Âm Nhạc, ngắm mây trôi dịu êm.'},
    // Ghế đá công viên & mái nhà văn hoá
    {id:'v85c-rubikpark',   khu:'rubikpark',   u:.24, v:.54, nhan:'Nằm ngắm mây', ic:'🪑', loi:'Ngồi ghế đá công viên Tượng đài Rubik, hóng gió mát lành.'},
    {id:'v85c-giantchess',  khu:'giantchess',  u:.11, v:.70, nhan:'Nằm ngắm mây', ic:'🪑', loi:'Ngồi ghế đá dưới hàng cây công viên cờ vua, ngắm mây lững lờ.'},
    {id:'v85c-attend',      khu:'attend',      u:.50, v:.94, nhan:'Nằm ngắm mây', ic:'🪑', loi:'Nghỉ chân bên hàng ghế đá sân trường, ngước nhìn trời xanh.'},
    {id:'v85c-hall-mai',    khu:'hall',        u:.50, v:-.06, nhan:'Nằm ngắm mây', ic:'🏛️', loi:'Ngắm mây từ hiên mái nhà văn hoá Hội trường, gió lồng lộng.'},
    // Khu mở rộng (tự kích hoạt nếu đã gộp nhánh v83f-d-moi / v83f-d-moi2)
    {id:'v85c-culture',     khu:'culture',     u:.50, v:.38, nhan:'Nằm ngắm mây', ic:'🏛️', loi:'Trên mái nhà văn hoá, phóng tầm mắt ngắm cả bầu trời!'},
    {id:'v85c-nhacay',      khu:'nha-cay',     u:.50, v:.40, nhan:'Nằm ngắm mây', ic:'🌳', loi:'Ngắm mây từ hiên nhà trên cây cao vút!'}
  ];

  for(const d of KHU_DIEM) v85Act(Object.assign({kieu:'ngam'}, d));

  // 2. Các điểm trên đảo, bờ biển, cầu cảng, hải đăng, thuyền neo, nhà trên cây, đất liền
  let daThem = false;
  function v85cThemDiemDao(){
    if(daThem || typeof v85Act !== 'function' || typeof V46L !== 'object') return;
    daThem = true;
    const add = (id, x, y, o) => {
      if(x == null || y == null || !isFinite(x) || !isFinite(y)) return;
      v85Act(Object.assign({id, x:Math.round(x), y:Math.round(y), kieu:'ngam'}, o));
    };

    // Bến tàu / Bờ biển Bắc (khu harbor bị lật dọc nên phải quy đổi bằng v46N)
    const hz = typeof V46 === 'object' && V46.ZI && V46.ZI.harbor;
    if(hz && typeof v46N === 'function'){
      const boBien = v46N(hz, 1080, 860);
      add('v85c-bo-bien-bac', boBien[0], boBien[1], {nhan:'Ngắm biển', bien:1, ic:'🏖️', r:52, loi:'Nằm trên bãi cát mịn bờ biển Bắc, nghe sóng vỗ rì rào…'});

      const cauCang = v46N(hz, typeof PIER_END !== 'undefined' ? PIER_END[0] : 1320, (typeof PIER_END !== 'undefined' ? PIER_END[1] : 955) - 18);
      add('v85c-cau-cang', cauCang[0], cauCang[1], {nhan:'Ngắm biển', bien:1, ic:'⚓', r:48, loi:'Gió biển từ mũi cầu cảng thổi vào mát rượi!'});

      const thuyenNeo = v46N(hz, 1235, 875);
      add('v85c-thuyen-neo', thuyenNeo[0], thuyenNeo[1], {nhan:'Ngắm biển', bien:1, ic:'⛵', r:52, loi:'Ngồi bên mũi thuyền neo bồng bềnh, ngắm chân trời xa.'});

      const lx = typeof LIGHTHOUSE !== 'undefined' ? LIGHTHOUSE[0] : 2470;
      const ly = typeof LIGHTHOUSE !== 'undefined' ? LIGHTHOUSE[1] : 905;
      const haiDang = v46N(hz, lx - 48, ly - 10);
      add('v85c-hai-dang', haiDang[0], haiDang[1], {nhan:'Ngắm biển', bien:1, ic:'🗼', r:56, loi:'Dưới chân ngọn hải đăng nhìn ra biển khơi bao la lấp lánh.'});
    }

    // Nhà trên cây (Cây Thần Kỳ v66t — chọn thềm cỏ gốc cây, tránh thang/xích đu/cửa)
    try {
      if(typeof v66tGeo === 'function'){
        const G = v66tGeo();
        if(G && isFinite(G.bx) && isFinite(G.by)){
          add('v85c-nha-tren-cay', G.bx - 140, G.by + 160, {nhan:'Nằm ngắm mây', ic:'🌳', r:58, loi:'Nằm dưới tán nhà trên cây Thần Kỳ, nghe lá xanh xào xạc.'});
        }
      }
    } catch(e){}

    // Bãi cỏ tự nhiên, bờ biển Nam & Đông của đảo chính
    const cx = V46L.CX, cy = V46L.CY, gr = V46L.GRASS;
    add('v85c-bai-co-tay', cx - 3400, cy + 400, {nhan:'Nằm ngắm mây', ic:'🌿', r:60, loi:'Nằm giữa bãi cỏ xanh mướt ngoài đồng, nhìn mây trôi thật chậm.'});
    add('v85c-bo-bien-nam', cx, cy + gr + 180, {nhan:'Ngắm biển', bien:1, ic:'🌊', r:60, loi:'Bờ biển phía Nam lộng gió, sóng vỗ nhẹ lên bờ cát trắng.'});
    add('v85c-bo-bien-dong', cx + gr + 180, cy, {nhan:'Ngắm biển', bien:1, ic:'🌅', r:60, loi:'Ngồi bên bờ cát phía Đông, đón gió biển và ánh nắng.'});

    // Đất liền mở rộng (Đồi Mây + Bãi biển đất liền, tránh cửa V52W.doors)
    try {
      if(typeof V52W === 'object' && V52W.on && V52W.A){
        if(V52W.A.peak) add('v85c-doi-may', V52W.A.peak.x - 90, V52W.A.peak.y - 30, {nhan:'Nằm ngắm mây', ic:'⛰️', r:60, loi:'Lên tới đỉnh Đồi Mây, cả bầu trời rộng mở ngay trước mắt!'});
        if(typeof v52wP === 'function' && typeof V52W_L === 'object'){
          const a = V52W_L.beach.a + .18;
          const r = v52wRout(a) - v52wSandW(a)*.55;
          const b = v52wP(a, r);
          add('v85c-bien-dat-lien', b[0], b[1], {nhan:'Ngắm biển', bien:1, ic:'🏖️', r:60, loi:'Bờ biển đất liền khoáng đạt, nghe tiếng sóng rì rào bất tận.'});
        }
      }
    } catch(e){}
  }

  // Bảo đảm khi bầu trời ngắm cảnh (#v85cSky) phủ toàn màn hình, v79kWorld() không tưởng nhầm là modal rồi tự thoát v85eStep
  if(typeof v79kWorld === 'function'){
    const w0 = v79kWorld;
    v79kWorld = function(){
      if(typeof V85C === 'object' && V85C.mo && V85C.cv){
        const cv = V85C.cv, pe = cv.style.pointerEvents;
        cv.style.pointerEvents = 'none';
        try { return w0.apply(this, arguments); } finally { cv.style.pointerEvents = pe; }
      }
      return w0.apply(this, arguments);
    };
  }

  // Trên điện thoại (body.v32phone ẩn #mBtnE), cho phép chạm trực tiếp #v85ePill.on (≥ 44px) để bắt đầu ngắm cảnh
  function v85cTapPill(){
    if(document.getElementById('v85cMobCss')) return;
    const st = document.createElement('style'); st.id = 'v85cMobCss';
    st.textContent = '#v85ePill.on{pointer-events:auto;cursor:pointer;min-height:44px;min-width:44px;touch-action:manipulation}' +
      '@media (pointer:coarse){#v85ePill.on{padding:8px 20px}}';
    document.head.appendChild(st);
    document.addEventListener('click', e => {
      const p = e.target && e.target.closest && e.target.closest('#v85ePill.on');
      if(p && typeof v85eE === 'function' && v85eE()){ e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  if(typeof v83fInit === 'function'){
    const prev = v83fInit;
    v83fInit = function(){
      const r = prev.apply(this, arguments);
      try { v85cThemDiemDao(); v85cTapPill(); } catch(e){ console.warn('v85c-d-diem', e); }
      return r;
    };
  }
})();
