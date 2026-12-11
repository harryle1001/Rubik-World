// ================= v85f · NỘI DUNG NÔNG TRẠI TRÊN ĐẢO (A10) =================
// Đặt nông trại chill lên bãi cỏ trống ngay phía nam khu 'farm' (giáp đường Đông–Tây, đối xứng tỉ lệ φ = 1.618).
// Gồm: 5 ruộng rau (178×110 sát đường), 13 hố cây ăn quả (cách nhau ≥ 95 px), 5 khu chuồng (7 loài: gà 5, vịt 3, bò 2, dê 2, cừu 3, thỏ 3, ong 3).
// Cân bằng giá & thời gian theo φ để phiên chơi 15–25 phút có thu hoạch đều, không áp lực.
(() => {
  if(/[?&]nov85f/.test(location.search)) return;
  const PHI = 1.61803;

  // ---------- 1. Khai khu mới cạnh 'farm' + đặt vật trang trí Flow ----------
  // Tâm (2270, -300), rộng 820, cao 840 (dx: 1860..2680, dy: -720..120) — kiểm bằng v83fTrong() = true.
  if(typeof v83fKhu === 'function'){
    v83fKhu('nong-trai-dao', 'Nông trại Đảo', 2270, -300, 820, 840, {
      ic:'🌾', desc:'5 ruộng rau sát đường, vườn 13 cây ăn quả và 5 chuồng thú chill', cat:'world'
    });
  }

  // Bố cục theo đường 0.382 / 0.618 (u, v trong khung 820×840):
  // - Trục dọc chính u ≈ 0.56 (lối đi rộng ~68 px chia khu ruộng phía Tây và vườn cây ăn quả phía Đông)
  // - Trục ngang chính v ≈ 0.54 (lối đi rộng ~68 px chia khu trồng trọt phía Bắc và khu chuồng phía Nam)
  const NONG_TRAI_PROPS = [
    // Cổng chào phía Bắc (nối khu farm cũ) & lối Tây (sát đường)
    ['cong-go', .32, .02, {tu:'v85-cay', s:1.1}],
    ['cong-go', .03, .26, {tu:'v85-cay', s:1.0}],
    ['bien-ten', .07, .06, {tu:'v85-cay'}],
    ['bien-ten', .55, .07, {tu:'v85-cay'}],
    ['bien-ten', .55, .56, {tu:'v85-vatnuoi'}],
    // Quanh khu ruộng (u: 0.04..0.52, v: 0.04..0.50): bù nhìn, xe cút kít, bình tưới, giỏ thu hoạch
    ['bu-nhin', .27, .26, {tu:'v85-cay'}],
    ['xe-cut-kit', .52, .38, {tu:'v85-cay'}],
    ['binh-tuoi', .06, .42, {tu:'v85-cay'}],
    ['ro-thu-hoach', .51, .18, {tu:'v85-cay'}],
    ['hang-rao-go', .03, .12, {tu:'v85-cay'}],
    ['hang-rao-go', .03, .42, {tu:'v85-cay'}],
    // Quanh vườn cây ăn quả phía Đông-Bắc (u: 0.60..0.98, v: 0.04..0.50)
    ['xe-cut-kit', .94, .46, {tu:'v85-cay', lat:1}],
    ['ro-thu-hoach', .62, .45, {tu:'v85-cay'}],
    // Rào, máng ăn, đống rơm, thùng ong cho 5 khu chuồng phía Nam (v: 0.58..0.97)
    ['hang-rao-go', .05, .60, {tu:'v85-vatnuoi'}],
    ['hang-rao-go', .29, .60, {tu:'v85-vatnuoi'}],
    ['mang-an', .18, .72, {tu:'v85-vatnuoi'}],
    ['chuong-ga', .08, .66, {tu:'v85-vatnuoi'}],
    ['hang-rao-go', .43, .60, {tu:'v85-vatnuoi'}],
    ['hang-rao-go', .67, .60, {tu:'v85-vatnuoi'}],
    ['mang-an', .55, .72, {tu:'v85-vatnuoi'}],
    ['dong-rom', .66, .72, {tu:'v85-vatnuoi'}],
    ['dong-rom', .19, .92, {tu:'v85-vatnuoi'}],
    ['mang-an', .58, .92, {tu:'v85-vatnuoi'}],
    ['thung-ong', .86, .66, {tu:'v85-vatnuoi'}],
    ['thung-ong', .91, .73, {tu:'v85-vatnuoi'}],
    ['thung-ong', .86, .80, {tu:'v85-vatnuoi'}]
  ];
  if(typeof v83fDat === 'function'){
    const nap = () => {
      if(typeof V83F !== 'object' || !V83F.at) return false;
      const items = NONG_TRAI_PROPS.filter(it => { const tu = it[3] && it[3].tu; return !tu || (V83F.at[tu] && V83F.at[tu].spr && V83F.at[tu].spr[it[0]]); });
      if(items.length){ v83fDat('nong-trai-dao', items); if(typeof v83fNap === 'function') v83fNap(); }
      return true;
    };
    if(!nap()){ const iv = setInterval(() => { if(nap()) clearInterval(iv); }, 500); }
  }

  // ---------- 2. Khai báo 5 ruộng, 13 hố cây ăn quả, 5 khu chuồng ----------
  if(typeof v85fRuong === 'function'){
    // 5 ruộng ~178×110 (tỉ lệ φ), cột Tây sát đường (dx=1945) + cột giữa (dx=2165), cách nhau 42 px lối đi
    [
      {id:'ruong-1', dx:1945, dy:-660, w:178, h:110},
      {id:'ruong-2', dx:1945, dy:-508, w:178, h:110},
      {id:'ruong-3', dx:1945, dy:-356, w:178, h:110},
      {id:'ruong-4', dx:2165, dy:-660, w:178, h:110},
      {id:'ruong-5', dx:2165, dy:-508, w:178, h:110}
    ].forEach(v85fRuong);
  }

  if(typeof v85fGoc === 'function'){
    // 13 hố cây ăn quả so le phía Đông-Bắc, khoảng cách tối thiểu 95 px (≥ 68 px)
    [
      {id:'goc-tao',  dx:2370, dy:-680, loai:'tao'},
      {id:'goc-cam',  dx:2465, dy:-680, loai:'cam'},
      {id:'goc-xoai', dx:2560, dy:-680, loai:'xoai'},
      {id:'goc-chuoi',dx:2655, dy:-680, loai:'chuoi'},
      {id:'goc-mit',  dx:2418, dy:-565, loai:'mit'},
      {id:'goc-buoi', dx:2513, dy:-565, loai:'buoi'},
      {id:'goc-nhan', dx:2608, dy:-565, loai:'nhan'},
      {id:'goc-vai',  dx:2370, dy:-450, loai:'vai'},
      {id:'goc-oi',   dx:2465, dy:-450, loai:'oi'},
      {id:'goc-dudu', dx:2560, dy:-450, loai:'du-du'},
      {id:'goc-chanh',dx:2655, dy:-450, loai:'chanh'},
      {id:'goc-dao',  dx:2465, dy:-335, loai:'dao'},
      {id:'goc-man',  dx:2560, dy:-335, loai:'man'}
    ].forEach(v85fGoc);
  }

  if(typeof v85fChuong === 'function'){
    // 5 chuồng theo bố cục 0.618 phía Nam (7 loài: gà 5, vịt 3, bò 2, dê 2, cừu 3, thỏ 3, ong 3 — tổng 21 con ≤ 26)
    [
      // Chuồng 1: Sân gia cầm (gà 5 + vịt 3 chung rào)
      {id:'chuong-ga',  dx:1950, dy:-165, w:116, h:110, loai:'ga',  n:5},
      {id:'chuong-vit', dx:2072, dy:-165, w:116, h:110, loai:'vit', n:3},
      // Chuồng 2: Chuồng thỏ
      {id:'chuong-tho', dx:2000, dy:30,   w:178, h:110, loai:'tho', n:3},
      // Chuồng 3: Bãi cỏ bò & dê (bò 2 + dê 2 chung bãi)
      {id:'chuong-bo',  dx:2258, dy:-165, w:132, h:116, loai:'bo',  n:2},
      {id:'chuong-de',  dx:2396, dy:-165, w:132, h:116, loai:'de',  n:2},
      // Chuồng 4: Chuồng cừu
      {id:'chuong-cuu', dx:2325, dy:30,   w:178, h:110, loai:'cuu', n:3},
      // Chuồng 5: Góc thùng ong sát vườn cây ăn quả
      {id:'chuong-ong', dx:2595, dy:-120, w:136, h:178, loai:'ong', n:3}
    ].forEach(v85fChuong);
  }

  // ---------- 3. Cân bằng cây trồng, cây ăn quả, vật nuôi theo φ = 1.618 ----------
  // Nhịp ngày: 1 ngày nông trại = 24 phút; tưới nước tăng tốc ×φ (×1.618), không tưới chậm ×0.618 (không bao giờ chết).
  // Bậc thời gian theo luỹ thừa φ: 0.618 (~9.2p tưới), 1 (~14.8p tưới), 1.618 (~24p tưới), 2.618 (~38.8p tưới).
  if(typeof v85fCay === 'function'){
    const cay = {
      // Nhanh (0.618 ngày ≈ 9.2 phút khi tưới) — thu ngay giữa buổi 15–25 phút
      'hanh-la':       {ngay:0.618, sl:3, hat:2,  gia:3,  lai:0.618},
      'cai-xanh':      {ngay:0.618, sl:2, hat:3,  gia:5},
      'xa-lach':       {ngay:0.618, sl:2, hat:3,  gia:5},
      'nam-rom':       {ngay:0.618, sl:3, hat:4,  gia:5,  lai:0.618},
      // Chuẩn 1 ngày (1.0 ngày ≈ 14.8–19.4 phút) — chín gọn trong 15–25 phút
      'ca-rot':        {ngay:1,     sl:2, hat:3,  gia:6},
      'khoai-tay':     {ngay:1,     sl:3, hat:5,  gia:6},
      'hoa-cuc':       {ngay:1,     sl:2, hat:5,  gia:8,  mua:['thu', 'xuan']},
      'ot':            {ngay:1,     sl:3, hat:5,  gia:6,  lai:0.618},
      'dua-leo':       {ngay:1,     sl:3, hat:5,  gia:7,  lai:0.618},
      'ca-chua':       {ngay:1,     sl:3, hat:5,  gia:8,  lai:0.618},
      // Trung bình (1.618 ngày ≈ 24 phút tưới đều) — chín cuối phiên 25 phút
      'dau-tay':       {ngay:1.618, sl:4, hat:8,  gia:10, lai:0.618, mua:['xuan', 'dong']},
      'khoai-lang':    {ngay:1.618, sl:3, hat:5,  gia:10},
      'ngo':           {ngay:1.618, sl:2, hat:6,  gia:13, mua:['ha', 'thu']},
      'dau-phong':     {ngay:1.618, sl:4, hat:5,  gia:8},
      'hoa-huong-duong':{ngay:1.618,sl:2, hat:8,  gia:13, mua:['ha']},
      'hoa-hong':      {ngay:1.618, sl:2, hat:8,  gia:13, lai:1},
      'hoa-tulip':     {ngay:1.618, sl:2, hat:8,  gia:13, mua:['xuan']},
      // Cây lớn giá trị cao (2.618 ngày ≈ 38.8 phút tưới đều)
      'lua':           {ngay:2.618, sl:5, hat:8,  gia:10, mua:['xuan', 'ha']},
      'dua-hau':       {ngay:2.618, sl:1, hat:13, gia:42, mua:['ha']},
      'bi-ngo':        {ngay:2.618, sl:1, hat:13, gia:42, mua:['thu']},
      'hoa-sen':       {ngay:2.618, sl:2, hat:13, gia:26, mua:['ha']}
    };
    for(const id in cay) v85fCay(id, cay[id]);
  }

  if(typeof v85fQua === 'function'){
    const qua = {
      chuoi:  {lon:1,     lai:0.618, sl:3, gia:6},
      chanh:  {lon:1,     lai:0.618, sl:3, gia:5},
      'du-du':{lon:1,     lai:0.618, sl:3, gia:8},
      oi:     {lon:1.618, lai:0.618, sl:3, gia:8},
      cam:    {lon:1.618, lai:1,     sl:3, gia:11},
      nhan:   {lon:1.618, lai:1,     sl:3, gia:11},
      man:    {lon:1.618, lai:1,     sl:3, gia:11},
      tao:    {lon:1.618, lai:1,     sl:3, gia:13},
      vai:    {lon:1.618, lai:1,     sl:3, gia:13},
      dao:    {lon:1.618, lai:1,     sl:3, gia:16},
      xoai:   {lon:2.618, lai:1.618, sl:2, gia:21},
      buoi:   {lon:2.618, lai:1.618, sl:2, gia:21},
      mit:    {lon:2.618, lai:1.618, sl:1, gia:42}
    };
    for(const id in qua) v85fQua(id, qua[id]);
  }

  if(typeof v85fVat === 'function'){
    // Lần đầu sau cho ăn: 0.382 × ngay × 24 phút (gà/vịt ~5.7p, bò/dê ~9.2p, cừu/ong ~14.8p)
    const vat = {
      ga:  {ngay:0.618, gia:5},
      vit: {ngay:0.618, gia:6},
      bo:  {ngay:1,     gia:13},
      de:  {ngay:1,     gia:16},
      cuu: {ngay:1.618, gia:21},
      ong: {ngay:1.618, gia:26}
    };
    for(const id in vat) v85fVat(id, vat[id]);
  }

  // ---------- 4. Nền lối đi, viền ruộng, hàng rào chuồng nhẹ nhàng dưới lớp vẽ v85f ----------
  function veKhungNongTrai(g, x0, y0, w, h, lod){
    if(typeof V85F !== 'object' || !V85F.on || typeof V46L !== 'object') return;
    const L = V46L, kx = L.CX + 2270, ky = L.CY - 300;
    if(kx + 450 < x0 || kx - 450 > x0 + w || ky + 450 < y0 || ky - 450 > y0 + h) return;

    // Lối đi đất nén theo trục 0.382 / 0.618 (nằm dưới ruộng & cây)
    g.fillStyle = 'rgba(196,158,108,0.28)';
    g.fillRect(L.CX + 2262, L.CY - 715, 42, 430);       // lối dọc giữa ruộng & vườn cây
    g.fillRect(L.CX + 1860, L.CY - 280, 790, 42);       // lối ngang giữa trồng trọt & chuồng

    // Viền đất ruộng chưa cuốc để người chơi thấy ranh giới từng ruộng
    const coFlowCay = typeof V83F === 'object' && V83F.at && V83F.at['v85-cay'];
    for(const r of V85F.ruong){
      const b = v85fR(r);
      if(b.x1 < x0 || b.x0 > x0 + w || b.y1 < y0 || b.y0 > y0 + h) continue;
      g.fillStyle = 'rgba(154,106,63,0.18)';
      g.fillRect(b.x0, b.y0, r.w, r.h);
      g.strokeStyle = 'rgba(122,82,48,0.45)';
      g.lineWidth = 2;
      g.strokeRect(b.x0 + 1, b.y0 + 1, r.w - 2, r.h - 2);
      if(lod !== 2 && !coFlowCay){
        // cọc gỗ 4 góc ruộng
        g.fillStyle = '#7a4f28';
        for(const [px, py] of [[b.x0, b.y0], [b.x1 - 5, b.y0], [b.x0, b.y1 - 8], [b.x1 - 5, b.y1 - 8]]){
          g.fillRect(px, py, 5, 8);
        }
      }
    }

    // Hàng rào gỗ cho 5 khu chuồng khi chưa có atlas v85-vatnuoi (chừa cửa mở 42 px ở cạnh trên)
    const coFlowVat = typeof V83F === 'object' && V83F.at && V83F.at['v85-vatnuoi'];
    if(!coFlowVat){
      const pens = [
        {x:1892, y:-220, w:238, h:110}, // Chuồng gia cầm (gà + vịt)
        {x:1911, y:-25,  w:178, h:110}, // Chuồng thỏ
        {x:2192, y:-223, w:270, h:116}, // Bãi bò & dê
        {x:2236, y:-25,  w:178, h:110}, // Chuồng cừu
        {x:2527, y:-209, w:136, h:178}  // Góc thùng ong
      ];
      for(const p of pens){
        const px = L.CX + p.x, py = L.CY + p.y;
        if(px + p.w < x0 || px > x0 + w || py + p.h < y0 || py > y0 + h) continue;
        g.fillStyle = 'rgba(130,175,85,0.16)';
        g.fillRect(px, py, p.w, p.h);
        g.strokeStyle = '#8b5a2b';
        g.lineWidth = 2;
        const gateX = px + p.w * 0.5 - 21;
        g.beginPath();
        g.moveTo(px, py); g.lineTo(gateX, py);
        g.moveTo(gateX + 42, py); g.lineTo(px + p.w, py);
        g.lineTo(px + p.w, py + p.h);
        g.lineTo(px, py + p.h);
        g.lineTo(px, py);
        g.stroke();
      }
      // bảng gỗ chỉ dẫn đầu nông trại khi chưa có sprite v85-cay
      if(!coFlowCay && lod !== 2){
        const sx = L.CX + 1885, sy = L.CY - 715;
        g.fillStyle = '#5a3a1e'; g.fillRect(sx - 2, sy - 26, 4, 26);
        g.fillStyle = '#a8784a'; g.fillRect(sx - 24, sy - 42, 48, 18);
        g.strokeStyle = '#5a3a1e'; g.lineWidth = 1.5; g.strokeRect(sx - 24, sy - 42, 48, 18);
        g.fillStyle = '#fff8e6'; g.font = '700 11px Nunito,sans-serif'; g.textAlign = 'center'; g.fillText('Nông trại', sx, sy - 29); g.textAlign = 'left';
      }
      // 3 thùng ong gỗ ở chuồng ong khi chưa có sprite
      if(lod !== 2){
        for(const [ox, oy] of [[2565, -165], [2620, -120], [2565, -75]]){
          const x = L.CX + ox, y = L.CY + oy;
          g.fillStyle = '#d99a26'; g.fillRect(x - 10, y - 16, 20, 16);
          g.fillStyle = '#7a4f28'; g.fillRect(x - 12, y - 19, 24, 4);
          g.fillStyle = '#4a2f14'; g.fillRect(x - 3, y - 6, 6, 3);
        }
      }
    }
  }

  if(typeof v85fPaint === 'function'){
    const fp0 = v85fPaint;
    v85fPaint = function(g, x0, y0, w, h, lod){
      try { veKhungNongTrai(g, x0, y0, w, h, lod); } catch(e){}
      return fp0.apply(this, arguments);
    };
  }

  // Bảng chỉ dẫn đầu nông trại (bấm E để xem gợi ý nhẹ nhàng)
  if(typeof v85Act === 'function' && typeof V46L === 'object'){
    v85Act({
      id:'bien-nong-trai-dao',
      x: V46L.CX + 1885, y: V46L.CY - 715, r: 42,
      kieu:'lam', ic:'🌾', nhan:'Đọc bảng Nông trại Đảo',
      chay:() => {
        try {
          toast('🌾 Nông trại Đảo: Cầm Cuốc (phím 1) bấm E cuốc ruộng · Gieo hạt & Tưới nước (phím 2) · Cây không bao giờ chết!');
        } catch(e){}
      }
    });
  }

  // ---------- 5. Nối hệ nhiệm vụ sẵn có (MISSIONS + v38Today) ----------
  if(typeof MISSIONS !== 'undefined' && Array.isArray(MISSIONS)){
    const them = [
      {id:'v85f-tuoi', t:'Tưới 5 luống rau trên đảo', goal:5},
      {id:'v85f-ga',   t:'Cho gà trên đảo ăn'},
      {id:'v85f-qua',  t:'Hái 3 quả chín trong vườn cây', goal:3}
    ];
    for(const m of them){
      if(!MISSIONS.some(x => x.id === m.id)) MISSIONS.push(m);
    }
  }

  function tienNhiemVu(id, n){
    try { if(typeof mprog === 'function') mprog(id, n); } catch(e){}
  }

  if(typeof v85fTuoi === 'function'){
    const t0 = v85fTuoi;
    v85fTuoi = function(hit){
      const S = typeof v85fS === 'function' ? v85fS() : null;
      const truoc = {};
      if(S && S.o){
        for(const k in S.o) truoc[k] = S.o[k].w || 0;
      }
      const r = t0.apply(this, arguments);
      if(S && S.o){
        let dem = 0;
        for(const k in S.o){
          if(S.o[k].c && (S.o[k].w || 0) > (truoc[k] || 0)) dem++;
        }
        if(dem > 0) tienNhiemVu('v85f-tuoi', dem);
      }
      return r;
    };
  }

  if(typeof v85fChoAn === 'function'){
    const a0 = v85fChoAn;
    v85fChoAn = function(a){
      const r = a0.apply(this, arguments);
      tienNhiemVu('feed', 1);
      if(a && a.loai === 'ga') tienNhiemVu('v85f-ga', 1);
      return r;
    };
  }

  if(typeof v85fTrong === 'function'){
    const g0 = v85fTrong;
    v85fTrong = function(){
      const r = g0.apply(this, arguments);
      tienNhiemVu('plant', 1);
      return r;
    };
  }

  window.addEventListener('v85:thu', ev => {
    const d = ev && ev.detail;
    if(d && d.loai === 'qua'){
      tienNhiemVu('harvest', 1);
      tienNhiemVu('v85f-qua', 1);
    }
  });
})();
