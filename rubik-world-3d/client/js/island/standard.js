// standard.js — CHUẨN CHUNG TOÀN THẾ GIỚI (docs/world-standard.md). Mọi khu (trường, thị trấn, làng chài, hải đăng, Học viện,
// Phố Phép Thuật, vùng mới, ga tàu…) lấy số đo kiến trúc + bảng màu + vật liệu từ đây → một hòn đảo liền mạch, không rời rạc.
// Dùng:  import { MOD, floorY, doorSize, winSize, roofRise, BIOME, ROADS, mat, matV, PAL, shade } from './standard.js';
// Muốn lệch chuẩn: sửa file này + docs/world-standard.md trong 1 commit riêng (không tự đặt số mới trong file khu).
import { PHI } from './layout.js';
export { PAL, mat, matV, shade, PHI_GOLD } from './sample/palette.js';

const P2 = PHI * PHI, P3 = P2 * PHI, P4 = P3 * PHI, P5 = P4 * PHI;

// ---------- 1. HỆ MÔ-ĐUN KIẾN TRÚC (mét) ----------
export const MOD = {
  floor: 3.4,                 // cao 1 tầng (sàn → sàn) ≈ 2φ + 1/φ
  plinth: 0.55,               // chân tường đá (≈ 3,4 / φ⁴ + bậc) — màu stoneWarm
  cornice: 3.4 / P4,          // gờ/phào giữa tầng dày ≈ 0,5 m … nhô 3,4/φ⁵ ≈ 0,31 m
  corniceOut: 3.4 / P5,
  wall: 0.3,                  // dày tường ngoài
  bay: 2.1,                   // nhịp cửa sổ (tâm → tâm) = rộng cửa sổ × φ² (0,8 × 2,618)
  door: { w: 0.8, h: 2.1 },          // cửa đơn: cao : rộng = φ² (2,1 / 0,8 ≈ 2,618)
  door2: { w: 1.6, h: 2.6 },         // cửa đôi / cổng phụ: cao : rộng = φ
  window: { w: 0.8, h: 1.3, sill: 0.9 },   // cửa sổ: cao : rộng = φ, bệ cao 0,9 m
  arch: { k: PHI },           // vòm: cao chân vòm : rộng lòng = φ; đỉnh vòm bán nguyệt (π)
  roofPitch: Math.atan(1 / PHI),     // dốc mái ≈ 31,7°
  eave: 1 / P3,               // đua mái = 0,236 × rộng nhà
  step: { h: 0.15, d: 0.15 * P2 },   // bậc thềm 0,15 × 0,39 m; số bậc 3 · 5 · 8 · 13
  rail: 0.9,                  // lan can / tay vịn cao 0,9 m (an toàn trẻ em ≥ 0,9)
  bevel: { big: 0.08, mid: 0.04 },   // vát cạnh: khối ≥ 2 m · khối 0,5–2 m
  facadeRatio: PHI,           // mặt tiền rộng : cao = φ (13 × 8 m)
  maxFloors: { town: 3, village: 2, coast: 2, academy: 8 },   // số tầng tối đa theo kiểu khu (lâu đài là ngoại lệ §9 style-guide)
};
/** cao độ sàn tầng n (0 = trệt) so với nền công trình */
export const floorY = n => MOD.plinth + n * MOD.floor;
/** cao mái (đỉnh − chân mái) theo bề rộng nhà, dốc atan(1/φ) */
export const roofRise = span => span / 2 / PHI;
/** đua mái theo bề rộng nhà */
export const eaveOf = span => span * MOD.eave;
export const doorSize = (double = false) => double ? MOD.door2 : MOD.door;
export const winSize = () => MOD.window;
/** số nhịp cửa sổ vừa một bức tường dài L (chừa 2 đầu ≥ ½ nhịp) */
export const bays = L => Math.max(1, Math.floor((L - MOD.bay * 0.5) / MOD.bay));

// ---------- 2. VÙNG ĐẤT & CHUYỂN TIẾP (terrain.js, khu mới) ----------
// Thứ tự chuyển tiếp: nước → cát ướt → cát → đồng cỏ khô → cỏ → rừng; đá chỉ ở dốc > 35° / mỏm biển.
// Độ rộng dải chuyển tiếp theo Fibonacci: cát 8 m · đồng cỏ 5 m · bìa rừng 13 m (không cắt thẳng).
export const BIOME = {
  order: ['sandWet', 'sand', 'meadow', 'grass', 'forest'],
  band: { sand: 8, meadow: 5, forestEdge: 13, rockSlope: 35 * Math.PI / 180 },
};

// ---------- 3. ĐƯỜNG & LỐI ĐI (mọi khu nối vào 1 mạng) ----------
export const ROADS = {
  road: 5,          // đường chính (ROAD_W layout.js)
  path: 1.6 * PHI,  // lối đi bộ ≈ 2,6 m (đủ 2 em đi cạnh nhau)
  trail: 1.6,       // lối mòn rừng (PATH_W)
  bridge: 3,        // cầu bộ hành tối thiểu
  maxSlope: 0.3,    // dốc lối đi ≤ 30 % (≈ 16,7°) — lối dốc hơn phải có bậc
  signEvery: 89,    // cột mốc / biển chỉ đường: ít nhất mỗi 89 m và ở mọi ngã rẽ
};

// ---------- 4. KÍNH CỬA SỔ CHUNG (ngày → đêm) ----------
// Ban ngày kính lam xám PAL.glass #8fb9cc (không phát sáng); đêm ấm #ffd98a phát sáng nhẹ (đèn trong nhà) — một vật liệu cho mọi nhà ở,
// trường, tiệm → cả đảo sáng đèn đồng bộ lúc 22h. perf.js cập nhật theo ctx.sky.state.night mỗi khung (1 vật liệu, không tốn draw call).
// Dùng: new THREE.Mesh(geo, glassMat())  ·  khối gộp tô màu đỉnh: tô PAL.glass rồi dùng glassMatV() (màu đỉnh × màu ngày/đêm).
import { toon } from './style.js';
import * as THREE from 'three';
export const GLASS = { day: new THREE.Color('#8fb9cc'), night: new THREE.Color('#ffd98a'), glow: 0.618 };
let _gm = null, _gv = null;
export const glassMat = () => _gm || (_gm = toon('#8fb9cc', { emissive: '#ffd98a', emissiveIntensity: 0 }));
export const glassMatV = () => _gv || (_gv = toon('#ffffff', { vertexColors: true, emissive: '#ffd98a', emissiveIntensity: 0 }));
/** gọi mỗi khung (perf.js): night 0…1 */
export function updateGlass(night) {
  if (_gm) { _gm.color.copy(GLASS.day).lerp(GLASS.night, night * 0.618); _gm.emissiveIntensity = night * GLASS.glow; }
  if (_gv) { _gv.emissiveIntensity = night * GLASS.glow * 0.618; }
}
