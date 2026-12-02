// ================= v78l · MÀN CHƠI 3/3: các kiểu màn — mê cung màu · đẩy khối Rubik · vượt chướng ngại (Sương Xám, đá, cầu sụp) · đố vui · xoay mặt Rubik =================
// Mỗi kiểu: {ctl:'pad'|'quiz'|'none', init(S,cfg,seed), tick(S,dt), draw(S,c,w,h,t), stat(S), dir?, tap?, undo?, key?}. Thắng → v78lStageWin(stats).
// Vẽ: lớp nền tĩnh (tường, sàn, nước, ô màu) vẽ sẵn vào canvas phụ, chỉ vẽ lại khi đổi cỡ hoặc mở cửa; mỗi khung chỉ vẽ vật động.
// ---------- lưới chung ----------
function v78lGridOf(map){ return map.map(r => r.split('')); }
function v78lFind(g, ch){ for(let y = 0; y < g.length; y++) for(let x = 0; x < g[y].length; x++) if(g[y][x] === ch) return [x, y]; return null; }
function v78lGeo(S, w, h){ const T = Math.max(8, Math.min(64, Math.floor(Math.min((w - 8)/S.w, (h - 44)/S.h)))); return {T, ox:Math.floor((w - T*S.w)/2), oy:Math.max(40, Math.floor((h - T*S.h)/2 + 16))}; }
function v78lGridInit(S, cfg){ S.g = v78lGridOf(cfg.map); S.h = S.g.length; S.w = S.g[0].length; const s = v78lFind(S.g, 'S'); S.px = s[0]; S.py = s[1]; S.ax = s[0]; S.ay = s[1]; S.face = 1; S.q = null; S.steps = 0; S.bump = 0; S.ver = 0; }
function v78lGridMove(S, dt){ // trượt mượt tới ô mới (1 ô / 110 ms)
  const sp = dt/.11, dx = S.px - S.ax, dy = S.py - S.ay, L = Math.hypot(dx, dy);
  if(L <= sp){ S.ax = S.px; S.ay = S.py; } else { S.ax += dx/L*sp; S.ay += dy/L*sp; }
  S.bump = Math.max(0, S.bump - dt*4);
  if(S.q && Math.hypot(S.px - S.ax, S.py - S.ay) < .3){ const q = S.q; S.q = null; S.M.step(S, q[0], q[1]); }
}
function v78lGridDir(S, dx, dy){ if(Math.hypot(S.px - S.ax, S.py - S.ay) > .3){ S.q = [dx, dy]; return; } S.M.step(S, dx, dy); }
function v78lGridTap(S, x, y, w, h){ const G = v78lGeo(S, w, h), cx = (x - G.ox)/G.T - .5, cy = (y - G.oy)/G.T - .5, dx = cx - S.px, dy = cy - S.py;
  if(Math.abs(dx) < .5 && Math.abs(dy) < .5) return; if(Math.abs(dx) > Math.abs(dy)) v78lGridDir(S, dx > 0 ? 1 : -1, 0); else v78lGridDir(S, 0, dy > 0 ? 1 : -1); }
// lớp nền tĩnh vẽ một lần
function v78lLayer(S, w, h, G, paint){
  const key = w + 'x' + h + 'x' + V78L.dpr + 'x' + S.ver; if(S.lk === key) return S.layer;
  const cv = S.layer || (S.layer = document.createElement('canvas')); cv.width = Math.round(w*V78L.dpr); cv.height = Math.round(h*V78L.dpr);
  const c = cv.getContext('2d'); c.setTransform(V78L.dpr, 0, 0, V78L.dpr, 0, 0); paint(c, G); S.lk = key; return cv;
}
// ---------- tranh khối ô ----------
function v78lRR(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function v78lFloor(c, x, y, T, gx, gy, P){ c.fillStyle = (gx + gy) & 1 ? P.floor2 : P.floor; c.fillRect(x, y, T, T); }
function v78lWall(c, x, y, T, gx, gy, P, ch){
  c.fillStyle = P.wall; c.fillRect(x, y, T, T); c.fillStyle = P.top; c.fillRect(x + 1, y + 1, T - 2, T*.62);
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 1, y + 1, T - 2, Math.max(1, T*.08));
  const h = v78lHash(gx + ',' + gy) % 7; if(h > 2 || T < 14) return; const cx = x + T/2, cy = y + T*.3, s = T*.13;
  if(ch === 1){ c.fillStyle = '#fff'; c.fillRect(x + 1, y + 1, T - 2, T*.16); c.beginPath(); c.arc(x + T*.3, y + T*.17, T*.08, 0, Math.PI); c.arc(x + T*.68, y + T*.17, T*.1, 0, Math.PI); c.fill(); }
  else if(ch === 2){ c.strokeStyle = '#c98f12'; c.lineWidth = Math.max(1, T*.05); for(let i = -1; i <= 1; i++){ c.beginPath(); c.moveTo(cx + i*s, cy + s*1.6); c.lineTo(cx + i*s*1.4, cy - s); c.stroke(); } c.fillStyle = '#ffd23f'; for(let i = -1; i <= 1; i++){ c.beginPath(); c.ellipse(cx + i*s*1.4, cy - s, s*.4, s*.8, 0, 0, 7); c.fill(); } }
  else if(ch === 3){ c.fillStyle = h ? '#ff8c2a' : '#c95f14'; c.beginPath(); c.ellipse(cx, cy, s*1.3, s*.7, .6, 0, 7); c.fill(); }
  else if(ch === 4){ c.fillStyle = '#ff6b6b'; for(let i = 0; i < 5; i++){ const a = i*1.257; c.beginPath(); c.arc(cx + Math.cos(a)*s*.8, cy + Math.sin(a)*s*.8, s*.6, 0, 7); c.fill(); } c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(cx, cy, s*.5, 0, 7); c.fill(); }
  else if(ch === 5){ c.fillStyle = '#2f9a5c'; c.beginPath(); c.arc(cx - s, cy + s*.3, s, 0, 7); c.arc(cx + s, cy + s*.3, s, 0, 7); c.arc(cx, cy - s*.4, s*1.1, 0, 7); c.fill(); }
  else { c.fillStyle = h ? '#ff8fa3' : '#ffd1dc'; c.beginPath(); c.moveTo(cx, cy + s*1.4); for(let i = 0; i < 3; i++){ const a = -Math.PI/2 + (i - 1)*.6; c.lineTo(cx + Math.cos(a)*s*1.8, cy + Math.sin(a)*s*1.8); c.lineTo(cx, cy + s*.4); } c.fill(); }
}
function v78lWater(c, x, y, T, gx, gy, P){ c.fillStyle = P.water; c.fillRect(x, y, T, T); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = Math.max(1, T*.05);
  const o = (gx*7 + gy*3) % 5/5; c.beginPath(); c.moveTo(x + T*(.15 + o*.2), y + T*.35); c.quadraticCurveTo(x + T*(.3 + o*.2), y + T*.25, x + T*(.45 + o*.2), y + T*.35); c.stroke(); }
