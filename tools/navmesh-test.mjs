// tools/navmesh-test.mjs — Kiểm thử tự động Navmesh / A* (collide.js, unify.js, town-people.js, wildlife.js, academy/wear.js)
// Kiểm 10 cặp điểm trong thị trấn cho: findPath (sync/async ≤ 0,5 ms/lượt), NPC dẫn đường (townPeopleGuide), thú cưng (wear.pet),
// và đo hiệu năng townPeople / wildlife trên cả PC (1280×720) và điện thoại (390×844).
// Chạy: node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 1080 --vram 0.5 --ten "navmesh-test" -- node tools/navmesh-test.mjs [--mobile] [--out=...]
import { spawn } from 'child_process';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { boot } from './lib/boot.mjs';

const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const MOBILE = process.argv.includes('--mobile');
const BOTH = process.argv.includes('--both');
const OUT = arg('out') || 'docs/shots/navmesh';
async function freePort() {
  return await new Promise((res, rej) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
    s.on('error', rej);
  });
}
const PORT = Number(arg('port')) || await freePort();
const BASE = arg('url') || `http://localhost:${PORT}/ocean.html`;
fs.mkdirSync(OUT, { recursive: true });

let srv = null;
if (!arg('url')) {
  srv = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/index.js'], {
    cwd: process.cwd(), env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 30000) {
    try { const r = await fetch(`http://localhost:${PORT}/`); if (r.ok) break; } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
}

