// traverse/water.js — LỘI NƯỚC & BƠI (nối với dive.js sẵn có, không viết lại phần bơi/lặn):
// - Nước nông (sâu 0,25 → 0,9 m tới khi bắt đầu bơi): đi chậm dần theo độ sâu (nước cản ∝ độ ngập), chân nhấc cao.
// - Bơi mặt nước: hai tay sải luân phiên + chân đập (tư thế nằm ngang do dive.js); đứng yên: đạp nước, tay quạt nhẹ.
// - Lặn: tay khuỳnh ếch, chân đạp chậm. Lên bờ: bơi vào bến/bờ đá cao ≤ 2,4 m trên mặt nước → tự bám mép trèo lên (ledge.js).
import { CFG } from '../config.js';
import { PHI } from '../layout.js';
import { T as TM, damp } from '../motion.js';
import { apply } from './pose.js';

const W = CFG.island.waterLevel, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createWater(ctx, T) {
  const pl = ctx.player, P = {}; let ph = 0, wSwim = 0, wDive = 0, wWade = 0; const sS = { v: 0 }, sD = { v: 0 }, sW = { v: 0 };
  const S = { depth: 0, wade: false };
  return T.use({
    S,
    pre() {
      const D = ctx.dive, p = pl.pos; if (!D || pl.vehicle) { S.wade = false; return; }
      const g = T.ledge.supAt(p.x, p.z, p.y + 0.5); S.depth = W - g;
      S.wade = !D.swimming && pl.grounded && S.depth > 0.25 && p.y < W;
      if (S.wade) T.speedMul *= lerp(0.85, 1 / PHI, clamp((S.depth - 0.25) / 0.65, 0, 1)) * (T.running ? 0.85 : 1);   // nước cản: sâu tới đùi còn ≈ 0,62 tốc độ
    },
    pose(hero, dt) {
      const D = ctx.dive, swim = !!(D && D.swimming && !D.diving), dive = !!(D && D.diving), sp = pl.speed;
      wSwim = clamp(damp(wSwim, swim ? 1 : 0, sS, TM.quick, dt), 0, 1); wDive = clamp(damp(wDive, dive ? 1 : 0, sD, TM.quick, dt), 0, 1);
      wWade = clamp(damp(wWade, S.wade && sp > 0.5 ? clamp((S.depth - 0.2) * 2, 0, 1) : 0, sW, TM.soft, dt), 0, 1);
      if (T.act) return;
      const k = clamp(sp / 2, 0, 1); ph += dt * (swim ? lerp(2.2, 5.5, k) : dive ? 2.6 : 0);
      if (wSwim > 0.01) {   // sải: tay quay tròn lệch nửa vòng, khuỷu hơi co · đứng yên: đạp nước
        const a = ph % (Math.PI * 2), kick = Math.sin(ph * 2.6) * 0.35;
        P.armL = -lerp(0.5 + 0.4 * Math.sin(ph), a, k); P.armR = -lerp(0.5 - 0.4 * Math.sin(ph), (a + Math.PI) % (Math.PI * 2), k);
        P.armOutL = lerp(0.7 + 0.2 * Math.sin(ph * 1.3), 0.15, k); P.armOutR = lerp(0.7 + 0.2 * Math.cos(ph * 1.3), 0.15, k);
        P.foreL = -0.35; P.foreR = -0.35; P.legL = lerp(-0.4 * Math.sin(ph * 1.2), kick, k); P.legR = lerp(0.4 * Math.sin(ph * 1.2), -kick, k);
        P.shinL = lerp(0.6, 0.2, k); P.shinR = lerp(0.6, 0.2, k); P.spine = 0;
        apply(hero, P, wSwim);
      }
      if (wDive > 0.01) {   // lặn: tay khuỳnh kiểu ếch, chân đạp chậm
        const s = Math.sin(ph); P.armL = P.armR = -2.6 + 0.9 * Math.max(0, s); P.armOutL = P.armOutR = 0.25 + 0.9 * Math.max(0, s); P.foreL = P.foreR = -0.2;
        P.legL = P.legR = -0.5 * Math.max(0, -s); P.shinL = P.shinR = 1.4 * Math.max(0, -s); P.spine = 0;
        apply(hero, P, wDive);
      }
      if (wWade > 0.01) apply(hero, { legL: -0.35, legR: -0.35, shinL: 0.35, shinR: 0.35, armOutL: 0.35, armOutR: 0.35 }, wWade);   // lội: nhấc gối, dang tay giữ thăng bằng
    },
  });
}
