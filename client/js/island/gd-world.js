// gd-world.js — LẤP VÙNG TRỐNG & DẪN LỐI (skill game-design · level-world: điểm hút, vụn bánh mì, mật độ 30–60 s, 5 yếu tố Lynch).
// Số liệu vùng trống đo bằng tools/gd-density.mjs (lưới walk-bot) → docs/gd-audit-world.md. Mỗi vùng trống > 30 s đi bộ:
//   🗿 TRẠM KHÁM PHÁ: cột đá cao 8 m (Fibonacci) mũ Rubik + đèn lồng đỉnh — MỐC nhìn từ xa ban ngày, ĐÈN sáng ban đêm (điểm hút);
//      lại gần (≤ 3,4 m): "📜 Đọc bia" → 1 mẩu chuyện về nơi này + 1 câu hỏi theo môn (learn.js thích ứng) → 🪙 3 · 5 · 8 lần đầu.
//   🏮 ĐÈN LỒNG VỤN BÁNH MÌ: cột gỗ 1,6 m + đèn, cách nhau 13 m, từ trạm về đường/điểm quan tâm gần nhất (lối có ánh sáng ấm).
// Cả đảo: 4 InstancedMesh (đá, mũ, cột đèn, đèn) = 4 draw call, ≤ 2k tam giác. Đèn dùng chung mat('lampGlow') (sáng theo đêm).
// Mốc ghi vào ctx.mapPlaces (bản đồ M) + ctx.gd.pois() (tools/gd-density.mjs đo lại sau khi sửa).
import * as THREE from 'three';
import { mat } from './standard.js';
import { PHI } from './layout.js';
import { CFG } from './config.js';
const WL = CFG.island.waterLevel;

// [tên, x, z, môn learn.js, câu chuyện môi trường, [đích đèn lồng x, z]]
export const STATIONS = [   // 8 trạm (Fibonacci) = vị trí k-center của tools/gd-density.mjs --greedy (ô xa điểm quan tâm nhất, cách nước ≥ 13 m)
  ['Bến Đá Làng Cổ', -666, 273, 'lsdl', 'Bậc đá mòn vẹt ven sông: ngày xưa thuyền buôn cập bến đổi gạo lấy muối. Rêu xanh mọc trên vết dây buộc thuyền còn hằn sâu.', [-598, 150]],
  ['Giếng Làng Cũ', -694, 7, 'tv', 'Giếng đá ong cạnh gốc đa: “Uống nước nhớ nguồn”. Thành giếng có vết gàu múc mòn thành rãnh — bao thế hệ đã múc nước ở đây.', [-626, 119]],
  ['Đỉnh Gió Bắc', -46, -779, 'kh', 'Cột đo gió nghiêng về phía nam: gió bắc thổi quanh năm làm cây mọc lệch một bên. Nhìn cây là đoán được hướng gió!', [0, -653]],
  ['Dốc Băng Đông', 130, -677, 'kh', 'Một đôi găng tay bỏ quên trên tảng đá: băng tan buổi trưa rồi đóng lại ban đêm, nước nở ra khi đông làm nứt cả đá.', [0, -653]],
  ['Trạm Đo Mưa', -127, -689, 'toan', 'Ống đo mưa còn ghi vạch 13 mm, 21 mm, 34 mm… Người gác trạm cộng lượng mưa mỗi ngày để biết tháng nào mưa nhiều nhất.', [-55, -595]],
  ['Rừng Thông Reo', -538, -223, 'kh', 'Gió lùa qua lá kim nghe vi vu như tiếng sáo. Quả thông khô rơi đầy gốc — vảy quả mở ra khi trời nắng để hạt bay theo gió.', [-491, -152]],
  ['Mỏm Chim Biển', -519, -75, 'ta', 'Lông chim trắng vương trên đá và tổ rơm trong hốc: hải âu (seagull) làm tổ nơi cao, gió mạnh, xa người.', [-491, -152]],
  ['Đồi Ngắm Ga', -217, 63, 'toan', 'Ghế gỗ hướng về đường ray: ai đó đã khắc “tàu qua lúc 7:00, 7:13, 7:26…”. Cứ 13 phút một chuyến — em đoán chuyến tiếp theo?', [-241, 93]],
];

