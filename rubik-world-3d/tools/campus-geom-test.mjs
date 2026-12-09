// tools/campus-geom-test.mjs — KIỂM HÌNH HỌC GĐ 2 (docs/gd2-truong-x5.md bản 3), thuần Node, KHÔNG cần trình duyệt/máy chủ.
// Chạy: node tools/campus-geom-test.mjs        (thoát 1 nếu có điều kiện hình học sai)
// Dùng số của tài liệu (không phụ thuộc layout.js đã có CAMPUS_N hay chưa) + RADIALS/vòng xuyến THẬT của layout.js.
import { BLOCKS, RADIALS, RING_ROAD_R, ROAD_W, PHI, PI, zoneAngle } from '../client/js/island/layout.js';

const D = PI / 180, A = BLOCKS[0].r;                 // A = [x0, z0, x1, z1]
const C = { zEdge: A[1], rMax: 81, r0: 68, rCourt: 68, a0: -120 * D, a1: -60 * D, bays: 13, tholos: [-126.4, -53.6], tholosR: 6.5, rTholos: 74.5, fountainZ: -56.9 };
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('SAI  ' + m); } else console.log('đạt  ' + m); };

// 1. Ràng buộc của code hiện có
ok(Math.abs(A[1] + 39) < 1e-9 && Math.abs(A[0] + 71.9) < 1e-9, `khối A z0 = ${A[1]}, x0 = ${A[0]}`);
ok(RING_ROAD_R - ROAD_W / 2 === 89.5, 'mép trong đường vòng r = 89,5');
const R0 = k => RADIALS[k].r0;
ok(R0(0) === 39.5 && R0(1) === 55.5 && R0(7) === 55.5, `RADIALS giữ nguyên: r0 k0/k1/k7 = ${R0(0)}/${R0(1)}/${R0(7)}`);
ok(R0(2) === 72, 'RADIALS[2] (đông, z = 0) không bị campus chạm (campus chỉ z ≤ −39)');

// 2. Mọi công trình r ≤ 81 (mái vòm/phào chỉ nhô tối đa 0,4 m) và z ≤ −39; cách hàng cây ngoài (r = 87,3) ≥ 5
ok(C.rTholos + C.tholosR <= C.rMax + 1e-9, `tholos: r ngoài cùng = ${C.rTholos + C.tholosR} ≤ 81`);
const tho = C.tholos.map(d => [C.rTholos * Math.cos(d * D), C.rTholos * Math.sin(d * D)]);
ok(tho.every(([, z]) => z + C.tholosR <= C.zEdge), `tholos nằm hẳn z ≤ −39 (z = ${tho[0][1].toFixed(2)}, mép nam ${(tho[0][1] + C.tholosR).toFixed(2)})`);
ok(87.3 - (C.rMax + 0.4) >= 5, 'cách hàng cây trong r = 87,3 ≥ 5 m kể cả mái vòm nhô 0,4');

// 3. Tholos không đè đại lộ chéo k=1/k=7 (tim ±2,5) và không đè đầu cung
const distRay = ([x, z], th) => { const c = Math.cos(th), s = Math.sin(th); return Math.abs(-x * s + z * c); };
for (const [i, k] of [[0, 7], [1, 1]]) ok(distRay(tho[i], zoneAngle(k)) - C.tholosR >= ROAD_W / 2 + 1.5, `tholos ${i ? 'đông' : 'tây'} cách mép đường k=${k} = ${(distRay(tho[i], zoneAngle(k)) - C.tholosR - ROAD_W / 2).toFixed(2)} m ≥ 1,5`);
const endPt = a => [C.rTholos * Math.cos(a), C.rTholos * Math.sin(a)];
const gapW = Math.hypot(tho[0][0] - endPt(C.a0)[0], tho[0][1] - endPt(C.a0)[1]) - C.tholosR;
ok(gapW >= 1.5, `khe tholos ↔ đầu cung = ${gapW.toFixed(2)} m ≥ 1,5 (thông thuỷ đi được)`);

// 4. Cung 13 nhịp: nhịp giữa trùng trục bắc θ = −90° và rộng ≥ đường (5 m)
const bayAng = (C.a1 - C.a0) / C.bays, mid = C.a0 + 6.5 * bayAng, bayW = C.rCourt * bayAng;
ok(Math.abs(mid + PI / 2) < 1e-9, 'nhịp thứ 7 nằm đúng trục θ = −90° (đường k=0)');
ok(bayW >= ROAD_W, `nhịp rộng ${bayW.toFixed(3)} m ≥ ${ROAD_W} m`);

// 5. Diện tích (tích phân lưới 0,25 m)
let north = 0, court = 0, exe = 0;
for (let x = -82; x <= 82; x += 0.25) for (let z = -82; z < C.zEdge; z += 0.25) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x);
  if (r <= C.rMax) north += 0.0625;
  if (r <= C.rCourt && a >= -3 * PI / 4 && a <= -PI / 4 && Math.abs(x + z) / Math.SQRT2 >= ROAD_W / 2 && Math.abs(x - z) / Math.SQRT2 >= ROAD_W / 2) court += 0.0625;
  if (r >= C.r0 && r <= C.rMax && a >= C.a0 && a <= C.a1) exe += 0.0625;
}
const aOld = (71.9 - (-56.9)) * (24 - (-39));       // 8 114,4: phần khối A (bỏ sân đón tây X −71,9..−56,9 và dải biển Z 24..39)
const campus = aOld + north, yard = court + 337;
ok(campus >= 12000, `khuôn viên = ${campus.toFixed(0)} m² ≥ 12 000 (×${(campus / 2400).toFixed(2)} so với lõi 2 400)`);
ok(yard >= 1685, `sân trường = ${yard.toFixed(0)} m² ≥ 1 685 (×${(yard / 337).toFixed(2)} so với 337)`);
ok(Math.abs(exe - 1014) < 10, `sàn dinh thự = ${exe.toFixed(0)} m²/tầng (≈ 1 014)`);

// 6. Đài phun nước ở điểm vàng của trục sân: z = −39 − (1/φ)(68 − 39)
const gz = -39 - (68 - 39) / PHI;
ok(Math.abs(gz - C.fountainZ) < 0.05, `đài phun z = ${gz.toFixed(2)} ≈ ${C.fountainZ}`);

console.log(bad ? `\n${bad} điều kiện SAI` : '\nTất cả đạt'); process.exit(bad ? 1 : 0);
