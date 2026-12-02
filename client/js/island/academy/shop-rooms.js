// academy/shop-rooms.js — CỬA HIỆU VÀO ĐƯỢC ở 2 Phố Phép Thuật (alley.js 13 tiệm + pho2.js 8 tiệm). Thiết kế nguyên bản.
// · Đứng ngay trước cửa tiệm → "🚪 Vào trong <tiệm>": mờ 0,3 s, vào "không gian phép" cao 987 m ngay trên cửa (ngoài tầm cắt xa
//   296 m của camera → không vẽ chồng thế giới). Phòng 13 × 8 × 5 m (13/8 ≈ φ): quầy + chủ tiệm (chạm → bảng hàng/hoạt động cũ
//   của tiệm), 3 tường kệ chất ĐẦY hàng theo chủ đề (1 InstancedMesh tô màu / tiệm, 200–400 món), đồ "chủ lực" model CC0
//   (Kenney/KayKit/Quaternius — models/kit, models/alley), đèn lồng, thảm, cửa sổ sáng, biển tên tiệm trên quầy.
// · Chỉ 1 phòng tồn tại tại 1 lúc: dựng khi vào, dỡ khi ra (≈ 12–20 draw call, < 30k tam giác).
// · Va chạm: kẹp người chơi trong lòng phòng (trước quầy) theo toạ độ phòng (phòng xoay theo mặt tiền) · sàn: ctx.groundExtra.
// Nguồn cửa: ctx.shopDoors = { alley: () => [...], pho2: () => [...] }, mỗi cửa { id, name, p (Vector3 tâm mặt tiền), n (pháp tuyến
//   hướng vào nhà), open() (mở bảng hàng cũ), hero: [kind, h, look] }.
import * as THREE from 'three';
import { Batch } from './geo.js';
import { placeKit } from '../kit.js';
import { loadHero } from '../characters.js';
import { toon } from '../style.js';

