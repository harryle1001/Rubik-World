// tools/walk-drive.mjs — LÁI NHÂN VẬT ĐI THẬT từ A tới B (xác nhận chỗ walk-bot báo đứt là lỗi thật hay lỗi lấy mẫu lưới 1 m).
// Chạy: node tools/walk-drive.mjs '[["tên", x0, z0, x1, z1, giây], …]'  (WAIT=ms chờ khu dựng xong sau dịch chuyển, mặc định 6000)
// In: điểm cuối, còn cách đích bao nhiêu m, vết đi. ok = còn < 1,5 m.
import { boot } from './lib/boot.mjs';
const { browser, page, errors } = await boot();
for (const [n, x0, z0, x1, z1, secs, y0] of JSON.parse(process.argv[2])) {
  await page.evaluate(([x, z, y]) => { const P = __island.player; P.frozen = false; y == null ? P.teleport(x, z) : P.teleport(x, z, y); }, [x0, z0, y0]);
  await page.waitForTimeout(+(process.env.WAIT || 6000));
  const r = await page.evaluate(async ([x1, z1, secs]) => { const c = __island, P = c.player; let t0 = performance.now(), gt = 0, minD = 1e9; const path = [];
    return await new Promise(res => { const tick = () => { const p = P.pos, ux = x1 - p.x, uz = z1 - p.z, L = Math.hypot(ux, uz) || 1, y = P.cam.yaw;
      P.input.x = (Math.cos(y) * ux - Math.sin(y) * uz) / L; P.input.z = (Math.sin(y) * ux + Math.cos(y) * uz) / L; minD = Math.min(minD, L); if (path.length < 60) path.push([+p.x.toFixed(1), +p.z.toFixed(1), +p.y.toFixed(1)]);
      if (L < 1 || performance.now() - t0 > secs * 1000) { P.input.x = P.input.z = 0; res({ end: [p.x.toFixed(1), p.z.toFixed(1), p.y.toFixed(2)], left: L.toFixed(1), path: path.filter((_, i) => i % 6 === 0) }); } else requestAnimationFrame(tick); }; tick(); }); }, [x1, z1, secs]);
  console.log((+r.left < 1.5 ? '✅ ' : '❌ ') + n, JSON.stringify(r));
}
console.log(errors.slice(0, 4)); await browser.close();
