// ================= v90b · CHỮ SẮC NÉT TRÊN KHUNG VẼ (lõi, Pip viết) =================
// Canvas 2D luôn khử răng cưa chữ: mỗi nhãn tên sinh ra hàng trăm màu trung gian và nhìn "mượt" lạc khỏi cảnh pixel.
// Khi V90.on: chữ vẽ lên khung chính được dựng một lần ra canvas phụ đúng cỡ điểm ảnh màn hình, bằng phông VT323,
// cắt alpha về 0/255 rồi dán lại (có bộ nhớ đệm). Tắt: ?nov90 hoặc ?nov90b.
const V90B = { on: typeof V90 !== 'undefined' && V90.on && !/[?&]nov90b(&|$)/.test(location.search), MAX: 610, dem: new Map(), san: false, n: 0 };
(function(){
  if(!V90B.on || typeof CanvasRenderingContext2D === 'undefined') return;
  const P = CanvasRenderingContext2D.prototype, fill0 = P.fillText, stroke0 = P.strokeText, do0 = P.measureText;
  V90B.fill0 = fill0;
  try { document.fonts.load('16px VT323').then(() => { V90B.san = document.fonts.check('16px VT323'); V90B.dem.clear(); }).catch(() => {}); } catch(e){}
  const phong = f => { const m = /(\d+(?:\.\d+)?)px/.exec(f); if(!m) return null; return { px: +m[1], dam: /\b(bold|[6-9]00)\b/.test(f) }; };
  function ve(c, kieu, t, x, y, mw){
    if(!V90B.san) return false;
    const mau = kieu ? c.strokeStyle : c.fillStyle; if(typeof mau !== 'string') return false;
    const m = c.getTransform(); if(m.b || m.c || m.a <= 0 || m.a !== m.d) return false;
    const ph = phong(c.font); if(!ph) return false;
    t = String(t); if(!t) return true;
    // v44 đã đổi VT323 sang Nunito cỡ ×0,86 cho dễ đọc; ở đây trả về VT323 đúng cỡ gốc (÷0,86), làm tròn theo điểm ảnh màn hình
    const cao = Math.max(8, Math.round(ph.px * m.a / .86)), lw = kieu ? Math.max(1, Math.round(c.lineWidth * m.a)) : 0;
    const k = cao + '|' + mau + '|' + lw + '|' + (ph.dam ? 1 : 0) + '|' + t;
    let e = V90B.dem.get(k);
    if(!e){
      if(V90B.dem.size >= V90B.MAX) V90B.dem.clear();
      const o = document.createElement('canvas'), g = o.getContext('2d', { willReadFrequently: true });
      g.font = cao + 'px "VT323"'; const w = Math.ceil(do0.call(g, t).width) + lw * 2 + 4, h = Math.ceil(cao * 1.382) + lw * 2;
      o.width = w; o.height = h; g.font = cao + 'px "VT323"'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      const bx = lw + 2, by = Math.round(cao * 1.0) + lw;
      if(kieu){ g.strokeStyle = mau; g.lineWidth = lw; g.lineJoin = 'round'; stroke0.call(g, t, bx, by); }
      else { g.fillStyle = mau; fill0.call(g, t, bx, by); if(ph.dam) fill0.call(g, t, bx + 1, by); }
      const d = g.getImageData(0, 0, w, h), a = d.data; let r = 0, gg = 0, b = 0, n = 0;
      for(let i = 3; i < a.length; i += 4) if(a[i] >= 250){ r += a[i-3]; gg += a[i-2]; b += a[i-1]; n++; }
      if(n){ r = Math.round(r/n); gg = Math.round(gg/n); b = Math.round(b/n); }
      for(let i = 3; i < a.length; i += 4){ if(a[i] >= 128){ a[i] = 255; if(n){ a[i-3] = r; a[i-2] = gg; a[i-1] = b; } } else a[i] = 0; }
      g.putImageData(d, 0, 0);
      e = { o, w: w - lw * 2 - 4, bx, by, cao }; V90B.dem.set(k, e);
    }
    let dx = m.e + x * m.a, dy = m.f + y * m.d;
    const al = c.textAlign, bl = c.textBaseline;
    let co = 1; if(mw > 0 && e.w > mw * m.a) co = mw * m.a / e.w;
    if(al === 'center') dx -= e.w * co / 2; else if(al === 'right' || al === 'end') dx -= e.w * co;
    if(bl === 'middle') dy += e.cao * .3; else if(bl === 'top' || bl === 'hanging') dy += e.cao * .786; else if(bl === 'bottom' || bl === 'ideographic') dy -= e.cao * .236;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if(co < 1){ const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false; c.drawImage(e.o, Math.round(dx - e.bx * co), Math.round(dy) - e.by, Math.max(1, Math.round(e.o.width * co)), e.o.height); c.imageSmoothingEnabled = sm; }
    else c.drawImage(e.o, Math.round(dx) - e.bx, Math.round(dy) - e.by);
    c.setTransform(m); V90B.n++;
    return true;
  }
  P.fillText = function(t, x, y, mw){ if(!ve(this, 0, t, x, y, mw)) return mw === undefined ? fill0.call(this, t, x, y) : fill0.call(this, t, x, y, mw); };
  P.strokeText = function(t, x, y, mw){ if(!ve(this, 1, t, x, y, mw)) return mw === undefined ? stroke0.call(this, t, x, y) : stroke0.call(this, t, x, y, mw); };
})();
