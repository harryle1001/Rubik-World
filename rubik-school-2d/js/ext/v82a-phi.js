// v82a · Hằng số φ dùng chung (khoảng cách, cỡ chữ, nhịp độ). Dùng: PHI.sp[3], PHI.fs[2], PHI.t[1], PHI.xp(level)
(function(){
  const phi = 1.618033988749895;
  window.PHI = Object.freeze({
    phi, big: 1 / phi, small: 1 - 1 / phi,          // 1.618 · 0.618 · 0.382
    sp: Object.freeze([6, 10, 16, 26, 42, 68, 110]), // khoảng cách px
    fs: Object.freeze([10, 16, 26, 42, 68]),         // cỡ chữ px
    t:  Object.freeze([162, 262, 424, 686, 1110]),   // thời lượng ms
    xp: (lv, base) => Math.round((base || 100) * Math.pow(phi, Math.max(0, lv - 1) * 0.5)), // đường cong XP, mượt hơn nhân φ nguyên
    split: (total) => [total * 0.618034, total * 0.381966]
  });
})();
