// v77n · Thử tầng mạng với Firebase Emulator (không đụng Firebase thật).
// Cần: firebase emulators (database 9000, firestore 8080, auth 9099) + node tools/build/serve.js . 8754
// Dùng: NET=rtdb|fs N=4 SKEW=180000 BRIDGE=/đường/fb-bridge.js SDK=/thư/mục/sdk node tools/qa/v77n-net.js
// In ra: lượt ghi/đọc mỗi phút (đi / đứng), thời gian thấy nhau, thời gian biến mất khi tắt tab, FPS, lỗi console.
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const NET = process.env.NET || 'rtdb', N = +process.env.N || 4, SKEW = +process.env.SKEW || 0;
const URL = process.env.QA_URL || 'http://localhost:8754/index.html';
const SDK = process.env.SDK, BRIDGE = process.env.BRIDGE, OVERLAY = path.join(__dirname, '../../net/fb-rtdb-room.js');
// fb-bridge bản thật → nối vào emulator + đếm lượt đọc/ghi Firestore
const bridge = fs.readFileSync(BRIDGE, 'utf8')
  .replace("projectId: 'haquan-rubikschool-2d'", "projectId: 'demo-hq'")
  .replace("fs.settings({ experimentalForceLongPolling: true });", "fs.settings({ experimentalForceLongPolling: true }); fs.useEmulator('localhost', 8080); auth.useEmulator('http://localhost:9099', {disableWarnings:true}); window.__fsWrap && __fsWrap(firebase);");
const pre = `window.__fsStat = {w:0, r:0, d:0};
window.__fsWrap = fb => { const D = fb.firestore.DocumentReference.prototype, C = fb.firestore.CollectionReference.prototype, Q = fb.firestore.Query.prototype, S = __fsStat;
  const s0 = D.set, d0 = D.delete, a0 = C.add, o0 = Q.onSnapshot;
  const rt = r => /^rt_/.test(r.path || '');
  D.set = function(){ if(rt(this)) S.w++; return s0.apply(this, arguments); }; D.delete = function(){ if(rt(this)) S.d++; return d0.apply(this, arguments); }; C.add = function(){ if(rt(this)) S.w++; return a0.apply(this, arguments); };
  Q.onSnapshot = function(...a){ const i = a.findIndex(f => typeof f === 'function'); const f = a[i]; a[i] = s => { try { S.r += s.docChanges().filter(c => c.type !== 'removed' && /^rt_/.test(c.doc.ref.path)).length; } catch(e){} return f(s); }; return o0.apply(this, a); }; };
${SKEW ? `(() => { const k = ${SKEW} * (Math.random() < .5 ? -1 : 1) * Math.random(); const n0 = Date.now; Date.now = () => n0() + k; window.__skew = k; })();` : ''}
${NET === 'rtdb' ? `window.HQ_RTDB_EMU = '${process.env.FALLBACK ? 'localhost:9555' : 'localhost:9000'}'; window.HQ_RTDB_URL = 'https://demo-hq-default-rtdb.firebaseio.com';` : ''}`;

