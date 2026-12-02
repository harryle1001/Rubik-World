// tools/quality-cap30-sim.mjs — Mô phỏng autoq.js với khoá 30 fps đều (điện thoại yếu, gpuK = độ yếu GPU). Chạy: node tools/quality-cap30-sim.mjs
import { createAutoQ, SK } from '../client/js/island/autoq.js';
const PRL = [1.5, 1.15, 1.0, 0.85], SH = [4, 4, 2, 0], CPX = [40, 40, 30, 28];
for (const gpuK of [1, 2.2, 3.5, 6]) {
  const aq = createAutoQ({ low: 50, high: 57, prl: PRL, step: 2, crit: 1.618, cap: true }); aq.q.level = 1; let t = 0, acc = [], log = [], frames = 0, slow = 0;
  while (t < 180) { const pr = aq.pr(), mpx = 390 * 844 * pr * pr / 1e6; let ms = Math.max(9, (SH[aq.q.level] + mpx * CPX[aq.q.level]) * gpuK) * (1 + (Math.random() - .5) * .12);
    if (aq.q.cap30) ms = Math.max(ms, 33.3); else ms = Math.max(ms, 16.7); t += ms / 1000; acc.push(ms); frames++; if (ms > 34.5) slow++;
    if (acc.reduce((a, b) => a + b, 0) >= 500) { acc.sort((a, b) => a - b); const f = 1000 / acc[acc.length >> 1]; acc = []; if (aq.feed(f, t)) log.push(`${t.toFixed(0)}s L${aq.q.level}k${aq.q.k}${aq.q.cap30 ? ' cap30' : ''}`); } }
  const fps = frames / t; console.log("gpuK", gpuK, "fps", fps.toFixed(1), 'cuối:', `L${aq.q.level} k${aq.q.k} cap30=${aq.q.cap30}`, 'khung >34ms:', (slow / frames * 100).toFixed(0) + '%', '|', log.slice(-4).join(', '));
}
