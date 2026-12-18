// ================= v82b · KHÔNG KHÍ RỪNG + BẠN ĐỒNG HÀNH (theo video mẫu: rừng pixel, nắng xiên, sương, tilt-shift) =================
// Lớp mở rộng — không sửa file cũ, chỉ bọc hàm có sẵn (khởi động sau v81l qua chuỗi v80aInit):
//  1. Lớp màn hình (sau ánh sáng, trước nhãn tên): mờ mép trên/dưới kiểu tilt-shift → sương trôi 1–3 lớp → tia nắng xiên → viền tối.
//     Mọi lớp dựng sẵn thành ảnh nhỏ một lần rồi phóng → mỗi lớp chỉ 1–4 drawImage/khung.
//  2. Bạn đồng hành: mèo, cún, cú (cú bay, phát sáng nhẹ) đi theo người chơi theo vệt chân, khoảng cách 26 · 42 · 68 (thang φ).
//     Thỉnh thoảng một bạn kể 1 điều thú vị (khoa học, địa lí, toán) — học lồng vào lúc chơi, không chặn thao tác.
//  3. Cỏ cao: khi đứng trên bãi cỏ ngoài khu (đất trống của đảo) → vài ngọn cỏ đung đưa che chân nhân vật.
// Bậc đồ hoạ (V70F.q): Thấp = viền tối + 1 lớp sương, không tilt-shift · Vừa = + tilt-shift, 2 lớp sương · Cao = 3 lớp sương.
// FPS < 45 (V70F.ema > 22 ms) → tự tắt tilt-shift. Giảm chuyển động (RM) → sương/tia đứng yên.
// Tắt thử: ?nov82b (cả lớp) · ?nov82bfx (chỉ lớp màn hình) · ?nov82bpet (chỉ bạn đồng hành). Thống kê: window.V82B.stat.
const V82B_PHI = 1.618033988749895;
const V82B_SP = [6, 10, 16, 26, 42, 68, 110];
const V82B_MS = [162, 262, 424, 686, 1110, 4236];
const V82B_Q = location.search;
const V82B = {on:false, off:/[?&]nov82b(&|$)/.test(V82B_Q), nofx:/[?&]nov82bfx/.test(V82B_Q), nopet:/[?&]nov82bpet/.test(V82B_Q),
  t:0, dt:0, spr:null, ts:null, tsK:'', pets:[], trail:[], tlen:0, last:null, grass:0, grassT:0, say:null, sayT:0, sayI:0,
  stat:{ms:0, fog:0, tilt:false, rays:0, pets:0, grass:false, tier:''}};
try { window.V82B = V82B; } catch(e){}

