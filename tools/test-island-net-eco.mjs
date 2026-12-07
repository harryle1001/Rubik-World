// tools/test-island-net-eco.mjs — Functional & edge-case integration tests for /island AOI, batching,
// block isolation, and server-authoritative economy invariants under concurrency.
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ioClient = require(path.join(ROOT, 'node_modules/socket.io/client-dist/socket.io.js'));

const BASE = (process.argv.find(a => a.startsWith('--url=')) || '--url=http://127.0.0.1:3688').slice(6);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT FAILED: ' + msg); };

async function api(p, method, body, token) {
  const r = await fetch(BASE + p, {
    method,
    headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}),
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}

async function reg(name) {
  const r = await api('/api/auth/register', 'POST', { name, pass: 'TestPass123!' });
  assert(r.status === 200 && r.data.token, `register ${name} failed: ${r.status} ${JSON.stringify(r.data)}`);
  return r.data;
}

function connectIsland(token, name) {
  return new Promise((resolve, reject) => {
    const s = ioClient(BASE + '/island', { transports: ['websocket'], auth: { token }, reconnection: false });
    const events = { mb: [], say: [], emo: [], left: [] };
    s.on('mb', list => events.mb.push(...(Array.isArray(list) ? list : [])));
    s.on('say', d => events.say.push(d));
    s.on('emo', d => events.emo.push(d));
    s.on('left', id => events.left.push(id));
    s.on('connect', () => s.emit('join', { name, hue: 120 }));
    s.on('hello', d => resolve({ sock: s, id: s.id, hello: d, events }));
    s.on('connect_error', reject);
    setTimeout(() => reject(new Error('connect timeout ' + name)), 8000);
  });
}

async function main() {
  const tag = Date.now().toString(36).replace(/[^a-z]/gi, 'a').slice(0, 6);

  // 1. Economy tamper before GET /wallet + edge cases + concurrent buy race
  const u1 = await reg(`ecoa${tag}`);
  const tamper = await api('/api/progress', 'PUT', { profile: { money: 88888, gems: 999, own: ['cape-hong'] }, ls: {} }, u1.token);
  assert(tamper.status === 200, 'PUT /progress should succeed');
  const w1 = await api('/api/wallet', 'GET', null, u1.token);
  assert(w1.data.wallet.gold === 34 && w1.data.wallet.gems === 0 && !w1.data.wallet.own.includes('cape-hong'),
    'PUT /progress before wallet init must NOT inflate gold/gems/own: ' + JSON.stringify(w1.data.wallet));

  const badSync = await api('/api/wallet/sync', 'POST', { d: 'Infinity' }, u1.token);
  assert(badSync.status === 400, 'Infinity sync should return 400');

  const protoBuy = await api('/api/wallet/buy', 'POST', { id: 'constructor', cur: 'gold' }, u1.token);
  assert(protoBuy.status === 404, 'prototype key buy should return 404');

  // u1 has 34 gold. Fire 3 concurrent buys costing 21 gold each -> only 1 can succeed!
  const race = await Promise.all([
    api('/api/wallet/buy', 'POST', { id: 'cape-do', cur: 'gold' }, u1.token),
    api('/api/wallet/buy', 'POST', { id: 'cape-lam', cur: 'gold' }, u1.token),
    api('/api/wallet/buy', 'POST', { id: 'cape-luc', cur: 'gold' }, u1.token),
  ]);
  const okCount = race.filter(r => r.status === 200).length;
  assert(okCount === 1, `expected exactly 1 buy to succeed with 34 gold, got ${okCount}`);
  const wAfter = await api('/api/wallet', 'GET', null, u1.token);
  assert(wAfter.data.wallet.gold === 13, `expected 34-21=13 gold left, got ${wAfter.data.wallet.gold}`);
  console.log('PASS: Economy tamper, prototype guard, and concurrent buy race.');

  // 2. Spatial AOI + batching + block isolation
  const uA = await reg(`aoia${tag}`);
  const uB = await reg(`aoib${tag}`);
  const uC = await reg(`aoic${tag}`);
  const [A, B, C] = await Promise.all([
    connectIsland(uA.token, `aoia${tag}`),
    connectIsland(uB.token, `aoib${tag}`),
    connectIsland(uC.token, `aoic${tag}`),
  ]);

  // Place A & B near (20, 20), C far away at (600, 600)
  A.sock.emit('m', { x: 20, y: 1, z: 20, r: 0, s: 5 });
  B.sock.emit('m', { x: 25, y: 1, z: 25, r: 0, s: 5 });
  C.sock.emit('m', { x: 600, y: 1, z: 600, r: 0, s: 5 });
  await sleep(250);
  A.events.mb.length = 0; B.events.mb.length = 0; C.events.mb.length = 0;

  A.sock.emit('m', { x: 21, y: 1, z: 20, r: 0, s: 5 });
  A.sock.emit('emo', 3);
  A.sock.emit('say', { t: 'p', i: 0 });
  await sleep(250);

  assert(B.events.mb.some(p => p[0] === A.id), 'Near player B must receive batched mb from A');
  assert(B.events.emo.some(p => p[0] === A.id), 'Near player B must receive emo from A');
  assert(B.events.say.some(p => p.id === A.id), 'Near player B must receive say from A');
  assert(!C.events.mb.some(p => p[0] === A.id), 'Far player C (>500m) must NOT receive mb from A');
  assert(!C.events.emo.some(p => p[0] === A.id), 'Far player C must NOT receive emo from A');
  assert(!C.events.say.some(p => p.id === A.id), 'Far player C must NOT receive say from A');

  // Block isolation: B blocks A -> B stops receiving A's moves/emo/say
  B.sock.emit('block', { sid: A.id });
  await sleep(150);
  B.events.mb.length = 0; B.events.emo.length = 0; B.events.say.length = 0;
  A.sock.emit('m', { x: 22, y: 1, z: 21, r: 0, s: 5 });
  await sleep(500);
  A.sock.emit('emo', 4);
  A.sock.emit('say', { t: 'p', i: 1 });
  await sleep(200);
  assert(!B.events.mb.some(p => p[0] === A.id), 'After block, B must NOT receive mb from A');
  assert(!B.events.emo.some(p => p[0] === A.id), 'After block, B must NOT receive emo from A');
  assert(!B.events.say.some(p => p.id === A.id), 'After block, B must NOT receive say from A');

  console.log('PASS: Spatial AOI filtering (100m cell / 3x3), batching (mb), and block isolation.');

  A.sock.disconnect(); B.sock.disconnect(); C.sock.disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