function v78lCube(c, x, y, T, col, glow){ // khối Rubik nhỏ 3×3 ô dán
  const p = T*.08, s = T - p*2; c.fillStyle = 'rgba(0,0,0,.18)'; v78lRR(c, x + p, y + p + T*.06, s, s, T*.14); c.fill();
  c.fillStyle = '#1d2030'; v78lRR(c, x + p, y + p, s, s, T*.14); c.fill(); const q = s/3;
  for(let i = 0; i < 3; i++) for(let j = 0; j < 3; j++){ c.fillStyle = col; v78lRR(c, x + p + i*q + q*.1, y + p + j*q + q*.1, q*.8, q*.8, q*.18); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + p + q*.18, y + p + q*.16, q*.45, q*.14);
  if(glow){ c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, T*.07); v78lRR(c, x + p - 1, y + p - 1, s + 2, s + 2, T*.16); c.stroke(); }
}
function v78lKid(c, x, y, T, face, t, moving, alpha){ // nhân vật của người chơi (áo theo màu áo của em)
  let shirt = '#3d7bff', hair = '#2b1d14'; try { if(PROF && PROF.look){ shirt = PROF.look.shirt || shirt; } } catch(e){}
  const b = moving ? Math.abs(Math.sin(t*14))*T*.06 : Math.sin(t*3)*T*.015, cx = x + T/2, by = y + T*.92 - b;
  c.save(); if(alpha != null) c.globalAlpha = alpha;
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(cx, y + T*.92, T*.26, T*.08, 0, 0, 7); c.fill();
  c.fillStyle = '#24356b'; c.fillRect(cx - T*.16, by - T*.22, T*.13, T*.2); c.fillRect(cx + T*.03, by - T*.22, T*.13, T*.2);
  c.fillStyle = shirt; v78lRR(c, cx - T*.22, by - T*.5, T*.44, T*.32, T*.08); c.fill();
  c.fillStyle = '#f2c79b'; c.beginPath(); c.arc(cx, by - T*.64, T*.2, 0, 7); c.fill();
  c.fillStyle = hair; c.beginPath(); c.arc(cx, by - T*.7, T*.2, Math.PI*1.02, Math.PI*1.98); c.fill(); c.fillRect(cx - T*.2 * (face > 0 ? 1 : -.2), by - T*.74, T*.12, T*.08);
  c.fillStyle = '#1d2030'; c.beginPath(); c.arc(cx + face*T*.08, by - T*.63, T*.03, 0, 7); c.fill();
  c.restore();
}
function v78lFogBlob(c, x, y, T, t, i){ // Sương Xám nhỏ trôi
  const r = T*.42, w = Math.sin(t*3 + i)*T*.04; c.save(); c.globalAlpha = .82;
  c.fillStyle = '#9aa0aa'; c.beginPath(); c.arc(x - r*.45, y + w, r*.55, 0, 7); c.arc(x + r*.45, y - w, r*.55, 0, 7); c.arc(x, y - r*.25, r*.62, 0, 7); c.arc(x, y + r*.2, r*.55, 0, 7); c.fill();
  c.globalAlpha = 1; c.fillStyle = '#2d3038'; c.beginPath(); c.arc(x - r*.22, y - r*.08, r*.08, 0, 7); c.arc(x + r*.22, y - r*.08, r*.08, 0, 7); c.fill(); c.restore();
}
function v78lPortal(c, x, y, T, open, t, P){
  const cx = x + T/2, cy = y + T/2;
  if(open){ const g = .5 + .5*Math.sin(t*4); c.fillStyle = `rgba(255,255,255,${.35 + g*.3})`; c.beginPath(); c.arc(cx, cy, T*.5, 0, 7); c.fill(); }
  c.fillStyle = open ? P.main : '#b6bcc8'; v78lRR(c, x + T*.12, y + T*.08, T*.76, T*.84, T*.36); c.fill();
  c.fillStyle = open ? '#fff' : '#8d939e'; v78lRR(c, x + T*.26, y + T*.24, T*.48, T*.62, T*.24); c.fill();
  if(!open){ c.fillStyle = '#5a606c'; c.fillRect(cx - T*.1, cy, T*.2, T*.16); c.strokeStyle = '#5a606c'; c.lineWidth = T*.05; c.beginPath(); c.arc(cx, cy, T*.08, Math.PI, 0); c.stroke(); }
  else { c.fillStyle = P.main; for(let i = 0; i < 3; i++){ const a = t*2 + i*2.09; c.beginPath(); c.arc(cx + Math.cos(a)*T*.14, cy + T*.04 + Math.sin(a)*T*.14, T*.05, 0, 7); c.fill(); } }
}
function v78lShard(c, x, y, T, t, col){ const cx = x + T/2, cy = y + T/2 + Math.sin(t*3 + x)*T*.05, s = T*.26;
  c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(cx, cy, s*1.4, 0, 7); c.fill();
  c.fillStyle = col; c.strokeStyle = col === '#ffffff' ? '#5b7fb0' : '#fff'; c.lineWidth = Math.max(1.5, T*.05); c.beginPath(); c.moveTo(cx, cy - s*1.2); c.lineTo(cx + s, cy); c.lineTo(cx, cy + s*1.2); c.lineTo(cx - s, cy); c.closePath(); c.fill(); c.stroke();
  if(Math.sin(t*5 + y) > .6){ c.fillStyle = '#fff'; c.fillRect(cx + s*.5, cy - s, T*.06, T*.06); } }