async function player(b, i){
  const ctx = await b.newContext({viewport:{width:900, height:600}, deviceScaleFactor:1});
  await ctx.route(/gstatic\.com\/firebasejs\/10\.12\.2\/(.*)$/, r => r.fulfill({path:path.join(SDK, r.request().url().split('/').pop()), contentType:'text/javascript'}));
  await ctx.route(/\/index\.html(\?.*)?$/, async r => { const res = await r.fetch(); let h = await res.text();
    h = h.replace('<head>', () => '<head><script>' + pre + '</script><script>' + bridge + '</script>' + (NET === 'rtdb' ? '<script>' + fs.readFileSync(OVERLAY, 'utf8') + '</script>' : ''));
    r.fulfill({response:res, body:h, headers:Object.assign({}, res.headers(), {'content-length':String(Buffer.byteLength(h)), 'content-encoding':''})}); });
  if(process.env.OLD) await ctx.route(/v77n-net\.js/, r => r.fulfill({body:'function v77nInit(){}', contentType:'text/javascript'}));
  const p = await ctx.newPage(), logs = [];
  p.on('console', m => { if(m.type() === 'error' || m.type() === 'warning'){ const s = m.text(); if(process.env.VERBOSE) console.log('   [log]', s.slice(0, 300)); if(!/AudioContext|emulator|Firestore \(|preload|v61l: danh sách|ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED|WebChannelConnection|Could not reach Cloud Firestore|Permissions policy violation: unload/i.test(s)) logs.push(s.slice(0, 400)); } });
  p.on('pageerror', e => logs.push('PAGEERR ' + e.message));
  await p.goto(URL); await p.waitForFunction(() => typeof window.__dbg === 'function', null, {timeout:60000}); await p.waitForTimeout(1500);
  const name = 'net' + i + Math.random().toString(36).slice(2, 5);
  if(await p.isVisible('#lgName').catch(() => false)){ await p.fill('#lgName', name); await p.fill('#lgPass', 'qa12345'); await p.click('#lgNew'); await p.waitForTimeout(2500); }
  const go = p.getByText('Vào game', {exact:true}); if(await go.isVisible().catch(() => false)){ await go.click(); await p.waitForTimeout(1500); }
  for(let k = 0; k < 4; k++) await p.evaluate(() => window.__dbg("try{ if(openModal) closeModal(openModal) }catch(e){}")).catch(() => {});
  await p.evaluate(() => window.__dbg("try{ onlineHello() }catch(e){}"));
  return {ctx, p, logs, name};
}
const dbg = (p, c) => p.evaluate(c => window.__dbg(c), c);
// đặt người chơi ở gần nhau (sân trường), đi qua lại bằng phím
const place = (p, i) => dbg(p, `PLAYER.x = 900 + ${i}*40; PLAYER.y = 600; PLAYER.visible = true; 'ok'`);
const stat = p => p.evaluate(() => ({fs:window.__fsStat, net:window.__hqNet ? Object.assign({}, window.__hqNet) : null, sends:window.__v77n ? window.__v77n.sends : null, mode:window.__hqNet ? window.__hqNet.mode : 'firestore'}));
const sees = (p, name) => dbg(p, `(ONLINE.peers || []).some(q => q.presence && q.presence.n === ${JSON.stringify(name)} && q.presence.x != null)`);
const seenAt = (p, name) => dbg(p, `(() => { const q = (ONLINE.peers || []).find(q => q.presence && q.presence.n === ${JSON.stringify(name)}); return q ? [Math.round(q.presence.x), Math.round(q.presence.y)] : null; })()`);

(async () => {
  const b = await chromium.launch({args:['--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessRespectPreflightResults,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights']}), P = [];
  for(let i = 0; i < N; i++) P.push(await player(b, i));
  for(let i = 0; i < N; i++) await place(P[i].p, i);
  // 1) thấy nhau 2 chiều
  const t0 = Date.now(); let all = false;
  while(Date.now() - t0 < 40000){ let ok = true; for(let i = 0; i < N && ok; i++) for(let j = 0; j < N && ok; j++) if(i !== j && !(await sees(P[i].p, P[j].name))) ok = false; if(ok){ all = true; break; } await P[0].p.waitForTimeout(250); }
  console.log(`[${NET}] N=${N} thấy nhau 2 chiều: ${all ? 'CÓ' : 'KHÔNG'} sau ${((Date.now() - t0)/1000).toFixed(1)}s`);
  console.log('  mode lúc đầu:', (await Promise.all(P.map(x => stat(x.p)))).map(v => v.mode).join(','), (await Promise.all(P.map(x => x.p.evaluate(() => typeof window.__hqNet + '/' + (window.HQFB && typeof HQFB.ready))))).join(','));
  // 2) đứng yên 30s → lượt ghi/đọc
  await P[0].p.waitForTimeout(3000);
  let s0 = await Promise.all(P.map(x => stat(x.p))); await P[0].p.waitForTimeout(30000); let s1 = await Promise.all(P.map(x => stat(x.p)));
  const rate = (a, b2, k, sec) => (b2.reduce((s, v, i) => s + (k(v) - k(a[i])), 0)/P.length*60/sec).toFixed(1);
  const W = v => NET === 'rtdb' ? v.net.writes : v.fs.w + v.fs.d, Rd = v => NET === 'rtdb' ? v.net.fastIn + v.net.slowIn + v.net.evIn : v.fs.r, By = v => v.net ? v.net.bytesUp : 0;
  console.log(`  ĐỨNG: ghi ${rate(s0, s1, W, 30)}/phút/người · nhận ${rate(s0, s1, Rd, 30)}/phút/người`);
  // 3) tất cả cùng đi 30s (giữ phím mũi tên, đổi hướng mỗi 2s)
  s0 = await Promise.all(P.map(x => stat(x.p)));
  const walk = P.map(async (x, i) => { const t = Date.now(); let k = i % 2 ? 'ArrowLeft' : 'ArrowRight'; while(Date.now() - t < 30000){ await x.p.keyboard.down(k); await x.p.waitForTimeout(2000); await x.p.keyboard.up(k); k = k === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft'; } });
  // đo độ trễ: vị trí thật của P0 so với cái P1 thấy
  const lat = []; const meas = (async () => { const t = Date.now(); while(Date.now() - t < 28000){ const a = await dbg(P[0].p, '[PLAYER.x, Date.now()]'); const seen = await dbg(P[1].p, `(() => { const q = (ONLINE.peers||[]).find(q => q.presence && q.presence.n === ${JSON.stringify(P[0].name)}); return q ? q.presence.x : null })()`); if(seen != null) lat.push(Math.abs(a[0] - seen)); await P[0].p.waitForTimeout(400); } })();
  await Promise.all(walk.concat([meas]));
  s1 = await Promise.all(P.map(x => stat(x.p)));
  const sp = await dbg(P[0].p, 'PLAYER.speed || 95');
  console.log(`  ĐI: ghi ${rate(s0, s1, W, 30)}/phút/người · nhận ${rate(s0, s1, Rd, 30)}/phút/người${NET === 'rtdb' ? ` · gửi lên ~${rate(s0, s1, By, 30)} byte/phút/người` : ''} · lệch vị trí trung bình ${(lat.reduce((a, c) => a + c, 0)/Math.max(1, lat.length)).toFixed(0)}px (tốc độ ${sp}px/s)`);
  // 4) FPS khi có bạn đi trên màn hình
  const fps = await P[1].p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; if(performance.now() - t < 3000) requestAnimationFrame(f); else r(n/3); }; requestAnimationFrame(f); }));
  console.log(`  FPS (máy P1, ${N - 1} bạn trong màn): ${fps.toFixed(0)}`);
  // 5) tắt tab P[N-1] → bao lâu người khác thấy biến mất
  const gone = P[N - 1]; await gone.ctx.close(); const tg = Date.now(); let left = -1;
  while(Date.now() - tg < 120000){ if(!(await sees(P[0].p, gone.name))){ left = (Date.now() - tg)/1000; break; } await P[0].p.waitForTimeout(250); }
  console.log(`  Tắt tab → biến mất sau: ${left < 0 ? '>120' : left.toFixed(1)}s`);
  // 6) mất mạng & kết nối lại (P0 offline 8s)
  if(N > 2){ await P[0].ctx.setOffline(true); await P[0].p.waitForTimeout(8000); await P[0].ctx.setOffline(false); const tr = Date.now(); let back = -1;
    await dbg(P[0].p, 'PLAYER.x += 60; posPresence(); 1');
    while(Date.now() - tr < 60000){ const a = await dbg(P[0].p, 'Math.round(PLAYER.x)'); const s = await seenAt(P[1].p, P[0].name); if(s && Math.abs(s[0] - a) < 8){ back = (Date.now() - tr)/1000; break; } await P[0].p.waitForTimeout(250); }
    console.log(`  Mất mạng 8s rồi có lại → bạn thấy vị trí mới sau: ${back < 0 ? '>60' : back.toFixed(1)}s`); }
  if(NET === 'rtdb'){ const sec = await P[0].p.evaluate(async other => { const db = firebase.app().database(window.HQ_RTDB_URL), out = {};
      const t = async (k, f) => { try { await f(); out[k] = 'ĐƯỢC GHI (lỗi!)'; } catch(e){ out[k] = /permission/i.test(e.code || e.message) ? 'bị chặn ✓' : String(e.code || e.message); } };
      await t('ghi đè bạn khác', () => db.ref('r1/pr/' + other).set({u:'x', p:{n:'hack'}, t:Date.now()}));
      await t('giả vị trí bạn khác', () => db.ref('r1/pos/0_0/' + other).set('1,1,1,0,0,0,'));
      await t('ghi ngoài r1', () => db.ref('hack').set(1));
      await t('tên quá dài', () => db.ref('r1/pr/' + window.__hqNet.peer).update({'p/n':'x'.repeat(40)}));
      return out; }, (global.OTHER = await P[1].p.evaluate(() => window.__hqNet.peer)));
    console.log('  Luật bảo mật:', JSON.stringify(sec)); }
  const errs = P.slice(0, N - 1).flatMap(x => x.logs); const real = errs.filter(e => !/failed: permission_denied/.test(e) || !(/\/hack|\/r1\/pos\/0_0\/|update at/.test(e) || (global.OTHER && e.includes(global.OTHER)))); console.log(`  Lỗi console: ${real.length} (bỏ qua ${errs.length - real.length} cảnh báo do chính bài thử bảo mật cố ý gây ra)`, real.slice(0, 6));
  const m = await Promise.all(P.slice(0, N - 1).map(x => stat(x.p))); console.log('  mode:', m.map(v => v.mode).join(','), SKEW ? `· lệch đồng hồ ±${SKEW/60000} phút` : '');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
