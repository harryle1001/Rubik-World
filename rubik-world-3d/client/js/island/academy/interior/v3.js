// academy/interior/v3.js — NỘI THẤT v3: thứ chuyển động + học tập trong các phòng mới (furnish.js bày đồ tĩnh).
//  · Nhà Ăn Tứ Linh (tầng 0): 89 nến bay lơ lửng nhấp nhô (điện thoại 55) — 2 InstancedMesh (thân nến + ngọn lửa).
//  · Phòng Thư Cú (tầng 3): 13 cú CC0 (OpenGameArt "Animal Figurines", models/alley/owl.glb) đậu giàn gỗ, quay đầu nhìn quanh.
//  · BỤC BÀI GIẢNG ở 7 phòng học: bục gỗ + cuốn sách mở phát sáng; tới gần → "📜 Bài giảng" (1 điều thú vị) rồi 3 câu hỏi
//    qua learn.js (ngân hàng câu hỏi chung, thích ứng theo lớp) — đúng ≥ 2/3: +5 🪙. Mỗi phòng 1 lần / ngày nhận thưởng.
// Hiệu năng: chỉ cập nhật khi đang ở đúng tầng; nến/cú = 3 draw call.
import * as THREE from 'three';
import { loadModel } from '../../models.js';
import { CFG } from '../../config.js';

const PI = Math.PI, GOLD = '#c9a24a';
// [điểm neo/phòng, tầng, x, z, hướng, tiêu đề, môn learn.js, tag, bài giảng]
export const LESSONS = [
  ['class0', 0, 10, 50, PI, '✨ Bùa Chú Ánh Sáng', 'kh', 'anhsang', 'Ánh sáng trắng là <b>hỗn hợp 7 màu</b>. Lăng kính tách được chúng ra — đó cũng là cách cầu vồng hiện lên sau mưa!'],
  ['class1', 1, 70, 5, 0, '🔷 Biến Hình (Hình học)', 'toan', 'hinh', 'Khối Rubik là <b>hình lập phương</b>: 6 mặt vuông, 12 cạnh, 8 đỉnh. Diện tích 1 mặt = cạnh × cạnh.'],
  ['class1b', 1, 66, 50, PI, '🦊 Sinh Vật Phép Thuật', 'kh', 'sinhvat', 'Mọi sinh vật nối với nhau bằng <b>chuỗi thức ăn</b>: cỏ → thỏ → cáo. Mất một mắt xích là cả chuỗi bị ảnh hưởng.'],
  ['potion', 2, 44.5, 50.5, PI, '🧪 Pha Chế (Hoá học an toàn)', 'kh', 'chat', 'Muối và đường <b>tan</b> trong nước; cát thì không. Đun nước bay hơi, muối sẽ hiện lại — đó là cách làm muối biển.'],
  ['herbcls', 2, 79, 36, -PI / 2, '🌱 Thảo Dược', 'kh', 'cay', 'Lá cây xanh nhờ <b>diệp lục</b>. Cây hút nước + khí CO₂, dùng ánh nắng làm ra đường và nhả khí O₂ — gọi là <b>quang hợp</b>.'],
  ['astrocls', 3, 14.5, 20.5, PI, '🔭 Thiên Văn', 'kh', 'sao', 'Mặt Trăng không tự phát sáng: nó <b>phản chiếu</b> ánh Mặt Trời. Một vòng tuần trăng dài khoảng <b>29,5 ngày</b>.'],
  ['libLect', 1, 16.5, 21.5, PI, '📚 Thư Viện — Sử Việt', 'lsdl', 'rong', 'Truyền thuyết <b>Con Rồng Cháu Tiên</b>: Lạc Long Quân và Âu Cơ sinh trăm trứng — tổ tiên của người Việt.'],
];
const LS = 'academy.lessons';
const today = () => new Date().toISOString().slice(0, 10);
const done = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } };

