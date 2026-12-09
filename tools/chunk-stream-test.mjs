// tools/chunk-stream-test.mjs — Kiểm thử lõi Chunk Streaming (110/178 m) + Web Worker GLB/Draco/Meshopt/KTX2 + Floating Origin (> 2 km) + RAM < 600 MB + khung > 50 ms < 1%.
// Chạy qua gpu-chay.mjs: node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 1080 --vram 2 --ten "r3d-chunk-test" -- node tools/chunk-stream-test.mjs
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { launchArgs } from './lib/launch-args.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const PORT = 3124;
const URL = `http://localhost:${PORT}/ocean.html?test`;
const OUT = path.join('E:/CLAUDE CODE/antigravity-viec/ket-qua/20261208-072333-thi-cong-rubik-3d-loi-chunk-streaming-floating-orig');
fs.mkdirSync(OUT, { recursive: true });

// Đo tổng RAM tiến trình Chromium con của tiến trình Node hiện tại (browser + renderer + GPU) trên Windows (MB) — không dùng gc()
function measureBrowserRamMB(excludePid) {
  if (process.platform !== 'win32') return null;
  try {
    const ps = `$root=${process.pid};$ex=${excludePid || 0};$all=Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name,CommandLine,WorkingSetSize,PrivatePageCount;$byP=@{};foreach($p in $all){if(-not $byP[[int]$p.ParentProcessId]){$byP[[int]$p.ParentProcessId]=@()};$byP[[int]$p.ParentProcessId]+=$p};$q=New-Object System.Collections.Generic.Queue[int];if($byP[$root]){foreach($c in $byP[$root]){if([int]$c.ProcessId -ne $ex){$q.Enqueue([int]$c.ProcessId)}}};$seen=New-Object System.Collections.Generic.HashSet[int];$ws=0L;$priv=0L;$ren=0L;$gpu=0L;$cnt=0;while($q.Count -gt 0){$id=$q.Dequeue();if(-not $seen.Add($id)){continue};$me=$all|Where-Object{[int]$_.ProcessId -eq $id};if($me -and ($me.Name -match 'chrome|headless')){$ws+=[long]$me.WorkingSetSize;$priv+=[long]$me.PrivatePageCount;$cnt++;if($me.CommandLine -match '--type=renderer'){$ren+=[long]$me.PrivatePageCount}elseif($me.CommandLine -match '--type=gpu-process'){$gpu+=[long]$me.PrivatePageCount}};if($byP[$id]){foreach($c in $byP[$id]){$q.Enqueue([int]$c.ProcessId)}}};[pscustomobject]@{procs=$cnt;wsMB=[math]::Round($ws/1MB,1);privMB=[math]::Round($priv/1MB,1);rendererPrivMB=[math]::Round($ren/1MB,1);gpuPrivMB=[math]::Round($gpu/1MB,1)}|ConvertTo-Json -Compress`;
    const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], { encoding: 'utf8', windowsHide: true, timeout: 10000 }).trim();
    return JSON.parse(out);
  } catch {
    return null;
  }
}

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
    args: launchArgs(),
  });
  const browserPid = srv.pid || 0;

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));

  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__island && __island.school && __island.school.ready && __island.streaming, null, { timeout: 120000 });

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

  try { await page.waitForSelector('#stSay', { timeout: 5000 }); } catch {}
  for (let k = 0; k < 20; k++) {
    const busy = await page.evaluate(() => {
      const s = document.querySelector('#stSay [data-s], #stSay .nx, [data-s]');
      if (s) s.click();
      return !!s || document.body.classList.contains('st-cut') || __island.freeCam || __island.player.frozen;
    });
    if (!busy) break;
    await page.waitForTimeout(300);
  }
  await page.waitForFunction(() => !__island.veiled && !__island.zoneBusy, null, { timeout: 15000 });
  await page.waitForTimeout(800);

  // 1) Kiểm tra tài sản thật (Web Worker GLB Draco + Meshopt + KTX2 trong GLB + KTX2 texture thật) & giới hạn mặc định 550/2900 m
  const bootStats = await page.evaluate(async () => {
    const c = __island;
    const { loadModel } = await import('/js/island/models.js');
    // Tài sản thật: da.glb + prop-stump.glb (Draco), rua.glb (Meshopt), prop-crystal.glb + kit/prop_lantern.glb (KTX2 trong GLB)
    const [mDraco1, mDraco2, mMeshopt, mKtxGlb1, mKtxGlb2] = await Promise.all([
      loadModel('da'),
      loadModel('prop-stump'),
      loadModel('rua'),
      loadModel('prop-crystal'),
      loadModel('kit/prop_lantern'),
    ]);

    // Kiểm tra giới hạn mặc định khi chưa bật _testExtent:
    // - Lưới an toàn player ±2900 m
    const rescuedBefore = c.player.rescued || 0;
    c.player.pos.set(3100, 2, 0);
    c.player.update(0.016);
    const rescuedAfter = c.player.rescued || 0;
    const defaultWorldBoundOk = rescuedAfter > rescuedBefore && Math.abs(c.player.pos.x) < 2900;

    // - Giới hạn bơi dive ±550 m (chọn biển khơi Đông Nam (620, 620) ngoài mọi swimZone)
    c.player.teleport(620, 620, -0.8);
    c.player.update(0.016);
    const defaultSwimClamped = Math.abs(c.player.pos.x) <= 550.5 && Math.abs(c.player.pos.z) <= 550.5;
    c.player.teleport(0, 10);
    c.player.update(0.016);

    const wStats = c.streaming.stats();
    return {
      hasDraco: !!(mDraco1 && mDraco2),
      hasMeshopt: !!mMeshopt,
      hasKtx2Glb: !!(mKtxGlb1 && mKtxGlb2),
      defaultWorldBoundOk,
      defaultSwimClamped,
      streaming: wStats,
      heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      memInfo: { ...c.renderer.info.memory },
    };
  });
  const bootProcessRam = measureBrowserRamMB(browserPid);
  bootStats.processRam = bootProcessRam;
  console.log('BOOT_STATS:', JSON.stringify(bootStats));

  // 2) Kiểm tra chia ô 110/178 m + ưu tiên ô trước mặt + nạp/dỡ thật
  // Bật cờ test-only _testExtent để thử vùng đại dương > 2 km
  await page.evaluate(() => { __island._testExtent = 29000; });
  const chunkCheck = await page.evaluate(async () => {
    const c = __island, cs = c.chunkStream;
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
    c.player.cam.yaw = 0; // nhìn -Z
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

    c.player.teleport(4055, 4800, 2);
    c.player.update(0.016);
    cs.evaluateChunks(true);
    for (let i = 0; i < 6; i++) c.streaming.update(0.1);
    const frontAfterUnload = chFront.state;

    return { frontLoaded, backState, farState, frontPrio: Math.round(frontPrio), backPrio: Math.round(backPrio), frontAfterUnload, order };
  });
  console.log('CHUNK_CHECK:', JSON.stringify(chunkCheck));

  // 3) Kiểm tra Floating Origin (> 2 km) + không đen màn hình + đo khung hình khi đang ở xa > 2 km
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
    await new Promise(r => setTimeout(r, 400));

    // Đo 90 khung khi floating origin đang bật ở 5.5 km
    const foFrames = await new Promise(resolve => {
      const dts = [];
      let prev = performance.now();
      function step(now) {
        dts.push(now - prev);
        prev = now;
        if (dts.length >= 90) resolve(dts.slice(1));
        else requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
    const foSpikes50 = foFrames.filter(d => d > 50).length;
    const foAvgMs = +(foFrames.reduce((a, b) => a + b, 0) / foFrames.length).toFixed(2);
    const foMaxMs = Math.round(Math.max(...foFrames));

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

    p.teleport(0, 10);
    p.update(0.016);
    fo.update(p.pos);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const { WIND } = await import('/js/island/terrain.js');
    const backOrigin = fo.stats();
    const uOriginBack = [WIND.uOrigin.value.x, WIND.uOrigin.value.y, WIND.uOrigin.value.z];
    return {
      at2500,
      at5500,
      foPerf5500: { frames: foFrames.length, spikes50: foSpikes50, avgMs: foAvgMs, maxMs: foMaxMs },
      meanLuma,
      backOrigin,
      uOriginBack,
    };
  });
  console.log('FO_CHECK:', JSON.stringify(foCheck));

  await page.evaluate(() => {
    __island.player.teleport(5520, -4180, 2);
    __island.player.update(0.016);
    __island.floatingOrigin.update(__island.player.pos);
    __island.player.snapCamera();
  });
  await page.waitForFunction(() => !__island.veiled && !__island.zoneBusy, null, { timeout: 10000 });
  await page.waitForTimeout(400);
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
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, 'mobile-spawn.png') });

  // 4) Đo khung hình đi khắp đảo (> 50 ms < 1%), bao gồm cả điểm > 2 km floating origin + phân rã spike
  await page.evaluate(() => {
    const c = __island;
    window.__perfLog = { frames: 0, spikes50: 0, maxMs: 0, sumMs: 0, streamMaxMs: 0, streamSumMs: 0, streamSpikes50: 0, spikeDetails: [] };
    const origUpdate = c.streaming.update;
    let curStream = 0, curRender = 0, curPerf = 0, curTerrain = 0, curAcad = 0;
    c.streaming.update = dt => {
      const t = performance.now();
      const res = origUpdate(dt);
      curStream = performance.now() - t;
      if (window.__perfRec) {
        window.__perfLog.streamSumMs += curStream;
        if (curStream > window.__perfLog.streamMaxMs) window.__perfLog.streamMaxMs = curStream;
        if (curStream > 50) window.__perfLog.streamSpikes50++;
      }
      return res;
    };
    const wrap = (obj, fn, setMs) => {
      if (!obj || !obj[fn]) return;
      const orig = obj[fn].bind(obj);
      obj[fn] = (...a) => { const t = performance.now(); const r = orig(...a); setMs(performance.now() - t); return r; };
    };
    wrap(c.post, 'render', v => { curRender = v; });
    wrap(c.perf, 'update', v => { curPerf = v; });
    wrap(c.terrain, 'update', v => { curTerrain = v; });
    wrap(c.academy, 'update', v => { curAcad = v; });

    let last = performance.now();
    (function loop() {
      const now = performance.now(), dt = now - last; last = now;
      if (window.__perfRec) {
        window.__perfLog.frames++;
        window.__perfLog.sumMs += dt;
        if (dt > 50) {
          window.__perfLog.spikes50++;
          if (window.__perfLog.spikeDetails.length < 30) {
            window.__perfLog.spikeDetails.push({
              zone: window.__curZone || '',
              dt: +dt.toFixed(1),
              render: +curRender.toFixed(1),
              stream: +curStream.toFixed(1),
              perf: +curPerf.toFixed(1),
              terrain: +curTerrain.toFixed(1),
              acad: +curAcad.toFixed(1),
            });
          }
        }
        if (dt > window.__perfLog.maxMs) window.__perfLog.maxMs = dt;
      }
      curStream = curRender = curPerf = curTerrain = curAcad = 0;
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

  const tourResults = [];
  for (const [name, x, z, yaw] of tourPoints) {
    const z0 = await page.evaluate(name => {
      window.__curZone = name;
      window.__perfRec = true;
      return { f: window.__perfLog.frames, s50: window.__perfLog.spikes50 };
    }, name);
    await page.evaluate(([x, z, yaw]) => {
      const p = __island.player;
      p.teleport(x, z);
      p.cam.yaw = yaw;
      p.cam.pitch = 0.3;
      p.snapCamera();
    }, [x, z, yaw]);
    await page.waitForFunction(() => !__island.veiled && !__island.zoneBusy && (!__island.smooth || !__island.smooth.pending) && !__island._prewarming, null, { timeout: 20000 });
    await page.waitForTimeout(1800);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(2200);
    await page.keyboard.up('KeyW');
    const snap = await page.evaluate(z0 => {
      window.__perfRec = false;
      const df = window.__perfLog.frames - z0.f;
      const ds = window.__perfLog.spikes50 - z0.s50;
      const st = __island.streaming.stats();
      return {
        frames: df,
        spikes50: ds,
        heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
        geom: __island.renderer.info.memory.geometries,
        tex: __island.renderer.info.memory.textures,
        gpuEstMB: st.chunk.gpuEstMB,
        memPressure: st.chunk.memPressure,
      };
    }, z0);
    tourResults.push({ name, ...snap });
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
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, 'mobile-gate.png') });

  // 5) Kiểm tra ổn định bộ nhớ thực tế theo thời gian (SOAK_SEC giây liên tục, KHÔNG ép gc())
  // Di chuyển/dịch chuyển qua các vùng & floating origin liên tục trong rAF thật, đo JS Heap + DOM + GPU + OS Process RAM
  const SOAK_SEC = Number(process.env.SOAK_SEC || 1800);
  const SAMPLE_EVERY_SEC = 15;
  const soakSamples = [];
  const soakSpots = [
    [0, 10], [120, -180], [-220, 140], [0, -650], [-660, 140], [660, -60], [2600, 2200], [-3200, 1800],
  ];
  const soakLoops = Math.max(1, Math.round(SOAK_SEC / SAMPLE_EVERY_SEC));
  for (let i = 0; i < soakLoops; i++) {
    const [sx, sz] = soakSpots[i % soakSpots.length];
    await page.evaluate(([x, z, idx]) => {
      const p = __island.player;
      p.teleport(x, z);
      p.cam.yaw = (idx * 1.1) % (Math.PI * 2);
      p.snapCamera();
    }, [sx, sz, i]);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(SAMPLE_EVERY_SEC * 1000);
    await page.keyboard.up('KeyW');

    const cdpPerf = await cdp.send('Performance.getMetrics');
    const cdpDom = await cdp.send('Memory.getDOMCounters');
    const jsSnap = await page.evaluate(() => {
      const st = __island.streaming.stats();
      const mem = performance.memory;
      return {
        usedHeapMB: mem ? +(mem.usedJSHeapSize / 1048576).toFixed(1) : null,
        totalHeapMB: mem ? +(mem.totalJSHeapSize / 1048576).toFixed(1) : null,
        geom: __island.renderer.info.memory.geometries,
        tex: __island.renderer.info.memory.textures,
        gpuEstMB: st.chunk.gpuEstMB,
        memPressure: st.chunk.memPressure,
        evictions: st.chunk.evictions,
        abortedLoads: st.chunk.abortedLoads,
        loadedChunks: st.chunk.loaded,
        totalChunks: st.chunk.totalChunks,
      };
    });
    const procRam = measureBrowserRamMB(browserPid);
    const jsHeapCdp = cdpPerf.metrics.find(m => m.name === 'JSHeapUsedSize');
    const sample = {
      sec: (i + 1) * SAMPLE_EVERY_SEC,
      ...jsSnap,
      cdpHeapMB: jsHeapCdp ? +(jsHeapCdp.value / 1048576).toFixed(1) : null,
      domNodes: cdpDom.nodes,
      jsEventListeners: cdpDom.jsEventListeners,
      procRam,
    };
    soakSamples.push(sample);
    console.log(`SOAK ${sample.sec}s:`, JSON.stringify(sample));
  }

  // Trả về spawn & ổn định
  await page.evaluate(async () => {
    const l = await import('/js/island/layout.js');
    __island.player.teleport(l.SPAWN[0], l.SPAWN[1]);
    __island.player.update(0.016);
    __island.floatingOrigin.update(__island.player.pos);
    __island.streaming.update(0.1);
  });
  await page.waitForTimeout(800);

  const finalStreaming = await page.evaluate(() => __island.streaming.stats());
  const finalProcRam = measureBrowserRamMB(browserPid);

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
      spikeDetails: L.spikeDetails,
    };
  });

  const memTrend = {
    soakSec: SOAK_SEC,
    forcedGc: false,
    samples: soakSamples,
    finalHeapMB: soakSamples.length ? soakSamples[soakSamples.length - 1].usedHeapMB : null,
    finalProcRam,
    streaming: finalStreaming,
  };

  console.log('MEM_TREND_SOAK:', JSON.stringify(memTrend));
  console.log('PERF_SUMMARY:', JSON.stringify(perfSummary));
  console.log('CONSOLE_ERRORS:', errors.length ? errors : 'NONE');

  const summary = { bootStats, chunkCheck, foCheck, tourResults, memTrend, perfSummary, errors };
  fs.writeFileSync(path.join(OUT, 'metrics.json'), JSON.stringify(summary, null, 2));

  // Không coi phép đo ngắn hay chỉ đo heap JS là đạt yêu cầu RAM/30 phút.
  // Ghi metrics trước khi báo lỗi để giữ lại bằng chứng khi trượt.
  const processSamples = [bootProcessRam, ...soakSamples.map(s => s.procRam), finalProcRam];
  if (SOAK_SEC < 1800) throw new Error('Chưa kiểm tra đủ 30 phút: ' + SOAK_SEC + ' giây');
  if (processSamples.some(s => !s || !Number.isFinite(s.privMB))) {
    throw new Error('Thiếu số đo bộ nhớ tiến trình Chromium');
  }
  const maxProcessRam = Math.max(...processSamples.map(s => s.privMB));
  if (maxProcessRam >= 600) throw new Error('RAM Chromium vượt 600 MB: ' + maxProcessRam);

  // Assertions
  if (errors.length) throw new Error('Console/page errors: ' + errors.join('; '));
  if (!bootStats.hasDraco || !bootStats.hasMeshopt || !bootStats.hasKtx2Glb) throw new Error('Real GLB Draco/Meshopt/KTX2 check failed');
  if (!bootStats.defaultWorldBoundOk || !bootStats.defaultSwimClamped) throw new Error('Default 550m / 2900m safety bound check failed');
  const wStats = finalStreaming.chunk.worker;
  if (!wStats || wStats.ktx2Loaded < 1 || wStats.ktx2InGlb < 1 || wStats.dracoLoaded < 2 || wStats.meshoptDecoded < 1) {
    throw new Error('Real worker decode counts too low: ' + JSON.stringify(wStats));
  }
  if (!chunkCheck.frontLoaded || chunkCheck.frontPrio >= chunkCheck.backPrio || chunkCheck.frontAfterUnload !== 'unloaded') {
    throw new Error('Chunk streaming priority/unload check failed');
  }
  if (!foCheck.at2500.active || !foCheck.at5500.active || foCheck.backOrigin.active || foCheck.meanLuma < 10 || foCheck.uOriginBack.some(v => v !== 0)) {
    throw new Error('Floating origin check failed');
  }
  if (perfSummary.spikePct >= 1) {
    throw new Error('Frame spike > 50 ms exceeded 1%: ' + perfSummary.spikePct + '%');
  }
  const maxCdpHeap = Math.max(...soakSamples.map(s => s.cdpHeapMB || 0));
  if (maxCdpHeap >= 600 || (memTrend.finalHeapMB && memTrend.finalHeapMB >= 600)) {
    throw new Error('Mobile JS Heap exceeded 600 MB: cdpMax=' + maxCdpHeap + ', final=' + memTrend.finalHeapMB);
  }
} finally {
  if (browser) await browser.close();
  srv.kill();
}