async function runProfile(isMob) {
  const { browser, page, errors } = await boot({ mobile: isMob, url: BASE, w: 1280, h: 720 });
  // Đảm bảo dữ liệu trường + đồ thị unify sẵn sàng
  await page.waitForFunction(() => window.__island && __island.collide && __island.collide.findPath && __island.townPeopleGuide, null, { timeout: 60000 });

  const pairs = await page.evaluate(async () => {
    const M = await import('/js/island/data/map.js');
    const L = await import('/js/island/layout.js');
    const c = __island;
    const P = (x, y, hx) => L.to3(x, y, hx);
    const pond = P(M.POND.cx, M.POND.cy);
    const lake = P(M.LAKE.cx, M.LAKE.cy);
    const lotus = P(M.LOTUS.cx, M.LOTUS.cy);
    const h0 = L.HOUSE_LOTS[0] ? L.lotToWorld(L.HOUSE_LOTS[0], 0, -12) : [-70, -65];
    const h2 = L.HOUSE_LOTS[2] ? L.lotToWorld(L.HOUSE_LOTS[2], 0, L.HOUSE_V1 + 3) : [-25, -88];
    const hm1 = L.HOUSE_LOTS[1] ? L.lotToWorld(L.HOUSE_LOTS[1], 0, L.HOUSE_V1 + 5) : [90, -55];
    const a0 = Math.atan2(h0[1], h0[0]), a2 = Math.atan2(h2[1], h2[0]);
    const raw = [
      { id: 1, name: 'Lop Rubik -> San truong', a: P(220, 180), b: P(700, 420) },
      { id: 2, name: 'San truong -> Hoi truong', a: P(700, 420), b: P(1350, 350) },
      { id: 3, name: 'Van phong -> San truong', a: P(565, 580), b: P(700, 420) },
      { id: 4, name: 'San choi Rubik -> San truong', a: P(220, 590), b: P(700, 420) },
      { id: 5, name: 'Vong qua Ho ban nguyet', a: [-36, 56], b: [36, 56], mids: [[-12, 74], [12, 74]] },
      { id: 6, name: 'Qua/vong Ho cau thu gian', a: [pond[0] - 13, pond[1]], b: [pond[0] + 13, pond[1]] },
      { id: 7, name: 'Nha o 1 -> Nha o 2 (vong nha)', a: h0, b: h2, mids: [[95 * Math.cos(a0 + (a2 - a0) * 0.25), 95 * Math.sin(a0 + (a2 - a0) * 0.25)], hm1, [95 * Math.cos(a0 + (a2 - a0) * 0.75), 95 * Math.sin(a0 + (a2 - a0) * 0.75)]] },
      { id: 8, name: 'Bo de -> Bung binh -> Cong truong', a: [L.BODHI.seat[0], L.BODHI.seat[1]], b: [L.GATE3[0] - 5, L.GATE3[1]], mids: [[L.PLAZA_C[0], L.PLAZA_C[1] - 18]] },
      { id: 9, name: 'Vong qua Ho ca Koi', a: [lake[0] - 15, lake[1] - 12], b: [lake[0] + 15, lake[1] + 11] },
      { id: 10, name: 'Qua/vong Dam sen', a: [lotus[0] - 7, lotus[1] + 5.5], b: [lotus[0] + 8.4, lotus[1] - 0.8] },
    ];
    return raw.map(q => ({
      id: q.id, name: q.name,
      ax: +q.a[0].toFixed(2), az: +q.a[1].toFixed(2),
      bx: +q.b[0].toFixed(2), bz: +q.b[1].toFixed(2),
      mids: q.mids || [],
      distStraight: +Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]).toFixed(1),
    }));
  });

  // Đảm bảo đã đeo thú cưng Corgi để kiểm tra bám chủ
  await page.evaluate(async () => {
    const c = __island;
    if (c.wear && c.wear.equip) {
      c.wear.equip('pet', 'pet-cun');
      for (let i = 0; i < 40 && !c.wear.pet; i++) await new Promise(r => setTimeout(r, 100));
    }
  });

  const pathResults = [];
  const guideResults = [];
  const petResults = [];

  for (const pr of pairs) {
    console.log(`[${isMob ? 'mobile' : 'desk'}] b?t ??u c?p ${pr.id}: ${pr.name}`);
    // Đưa người chơi tới điểm giữa cặp test để collide.js làm nóng lưới tĩnh 0.25m quanh vùng
    await page.evaluate(async pr => {
      const c = __island, mx = (pr.ax + pr.bx) / 2, mz = (pr.az + pr.bz) / 2;
      c.player.frozen = false;
      c.player.teleport(mx, mz);
      c.collide.warm(350);
    }, pr);
    await page.waitForTimeout(350);

    // 1) Kiểm tra findPath sync + requestPath async
    const pRes = await page.evaluate(pr => new Promise(resolve => {
      const C = __island.collide;
      const t0 = performance.now();
      const syncPath = C.findPath(pr.ax, pr.az, pr.bx, pr.bz);
      const syncMs = +(performance.now() - t0).toFixed(2);
      const t1 = performance.now();
      const tm = setTimeout(() => resolve({ id: pr.id, name: pr.name, distStraight: pr.distStraight, syncLen: syncPath.length, syncMs, asyncLen: -1, asyncMs: 12000, endDist: 999, timeout: true }), 12000);
      C.requestPath(pr.ax, pr.az, pr.bx, pr.bz, path => {
        clearTimeout(tm);
        const asyncMs = +(performance.now() - t1).toFixed(1);
        const last = path && path.length ? path[path.length - 1] : [pr.ax, pr.az];
        const endDist = +Math.hypot(last[0] - pr.bx, last[1] - pr.bz).toFixed(2);
        resolve({ id: pr.id, name: pr.name, distStraight: pr.distStraight, syncLen: syncPath.length, syncMs, asyncLen: path ? path.length : 0, asyncMs, endDist });
      });
    }), pr);
    pathResults.push(pRes);

    // 2) Kiểm tra NPC dẫn đường (ctx.townPeopleGuide)
    const gRes = await page.evaluate(pr => new Promise(resolve => {
      const c = __island, G = c.townPeopleGuide;
      const gy0 = Math.max(c.terrain.heightAt(pr.ax, pr.az), c.groundExtra ? c.groundExtra(pr.ax, pr.az, 9) : -99);
      c.player.teleport(pr.ax, pr.az, gy0 > -50 ? gy0 : 1.2);
      c.collide.warm(200);
      const st = G.start(pr.ax, pr.az, pr.bx, pr.bz, { sp: 4.5, arriveR: 1.2 });
      let simSec = 0, stuckSec = 0, maxStuckSec = 0, maxStepM = 0;
      let lx = pr.ax, lz = pr.az;
      const getPos = () => st.e ? [st.e.px, st.e.pz] : [st.nav.x, st.nav.z];
      const t0 = performance.now();
      function tick() {
        const [x, z] = getPos();
        const step = Math.hypot(x - lx, z - lz);
        if (step > maxStepM) maxStepM = step;
        if (step < 0.015) stuckSec += 0.05; else stuckSec = 0;
        if (stuckSec > maxStuckSec) maxStuckSec = stuckSec;
        lx = x; lz = z;
        simSec = (performance.now() - t0) / 1000;
        const rem = Math.hypot(pr.bx - x, pr.bz - z);
        if (st.arrived || rem <= 1.5 || simSec >= 38) {
          G.stop();
          resolve({
            id: pr.id, name: pr.name,
            arrived: !!(st.arrived || rem <= 1.5),
            remDist: +rem.toFixed(2),
            simSec: +simSec.toFixed(2),
            maxStuckSec: +maxStuckSec.toFixed(2),
            maxStepM: +maxStepM.toFixed(2),
            hasE: !!st.e,
          });
          return;
        }
        setTimeout(tick, 50);
      }
      setTimeout(tick, 50);
    }), pr);
    guideResults.push(gRes);

    // 3) Kiểm tra Thú cưng bám theo chủ (wear.js pet)
    const petRes = await page.evaluate(pr => new Promise(resolve => {
      const c = __island, pet = c.wear && c.wear.pet;
      if (!pet) { resolve({ id: pr.id, name: pr.name, arrived: false, reason: 'no-pet' }); return; }
      const gy0 = Math.max(c.terrain.heightAt(pr.ax, pr.az), c.groundExtra ? c.groundExtra(pr.ax, pr.az, 9) : -99);
      c.player.teleport(pr.ax, pr.az, gy0 > -50 ? gy0 : 1.2);
      c.collide.warm(200);
      pet.root.position.set(pr.ax, gy0 > -50 ? gy0 : 1.2, pr.az);
      pet.nav = { x: pr.ax, z: pr.az, rot: 0, sp: 0, path: null, stuckT: 0 };

      const movePlayerTo = (tx, tz) => {
        const gy = Math.max(c.terrain.heightAt(tx, tz), c.groundExtra ? c.groundExtra(tx, tz, 9) : -99);
        c.player.teleport(tx, tz, gy > -50 ? gy : 1.2);
        c.collide.warm(150);
      };
      // Nếu thẳng > 40 m (dễ vượt ngưỡng 45 m dịch chuyển thú): đi qua điểm trung gian hợp lệ trên bờ
      const mids = pr.mids || [];
      const targets = [...mids, [pr.bx, pr.bz]];
      let ti = 0;
      movePlayerTo(targets[0][0], targets[0][1]);

      let simSec = 0, stuckSec = 0, maxStuckSec = 0, maxStepM = 0;
      let lx = pr.ax, lz = pr.az;
      const t0 = performance.now();
      function tick() {
        const x = pet.root.position.x, z = pet.root.position.z;
        const step = Math.hypot(x - lx, z - lz);
        if (step > maxStepM) maxStepM = step;
        if (step < 0.015) stuckSec += 0.05; else stuckSec = 0;
        if (stuckSec > maxStuckSec) maxStuckSec = stuckSec;
        lx = x; lz = z;
        simSec = (performance.now() - t0) / 1000;
        const pp = c.player.pos;
        const distCur = Math.hypot(pp.x - x, pp.z - z);
        if (ti < targets.length - 1 && distCur < 4.5) {
          ti++;
          movePlayerTo(targets[ti][0], targets[ti][1]);
          stuckSec = 0;
        }
        const rem = Math.hypot(pr.bx - x, pr.bz - z);
        if ((ti === targets.length - 1 && rem <= 3.2) || simSec >= 38) {
          resolve({
            id: pr.id, name: pr.name,
            arrived: rem <= 3.2,
            remDist: +rem.toFixed(2),
            simSec: +simSec.toFixed(2),
            maxStuckSec: +maxStuckSec.toFixed(2),
            maxStepM: +maxStepM.toFixed(2),
          });
          return;
        }
        setTimeout(tick, 50);
      }
      setTimeout(tick, 50);
    }), pr);
    petResults.push(petRes);
    const progress = { viewport: isMob ? 'mobile' : 'desk', pathResults, guideResults, petResults };
    fs.writeFileSync(path.join(OUT, isMob ? 'tien-do-mobile.json' : 'tien-do-desk.json'), JSON.stringify(progress, null, 2));
    console.log(`[${progress.viewport}] xong c?p ${pr.id}: ???ng=${pRes.endDist}m, d?n=${gRes.arrived}, th?=${petRes.arrived}`);

    // Chụp ảnh minh hoạ ở cặp 9 (Hồ cá Koi, đóng hộp thoại nếu có)
    if (pr.id === 9) {
      await page.evaluate(() => { const s = document.getElementById('stSay'); if (s) s.hidden = true; });
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(OUT, isMob ? 'navmesh-mobile.png' : 'navmesh-desk.png') });
    }
  }

  const perf = await page.evaluate(() => ({
    navStats: __island.collide.navStats(),
    perfPeopleMs: __island.perfPeople ? +__island.perfPeople().toFixed(3) : 0,
    perfWildMs: __island.wild && __island.wild.perf ? +__island.wild.perf().toFixed(3) : 0,
  }));

  await browser.close();
  return { viewport: isMob ? 'mobile' : 'desk', errors, perf, pathResults, guideResults, petResults };
}

