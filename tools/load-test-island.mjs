// tools/load-test-island.mjs — Multi-worker Node.js load test for Socket.io /island & Economy integrity.
// Spawns worker threads (<= 40 bots/worker) so bot event loops never bottleneck at 100-200 bots.
import { Worker } from 'worker_threads';
import { fork } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, def) => {
  const hit = process.argv.find(a => a.startsWith('--' + k + '='));
  return hit ? hit.slice(k.length + 3) : def;
};
const BOTS_LIST = arg('bots', '25,50,100,200').split(',').map(Number).filter(Boolean);
const DUR_SEC = +arg('dur', '10');
const PORT = +arg('port', '3688');
const SPREAD = arg('spread', 'hubs');
const SOAK_SEC = +arg('soakSec', '0');
const JSON_OUT = arg('json', '');
const EXTERNAL_URL = arg('url', '');
const BASE = EXTERNAL_URL || `http://127.0.0.1:${PORT}`;
const BOTS_PER_WORKER = 35;

const HUBS = [
  [0, 10],
  [180, -240],
  [-320, 210],
  [420, 380],
  [-450, -390],
];

const sleep = ms => new Promise(r => setTimeout(r, ms));
const maxOf = arr => {
  if (!arr.length) return 0;
  let m = arr[0];
  for (let i = 1; i < arr.length; i++) if (arr[i] > m) m = arr[i];
  return m;
};
const pct = (arr, p) => {
  if (!arr.length) return 0;
  const s = Float64Array.from(arr).sort();
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
};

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

function startServer(dataDir) {
  return new Promise((resolve, reject) => {
    const child = fork(path.join(ROOT, 'server/index.js'), [], {
      cwd: ROOT,
      env: Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: dataDir }),
      execArgv: ['--disable-warning=ExperimentalWarning', '-r', path.join(ROOT, 'tools/lib/server-probe.cjs')],
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    });
    const samples = [];
    let ready = false;
    child.on('message', msg => { if (msg && msg.type === 'probe') samples.push(msg); });
    child.stdout.on('data', d => {
      if (!ready && d.toString().includes('Server game')) {
        ready = true;
        resolve({ child, samples });
      }
    });
    child.stderr.on('data', d => { if (!ready) process.stderr.write('[srv-err] ' + d.toString()); });
    child.on('exit', code => { if (!ready) reject(new Error('Server exited early with code ' + code)); });
    setTimeout(() => { if (!ready) reject(new Error('Server start timeout')); }, 15000);
  });
}