function v78lKeyIcon(c, x, y, T, col, t){ const cx = x + T/2, cy = y + T/2 + Math.sin(t*3)*T*.04;
  c.strokeStyle = '#1d2030'; c.lineWidth = Math.max(1.5, T*.05); c.fillStyle = col; c.beginPath(); c.arc(cx - T*.14, cy, T*.15, 0, 7); c.fill(); c.stroke();
  c.fillRect(cx - T*.02, cy - T*.05, T*.32, T*.1); c.strokeRect(cx - T*.02, cy - T*.05, T*.32, T*.1); c.fillRect(cx + T*.18, cy + T*.04, T*.07, T*.12); }
// ---------- MÊ CUNG MÀU ----------
const V78L_KEYC = {y:'Y', r:'R', b:'B', g:'G'};
const V78L_MAZE = {ctl:'pad',
  init(S, cfg){ S.M = this; v78lGridInit(S, cfg); S.need = 0; S.got = 0; S.keys = {}; S.sw = 0; S.g.forEach(r => r.forEach(c => { if(c === '*') S.need++; })); },
  step(S, dx, dy){
    const nx = S.px + dx, ny = S.py + dy, c = (S.g[ny] || [])[nx]; if(dx) S.face = dx;
    if(!c || c === '#' || c === 'D'){ S.bump = 1; v78lSfx('bump'); if(c === 'D') v78lMsg('Cửa đóng rồi. Tìm công tắc ◉ để mở nhé!'); return; }
    if('YRBG'.includes(c)){ const k = c.toLowerCase(); if(!S.keys[k]){ S.bump = 1; v78lSfx('bump'); v78lMsg(`Cần chìa khoá màu ${V78L_COLN[c]}!`); return; } S.g[ny][nx] = '.'; S.ver++; v78lSfx('door'); v78lMsg(`Cửa ${V78L_COLN[c]} đã mở!`); }
    S.px = nx; S.py = ny; S.steps++; v78lSfx('step');
    if(c === '*'){ S.g[ny][nx] = '.'; S.got++; v78lSfx('pick'); v78lMsg(S.got >= S.need ? 'Đủ mảnh màu rồi! Cổng đã mở ✦' : `Mảnh màu ${S.got}/${S.need}`); }
    else if(V78L_KEYC[c]){ S.keys[c] = 1; S.g[ny][nx] = '.'; v78lSfx('key'); v78lMsg(`Có chìa khoá ${V78L_COLN[V78L_KEYC[c]]}!`); }
    else if(c === 'x'){ S.sw ^= 1; S.g.forEach(r => r.forEach((v, i) => { if(v === 'D') r[i] = 'd'; else if(v === 'd') r[i] = 'D'; })); S.ver++; v78lSfx('switch'); v78lMsg('Cạch! Cửa công tắc đã đổi.'); }
    else if(c === 'E'){ if(S.got >= S.need){ S.winT = .262; } else v78lMsg(`Còn ${S.need - S.got} mảnh màu nữa mới mở cổng.`); }
  },
  dir(S, dx, dy){ v78lGridDir(S, dx, dy); }, tap(S, x, y, w, h){ v78lGridTap(S, x, y, w, h); },
  tick(S, dt){ v78lGridMove(S, dt); if(S.winT != null && (S.winT -= dt) <= 0){ S.winT = null; v78lStageWin({steps:S.steps}); } },
  stat(S){ return (S.boss ? '' : '⏱ ' + v78lFmt(V78L.tPlay*1000) + ' · ') + '✦ ' + S.got + '/' + S.need + (Object.keys(S.keys).length ? ' · 🔑' + Object.keys(S.keys).length : ''); },
  draw(S, c, w, h, t){
    const P = v78lPal(), G = v78lGeo(S, w, h), T = G.T;
    c.drawImage(v78lLayer(S, w, h, G, (k, G) => { S.g.forEach((r, y) => r.forEach((ch, x) => { const X = G.ox + x*T, Y = G.oy + y*T;
      if(ch === '#') v78lWall(k, X, Y, T, x, y, P, V78L.ch); else { v78lFloor(k, X, Y, T, x, y, P);
        if('YRBG'.includes(ch)){ k.fillStyle = V78L_COL[ch]; v78lRR(k, X + T*.06, Y + T*.06, T*.88, T*.88, T*.12); k.fill(); k.fillStyle = '#1d2030'; k.beginPath(); k.arc(X + T/2, Y + T*.42, T*.1, 0, 7); k.fill(); k.fillRect(X + T*.45, Y + T*.45, T*.1, T*.22); }
        else if(ch === 'D'){ k.fillStyle = '#6b7280'; k.fillRect(X + T*.06, Y + T*.06, T*.88, T*.88); k.fillStyle = '#9ca3af'; for(let i = 0; i < 3; i++) k.fillRect(X + T*(.18 + i*.26), Y + T*.1, T*.12, T*.8); }
        else if(ch === 'd'){ k.strokeStyle = '#6b7280'; k.setLineDash([T*.12, T*.1]); k.lineWidth = Math.max(1, T*.05); k.strokeRect(X + T*.1, Y + T*.1, T*.8, T*.8); k.setLineDash([]); }
        else if(ch === 'x'){ k.fillStyle = '#3a3f4b'; k.beginPath(); k.arc(X + T/2, Y + T/2, T*.32, 0, 7); k.fill(); k.fillStyle = S.sw ? '#3cb371' : '#e8413c'; k.beginPath(); k.arc(X + T/2, Y + T*.46, T*.22, 0, 7); k.fill(); }
      } })); }), 0, 0, w, h);
    S.g.forEach((r, y) => r.forEach((ch, x) => { const X = G.ox + x*T, Y = G.oy + y*T;
      if(ch === '*') v78lShard(c, X, Y, T, t, P.main === '#f4f2e8' ? '#ffffff' : P.main); else if(V78L_KEYC[ch]) v78lKeyIcon(c, X, Y, T, V78L_COL[V78L_KEYC[ch]], t); else if(ch === 'E') v78lPortal(c, X, Y, T, S.got >= S.need, t, P); }));
    const sh = S.bump*Math.sin(t*60)*T*.06; v78lKid(c, G.ox + S.ax*T + sh, G.oy + S.ay*T, T, S.face, t, Math.hypot(S.px - S.ax, S.py - S.ay) > .02);
  }};
