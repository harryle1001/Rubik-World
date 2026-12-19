// v94a · LÕI "KHỐI NỔI": đảo tròn v46 → các khối đất lơ lửng trên trời, nối nhau bằng cầu (đường cũ).
// Đề: E:/CLAUDE CODE/antigravity-viec/dac-ta/v94-khoi-noi.md · Tắt thử: ?nov94
// Cách làm (không đổi dữ liệu v46): khối = khung mỗi khu (z.n) nở thêm PAD + khu v83f + quảng trường giữa đảo;
// cầu = các đường V46R.lines. Mọi thứ còn lại là trời. Ba móc: v46Paint (nướng nền), v46Walk (chặn rơi), v46Deco (bỏ cây lơ lửng).
// Lõi do Claude viết · Anti/Codex/OpenCode KHÔNG sửa file này; chỉ thêm qua V94.hook (xem đề).
const V94 = { on: !/[?&]nov94(&|$)/.test(location.search), PHI: 1.61803, PAD: 110, CAO: 110, GRID: 4,
  khoi: [], cau: [], pl: null, san: null, grid: null, ready: false, hook: { sau: [], truoc: [] }, stat: { tile: 0, ms: 0 } };
try { window.V94 = V94; } catch (e) {}
const v94q = v => Math.round(v / V94.GRID) * V94.GRID;
const v94Rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---- hình học: khối + cầu + ô tra nhanh ----
function v94Build(){
  if(V94.ready || !V46.ready || !V46R.ready) return V94.ready;
  const L = V46L, P = V94.PAD, out = [];
  const them = (id, r, k) => { const x0 = v94q(r.x0 - P), y0 = v94q(r.y0 - P), x1 = v94q(r.x1 + P), y1 = v94q(r.y1 + P); if(x1 > x0 && y1 > y0) out.push({ id, k, x0, y0, x1, y1 }); };
  V46.Z.forEach(z => them(z.id, z.n, 'khu'));
  if(typeof V83F === 'object' && V83F.khu && typeof v83fRect === 'function') for(const id in V83F.khu){ if(V46.ZI && V46.ZI[id]) continue; const kr = v83fRect(id); if(kr) them(id, kr, 'v83f'); }
  V94.pl = { x: L.CX, y: L.CY, r: v94q(300 + 34) };   // quảng trường giữa đảo (r 300 + lề)
  V94.khoi = out;
  const cau = [], grid = new Map(), C = 96;
  V46R.lines.forEach(l => { const hw = (l.w || 28) / 2 + 8;
    for(let i = 1; i < l.P.length; i++){ const a = l.P[i - 1], b = l.P[i], s = { x1: a[0], y1: a[1], x2: b[0], y2: b[1], hw, k: l.k }, n = cau.push(s) - 1;
      const gx0 = Math.floor((Math.min(a[0], b[0]) - hw) / C), gx1 = Math.floor((Math.max(a[0], b[0]) + hw) / C), gy0 = Math.floor((Math.min(a[1], b[1]) - hw) / C), gy1 = Math.floor((Math.max(a[1], b[1]) + hw) / C);
      for(let gx = gx0; gx <= gx1; gx++) for(let gy = gy0; gy <= gy1; gy++){ const k = gx + ',' + gy; let c = grid.get(k); if(!c) grid.set(k, c = []); c.push(n); } } });
  V94.cau = cau; V94.grid = grid; V94.C = C; V94.ready = true;
  return true;
}
function v94Khoi(x, y){ for(const b of V94.khoi) if(x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return b; return null; }
function v94Cau(x, y, e){
  const c = V94.grid.get(Math.floor(x / V94.C) + ',' + Math.floor(y / V94.C)); if(!c) return null; e = e || 0;
  for(const n of c){ const s = V94.cau[n], dx = s.x2 - s.x1, dy = s.y2 - s.y1, d2 = dx * dx + dy * dy; let t = d2 ? ((x - s.x1) * dx + (y - s.y1) * dy) / d2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    if(Math.hypot(x - s.x1 - t * dx, y - s.y1 - t * dy) <= s.hw + e) return s; }
  return null;
}
// đứng được không (toạ độ đảo mới)
function v94Walk(x, y){
  if(!V94.ready && !v94Build()) return true;
  const p = V94.pl; if(Math.hypot(x - p.x, y - p.y) <= p.r) return true;
  return !!(v94Khoi(x, y) || v94Cau(x, y, 0));
}
V94.walk = v94Walk;

// ---- vẽ: mặt nạ khối → trời + vách đá ở dưới ----
const v94Cv = [null, null];
function v94Scratch(w, h, i){ let c = v94Cv[i || 0]; if(!c) c = v94Cv[i || 0] = document.createElement('canvas'); if(c.width !== w || c.height !== h){ c.width = w; c.height = h; } return c; }
function v94Cut(b, x0, y0, x1, y1, m){ return b.x1 < x0 - m || b.x0 > x1 + m || b.y0 > y1 + m || b.y1 + V94.CAO + 40 < y0 - m; }
function v94RR(g, x, y, w, h, r){ g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function v94Troi(g, x0, y0, w, h, lod){
  // trời phẳng + dải màu theo độ cao thế giới (4 bậc, bậc xen kẽ bằng chấm caro 8px)
  const H = V46L.H, bang = ['#4aa3e0', '#69b9e8', '#8fd3f4', '#c6e8f6'], k = y => Math.min(3, Math.max(0, Math.floor((1 - y / H) * 4 - 0.0001)));
  g.fillStyle = bang[k(y0 + h / 2)]; g.fillRect(x0, y0, w, h);
  for(let i = 0; i < 4; i++){ const yb = H * (1 - i / 4); if(yb < y0 - 16 || yb > y0 + h + 16) continue;
    g.fillStyle = bang[Math.max(0, k(yb - 8))]; if(lod === 0) for(let x = Math.floor(x0 / 16) * 16; x < x0 + w; x += 16){ g.fillRect(x, yb - 8, 8, 8); g.fillRect(x + 8, yb, 8, 8); } }
}
function v94Vach(g, b, lod){
  const H = V94.CAO, rnd = v94Rnd(((b.x0 * 73856093) ^ (b.y0 * 19349663)) >>> 0 || 7);
  const w = b.x1 - b.x0, yv = b.y1, X0 = b.x0 + 12, X1 = b.x1 - 12, Y0 = yv + 8, Y1 = Y0 + H - 14, t = v94q(Math.min(w * 0.18, 56));
  // bóng đổ xuống tầng mây phía dưới (trôi lệch xuống 1/φ độ dày): mảng xanh đậm, dither 8px
  const sy = Y1 + 44; g.fillStyle = '#3b8bc7'; g.beginPath(); g.moveTo(X0 + t, sy); g.lineTo(X1 - t, sy); g.lineTo(X1 - t - 34, sy + 26); g.lineTo(X0 + t + 34, sy + 26); g.closePath(); g.fill();
  if(lod === 0){ g.fillStyle = '#4aa3e0'; for(let x = X0 + t + 34; x < X1 - t - 34; x += 16) g.fillRect(x, sy + 26, 8, 8); }
  g.fillStyle = '#5a3b2e'; g.fillRect(b.x0 + 8, yv - 6, w - 16, 14);                         // lớp đất sát mép cỏ
  g.fillStyle = '#84553a'; g.fillRect(b.x0 + 8, yv - 6, w - 16, 6);
  // thân đá thuôn dần xuống đáy (thấy rõ độ dày): hai tông 0,618 / 0,382, mặt trái sáng
  g.fillStyle = '#6e7690'; g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X1, Y0); g.lineTo(X1 - t, Y1); g.lineTo(X0 + t, Y1); g.closePath(); g.fill();
  g.fillStyle = '#4a5066'; g.beginPath(); g.moveTo(X0 + (X1 - X0) * 0.618, Y0); g.lineTo(X1, Y0); g.lineTo(X1 - t, Y1); g.lineTo(X0 + t + (X1 - X0 - 2 * t) * 0.618, Y1); g.closePath(); g.fill();
  g.fillStyle = '#9aa2b8'; g.fillRect(X0, Y0, w - 24, 4);
  if(lod < 2){ g.fillStyle = '#4a5066'; for(let k = 1; k < 4; k++){ const yy = Y0 + Math.round(H * 0.24 * k) + ((rnd() * 8) | 0), ins = Math.round(t * (yy - Y0) / (Y1 - Y0)); g.fillRect(X0 + ins + 6 + ((rnd() * 20) | 0), yy, 30 + ((rnd() * 60) | 0), 4); }
    g.fillStyle = '#9aa2b8'; for(let k = 0; k < 3; k++){ const yy = Y0 + 16 + ((rnd() * (H - 44)) | 0); g.fillRect(X0 + t / 2 + ((rnd() * (w - 70)) | 0), yy, 14, 4); } }
  // khối đá to nhiều mặt (nguyên tắc ánh sáng-bóng sâu): bậc đá lồi ra, vết nứt dọc, đáy chìm dần vào bóng tối (dither 8px), viền ấm trên mép
  const hb = Y1 - Math.round(H * 0.382);
  g.fillStyle = '#3a4058'; g.beginPath(); g.moveTo(X0 + Math.round(t * (hb - Y0) / (Y1 - Y0)), hb); g.lineTo(X1 - Math.round(t * (hb - Y0) / (Y1 - Y0)), hb); g.lineTo(X1 - t, Y1); g.lineTo(X0 + t, Y1); g.closePath(); g.fill();
  if(lod < 2){
    g.fillStyle = '#6e7690'; for(let k = 0; k < 2; k++){ const bw = 40 + ((rnd() * 70) | 0), bx = X0 + t + ((rnd() * Math.max(8, w - 24 - 2 * t - bw)) | 0), by = Y0 + 14 + ((rnd() * 30) | 0); g.fillRect(bx, by, bw, 16); g.fillStyle = '#9aa2b8'; g.fillRect(bx, by, bw, 4); g.fillStyle = '#2b3042'; g.fillRect(bx, by + 16, bw, 6); g.fillStyle = '#6e7690'; }
    g.fillStyle = '#2b3042'; for(let k = 0; k < 3; k++){ const cx = X0 + t + ((rnd() * Math.max(8, w - 24 - 2 * t)) | 0), cy = Y0 + 20 + ((rnd() * 20) | 0); g.fillRect(cx, cy, 4, 26 + ((rnd() * 40) | 0)); g.fillRect(cx + 4, cy + 20, 4, 14); }
    for(let x = X0 + t; x < X1 - t; x += 16){ g.fillStyle = '#2b3042'; g.fillRect(x, hb - 8, 8, 8); g.fillRect(x + 8, hb, 8, 8); }
  }
  g.fillStyle = '#e8c08a'; g.fillRect(X0, Y0, w - 24, 2);                                   // ánh ấm trên mép đá
  // măng đá thả xuống đáy
  let x = X0 + t; const yb = Y1; g.fillStyle = '#4a5066';
  while(x < X1 - t - 20){ const bw = v94q(16 + rnd() * 26), bd = v94q(16 + rnd() * 44); g.beginPath(); g.moveTo(x, yb - 2); g.lineTo(x + bw, yb - 2); g.lineTo(x + bw / 2, yb + bd); g.closePath(); g.fill(); x += bw; }
  if(lod === 0){ g.fillStyle = '#1f2433'; g.fillRect(X0 + t, yb - 3, w - 24 - 2 * t, 2); }
}
// trời có chiều sâu: mây pixel 2 tầng + đảo xa, đặt theo ô lưới thế giới (cùng kết quả ở mọi ô vẽ)
function v94Xa(g, x0, y0, w, h, lod){
  if(lod > 1) return;
  const hash = (a, b, c) => { let n = (a * 374761393 + b * 668265263 + c * 2147483647) >>> 0; n = (n ^ (n >>> 13)) * 1274126177 >>> 0; return (n ^ (n >>> 16)) >>> 0; };
  for(const [C, tang, sang, toi] of [[1100, 1, '#8fd3f4', '#69b9e8'], [700, 2, '#c6e8f6', '#8fd3f4']]){
    for(let cx = Math.floor((x0 - 400) / C); cx <= Math.floor((x0 + w + 400) / C); cx++) for(let cy = Math.floor((y0 - 400) / C); cy <= Math.floor((y0 + h + 400) / C); cy++){
      const hh = hash(cx, cy, tang); if(hh % 100 < 38) continue;
      const px = cx * C + (hh >>> 8) % (C - 200), py = cy * C + (hh >>> 16) % (C - 200), sw = v94q(120 + hh % 160);
      if(tang === 1){   // đảo xa: mảng đá nhạt có chỏm cỏ, không viền đậm
        g.fillStyle = toi; g.beginPath(); g.moveTo(px, py); g.lineTo(px + sw, py); g.lineTo(px + sw * 0.7, py + sw * 0.45); g.lineTo(px + sw * 0.5, py + sw * 0.75); g.lineTo(px + sw * 0.3, py + sw * 0.4); g.closePath(); g.fill();
        g.fillStyle = sang; g.fillRect(px, py - 8, sw, 12);
      } else {          // mây: ba cụm khối, mặt dưới tông tối
        g.fillStyle = toi; g.fillRect(px + 8, py + 14, sw, 8); g.fillStyle = sang; g.fillRect(px, py, sw, 16); g.fillRect(px + 16, py - 12, sw * 0.5, 14); g.fillRect(px + sw * 0.55, py - 6, sw * 0.3, 10);
      }
    }
  }
}
function v94Paint0(g, x0, y0, w, h, lod){
  const cv = g.canvas, T = g.getTransform(), m = v94Scratch(cv.width, cv.height), mg = m.getContext('2d'), x1 = x0 + w, y1 = y0 + h, P = V94.pl;
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, m.width, m.height); mg.setTransform(T);
  mg.fillStyle = '#fff'; mg.strokeStyle = '#fff'; mg.lineCap = 'round'; mg.lineJoin = 'round';
  // cầu
  mg.beginPath(); for(const s of V94.cau){ if(Math.max(s.x1, s.x2) + s.hw < x0 || Math.min(s.x1, s.x2) - s.hw > x1 || Math.max(s.y1, s.y2) + s.hw < y0 || Math.min(s.y1, s.y2) - s.hw > y1) continue; mg.lineWidth = s.hw * 2; mg.moveTo(s.x1, s.y1); mg.lineTo(s.x2, s.y2); }
  mg.stroke();
  // khối + quảng trường
  mg.beginPath(); for(const b of V94.khoi){ if(v94Cut(b, x0, y0, x1, y1, 0)) continue; v94RR(mg, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, 24); } mg.fill();
  mg.beginPath(); mg.arc(P.x, P.y, P.r, 0, Math.PI * 2); mg.fill();
  // giữ nền chỉ ở nơi có khối/cầu
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0); g.restore();
  // lớp trời + vách đá vẽ riêng (L), cắt bỏ chỗ có khối/cầu, rồi lót DƯỚI nền (nền cũ có thể còn lỗ chờ gạch v84w nên không được phủ trời lên cả ô)
  const L = v94Scratch(cv.width, cv.height, 1), lg = L.getContext('2d');
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, L.width, L.height); lg.setTransform(T);
  v94Troi(lg, x0, y0, w, h, lod); v94Xa(lg, x0, y0, w, h, lod);
  for(const b of V94.khoi){ if(v94Cut(b, x0, y0, x1, y1, 0)) continue; v94Vach(lg, b, lod); }
  lg.fillStyle = '#6e7690'; lg.fillRect(P.x - P.r, P.y, P.r * 2, V94.CAO);   // gốc đá quảng trường
  for(const f of V94.hook.truoc) try { f(lg, x0, y0, w, h, lod); } catch (e) {}
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'destination-out'; lg.drawImage(m, 0, 0); lg.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.drawImage(L, 0, 0); g.restore();
  for(const f of V94.hook.sau) try { f(g, x0, y0, w, h, lod); } catch (e) {}
}