async function runStage(nBots, durSec, runTag, samples) {
  const errors = [];
  let authErrors = 0;

  // 1. Register/login accounts in small batches
  const bots = [];
  const AUTH_BATCH = 20;
  for (let i = 0; i < nBots; i += AUTH_BATCH) {
    const chunk = [];
    for (let j = i; j < Math.min(nBots, i + AUTH_BATCH); j++) {
      chunk.push((async idx => {
        const name = `lb${runTag.replace(/[^a-z]/gi, '').slice(0, 6)}u${idx}`;
        const pass = 'LoadTest123!';
        let r = await api('/api/auth/register', 'POST', { name, pass });
        if (r.status === 409) r = await api('/api/auth/login', 'POST', { name, pass });
        if (r.status !== 200 || !r.data.token) {
          authErrors++;
          if (errors.length < 15) errors.push(`auth(${name}): HTTP ${r.status} ${JSON.stringify(r.data)}`);
          return null;
        }
        const w = await api('/api/wallet', 'GET', null, r.data.token);
        if (w.status !== 200 || !w.data.wallet) {
          authErrors++;
          return null;
        }
        const hub = SPREAD === 'tight' ? HUBS[0] : HUBS[idx % HUBS.length];
        const ang = (idx * 2.39996) % (Math.PI * 2);
        const rad = SPREAD === 'tight' ? 5 + (idx % 20) : 5 + (idx % 35);
        return {
          idx,
          name,
          token: r.data.token,
          expGold: w.data.wallet.gold,
          expGems: w.data.wallet.gems,
          expOwnList: w.data.wallet.own || [],
          x: hub[0] + Math.cos(ang) * rad,
          z: hub[1] + Math.sin(ang) * rad,
          angle: ang,
          seq: 0,
        };
      })(j));
    }
    const res = await Promise.all(chunk);
    for (const b of res) if (b) bots.push(b);
  }

  // 2. Partition into worker threads
  const shards = [];
  for (let i = 0; i < bots.length; i += BOTS_PER_WORKER) shards.push(bots.slice(i, i + BOTS_PER_WORKER));

  const workerResults = [];
  let botsConnected = 0;
  const workers = shards.map(shard => {
    const w = new Worker(path.join(ROOT, 'tools/lib/load-worker.mjs'), {
      workerData: { ROOT, BASE, bots: shard, durSec, spread: SPREAD },
    });
    return w;
  });

  // Wait for all workers to finish joining
  await Promise.all(workers.map(w => new Promise((resolve, reject) => {
    w.once('message', m => {
      if (m.type === 'joined') { botsConnected += m.connected; resolve(); }
      else if (m.type === 'error') reject(new Error(m.error));
    });
    w.once('error', reject);
  })));

  // Let any tail join/scrypt activity settle for 1100 ms so CPU probe isolates steady-state
  await sleep(1100);
  const steadySampleStart = samples.length;

  const donePromises = workers.map(w => new Promise((resolve, reject) => {
    w.on('message', m => {
      if (m.type === 'done') { workerResults.push(m); resolve(); }
      else if (m.type === 'error') reject(new Error(m.error));
    });
    w.on('error', reject);
  }));

  for (const w of workers) w.postMessage('go');
  await Promise.all(donePromises);
  for (const w of workers) await w.terminate();

  // Compute latency distribution by matching sentStamps & rxStamps across workers
  // Build lookup of latest sent timestamp per (sid, seq) -> note seq wraps every 1000 (100s at 10Hz)
  const sentMap = new Map();
  for (const wr of workerResults) {
    for (const [sid, seq, t] of wr.sentStamps) {
      const k = `${sid}:${seq}`;
      if (!sentMap.has(k)) sentMap.set(k, t);
    }
  }
  const latencies = [];
  let latSeen = 0;
  for (const wr of workerResults) {
    for (const [sid, seq, tRx] of wr.rxStamps) {
      const tTx = sentMap.get(`${sid}:${seq}`);
      if (tTx === undefined) continue;
      const dt = tRx - tTx;
      if (dt >= 0 && dt < 10000) {
        latSeen++;
        if (latencies.length < 50000) latencies.push(dt);
        else {
          const idx = Math.floor(Math.random() * latSeen);
          if (idx < 50000) latencies[idx] = dt;
        }
      }
    }
  }

  let txMove = 0, rxMove = 0, rxMoveBatches = 0, txEmo = 0, rxEmo = 0, txSay = 0, rxSay = 0;
  let connErrors = 0, ecoErrors = 0, ecoChecks = 0, ecoMismatches = 0;
  let actualSec = 0;
  for (const wr of workerResults) {
    txMove += wr.txMove; rxMove += wr.rxMove; rxMoveBatches += wr.rxMoveBatches;
    txEmo += wr.txEmo; rxEmo += wr.rxEmo; txSay += wr.txSay; rxSay += wr.rxSay;
    connErrors += wr.connErrors; ecoErrors += wr.ecoErrors;
    ecoChecks += wr.ecoChecks; ecoMismatches += wr.ecoMismatches;
    if (wr.actualSec > actualSec) actualSec = wr.actualSec;
    for (const e of wr.errors) if (errors.length < 15) errors.push(e);
  }
  actualSec = actualSec || durSec;

  const stageSamples = samples.slice(steadySampleStart);
  const cpuArr = stageSamples.map(s => s.cpuPct);
  const rssArr = stageSamples.map(s => s.rssMB);
  const heapArr = stageSamples.map(s => s.heapUsedMB);
  const elArr = stageSamples.map(s => s.elP95Ms);
  const avg = a => (a.length ? +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(2) : 0);

  return {
    botsRequested: nBots,
    botsConnected,
    spread: SPREAD,
    durSec: +actualSec.toFixed(2),
    txPerSec: +((txMove + txEmo + txSay) / actualSec).toFixed(1),
    rxPerSec: +((rxMove + rxEmo + rxSay) / actualSec).toFixed(1),
    rxBatchesPerSec: +(rxMoveBatches / actualSec).toFixed(1),
    txMove, rxMove, txEmo, rxEmo, txSay, rxSay,
    latencySamples: latencies.length,
    latP50Ms: +pct(latencies, 50).toFixed(2),
    latP95Ms: +pct(latencies, 95).toFixed(2),
    latP99Ms: +pct(latencies, 99).toFixed(2),
    latMaxMs: +maxOf(latencies).toFixed(2),
    cpuAvgPct: avg(cpuArr),
    cpuMaxPct: +maxOf(cpuArr).toFixed(2),
    rssStartMB: rssArr[0] || 0,
    rssEndMB: rssArr[rssArr.length - 1] || 0,
    rssMaxMB: +maxOf(rssArr).toFixed(2),
    heapStartMB: heapArr[0] || 0,
    heapEndMB: heapArr[heapArr.length - 1] || 0,
    heapMaxMB: +maxOf(heapArr).toFixed(2),
    elP95MaxMs: +maxOf(elArr).toFixed(2),
    connErrors,
    authErrors,
    ecoErrors,
    ecoChecks,
    ecoMismatches,
    errors,
  };
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rubik-load-'));
  let srv = null;
  const samples = [];
  if (!EXTERNAL_URL) srv = await startServer(tmpDir);
  const activeSamples = srv ? srv.samples : samples;

  const out = { spread: SPREAD, stages: [], soak: null };
  const tag = Date.now().toString(36).replace(/[^a-z]/gi, 'a');
  try {
    for (const n of BOTS_LIST) {
      const r = await runStage(n, DUR_SEC, `${tag}${n}`, activeSamples);
      out.stages.push(r);
      console.log(
        `[bots=${r.botsConnected}/${r.botsRequested} ${SPREAD}] ` +
        `lat p50=${r.latP50Ms}ms p95=${r.latP95Ms}ms p99=${r.latP99Ms}ms | ` +
        `tx=${r.txPerSec}/s rx=${r.rxPerSec}/s (batches=${r.rxBatchesPerSec}/s) | ` +
        `CPU avg=${r.cpuAvgPct}% max=${r.cpuMaxPct}% ELp95=${r.elP95MaxMs}ms | ` +
        `RSS=${r.rssMaxMB}MB Heap=${r.heapMaxMB}MB | ` +
        `err(conn=${r.connErrors},auth=${r.authErrors},eco=${r.ecoErrors},mismatch=${r.ecoMismatches})`
      );
      if (r.errors.length) console.log('  sample errors:', r.errors.slice(0, 5));
      await sleep(1000);
    }

    if (SOAK_SEC > 0) {
      console.log(`[soak] Running ${SOAK_SEC}s stability check with 100 bots...`);
      const s = await runStage(100, SOAK_SEC, `${tag}sk`, activeSamples);
      out.soak = s;
      console.log(
        `[soak 100 bots ${SOAK_SEC}s] lat p50=${s.latP50Ms}ms p95=${s.latP95Ms}ms | ` +
        `CPU avg=${s.cpuAvgPct}% max=${s.cpuMaxPct}% | ` +
        `RSS ${s.rssStartMB}->${s.rssEndMB}MB (max ${s.rssMaxMB}MB) | ` +
        `Heap ${s.heapStartMB}->${s.heapEndMB}MB | err(conn=${s.connErrors},eco=${s.ecoErrors},mismatch=${s.ecoMismatches})`
      );
    }
  } finally {
    if (srv) srv.child.kill('SIGTERM');
    await sleep(400);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  if (JSON_OUT) {
    fs.mkdirSync(path.dirname(JSON_OUT), { recursive: true });
    fs.writeFileSync(JSON_OUT, JSON.stringify(out, null, 2));
  }
}

main().catch(e => { console.error(e); process.exit(1); });