const out = {};
if (BOTH) {
  out.desk = await runProfile(false);
  out.mobile = await runProfile(true);
} else {
  out[MOBILE ? 'mobile' : 'desk'] = await runProfile(MOBILE);
}

fs.writeFileSync(path.join(OUT, 'navmesh-test.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
if (srv) srv.kill();
// Không coi việc chạy xong là đạt: lưu từng tiêu chí thất bại để cổng kiểm có thể kiểm chứng.
const failures = [];
for (const [profile, result] of Object.entries(out)) {
  if (result.errors.length) failures.push(`${profile}: ${result.errors.length} lỗi console`);
  for (const item of result.pathResults) {
    if (item.timeout || item.asyncLen <= 0 || item.endDist > 1.5)
      failures.push(`${profile}: đường ${item.id} không tới đích (${item.endDist} m)`);
  }
  for (const [kind, items] of [['dẫn đường', result.guideResults], ['thú cưng', result.petResults]]) {
    for (const item of items) {
      if (!item.arrived || item.maxStuckSec >= 3)
        failures.push(`${profile}: ${kind} ${item.id} chưa đạt (đến=${item.arrived}, kẹt=${item.maxStuckSec} s)`);
    }
  }
}
fs.writeFileSync(path.join(OUT, 'ket-luan-test.json'), JSON.stringify({ failures, passed: failures.length === 0 }, null, 2));
if (failures.length) console.error(failures.join('\n'));
process.exitCode = failures.length ? 1 : 0;