const PY = 987, RW = 6.5, RD = 8, RH = 5, PI = Math.PI;
const WALL = { plaster: ['#e8dcc4', '#6e4a30'], wood: ['#a8744a', '#4a3020'], stone: ['#8d857a', '#4a4440'] };
// item: hình món hàng trên kệ · cols: bảng màu · hero: đồ chủ lực [model, x, z, scale, ry, dy] (toạ độ phòng: x ±6,5, z 0..8 vào trong)
const THEMES = {
  wand: { item: 'box', cols: ['#8a5a3a', '#a8744a', '#5a4a7a', '#c9a24a', '#7a3040', '#2f4f9a'], wall: 'wood', floor: '#5a4030', hero: [['kk_candle_triple', -2.4, 6.2, 0.9, 0, 0.92], ['furn_book_set', 2.2, 6.2, 1.2, 0.3, 0.92]], say: 'Hàng nghìn hộp đũa xếp tới trần — mỗi cây chọn một chủ nhân.' },
  sweet: { item: 'jar', cols: ['#ff7ab0', '#ffd34d', '#7ad8ff', '#9aff7a', '#ff9a4a', '#c99aff'], wall: 'plaster', floor: '#c9a87a', hero: [['food_cake', -2.6, 6.2, 1.6, 0, 0.92], ['food_cupcake', -1, 6.2, 2.4, 0, 0.92], ['food_donut', 1, 6.2, 2.4, 0, 0.92], ['food_cookie', 2.6, 6.2, 2.4, 0, 0.92], ['food_icecream', 4.6, 3, 2.4, 0, 1.0]], say: 'Lọ kẹo bảy sắc cầu vồng, bánh nướng thơm phức.' },
  book: { item: 'book', cols: ['#7a3040', '#2f4f9a', '#2f7a5a', '#c9962a', '#5a3a7a', '#8a5a3a'], wall: 'wood', floor: '#5a4030', hero: [['furn_book_set', -2, 6.2, 1.4, 0.2, 0.92], ['furn_book_set', 2, 6.2, 1.4, -0.4, 0.92], ['furn_armchair', 4.8, 2.4, 1.1, -PI / 2, 0], ['furn_lamp', 5.6, 4.2, 1.1, 0, 0]], say: 'Sách xếp kín tường, vài cuốn còn khẽ vỗ trang muốn bay.' },
  oldbook: { item: 'book', cols: ['#5a3a2a', '#6e5a3a', '#3a3028', '#7a6a4a', '#4a3a2a'], wall: 'wood', floor: '#4a3828', hero: [['furn_book_set', -2, 6.2, 1.4, 0.4, 0.92], ['kk_candle_triple', 2, 6.2, 0.9, 0, 0.92], ['kk_trunk_large_A', 4.8, 2.4, 1.1, -PI / 2, 0]], say: 'Mùi giấy cũ, sách da bạc màu và bản thảo cuộn tròn.' },
  pet: { item: 'cage', cols: ['#c9a24a', '#a8844a', '#8a7a5a'], wall: 'wood', floor: '#7a6040', hero: [['../alley/owl', -2.4, 6.2, 1, PI, 0.92], ['cat', 2.6, 3.2, 1, 0.6, 0], ['pug', -3.6, 3, 1, -0.4, 0], ['fish', 2.2, 6.2, 0.6, 0, 0.92]], say: 'Lồng cú, mèo lười, cún con — chăm thú cưng là học tính kiên nhẫn.' },
  broom: { item: 'rack', cols: ['#a8744a', '#c9a24a', '#6e4a30'], wall: 'wood', floor: '#6e5038', hero: [['../alley/broom', -5.6, 4, 1.6, PI / 2, 1.2], ['../alley/broom', 5.6, 4, 1.6, -PI / 2, 1.2], ['../alley/broom', 0, 6.3, 1.6, 0, 1.4], ['prop_workbench', 4.4, 2.2, 3, -PI / 2, 0]], say: 'Cán chổi gỗ trắc, đuôi rơm vàng — xưởng thơm mùi gỗ mới.' },
  robe: { item: 'robe', cols: ['#2a2236', '#7a3040', '#2f4f9a', '#2f7a5a', '#c9962a'], wall: 'plaster', floor: '#7a5a5a', hero: [['../alley/wiz-hat', -2.2, 6.2, 1.2, 0, 0.92], ['../alley/wiz-hat', 2.2, 6.2, 1.2, 1, 0.92], ['furn_rug', 0, 3, 1.6, 0, 0]], say: 'Áo choàng 4 màu nhà Tứ Linh, mũ chóp nhọn đủ cỡ.' },
  tea: { item: 'jar', cols: ['#e8dcc4', '#c9a87a', '#7a9a6a', '#d8b08a'], wall: 'wood', floor: '#7a5a3a', hero: [['furn_table_round', -3.6, 3, 0.8, 0, 0], ['furn_table_round', 3.6, 3, 0.8, 0, 0], ['furn_chair', -3.6, 1.6, 0.9, 0, 0], ['furn_chair', 3.6, 1.6, 0.9, 0, 0], ['kk_plate_food_A', -3.6, 3, 0.8, 0, 0.8], ['kk_plate_food_B', 3.6, 3, 0.8, 0, 0.8]], say: 'Ấm trà sen, bánh quy bơ, cú mèo gật gù trên xà.' },
  map: { item: 'scroll', cols: ['#e8d8a8', '#d8c898', '#c9b888'], wall: 'wood', floor: '#6e5038', hero: [['furn_table_long', 0, 3.2, 1.2, 0, 0], ['kk_candle_triple', 2.2, 6.2, 0.9, 0, 0.92]], globe: true, say: 'Bản đồ cổ cuộn tròn, quả địa cầu, la bàn kim đỏ.' },
  clock: { item: 'clock', cols: ['#c9a24a', '#e8dcc4', '#8a6a48', '#bfe3ff'], wall: 'plaster', floor: '#5a5060', hero: [['kk_candle_triple', -2.2, 6.2, 0.9, 0, 0.92]], say: 'Tích tắc… hàng trăm đồng hồ cùng đếm giây.' },
  fire: { item: 'rocket', cols: ['#ff4b4b', '#ffd34d', '#4ab0ff', '#9aff7a', '#ff7ad0'], wall: 'stone', floor: '#5a5650', hero: [['crate', -4.6, 2.4, 2.4, 0.3, 0], ['crate', 4.6, 2.4, 2.4, -0.3, 0], ['prop_crate_bottles', -2.2, 6.2, 1.2, 0, 0.92]], say: 'Pháo hoa hoá học: mỗi màu là một nguyên tố cháy.' },
  music: { item: 'box', cols: ['#6e4a30', '#2a2236', '#c9a24a'], wall: 'wood', floor: '#5a4a5a', hero: [['music_drums', -4, 2.6, 1.3, 0.5, 0], ['music_guitar_classic', 4.6, 2.4, 1.8, -0.4, 0], ['music_trumpet', -1.8, 6.2, 2, 0, 0.92], ['music_guitar_classic', 1.8, 6.2, 1.2, 1.2, 0.92]], say: 'Đàn tranh, sáo trúc, trống da — nhạc cụ phép ngân theo 5 nốt ngũ cung.' },
  bank: { item: 'coin', cols: ['#ffd34d', '#e8b830', '#ffe38a'], wall: 'stone', floor: '#6f6a62', hero: [['kk_chest_gold', -4.6, 2.6, 1.3, 0.4, 0], ['kk_chest_gold', 4.6, 2.6, 1.3, -0.4, 0], ['chest', 0, 7.4, 1.4, PI, 0], ['prop_statue', -5.6, 6.6, 1.6, PI / 2, 0]], say: 'Kho báu dưới lòng đất, rương vàng và đồng xu xếp chồng.' },
  herb: { item: 'pot', cols: ['#4a8a3a', '#6ab04a', '#3a6a2a', '#8ac85a'], wall: 'wood', floor: '#6e5038', hero: [['plant_qt_plant', -5, 6.6, 0.8, 0, 0], ['plant_qt_plant', 5, 6.6, 0.8, 2, 0], ['prop_pot_large', -2, 6.2, 2, 0, 0.92], ['prop_pot_large', 2, 6.2, 2, 1, 0.92]], say: 'Bó lá thơm phơi khô, chậu cây phép tí hon.' },
  toy: { item: 'box', cols: ['#ff4b4b', '#ffd34d', '#4ab0ff', '#9aff7a'], wall: 'plaster', floor: '#c9a87a', hero: [['chess_king_white', -2.4, 6.2, 0.8, 0, 0.92], ['chess_queen_black', -1.6, 6.2, 0.8, 0, 0.92], ['chess_knight_white', 1.6, 6.2, 0.8, 1, 0.92], ['chess_rook_black', 2.4, 6.2, 0.8, 0, 0.92], ['play_seesaw', 4, 2.6, 0.6, 0, 0]], say: 'Con quay, cờ vua, khối Rubik đủ cỡ.' },
  scope: { item: 'scope', cols: ['#c9a24a', '#8a6a48', '#2a2236'], wall: 'stone', floor: '#2f3a5a', hero: [['kk_candle_triple', 2.2, 6.2, 0.9, 0, 0.92]], globe: true, say: 'Kính viễn vọng bằng đồng, thấu kính lồi xếp hàng.' },
  paint: { item: 'jar', cols: ['#ff4b4b', '#ffd34d', '#4ab0ff', '#9aff7a', '#ff7ad0', '#ffffff', '#2a2236'], wall: 'plaster', floor: '#d8c8b0', hero: [['furn_table', 0, 3, 1.1, 0, 0]], say: 'Hũ màu vẽ biết bay — trộn 2 màu ra màu thứ ba.' },
};
// tiệm → chủ đề (alley.js id, pho2.js theo tên)
const BY_ID = { wand: 'wand', sweet: 'sweet', book: 'book', oldbook: 'oldbook', pet: 'pet', broom: 'broom', robe: 'robe', tea: 'tea', map: 'map', clock: 'clock', fire: 'fire', music: 'music', bank: 'bank', herb: 'herb' };
const BY_NAME = [[/Kem/, 'sweet'], [/Màu Vẽ/, 'paint'], [/Kính Thiên Văn/, 'scope'], [/Nhạc Cụ/, 'music'], [/Giấy Cuộn/, 'map'], [/Đồ Chơi/, 'toy'], [/Bánh/, 'sweet'], [/Vườn Ươm/, 'herb']];
export const themeOf = d => THEMES[BY_ID[d.id] || (BY_NAME.find(([r]) => r.test(d.name)) || [])[1] || 'book'];

