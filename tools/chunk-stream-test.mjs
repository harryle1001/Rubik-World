// tools/chunk-stream-test.mjs — Kiểm thử lõi Chunk Streaming (110/178 m) + Web Worker GLB/Draco/Meshopt/KTX2 + Floating Origin (> 2 km) + RAM < 600 MB + khung > 50 ms < 1%.
// Chạy: node tools/chunk-stream-test.mjs
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchArgs } from './lib/launch-args.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const PORT = 3123;
const URL = `http://localhost:${PORT}/ocean.html?test`;
const OUT = path.join('E:/CLAUDE CODE/antigravity-viec/ket-qua/20261208-072333-thi-cong-rubik-3d-loi-chunk-streaming-floating-orig');
fs.mkdirSync(OUT, { recursive: true });

// Khởi động server tạm trên cổng riêng 3123 (không đụng phiên song song cổng 3000)
const srv = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', 'server/index.js'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: ['ignore', 'pipe', 'pipe'],
});
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Server start timeout')), 15000);
  srv.stdout.on('data', d => {
    if (String(d).includes(String(PORT)) || String(d).toLowerCase().includes('listening') || String(d).includes('http')) {
      clearTimeout(timer);
      resolve();
    }
  });
  srv.stderr.on('data', d => process.stderr.write('[srv] ' + d));
  srv.on('exit', c => { clearTimeout(timer); reject(new Error('Server exited early: ' + c)); });
});

