// academy/grand-hall.js — HỘI TRƯỜNG VẠN ĐĂNG (lâu đài phép G1 + G2 + G3, docs/giam-doc/lau-dai-phep-thuat.md mục 2, 6).
// "Bên trong rộng hơn bên ngoài": Cổng Gương Rubik ở cuối Đại sảnh cũ (34 × 21) đưa vào hội trường 110 × 68 m (≈ 10,5 lần, 110/68 = φ)
// đặt trong không gian phép Tầng Mây cao OY = 2584 m (cách nội thất 1597 m đúng 987 m, ngoài tầm cắt xa → không vẽ chồng thế giới).
// Toạ độ hội trường: a dọc (0 = tường nam có Cổng Gương → 110 = bục phía bắc), b ngang (−34 tây … +34 đông), y từ sàn.
// Nhóm đặt tại (C.x, OY, C.z + 55): x cục bộ = b, z cục bộ = −a.
// Hạng mục: vỏ tường 42 m + trụ ốp đầu sen + vòm nhọn lên 68 m (sườn đá) · trần sao Rubik (shader) · sàn đá cờ 2 màu + thảm lối giữa
// · 8 cửa sổ kính màu nhọn mỗi bên + cửa sổ hoa hồng R 13 · ban công 1 (8,4 m) + ban công 2 (21 m) có lan can · 4 dãy bàn Tứ Linh
// · bục giáo viên · 2 lò sưởi · 233 hoa đăng sen bay (điện thoại 89, nhấp nhô bằng shader) · 5 đèn chùm pha lê · Tháp Rubik điểm nhà
// · CẦU THANG DI CHUYỂN: S1/S2 "Trượt" (sàn ↔ ban công 1, trượt dọc ray 3 điểm dừng) + S3/S4 "Xoay" (ban công 1 ↔ 2, xoay 180° quanh chân).
// An toàn: lan can ban công giữ người (kẹp vị trí), đứng trên nhịp đang chạy được chở theo, rơi → Đệm Mây (rơi chậm, không đau).
// Dựng dần bằng ctx.slice khi người chơi tới gần Cổng Gương (< 34 m) hoặc ở trong; xa 89 s → freeAll.
import * as THREE from 'three';
import { Batch } from './geo.js';
import { stoneMaterial, lookChoice, L as CL } from './castle.js';
import { COL } from './kit.js';
import { HOUSES } from './houses-data.js';
import { C, PLAT } from './plan.js';
import { mat } from '../sample/palette.js';
import { toon } from '../style.js';
import { CFG } from '../config.js';
import { freeAll } from '../free.js';
import { createSkyGarden } from './sky-garden.js';

const PI = Math.PI, OY = 2584, LEN = 110, HW = 34, WALL = 42, APEX = 68, T = 1.6;
const ENTRY_A = 13.6;   // chỗ đáp khi vào hội trường: ≥ 13 m cách tường nam để camera quỹ đạo (lùi ~10 m) không chui ra ngoài tường
const B1 = { y: 8.4, b0: 29, a0: 0, a1: 92, sa: 5 }, B2 = { y: 21, b0: 30.6, a0: 13, a1: 105 };   // ban công 1 (+ dải nam sâu 5) · ban công 2
const DAIS = { a0: 92, a1: 105, hb: 21, h: 1.6 }, TABLES = [-21, -8, 8, 21], TA0 = 21, TA1 = 89;
const GATE_OLD = () => [CL.hall.u0 + 2.4, 6.8];   // Cổng Gương trong Đại sảnh cũ (u, v): sát tường sau, lệch đông khỏi bục giáo viên
// cầu thang Trượt: dài 13,6 (8,4 φ), rộng 2,6, 21 bậc; trục b = ±25,8; chân trượt giữa 3 điểm dừng; đầu có chiếu nghỉ bắc sang ban công 1
const SL = { L: 13.6, w: 1.3, b: 25.8, stops: [4, 40, 76], rest: 13, move: 8 };
// cầu thang Xoay: chân tại (a 55, b ±31,5) trên ban công 1, dài 21, lên 12,6 tới ban công 2; cập θ = 0 (đầu ở a 76) hoặc θ = π (a 34)
const SW = { a: 55, b: 31.5, L: 21, w: 1.3, rest: 8, swing: 5 };
const smooth = x => x * x * (3 - 2 * x);
// TRANH TƯƠNG TÁC (G8, mục 5): 24 tranh public domain / CC0 (nguồn từng bức: client/assets/CREDITS.txt) trong atlas lau-dai-tranh.jpg 2048 × 1460:
// 16 chân dung 256 × 414 (2 hàng × 8) · 8 phong cảnh 512 × 316 (2 hàng × 4). Lại gần → tranh "thức dậy" (sáng + gợn), bấm 🖼️ nghe tranh kể.
const PAINT = [
  ['Isaac Newton', 'Godfrey Kneller', 1689, 'Newton tìm ra 3 định luật chuyển động và định luật vạn vật hấp dẫn — vì sao quả táo rơi và Mặt Trăng quay quanh Trái Đất.'],
  ['Galileo Galilei', 'Justus Sustermans', 1636, 'Năm 1610 Galileo dùng kính thiên văn tự chế, phát hiện 4 mặt trăng lớn của Sao Mộc.'],
  ['Marie Curie', 'ảnh chân dung', 1911, 'Bà là người đầu tiên đoạt 2 giải Nobel ở 2 ngành khác nhau: Vật lý (1903) và Hoá học (1911).'],
  ['Charles Darwin', 'Julia Margaret Cameron (ảnh)', 1869, 'Darwin đi tàu Beagle 5 năm vòng quanh thế giới, quan sát chim sẻ ở quần đảo Galápagos.'],
  ['Ada Lovelace', 'Alfred Edward Chalon', 1840, 'Bà viết thuật toán đầu tiên cho một cỗ máy tính — được xem là lập trình viên đầu tiên trên thế giới.'],
  ['Nguyễn Trãi', 'tranh cổ, khuyết danh', null, 'Tác giả "Bình Ngô đại cáo" (1428), áng văn được xem là bản tuyên ngôn độc lập thứ hai của nước ta.'],
  ['Johannes Kepler', 'khuyết danh', 1620, 'Kepler phát hiện các hành tinh quay quanh Mặt Trời theo quỹ đạo hình elip, không phải hình tròn.'],
  ['Michael Faraday', 'chân dung 1842', 1842, 'Faraday tìm ra hiện tượng cảm ứng điện từ — nguyên lý của mọi máy phát điện ngày nay.'],
  ['Louis Pasteur', 'Albert Edelfelt', 1885, 'Pasteur làm ra vắc-xin phòng bệnh dại và cách đun nóng diệt khuẩn cho sữa (gọi là "pasteur hoá").'],
  ['Leonhard Euler', 'Jakob Emanuel Handmann', 1753, 'Euler viết hơn 800 công trình toán học; nhờ ông mà ký hiệu π và f(x) được dùng khắp thế giới.'],
  ['Leonardo da Vinci', 'tự hoạ', 1512, 'Danh hoạ của bức Mona Lisa, đồng thời vẽ thiết kế máy bay, dù lượn từ hơn 500 năm trước.'],
  ['Dmitri Mendeleev', 'Ivan Kramskoi', 1878, 'Mendeleev xếp các nguyên tố thành bảng tuần hoàn (1869) và đoán trước cả những nguyên tố chưa ai tìm thấy.'],
  ['Tranh Đông Hồ: Gà "Đại cát"', 'nghệ nhân làng Đông Hồ', null, 'Tranh Đông Hồ in bằng ván gỗ trên giấy điệp; màu lấy từ thiên nhiên: than lá tre, sỏi son, hoa hoè.'],
  ['Tranh Đông Hồ: Đám cưới chuột', 'nghệ nhân làng Đông Hồ', null, 'Đoàn chuột mang lễ vật biếu mèo — bức tranh dân gian kể chuyện hài hước, nhẹ nhàng mà sâu sắc.'],
  ['Tranh Đông Hồ: Thầy đồ cóc', 'nghệ nhân làng Đông Hồ', null, 'Lớp học của các chú ếch, cóc bên thầy đồ — nhắc tinh thần hiếu học của người Việt.'],
  ['Tranh Đông Hồ: Bà Triệu cưỡi voi', 'nghệ nhân làng Đông Hồ', null, 'Bà Triệu khởi nghĩa năm 248, nổi tiếng với chí lớn "cưỡi cơn gió mạnh, đạp luồng sóng dữ".'],
  ['Đêm đầy sao', 'Vincent van Gogh', 1889, 'Van Gogh vẽ bầu trời đêm nhìn từ cửa sổ phòng ông ở Saint-Rémy; những vòng xoáy là gió và ánh sao.'],
  ['Sóng lừng ngoài khơi Kanagawa', 'Katsushika Hokusai', 1831, 'Bản khắc gỗ Nhật Bản; nhìn kỹ sẽ thấy núi Phú Sĩ nhỏ xíu giữa những con sóng.'],
  ['Ấn tượng, mặt trời mọc', 'Claude Monet', 1872, 'Bức tranh đã đặt tên cho cả một trường phái hội hoạ: trường phái Ấn tượng.'],
  ['Những người thợ săn trong tuyết', 'Pieter Bruegel', 1565, 'Bruegel vẽ mùa đông làng quê, xa xa là người trượt băng trên hồ — một trong những tranh mùa đông nổi tiếng nhất.'],
  ['Xe chở cỏ khô', 'John Constable', 1821, 'Constable vẽ cảnh quê nước Anh: chiếc xe chở cỏ khô lội qua dòng suối mát.'],
  ['Cực quang', 'Frederic Edwin Church', 1865, 'Cực quang là ánh sáng sinh ra khi gió Mặt Trời va vào bầu khí quyển gần hai cực Trái Đất.'],
  ['Giữa dãy Sierra Nevada', 'Albert Bierstadt', 1868, 'Ánh nắng xuyên qua mây chiếu xuống thung lũng núi miền Tây nước Mỹ như một sân khấu.'],
  ['Người lữ hành trên biển mây', 'Caspar David Friedrich', 1817, 'Người lữ hành đứng trên đỉnh núi ngắm biển mây — biểu tượng của lòng ham khám phá.'],
];