export function createInteriorV3(ctx, I) {
  const { player } = ctx, MOB = CFG.isMobile, NC = MOB ? 55 : 89;
  let candles = null, flames = null, owls = null, owlData = [], cur = null, busy = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(89);
  const cand = Array.from({ length: NC }, () => ({ x: 1.5 + rnd() * 26, z: 3.5 + rnd() * 19, h: 4.6 + rnd() * 2.2, p: rnd() * 6.28, s: 0.7 + rnd() * 0.6 }));

  I.onFloorBuilt((k, g) => {
    const y = I.toWorld(0, 0, k)[1];
    // bục bài giảng (gộp 1 mesh/tầng): chân gỗ, mặt nghiêng, sách mở phát sáng
    const here = LESSONS.filter(L => L[1] === k);
    if (here.length) {
      const wood = new THREE.MeshLambertMaterial({ color: '#6e4a30' }), page = new THREE.MeshBasicMaterial({ color: '#fff3c8' });
      for (const L of here) {
        const b = new THREE.Group(); b.position.set(L[2], y, L[3]); b.rotation.y = L[4];
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 1.1, 6), wood); leg.position.y = 0.55;
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.6), wood); top.position.set(0, 1.15, 0); top.rotation.x = -0.35;
        const bk = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.45), page); bk.position.set(0, 1.21, 0.02); bk.rotation.x = -0.35;
        b.add(leg, top, bk); b.userData.lectern = L[0]; g.add(b);
      }
    }
    if (k === 0) {   // nến bay Nhà Ăn
      candles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 5).translate(0, 0.21, 0), new THREE.MeshLambertMaterial({ color: '#f6efd8' }), NC);
      flames = new THREE.InstancedMesh(new THREE.ConeGeometry(0.09, 0.26, 5).translate(0, 0.55, 0), new THREE.MeshBasicMaterial({ color: '#ffc35a' }), NC);
      for (const m of [candles, flames]) { m.frustumCulled = false; m.userData.y = y; g.add(m); }
      animCandles(0);
    }
    if (k === 3) loadModel('alley/owl').then(src => {   // cú đậu giàn Phòng Thư Cú
      if (!src || owls) return; let geo = null, mat = null; src.updateMatrixWorld(true);
      src.traverse(o => { if (o.isMesh && !geo) { geo = o.geometry.clone().applyMatrix4(o.matrixWorld); mat = o.material; } });
      geo.computeBoundingBox(); const bb = geo.boundingBox, s = 0.8 / (bb.max.y - bb.min.y), c = bb.getCenter(v);
      geo.translate(-c.x, -bb.min.y, -c.z).scale(s, s, s);
      owls = new THREE.InstancedMesh(geo, mat, 13); owls.frustumCulled = false; owls.userData.y = y;
      owlData = Array.from({ length: 13 }, (_, i) => ({ x: [32, 37, 42, 46][i % 4] - 1.6 + (i * 1.3) % 3.2, z: 1.5, h: [2.3, 3.9, 5.5][i % 3], r: rnd() * 6.28, t: rnd() * 5 }));
      g.add(owls); animOwls(0, 0);
    });
  });
  function animCandles(t) {
    if (!candles) return; const y = candles.userData.y;
    for (let i = 0; i < NC; i++) { const c = cand[i]; v.set(c.x, y + c.h + Math.sin(t * 0.9 + c.p) * 0.18, c.z); sc.setScalar(c.s); m4.compose(v, q.identity(), sc); candles.setMatrixAt(i, m4); flames.setMatrixAt(i, m4); }
    candles.instanceMatrix.needsUpdate = flames.instanceMatrix.needsUpdate = true;
  }
  function animOwls(t, dt) {
    if (!owls) return; const y = owls.userData.y;
    owlData.forEach((o, i) => { o.t -= dt; if (o.t < 0) { o.t = 2 + rnd() * 5; o.to = PI + (rnd() - 0.5) * 2.4; } if (o.to !== undefined) o.r += (o.to - o.r) * Math.min(1, dt * 3);
      v.set(o.x, y + o.h + 0.08, o.z); q.setFromEuler(e.set(0, o.r, 0)); sc.setScalar(1); m4.compose(v, q, sc); owls.setMatrixAt(i, m4); });
    owls.instanceMatrix.needsUpdate = true;
  }

  // bài giảng + 3 câu hỏi
  function lesson(L) {
    if (busy || !ctx.learn) return; busy = true;
    const d = done(), paid = d[L[0]] === today();
    ctx.toast(`📜 <b>${L[5]}</b><br>${L[8]}`, 6000);
    setTimeout(() => ctx.learn.askSet({ n: 3, need: 2, s: L[6], tag: L[7], title: L[5], ava: '📜' }).then(r => {
      busy = false; if (!r || r.closed) return;
      if (r.ok && !paid) { d[L[0]] = today(); try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) {} ctx.account && ctx.account.addCoins && ctx.account.addCoins(5); ctx.toast(`🎓 Thuộc bài <b>${L[5]}</b>! 🪙 +5 đồng vàng`, 4000); }
      else if (r.ok) ctx.toast('🎓 Giỏi lắm! (Hôm nay em đã nhận thưởng phòng này rồi.)', 3000);
      else ctx.toast(`📖 Đúng ${r.n}/3 — đọc lại bài giảng rồi thử lần nữa nhé!`, 3500);
    }), 900);
  }

  let tt = 0;
  return {
    update(dt) {
      if (!I.inside) { cur = null; return; }
      tt += dt; cur = I.level;
      if (cur === 0) animCandles(tt); else if (cur === 3) animOwls(tt, dt);
      if (busy || ctx.mgActive || player.vehicle) return;
      const p = player.pos;
      for (const L of LESSONS) {
        if (L[1] !== cur) continue; const [x, y, z] = I.toWorld(L[2], L[3], L[1]);
        if (Math.abs(p.y - y) < 2 && Math.hypot(p.x - x, p.z - z) < 2.4) { ctx.offer(`📜 Bài giảng: ${L[5]}`, () => lesson(L), 9); break; }
      }
    },
  };
}