// ---------- ĐẨY KHỐI RUBIK ----------
const V78L_PUSH = {ctl:'pad',
  init(S, cfg){ S.M = this; v78lGridInit(S, cfg); S.boxes = []; S.hist = []; S.g.forEach((r, y) => r.forEach((c, x) => { if('wyorgb'.includes(c)){ S.boxes.push({x, y, c:c.toUpperCase(), ax:x, ay:y}); r[x] = '.'; } })); S.n = S.boxes.length; },
  at(S, x, y){ return S.boxes.find(b => b.x === x && b.y === y); },
  wall(S, x, y){ const c = (S.g[y] || [])[x]; return !c || c === '#'; },
  done(S){ return S.boxes.filter(b => S.g[b.y][b.x] === b.c).length; },
  step(S, dx, dy){
    const nx = S.px + dx, ny = S.py + dy; if(dx) S.face = dx;
    if(this.wall(S, nx, ny)){ S.bump = 1; v78lSfx('bump'); return; }
    const b = this.at(S, nx, ny); let pushed = false;
    if(b){ const bx = nx + dx, by = ny + dy; if(this.wall(S, bx, by) || this.at(S, bx, by)){ S.bump = 1; v78lSfx('bump'); return; } pushed = true; }
    S.hist.push({px:S.px, py:S.py, steps:S.steps, boxes:S.boxes.map(o => ({x:o.x, y:o.y}))}); if(S.hist.length > 300) S.hist.shift();
    if(pushed){ b.x += dx; b.y += dy; v78lSfx(S.g[b.y][b.x] === b.c ? 'pick' : 'push');
      const w = (x, y) => this.wall(S, x, y), stuck = S.g[b.y][b.x] !== b.c && ((w(b.x - 1, b.y) || w(b.x + 1, b.y)) && (w(b.x, b.y - 1) || w(b.x, b.y + 1)));
      if(stuck) v78lMsg('Khối bị kẹt vào góc rồi — bấm ↶ Lùi nhé!', 2600); } else v78lSfx('step');
    S.px = nx; S.py = ny; S.steps++;
    if(this.done(S) === S.n) S.winT = .35;
  },
  undo(S){ const h = S.hist.pop(); if(!h){ v78lMsg('Chưa có bước nào để lùi.'); return; } S.px = h.px; S.py = h.py; S.ax = h.px; S.ay = h.py; S.steps = h.steps; S.q = null; S.winT = null;
    h.boxes.forEach((o, i) => { const b = S.boxes[i]; b.x = o.x; b.y = o.y; b.ax = o.x; b.ay = o.y; }); v78lSfx('turn'); },
  dir(S, dx, dy){ if(S.winT != null) return; v78lGridDir(S, dx, dy); }, tap(S, x, y, w, h){ if(S.winT == null) v78lGridTap(S, x, y, w, h); },
  tick(S, dt){ v78lGridMove(S, dt); const sp = dt/.11; S.boxes.forEach(b => { const dx = b.x - b.ax, dy = b.y - b.ay, L = Math.hypot(dx, dy); if(L <= sp){ b.ax = b.x; b.ay = b.y; } else { b.ax += dx/L*sp; b.ay += dy/L*sp; } });
    if(S.winT != null && (S.winT -= dt) <= 0){ S.winT = null; v78lStageWin({steps:S.steps}); } },
  stat(S){ return '👣 ' + S.steps + ' · ✓ ' + this.done(S) + '/' + S.n; },
  draw(S, c, w, h, t){
    const P = v78lPal(), G = v78lGeo(S, w, h), T = G.T;
    c.drawImage(v78lLayer(S, w, h, G, (k, G) => { S.g.forEach((r, y) => r.forEach((ch, x) => { const X = G.ox + x*T, Y = G.oy + y*T;
      if(ch === '#') v78lWall(k, X, Y, T, x, y, P, V78L.ch); else { v78lFloor(k, X, Y, T, x, y, P);
        if(V78L_COL[ch]){ k.fillStyle = V78L_COL[ch]; k.globalAlpha = .35; k.fillRect(X + T*.08, Y + T*.08, T*.84, T*.84); k.globalAlpha = 1; k.strokeStyle = ch === 'W' ? '#8d95a5' : V78L_COL[ch]; k.lineWidth = Math.max(2, T*.07); k.setLineDash([T*.16, T*.08]); k.strokeRect(X + T*.12, Y + T*.12, T*.76, T*.76); k.setLineDash([]); } } })); }), 0, 0, w, h);
    S.boxes.forEach(b => { const ok = S.g[b.y][b.x] === b.c && b.ax === b.x && b.ay === b.y; v78lCube(c, G.ox + b.ax*T, G.oy + b.ay*T, T, V78L_COL[b.c], ok);
      if(ok){ c.fillStyle = '#fff'; c.font = `900 ${Math.round(T*.34)}px Nunito,sans-serif`; c.textAlign = 'center'; c.fillText('✓', G.ox + b.ax*T + T*.8, G.oy + b.ay*T + T*.3); } });
    const sh = S.bump*Math.sin(t*60)*T*.06; v78lKid(c, G.ox + S.ax*T + sh, G.oy + S.ay*T, T, S.face, t, Math.hypot(S.px - S.ax, S.py - S.ay) > .02);
  }};