export function createGrandHall(ctx, { toWorld, toLocal }) {
  const player = ctx.player, MOB = CFG.isMobile, PY = PLAT.y;
  const W0 = [C[0], C[1] + 55];   // gốc nhóm (thế giới): a = 0, b = 0
  const toHall = (x, z) => [W0[1] - z, x - W0[0]];          // thế giới → (a, b)
  const fromHall = (a, b) => [W0[0] + b, W0[1] - a];        // (a, b) → thế giới (x, z)
  let G = null, building = false, lastIn = 0, inside = false, U = null, flights = [], fires = [], gateOld = null, feather = 0, warnT = 0;
  const garden = createSkyGarden(ctx);   // Vườn Hành Tinh Bay: vào bằng tranh "Đêm đầy sao" (tranh-cổng)
  let paints = []; const PF = { uFocus: { value: -1 }, uWake: { value: 0 } };   // tranh đang được ngắm (id) + độ "thức" 0…1

  // ---------- trạng thái cầu thang theo đồng hồ thật (mọi người chơi thấy giống nhau) ----------
  const slideAt = (k, t) => {   // vị trí chân thang trượt (a) + đang chạy?
    const n = SL.stops.length, per = SL.rest + SL.move, cyc = 2 * (n - 1) * per, c = (t + k * 6.5) % cyc;
    const seg = Math.floor(c / per), ph = c - seg * per, fwd = seg < n - 1, leg = fwd ? seg : 2 * (n - 1) - seg - 1;
    const from = fwd ? SL.stops[leg] : SL.stops[leg + 1], to = fwd ? SL.stops[leg + 1] : SL.stops[leg];
    if (ph < SL.rest) return { a: from, moving: false, left: SL.rest - ph };
    return { a: from + (to - from) * smooth((ph - SL.rest) / SL.move), moving: true, left: 0 };
  };
  const swingAt = (k, t) => {   // góc thang xoay: 0 ↔ π (quay qua phía giữa hội trường)
    const per = SW.rest + SW.swing, c = (t + k * 4.2) % (2 * per);
    if (c < SW.rest) return { th: 0, moving: false, left: SW.rest - c };
    if (c < per) return { th: PI * smooth((c - SW.rest) / SW.swing), moving: true, left: 0 };
    if (c < per + SW.rest) return { th: PI, moving: false, left: per + SW.rest - c };
    return { th: PI * (1 - smooth((c - per - SW.rest) / SW.swing)), moving: true, left: 0 };
  };
  // hướng thang xoay (theo a, b): θ = 0 → +a; quay về phía giữa (b giảm với bên đông s = +1)
  const swDir = (s, th) => [Math.cos(th), -s * Math.sin(th)];
  // mặt đỡ (cao từ sàn) của 1 nhịp tại (a, b): null nếu ngoài nhịp
  function flightY(f, a, b, A = f.a, TH = f.th) {
    if (f.kind === 'slide') {
      const s = f.sgn, da = a - A, db = (b - s * SL.b) * s, run = SL.L - 2.6;   // db > 0: về phía tường
      if (da >= -0.2 && da <= run && Math.abs(db) <= SL.w) return B1.y * Math.max(0, Math.min(1, da / run));
      if (da > run - 0.01 && da <= SL.L + 0.2 && db > -SL.w && db <= B1.b0 - SL.b + 0.3) return B1.y;   // chiếu nghỉ bắc sang ban công
      return null;
    }
    const [da, db] = swDir(f.sgn, TH), x = a - SW.a, z = b - f.sgn * SW.b, d = x * da + z * db, w = -x * db + z * da;
    if (d < -0.3 || d > SW.L + 0.3 || Math.abs(w) > SW.w) return null;
    return B1.y + (B2.y - B1.y) * Math.max(0, Math.min(1, d / SW.L));
  }
  const inHall = (a, b, y) => y > OY - 40 && a > -1 && a < LEN + 1 && Math.abs(b) < HW + 1;

  // ---------- mặt đi ----------
  const prev = ctx.groundExtra;
  ctx.groundExtra = (x, z, y) => {
    const h0 = prev ? prev(x, z, y) : -99;
    if (!G || y === undefined) return h0;
    const [a, b] = toHall(x, z); if (!inHall(a, b, y)) return h0;
    const lim = y - OY + 1.0, ab = Math.abs(b); let best = 0;
    if (a >= DAIS.a0 && a <= DAIS.a1 && ab <= DAIS.hb) { if (DAIS.h <= lim) best = DAIS.h; }
    else if (a >= DAIS.a0 - 1.65 && a < DAIS.a0 && ab <= DAIS.hb) { const k = Math.min(3, Math.floor((a - (DAIS.a0 - 1.65)) / 0.55) + 1), h = k * DAIS.h / 3; if (h <= lim) best = h; }
    if (B1.y <= lim && ((ab >= B1.b0 && a >= B1.a0 && a <= B1.a1) || (a >= 0 && a <= B1.sa))) best = Math.max(best, B1.y);
    if (B2.y <= lim && ab >= B2.b0 && a >= B2.a0 && a <= B2.a1) best = Math.max(best, B2.y);
    for (const f of flights) { const h = flightY(f, a, b); if (h !== null && h <= lim + 0.2 && h > best) best = h; }
    return Math.max(h0, OY + best);
  };

  // ---------- vật liệu ----------
  function materials() {
    const U0 = { uTime: { value: 0 } };
    const sky = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, toneMapped: false });   // trần sao Rubik
    sky.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U0);
      sh.vertexShader = 'varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;');
      sh.fragmentShader = 'uniform float uTime; varying vec3 vP;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 q = vec2(vP.x + vP.y * 0.4, vP.z) * 0.55; vec2 id = floor(q), f = fract(q) - 0.5;
          float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453), tw = 0.55 + 0.45 * sin(uTime * (1.3 + h * 2.6) + h * 40.0);
          float star = step(0.82, h) * smoothstep(0.1, 0.0, length(f - (h - 0.5) * 0.6)) * tw;
          vec2 cell = vec2(vP.x + 34.0, -vP.z) / 13.75 * 3.0; vec2 g = abs(fract(cell) - 0.5);   // ô Rubik 3 × 3 giữa các sườn
          float grid = smoothstep(0.46, 0.5, max(g.x, g.y));
          float k = floor(mod(uTime / 13.0, 9.0)), pick = step(abs(mod(floor(cell.x) + floor(cell.y) * 3.0, 9.0) - k), 0.5);
          float top = clamp((vP.y - 42.0) / 26.0, 0.0, 1.0);
          vec3 base = mix(vec3(0.2, 0.16, 0.42), vec3(0.06, 0.06, 0.2), top);
          diffuseColor.rgb = base + vec3(1.0, 0.94, 0.8) * star + vec3(0.56, 0.83, 0.91) * grid * (0.12 + 0.3 * pick); }`);
    };
    sky.customProgramCacheKey = () => 'grand-hall-sky';
    const glass = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });   // kính màu đố chì (lưới thoi)
    glass.onBeforeCompile = sh => {
      sh.vertexShader = 'varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;');
      sh.fragmentShader = 'varying vec3 vP;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { float s = vP.x + vP.z; vec2 g = abs(fract(vec2(s + vP.y, s - vP.y) * 1.47) - 0.5); diffuseColor.rgb *= 1.0 - 0.75 * smoothstep(0.42, 0.47, max(g.x, g.y)); }`);
    };
    glass.customProgramCacheKey = () => 'grand-hall-glass';
    const lamp = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });   // hoa đăng: nhấp nhô bằng shader (0 cập nhật ma trận)
    lamp.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U0);
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.23;
          transformed.y += sin(uTime * 0.9 + ph) * 0.34; transformed.x += sin(uTime * 0.5 + ph * 1.7) * 0.13;
        #endif`);
    };
    lamp.customProgramCacheKey = () => 'grand-hall-lamp';
    const mirror = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, side: THREE.DoubleSide });   // mặt Cổng Gương: xoáy ô 3 × 3
    mirror.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U0);
      sh.vertexShader = 'varying vec2 vQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = uv;');
      sh.fragmentShader = 'uniform float uTime; varying vec2 vQ;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 p = (vQ - 0.5) * vec2(0.45, 1.0); float r = length(p), a = atan(p.y, p.x) + uTime * 0.8 + r * 9.0;
          vec2 q = vec2(cos(a), sin(a)) * r * 6.0 + 1.5; vec2 g = abs(fract(q) - 0.5);
          float grid = smoothstep(0.44, 0.5, max(g.x, g.y));
          diffuseColor.rgb = mix(vec3(0.42, 0.3, 0.85), vec3(0.62, 0.92, 1.0), 0.5 + 0.5 * sin(a * 2.0)) * (0.75 + 0.25 * (1.0 - r * 2.0)) + grid * 0.45; }`);
    };
    mirror.customProgramCacheKey = () => 'grand-hall-mirror';
    return { stone: stoneMaterial(lookChoice()), sky, glass, lamp, mirror, glow: mat('lampGlow'), wood: toon('#8a5a36'), U0 };
  }

  // ---------- dựng (generator: ctx.slice chia nhiều khung) ----------
  function* steps() {
    const M = U || (U = materials()), g = new THREE.Group(); g.name = 'academy-grand-hall'; g.position.set(W0[0], OY, W0[1]); g.visible = false;
    const add = (geo, m, shadow = false) => { const o = new THREE.Mesh(geo, m); o.castShadow = shadow; o.receiveShadow = true; o.matrixAutoUpdate = false; o.updateMatrix(); g.add(o); return o; };
    const bx = (B, a0, a1, y0, y1, b0, b1, c) => B.box(Math.min(b0, b1), Math.max(b0, b1), y0, y1, -Math.max(a0, a1), -Math.min(a0, a1), c);   // hộp (a, y, b)
    const S = new Batch(), WALLC = COL.wall, DARK = COL.wallD, GOLD = '#c9a24a', CREAM = '#d9cfbd';
    // sàn đá cờ 2 màu (ô 6,8 m = 2 ô 3,4) + thảm lối giữa (b ±4, a 13…92) viền đồng
    for (let a = 0; a < LEN; a += 6.8) for (let b = -HW; b < HW; b += 6.8) bx(S, a, Math.min(LEN, a + 6.8), -0.3, 0, b, Math.min(HW, b + 6.8), ((Math.round(a / 6.8) + Math.round(b / 6.8)) & 1) ? '#e8e0d2' : '#a89d8a');
    bx(S, 13, 92, 0, 0.03, -4, 4, '#7a2436'); bx(S, 13, 92, 0, 0.035, -4.3, -4, GOLD); bx(S, 13, 92, 0, 0.035, 4, 4.3, GOLD);
    // 4 tường + gờ chân tường + gờ đỉnh
    bx(S, -T, 0, -0.3, WALL, -HW - T, HW + T, WALLC); bx(S, LEN, LEN + T, -0.3, WALL, -HW - T, HW + T, WALLC);
    bx(S, 0, LEN, -0.3, WALL, -HW - T, -HW, WALLC); bx(S, 0, LEN, -0.3, WALL, HW, HW + T, WALLC);
    for (const s of [-1, 1]) { bx(S, 0, LEN, 0, 0.55, s * HW, s * (HW - 0.3), DARK); bx(S, 0, LEN, WALL - 0.8, WALL, s * HW, s * (HW - 0.55), DARK); }
    // trụ ốp 1,6 × 1,0 mỗi 13,75 m, đầu sen (nón ngược, đồng) ở 42 m
    for (let k = 0; k <= 8; k++) { const a = k * 13.75; for (const s of [-1, 1]) { bx(S, Math.max(0, a - 0.8), Math.min(LEN, a + 0.8), 0, WALL, s * HW, s * (HW - 1.0), DARK); S.add(new THREE.ConeGeometry(1.3, 1.6, 8).rotateX(PI), GOLD, s * (HW - 0.6), WALL - 0.4, -a); } }
    yield;
    // vòm nhọn: đường cong y = 42 + 26·t^0,618 (t = 0 ở chân tường → 1 ở đỉnh): đứng thẳng ở chân, gặp nhau thành mũi nhọn ở 68 m
    // (vồng 26 < nửa nhịp 34 nên không dựng được vòm 2 tâm kiểu Gothic — đường cong này cho cùng dáng nhọn)
    const ARC = 14, arc = (s, i) => { const t = i / ARC; return [s * HW * (1 - t), WALL + (APEX - WALL) * Math.pow(t, 0.618)]; };
    const vault = new THREE.BufferGeometry(), P = [];
    for (const s of [-1, 1]) for (let i = 0; i < ARC; i++) { const [b0, y0] = arc(s, i), [b1, y1] = arc(s, i + 1); P.push(b0, y0, 0, b1, y1, 0, b1, y1, -LEN, b0, y0, 0, b1, y1, -LEN, b0, y0, -LEN); }
    vault.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); vault.computeVertexNormals();
    add(vault, M.sky).userData.noCollide = true;
    for (let k = 0; k <= 8; k++) for (const s of [-1, 1]) for (let i = 0; i < ARC; i++) { const [b0, y0] = arc(s, i), [b1, y1] = arc(s, i + 1), l = Math.hypot(b1 - b0, y1 - y0);   // sườn đá ngang
      S.add(new THREE.BoxGeometry(l + 0.1, 0.8, 0.8), DARK, (b0 + b1) / 2, (y0 + y1) / 2 - 0.3, -k * 13.75, 0, 0, Math.atan2(y1 - y0, b1 - b0)); }
    for (const a of [0, LEN]) { const tri = new THREE.BufferGeometry(), Q = [];   // đầu hồi bắc/nam: lấp tam giác vòm
      for (const s of [-1, 1]) for (let i = 0; i < ARC; i++) { const [b0, y0] = arc(s, i), [b1, y1] = arc(s, i + 1); Q.push(0, WALL, 0, b0, y0, 0, b1, y1, 0, 0, WALL, 0, b1, y1, 0, b0, y0, 0); }   // 2 mặt (vật liệu đá 1 mặt)
      tri.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); tri.computeVertexNormals(); S.add(tri, WALLC, 0, 0, -a + (a ? -0.02 : 0.02)); }
    yield;
    // cửa sổ kính màu: 8 khoang/bên (đáy 23,6, 4 ô × 3,4 + mũi nhọn) + khung đá · cửa sổ hoa hồng bắc R 13 tâm y 26
    const GL = new Batch(), GLASS = ['#ff5a4a', '#ffc23a', '#5ab0ff', '#9a6aff', '#4ad890', '#ff7ad0'];
    for (let k = 0; k < 8; k++) { const a = 6.875 + k * 13.75; for (const s of [-1, 1]) {
      const f = s * (HW - 0.05);
      for (let j = 0; j < 4; j++) GL.box(f - 0.04, f + 0.04, 23.6 + j * 3.4, 27 + j * 3.4, -(a + 1.7), -(a - 1.7), GLASS[(k + j + (s > 0 ? 3 : 0)) % 6]);
      GL.add(new THREE.ConeGeometry(2.4, 3.4, 4).rotateY(PI / 4).scale(0.03, 1, 1), GLASS[(k * 2) % 6], f, 38.9, -a);
      bx(S, a - 2.0, a - 1.7, 23.3, 38, s * HW, s * (HW - 0.45), CREAM); bx(S, a + 1.7, a + 2.0, 23.3, 38, s * HW, s * (HW - 0.45), CREAM); bx(S, a - 2.2, a + 2.2, 22.9, 23.6, s * HW, s * (HW - 0.7), CREAM);
      bx(S, a - 0.06, a + 0.06, 23.6, 37, s * (HW - 0.1), s * (HW - 0.25), '#4a4238');
    } }
    const rose = (R0, R1, n, off) => { for (let i = 0; i < n; i++) GL.add(new THREE.RingGeometry(R0, R1, 1, 1, i / n * 2 * PI + off, 2 * PI / n * 0.88), GLASS[i % 6], 0, 26, -LEN + 0.06); };
    rose(8, 13, 21, 0); rose(4.2, 8, 13, 0.1); rose(1.6, 4.2, 8, 0.2); GL.add(new THREE.CircleGeometry(1.6, 13), '#fff1c0', 0, 26, -LEN + 0.06);
    for (const r of [13, 8, 4.2, 1.6]) S.add(new THREE.TorusGeometry(r, 0.22, 4, 34), DARK, 0, 26, -LEN + 0.15);
    add(GL.build(), M.glass).userData.noCollide = true;
    yield;
    // ban công 1 (8,4) + 2 (21): sàn, lan can (tay vịn + con tiện 0,55 m), cột đỡ ban công 1, công-xon đỡ ban công 2
    const rail = (a0, a1, y, b) => { bx(S, a0, a1, y + 1.0, y + 1.12, b - 0.12, b + 0.12, CREAM); for (let a = a0 + 0.4; a < a1; a += 0.89) bx(S, a - 0.07, a + 0.07, y, y + 1.0, b - 0.07, b + 0.07, CREAM); };
    for (const s of [-1, 1]) {
      bx(S, B1.a0, B1.a1, B1.y - 0.6, B1.y, s * B1.b0, s * HW, DARK); rail(B1.sa, B1.a1, B1.y, s * (B1.b0 + 0.12));
      bx(S, B1.a1 - 0.3, B1.a1, B1.y, B1.y + 1.12, s * B1.b0, s * HW, CREAM);
      for (let k = 1; k <= 6; k++) S.cyl(s * (B1.b0 + 0.5), 0, -k * 13.75, 0.42, B1.y - 0.6, DARK, 10);
      bx(S, B2.a0, B2.a1, B2.y - 0.5, B2.y, s * B2.b0, s * HW, DARK); rail(B2.a0, B2.a1, B2.y, s * (B2.b0 + 0.12));
      bx(S, B2.a0, B2.a0 + 0.3, B2.y, B2.y + 1.12, s * B2.b0, s * HW, CREAM); bx(S, B2.a1 - 0.3, B2.a1, B2.y, B2.y + 1.12, s * B2.b0, s * HW, CREAM);
      for (let a = B2.a0 + 1.7; a < B2.a1; a += 3.4) bx(S, a - 0.3, a + 0.3, B2.y - 1.6, B2.y - 0.5, s * HW, s * (B2.b0 + 0.6), DARK);
    }
    bx(S, 0, B1.sa, B1.y - 0.6, B1.y, -B1.b0, B1.b0, DARK);   // dải ban công nam (trên Cổng Gương)
    for (let b = -B1.b0 + 0.4; b < B1.b0; b += 0.89) bx(S, B1.sa - 0.07, B1.sa + 0.07, B1.y, B1.y + 1.0, b - 0.07, b + 0.07, CREAM);
    bx(S, B1.sa - 0.12, B1.sa + 0.12, B1.y + 1.0, B1.y + 1.12, -B1.b0, B1.b0, CREAM);
    yield;
    // 4 dãy bàn Tứ Linh (bàn 68 × 1,3 cao 0,8, khăn màu nhà rủ, 2 băng ghế) · bục giáo viên + bàn GV 34 m + 13 ghế lưng cao
    const WD = new Batch();
    TABLES.forEach((b, i) => { const h = HOUSES[i] || HOUSES[0];
      bx(WD, TA0, TA1, 0.72, 0.8, b - 0.65, b + 0.65, '#a8744a'); for (let a = TA0 + 2; a < TA1; a += 8.5) bx(WD, a - 0.3, a + 0.3, 0, 0.72, b - 0.4, b + 0.4, '#6e4a30');
      bx(S, TA0 - 0.34, TA1 + 0.34, 0.8, 0.83, b - 0.45, b + 0.45, h.col); bx(S, TA0 - 0.34, TA0 - 0.3, 0.46, 0.83, b - 0.45, b + 0.45, h.col); bx(S, TA1 + 0.3, TA1 + 0.34, 0.46, 0.83, b - 0.45, b + 0.45, h.col);
      bx(S, TA0, TA1, 0.83, 0.85, b - 0.06, b + 0.06, h.col2 || GOLD);
      for (const s of [-1, 1]) { bx(WD, TA0, TA1, 0.41, 0.47, b + s * 0.95 - 0.2, b + s * 0.95 + 0.2, '#8a5a36'); for (let a = TA0 + 2; a < TA1; a += 8.5) bx(WD, a - 0.15, a + 0.15, 0, 0.41, b + s * 0.95 - 0.15, b + s * 0.95 + 0.15, '#6e4a30'); }
    });
    bx(S, DAIS.a0, DAIS.a1, 0, DAIS.h, -DAIS.hb, DAIS.hb, '#b8ab96');
    for (let k = 0; k < 3; k++) bx(S, DAIS.a0 - 1.65 + k * 0.55, DAIS.a0, 0, (k + 1) * DAIS.h / 3, -DAIS.hb, DAIS.hb, '#c9bca6');
    bx(S, DAIS.a0, DAIS.a0 + 0.1, DAIS.h, DAIS.h + 0.04, -DAIS.hb, DAIS.hb, GOLD);
    bx(WD, 98.4, 99.7, DAIS.h + 0.72, DAIS.h + 0.8, -17, 17, '#a8744a'); bx(WD, 98.5, 99.6, DAIS.h, DAIS.h + 0.72, -16.8, 16.8, '#5a3a24');
    for (let i = 0; i < 13; i++) { const b = -15.6 + i * 2.6; bx(WD, 100.3, 100.9, DAIS.h, DAIS.h + 0.47, b - 0.3, b + 0.3, '#6e4a30'); bx(WD, 100.8, 100.95, DAIS.h + 0.47, DAIS.h + (i === 6 ? 3.4 : 2.1), b - 0.3, b + 0.3, i === 6 ? GOLD : '#6e4a30'); }
    S.cyl(0, DAIS.h, -93.6, 0.55, 1.1, '#6e4a30', 8);   // bục giảng Cú Pha Lê (a 93,6)
    add(WD.build(), M.wood, true);
    yield;
    // Tháp Rubik điểm nhà (a 107): 4 cột khối pha lê 0,89 m · bệ tượng Tứ Linh tiền sảnh (a 6,5) với khối pha lê màu nhà
    const RB = new Batch(), pts = (ctx.houses && ctx.houses.points && ctx.houses.points()) || {};
    [-8.5, -2.8, 2.8, 8.5].forEach((b, i) => { const h = HOUSES[i] || HOUSES[0], n = Math.max(3, Math.min(21, Math.round(pts[h.id] || (5 + i * 2)))); S.cyl(b, DAIS.h, -107, 1.0, 0.34, GOLD, 8);
      for (let k = 0; k < n; k++) RB.box(b - 0.42, b + 0.42, DAIS.h + 0.4 + k * 0.92, DAIS.h + 1.24 + k * 0.92, -107.42, -106.58, k % 2 ? h.col : (h.col2 || '#ffffff')); });
    RB.add(new THREE.SphereGeometry(0.55, 8, 6), '#9fe6ff', 0, DAIS.h + 1.6, -93.6);
    [-16, -8.5, 8.5, 16].forEach((b, i) => { const h = HOUSES[i] || HOUSES[0]; bx(S, 5.7, 7.3, 0, 1.0, b - 0.8, b + 0.8, CREAM); RB.add(new THREE.OctahedronGeometry(0.9, 0), h.col, b, 2.2, -6.5); });
    add(RB.build(), M.glass);
    // lò sưởi 2 cái (tường nam, b ±21): khung 8,9 × 6,8, miệng 5,5 × 3,4, ống khói ốp tường lên 21; lửa = 3 nón phát sáng nhấp nháy
    for (const s of [-1, 1]) { const b = s * 21;
      bx(S, 0, 1.6, 0, 6.8, b - 4.45, b - 2.75, DARK); bx(S, 0, 1.6, 0, 6.8, b + 2.75, b + 4.45, DARK); bx(S, 0, 1.6, 3.4, 6.8, b - 2.75, b + 2.75, DARK); bx(S, 0, 2.2, 6.8, 7.3, b - 4.9, b + 4.9, CREAM);
      bx(S, 0, 1.2, 7.3, 21, b - 2.6, b + 2.6, WALLC); bx(S, 0, 0.6, 0, 0.3, b - 2.75, b + 2.75, '#2a2422');
      const fl = new THREE.Group(); const fb = new Batch(); for (let j = 0; j < 3; j++) fb.add(new THREE.ConeGeometry(0.55 - j * 0.12, 1.6 + j * 0.4, 6), '#ffe3a0', b + (j - 1) * 0.9, 0.9, -0.8);
      const fm = new THREE.Mesh(fb.build(), M.glow); fm.userData.noCollide = true; fm.userData.ph = b; fl.add(fm); g.add(fl); fires.push(fl); }
    // tranh tương tác: 16 chân dung tầng trệt (giữa trụ, 2,1 × 3,4, tâm y 3,6) + 8 phong cảnh ngang ban công 1 (5,5 × 3,4, tâm y 14,5)
    paints = [];
    for (let i = 0; i < 16; i++) { const s = i < 8 ? -1 : 1, k = i % 8; paints.push({ i, s, a: 6.875 + k * 13.75, y: 3.6, w: 2.1, h: 3.4, uv: [(i % 8) * 256, Math.floor(i / 8) * 414, 256, 414] }); }
    for (let j = 0; j < 8; j++) { const s = j < 4 ? -1 : 1, k = [1, 2, 5, 6][j % 4]; paints.push({ i: 16 + j, s, a: 6.875 + k * 13.75, y: 14.5, w: 5.5, h: 3.4, up: true, uv: [(j % 4) * 512, 828 + Math.floor(j / 4) * 316, 512, 316] }); }
    { const pos = [], uv = [], id = [], idx = [], AW = 2048, AH = 1460;
      for (const P of paints) {
        const x = P.s * (HW - 0.12), a0 = P.a - P.w / 2, a1 = P.a + P.w / 2, y0 = P.y - P.h / 2, y1 = P.y + P.h / 2, n = pos.length / 3;
        const [ux, uy, uw, uh] = P.uv, u0 = ux / AW, u1 = (ux + uw) / AW, vT = 1 - uy / AH, vB = 1 - (uy + uh) / AH;
        const L = P.s > 0 ? a1 : a0, R = P.s > 0 ? a0 : a1;   // trái → phải khi đứng giữa hội trường nhìn vào tường
        pos.push(x, y0, -L, x, y0, -R, x, y1, -R, x, y1, -L); uv.push(u0, vB, u1, vB, u1, vT, u0, vT); id.push(P.i, P.i, P.i, P.i); idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
        const f = 0.17, xs = P.s * HW, xi = P.s * (HW - 0.2);   // khung đồng chạm
        bx(S, a0 - f, a1 + f, y1, y1 + f, xs, xi, GOLD); bx(S, a0 - f, a1 + f, y0 - f, y0, xs, xi, GOLD); bx(S, a0 - f, a0, y0, y1, xs, xi, GOLD); bx(S, a1, a1 + f, y0, y1, xs, xi, GOLD);
      }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); pg.setAttribute('aId', new THREE.Float32BufferAttribute(id, 1)); pg.setIndex(idx); pg.computeBoundingSphere();
      const tex = new THREE.TextureLoader().load('/assets/tex/lau-dai-tranh.jpg'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const pm = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false, color: '#e6e2da' });
      pm.onBeforeCompile = sh => {   // "thức dậy": tranh đang được ngắm sáng lên + gợn nhẹ như mặt nước
        Object.assign(sh.uniforms, M.U0, { uFocus: PF.uFocus, uWake: PF.uWake });
        sh.vertexShader = 'attribute float aId; varying float vId;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vId = aId;');
        sh.fragmentShader = 'uniform float uTime; uniform float uFocus; uniform float uWake; varying float vId;\n' + sh.fragmentShader
          .replace('#include <map_fragment>', `float on = (1.0 - step(0.5, abs(vId - uFocus))) * uWake;
            vec2 wuv = vMapUv + on * vec2(sin(vMapUv.y * 90.0 + uTime * 2.6), cos(vMapUv.x * 70.0 + uTime * 2.1)) * 0.0012;
            vec4 sampledDiffuseColor = texture2D(map, wuv); diffuseColor *= sampledDiffuseColor;`)
          .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 1.0 + on * (0.22 + 0.08 * sin(uTime * 3.0));');
      };
      pm.customProgramCacheKey = () => 'grand-hall-paint';
      const pmesh = new THREE.Mesh(pg, pm); pmesh.userData.noCollide = true; g.add(pmesh);
    }
    // Cổng Gương (tường nam, b 0): khung đá 3,4 × 8,4 + mũi nhọn + mặt gương xoáy
    bx(S, 0, 0.6, 0, 8.4, -2.3, -1.7, CREAM); bx(S, 0, 0.6, 0, 8.4, 1.7, 2.3, CREAM); S.add(new THREE.ConeGeometry(2.4, 1.8, 4).rotateY(PI / 4).scale(1, 1, 0.25), CREAM, 0, 9.3, -0.3);
    const mir = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 8.2), M.mirror); mir.position.set(0, 4.1, -0.35); mir.rotation.y = PI; mir.userData.noCollide = true; g.add(mir);
    add(S.build(), M.stone, false).name = 'grand-hall-shell';
    yield;
    // hoa đăng sen bay (233 / điện thoại 89): đèn giấy + cánh sen + nhụy sáng; 1 InstancedMesh, nhấp nhô bằng shader
    const N = MOB ? 89 : 233, LB = new Batch();
    LB.add(new THREE.CylinderGeometry(0.34, 0.21, 0.34, 8), '#ffb86a', 0, 0.17, 0); for (let i = 0; i < 8; i++) LB.add(new THREE.ConeGeometry(0.13, 0.3, 4), '#ff9ab8', Math.cos(i / 8 * 2 * PI) * 0.3, 0.32, Math.sin(i / 8 * 2 * PI) * 0.3, 0, 0, 0.5);
    LB.add(new THREE.SphereGeometry(0.12, 6, 4), '#fff1a8', 0, 0.3, 0);
    const ip = new THREE.InstancedMesh(LB.build(), M.lamp, N);
    let sd = 233; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, o = new THREE.Object3D();
    for (let i = 0; i < N; i++) { o.position.set((rnd() * 2 - 1) * 25, 13 + rnd() * 17, -(21 + rnd() * 68)); o.rotation.y = rnd() * 6.28; o.scale.setScalar(0.9 + rnd() * 0.6); o.updateMatrix(); ip.setMatrixAt(i, o.matrix); }
    ip.frustumCulled = false; ip.userData.noCollide = true; g.add(ip);
    // 5 đèn chùm pha lê (a 21 · 38 · 55 · 72 · 89, y 26): vòng R 4,2, 21 tinh thể + xích
    const CH = new Batch();
    for (const a of [21, 38, 55, 72, 89]) { CH.add(new THREE.TorusGeometry(4.2, 0.13, 4, 21).rotateX(PI / 2), GOLD, 0, 26, -a); CH.cyl(0, 26, -a, 0.05, APEX - 28, '#3a3344', 4);
      for (let i = 0; i < 21; i++) { const t = i / 21 * 2 * PI; CH.add(new THREE.OctahedronGeometry(0.34, 0), i % 3 ? '#bdf0ff' : '#ffe3a0', Math.cos(t) * 4.2, 25.3, -a + Math.sin(t) * 4.2, 0, 0, 0, 0.6, 1.6, 0.6); } }
    add(CH.build(), M.glass).userData.noCollide = true;
    yield;
    // cầu thang di chuyển: 2 Trượt + 2 Xoay (lưới dựng theo gốc chân thang; đặt bằng position / rotation mỗi khung)
    for (const s of [-1, 1]) {
      const b = new Batch(), n = 21, run = SL.L - 2.6, land = B1.b0 - SL.b + 0.3;
      for (let i = 0; i < n; i++) { const a0 = i * run / n, y = (i + 1) * B1.y / n; b.box(-SL.w, SL.w, y - 0.4, y, -(a0 + run / n), -a0, i % 2 ? '#c9bca6' : '#b8ab96'); }
      b.box(s > 0 ? -SL.w : -land, s > 0 ? land : SL.w, B1.y - 0.5, B1.y, -SL.L, -run, '#b8ab96');   // chiếu nghỉ bắc sang ban công
      for (const w of [-1, 1]) b.add(new THREE.BoxGeometry(0.14, 0.14, Math.hypot(run, B1.y)), '#9fe6ff', w * (SL.w - 0.07), B1.y / 2 + 1.0, -run / 2, 0, Math.atan2(B1.y, run), 0);   // tay vịn pha lê
      { const xo = -s * (SL.w - 0.07), x0 = s > 0 ? -SL.w : -land, x1 = s > 0 ? land : SL.w, zl = -SL.L + 0.07, yr = B1.y + 1.0;   // lan can chiếu nghỉ: mép ngoài + mép bắc (chừa lối sang ban công ở phía land)
        b.add(new THREE.BoxGeometry(0.14, 0.14, SL.L - run), '#9fe6ff', xo, yr, -(run + SL.L) / 2);
        b.add(new THREE.BoxGeometry(x1 - x0, 0.14, 0.14), '#9fe6ff', (x0 + x1) / 2, yr, zl);
        for (const [px, pz] of [[xo, -run], [xo, zl], [s > 0 ? x1 - 0.07 : x0 + 0.07, zl]]) b.box(px - 0.06, px + 0.06, B1.y, yr + 0.07, pz - 0.06, pz + 0.06, '#9fe6ff'); }
      b.box(-SL.w - 0.3, SL.w + 0.3, -0.05, 0.12, 0, 0.4, '#9fe6ff');   // ray chân trượt
      const m = new THREE.Mesh(b.build(), M.stone); m.castShadow = true; m.userData.noCollide = true; g.add(m);
      flights.push({ kind: 'slide', sgn: s, k: s > 0 ? 1 : 0, mesh: m, a: SL.stops[0], th: 0 });
    }
    for (const s of [-1, 1]) {
      const b = new Batch(), n = 25, rise = B2.y - B1.y;
      for (let i = 0; i < n; i++) { const d0 = i * SW.L / n, y = (i + 1) * rise / n; b.box(-SW.w, SW.w, y - 0.45, y, -(d0 + SW.L / n), -d0, i % 2 ? '#d9cfbd' : '#c9bca6'); }
      for (const w of [-1, 1]) b.add(new THREE.BoxGeometry(0.14, 0.14, Math.hypot(SW.L, rise)), '#ffd27a', w * (SW.w - 0.07), rise / 2 + 1.0, -SW.L / 2, 0, Math.atan2(rise, SW.L), 0);
      b.add(new THREE.CylinderGeometry(0.9, 0.9, 0.6, 9), '#c9a24a', 0, -0.3, 0);   // trục Rubik ở chân
      const m = new THREE.Mesh(b.build(), M.stone); m.castShadow = true; m.userData.noCollide = true; g.add(m);
      flights.push({ kind: 'swing', sgn: s, k: s > 0 ? 1 : 0, mesh: m, a: 0, th: 0 });
    }
    ctx.scene.add(g); G = g;
    yield;
  }

  // Cổng Gương nhỏ trong Đại sảnh cũ
  function buildOldGate() {
    if (gateOld) return; const [u, v] = GATE_OLD(), [x, z] = toWorld(u, v), B = new Batch();
    B.box(-1.9, -1.5, 0, 6.2, -0.25, 0.25, '#d9cfbd'); B.box(1.5, 1.9, 0, 6.2, -0.25, 0.25, '#d9cfbd'); B.add(new THREE.ConeGeometry(2.1, 1.4, 4).rotateY(PI / 4).scale(1, 1, 0.2), '#c9a24a', 0, 6.9, 0);
    const fr = new THREE.Mesh(B.build(), stoneMaterial(lookChoice())), mir = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 6.1), (U || (U = materials())).mirror);
    mir.position.set(0, 3.05, 0.05); mir.userData.noCollide = true;
    gateOld = new THREE.Group(); gateOld.name = 'academy-mirror-gate'; gateOld.add(fr, mir); gateOld.position.set(x, PY, z);   // mặt gương nhìn +z (= +u, về phía cửa sảnh)
    ctx.scene.add(gateOld);
  }

  // ---------- vào / ra ----------
  let fadeEl = null;
  function fade(fn) {
    if (!fadeEl) { fadeEl = document.createElement('div'); Object.assign(fadeEl.style, { position: 'fixed', inset: 0, background: '#1a1238', opacity: 0, pointerEvents: 'none', transition: 'opacity .26s', zIndex: 40 }); document.body.appendChild(fadeEl); }
    fadeEl.style.opacity = 1; setTimeout(() => { fn(); setTimeout(() => { fadeEl.style.opacity = 0; }, 160); }, 262);
  }
  async function ensure() {
    if (G || building) return; building = true;
    try { await ctx.slice(steps()); if (ctx.prewarm && G) { await ctx.prewarm(G); G.visible = inside; } } finally { building = false; }
  }
  async function enter() {
    await ensure(); if (!G) return;
    fade(() => { const [x, z] = fromHall(ENTRY_A, 0); player.vehicle = null; player.teleport(x, z, OY + 0.05); player.cam.yaw = 0; player.snapCamera && player.snapCamera();
      ctx.sfx && ctx.sfx('magic'); ctx.toast && ctx.toast('🏛️ <b>Hội Trường Vạn Đăng</b> — bên trong rộng gấp 10 lần bên ngoài! Cầu thang tự di chuyển dẫn lên 2 tầng ban công.', 6000); });
  }
  function leave() {
    fade(() => { const [u, v] = GATE_OLD(), [x, z] = toWorld(u + 2.6, v); player.teleport(x, z, PY + 0.05); player.cam.yaw = PI; player.snapCamera && player.snapCamera(); });
  }

  // ---------- mỗi khung ----------
  const prevZone = ctx.zoneAt;
  ctx.zoneAt = (x, z) => { if (inside) return 'Học viện Pha Lê · Hội Trường Vạn Đăng'; return prevZone ? prevZone(x, z) : null; };
  function update(dt) {
    const p = player.pos, now = performance.now(), T0 = Date.now() / 1000;
    let [a, b] = toHall(p.x, p.z);
    inside = !!G && inHall(a, b, p.y); ctx.noGlide = inside;   // glider.js: không tự bung diều khi rơi trong hội trường (đã có Đệm Mây)
    const [gu, gv] = GATE_OLD(), [lu, lv] = toLocal(p.x, p.z), dOld = Math.hypot(lu - gu, lv - gv), nearOld = Math.abs(p.y - PY) < 13;
    if (dOld < 89 && nearOld) { buildOldGate(); if (dOld < 34) ensure(); }
    if (gateOld) gateOld.visible = dOld < 89 && nearOld;
    if (dOld < 2.8 && Math.abs(p.y - PY) < 2 && !player.vehicle && ctx.offer) ctx.offer('🪞 Bước vào Cổng Gương', enter, 9);
    if (U) U.U0.uTime.value = T0 % 10000;
    garden.update(dt, inside);
    if (garden.inside) lastIn = now;   // đang ở trong tranh: giữ hội trường để quay về không khựng
    if (!G) return;
    if (inside) lastIn = now;
    else if (now - lastIn > 89000 && dOld > 89 && !building) { ctx.scene.remove(G); freeAll(G); G = null; flights = []; fires = []; return; }
    G.visible = inside;
    if (!inside) return;
    if (ctx.weather && ctx.weather.cur) { const w = ctx.weather.cur; w.r = 0; w.f = 0; }   // trong nhà: không mưa, không sương
    // cầu thang: cập nhật vị trí, chở người đứng trên nhịp
    const ly = p.y - OY; let carried = false;
    for (const f of flights) {
      const pa = f.a, pth = f.th;
      if (f.kind === 'slide') { const st = slideAt(f.k, T0); f.a = st.a; f.st = st; f.mesh.position.set(f.sgn * SL.b, 0, -f.a); }
      else { const st = swingAt(f.k, T0); f.th = st.th; f.st = st; f.mesh.position.set(f.sgn * SW.b, B1.y, -SW.a); f.mesh.rotation.y = f.sgn * f.th; }
      f.mesh.updateMatrix && (f.mesh.matrixAutoUpdate = true);
      if (carried) continue;
      const hy = flightY(f, a, b, pa, pth);
      if (hy === null || Math.abs(ly - hy) > 0.45) continue;
      if (f.kind === 'slide' && f.a !== pa) { a += f.a - pa; carried = true; }
      else if (f.kind === 'swing' && f.th !== pth) {   // xoay người quanh chân thang cùng góc với nhịp
        const [c0, s0] = swDir(f.sgn, pth), [c1, s1] = swDir(f.sgn, f.th), x = a - SW.a, z = b - f.sgn * SW.b, d = x * c0 + z * s0, w = -x * s0 + z * c0;
        a = SW.a + d * c1 - w * s1; b = f.sgn * SW.b + d * s1 + w * c1; player.cam.yaw += Math.atan2(s1, c1) - Math.atan2(s0, c0); carried = true;
      }
      if (f.st && !f.st.moving && f.st.left < 3 && now - warnT > 9000 && ctx.toast) { warnT = now; ctx.toast('🔔 Cầu thang sắp di chuyển — đứng yên trên bậc sẽ được chở theo an toàn!', 2600); }
    }
    // giữ trong lan can cầu thang (không bước ra hư không khi đang ở giữa chừng)
    for (const f of flights) {
      const s = f.sgn;
      if (f.kind === 'slide') { const da = a - f.a, db = (b - s * SL.b) * s; if (da > 0.5 && da < SL.L - 2.6 && Math.abs(db) < SL.w + 0.4 && Math.abs(ly - flightY(f, a, s * SL.b + db * s)) < 0.6 && Math.abs(db) > SL.w - 0.25) b = s * SL.b + s * Math.sign(db) * (SL.w - 0.25); }
      else { const [c, sn] = swDir(s, f.th), x = a - SW.a, z = b - s * SW.b, d = x * c + z * sn, w = -x * sn + z * c;
        if (d > 0.5 && d < SW.L - 0.5 && Math.abs(w) < SW.w + 0.4 && Math.abs(w) > SW.w - 0.25 && Math.abs(ly - (B1.y + (B2.y - B1.y) * d / SW.L)) < 0.6) { const w2 = Math.sign(w) * (SW.w - 0.25); a = SW.a + d * c - w2 * sn; b = s * SW.b + d * sn + w2 * c; } }
    }
    // lan can ban công: không bước ra mép trong (trừ chỗ có thang cập)
    const ab = Math.abs(b), sg = Math.sign(b) || 1;
    const onFl = flights.some(f => { const h = flightY(f, a, b); return h !== null && Math.abs(ly - h) < 0.6; });
    if (!onFl) {
      if (Math.abs(ly - B1.y) < 0.6 && a > B1.sa + 0.2 && a < B1.a1 && ab < B1.b0 + 0.35 && ab > B1.b0 - 1.4) b = sg * (B1.b0 + 0.35);
      if (Math.abs(ly - B1.y) < 0.6 && a < B1.sa + 0.35 && a > B1.sa - 1.4 && ab < B1.b0) a = B1.sa - 0.35;
      if (Math.abs(ly - B2.y) < 0.6 && ab < B2.b0 + 0.35 && ab > B2.b0 - 1.4) b = sg * (B2.b0 + 0.35);
    }
    { const [x, z] = fromHall(a, b); p.x = x; p.z = z; }
    // Đệm Mây: rơi trong hội trường → rơi chậm, không đau
    if (player.vy < -4.2 && ly > 3.4) { player.vy = -4.2; if (!feather++) { ctx.sfx && ctx.sfx('magic'); } if (feather === 1 && ctx.toast) ctx.toast('☁️ <b>Đệm Mây</b> của hội trường đỡ em — rơi từ ban công không sao đâu!', 4000); }
    if (p.y < OY - 30) { const [x, z] = fromHall(ENTRY_A, 0); player.teleport(x, z, OY + 0.05); }
    for (const fl of fires) for (const m of fl.children) m.scale.y = 0.8 + 0.3 * Math.sin(T0 * 11 + (m.userData.ph || m.position.x) * 3);
    if (Math.hypot(a - 0.8, b) < 2.8 && ly < 2 && ctx.offer) ctx.offer('🪞 Ra Đại sảnh', leave, 9);
    // tranh: tìm bức gần nhất trước mặt (≤ 3,4 m, đúng tầng) → thức dậy + mời nghe kể
    let near = null, nd = 3.4;
    for (const P of paints) { const lvl = P.up ? B1.y : 0; if (Math.abs(ly - lvl) > 1.2) continue; const d = Math.hypot(a - P.a, b - P.s * (HW - 1.2)); if (d < nd) { nd = d; near = P; } }
    PF.uWake.value += ((near ? 1 : 0) - PF.uWake.value) * Math.min(1, dt * 4); if (near) PF.uFocus.value = near.i;
    if (near && near.i === 16 && ctx.offer) ctx.offer('🌌 Bước vào tranh "Đêm đầy sao"', () => garden.enter(backFromGarden), 9);
    else if (near && ctx.offer) { const [t, au, yr, fact] = PAINT[near.i]; ctx.offer('🖼️ Nghe tranh kể', () => { ctx.sfx && ctx.sfx('magic'); ctx.toast && ctx.toast(`🖼️ <b>${t}</b> · ${au}${yr ? ', ' + yr : ''}<br>${fact}`, 7000); }, 8); }
  }
  async function backFromGarden() { await ensure(); const [x, z] = fromHall(20.6, -31); player.teleport(x, z, OY + B1.y + 0.05); player.cam.yaw = -PI / 2; player.snapCamera && player.snapCamera(); }
  function build() {}
  function unbuild() { garden.unbuild(); if (G) { ctx.scene.remove(G); freeAll(G); G = null; flights = []; fires = []; } if (gateOld) { ctx.scene.remove(gateOld); freeAll(gateOld); gateOld = null; } }
  ctx.grandHall = { enter, leave, garden, get inside() { return inside; }, get built() { return !!G; } };   // gỡ lỗi: __island.grandHall.enter()
  return { build, unbuild, update };
}