// ---- móc vào v46 ----
// Nhiều lớp ext khác bọc v46Paint SAU khi game chạy (cây, biển, sân bay…) nên bọc một lần lúc nạp file là không đủ:
// mỗi khung kiểm v46Paint còn là của mình không; nếu bị bọc thêm thì bọc lại ở ngoài cùng và xoá bộ nhớ nền (1 lần).
// Chỉ lớp ngoài cùng cắt nền (V94._d đếm độ sâu) nên không cắt hai lần.
(function(){
  if(!V94.on) return;
  V94._d = 0;
  const bao = inner => { const W = function(g, x0, y0, w, h, lod){
      const d = V94._d++; try { inner(g, x0, y0, w, h, lod); } finally { V94._d--; }
      if(d || !(V94.ready || v94Build())) return;
      const t = performance.now(); try { v94Paint0(g, x0, y0, w, h, lod); } catch (e) { console.warn('v94 paint', e); }
      V94.stat.tile++; V94.stat.ms += performance.now() - t; };
    W.v94 = true; return W; };
  V94.nap = function(){ if(v46Paint.v94) return false; v46Paint = bao(v46Paint); return true; };
  V94.nap();
  const walk0 = v46Walk; v46Walk = function(x, y){ return walk0(x, y) && v94Walk(x, y); };
  const deco0 = v46Deco; v46Deco = function(){ deco0(); v94Build(); if(V94.ready) V46T.deco = V46T.deco.filter(t => v94Walk(t.x, t.y)); };
  const dg0 = v46DrawGround; v46DrawGround = function(VBn){ if(V94.nap()){ V46T.key = ''; V94.stat.nap = (V94.stat.nap || 0) + 1; } return dg0(VBn); };
})();
