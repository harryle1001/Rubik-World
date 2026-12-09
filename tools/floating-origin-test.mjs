// tools/floating-origin-test.mjs — Kiểm thử tự động Floating Origin tại ±5000 m (PC + Mobile)
// Chạy qua gpu-chay.mjs:
//   node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 1080 --vram 1 --ten "r3-float-test" -- node tools/floating-origin-test.mjs [--mobile] [--out=dir]
import { createRequire } from 'module';
import { spawn } from 'child_process';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { launchArgs } from './lib/launch-args.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('E:/CLAUDE CODE/node_modules/playwright');

const freePort = () => new Promise((res, rej) => {
  const s = net.createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
  s.on('error', rej);
});

const arg = k => {
  const prefix = '--' + k + '=';
  const value = process.argv.find(a => a.startsWith(prefix));
  return value === undefined ? undefined : value.slice(prefix.length);
};
const MOBILE = process.argv.includes('--mobile');
const PORT = +(arg('port') || await freePort());
const OUT = arg('out') || '';
const URL = arg('url') || `http://localhost:${PORT}/?test=1`;

async function waitServer(url, proc, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (proc && proc.exitCode != null) throw new Error('Server exited early with code ' + proc.exitCode);
    try { const r = await fetch(url); if (r.ok) return; } catch {}
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error('Server timeout: ' + url);
}

let srv = null;
if (!arg('url')) {
  srv = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/index.js'], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await waitServer(`http://localhost:${PORT}/`, srv);
}

const fails = [], errors = [];
const browser = await chromium.launch({ args: launchArgs() });
const page = await browser.newPage(
  MOBILE
    ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }
    : { viewport: { width: 1280, height: 720 } }
);
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));

