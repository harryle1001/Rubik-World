// tools/feel-chart.mjs — vẽ ảnh so sánh trước/sau từ feel-audit (docs/shots/gd-feel/feel-<a>.json, feel-<b>.json) → <out>/feel-chart.png
import fs from 'fs'; import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const D = process.argv[2] || 'docs/shots/gd-feel', A = JSON.parse(fs.readFileSync(`${D}/feel-truoc.json`)), B = JSON.parse(fs.readFileSync(`${D}/feel-sau.json`));
const rows = [['Tăng tốc 80 % (đi, gồm 1 khung trễ)', A.walk.t80, B.walk.t80, 'ms', [150, 217]], ['Dừng 90 % (chạy)', A.run.t90, B.run.t90, 'ms', [0, 130]], ['Quay 180°', A.turn.t180, B.turn.t180, 'ms', [0, 300]],
  ['Rơi (đỉnh → đất)', A.jumpFull.down, B.jumpFull.down, 'ms', [0, 300]], ['Nhảy chạm 60 ms (cao)', A.jumpTap.h, B.jumpTap.h, 'm', [0, 0.8]], ['FOV thêm khi chạy', A.run.fovRun - A.run.fov0, B.run.fovRun - B.run.fov0, '°', [1.5, 9]],
  ['FOV thêm xe đạp', A.bike.fovAdd, B.bike.fovAdd, '°', [3, 9]], ['Joystick kéo 40 %', A.joy['0.4'], B.joy['0.4'], 'ga', [0.1, 0.25]]];
const ok = (v, [a, b]) => v >= a && v <= b, fm = v => v == null ? '—' : Math.abs(v) < 10 ? (+v).toFixed(2) : Math.round(v);
const html = `<body style="margin:0;font:15px system-ui;background:#0f1424;color:#eee;padding:21px"><h2 style="margin:0 0 13px;color:#ffe27a">Cảm giác chơi — trước / sau (feel-audit)</h2>
<table style="border-collapse:collapse;width:100%">${rows.map(([n, a, b, u, r]) => `<tr><td style="padding:6px 8px">${n}</td><td style="padding:6px;color:${ok(a, r) ? '#7fe08a' : '#ff8a7a'}">${fm(a)} ${u}</td><td>→</td><td style="padding:6px;color:${ok(b, r) ? '#7fe08a' : '#ff8a7a'};font-weight:700">${fm(b)} ${u}</td><td style="color:#99a">chuẩn ${r[0]}–${r[1]}</td></tr>`).join('')}</table></body>`;
const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 760, height: 420 } }); await pg.setContent(html); await pg.screenshot({ path: `${D}/feel-chart.png` }); await br.close(); console.log(`${D}/feel-chart.png`);
