// tools/lib/server-probe.cjs — Preload probe (only used by load-test-island.mjs) to report exact
// server process CPU %, memory (RSS / heapUsed / external), and event-loop lag p95 over IPC.
const { monitorEventLoopDelay } = require('perf_hooks');

const h = monitorEventLoopDelay({ resolution: 10 });
h.enable();

let prevCpu = process.cpuUsage();
let prevTime = process.hrtime.bigint();

setInterval(() => {
  const now = process.hrtime.bigint();
  const elapsedUs = Number(now - prevTime) / 1000;
  const cpu = process.cpuUsage(prevCpu);
  prevCpu = process.cpuUsage();
  prevTime = now;
  const cpuPct = elapsedUs > 0 ? ((cpu.user + cpu.system) / elapsedUs) * 100 : 0;
  const mem = process.memoryUsage();
  const elP95Ms = h.percentile(95) / 1e6;
  const elMaxMs = h.max / 1e6;
  h.reset();
  if (typeof process.send === 'function') {
    process.send({
      type: 'probe',
      ts: Date.now(),
      cpuPct: +cpuPct.toFixed(2),
      rssMB: +(mem.rss / 1048576).toFixed(2),
      heapUsedMB: +(mem.heapUsed / 1048576).toFixed(2),
      heapTotalMB: +(mem.heapTotal / 1048576).toFixed(2),
      externalMB: +(mem.external / 1048576).toFixed(2),
      elP95Ms: +elP95Ms.toFixed(2),
      elMaxMs: +elMaxMs.toFixed(2),
    });
  }
}, 1000).unref();