try {
  await page.goto(URL);
  await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 180000 });
  await page.evaluate(() => { const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (g) g.click(); });
  await page.waitForFunction(() => !__island.player.frozen, null, { timeout: 30000 }).catch(() => {});
  // Ngăn cốt truyện tự mở cắt cảnh Chương 1 sau 3 s đứng yên (làm freeCam = true)
  await page.evaluate(() => {
    const c = __island;
    if (c.story && c.story.state && !c.story.state().started) c.story.jump(0, 0);
    for (let i = 0; i < 5; i++) {
      const b = document.querySelector('#stSay [data-s], #stSay .nx');
      if (!b) break;
      b.click();
    }
  });
  await page.waitForFunction(() => !__island.player.frozen && !__island.freeCam, null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(400);

  // 1. Kiểm tra trạng thái gốc tại spawn
  const init = await page.evaluate(() => {
    const c = __island;
    return {
      origin: c.origin.toArray(),
      scenePos: c.scene.position.toArray(),
      pos: c.player.pos.toArray(),
      hasWaterOrigin: !!c.terrain.waterMat.uniforms.uOrigin,
    };
  });
  console.log('1. Init:', JSON.stringify(init));
  if (init.origin.some(v => v !== 0) || init.scenePos.some(v => v !== 0)) fails.push('Initial origin/scenePos not zero');
  if (!init.hasWaterOrigin) fails.push('ocean-water missing uOrigin uniform');

  // 2. Ngưỡng 610 m + bội số 233 m + hysteresis + đi bộ qua ngưỡng 610 m không xoá lưới va chạm
  const thresh = await page.evaluate(async () => {
    const c = __island;
    const THREE = await import('/lib/three/build/three.module.js');
    c.player.teleport(620, 0, 5);
    const after620 = { origin: c.origin.toArray(), scenePos: c.scene.position.toArray(), render: c.worldToRender(c.player.pos).toArray() };
    c.player.pos.x = 600;
    c.updateOrigin();
    const afterBack600 = { origin: c.origin.toArray() };

    // Quay về (0, 0) rồi kiểm tra đi bộ qua ngưỡng 610 m (không gọi teleport / không gọi tay onOriginShift)
    c.player.teleport(0, 0, 2.0);
    const grpW = new THREE.Group();
    grpW.name = 'fo-walk-wall';
    grpW.position.set(616, 0, 0);
    const wGeo = new THREE.BoxGeometry(2, 4, 6, 2, 4, 2);
    const wMat = new THREE.MeshToonMaterial({ color: '#d96b43' });
    const wallW = new THREE.Mesh(wGeo, wMat);
    wallW.position.set(0, 3.5, 0);
    grpW.add(wallW);
    c.scene.add(grpW);

    const prevExtraW = c.groundExtra;
    c.groundExtra = (x, z, y) => {
      const h = prevExtraW ? prevExtraW(x, z, y) : -99;
      return Math.abs(x - 610) <= 14 && Math.abs(z) <= 10 ? Math.max(h, 2.0) : h;
    };
    c.player.teleport(606, 0, 2.0);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    c.collide.warm(200);
    const chunksBeforeWalk = c.collide.stats().chunks;
    const blockedBeforeWalk = c.collide.blocked(615.05, 0, 2.1);

    // Đi bộ từng bước qua 610 m bằng chính updateOrigin(false)
    const tShift0 = performance.now();
    c.player.pos.x = 611.5;
    const shifted = c.updateOrigin(false);
    c.collide.update();
    const shiftMs = +(performance.now() - tShift0).toFixed(2);
    const chunksAfterWalk = c.collide.stats().chunks;
    const blockedAfterWalkImmediate = c.collide.blocked(615.05, 0, 2.1);
    const originAfterWalk = c.origin.toArray();

    c.scene.remove(grpW);
    wGeo.dispose(); wMat.dispose();
    c.groundExtra = prevExtraW;
    c.player.teleport(0, 0, 2.0);
    return { after620, afterBack600, shifted, shiftMs, originAfterWalk, chunksBeforeWalk, chunksAfterWalk, blockedBeforeWalk, blockedAfterWalkImmediate };
  });
  console.log('2. Threshold/Hysteresis/Walk:', JSON.stringify(thresh));
  if (thresh.after620.origin[0] !== 699 || thresh.after620.origin[2] !== 0) fails.push('Threshold 620 m did not snap to 699');
  if (thresh.after620.scenePos[0] !== -699) fails.push('scene.position not -origin');
  if (Math.abs(thresh.after620.render[0] - (-79)) > 1e-6) fails.push('worldToRender mismatch');
  if (thresh.afterBack600.origin[0] !== 699) fails.push('Hysteresis failed when stepping back to 600 m');
  if (!thresh.shifted || thresh.originAfterWalk[0] !== 699) fails.push('Walking across 610 m did not trigger automatic origin shift');
  if (!thresh.blockedBeforeWalk || !thresh.blockedAfterWalkImmediate) fails.push('Collision lost immediately after walking across 610 m threshold');
  if (thresh.chunksAfterWalk < Math.max(1, thresh.chunksBeforeWalk - 2)) fails.push(`Collide chunks wiped on walk shift (${thresh.chunksBeforeWalk} -> ${thresh.chunksAfterWalk})`);
  if (thresh.shiftMs > 25) fails.push(`Walk origin shift stalled collide (${thresh.shiftMs} ms > 25 ms)`);

  // 3. Kiểm tra 4 góc (±5000, ±5000): render coords, shaders, moving-camera projection stability & va chạm (KHÔNG gọi tay onOriginShift)
  const corners = [[5000, 5000], [-5000, 5000], [5000, -5000], [-5000, -5000]];
  for (const [tx, tz] of corners) {
    const res = await page.evaluate(async ([tx, tz]) => {
      const c = __island;
      const THREE = await import('/lib/three/build/three.module.js');
      // Tạo sàn + tường thử tại (tx, tz) và (tx, tz + 4) trong thế giới
      const grp = new THREE.Group();
      grp.name = 'fo-test-rig';
      grp.position.set(tx, 0, tz);
      const floorGeo = new THREE.BoxGeometry(20, 1, 20);
      const floorMat = new THREE.MeshToonMaterial({ color: '#7fbf5e' });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.position.set(0, 1.5, 0);
      const wallGeo = new THREE.BoxGeometry(4, 4, 2, 4, 4, 2);
      const wallMat = new THREE.MeshToonMaterial({ color: '#d96b43' });
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(0, 3.5, 4);
      grp.add(floor, wall);
      c.scene.add(grp);

      const prevExtra = c.groundExtra;
      c.groundExtra = (x, z, y) => {
        const h = prevExtra ? prevExtra(x, z, y) : -99;
        if (Math.abs(x - tx) <= 10 && Math.abs(z - tz) <= 10) return Math.max(h, 2.0);
        return h;
      };

      c.player.teleport(tx, tz, 2.0);
      c.player.cam.yaw = 0; c.player.cam.pitch = 0.25; c.player.snapCamera();

      // Cho camera di chuyển chậm qua 24 khung và đo sai số chiếu đỉnh so với chân trị Float64
      const projErrors = [];
      const cornerLocal = new THREE.Vector3(2, 6, 5);
      const worldPt = new THREE.Vector3(tx + cornerLocal.x, cornerLocal.y, tz + cornerLocal.z);
      await new Promise(resolve => {
        let f = 0;
        function tick() {
          f++;
          if (f >= 12) {
            c.player.pos.x = tx + (f - 12) * 0.04;
            c.player.cam.yaw = (f - 12) * 0.008;
            c.player.snapCamera();
            c.camera.updateMatrixWorld();
            grp.updateMatrixWorld(true);
            const pRender = cornerLocal.clone().applyMatrix4(grp.matrixWorld).project(c.camera);
            // Chân trị Float64: vị trí camera thế giới & điểm thế giới (cùng phép chiếu)
            const camW = c.camWorld(new THREE.Vector3());
            const dx = worldPt.x - camW.x, dy = worldPt.y - camW.y, dz = worldPt.z - camW.z;
            const viewPt = new THREE.Vector3(dx, dy, dz).applyQuaternion(c.camera.quaternion.clone().invert());
            const ndcTruth = viewPt.applyMatrix4(c.camera.projectionMatrix);
            projErrors.push(Math.hypot(pRender.x - ndcTruth.x, pRender.y - ndcTruth.y));
          }
          if (f >= 36) return resolve();
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
      c.player.pos.set(tx, 2.0, tz);
      c.player.cam.yaw = 0; c.player.snapCamera();

      const maxProjErr = Math.max(...projErrors);

      // Kiểm tra va chạm tại mặt trước tường (tx, tz + 3.05) — đi thẳng về phía +Z (z từ tz → tz + 4)
      const blockedWall = c.collide.blocked(tx, tz + 3.05, 2.1);
      const blockedEmpty = c.collide.blocked(tx - 6, tz - 6, 2.1);
      let rz = tz;
      for (let k = 0; k < 40; k++) {
        const r = c.collide.resolve(tx, rz, tx, rz + 0.2, 2.0, 0.35, (x, z, y) => c.groundExtra(x, z, y));
        rz = r.z;
      }

      const out = {
        tx, tz,
        pos: c.player.pos.toArray(),
        origin: c.origin.toArray(),
        renderPos: c.worldToRender(c.player.pos).toArray(),
        camPos: c.camera.position.toArray(),
        grpWorldPos: grp.getWorldPosition(new THREE.Vector3()).toArray(),
        waterOrigin: c.terrain.waterMat.uniforms.uOrigin.value.toArray(),
        maxProjErr,
        blockedWall,
        blockedEmpty,
        walkStopZ: rz,
        rescued: c.player.rescued || 0,
      };

      c.scene.remove(grp);
      floorGeo.dispose(); floorMat.dispose(); wallGeo.dispose(); wallMat.dispose();
      c.groundExtra = prevExtra;
      return out;
    }, [tx, tz]);

    console.log(`3. Corner (${tx},${tz}):`, JSON.stringify(res));
    if (Math.hypot(res.pos[0] - tx, res.pos[2] - tz) > 1) fails.push(`(${tx},${tz}): player snapped away to ${res.pos}`);
    if (Math.hypot(res.renderPos[0], res.renderPos[2]) > 610) fails.push(`(${tx},${tz}): renderPos > 610 m`);
    if (Math.hypot(res.camPos[0], res.camPos[2]) > 610) fails.push(`(${tx},${tz}): camPos > 610 m`);
    if (res.origin[0] % 233 !== 0 || res.origin[2] % 233 !== 0) fails.push(`(${tx},${tz}): origin not multiple of 233`);
    if (Math.hypot(res.grpWorldPos[0] - res.renderPos[0], res.grpWorldPos[2] - res.renderPos[2]) > 0.1) fails.push(`(${tx},${tz}): grpWorldPos != renderPos`);
    if (res.maxProjErr > 1e-4) fails.push(`(${tx},${tz}): moving-camera projection error too high (${res.maxProjErr})`);
    if (!res.blockedWall) fails.push(`(${tx},${tz}): collide.blocked did not detect wall`);
    if (res.blockedEmpty) fails.push(`(${tx},${tz}): collide.blocked false positive`);
    if (res.walkStopZ > tz + 3.05) fails.push(`(${tx},${tz}): walked through wall (stopZ=${res.walkStopZ} > ${tz + 3.05})`);
  }

  // 3b. Đối chứng TẮT FO (?nofo=1) vs BẬT FO tại (5000, 5000) khi camera di chuyển chậm + ép mediump (IEEE 754 binary16 + WebGL mediump shader)
  async function measureMovingMediump(pTarget, foOn) {
    return pTarget.evaluate(async (foOn) => {
      const c = __island;
      const THREE = await import('/lib/three/build/three.module.js');
      // Lượng tử hoá float16 (chuẩn IEEE 754 mediump trên GPU điện thoại: 10 bit mantissa)
      const f16 = v => {
        if (v === 0 || !Number.isFinite(v)) return v;
        const s = v < 0 ? -1 : 1, a = Math.abs(v);
        const e = Math.floor(Math.log2(a));
        const step = Math.pow(2, e - 10);
        return s * Math.round(a / step) * step;
      };
      const tx = 5000, tz = 5000;
      c.player.teleport(tx, tz, 2.0);
      c.player.cam.yaw = 0; c.player.cam.pitch = 0.2; c.player.snapCamera();

      // Render shader mediump thật trên WebGLRenderTarget khi camera di chuyển chậm 24 khung
      const rt = new THREE.WebGLRenderTarget(64, 64);
      const testScene = new THREE.Scene();
      const testCam = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
      const mat = new THREE.ShaderMaterial({
        precision: 'mediump',
        uniforms: { uOrigin: c.originU.uOrigin },
        vertexShader: `
          uniform highp vec3 uOrigin;
          varying highp vec3 vWp;
          varying mediump vec3 vWpMed;
          void main() {
            vec4 w = modelMatrix * vec4(position, 1.0);
            vWp = w.xyz + uOrigin;
            vWpMed = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }
        `,
        fragmentShader: `
          varying highp vec3 vWp;
          varying mediump vec3 vWpMed;
          void main() {
            highp float s = ${foOn ? 'sin(vWp.x * 0.55)' : 'sin(vWpMed.x * 0.55)'} * 0.5 + 0.5;
            gl_FragColor = vec4(s, fract(${foOn ? 'vWp.x' : 'vWpMed.x'} * 0.25), 0.0, 1.0);
          }
        `,
      });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), mat);
      testScene.add(quad);

      let maxF16PosErrM = 0, maxF16RelErrM = 0, maxVwpStepErrM = 0, maxShaderSinErr = 0, maxPixelTruthErr = 0;
      const px = new Uint8Array(4);
      const prevTarget = c.renderer.getRenderTarget();

      for (let k = 0; k < 24; k++) {
        const wx = tx + k * 0.05;
        const ox = c.origin.x, oz = c.origin.z;
        const rx = wx - ox, rz = tz - oz;
        // 1) Lượng tử hoá mediump (float16) cho vị trí toạ độ đưa vào shader & toạ độ tương đối camera
        const posVal = foOn ? rx : wx;
        maxF16PosErrM = Math.max(maxF16PosErrM, Math.abs(f16(posVal) - posVal));
        const camX = rx - 0.1;
        const relPos = foOn ? (rx - camX) : (f16(wx) - f16(wx - 0.1));
        maxF16RelErrM = Math.max(maxF16RelErrM, Math.abs((foOn ? f16(relPos) : relPos) - 0.1));

        // 2) Toạ độ vWp trong shader: tắt FO dùng mediump vWpMed (~5000 m → bước nhảy 4 m), bật FO dùng highp vWp = render + uOrigin (float32)
        const vwpShader = foOn ? (Math.fround(rx) + Math.fround(ox)) : f16(wx);
        maxVwpStepErrM = Math.max(maxVwpStepErrM, Math.abs(vwpShader - wx));
        const sinTruth = Math.sin(wx * 0.55) * 0.5 + 0.5;
        const sinShader = Math.sin(vwpShader * 0.55) * 0.5 + 0.5;
        maxShaderSinErr = Math.max(maxShaderSinErr, Math.abs(sinShader - sinTruth));

        // 3) Vẽ thật lên WebGL RenderTarget với camera di chuyển 0.05 m/khung
        quad.position.set(rx, 0, rz);
        testCam.position.set(rx, 0, rz + 5);
        testCam.lookAt(rx, 0, rz);
        testScene.updateMatrixWorld(true);
        c.renderer.setRenderTarget(rt);
        c.renderer.render(testScene, testCam);
        c.renderer.readRenderTargetPixels(rt, 32, 32, 1, 1, px);
        const curR = px[0] / 255;
        maxPixelTruthErr = Math.max(maxPixelTruthErr, Math.abs(curR - sinTruth));
      }

      c.renderer.setRenderTarget(prevTarget);
      quad.geometry.dispose();
      mat.dispose();
      rt.dispose();

      return {
        foEnabled: c.foEnabled,
        origin: c.origin.toArray(),
        maxF16PosErrM: +maxF16PosErrM.toFixed(5),
        maxF16RelErrM: +maxF16RelErrM.toFixed(5),
        maxVwpStepErrM: +maxVwpStepErrM.toFixed(5),
        maxShaderSinErr: +maxShaderSinErr.toFixed(5),
        maxPixelTruthErr: +maxPixelTruthErr.toFixed(4),
      };
    }, foOn);
  }

  const foOnRes = await measureMovingMediump(page, true);
  const nofoUrl = new globalThis.URL(URL);
  nofoUrl.searchParams.set('nofo', '1');
  const pageNoFo = page;
  let foOffRes = null;
  try {
    await pageNoFo.goto(nofoUrl.href);
    await pageNoFo.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 180000 });
    await pageNoFo.evaluate(() => { const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]'); if (g) g.click(); });
    await pageNoFo.waitForTimeout(400);
    foOffRes = await measureMovingMediump(pageNoFo, false);
  } finally {
    await page.goto(URL);
    await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.warmed, null, { timeout: 180000 });
  }
  console.log('3b. Mediump A/B (5000,5000):', JSON.stringify({ foOff: foOffRes, foOn: foOnRes }));
  if (foOffRes.foEnabled !== false || foOnRes.foEnabled !== true) fails.push('FO A/B control state mismatch');
  if (!(foOffRes.maxF16PosErrM >= 1.0 && foOffRes.maxVwpStepErrM >= 1.0)) {
    fails.push('FO-OFF control did not reproduce mediump 5000m error: ' + JSON.stringify(foOffRes));
  }
  if (foOnRes.maxF16PosErrM > 0.05 || foOnRes.maxF16RelErrM > 0.005 || foOnRes.maxVwpStepErrM > 0.005 || foOnRes.maxShaderSinErr > 0.002 || foOnRes.maxPixelTruthErr > 0.04) {
    fails.push('FO-ON mediump/highp stability failed: ' + JSON.stringify(foOnRes));
  }

  // 4. Kiểm tra mưa + mặt nước + chụp ảnh tại (5000, 5000)
  await page.evaluate(() => {
    const c = __island;
    c.player.teleport(5000, 5000, 1.5);
    c.weather.set('rain', true);
  });
  await page.waitForTimeout(1000);
  if (OUT) {
    fs.mkdirSync(OUT, { recursive: true });
    await page.screenshot({ path: path.join(OUT, MOBILE ? 'fo-5000-mobile.png' : 'fo-5000-pc.png') });
  }

  // 5. Kiểm tra rooms/core.js (ô nội thất tại X >= 1597, Z = 1597) rồi quay về đảo
  const roomRes = await page.evaluate(async () => {
    const c = __island;
    c.weather.set('clear', true);
    c.player.teleport(0, 10);
    const id = c.rooms.list[0].id;
    c.rooms.go(id);
    const inRoom = {
      id,
      inside: c.rooms.cur && c.rooms.cur.id,
      pos: c.player.pos.toArray(),
      origin: c.origin.toArray(),
      renderPos: c.worldToRender(c.player.pos).toArray(),
    };
    c.rooms.exit();
    const afterExit = {
      inside: c.rooms.cur,
      pos: c.player.pos.toArray(),
      origin: c.origin.toArray(),
    };
    return { inRoom, afterExit };
  });
  console.log('5. Room pocket:', JSON.stringify(roomRes));
  if (roomRes.inRoom.origin[0] < 1000 || Math.hypot(roomRes.inRoom.renderPos[0], roomRes.inRoom.renderPos[2]) > 610) {
    fails.push('Room pocket did not shift Floating Origin properly');
  }
  if (roomRes.afterExit.origin[0] !== 0 || roomRes.afterExit.origin[2] !== 0) {
    fails.push('Exiting room pocket did not restore origin to (0,0,0)');
  }

  // 6. Kiểm tra Học viện Pha Lê (~1148 m) + Phố Phép Thuật khi Floating Origin dịch
  await page.evaluate(async () => {
    const c = __island;
    const { ACADEMY } = await import('/js/island/layout.js');
    c.player.teleport(ACADEMY.c[0], ACADEMY.c[1], 60);
    c.player.snapCamera();
  });
  await page.waitForFunction(() => {
    const c = __island;
    return c.scene.getObjectByName('academy-castle') && c.scene.getObjectByName('academy-alley') && c.scene.getObjectByName('academy-court-dress');
  }, null, { timeout: 25000 }).catch(() => {});
  await page.waitForTimeout(800);
  const castleRes = await page.evaluate(() => {
    const c = __island;
    const castle = c.scene.getObjectByName('academy-castle');
    const court = c.scene.getObjectByName('academy-court-dress');
    return {
      origin: c.origin.toArray(),
      hasCastle: !!castle,
      castleVis: !!(castle && castle.visible),
      courtVis: !!(court && court.visible),
    };
  });
  // Phố Phép Thuật nằm ngoài tường đông lâu đài (v ≈ 127.4); vào thẳng trong hẻm để kiểm tra hiển thị (trong sân bị occlude sau tường)
  await page.evaluate(async () => {
    const c = __island;
    const { toWorld } = await import('/js/island/academy/plan.js');
    const [ax, az] = toWorld(-14, 127.4);
    c.player.teleport(ax, az, 56);
    c.player.snapCamera();
  });
  await page.waitForTimeout(600);
  const alleyRes = await page.evaluate(() => {
    const c = __island;
    const alley = c.scene.getObjectByName('academy-alley');
    return {
      origin: c.origin.toArray(),
      alleyVis: !!(alley && alley.visible),
      camAltOk: Number.isFinite(c.camAlt) && Math.abs(c.camAlt) < 200,
    };
  });
  const acadRes = { ...castleRes, ...alleyRes };
  console.log('6. Academy:', JSON.stringify(acadRes));
  if (!acadRes.hasCastle || !acadRes.castleVis || !acadRes.alleyVis || !acadRes.courtVis || !acadRes.camAltOk) {
    fails.push('Academy visibility broken under Floating Origin: ' + JSON.stringify(acadRes));
  }

  if (errors.length) fails.push(...errors);
} finally {
  await browser.close();
  if (srv) srv.kill();
}

if (fails.length) {
  console.error('\n❌ FLOATING ORIGIN FAIL:\n - ' + fails.join('\n - '));
  process.exit(1);
}
console.log('\n✅ FLOATING ORIGIN PASS (' + (MOBILE ? 'Mobile 390x844 DPR2' : 'PC 1280x720') + ')');