// hình món hàng (đặt gốc ở đáy, cao ~0,2–0,45 m)
function itemGeo(kind) {
  switch (kind) {
    case 'box': return new THREE.BoxGeometry(0.34, 0.07, 0.08).translate(0, 0.035, 0);
    case 'book': return new THREE.BoxGeometry(0.07, 0.32, 0.24).translate(0, 0.16, 0);
    case 'jar': return new THREE.CylinderGeometry(0.11, 0.12, 0.3, 7).translate(0, 0.15, 0);
    case 'scroll': return new THREE.CylinderGeometry(0.06, 0.06, 0.42, 6).rotateZ(PI / 2).translate(0, 0.06, 0);
    case 'clock': return new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12).rotateX(PI / 2).translate(0, 0.18, 0);
    case 'rocket': return new THREE.ConeGeometry(0.07, 0.42, 6).translate(0, 0.21, 0);
    case 'coin': return new THREE.CylinderGeometry(0.12, 0.12, 0.16, 9).translate(0, 0.08, 0);
    case 'pot': return new THREE.CylinderGeometry(0.13, 0.09, 0.2, 7).translate(0, 0.1, 0);
    case 'cage': return new THREE.CylinderGeometry(0.18, 0.18, 0.42, 8, 1, true).translate(0, 0.21, 0);
    case 'rack': return new THREE.BoxGeometry(0.05, 0.5, 0.05).translate(0, 0.25, 0);
    case 'robe': return new THREE.ConeGeometry(0.22, 0.85, 6).translate(0, -0.42, 0);
    case 'scope': return new THREE.CylinderGeometry(0.05, 0.08, 0.5, 7).rotateZ(PI / 2.6).translate(0, 0.12, 0);
  }
  return new THREE.BoxGeometry(0.2, 0.2, 0.2).translate(0, 0.1, 0);
}