// ---------- tiện ích ----------
const v82bSm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a)/(b - a))); return t*t*(3 - 2*t); };
function v82bQ(){ return typeof V70F === 'object' && V70F ? (V70F.q|0) : 1; }
function v82bRM(){ return typeof RM === 'object' && RM && RM.matches; }
function v82bCv(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function v82bRnd(s){ return () => { s = (s*16807) % 2147483647; return (s - 1)/2147483646; }; }
function v82bTimeW(){ const t = typeof clock === 'number' ? clock : 720;
  if(typeof v81lTimeW === 'function') return v81lTimeW(t);
  const night = t < 330 || t > 1140 ? 1 : 0; return {night, dawn:0, gold:0, dusk:0, day:1 - night}; }
function v82bRain(){ return typeof v81lRainK === 'function' ? v81lRainK() : 0; }

// ================= 1. ảnh dựng sẵn =================
function v82bSprites(){
  if(V82B.spr) return V82B.spr; const S = {};
  // viền tối: tâm trong, mép #1f2433 (bảng v80) — phóng ra cả màn hình thành elip
  S.vig = v82bCv(128, 128); { const g = S.vig.getContext('2d'), gr = g.createRadialGradient(64, 64, 64*.382, 64, 64, 64*1.272);
    gr.addColorStop(0, 'rgba(31,36,51,0)'); gr.addColorStop(.5, 'rgba(31,36,51,.12)'); gr.addColorStop(1, 'rgba(31,36,51,.62)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  // tia nắng xiên: 5 dải, nghiêng ~24°, mờ dần xuống dưới
  S.rays = v82bCv(256, 160); { const g = S.rays.getContext('2d'), R = v82bRnd(7);
    for(let i = 0; i < 5; i++){ const x = 20 + i*48 + R()*20, w = 10 + R()*26, a = .5 + R()*.5; g.save(); g.translate(x, -10); g.rotate(-.42);
      const lg = g.createLinearGradient(-w/2, 0, w/2, 0); lg.addColorStop(0, 'rgba(244,192,78,0)'); lg.addColorStop(.5, `rgba(251,241,211,${a})`); lg.addColorStop(1, 'rgba(244,192,78,0)');
      g.fillStyle = lg; g.fillRect(-w/2, 0, w, 260); g.restore(); }
    g.globalCompositeOperation = 'destination-in'; const fd = g.createLinearGradient(0, 0, 0, 160);
    fd.addColorStop(0, 'rgba(0,0,0,1)'); fd.addColorStop(.618, 'rgba(0,0,0,.38)'); fd.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fd; g.fillRect(0, 0, 256, 160); }
  // sương: ảnh lặp 128² gồm các đốm mềm (vẽ cả bản quấn mép → lặp liền), 2 tông: lam nhạt và kem
  S.fog = ['200,206,221', '228,236,244', '143,211,244'].map((c, k) => { const cv = v82bCv(128, 128), g = cv.getContext('2d'), R = v82bRnd(31 + k*17);
    for(let i = 0; i < 26; i++){ const x = R()*128, y = R()*128, r = 10 + R()*30, a = .22 + R()*.4;
      for(let ox = -128; ox <= 128; ox += 128) for(let oy = -128; oy <= 128; oy += 128){ const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r*2, r*2); } }
    return cv; });
  // quầng sáng (cú phát sáng, người chơi ban đêm)
  S.halo = v82bCv(64, 64); { const g = S.halo.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(251,241,211,.9)'); gr.addColorStop(.382, 'rgba(244,192,78,.38)'); gr.addColorStop(1, 'rgba(244,192,78,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  S.pets = v82bPetSprites();
  return V82B.spr = S;
}

// ================= 2. lớp màn hình =================
// mờ mép (tilt-shift): chép dải trên/dưới xuống 1/8 → phủ dải mờ dần → phóng lại (làm mịn) → vẽ đè
function v82bTiltBuf(W, H){
  const k = W + 'x' + H; if(V82B.tsK === k) return V82B.ts; V82B.tsK = k;
  const hs = Math.round(H*.236), sw = Math.max(8, Math.ceil(W/8)), sh = Math.max(4, Math.ceil(hs/8)), c = v82bCv(sw, sh), g = c.getContext('2d');
  const top = g.createLinearGradient(0, 0, 0, sh); top.addColorStop(0, 'rgba(0,0,0,1)'); top.addColorStop(.382, 'rgba(0,0,0,.72)'); top.addColorStop(1, 'rgba(0,0,0,0)');
  const bot = g.createLinearGradient(0, 0, 0, sh); bot.addColorStop(0, 'rgba(0,0,0,0)'); bot.addColorStop(.618, 'rgba(0,0,0,.72)'); bot.addColorStop(1, 'rgba(0,0,0,1)');
  return V82B.ts = {c, g, hs, sw, sh, top, bot};
}
function v82bTilt(g, W, H){
  const T = v82bTiltBuf(W, H), b = T.g; b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'medium';
  g.imageSmoothingEnabled = true;
  for(let pass = 0; pass < 2; pass++){ const y = pass ? H - T.hs : 0;
    b.globalCompositeOperation = 'copy'; b.drawImage(cvs, 0, y, W, T.hs, 0, 0, T.sw, T.sh);
    b.globalCompositeOperation = 'destination-in'; b.fillStyle = pass ? T.bot : T.top; b.fillRect(0, 0, T.sw, T.sh);
    g.drawImage(T.c, 0, 0, T.sw, T.sh, 0, y, W, T.hs); }
}
function v82bFog(g, W, H, n, a, rm){
  const S = V82B.spr, z = typeof cam === 'object' ? cam.z : 1, dp = (typeof DPR === 'number' ? DPR : 1)*z, t = rm ? 0 : V82B.t;
  g.imageSmoothingEnabled = true;
  for(let i = 0; i < n; i++){
    // lớp gần: to hơn, trôi nhanh hơn, thị sai lớn hơn (×φ mỗi lớp)
    const sc = Math.round(W/128*(.618 + i*.382)*1.0) || 1, ts = 128*sc, par = .382*Math.pow(V82B_PHI, i), sp = 10*Math.pow(V82B_PHI, i);
    let ox = -((cam.x*dp*par + t*sp*dp) % ts), oy = -((cam.y*dp*par*.618 + t*sp*.236*dp) % ts); if(ox > 0) ox -= ts; if(oy > 0) oy -= ts;
    g.globalAlpha = a*(i === 0 ? 1 : .618/i);
    const im = S.fog[i % 3];
    for(let y = oy; y < H; y += ts) for(let x = ox; x < W; x += ts) g.drawImage(im, x, y, ts, ts);
  }
  g.globalAlpha = 1;
}
function v82bScreen(){
  if(V90.on){
    V82B.stat.tilt = false; V82B.stat.rays = 0; V82B.stat.fog = 0;
    if(!V82B.nofx && weather === 'suongmu' && cvs.width && cvs.height){
      const g = ctx; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      try { v82bFog(g, cvs.width, cvs.height, 1, .16, v82bRM()); V82B.stat.fog = 1; }
      finally { g.restore(); }
    }
    return;
  }
  if(V82B.nofx) return; const q = v82bQ(), rm = v82bRM(), W = cvs.width, H = cvs.height; if(!W || !H) return;
  const Wt = v82bTimeW(), rk = v82bRain(), clk = typeof clock === 'number' ? clock : 720, w = typeof weather === 'string' ? weather : '';
  const g = ctx; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
  try {
    // (a) tilt-shift — Vừa/Cao, đủ FPS
    const slow = typeof V70F === 'object' && V70F && V70F.ema > 22;
    const tilt = q >= 1 && !slow; if(tilt) v82bTilt(g, W, H); V82B.stat.tilt = tilt;
    // (b) sương: sáng sớm dày (5h–8h), sương mù rất dày, ban ngày mỏng; đêm hơi lam
    const morning = v82bSm(300, 360, clk)*(1 - v82bSm(450, 540, clk));
    const fa = Math.min(.5, .05 + morning*.1 + (w === 'suongmu' ? .26 : 0) + rk*.05 + Wt.night*.04), nf = q === 0 ? 1 : q === 1 ? 2 : 3;
    v82bFog(g, W, H, nf, fa, rm); V82B.stat.fog = nf;
    // (c) tia nắng xiên — chỉ ban ngày, mạnh nhất lúc nắng vàng; mưa/sương che mất
    const ra = (Wt.day*.16 + Wt.gold*.3 + Wt.dawn*.22)*(1 - rk)*(1 - Wt.night)*(w === 'suongmu' ? .382 : 1);
    if(ra > .01){ const sway = rm ? 0 : Math.sin(V82B.t*.236)*W*.02, px = -((cam.x*.05) % (W*.1));
      g.globalCompositeOperation = 'screen'; g.globalAlpha = Math.min(.5, ra); g.drawImage(V82B.spr.rays, -W*.1 + sway + px, 0, W*1.2, H*.92); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    V82B.stat.rays = +ra.toFixed(2);
    // (d) viền tối
    g.globalAlpha = .7 + Wt.night*.3; g.drawImage(V82B.spr.vig, -W*.06, -H*.06, W*1.12, H*1.12); g.globalAlpha = 1;
  } finally { g.restore(); }
}

// ================= 3. bạn đồng hành =================
// ảnh điểm (mỗi ký tự = 1 điểm ảnh, vẽ ×2 như sprite atlas v80). '.' = trong suốt. Màu lấy từ bảng 32 màu v80.
const V82B_PET = {
  meo:{name:'Mèo Cam', pal:{o:'#5a3b2e', B:'#e8913a', L:'#c75b2c', W:'#fbf1d3', e:'#1f2433', n:'#ff9fc0'}, dist:26, fly:0,
    body:['.........o..o.', 'o.......oBooBo', 'Bo......oBBBBo', '.Bo.....oBeBeo', '.oBooooooBBnBo', '..oBBBBBBBWWo.', '..oBLBLBLBBo..', '..oBBBBBBBBo..'],
    legs:[['..oBo.oBo.oBo.', '..oo..oo..oo..'], ['...oBooBooBo..', '...oo..oo.oo..']]},
  cun:{name:'Cún Bông', pal:{o:'#5a3b2e', B:'#fbf1d3', E:'#84553a', D:'#d3a46a', W:'#ffffff', e:'#1f2433', n:'#1f2433'}, dist:42, fly:0,
    body:['........ooo...', 'o......oBBBo..', 'Bo....oEBBeBo.', '.Bo...oEBBBBno', '.oBooooEoBBBo.', '..oBBBBBBBWo..', '..oBBDDBBBBo..', '..oBBBBBBBBo..'],
    legs:[['..oBo.oBo.oBo.', '..oo..oo..oo..'], ['...oBooBooBo..', '...oo..oo.oo..']]},
  cu:{name:'Cú Sáng', pal:{o:'#1f2433', B:'#84553a', L:'#d3a46a', W:'#f2dfac', e:'#1f2433', n:'#f4c04e', G:'#b07a4c'}, dist:68, fly:1,
    frames:[['G.o......o.G', 'GooBooooBooG', '.GBWWBBWWBG.', '..BWeBBeWB..', '..oBBnnBBo..', '..oBLBBLBo..', '..oBBBBBBo..', '...oBBBBo...', '....n..n....'],
      ['..o......o..', '..oBooooBo..', '.oBWWBBWWBo.', 'GoBWeBBeWBoG', 'GGoBBnnBBoGG', '.GoBLBBLBoG.', '..oBBBBBBo..', '...oBBBBo...', '....n..n....']]}
};
const V82B_FACTS = [
  'Bạch tuộc có 3 quả tim và máu màu xanh lam!', 'Cây xanh hút khí CO₂ và nhả ra khí O₂ cho chúng ta thở.', 'Ánh sáng Mặt Trời mất khoảng 8 phút để tới Trái Đất.',
  'Việt Nam có 34 tỉnh, thành và hơn 3.000 km bờ biển!', 'Số φ ≈ 1,618 có trong vỏ ốc, hoa hướng dương và cả lá cây.', 'Nước sôi ở 100 °C, nhưng trên núi cao lại sôi sớm hơn.',
  'Cú quay được đầu gần 270 độ đó!', 'Mèo ngủ khoảng 12–16 tiếng mỗi ngày.', 'Mũi cún nhạy mùi gấp hàng chục nghìn lần mũi người.',
  'Sương mù là hơi nước ngưng tụ thành giọt li ti gần mặt đất.', 'Tia nắng xuyên qua tán cây thấy được là nhờ bụi và hơi nước li ti trong không khí.', '1 + 2 + 3 + … + 10 = 55. Thử cộng nhanh xem!',
  'Cây thông giữ lá xanh quanh năm nên gọi là cây thường xanh.', 'Lá súng nổi được vì có nhiều túi khí bên trong.', 'Ong cần hút mật khoảng 2 triệu bông hoa để làm 0,5 kg mật.',
  'Sông Mê Kông chảy qua 6 nước rồi đổ ra Biển Đông.', 'Một ngày trên Sao Kim dài hơn một năm của nó!', 'Cầu vồng có 7 màu: đỏ, cam, vàng, lục, lam, chàm, tím.',
  'Rùa biển có thể sống hơn 80 năm.', 'Tam giác có tổng ba góc bằng 180 độ.'];
function v82bDraw(rows, pal, flip){
  const h = rows.length, w = rows[0].length, c = v82bCv(w, h), g = c.getContext('2d');
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ const ch = rows[y][flip ? w - 1 - x : x], col = pal[ch]; if(!col) continue; g.fillStyle = col; g.fillRect(x, y, 1, 1); }
  return c;
}
function v82bPetSprites(){
  const out = {};
  for(const id in V82B_PET){ const P = V82B_PET[id], F = P.frames || P.legs.map(l => P.body.concat(l));
    out[id] = [F.map(r => v82bDraw(r, P.pal, false)), F.map(r => v82bDraw(r, P.pal, true))]; }   // [phải][trái]
  return out;
}
function v82bPetsInit(){
  V82B.pets = Object.keys(V82B_PET).map((id, i) => ({id, x:0, y:0, f:0, dir:1, mv:0, ph:i*2.1, set:false}));
  V82B.trail = new Float32Array(2*256); V82B.tlen = 0; V82B.tHead = 0;
}
// vệt chân người chơi (toạ độ đảo mới) — mỗi lần đi ≥ 3 px thêm 1 điểm; dịch chuyển xa (> 400 px) → xoá vệt, bạn đồng hành nhảy theo
function v82bStep(dt){
  const P = typeof PLAYER !== 'undefined' ? PLAYER : null; if(!P || !P.visible || typeof v46Pos !== 'function') return false;
  const p = v46Pos(P), x = p[0], y = p[1], T = V82B.trail, N = 256;
  const L = V82B.last; if(!L || Math.hypot(x - L[0], y - L[1]) > 400){ V82B.tlen = 0; V82B.pets.forEach(q => { q.x = x - 12*q.dir; q.y = y + 4; q.set = true; }); }
  if(!V82B.tlen || Math.hypot(x - T[2*((V82B.tHead + N - 1) % N)], y - T[2*((V82B.tHead + N - 1) % N) + 1]) >= 3){
    T[2*V82B.tHead] = x; T[2*V82B.tHead + 1] = y; V82B.tHead = (V82B.tHead + 1) % N; V82B.tlen = Math.min(N, V82B.tlen + 1); }
  V82B.last = [x, y];
  // mỗi bạn đứng sau người chơi một quãng (26 · 42 · 68 px) đo dọc vệt chân
  for(const q of V82B.pets){ const D = V82B_PET[q.id].dist; let tx = x, ty = y, acc = 0, px = x, py = y;
    for(let k = 1; k < V82B.tlen; k++){ const j = (V82B.tHead - 1 - k + N*2) % N, qx = T[2*j], qy = T[2*j + 1], s = Math.hypot(px - qx, py - qy);
      if(acc + s >= D){ const u = (D - acc)/(s || 1); tx = px + (qx - px)*u; ty = py + (qy - py)*u; break; } acc += s; px = qx; py = qy; tx = qx; ty = qy; }
    if(!q.set){ q.x = tx; q.y = ty; q.set = true; }
    const k = 1 - Math.exp(-dt*6.18), nx = q.x + (tx - q.x)*k, ny = q.y + (ty - q.y)*k, v = Math.hypot(nx - q.x, ny - q.y)/Math.max(dt, .001);
    if(Math.abs(nx - q.x) > .05) q.dir = nx > q.x ? 1 : -1; q.x = nx; q.y = ny; q.mv = v > 8 ? 1 : 0; q.ph += dt*(q.mv ? 8 : 2.6); }
  // cỏ cao: đất trống ngoài khu + điểm ảnh bản đồ tổng quan màu xanh lá (đọc 1 điểm mỗi 424 ms)
  V82B.grassT -= dt; if(V82B.grassT <= 0){ V82B.grassT = V82B_MS[2]/1000; V82B.grass = 0;
    try { if(typeof v46Raw === 'function' && v46Raw(P.x) && !P.boat && typeof v46Overview === 'function' && typeof V46T === 'object'){
      const ov = v46Overview(), s = V46T.OVS, gx = ov.getContext('2d'), d = gx.getImageData(Math.floor(x*s), Math.floor(y*s), 1, 1).data;
      V82B.grass = d[1] > d[0] + 12 && d[1] > d[2] + 8 ? 1 : 0; } } catch(e){} }
  V82B.stat.grass = !!V82B.grass;
  // lời kể: mỗi ~68–110 s một bạn nói 1 điều thú vị, hiện 4,236 s
  V82B.sayT -= dt; if(V82B.say && V82B.sayT < 0){ V82B.say = null; V82B.sayT = 68 + Math.random()*42; }
  else if(!V82B.say && V82B.sayT < 0){ const q = V82B.pets[V82B.sayI++ % V82B.pets.length]; V82B.say = {q, s:V82B_FACTS[Math.floor(Math.random()*V82B_FACTS.length)]}; V82B.sayT = V82B_MS[5]/1000; }
  return true;
}
// vẽ một bạn tại toạ độ khung hiện tại (bx, by = vị trí người chơi lúc vẽ; ox, oy = lệch so với người chơi)
function v82bPet(q, bx, by, sx, sy){
  const S = V82B.spr.pets[q.id], fr = V82B_PET[q.id].fly ? (Math.floor(q.ph*1.3) & 1) : q.mv ? (Math.floor(q.ph) & 1) : 0, im = S[q.dir > 0 ? 0 : 1][fr];
  const x = Math.round(bx + (q.x - V82B.last[0])), y = Math.round(by + (q.y - V82B.last[1])*sy), w = im.width*2, h = im.height*2;
  const lift = V82B_PET[q.id].fly ? 26 + Math.sin(q.ph*.618)*4 : (q.mv ? (Math.floor(q.ph) & 1) : 0);
  ctx.fillStyle = 'rgba(31,36,51,.28)'; ctx.beginPath(); ctx.ellipse(x, y, w*.32, w*.1, 0, 0, 6.2832); ctx.fill();
  if(q.id === 'cu'){ const Wt = v82bTimeW(), a = .16 + Wt.night*.42 + Wt.dusk*.2; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(V82B.spr.halo, x - 26, y - lift - h/2 - 26, 52, 52); ctx.restore(); }
  ctx.drawImage(im, x - w/2, y - h - lift, w, h);
  q.sx = x; q.sy = y - h - lift;
}
function v82bGrass(x, y, seed){
  const t = v82bRM() ? 0 : V82B.t, se = typeof season === 'string' ? season : 'ha', C = se === 'thu' ? ['#7d8a3a', '#a8a64a'] : se === 'dong' ? ['#5aa24d', '#c8cedd'] : ['#3e8045', '#7fc25c'];
  for(let i = 0; i < 7; i++){ const bx = Math.round(x - 13 + i*4.3 + ((seed*7 + i*3) % 3)), hgt = 8 + ((i*5 + seed) % 5)*2, sw = Math.round(Math.sin(t*1.618 + i*.9 + seed)*2);
    ctx.fillStyle = C[i & 1]; ctx.fillRect(bx, y - hgt + 2, 2, hgt); ctx.fillRect(bx + sw, y - hgt, 2, 3); }
}
function v82bBubble(q){
  const s = V82B.say.s, z = typeof cam === 'object' ? cam.z : 1, fs = Math.max(V82B_SP[2], 16)/z, pad = V82B_SP[1]/z, mw = 260/z;
  ctx.save(); ctx.font = `600 ${fs}px system-ui, sans-serif`; ctx.textBaseline = 'top';
  const words = s.split(' '), lines = []; let cur = '';
  for(const w of words){ const tt = cur ? cur + ' ' + w : w; if(ctx.measureText(tt).width > mw && cur){ lines.push(cur); cur = w; } else cur = tt; } if(cur) lines.push(cur);
  const lh = fs*1.382, bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + pad*2, bh = lines.length*lh + pad*1.618, x = q.sx - bw/2, y = q.sy - bh - 68/z;
  const a = Math.min(1, (V82B_MS[5]/1000 - V82B.sayT)/.262, V82B.sayT/.262);
  ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = 'rgba(251,241,211,.96)'; ctx.strokeStyle = '#5a3b2e'; ctx.lineWidth = 2/z;
  ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x, y, bw, bh, 6/z); else ctx.rect(x, y, bw, bh); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(q.sx - 5/z, y + bh); ctx.lineTo(q.sx, y + bh + 7/z); ctx.lineTo(q.sx + 5/z, y + bh); ctx.fill();
  ctx.fillStyle = '#1f2433'; lines.forEach((l, i) => ctx.fillText(l, x + pad, y + pad*.8 + i*lh)); ctx.restore();
}
function v82bCanPet(a){ return !V82B.nopet && a === PLAYER && a.visible && !a.inSub && !a.boat && !a.mount && !a.v16fly && !a.flying && V82B.last &&
  !(typeof FEED !== 'undefined' && FEED) && !(typeof V53C === 'object' && V53C && V53C.mode) && !(typeof V51P === 'object' && V51P && V51P.on); }

// ================= 4. móc vào khung hình =================
function v82bInit(){
  if(V82B.off){ V82B.stat.why = 'tắt bằng ?nov82b'; return; }
  if(V82B.on || typeof v46Lighting !== 'function' || typeof drawPerson !== 'function') return;
  V82B.on = true; v82bSprites(); v82bPetsInit(); V82B.sayT = 26;
  // (a) sau toàn bộ ánh sáng (kể cả v81l): cập nhật bạn đồng hành + lớp màn hình
  const L0 = v46Lighting; v46Lighting = function(VBn){ const r = L0.apply(this, arguments);
    if(!V82B.on || (typeof FEED !== 'undefined' && FEED) || (typeof V46 === 'object' && V46.sky)) return r; const t0 = performance.now();
    const now = t0; V82B.dt = Math.min(.1, V82B.t0 ? (now - V82B.t0)/1000 : .016); V82B.t0 = now; if(typeof paused !== 'undefined' && paused) V82B.dt = 0; V82B.t += V82B.dt;
    try { v82bScreen(); } catch(e){ if(!V82B.e1){ V82B.e1 = 1; console.warn('v82b màn hình', e); } }
    try { V82B.stat.pets = v82bStep(V82B.dt) ? V82B.pets.length : 0; } catch(e){ if(!V82B.e2){ V82B.e2 = 1; console.warn('v82b bạn', e); } }
    const ms = performance.now() - t0; V82B.stat.ms += (ms - V82B.stat.ms)*.1; V82B.stat.tier = ['Thấp', 'Vừa', 'Cao'][v82bQ()] || '';
    return r; };
  // (b) người chơi: bạn ở phía sau (y nhỏ hơn) vẽ trước, phía trước vẽ sau; cỏ cao đè chân; lời kể trên cùng
  const dp0 = drawPerson; drawPerson = function(a){
    if(!v82bCanPet(a)) return dp0.apply(this, arguments);
    const bx = Math.round(a.x), by = Math.round(a.y), sy = (typeof V46 === 'object' && V46.ZI && a._z === 'harbor' && typeof v46Raw === 'function' && !v46Raw(a.x)) ? -1 : 1;
    const ly = V82B.last[1]; let r;
    try { for(const q of V82B.pets) if((q.y - ly)*sy < 0) v82bPet(q, bx, by, 1, sy); } catch(e){}
    try { const Wt = v82bTimeW(); if(Wt.night > .3){ ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .22*Wt.night; ctx.drawImage(V82B.spr.halo, bx - 34, by - 52, 68, 68); ctx.restore(); } } catch(e){}
    r = dp0.apply(this, arguments);
    try { if(V82B.grass) v82bGrass(bx, by + 2, 3);
      for(const q of V82B.pets) if((q.y - ly)*sy >= 0){ v82bPet(q, bx, by, 1, sy); if(V82B.grass && !V82B_PET[q.id].fly) v82bGrass(Math.round(bx + q.x - V82B.last[0]), Math.round(by + (q.y - ly)*sy) + 2, q.id.length); }
      if(V82B.say && V82B.say.q.sx != null) v82bBubble(V82B.say.q); } catch(e){ if(!V82B.e3){ V82B.e3 = 1; console.warn('v82b vẽ bạn', e); } }
    return r; };
  if(/^(localhost|127\.0\.0\.[12])$/.test(location.hostname)) window.__v82b = V82B;
}
// tự khởi động sau v81l (chuỗi v80aInit) → bọc ngoài cùng, vẽ sau màu giờ/đèn của v81l
if(typeof v80aInit === 'function'){ const v82bPrev = v80aInit; v80aInit = function(){ try { return v82bPrev.apply(this, arguments); } finally { try { v82bInit(); } catch(e){ console.warn('v82b', e); } } }; }