export function createGdWorld(ctx) {
  const scene = ctx.scene, gY = (x, z) => Math.max(ctx.terrain.heightAt(x, z), ctx.groundExtra ? ctx.groundExtra(x, z, 99) : -99);
  const S = STATIONS.map(([n, x, z, s, tale, to]) => ({ n, x, z, s, tale, to, done: false }));
  const LAMP = []; for (const st of S) { if (!st.to) continue; const dx = st.to[0] - st.x, dz = st.to[1] - st.z, L = Math.hypot(dx, dz), k = Math.floor(L / 13);
    for (let i = 1; i <= k; i++) { const t = i * 13 / L, side = (i % 2 ? 1 : -1) * 1.6, x = st.x + dx * t - dz / L * side, z = st.z + dz * t + dx / L * side; if (gY(x, z) > WL + 0.3) LAMP.push([x, z]); } }
  const o = new THREE.Object3D(), inst = (geo, m, n) => { const im = new THREE.InstancedMesh(geo, m, Math.max(1, n)); im.count = n; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; scene.add(im); return im; };
  const put = (im, i, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); };
  // cột đá: chân 1,3 m vuông + thân thon 4,2 m (tỉ lệ 1/φ) — 1 hình gộp
  const stone = new THREE.CylinderGeometry(0.42, 0.68, 4.2, 4, 1).rotateY(Math.PI / 4).translate(0, 0.55 + 2.1, 0);
  const base = new THREE.BoxGeometry(1.3, 0.55, 1.3).translate(0, 0.275, 0);
  const geoS = mergeTwo(base, stone);
  const cap = new THREE.BoxGeometry(0.89, 0.89, 0.89).translate(0, 4.75 + 0.45, 0);   // khối Rubik đỉnh (mũ) — màu rubikY
  const glowS = new THREE.OctahedronGeometry(0.34).translate(0, 5.5 + 0.34, 0);
  const post = new THREE.CylinderGeometry(0.06, 0.08, 1.6, 5).translate(0, 0.8, 0), lamp = new THREE.BoxGeometry(0.26, 0.34, 0.26).translate(0, 1.6 + 0.17, 0);
  const imS = inst(geoS, mat('stoneWarm'), S.length), imC = inst(cap, mat('rubikY'), S.length), imP = inst(post, mat('woodD'), LAMP.length), imL = inst(lamp, mat('lampGlow'), LAMP.length);
  imL.userData.noCollide = true; imC.userData.noCollide = true; imP.userData.noCollide = true;   // cột đèn 8 cm: không chặn lối
  const SC = 1.45;   // cột 5,5 m × 1,45 ≈ 8 m (Fibonacci 8): nhô trên tán cây, thấy trong 144 m
  S.forEach((st, i) => { st.y = gY(st.x, st.z); put(imS, i, st.x, st.y, st.z, i * 0.7, SC); put(imC, i, st.x, st.y, st.z, i * 0.7 + Math.PI / 4, SC); });
  LAMP.forEach(([x, z], i) => { const y = gY(x, z); put(imP, i, x, y, z); put(imL, i, x, y, z, i); });
  // đỉnh trạm: đèn bát diện
  const lampTop = new THREE.InstancedMesh(glowS, mat('lampGlow'), Math.max(1, S.length)); lampTop.count = S.length; lampTop.frustumCulled = false; lampTop.userData.noCollide = true; scene.add(lampTop);
  S.forEach((st, i) => put(lampTop, i, st.x, st.y, st.z, i, SC));
  const ALL = [imS, imC, imP, imL, lampTop]; for (const im of ALL) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere && im.computeBoundingSphere(); }
  let vis = true, visT = 0; const FAR = 144;   // ngân sách: cả 5 lưới ẩn khi người chơi xa mọi trạm > 144 m (Fibonacci; cổng trường cách trạm gần nhất 161 m) → khu thị trấn không thêm draw call
  // bản đồ: trạm là địa danh (mốc Lynch) + điểm đáp an toàn cách cột đá 3,2 m về phía đèn dẫn lối
  const landOf = st => {
    if (st.to) { const dx = st.to[0] - st.x, dz = st.to[1] - st.z, L = Math.hypot(dx, dz) || 1; return [+(st.x + dx / L * 3.2).toFixed(1), +(st.z + dz / L * 3.2).toFixed(1)]; }
    return [+(st.x + 3.2).toFixed(1), +st.z.toFixed(1)];
  };
  const MP = ctx.mapPlaces = ctx.mapPlaces || []; for (const st of S) MP.push({ id: 'gd:' + st.n, kind: 'station', n: '🗿 ' + st.n, x: st.x, z: st.z, ic: '🗿', land: landOf(st) });
  // ký ức: trạm đã đọc (island.gdStations) + đã tới gần ít nhất 1 lần (island.gdVisited)
  let seen = {}; try { seen = JSON.parse(localStorage.getItem('island.gdStations')) || {}; } catch (e) {}
  let visited = {}; try { visited = JSON.parse(localStorage.getItem('island.gdVisited')) || {}; } catch (e) {}
  for (const k in seen) if (seen[k] && !visited[k]) visited[k] = seen[k];
  const keep = () => { try { localStorage.setItem('island.gdStations', JSON.stringify(seen)); } catch (e) {} };
  const keepVisited = () => { try { localStorage.setItem('island.gdVisited', JSON.stringify(visited)); } catch (e) {} };
  const normName = name => String(name || '').replace(/^🗿\s*/, '');
  const isSeen = name => { const k = normName(name); return !!(visited[k] || seen[k]); };
  const markSeen = name => { const k = normName(name); if (!k || visited[k]) return; visited[k] = Date.now(); keepVisited(); };
  let busy = false, near = null, chk = 0;
  function read(st) {
    if (busy) return; busy = true; const first = !seen[st.n]; markSeen(st.n);
    ctx.toast && ctx.toast(`🗿 <b>${st.n}</b><br>${st.tale}`, 6800); ctx.sfx && ctx.sfx('ui');
    const q = ctx.learn && ctx.learn.ask ? ctx.learn.ask({ s: st.s, title: '🗿 ' + st.n }) : Promise.resolve(false);
    setTimeout(() => q.then(ok => { busy = false; if (ok && first) { seen[st.n] = Date.now(); keep(); const c = [3, 5, 8][Object.keys(seen).length % 3]; ctx.reward && ctx.reward({ coins: c, xp: 5 }); ctx.toast && ctx.toast(`🗿 Đã khám phá ${Object.keys(seen).length}/${S.length} trạm · 🪙 +${c}`, 3000); } else if (!ok) ctx.toast && ctx.toast('🗿 Lần sau đọc lại bia nhé — câu hỏi sẽ quay lại để em nhớ lâu!', 2600); }), 1800);
  }
  const gd = ctx.gd = { stations: S, lamps: LAMP, seen, visited, isSeen, markSeen, landing: landOf, pois: () => S.map(st => ({ x: st.x, z: st.z, n: st.n })),
    update(dt) {
      if ((visT -= dt) <= 0) { visT = 0.5; const p = ctx.player.pos, cam = ctx.camera.position; let v = false; for (const st of S) if (Math.hypot(st.x - p.x, st.z - p.z) < FAR || Math.hypot(st.x - cam.x, st.z - cam.z) < FAR) { v = true; break; } if (v !== vis) { vis = v; for (const im of ALL) im.visible = v; } }
      if ((chk -= dt) <= 0) {
        chk = 0.25; near = null; const p = ctx.player.pos;
        for (const st of S) {
          const dx = Math.abs(st.x - p.x), dz = Math.abs(st.z - p.z);
          if (dx < 13 && dz < 13 && Math.hypot(dx, dz) < 13) markSeen(st.n);
          if (!near && dx < 3.4 && dz < 3.4) near = st;
        }
      }
      if (near && !busy && ctx.offer && !ctx.mgActive) ctx.offer(`📜 Đọc bia · ${near.n}${seen[near.n] ? ' ✔' : ''}`, () => read(near), 3);   // offer gọi mỗi khung
    } };
  return gd;
}
function mergeTwo(a, b) {   // gộp 2 BufferGeometry không chỉ mục (đủ cho hình khối đơn)
  const A = a.index ? a.toNonIndexed() : a, B = b.index ? b.toNonIndexed() : b, g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal']) { const x = A.attributes[k].array, y = B.attributes[k].array, z = new Float32Array(x.length + y.length); z.set(x); z.set(y, x.length); g.setAttribute(k, new THREE.BufferAttribute(z, 3)); }
  g.computeBoundingSphere(); return g;
}
void PHI;