const errors = [];
let browser;
try {
  browser = await chromium.launch({
    args: launchArgs('--js-flags=--expose-gc'),
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));

  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.streaming, null, { timeout: 120000 });
  // Bấm Chơi khách / bỏ qua dialog nếu có
  for (let k = 0; k < 15; k++) {
    const busy = await page.evaluate(() => {
      const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]');
      if (g) g.click();
      const s = document.querySelector('[data-s]');
      if (s && s.offsetParent) s.click();
      return !!g || document.body.classList.contains('st-cut') || __island.player.frozen;
    });
    if (!busy) break;
    await page.waitForTimeout(400);
  }
  await page.waitForFunction(() => !__island.loading.veil && __island.warmed, null, { timeout: 60000 });
  await page.evaluate(() => { __island.setQuality(1, true); __island.sky.state.lock = 13; });
  await page.waitForFunction(() => !__island.loading.veil && __island.warmed, null, { timeout: 60000 });
  await page.evaluate(() => { __island.setQuality(1, true); __island.sky.state.lock = 13; });
  // 1) Bấm Chơi khách nếu #accBox đang mở
  for (let k = 0; k < 15; k++) {
    const hasAcc = await page.evaluate(() => {
      const g = document.querySelector('#accBox:not([hidden]) [data-a="guest"]');
      if (g) g.click();
      return !!g;
    });
    if (!hasAcc) break;
    await page.waitForTimeout(300);
  }
  // 2) Chờ thoại mở đầu (Coach Ru, tự bật ~3 s sau khi đăng nhập khách) xuất hiện rồi bấm Bỏ qua
  try {
    await page.waitForSelector('#stSay', { timeout: 6000 });
  } catch {}
  for (let k = 0; k < 20; k++) {
    const busy = await page.evaluate(() => {
      const s = document.querySelector('#stSay [data-s], #stSay .nx, [data-s]');
      if (s) s.click();
      return !!s || document.body.classList.contains('st-cut') || __island.freeCam || __island.player.frozen;
    });
    if (!busy) break;
    await page.waitForTimeout(300);
  }
  await page.waitForFunction(() => !__island.veiled && !__island.zoneBusy, null, { timeout: 10000 });
  await page.waitForTimeout(500);

  // 1) Kiểm tra Web Worker GLB (Draco + Meshopt) + KTX2 loader
  const bootStats = await page.evaluate(async () => {
    const c = __island;
    // Đảm bảo nạp thử cả Draco (da.glb) và Meshopt (rua.glb) qua workerPool
    const { loadModel, loadKTX2 } = await import('/js/island/models.js');
    const [mDraco, mMeshopt] = await Promise.all([loadModel('da'), loadModel('rua')]);

    // Tạo buffer KTX2 v2 RGBA8 4x4 chuẩn bằng ktx-parse để kiểm chứng đường ống fetch qua Web Worker + KTX2Loader
    const kp = await import('/lib/three/examples/jsm/libs/ktx-parse.module.js');
    const c2 = new kp.KTX2Container();
    c2.vkFormat = kp.VK_FORMAT_R8G8B8A8_UNORM;
    c2.typeSize = 1;
    c2.pixelWidth = 4;
    c2.pixelHeight = 4;
    c2.pixelDepth = 0;
    c2.layerCount = 0;
    c2.faceCount = 1;
    c2.supercompressionScheme = kp.KHR_SUPERCOMPRESSION_NONE;
    const pxData = new Uint8Array(4 * 4 * 4);
    for (let i = 0; i < pxData.length; i += 4) { pxData[i] = 255; pxData[i + 1] = 180; pxData[i + 2] = 90; pxData[i + 3] = 255; }
    c2.levels = [{ levelData: pxData, uncompressedByteLength: pxData.byteLength }];
    const mkSample = (bitOffset, ch) => ({
      bitOffset,
      bitLength: 7,
      channelType: ch,
      samplePosition: [0, 0, 0, 0],
      sampleLower: 0,
      sampleUpper: 255,
    });
    c2.dataFormatDescriptor = [{
      vendorId: 0,
      descriptorType: kp.KHR_DF_KHR_DESCRIPTORTYPE_BASICFORMAT,
      versionNumber: kp.KHR_DF_VERSION,
      descriptorBlockSize: 24 + 16 * 4,
      colorModel: kp.KHR_DF_MODEL_RGBSDA,
      colorPrimaries: kp.KHR_DF_PRIMARIES_BT709,
      transferFunction: kp.KHR_DF_TRANSFER_SRGB,
      flags: 0,
      texelBlockDimension: [0, 0, 0, 0],
      bytesPlane: [4, 0, 0, 0, 0, 0, 0, 0],
      samples: [
        mkSample(0, kp.KHR_DF_CHANNEL_RGBSDA_RED),
        mkSample(8, kp.KHR_DF_CHANNEL_RGBSDA_GREEN),
        mkSample(16, kp.KHR_DF_CHANNEL_RGBSDA_BLUE),
        mkSample(24, kp.KHR_DF_CHANNEL_RGBSDA_ALPHA),
      ],
    }];
    const ktx2Bytes = kp.write(c2, { keepWriter: true });
    const blobUrl = URL.createObjectURL(new Blob([ktx2Bytes], { type: 'application/octet-stream' }));
    let ktx2Ok = false;
    try {
      const tex = await loadKTX2(blobUrl, { trackManager: false });
      ktx2Ok = !!(tex && tex.isTexture && tex.image && tex.image.width === 4);
      tex && tex.dispose && tex.dispose();
    } finally {
      URL.revokeObjectURL(blobUrl);
    }

    return {
      hasDraco: !!mDraco,
      hasMeshopt: !!mMeshopt,
      ktx2Ok,
      streaming: c.streaming.stats(),
      heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      memInfo: { ...c.renderer.info.memory },
    };
  });
  console.log('BOOT_STATS:', JSON.stringify(bootStats));

  // 2) Kiểm tra chia ô 110/178 m + ưu tiên ô trước mặt + nạp/dỡ thật
  const chunkCheck = await page.evaluate(async () => {
    const c = __island, cs = c.chunkStream;
    // Đặt 2 chunk thử nghiệm ở vùng trống đại dương (4000, 4000):
    // 1 ô trước mặt camera (-Z hướng bắc khi yaw = 0 -> (4000, 3780) cách ~220 m), 1 ô sau lưng (4000, 4220) cách ~220 m
    const order = [];
    const mkSpec = (tag, x, z) => ({
      type: 'custom',
      x,
      z,
      build: async () => {
        order.push(tag);
        const { loadModel } = await import('/js/island/models.js');
        const m = await loadModel('da');
        if (m) m.position.set(x, 1, z);
        return m;
      },
    });
    const chFront = cs.registerAsset(mkSpec('front', 4055, 3800));
    const chBack = cs.registerAsset(mkSpec('back', 4055, 4260));
    const chFar = cs.registerAsset(mkSpec('far', 4055, 3450));

    c.player.teleport(4055, 4020, 2);
    c.player.cam.yaw = 0; // nhìn về -Z (phía 3800)
    c.player.cam.pitch = 0.25;
    c.player.snapCamera();
    c.player.update(0.016);
    cs.evaluateChunks(true);
    await new Promise(r => setTimeout(r, 800));
    c.streaming.update(0.016);

    const frontLoaded = chFront.state === 'loaded';
    const backState = chBack.state;
    const frontPrio = chFront.priority;
    const backPrio = chBack.priority;
    const farState = chFar.state;

    // Di chuyển đi xa > 600 m để kiểm tra giải phóng ô
    c.player.teleport(4055, 4800, 2);
    c.player.update(0.016);
    cs.evaluateChunks(true);
    for (let i = 0; i < 6; i++) c.streaming.update(0.1);
    const frontAfterUnload = chFront.state;

    return { frontLoaded, backState, farState, frontPrio: Math.round(frontPrio), backPrio: Math.round(backPrio), frontAfterUnload, order };
  });
  console.log('CHUNK_CHECK:', JSON.stringify(chunkCheck));

  // 3) Kiểm tra Floating Origin (> 2 km) + không đen màn hình
  const foCheck = await page.evaluate(async () => {
    const c = __island, p = c.player, fo = c.floatingOrigin;
    p.teleport(2500, 2500, 2);
    p.update(0.016);
    fo.update(p.pos);
    const at2500 = fo.stats();

    p.teleport(5520, -4180, 2);
    p.update(0.016);
    fo.update(p.pos);
    const at5500 = fo.stats();

    // Ép vẽ 1 khung và đọc mẫu pixel ngay trong rAF (tránh preserveDrawingBuffer:false xoá backbuffer)
    const meanLuma = await new Promise(resolve => {
      requestAnimationFrame(() => {
        c.floatingOrigin.beginRender();
        try { c.post.render(); } finally { c.floatingOrigin.endRender(); }
        c.renderer.setRenderTarget(null);
        const gl = c.renderer.getContext();
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let sum = 0, n = 0;
        for (let i = 0; i < px.length; i += 4 * 199) { sum += px[i] + px[i + 1] + px[i + 2]; n++; }
        resolve(+(sum / Math.max(1, n)).toFixed(1));
      });
    });

    // Quay về gốc đảo (0, 10)
    p.teleport(0, 10);
    p.update(0.016);
    fo.update(p.pos);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const { WIND } = await import('/js/island/terrain.js');
    const backOrigin = fo.stats();
    const uOriginBack = [WIND.uOrigin.value.x, WIND.uOrigin.value.y, WIND.uOrigin.value.z];
    return { at2500, at5500, meanLuma, backOrigin, uOriginBack };
  });
  console.log('FO_CHECK:', JSON.stringify(foCheck));
  // Chụp ảnh tại > 5 km để kiểm chứng hình ảnh Floating Origin (chờ feel.js hạ màn chuyển)
  await page.evaluate(() => {
    __island.player.teleport(5520, -4180, 2);
    __island.player.update(0.016);
    __island.floatingOrigin.update(__island.player.pos);
    __island.player.snapCamera();
  });
  await page.waitForFunction(() => !__island.veiled && !__island.zoneBusy, null, { timeout: 10000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'fo-5km.png') });
  await page.evaluate(async () => {
    const l = await import('/js/island/layout.js');
    __island.player.teleport(l.SPAWN[0], l.SPAWN[1]);
    __island.player.pos.y = Math.max(__island.player.pos.y, 1.2);
    __island.player.cam.yaw = -Math.PI / 2 + 0.75;
    __island.player.cam.pitch = 0.3;
    __island.player.snapCamera();
  });
  await page.waitForFunction(() => !__island.veiled && !__island.zoneBusy, null, { timeout: 10000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, 'mobile-spawn.png') });

  // 4) Đo khung hình đi khắp đảo (> 50 ms < 1%) + kiểm tra ổn định bộ nhớ (giả lập chu kỳ 30 phút streaming/teleport)
  await page.evaluate(() => {
    const c = __island;
    window.__perfLog = { frames: 0, spikes50: 0, maxMs: 0, sumMs: 0, streamMaxMs: 0, streamSumMs: 0, streamSpikes50: 0, samples: [] };
    const origUpdate = c.streaming.update;
    c.streaming.update = dt => {
      const t = performance.now();
      const res = origUpdate(dt);
      const sm = performance.now() - t;
      if (window.__perfRec) {
        window.__perfLog.streamSumMs += sm;
        if (sm > window.__perfLog.streamMaxMs) window.__perfLog.streamMaxMs = sm;
        if (sm > 50) window.__perfLog.streamSpikes50++;
      }
      return res;
    };
    let last = performance.now();
    (function loop() {
      const now = performance.now(), dt = now - last; last = now;
      if (window.__perfRec) {
        window.__perfLog.frames++;
        window.__perfLog.sumMs += dt;
        if (dt > 50) window.__perfLog.spikes50++;
        if (dt > window.__perfLog.maxMs) window.__perfLog.maxMs = dt;
      }
      if (!window.__stopPerf) requestAnimationFrame(loop);
    })();
  });

  const tourPoints = await page.evaluate(async () => {
    const l = await import('/js/island/layout.js');
    const p = await import('/js/island/sample/plaza.js');
    const K = l.EXTRA.find(e => e.id === 'K').r;
    const B = l.BLOCKS.find(b => b.id === 'B');
    return [
      ['Cổng trường', l.SPAWN[0], l.SPAWN[1], -Math.PI / 2 + 0.75],
      ['Quảng trường', p.PLAZA.x, p.PLAZA.z, Math.PI / 2],
      ['Đồi thông', B.c[0], B.c[1], 0.8],
      ['Sân bay', (K[0] + K[2]) / 2, (K[1] + K[3]) / 2, 0],
      ['Học viện Pha Lê', l.ACADEMY.c[0], l.ACADEMY.c[1], 0],
      ['Núi Tuyết', 0, -650, 0],
      ['Làng Cổ', -660, 140, 1.5],
      ['Thành phố Tương lai', 660, -60, -1.5],
      ['Ngoài khơi 3 km', 2400, 2100, 0.4],
      ['Về cổng trường', l.SPAWN[0], l.SPAWN[1], -Math.PI / 2 + 0.75],
    ];
  });

  for (const [name, x, z, yaw] of tourPoints) {
    await page.evaluate(([x, z, yaw]) => {
      const p = __island.player;
      p.teleport(x, z);
      p.cam.yaw = yaw;
      p.cam.pitch = 0.3;
      p.snapCamera();
    }, [x, z, yaw]);
    // Chờ màn chuyển + prewarm/dựng khu xong sau khi teleport rồi mới đo đi bộ qua từng khu (không gọi gc() giữa lúc đo)
    await page.waitForFunction(() => !__island.veiled && !__island.zoneBusy && (!__island.smooth || !__island.smooth.pending), null, { timeout: 15000 });
    await page.waitForTimeout(1500);
    const z0 = await page.evaluate(() => {
      window.__zPerf = { f: 0, s50: 0, max: 0 };
      window.__perfRec = true;
      return { f: window.__perfLog.frames, s50: window.__perfLog.spikes50 };
    });
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(2200);
    await page.keyboard.up('KeyW');
    const snap = await page.evaluate(z0 => {
      window.__perfRec = false;
      const df = window.__perfLog.frames - z0.f;
      const ds = window.__perfLog.spikes50 - z0.s50;
      if (typeof gc === 'function') gc();
      return {
        frames: df,
        spikes50: ds,
        heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
        geom: __island.renderer.info.memory.geometries,
        tex: __island.renderer.info.memory.textures,
      };
    }, z0);
    console.log(`TOUR ${name}:`, JSON.stringify(snap));
  }
  await page.evaluate(async () => {
    const l = await import('/js/island/layout.js');
    const p = __island.player;
    p.teleport(l.SPAWN[0], l.SPAWN[1]);
    p.pos.y = Math.max(p.pos.y, 1.2);
    p.cam.yaw = -Math.PI / 2 + 0.75;
    p.cam.pitch = 0.3;
    p.snapCamera();
  });
  await page.waitForFunction(() => !__island.veiled && !__island.zoneBusy, null, { timeout: 10000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, 'mobile-gate.png') });

  // Giả lập tăng tốc 30 phút (60 chu kỳ nạp/dỡ ô + dịch chuyển + ép GC) để kiểm tra rò rỉ bộ nhớ
  const memTrend = await page.evaluate(async () => {
    const c = __island, cs = c.chunkStream;
    const pts = [];
    for (let cyc = 0; cyc < 60; cyc++) {
      const angle = cyc * 0.7;
      const x = Math.cos(angle) * (400 + (cyc % 4) * 800);
      const z = Math.sin(angle) * (400 + (cyc % 4) * 800);
      c.player.teleport(x, z, 2);
      c.player.update(0.016);
      c.streaming.update(0.5);
      cs.enforceMemoryBudget();
      if (cyc % 10 === 9) {
        await new Promise(r => requestAnimationFrame(r));
        if (typeof gc === 'function') gc();
        pts.push({
          cyc: cyc + 1,
          heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
          geom: c.renderer.info.memory.geometries,
          tex: c.renderer.info.memory.textures,
        });
      }
    }
    // Trả về spawn & ổn định
    c.player.teleport(0, 10);
    c.player.update(0.016);
    c.streaming.update(0.5);
    await new Promise(r => setTimeout(r, 400));
    if (typeof gc === 'function') gc();
    return {
      pts,
      finalHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      finalGeom: c.renderer.info.memory.geometries,
      finalTex: c.renderer.info.memory.textures,
      streaming: c.streaming.stats(),
    };
  });

  const perfSummary = await page.evaluate(() => {
    window.__perfRec = false;
    window.__stopPerf = true;
    const L = window.__perfLog;
    const spikePct = L.frames ? +(L.spikes50 * 100 / L.frames).toFixed(2) : 0;
    const avgMs = L.frames ? +(L.sumMs / L.frames).toFixed(2) : 0;
    const streamAvgMs = L.frames ? +(L.streamSumMs / L.frames).toFixed(3) : 0;
    return {
      frames: L.frames,
      spikes50: L.spikes50,
      spikePct,
      avgMs,
      maxMs: Math.round(L.maxMs),
      streamAvgMs,
      streamMaxMs: +L.streamMaxMs.toFixed(2),
      streamSpikes50: L.streamSpikes50,
    };
  });

  console.log('MEM_TREND_30MIN_SIM:', JSON.stringify(memTrend));
  console.log('PERF_SUMMARY:', JSON.stringify(perfSummary));
  console.log('CONSOLE_ERRORS:', errors.length ? errors : 'NONE');

  const summary = { bootStats, chunkCheck, foCheck, memTrend, perfSummary, errors };
  fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(summary, null, 2));

  // Assertions
  if (errors.length) throw new Error('Console/page errors: ' + errors.join('; '));
  if (!bootStats.hasDraco || !bootStats.hasMeshopt || !bootStats.ktx2Ok) throw new Error('Loader check failed');
  if (!chunkCheck.frontLoaded || chunkCheck.frontPrio >= chunkCheck.backPrio || chunkCheck.frontAfterUnload !== 'unloaded') {
    throw new Error('Chunk streaming priority/unload check failed');
  }
  if (!foCheck.at2500.active || !foCheck.at5500.active || foCheck.backOrigin.active || foCheck.meanLuma < 10 || foCheck.uOriginBack.some(v => v !== 0)) {
    throw new Error('Floating origin check failed');
  }
  if (perfSummary.spikePct >= 1) {
    throw new Error('Frame spike > 50 ms exceeded 1%: ' + perfSummary.spikePct + '%');
  }
  if (memTrend.finalHeapMB && memTrend.finalHeapMB >= 600) {
    throw new Error('Mobile RAM exceeded 600 MB: ' + memTrend.finalHeapMB);
  }
} finally {
  if (browser) await browser.close();
  srv.kill();
}