// ---------- VƯỢT CHƯỚNG NGẠI (nhìn từ trên xuống) ----------
const V78L_RUN = {ctl:'pad',
  init(S, cfg){ S.M = this; v78lGridInit(S, cfg); S.cp = [S.px, S.py]; S.back = 0; S.inv = 0; S.fogs = []; S.beat = (cfg.beat || 2.6)/Math.sqrt(V78L_D(V78L.ch))*1.3;
    S.sp = (cfg.fog || 1.5)*Math.sqrt(V78L_D(V78L.ch));
    S.g.forEach((r, y) => r.forEach((c, x) => { if(c === 'h' || c === 'v'){ S.fogs.push({x, y, ax:c, d:(x + y) % 2 ? 1 : -1}); r[x] = '.'; } })); },
  bridge(S, x){ const ph = ((S.t + x*.18) % S.beat)/S.beat; return ph < .618 ? (ph > .5 ? 2 : 1) : 0; }, // 1 vững · 2 sắp sụp · 0 chìm
  walk(S, x, y){ const c = (S.g[y] || [])[x]; if(!c || c === '#' || c === '~') return false; if(c === '=') return this.bridge(S, x) > 0; return true; },
  fogBlock(S, x, y){ const c = (S.g[y] || [])[x]; return !c || c === '#' || c === 'C' || c === 'S' || c === 'E'; },
  respawn(S, why){ S.px = S.cp[0]; S.py = S.cp[1]; S.ax = S.px; S.ay = S.py; S.q = null; S.back++; S.inv = 1.2; v78lSfx(why === 'water' ? 'splash' : 'fog');
    v78lMsg(why === 'water' ? 'Ùm! Cầu chìm mất rồi — về cờ điểm lưu nhé.' : 'Sương Xám chạm vào em — về cờ điểm lưu nhé!', 2200); },
  step(S, dx, dy){
    const nx = S.px + dx, ny = S.py + dy, c = (S.g[ny] || [])[nx]; if(dx) S.face = dx;
    if(!this.walk(S, nx, ny)){ S.bump = 1; v78lSfx('bump'); if(c === '=') v78lMsg('Đợi cầu nổi lên rồi hãy bước!'); return; }
    S.px = nx; S.py = ny; S.steps++; v78lSfx('step');
    if(c === 'C' && (S.cp[0] !== nx || S.cp[1] !== ny)){ S.cp = [nx, ny]; v78lSfx('save'); v78lMsg('Đã lưu điểm ⚑'); }
    if(c === 'E') S.winT = .262;
  },
  dir(S, dx, dy){ if(S.winT == null) v78lGridDir(S, dx, dy); }, tap(S, x, y, w, h){ if(S.winT == null) v78lGridTap(S, x, y, w, h); },
  tick(S, dt){
    v78lGridMove(S, dt); S.inv = Math.max(0, S.inv - dt);
    for(const f of S.fogs){ if(f.ax === 'h'){ f.x += f.d*S.sp*dt; const cx = Math.round(f.x); if(this.fogBlock(S, cx + f.d, f.y) && (f.x - cx)*f.d >= 0){ f.x = cx; f.d = -f.d; } }
      else { f.y += f.d*S.sp*dt; const cy = Math.round(f.y); if(this.fogBlock(S, f.x, cy + f.d) && (f.y - cy)*f.d >= 0){ f.y = cy; f.d = -f.d; } }
      if(S.inv <= 0 && S.winT == null && Math.hypot(f.x - S.ax, f.y - S.ay) < .62) this.respawn(S, 'fog'); }
    if(S.inv <= 0 && S.winT == null && S.g[S.py][S.px] === '=' && this.bridge(S, S.px) === 0 && Math.hypot(S.px - S.ax, S.py - S.ay) < .3) this.respawn(S, 'water');
    if(S.winT != null && (S.winT -= dt) <= 0){ S.winT = null; v78lStageWin({steps:S.steps, back:S.back}); }
  },
  stat(S){ return (S.boss ? '' : '⏱ ' + v78lFmt(V78L.tPlay*1000) + ' · ') + '⚑ về điểm lưu: ' + S.back; },
  draw(S, c, w, h, t){
    const P = v78lPal(), G = v78lGeo(S, w, h), T = G.T;
    c.drawImage(v78lLayer(S, w, h, G, (k, G) => { S.g.forEach((r, y) => r.forEach((ch, x) => { const X = G.ox + x*T, Y = G.oy + y*T;
      if(ch === '#') v78lWall(k, X, Y, T, x, y, P, V78L.ch);
      else if(ch === '~' || ch === '=' || ch === 'o'){ v78lWater(k, X, Y, T, x, y, P);
        if(ch === 'o'){ k.fillStyle = '#7c8490'; k.beginPath(); k.ellipse(X + T/2, Y + T*.56, T*.4, T*.32, 0, 0, 7); k.fill(); k.fillStyle = '#a3abb6'; k.beginPath(); k.ellipse(X + T/2, Y + T*.48, T*.36, T*.26, 0, 0, 7); k.fill(); } }
      else { v78lFloor(k, X, Y, T, x, y, P); if(ch === 'C'){ k.fillStyle = 'rgba(255,255,255,.4)'; k.beginPath(); k.ellipse(X + T/2, Y + T*.78, T*.34, T*.14, 0, 0, 7); k.fill(); } } })); }), 0, 0, w, h);
    S.g.forEach((r, y) => r.forEach((ch, x) => { const X = G.ox + x*T, Y = G.oy + y*T;
      if(ch === '='){ const b = this.bridge(S, x); if(b){ const sh = b === 2 ? Math.sin(t*40)*T*.04 : 0; c.globalAlpha = b === 2 ? .7 : 1; c.fillStyle = '#a5672f'; c.fillRect(X + T*.06 + sh, Y + T*.06, T*.88, T*.88);
          c.fillStyle = '#c98a4b'; for(let i = 0; i < 3; i++) c.fillRect(X + T*.1 + sh, Y + T*(.12 + i*.28), T*.8, T*.2); c.globalAlpha = 1; }
        else { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = Math.max(1, T*.05); c.beginPath(); c.arc(X + T/2, Y + T/2, T*(.15 + (t % 1)*.25), 0, 7); c.stroke(); } }
      else if(ch === 'C'){ const on = S.cp[0] === x && S.cp[1] === y; c.fillStyle = '#5b4632'; c.fillRect(X + T*.3, Y + T*.15, T*.07, T*.68);
        c.fillStyle = on ? P.main === '#f4f2e8' ? '#4a90e2' : P.main : '#b6bcc8'; c.beginPath(); c.moveTo(X + T*.37, Y + T*.15); c.lineTo(X + T*.37 + T*.4, Y + T*.27 + Math.sin(t*5)*T*.03); c.lineTo(X + T*.37, Y + T*.42); c.fill(); }
      else if(ch === 'E') v78lPortal(c, X, Y, T, true, t, P); }));
    const blink = S.inv > 0 ? (Math.sin(t*30) > 0 ? .35 : .9) : null;
    v78lKid(c, G.ox + S.ax*T + S.bump*Math.sin(t*60)*T*.06, G.oy + S.ay*T, T, S.face, t, Math.hypot(S.px - S.ax, S.py - S.ay) > .02, blink);
    S.fogs.forEach((f, i) => v78lFogBlob(c, G.ox + (f.x + .5)*T, G.oy + (f.y + .5)*T, T, t, i));
  }};
