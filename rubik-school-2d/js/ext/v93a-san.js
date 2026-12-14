// v93 · nền tảng tìm vị trí sân; chưa nối vào vòng chơi v78l.
const V93 = {on: !/[?&]nov93(&|$)/.test(location.search), PHI: 1.61803, san: null};
// Trả về vị trí hợp lệ gần điểm gốc nhất trong các điểm lưới được khảo sát.
// Không thay đổi người chơi hoặc thế giới nếu không tìm được đất trống.
function v93TimSan(x, y, cols, rows){
  if(!Number.isFinite(x) || !Number.isFinite(y) || !Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1 || typeof v83fTrong !== 'function') return null;
  const step = 32, radius = Math.ceil(V46L.GRASS / step), originX = Math.round(x / step), originY = Math.round(y / step);
  for(const T of [48, 32]){
    const w = cols*T, h = rows*T; let best = null, dist = Infinity;
    // Duy?t t?ng v?nh quanh ng??i ch?i; d?ng khi m?i v?nh sau ??u xa h?n.
    // V?n t?m ?i?m g?n nh?t, nh?ng tr?nh qu?t c? ??o n?u b?i tr?ng ? g?n.
    for(let ring = 0; ring <= radius; ring++){
      for(let dy = -ring; dy <= ring; dy++) for(let dx = -ring; dx <= ring; dx++){
        if(Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const cx = (originX + dx)*step, cy = (originY + dy)*step;
        const d = (cx - x)**2 + (cy - y)**2;
        if(d >= dist || d > (V46L.GRASS*2)**2) continue;
        if(v83fTrong(cx - V46L.CX, cy - V46L.CY, w, h)){ best = {x:cx - w/2, y:cy - h/2, w, h, T}; dist = d; }
      }
      const ganNhatVanhSau = (ring + 1)*step - Math.max(Math.abs(originX*step - x), Math.abs(originY*step - y));
      if(best && ganNhatVanhSau**2 >= dist) break;
    }
    if(best) return best;
  }
  return null;
}
