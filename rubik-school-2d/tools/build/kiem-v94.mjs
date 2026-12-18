// kiem-v94.mjs · CỔNG CHẤM v94 "KHỐI NỔI" (lõi do Claude viết · Anti/Codex/OpenCode KHÔNG sửa file này)
// Đề: E:/CLAUDE CODE/antigravity-viec/dac-ta/v94-khoi-noi.md
// Chạy (máy chủ thử đang mở):  node tools/build/kiem-v94.mjs [--cong http://localhost:8794]
// Ra: tools/build/v94-out/{rong.png, rong-tat.png, vua.png, vua-tat.png, ket-qua.json} · mã thoát 0 = ĐẠT.
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = createRequire('E:/CLAUDE CODE/Rubik-World/rubik-school-2d/tools/build/package.json')('playwright')); }
const DIR = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(DIR, 'v94-out');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const CONG = arg('--cong', 'http://localhost:8794').replace(/\/$/, '');
const ANH = (span) => `(()=>{const N=1024,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),sc=N/${span},cx=V46L.CX,cy=V46L.CY;g.setTransform(sc,0,0,sc,-(cx-${span}/2)*sc,-(cy-${span}/2)*sc);const pr=ctx;ctx=g;let ms=0;try{const t=performance.now();v46Paint(g,cx-${span}/2,cy-${span}/2,${span},${span},2);ms=performance.now()-t}finally{ctx=pr}
 const d=g.getImageData(0,0,N,N).data;let tr=0,xanh=0,la=0;for(let i=0;i<d.length;i+=16){const r=d[i],gg=d[i+1],b=d[i+2],a=d[i+3];if(a<30){tr++;continue}if(b>gg+20&&b>r+40)xanh++;else if(gg>r+8&&gg>b+8)la++}const n=d.length/16;return {u:c.toDataURL('image/png'),tr:tr/n,xanh:xanh/n,la:la/n,ms}})()`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const muc = [], loi = []; const ghi = (ten, dat, so) => muc.push({ ten, dat: !!dat, so: String(typeof so === 'string' ? so : JSON.stringify(so)).slice(0, 240) });
  const mo = async q => { const p = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    p.on('pageerror', e => loi.push(q + ' ' + String(e.message).slice(0, 160)));
    await p.route(u => !u.href.startsWith(CONG), r => r.abort());
    await p.goto(CONG + '/' + q, { waitUntil: 'load' });
    await p.waitForFunction(() => typeof window.__dbg === 'function' && window.__dbg('typeof enterGame') === 'function', null, { timeout: 90000 });
    await p.waitForTimeout(2600);
    await p.evaluate(() => window.__dbg('PROF = newProfile("QA-thu", Object.assign({}, PRESETS[0].look, {preset: PRESETS[0].n})); enterGame(); 1'));
    await p.waitForTimeout(4500); return p; };
  const res = {};
  try {
    for (const [ten, q] of [['bat', ''], ['tat', '?nov94']]) {
      const p = await mo(q); const dbg = c => p.evaluate(c => { try { return window.__dbg(c); } catch (e) { return 'ERR ' + e.message; } }, c);
      if (ten === 'bat') {
        ghi('V94.on bật', await dbg('typeof V94==="object"&&V94.on===true') === true, await dbg('typeof V94'));
        const k = await dbg('V94.khoi.length'); ghi('≥ 40 khối nổi', k >= 40, k);
        const c = await dbg('V94.cau.length'); ghi('có cầu nối', c > 200, c);
        ghi('quảng trường đi được', await dbg('v46Walk(V46L.CX,V46L.CY+200)') === true, '');
        ghi('ngoài khối là hư không', await dbg('v46Walk(V46L.CX+V46L.ISLAND+900,V46L.CY)') === false, '');
        ghi('mọi khu có chỗ đi được', await dbg('V46.Z.filter(z=>!v46Walk(((z.n.x0+z.n.x1)/2)|0,((z.n.y0+z.n.y1)/2)|0)).length') === 0, await dbg('V46.Z.filter(z=>!v46Walk(((z.n.x0+z.n.x1)/2)|0,((z.n.y0+z.n.y1)/2)|0)).map(z=>z.id)'));
        ghi('người chơi đứng được', await dbg('v46Walk(v46Pos(PLAYER)[0],v46Pos(PLAYER)[1])') === true, '');
        ghi('có điểm móc V94.hook', await dbg('Array.isArray(V94.hook.sau)&&Array.isArray(V94.hook.truoc)') === true, '');
        ghi('đã bọc v46Paint', await dbg('v46Paint.v94===true') === true, '');
      }
      for (const [n, sp] of [['rong', 9000], ['vua', 3600]]) {
        const r = await dbg(ANH(sp)); if (typeof r !== 'object') { ghi('chụp ' + n + ' ' + ten, false, r); continue; }
        fs.writeFileSync(path.join(OUT, n + (ten === 'tat' ? '-tat' : '') + '.png'), Buffer.from(r.u.split(',')[1].replace(/"/g, ''), 'base64'));
        res[n + ten] = { tr: +r.tr.toFixed(3), xanh: +r.xanh.toFixed(3), la: +r.la.toFixed(3), ms: Math.round(r.ms) };
      }
      await p.close();
    }
    const b = res.rongbat, t = res.rongtat;
    ghi('trời thấy rõ (xanh trời 15–70% ảnh rộng)', b && b.xanh >= .15 && b.xanh <= .7, b);
    ghi('đất còn nhiều (xanh lá ≥ 20%)', b && b.la >= .2, b);
    ghi('bản gốc không có trời (?nov94)', t && t.xanh < b.xanh * .5, t);
    ghi('vẽ nền không quá chậm (ms ảnh rộng < 4× bản gốc + 150)', b && t && b.ms < t.ms * 4 + 150, { bat: b && b.ms, tat: t && t.ms });
    ghi('0 lỗi JS', loi.length === 0, loi.slice(0, 3));
  } finally { await browser.close(); }
  const dat = muc.every(m => m.dat);
  fs.writeFileSync(path.join(OUT, 'ket-qua.json'), JSON.stringify({ dat, muc, res }, null, 1));
  for (const m of muc) console.log((m.dat ? '✔' : '✘') + ' ' + m.ten + (m.dat ? '' : '  → ' + m.so));
  console.log(dat ? 'ĐẠT' : 'TRƯỢT'); process.exit(dat ? 0 : 1);
})();
