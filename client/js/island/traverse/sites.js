// traverse/sites.js — Đặt thang ở vài chỗ trong thế giới (thử lại mỗi 2 s tới khi sàn/bến của khu đó đã dựng — nhiều khu nạp lười):
//   🪜 cầu tàu Làng chài Vịnh Én (từ biển lên) · 🪜 bến gỗ Hải đăng Mũi Sóng · 🪜 bến hồ Rừng Học viện Pha Lê ·
//   🌳 chòi cây trên cổ thụ khổng lồ Rừng Thiên Định (sàn cao 5 m, thang dây) — chỗ ngắm chim, có biển gỗ nhỏ.
import * as THREE from 'three';
import { PHI } from '../layout.js';

export function placeSites(ctx, T) {
  const { terrain } = ctx, deckAt = (x, z) => (ctx.groundExtra ? ctx.groundExtra(x, z, 99) : -99) > terrain.heightAt(x, z) + 0.3;
  const sites = [
    { id: 'village', mod: () => import('../sea/site.js'), go: S => { const [x, z] = S.toW(20, S.PIER_V), [x2, z2] = S.toW(20, S.PIER_V + 1); return { x, z, ox: x2 - x, oz: z2 - z }; } },
    { id: 'lighthouse', mod: () => import('../lighthouse/plan.js'), go: L => { const [x, z] = L.toWorld(44.5, 0), [x2, z2] = L.toWorld(45.5, 0); return { x, z, ox: x2 - x, oz: z2 - z }; } },
    { id: 'lake', mod: () => import('../academy/plan.js'), go: A => { const F = A.FOREST.lake, [x, z] = A.toWorld(F.u - 27, F.v), [x2, z2] = A.toWorld(F.u - 26, F.v); return { x, z, ox: x2 - x, oz: z2 - z }; } },
  ];
  let tries = 0;
  const tick = async () => {
    tries++;
    for (const s of sites) {
      if (s.done) continue;
      try { const M = await s.mod(), o = s.go(M); if (!deckAt(o.x, o.z)) continue; s.done = T.ladderAtEdge({ ...o, name: s.id }) || true; }
      catch (e) { s.done = true; console.warn('[traverse] thang', s.id, e); }
    }
    if (sites.some(s => !s.done) && tries < 300) setTimeout(tick, 2000);
  };
  const startAfterBoot = () => ctx.warmed ? setTimeout(tick, 800) : setTimeout(startAfterBoot, 500);
  startAfterBoot();
  treehouse(ctx, T);
}

// Chòi cây: sàn 3,4 × 3,4 m cao 5 m bên thân cổ thụ (Rừng Thiên Định, trảng cổ thụ trước cầu khỉ), cột chống, lan can 2 phía, thang dây.
function treehouse(ctx, T) {
  const TX = -121.5, TZ = -301.5, R = 1.5, y = ctx.terrain.heightAt(TX + R + 1.7, TZ) + 5;
  const x0 = TX + R - 0.2, x1 = x0 + 3.4, z0 = TZ - 1.7, z1 = TZ + 1.7;
  ctx.decks = ctx.decks || []; ctx.decks.push({ x0, x1, z0, z1, y });   // bản đồ vẽ sàn
  const prev = ctx.groundExtra;   // mặt đi (school-town chỉ tra ctx.decks trong khu thị trấn → tự nối vào chuỗi groundExtra)
  ctx.groundExtra = (x, z, yy) => { const h = prev ? prev(x, z, yy) : -99; return x >= x0 && x <= x1 && z >= z0 && z <= z1 && (yy == null || y <= yy + 1.1) && y > h ? y : h; };
  const g = new THREE.Group(); g.name = 'tr-treehouse'; ctx.scene.add(g);
  const wood = new THREE.MeshLambertMaterial({ color: '#8a5a34' }), dark = new THREE.MeshLambertMaterial({ color: '#5e3d24' });
  const box = (w, h, d, x, yy, z, m = wood) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, yy, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  box(x1 - x0, 0.16, z1 - z0, (x0 + x1) / 2, y - 0.08, TZ);
  for (const [px, pz] of [[x1 - 0.15, z0 + 0.15], [x1 - 0.15, z1 - 0.15]]) { const gy = ctx.terrain.heightAt(px, pz); box(0.18, y - gy, 0.18, px, (y + gy) / 2, pz, dark); }
  for (const z of [z0 + 0.05, z1 - 0.05]) { box(x1 - x0, 0.08, 0.08, (x0 + x1) / 2, y + 0.9, z, dark); for (let k = 0; k <= 3; k++) box(0.08, 0.9, 0.08, x0 + 0.1 + k * (x1 - x0 - 0.2) / 3, y + 0.45, z, dark); }
  // biển gỗ: chỗ ngắm chim (gợi ý dùng 🔭 ống nhòm / 🐾 rón rén)
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 / PHI); const k = c.getContext('2d');
  k.fillStyle = '#c8a46a'; k.fillRect(0, 0, c.width, c.height); k.fillStyle = '#3a2614'; k.font = 'bold 30px system-ui'; k.textAlign = 'center';
  k.fillText('🌳 Chòi ngắm chim', 128, 58); k.font = '22px system-ui'; k.fillText('Rón rén 🐾 · Ống nhòm 🔭', 128, 108);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2 / PHI), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(x1 + 0.02, y - 0.9, TZ + 0.9); sign.rotation.y = Math.PI / 2; g.add(sign);
  T.ladderAtEdge({ x: x1 - 0.8, z: TZ, ox: 1, oz: 0, rope: true, name: 'treehouse' });
}
