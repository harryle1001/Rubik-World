// tools/lib/load-worker.mjs — Worker thread running a shard of Socket.io /island bots
// so 100-200 bots never starve a single client event loop.
import { parentPort, workerData } from 'worker_threads';
import { createRequire } from 'module';
import path from 'path';

const require = createRequire(import.meta.url);
const { ROOT, BASE, bots, durSec, spread } = workerData;
const ioClient = require(path.join(ROOT, 'node_modules/socket.io/client-dist/socket.io.js'));

const SHOP_ITEMS = [
  { id: 'acc-vong-cuom', gold: 8 },
  { id: 'hand-chong-chong', gold: 8 },
  { id: 'hat-tim', gold: 13 },
  { id: 'pet-ech', gold: 13 },
  { id: 'shoe-do', gold: 13 },
];

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function api(url, method, body, token) {
  const r = await fetch(BASE + url, {
    method,
    headers: Object.assign(
      { 'Content-Type': 'application/json' },
      token ? { Authorization: 'Bearer ' + token } : {}
    ),
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data };
}

async function run() {
  const errors = [];
  let connErrors = 0, ecoErrors = 0, ecoChecks = 0, ecoMismatches = 0;
  let txMove = 0, rxMove = 0, rxMoveBatches = 0, txEmo = 0, rxEmo = 0, txSay = 0, rxSay = 0;

  // Shared map across local bots in this worker; cross-worker samples are matched by parent via emitted stamps
  const sentStamps = []; // [sid, seq, hrtimeMs]
  const rxStamps = [];   // [sid, seq, hrtimeMs]
  let sampleCounter = 0;

  await Promise.all(bots.map(b => new Promise(resolve => {
    const sock = ioClient(BASE + '/island', {
      transports: ['websocket'],
      auth: { token: b.token },
      reconnection: false,
      timeout: 15000,
    });
    b.sock = sock;
    b.expOwn = new Set(b.expOwnList);
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    const timer = setTimeout(() => {
      connErrors++;
      if (errors.length < 10) errors.push(`join timeout(${b.name})`);
      finish();
    }, 15000);

    sock.on('connect_error', err => {
      connErrors++;
      if (errors.length < 10) errors.push(`connect_error(${b.name}): ${err.message}`);
      clearTimeout(timer);
      finish();
    });
    sock.on('connect', () => {
      b.id = sock.id;
      sock.emit('join', { name: b.name, hue: (b.idx * 37) % 360 });
    });
    sock.on('hello', () => {
      clearTimeout(timer);
      finish();
    });

    const handleMovePkt = pkt => {
      const [sid, _x, y] = pkt;
      if (sid === b.id) return;
      rxMove++;
      const seq = Math.round((y - 10) * 100);
      if (seq >= 0 && seq < 5000 && (sampleCounter++ % 4 === 0)) {
        rxStamps.push([sid, seq, Number(process.hrtime.bigint()) / 1e6]);
      }
    };
    sock.on('m', handleMovePkt);
    sock.on('mb', list => {
      rxMoveBatches++;
      if (Array.isArray(list)) for (let i = 0; i < list.length; i++) handleMovePkt(list[i]);
    });
    sock.on('emo', () => { rxEmo++; });
    sock.on('say', () => { rxSay++; });
    sock.on('disconnect', reason => {
      if (reason !== 'io client disconnect') connErrors++;
    });
  })));

  parentPort.postMessage({ type: 'joined', connected: bots.filter(b => b.id).length });

  // Wait for coordinator signal so all workers start steady-state simultaneously
  await new Promise(resolve => {
    parentPort.once('message', m => { if (m === 'go') resolve(); });
  });

  const moveTimers = [];
  const ecoPromises = [];
  const tStart = performance.now();

  for (let i = 0; i < bots.length; i++) {
    const b = bots[i];
    if (!b.sock || !b.sock.connected) continue;
    const offset = (i * 100 / Math.max(1, bots.length)) | 0;
    const t0 = setTimeout(() => {
      const iv = setInterval(() => {
        if (!b.sock.connected) return;
        b.angle += 0.12;
        b.x += Math.cos(b.angle) * 0.55;
        b.z += Math.sin(b.angle) * 0.55;
        const seq = b.seq++ % 5000;
        const y = +(10 + seq * 0.01).toFixed(2);
        sentStamps.push([b.id, seq, Number(process.hrtime.bigint()) / 1e6]);
        b.sock.emit('m', { x: b.x, y, z: b.z, r: b.angle, s: 5.5 });
        txMove++;

        if (b.seq % 45 === (i % 45)) {
          b.sock.emit('emo', b.seq % 20);
          txEmo++;
        }
        if (b.seq % 60 === (i % 60)) {
          b.sock.emit('say', { t: b.seq % 2 ? 'e' : 'p', i: b.seq % 8 });
          txSay++;
        }
      }, 100);
      moveTimers.push(iv);
    }, offset);
    moveTimers.push(t0);

    ecoPromises.push((async () => {
      await sleep(400 + (b.idx * 35) % Math.max(800, (durSec - 3) * 1000));
      const syncR = await api('/api/wallet/sync', 'POST', { d: 21 }, b.token);
      if (syncR.status !== 200 || !syncR.data.wallet) {
        ecoErrors++;
        if (errors.length < 10) errors.push(`wallet/sync(${b.name}): ${syncR.status}`);
        return;
      }
      b.expGold += 21 - (syncR.data.capped || 0);
      ecoChecks++;
      if (syncR.data.wallet.gold !== b.expGold) {
        ecoMismatches++;
        if (errors.length < 10) errors.push(`sync mismatch(${b.name}): ${syncR.data.wallet.gold} != ${b.expGold}`);
      }

      for (let k = 0; k < 2; k++) {
        const it = SHOP_ITEMS[(b.idx + k) % SHOP_ITEMS.length];
        const buyR = await api('/api/wallet/buy', 'POST', { id: it.id, cur: 'gold' }, b.token);
        if (buyR.status === 200 && buyR.data.wallet) {
          if (!b.expOwn.has(it.id)) {
            b.expGold -= it.gold;
            b.expOwn.add(it.id);
          }
          ecoChecks++;
          if (buyR.data.wallet.gold !== b.expGold || !buyR.data.wallet.own.includes(it.id)) {
            ecoMismatches++;
            if (errors.length < 10) errors.push(`buy mismatch(${b.name}): ${buyR.data.wallet.gold} != ${b.expGold}`);
          }
        } else if (buyR.status === 400 && buyR.data.wallet) {
          ecoChecks++;
          if (buyR.data.wallet.gold !== b.expGold) ecoMismatches++;
        } else {
          ecoErrors++;
          if (errors.length < 10) errors.push(`buy(${b.name}): ${buyR.status}`);
        }
      }

      // Duplicate buy test
      const firstIt = SHOP_ITEMS[b.idx % SHOP_ITEMS.length];
      const dupR = await api('/api/wallet/buy', 'POST', { id: firstIt.id, cur: 'gold' }, b.token);
      if (dupR.status !== 200 || !dupR.data.wallet) {
        ecoErrors++;
      } else {
        ecoChecks++;
        if (!dupR.data.already || dupR.data.wallet.gold !== b.expGold) ecoMismatches++;
      }

      // Tamper test via PUT /progress
      const progR = await api('/api/progress', 'PUT', {
        profile: { money: 999999, gems: 9999, own: ['cape-hong'], level: 5 },
        ls: { 'island.test': '1' },
      }, b.token);
      if (progR.status !== 200) {
        ecoErrors++;
      } else {
        const wCheck = await api('/api/wallet', 'GET', null, b.token);
        if (wCheck.status !== 200 || !wCheck.data.wallet) {
          ecoErrors++;
        } else {
          ecoChecks++;
          if (wCheck.data.wallet.gold !== b.expGold || wCheck.data.wallet.gems !== b.expGems || wCheck.data.wallet.own.includes('cape-hong')) {
            ecoMismatches++;
            if (errors.length < 10) errors.push(`tamper leak(${b.name})`);
          }
        }
      }
    })());
  }

  await sleep(durSec * 1000);
  for (const t of moveTimers) { clearTimeout(t); clearInterval(t); }
  await Promise.all(ecoPromises);
  const actualSec = (performance.now() - tStart) / 1000;

  // Final wallet audit
  await Promise.all(bots.map(async b => {
    const w = await api('/api/wallet', 'GET', null, b.token);
    if (w.status !== 200 || !w.data.wallet) { ecoErrors++; return; }
    ecoChecks++;
    if (w.data.wallet.gold !== b.expGold || w.data.wallet.gems !== b.expGems) {
      ecoMismatches++;
      if (errors.length < 10) errors.push(`final audit(${b.name}): ${w.data.wallet.gold} != ${b.expGold}`);
    }
  }));

  for (const b of bots) { try { b.sock?.disconnect(); } catch {} }

  parentPort.postMessage({
    type: 'done',
    actualSec,
    txMove, rxMove, rxMoveBatches, txEmo, rxEmo, txSay, rxSay,
    connErrors, ecoErrors, ecoChecks, ecoMismatches,
    errors,
    sentStamps,
    rxStamps,
  });
}

run().catch(e => {
  parentPort.postMessage({ type: 'error', error: e.message });
  process.exit(1);
});