// ---------- ĐỐ VUI KIẾN THỨC ----------
function v78lMathQ(tier){
  const R = (a, b) => a + Math.floor(Math.random()*(b - a + 1)); let q, a;
  if(tier < 2){ if(Math.random() < .5){ const x = R(3, 40), y = R(2, 30); q = `${x} + ${y} = ?`; a = x + y; } else { const x = R(12, 60), y = R(2, x - 1); q = `${x} − ${y} = ?`; a = x - y; } }
  else { const k = R(0, 2); if(k === 0){ const x = R(3, 9), y = R(4, 9); q = `${x} × ${y} = ?`; a = x*y; } else if(k === 1){ const x = R(3, 9), y = R(3, 9); q = `${x*y} : ${x} = ?`; a = y; } else { const x = R(120, 480), y = R(110, 390); q = `${x} + ${y} = ?`; a = x + y; } }
  const w = new Set(); const d = [1, 2, 10, -1, -2, -10, 3, 5]; v78lShuffle(d); for(const v of d){ if(w.size >= 3) break; if(a + v > 0) w.add(a + v); }
  return [q, String(a)].concat([...w].map(String));
}
const V78L_QUIZ = {ctl:'quiz',
  init(S, cfg){ S.M = this; const tier = cfg.tier || 1, pool = {};
    cfg.subj.forEach(s => { const bank = V78L_Q[s] || V78L_Q.toan; pool[s] = v78lShuffle((tier >= 2 ? bank[2].concat(bank[1].slice(0, 2)) : bank[1]).slice()); if(s === 'toan') for(let i = 0; i < 3; i++) pool[s].push(v78lMathQ(tier)); if(s === 'toan') v78lShuffle(pool[s]); });
    S.qs = []; for(let i = 0; S.qs.length < cfg.n && i < 60; i++){ const s = cfg.subj[i % cfg.subj.length], q = pool[s].shift(); if(q) S.qs.push({s, q}); }
    S.n = S.qs.length; S.i = 0; S.ok = 0; S.lit = []; S.sec = cfg.sec || 15; S.need = Math.ceil(S.n*.382); S.lock = 0; },
  begin(S){ this.show(S); },
  show(S){ const Q = S.qs[S.i]; if(!Q) return; S.left = S.sec; S.lock = 0; const ans = v78lShuffle(Q.q.slice(1).map((t, i) => ({t, ok:i === 0}))); S.ans = ans;
    const c = V78L.dom.ctl; c.hidden = false;
    c.innerHTML = `<div class="v78lQ"><p><span style="opacity:.7">${V78L_SUBJ[Q.s]} · Câu ${S.i + 1}/${S.n}</span><br>${v78lEsc(Q.q[0])}</p><div>${ans.map((a, i) => `<button data-i="${i}">${V78L.touch ? '' : (i + 1) + '. '}${v78lEsc(a.t)}</button>`).join('')}</div></div>`;
    c.querySelectorAll('button').forEach(b => b.onclick = () => this.key(S, +b.dataset.i)); requestAnimationFrame(() => v78lFit()); },
  key(S, i){ if(S.lock || V78L.st !== 'play' || !S.ans || !S.ans[i] && i >= 0) return; const ok = i >= 0 && S.ans[i].ok; S.lock = .9;
    V78L.dom.ctl.querySelectorAll('button').forEach((b, j) => { b.disabled = true; if(S.ans[j].ok) b.classList.add('ok'); else if(j === i) b.classList.add('no'); });
    if(ok){ S.ok++; S.lit.push(S.i); S.pop = 1; v78lSfx('right'); v78lMsg(['Đúng rồi!', 'Giỏi quá!', 'Chính xác!', 'Tuyệt!'][S.i % 4], 900); } else { v78lSfx('wrong'); v78lMsg(i < 0 ? 'Hết giờ! Đáp án đúng màu xanh.' : 'Chưa đúng — đáp án đúng màu xanh nhé.', 1300); S.lock = 1.6; } },
  tick(S, dt){ S.pop = Math.max(0, (S.pop || 0) - dt*2);
    if(S.lock){ S.lock -= dt; if(S.lock <= 0){ S.lock = 0; S.i++; if(S.i >= S.n){ S.ans = null; if(S.ok >= S.need) v78lStageWin({correct:S.ok, n:S.n}); else v78lStageFail(`Em trả lời đúng ${S.ok}/${S.n} câu, cần ít nhất ${S.need} câu.`); } else this.show(S); } return; }
    S.left -= dt; if(S.left <= 0){ S.left = 0; this.key(S, -1); } },
  stat(S){ return '✔ ' + S.ok + '/' + S.n; },
  draw(S, c, w, h, t){
    const P = v78lPal(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P.bg); g.addColorStop(1, P.floor); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = P.floor2; c.beginPath(); c.ellipse(w/2, h*1.1, w*.8, h*.55, 0, 0, 7); c.fill();
    const n = S.n, gap = Math.min(64, (w - 40)/n), s = Math.min(26, gap*.36), T0 = Math.max(36, Math.min(80, h*.32)), y0 = Math.max(76, Math.floor((h - T0 - 60)/2));
    for(let i = 0; i < n; i++){ const x = w/2 + (i - (n - 1)/2)*gap, lit = S.lit.includes(i), cur = i === S.i, by = y0 + Math.sin(t*2 + i)*3;
      if(lit){ c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x, by, s*1.6 + (i === S.lit[S.lit.length - 1] ? S.pop*s : 0), 0, 7); c.fill(); }
      c.fillStyle = lit ? (P.main === '#f4f2e8' ? '#ffffff' : P.main) : '#a7adb8'; c.strokeStyle = cur ? '#1d2030' : 'rgba(255,255,255,.9)'; c.lineWidth = cur ? 3 : 2;
      c.beginPath(); c.moveTo(x, by - s*1.3); c.lineTo(x + s, by); c.lineTo(x, by + s*1.3); c.lineTo(x - s, by); c.closePath(); c.fill(); c.stroke(); }
    const T = T0, gy = Math.min(h - T - 20, y0 + 44);
    v78lKid(c, w*.24 - T/2, gy, T, 1, t, false);
    if(S.boss) v78lShadow(c, w*.76, gy + T*.45, T*.5, V78L.si/(V78L.L.stages.length || 1), t, V78L.ch);
    else { c.fillStyle = P.wall; c.fillRect(w*.76 - T*.06, gy + T*.3, T*.12, T*.62); c.fillStyle = P.top; c.beginPath(); c.arc(w*.76, gy + T*.26, T*.36, 0, 7); c.fill();
      c.fillStyle = P.main === '#f4f2e8' ? '#fff' : P.main; for(let i = 0; i < S.lit.length; i++){ const a = i*2.4; c.beginPath(); c.arc(w*.76 + Math.cos(a)*T*.22, gy + T*.26 + Math.sin(a)*T*.2, T*.07, 0, 7); c.fill(); } }
    if(S.ans && !S.lock){ const k = S.left/S.sec; c.fillStyle = 'rgba(0,0,0,.15)'; v78lRR(c, 16, h - 14, w - 32, 8, 4); c.fill(); c.fillStyle = k > .38 ? '#3cb371' : '#ff8c2a'; v78lRR(c, 16, h - 14, (w - 32)*k, 8, 4); c.fill(); }
  }};
