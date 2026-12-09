// v81l · chụp ánh sáng / thời tiết TRƯỚC / SAU (tắt / bật lớp v81l ngay trong cùng một lượt chạy) × 3 bậc đồ hoạ (+ GPU) và đo FPS đứng yên.
// Dùng: node tools/art/v81l-shots.js <thư-mục-ra> [phone|desktop|both]
//   URL (mặc định http://localhost:8763/) — máy chủ: node tools/build/serve.js . 8763
// Chặn Firebase, nhân vật thử qua __dbg (không tạo tài khoản thật). Ghim giờ, thời tiết, mùa mỗi khung; ẩn HUD khi chụp.
// Chạy bằng card đồ hoạ thật (ANGLE D3D11), bỏ trần 60 khung/giây để thấy phần dư; điện thoại ghìm CPU ×4.
// "Trước" = cùng trang, V81L.on = false (hạt cũ của map.js quay lại, LUT về 0) → so FPS công bằng, cùng lúc, cùng máy.
// Ghi <thư-mục-ra>/fps.json + ảnh <thư-mục-ra>/{truoc,sau}/<cảnh>-<bậc>-<máy>.png.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2] || 'v81l-shots'); for (const d of ['truoc', 'sau']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
const WHICH = process.argv[3] || 'both';
const URL = process.env.URL || 'http://localhost:8763/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
// cảnh: [tên, phút trong ngày, thời tiết, mùa]
const SCENES = [['trua', 720, 'nang', 'ha'], ['hoanghon', 1062, 'nang', 'ha'], ['dem', 1290, 'nang', 'ha'], ['mua', 1000, 'mua', 'ha'], ['thu', 840, 'gio', 'thu'], ['tuyet', 900, 'tuyet', 'dong']];
// ONLY=dem,mua → chỉ chạy các cảnh đó (ghi fps-dem-mua.json), dùng để chạy tiếp khi lượt trước bị ngắt
if (process.env.ONLY) { const keep = process.env.ONLY.split(','); for (let i = SCENES.length - 1; i >= 0; i--) if (!keep.includes(SCENES[i][0])) SCENES.splice(i, 1); }
const FPS_FILE = process.env.ONLY ? `fps-${process.env.ONLY.replace(/,/g, '-')}.json` : 'fps.json';
const SPOT = { x: 9660, y: 14930, z: 1 };   // phố: đèn đường, nhà, đường đá
const TIERS = [['muot', 0, 'low'], ['canbang', 1, 'low'], ['dep', 2, 'low'], ['dep-gpu', 2, 'gpu']];
const DEV = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } };
const measure = page => page.evaluate(() => new Promise(r => { let n = 0, t0 = performance.now(), worst = 0, last = t0;
  const f = t => { n++; worst = Math.max(worst, t - last); last = t; if (t - t0 < 3000) requestAnimationFrame(f); else r({ fps: Math.round(n*10000/(t - t0))/10, worst: Math.round(worst) }); }; requestAnimationFrame(f); }));
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  const res = {};
  // mỗi cảnh một trang mới (trang mở lâu khi máy tải nặng có thể bị crash); crash → thử lại 1 lần
  async function openPage(dk, errs) {
    const ctx = await b.newContext(DEV[dk]);
    await ctx.route(/gstatic\.com\/firebasejs|googleapis\.com|firebaseio\.com|firebaseapp\.com/, r => r.abort());
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push(m.text()); if (/v81l/.test(m.text()) && m.type() !== 'log') errs.push(m.text()); });
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(URL, { waitUntil: 'load', timeout: 90000 }); await sleep(4000);
    await page.evaluate(() => window.__dbg('PROF = newProfile("QA", Object.assign({}, PRESETS[0].look,{preset:PRESETS[0].n})); enterGame();'));
    await sleep(5000);
    if (dk === 'phone') { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
    await page.addStyleTag({ content: 'body *{visibility:hidden !important} #world,#v78wGl{visibility:visible !important}' });
    // ghim camera, giờ, thời tiết mỗi khung; v49r ép mùa theo ngày mỗi 2 s → trả về mùa của cảnh
    await page.evaluate(() => window.__dbg(`const __r0 = render; render = function(){ const L = window.__L; if(L){ cam.x = L[0]; cam.y = L[1]; cam.z = L[2]; try{ cam.tz = L[2]; }catch(e){} clock = L[3]; if(weather !== L[4]) weather = L[4]; fade = 0; } return __r0.apply(this, arguments); };
      try{ const __s0 = v49rDaySeason; v49rDaySeason = function(){ return window.__SE || __s0(); }; }catch(e){}
      try{ V70F.auto = false; }catch(e){} 1`));
    return { ctx, page };
  }
  async function runScene(dk, page, [sn, min, wx, se]) {
    await page.evaluate(([x, y, se]) => { window.__SE = se; return window.__dbg(`try{ if(season !== '${se}') setSeason('${se}', true); }catch(e){} PLAYER.x=${x}+V46E; PLAYER.y=${y}; PLAYER.v46p=null; PLAYER._z=null; PLAYER.v46t=null; try{ v78sSt().on = false; }catch(e){} try{ for(let i = 1; i <= 6; i++) v78wZoneColor(i, 1, true); }catch(e){} 1`); }, [SPOT.x, SPOT.y, se]);
    await page.evaluate(a => { window.__L = a; }, [SPOT.x, SPOT.y, SPOT.z, min, wx]); await sleep(dk === 'phone' ? 12000 : 3500);   // nướng lại ô nền sau khi đổi mùa (điện thoại CPU ×4 chậm hơn)
    const out = {};
    for (const [tn, q, g] of TIERS) {
      if (dk === 'phone' && g === 'gpu') continue;
      await page.evaluate(([q, g]) => window.__dbg(`try{ V70F.auto = false; V70F.q = ${q}; v70fApply(); }catch(e){} try{ v78wSetMode('${g}'); }catch(e){} 1`), [q, g]);
      // cảnh đêm: cửa sổ mẫu qua API (giả lập phần v81b sẽ đánh dấu): 2 ô mỗi nhà phố, màu ấm #f4c04e + 1 quầng phép tím
      await page.evaluate(sn => { const L = window.V81L; if (!L) return; L.clearLights('demo'); if (sn !== 'dem') return;
        const H = []; for (const x of [9338, 9553, 9768, 9983]) for (const y of [14846, 15081]) H.push([x - 24, y + 8, 46, '#f4c04e'], [x + 24, y + 8, 46, '#f4c04e']);
        H.push([9660, 14760, 80, 'tim', { kind: 'phep', flick: .3 }]); L.setLights('demo', H); }, sn);
      const row = out[tn] = {};
      // xen kẽ trước / sau 2 lần, lấy trung bình (máy có thể đang bận việc khác)
      for (const pass of [0, 1]) for (const [ab, on] of [['truoc', false], ['sau', true]]) {
        await page.evaluate(on => { if (window.__v81l) window.__v81l.on = on; }, on);
        await sleep(pass ? 1200 : 2200);
        const fps = await measure(page);
        if (pass) { const r = row[ab]; r.fps2 = fps.fps; r.fps = Math.round((r.fps + fps.fps)*5)/10; r.worst = Math.max(r.worst, fps.worst); continue; }
        const st = await page.evaluate(() => ({ season: window.__dbg('season'), gpu: !!(window.__v78w && window.__v78w.on && window.__v78w.shown), v81l: window.__v81l && window.__v81l.on ? Object.assign({}, window.__v81l.stat, { ms: Math.round(window.__v81l.stat.ms*100)/100 }) : null }));
        row[ab] = Object.assign(fps, st);
        await page.screenshot({ path: path.join(OUT, ab, `${sn}-${tn}-${dk}.png`) });
      }
      console.log(dk, sn, tn, 'trước', row.truoc.fps, '→ sau', row.sau.fps, JSON.stringify(row.sau.v81l || {}));
    }
    return out;
  }
  for (const dk of (WHICH === 'both' ? ['desktop', 'phone'] : [WHICH])) {
    const errs = []; res[dk] = { scenes: {} };
    for (const sc of SCENES) {
      for (let tryN = 0; tryN < 2; tryN++) {
        let P = null;
        try { P = await openPage(dk, errs);
          if (!res[dk].gpu) { res[dk].gpu = await P.page.evaluate(() => { try { const g = document.createElement('canvas').getContext('webgl2'), d = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(d.UNMASKED_RENDERER_WEBGL); } catch (e) { return 'không có WebGL2'; } }); console.log(dk, 'GPU:', res[dk].gpu); }
          res[dk].scenes[sc[0]] = await runScene(dk, P.page, sc); await P.ctx.close(); break; }
        catch (e) { console.log(dk, sc[0], 'lỗi lần', tryN + 1, String(e.message || e).split(String.fromCharCode(10))[0]); res[dk].crash = (res[dk].crash || 0) + 1; if (P) await P.ctx.close().catch(() => {}); }
      }
      fs.writeFileSync(path.join(OUT, FPS_FILE), JSON.stringify(res, null, 1));   // ghi dần (lượt bị ngắt vẫn còn số)
    }
    res[dk].errors = errs.slice(0, 10); console.log(dk, 'lỗi console:', errs.length, errs.slice(0, 3));
  }
  fs.writeFileSync(path.join(OUT, FPS_FILE), JSON.stringify(res, null, 1)); await b.close();
})();