// ánh đèn trong tiệm: cộng màu × 0,34 (đèn lồng, nến) → tiệm gỗ không tối om dù ngoài trời là đêm
const LIFT = { value: 0.34 }, lifts = new Map();
function lift(m, own) {
  if (!own && lifts.has(m)) return lifts.get(m); const c = own ? m : m.clone();
  c.onBeforeCompile = sh => { sh.uniforms.uLift = LIFT; sh.fragmentShader = 'uniform float uLift;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uLift;'); };
  c.customProgramCacheKey = () => 'shop-room-lift'; c.needsUpdate = true; if (!own) lifts.set(m, c); return c;
}

export function createShopRooms(ctx) {
  const { player, scene } = ctx;
  let room = null, busy = false;
  const doors = () => Object.values(ctx.shopDoors || {}).flatMap(f => { try { return f() || []; } catch (e) { return []; } });
  // phòng → thế giới: gốc = tâm mặt tiền nâng lên PY, +z phòng = n (vào trong), +x phòng = trục ngang mặt tiền
  const frame = d => { const n = d.n.clone().setY(0).normalize(), ry = Math.atan2(n.x, n.z); return { o: new THREE.Vector3(d.p.x, PY, d.p.z), ry, c: Math.cos(ry), s: Math.sin(ry) }; };
  const toW = (F, x, z) => [F.o.x + x * F.c + z * F.s, F.o.z - x * F.s + z * F.c];
  const toR = (F, wx, wz) => { const dx = wx - F.o.x, dz = wz - F.o.z; return [dx * F.c - dz * F.s, dx * F.s + dz * F.c]; };

  function build(d) {
    const T = themeOf(d), F = frame(d), g = new THREE.Group(); g.name = 'shop-room'; g.position.copy(F.o); g.rotation.y = F.ry;
    const B = new Batch(), G = new Batch(), [wc, tc] = WALL[T.wall];
    // vỏ phòng: sàn, trần dầm, 4 tường (tường trước có cửa + 2 cửa sổ), chân tường gỗ
    B.box(-RW, RW, -0.2, 0, 0, RD, T.floor); B.box(-RW, RW, RH, RH + 0.2, 0, RD, tc);
    for (let x = -RW + 1.3; x < RW; x += 2.6) B.box(x - 0.14, x + 0.14, RH - 0.35, RH, 0, RD, tc);
    B.box(-RW - 0.2, -RW, 0, RH, 0, RD, wc); B.box(RW, RW + 0.2, 0, RH, 0, RD, wc); B.box(-RW, RW, 0, RH, RD, RD + 0.2, wc);
    B.box(-RW, -0.9, 0, RH, -0.2, 0, wc); B.box(0.9, RW, 0, RH, -0.2, 0, wc); B.box(-0.9, 0.9, 2.4, RH, -0.2, 0, wc);
    B.box(-1.05, -0.9, 0, 2.5, -0.25, 0.05, tc); B.box(0.9, 1.05, 0, 2.5, -0.25, 0.05, tc); B.box(-1.05, 1.05, 2.4, 2.55, -0.25, 0.05, tc);   // khung cửa
    for (const sx of [-1, 1]) { G.box(sx * 3.6 - 1, sx * 3.6 + 1, 1.2, 3.0, 0.02, 0.06, '#ffe8b0'); B.box(sx * 3.6 - 0.05, sx * 3.6 + 0.05, 1.2, 3.0, 0.06, 0.1, tc); B.box(sx * 3.6 - 1, sx * 3.6 + 1, 2.08, 2.14, 0.06, 0.1, tc); }
    for (const [x0, x1, z0, z1] of [[-RW, RW, 0, 0.15], [-RW, -RW + 0.15, 0, RD], [RW - 0.15, RW, 0, RD], [-RW, RW, RD - 0.15, RD]]) B.box(x0, x1, 0, 0.3, z0, z1, tc);
    G.box(-0.85, 0.85, 0.01, 2.35, 0.02, 0.05, '#2a1a10');   // ô cửa tối (ra phố)
    // quầy hàng + mặt quầy + biển tên phát sáng phía sau
    B.box(-3.4, 3.4, 0, 0.84, 5.7, 6.6, tc); B.box(-3.55, 3.55, 0.84, 0.92, 5.6, 6.7, '#c9a24a');
    G.box(-2.2, 2.2, 3.4, 4.2, RD - 0.06, RD - 0.02, '#1a1430');
    // kệ: 2 tường bên (z 1,2..5,4) + tường sau 2 bên quầy, 4 tầng ván
    const shelves = [];
    for (const sx of [-1, 1]) shelves.push({ x0: sx * (RW - 0.45), z0: 1.2, z1: 5.4, side: sx });
    for (const [x0, x1] of [[-RW + 0.6, -3.8], [3.8, RW - 0.6]]) shelves.push({ back: true, x0, x1, z: RD - 0.45 });
    shelves.push({ back: true, x0: -2.4, x1: 2.4, z: RD - 0.45, hi: true });   // giữa tường sau (trên cao, sau chủ tiệm)
    const H = [0.55, 1.25, 1.95, 2.65, 3.35], slots = [];
    for (const s of shelves) {
      const hs = s.hi ? [2.4, 3.1] : H;
      if (s.back) { for (const h of hs) B.box(s.x0, s.x1, h - 0.06, h, s.z - 0.35, s.z + 0.35, tc); B.box(s.x0 - 0.06, s.x0, 0, hs[hs.length - 1] + 0.4, s.z - 0.35, s.z + 0.35, tc); B.box(s.x1, s.x1 + 0.06, 0, hs[hs.length - 1] + 0.4, s.z - 0.35, s.z + 0.35, tc);
        for (const h of hs) for (let x = s.x0 + 0.2; x < s.x1 - 0.1; x += 0.24) slots.push([x, h, s.z, 0]); }
      else { const x = s.x0; for (const h of H) B.box(x - 0.35, x + 0.35, h - 0.06, h, s.z0, s.z1, tc); for (const z of [s.z0, s.z1]) B.box(x - 0.35, x + 0.35, 0, H[H.length - 1] + 0.4, z - 0.03, z + 0.03, tc);
        for (const h of H) for (let z = s.z0 + 0.2; z < s.z1 - 0.1; z += 0.24) slots.push([x, h, z, PI / 2]); }
    }
    // hàng hoá: 1 InstancedMesh tô màu từng món
    const kind = T.item, geo = itemGeo(kind), per = kind === 'box' || kind === 'coin' ? 3 : 1;
    const N = slots.length * per, im = new THREE.InstancedMesh(geo, lift(toon('#ffffff', { unique: true }), true), N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
    let i = 0, r = 13; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (const [x, h, z, a] of slots) for (let k = 0; k < per; k++) {
      const hang = kind === 'robe' ? 0.9 : 0;
      v.set(x + (rnd() - 0.5) * 0.04, h + k * (kind === 'coin' ? 0.16 : 0.075) + hang, z); q.setFromEuler(e.set(0, a + (rnd() - 0.5) * 0.25, 0));
      m.compose(v, q, one.setScalar(0.85 + rnd() * 0.3)); im.setMatrixAt(i, m); im.setColorAt(i, col.set(T.cols[Math.floor(rnd() * T.cols.length)])); i++;
    }
    im.count = i; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.userData.own = true; g.add(im);
    // quả địa cầu (tiệm bản đồ / kính thiên văn)
    if (T.globe) { B.add(new THREE.CylinderGeometry(0.06, 0.25, 1.0, 6), '#6e4a30', -4.4, 0.5, 3); B.add(new THREE.SphereGeometry(0.5, 12, 8), '#3f7fa8', -4.4, 1.5, 3); B.add(new THREE.TorusGeometry(0.58, 0.03, 4, 20), '#c9a24a', -4.4, 1.5, 3, 0, 0, 0.4); }
    // đèn lồng treo + thảm lối đi
    B.box(-1.2, 1.2, 0.005, 0.02, 0.6, 5.4, '#7a3040');
    const mesh = new THREE.Mesh(B.build(), lift(toon('#ffffff', { vertexColors: true, unique: true }), true)), glow = new THREE.Mesh(G.build(), new THREE.MeshBasicMaterial({ vertexColors: true }));
    mesh.userData.own = glow.userData.own = true; g.add(mesh, glow);
    placeKit(g, 'prop_lantern_hanging', [[-3.2, RH - 1.4, 3.2, 1.6, 0], [3.2, RH - 1.4, 3.2, 1.6, 0]], { shadow: false });
    const hero = {}; for (const [name, x, z, s, ry, dy] of T.hero) (hero[name] = hero[name] || []).push([x, dy, z, s, ry]);
    for (const [name, list] of Object.entries(hero)) placeKit(g, name, list, { shadow: false }).then(ims => { for (const im of ims) if (!Array.isArray(im.material)) im.material = lift(im.material); });
    // biển tên tiệm trên tường sau (canvas)
    { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const k = c.getContext('2d'); k.fillStyle = '#1a1430'; k.fillRect(0, 0, 512, 96); k.strokeStyle = '#c9a24a'; k.lineWidth = 6; k.strokeRect(6, 6, 500, 84); k.fillStyle = '#ffe3a0'; k.font = 'bold 40px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(d.name, 256, 50, 480);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.79), new THREE.MeshBasicMaterial({ map: tex })); sg.position.set(0, 3.8, RD - 0.07); sg.rotation.y = PI; sg.userData.own = true; g.add(sg); }
    g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.userData.noCamOcc = true; } });
    scene.add(g);
    const R = { d, T, F, g, keeper: null, kp: [0, 6.9] };
    if (d.hero) loadHero(...d.hero).then(h => { if (!h || room !== R) return; h.npc = true; h.model.position.set(0, 0, 6.9); h.model.rotation.y = PI; g.add(h.model); h.anim.play(h.set.idle, 0); R.keeper = h; });
    return R;
  }
  function dispose(R) {   // chỉ huỷ hình của phòng (lưới kit/nhân vật dùng chung giữ nguyên; InstancedMesh kit chỉ bỏ bộ đệm instance)
    scene.remove(R.g);
    R.g.traverse(o => { if (o.userData.own) { o.geometry.dispose(); const mt = o.material; if (mt.map) mt.map.dispose(); mt.dispose(); if (o.isInstancedMesh) o.dispose(); } else if (o.isInstancedMesh) o.dispose(); });
  }
  // vào / ra (mờ dần như nội thất lâu đài)
  let fadeEl = null;
  function fade(fn) {
    if (!fadeEl) { fadeEl = document.createElement('div'); Object.assign(fadeEl.style, { position: 'fixed', inset: 0, background: '#0d0a14', opacity: 0, pointerEvents: 'none', transition: 'opacity .3s', zIndex: 40 }); document.body.appendChild(fadeEl); }
    busy = true; fadeEl.style.opacity = 1; setTimeout(() => { fn(); setTimeout(() => { fadeEl.style.opacity = 0; busy = false; }, 120); }, 300);
  }
  function enter(d) {
    fade(() => {
      if (room) dispose(room); room = build(d);
      const [x, z] = toW(room.F, 0, 1.4); player.teleport(x, z, PY + 0.05); player.cam.yaw = room.F.ry + PI; player.snapCamera && player.snapCamera();
      ctx.sfx && ctx.sfx('ui'); ctx.toast(`🛍️ <b>${d.name}</b> — ${room.T.say} Tới quầy gặp chủ tiệm nhé!`, 5000);
    });
  }
  function leave() {
    if (!room) return; const R = room;
    fade(() => { const n = R.d.n, p = R.d.p; player.teleport(p.x - n.x * 1.6, p.z - n.z * 1.6, p.y + 0.05); player.cam.yaw = Math.atan2(n.x, n.z); player.snapCamera && player.snapCamera(); dispose(R); if (room === R) room = null; });
  }

  const prevExtra = ctx.groundExtra;
  ctx.groundExtra = (x, z, y) => {
    const h0 = prevExtra ? prevExtra(x, z, y) : -99;
    if (!room || y === undefined || y < PY - 21) return h0;
    const [rx, rz] = toR(room.F, x, z); return Math.abs(rx) < RW + 0.5 && rz > -1 && rz < RD + 0.5 ? Math.max(h0, PY) : h0;
  };
  const prevZone = ctx.zoneAt;
  ctx.zoneAt = (x, z) => (room && player.pos.y > PY - 21 ? `Phố Phép Thuật · ${room.d.name}` : prevZone ? prevZone(x, z) : null);

  function update(dt) {
    const p = player.pos;
    if (room) {
      if (p.y < PY - 21 || p.y > PY + 34) { dispose(room); room = null; return; }   // đã rời bằng cách khác (dịch chuyển, chổi…)
      if (ctx.weather && ctx.weather.cur) { const w = ctx.weather.cur; w.r = 0; w.f = 0; }
      // kẹp trong lòng phòng, trước quầy
      let [rx, rz] = toR(room.F, p.x, p.z); const cx = Math.max(-RW + 1.0, Math.min(RW - 1.0, rx)), cz = Math.max(0.45, Math.min(5.3, rz));
      if (cx !== rx || cz !== rz) { const [x, z] = toW(room.F, cx, cz); p.x = x; p.z = z; }
      if (room.keeper) { room.keeper.anim.update(dt); const [kx, kz] = toW(room.F, 0, 6.9); room.keeper.model.rotation.y = Math.atan2(p.x - kx, p.z - kz) - room.F.ry; }
      if (busy || player.vehicle) return;
      if (rz < 1.3 && Math.abs(rx) < 1.3) ctx.offer('🚪 Ra phố', leave, 9);
      else if (rz > 4.2 && Math.abs(rx) < 3.6) ctx.offer(`🛍️ ${room.d.name}`, () => room.d.open && room.d.open(), 9);
      return;
    }
    if (busy || player.vehicle || p.y > 600) return;
    for (const d of doors()) {
      if (Math.abs(p.y - d.p.y) > 2) continue;
      const dx = p.x - d.p.x, dz = p.z - d.p.z;
      if (dx * dx + dz * dz < 2.0) { ctx.offer(`🚪 Vào trong ${d.name}`, () => enter(d), 8.5); break; }
    }
  }
  return (ctx.shopRooms = { update, enter, leave, get inside() { return !!room; }, get room() { return room; }, doors });
}
