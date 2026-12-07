// autoq.js — Bộ chọn chất lượng tự động (thuần logic, không đụng three → tools/quality-sim.mjs chạy thử được trên Node).
// Trạng thái = mức (0..3) + bậc độ phân giải động k: pixelRatio = prl[mức] × φ^(−k/8), k = 0..8 (1 → 1/φ).
// feed(fps, t) gọi mỗi 0,5 s với FPS trung vị (1 khung khựng do biên dịch shader/nạp model không làm hạ). Vùng trễ [low, high):
//  · hạ: 2 lần đo liên tiếp (1 s) < low → giảm độ phân giải một bậc; chạm đáy → hạ mức (giữ gần đúng pixelRatio, mức mới rẻ hơn);
//    < low/φ² (≈ 19 FPS) → hạ mức ngay.
//  · tăng: ≥ high liên tục upWait giây → tăng độ phân giải / lên mức. Vừa tăng mà < 5 s sau đã phải hạ → upWait ×2 (tối đa 89 s,
//    Fibonacci) → không dao động lên xuống; ổn định 34 s thì upWait về lại 3 s. Không lên lại từ mức 3 (bật bóng đổ = biên dịch lại mọi shader).
//  · 30 fps đều (cap30, điện thoại): đã hạ tới mức 2 + độ phân giải đáy mà vẫn < low → khoá nhịp 30 khung/s (ocean.js bỏ khung theo thời gian)
//    thay vì xuống mức 3 (tắt bóng): 30 đều mắt thấy mượt hơn 35–50 giật cục. Khi khoá: ngưỡng 28,5 / 29,5 khung/s (hụt nhịp là hạ, giữ đủ thì thử tăng);
//    vẫn hụt ở đáy → mức 3. Bỏ khoá khi đổi chế độ (☀️).
//  · chế độ: 'auto' (mức 0–3) · 'fast' ⚡ Mượt (mức 2–3) · 'pretty' ✨ Đẹp (khoá mức 0, đủ độ phân giải). Trả true khi có thay đổi.
export const SK = Array.from({ length: 9 }, (_, k) => 1.618 ** (-k / 8));

// step: số bậc độ phân giải hạ mỗi lần (điện thoại 2 → chạm đáy nhanh hơn) · crit: FPS < low/crit → hạ DPR nhanh (chỉ hạ mức chất lượng khi DPR đã đáy)
export function createAutoQ({ low = 50, high = 57, prl, step = 1, crit: CK = 2.618, cap = false, badReq = 2 }) {
  const q = { level: 0, k: 0, mode: 'auto', cap30: false, autoCap: false, saver: false };
  let bad = 0, upT = 0, upWait = 3, lastUp = -1e9, stableT = 0, settle = 0;
  const pr = () => prl[q.level] * SK[q.k];
  const keepPR = L => { const want = pr() / prl[L]; let k = 0; for (let i = 0; i < SK.length; i++) if (Math.abs(SK[i] - want) < Math.abs(SK[k] - want)) k = i; return k; };
  const setLevel = L => { q.k = keepPR(L); q.level = L; };
  function feed(fps, t) {
    if (q.mode === 'pretty') return false;
    if (settle > 0) { settle--; return false; }   // lần đo ngay sau khi đổi: còn lẫn khung khựng do cấp phát lại
    const lo = q.cap30 ? 28.5 : low, hi = q.cap30 ? 29.5 : high;   // khoá 30: đo được tối đa 30 → hạ ngay khi hụt nhịp (< 28,5), chỉ tăng khi giữ đủ 30 (thử, hụt thì chờ lâu gấp đôi)
    if (fps < lo) {
      upT = 0; stableT = 0; const crit = fps < lo / CK;
      if (++bad < (crit ? 1 : badReq)) return false; bad = 0;
      if (t - lastUp < 5) upWait = Math.min(89, upWait * 2);
      const to3 = cap && !q.cap30 && q.level >= 2;   // sắp xuống mức 3 (tắt bóng) → khoá 30 đều trước, trả lại độ phân giải
      // Chỉ hạ mức chất lượng (hoặc khoá 30 tự động) khi bậc độ phân giải động k đã chạm đáy (×0,618)
      if (q.k < SK.length - 1) q.k = Math.min(SK.length - 1, q.k + (crit ? step * 2 : step));
      else if (to3) { q.autoCap = true; q.cap30 = true; q.k = 0; }
      else if (q.level < 3) setLevel(q.level + 1);
      else return false;
      settle = 1; return true;
    }
    bad = 0; if ((stableT += 0.5) > 34) upWait = q.autoCap ? Math.min(upWait, 21) : 3;
    if (fps < hi) { upT = 0; return false; }   // vùng trễ: giữ nguyên
    if ((upT += 0.5) < upWait) return false; upT = 0;
    if (q.k > 0) q.k--;
    else if (q.level > (q.mode === 'fast' ? 2 : q.saver ? 1 : 0) && q.level < 3) setLevel(q.level - 1);
    else return false;
    lastUp = t; settle = 1; return true;
  }
  function setMode(m, start = 1) {
    const prev = q.mode; q.mode = m; bad = upT = 0; upWait = 3; q.autoCap = false; q.cap30 = q.saver;
    if (m === 'pretty') { q.level = 0; q.k = 0; } else if (m === 'fast') { q.level = Math.max(2, q.level); q.k = 0; }
    else if (prev !== 'auto' && q.level !== 3) { q.level = start; q.k = 0; }   // rời Mượt/Đẹp: thử lại mức khởi đầu, chậm thì tự hạ
  }
  function setSaver(on) {
    q.saver = !!on; q.cap30 = q.saver || q.autoCap; bad = upT = 0; settle = 0;
  }
  return { q, feed, setMode, setSaver, pr, get upWait() { return upWait; } };
}