// ---------- XOAY MẶT RUBIK / GHÉP HÌNH MẪU ----------
const V78L_RUBIK = {ctl:'none',
  init(S, cfg, seed){ S.M = this; S.n = cfg.n || 3; S.tgt = cfg.target.map(r => r.split('')); S.cur = S.tgt.map(r => r.slice()); S.moves = 0; S.cx = 0; S.cy = 0; S.anim = null;
    const rnd = v78lRng(v78lHash(seed || 'r')); let last = null, guard = 0;
    for(let k = 0; k < (cfg.scramble || 2) && guard < 200; guard++){ const m = {r:rnd() < .5, i:Math.floor(rnd()*S.n), d:rnd() < .5 ? 1 : -1};
      if(last && last.r === m.r && last.i === m.i && last.d === -m.d) continue; const before = JSON.stringify(S.cur); this.apply(S, m); if(JSON.stringify(S.cur) === before) continue; last = m; k++; }
    if(this.same(S)) this.apply(S, {r:true, i:0, d:1}); S.par = cfg.scramble || 2; },
  apply(S, m){ const n = S.n, a = S.cur; if(m.r){ const row = a[m.i]; if(m.d > 0) row.unshift(row.pop()); else row.push(row.shift()); }
    else { const col = a.map(r => r[m.i]); if(m.d > 0) col.unshift(col.pop()); else col.push(col.shift()); for(let y = 0; y < n; y++) a[y][m.i] = col[y]; } },
  same(S){ return S.cur.every((r, y) => r.every((v, x) => v === S.tgt[y][x])); },
  move(S, m){ if(S.anim || S.winT != null) return; this.apply(S, m); S.anim = {m, k:1}; S.moves++; v78lSfx('turn'); if(this.same(S)) S.winT = .42; },
  geo(S, w, h){ const n = S.n, A = 48, side = w > h*1.25; let T, pv;
    if(side){ T = Math.floor(Math.min((w*.62 - 2*A - 10)/n, (h - 44 - 2*A)/n)); pv = Math.floor(Math.min(T*.5, (w*.38 - 30)/n)); }
    else { pv = Math.floor(Math.min(26, (h*.2)/n)); T = Math.floor(Math.min((w - 2*A - 10)/n, (h - 84 - n*pv - 16 - 2*A)/n)); }
    T = Math.max(24, Math.min(92, T)); const G = n*T, top = 84 + n*pv + 16;
    const gx = side ? Math.floor(w*.38 + (w*.62 - G)/2) : Math.floor((w - G)/2), gy = side ? Math.floor(44 + (h - 44 - G)/2) : Math.floor(top + (h - top - G)/2);
    const px = side ? Math.floor((w*.38 - n*pv)/2) : Math.floor((w - n*pv)/2), py = side ? Math.floor(44 + (h - 44 - n*pv)/2 + 10) : 84;
    return {T, A, gx, gy, pv, px, py}; },
  tap(S, x, y, w, h){ const g = this.geo(S, w, h), n = S.n, G = n*g.T;
    for(let i = 0; i < n; i++){ const ry = g.gy + i*g.T, cx = g.gx + i*g.T;
      if(y >= ry && y < ry + g.T){ if(x >= g.gx - g.A && x < g.gx){ this.move(S, {r:true, i, d:-1}); return; } if(x >= g.gx + G && x < g.gx + G + g.A){ this.move(S, {r:true, i, d:1}); return; } }
      if(x >= cx && x < cx + g.T){ if(y >= g.gy - g.A && y < g.gy){ this.move(S, {r:false, i, d:-1}); return; } if(y >= g.gy + G && y < g.gy + G + g.A){ this.move(S, {r:false, i, d:1}); return; } } }
    if(x >= g.gx && x < g.gx + G && y >= g.gy && y < g.gy + G){ S.cx = Math.floor((x - g.gx)/g.T); S.cy = Math.floor((y - g.gy)/g.T); v78lMsg('Chạm mũi tên ở mép để xoay hàng / cột.'); } },
  dir(S, dx, dy, shift){ if(shift){ if(dx) this.move(S, {r:true, i:S.cy, d:dx}); else this.move(S, {r:false, i:S.cx, d:dy}); } else { S.cx = (S.cx + dx + S.n) % S.n; S.cy = (S.cy + dy + S.n) % S.n; } },
  tick(S, dt){ if(S.anim){ S.anim.k -= dt/.162; if(S.anim.k <= 0) S.anim = null; } if(S.winT != null && !S.anim && (S.winT -= dt) <= 0){ S.winT = null; v78lStageWin({moves:S.moves}); } },
  stat(S){ return '↻ ' + S.moves + ' lượt' + (S.boss ? '' : ' · ít nhất ' + S.par); },
  draw(S, c, w, h, t){
    const P = v78lPal(), g = this.geo(S, w, h), n = S.n, G = n*g.T, T = g.T;
    c.fillStyle = 'rgba(255,255,255,.55)'; v78lRR(c, g.px - 10, g.py - 30, n*g.pv + 20, n*g.pv + 40, 16); c.fill();
    c.fillStyle = P.ink; c.font = '800 16px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText('Hình mẫu', g.px + n*g.pv/2, g.py - 10);
    S.tgt.forEach((r, y) => r.forEach((v, x) => { c.fillStyle = V78L_COL[v]; c.fillRect(g.px + x*g.pv + 1, g.py + y*g.pv + 1, g.pv - 2, g.pv - 2); }));
    c.fillStyle = '#1d2030'; v78lRR(c, g.gx - 8, g.gy - 8, G + 16, G + 16, 16); c.fill();
    const a = S.anim, off = a ? a.k*a.m.d*T : 0;
    const cell = (v, X, Y) => { c.fillStyle = V78L_COL[v]; v78lRR(c, X + T*.06, Y + T*.06, T*.88, T*.88, T*.16); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(X + T*.18, Y + T*.14, T*.3, T*.08); };
    c.save(); c.beginPath(); c.rect(g.gx, g.gy, G, G); c.clip();
    for(let y = 0; y < n; y++) for(let x = 0; x < n; x++){ let X = g.gx + x*T, Y = g.gy + y*T;
      if(a && a.m.r && a.m.i === y){ X -= off; } else if(a && !a.m.r && a.m.i === x){ Y -= off; } cell(S.cur[y][x], X, Y);
      if(a && a.m.r && a.m.i === y){ if(a.m.d > 0 && x === 0) cell(S.cur[y][x], X + G, Y); if(a.m.d < 0 && x === n - 1) cell(S.cur[y][x], X - G, Y); }
      if(a && !a.m.r && a.m.i === x){ if(a.m.d > 0 && y === 0) cell(S.cur[y][x], X, Y + G); if(a.m.d < 0 && y === n - 1) cell(S.cur[y][x], X, Y - G); } }
    c.restore();
    if(!V78L.touch){ c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(g.gx + S.cx*T + 2, g.gy + S.cy*T + 2, T - 4, T - 4); }
    // mũi tên ở mép (vùng chạm ≥ 48px)
    c.fillStyle = P.ink; c.globalAlpha = .82; const tri = (x, y, dx, dy) => { const s = Math.min(14, T*.3); c.beginPath(); c.moveTo(x + dx*s, y + dy*s); c.lineTo(x - dy*s*.8 - dx*s*.6, y + dx*s*.8 - dy*s*.6); c.lineTo(x + dy*s*.8 - dx*s*.6, y - dx*s*.8 - dy*s*.6); c.closePath(); c.fill(); };
    for(let i = 0; i < n; i++){ const m = g.gy + i*T + T/2, k = g.gx + i*T + T/2; tri(g.gx - g.A/2 - 4, m, -1, 0); tri(g.gx + G + g.A/2 + 4, m, 1, 0); tri(k, g.gy - g.A/2 - 4, 0, -1); tri(k, g.gy + G + g.A/2 + 4, 0, 1); }
    c.globalAlpha = 1;
    if(S.winT != null){ c.fillStyle = `rgba(255,255,255,${.4 + .3*Math.sin(t*12)})`; v78lRR(c, g.gx - 8, g.gy - 8, G + 16, G + 16, 16); c.fill(); }
  }};
const V78L_MODES = {maze:V78L_MAZE, push:V78L_PUSH, run:V78L_RUN, quiz:V78L_QUIZ, rubik:V78L_RUBIK};
