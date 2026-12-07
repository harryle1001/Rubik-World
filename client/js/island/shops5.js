// shops5.js — Phố 5 tiệm mới (PA1-A: khe Tây Nam giữa Lô 10 và Lô 11, r = 99,5..133,5 m, vỉa hè lát 2,6 m nối đường vòng R=92).
// - Ngoại thất: `fetch HEAD /assets/models/shops/0N-ngoai.glb` có → `loadModel('shops/0N-ngoai')` đặt tại tâm lô, xoay ry;
//   chưa có → khối tạm 6,8×8,5×6,8 m màu kem + biển tên (gộp 1 mesh thân + 1 atlas biển tên). Va chạm vỏ nhà chừa cửa.
// - Nội thất: "phòng trong túi" (rooms/core.js) — tới cửa bấm E hoặc bước qua ngưỡng → vào phòng;
//   nạp `0N-trong.glb` + hộp va chạm `0N.json` + người bán đứng ở vị trí trong json khi vào, dỡ khi ra. Chưa có glb → phòng tạm rỗng.
import * as THREE from 'three';
import { TOWN_Y, SHOPS5 } from './layout.js';
import { PAL, matV, MOD } from './standard.js';
import { Batch } from './academy/geo.js';
import { loadModel } from './models.js';
import { loadHero } from './characters.js';
import { panel } from './rooms/core.js';
import { freeAll } from './free.js';
import { gradientMap } from './style.js';
import { getAssetManifest } from './asset-manifest.js';

export const SHOPS = [
  { id: '01', loai: 'Tiệm Phụ kiện', name: 'Nơ & Nón', icon: '🎀', accent: '#e0503e', lines: ['Chào em! Tiệm Nơ & Nón có đủ nơ xinh, kẹp tóc và nón lá dễ thương.', 'Mỗi chiếc nón đều làm tỉ mỉ để bạn đội đi dạo phố!'] },
  { id: '02', loai: 'Tiệm Xe đạp', name: 'Bánh Xe Vàng', icon: '🚲', accent: '#d4a24a', lines: ['Chào bạn! Tiệm Bánh Xe Vàng có xe đạp từ cổ điển tới thể thao.', 'Nhớ đội mũ bảo hiểm và kiểm tra phanh trước khi lên đường nhé!'] },
  { id: '03', loai: 'Tiệm Thú cưng', name: 'Bạn Nhỏ Bốn Chân', icon: '🐾', accent: '#3f8a73', lines: ['Chào mừng tới Bạn Nhỏ Bốn Chân! Ở đây có thức ăn và đồ chơi cho cún, mèo.', 'Chăm sóc các bạn nhỏ mỗi ngày giúp các bé luôn khoẻ mạnh!'] },
  { id: '04', loai: 'Tiệm Đồ chơi & Vật phẩm', name: 'Hộp Quà Vui', icon: '🎁', accent: '#3a6fcc', lines: ['Hoan nghênh tới Hộp Quà Vui! Có đủ khối Rubik, mô hình gỗ và hộp quà bất ngờ.', 'Chơi vui xong nhớ cất đồ gọn gàng nhé!'] },
  { id: '05', loai: 'Tiệm May', name: 'Áo Dài – Áo Choàng', icon: '👘', accent: '#93402a', lines: ['Chào em! Tiệm May Áo Dài – Áo Choàng may đo từng đường kim mũi chỉ.', 'Áo dài truyền thống và áo choàng học viện đều có đủ sắc màu!'] },
].map((s, i) => {
  const t = SHOPS5.t0 + (i + 0.5) * SHOPS5.w;
  const x = +(t * SHOPS5.ux).toFixed(2), z = +(t * SHOPS5.uz).toFixed(2);
  const doorX = +(x + (SHOPS5.d / 2) * SHOPS5.vx).toFixed(2);
  const doorZ = +(z + (SHOPS5.d / 2) * SHOPS5.vz).toFixed(2);
  return { ...s, idx: i, t, x, z, doorX, doorZ, ry: SHOPS5.ry };
});

const INWARD = SHOPS5.ry + Math.PI;
const PLACE_POS = [-109.76, 39.46];
const SIGN_POS = [-91.07, 29.44];

// Biển tên gom chung 1 canvas atlas → 1 mesh / draw call duy nhất cho tất cả tiệm tạm
function makeSignAtlas() {
  const S = 1024, H = 512, cv = document.createElement('canvas');
  cv.width = S; cv.height = H;
  const g = cv.getContext('2d'), geos = [];
  let x = 0, y = 0;
  return {
    add(s, mw, mh, px, py, pz) {
      const w = 512, h = 128;
      if (x + w > S) { x = 0; y += h; }
      if (y + h > H) return;
      g.save();
      g.translate(x, y);
      g.fillStyle = '#5a3a22';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = s.accent;
      g.lineWidth = 8;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.strokeStyle = '#f6d27a';
      g.lineWidth = 3;
      g.strokeRect(12, 12, w - 24, h - 24);
      g.font = 'bold 42px system-ui';
      const title = s.name, tw = Math.min(w - 92, g.measureText(title).width), totalW = 46 + tw, x0 = (w - totalW) / 2;
      g.fillStyle = 'rgba(255, 243, 214, 0.94)';
      g.beginPath(); g.arc(x0 + 18, h * 0.43, 20, 0, Math.PI * 2); g.fill();
      g.font = '28px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s.icon, x0 + 18, h * 0.44);
      g.fillStyle = '#fff3d6'; g.font = 'bold 42px system-ui'; g.textAlign = 'left';
      g.fillText(title, x0 + 46, h * 0.44, w - 92);
      g.fillStyle = '#f6d27a';
      g.font = '600 22px system-ui'; g.textAlign = 'center';
      g.fillText(s.loai.toUpperCase(), w / 2, h * 0.78, w - 40);
      g.restore();

      const p = new THREE.PlaneGeometry(mw, mh), uv = p.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (x + uv.getX(i) * w) / S, 1 - (y + (1 - uv.getY(i)) * h) / H);
      }
      p.translate(px, py, pz);
      geos.push(p);
      x += w;
    },
    mesh() {
      if (!geos.length) return null;
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      let merged = geos[0];
      if (geos.length > 1) {
        const totalV = geos.reduce((a, b) => a + b.attributes.position.count, 0);
        const totalI = geos.reduce((a, b) => a + b.index.count, 0);
        const pos = new Float32Array(totalV * 3), norm = new Float32Array(totalV * 3), uv = new Float32Array(totalV * 2), idx = new Uint16Array(totalI);
        let vo = 0, io = 0;
        for (const p of geos) {
          pos.set(p.attributes.position.array, vo * 3);
          norm.set(p.attributes.normal.array, vo * 3);
          uv.set(p.attributes.uv.array, vo * 2);
          for (let i = 0; i < p.index.count; i++) idx[io + i] = p.index.getX(i) + vo;
          vo += p.attributes.position.count; io += p.index.count;
        }
        merged = new THREE.BufferGeometry();
        merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
        merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        merged.setIndex(new THREE.BufferAttribute(idx, 1));
      }
      const m = new THREE.Mesh(merged, new THREE.MeshToonMaterial({ map: tex, gradientMap }));
      m.name = 'shops5-temp-signs';
      return m;
    },
  };
}

// Khối vỏ tạm 6,8×8,5×6,8 m màu kem, chừa cửa đôi 1,6×2,6 m phía +z cục bộ
function addFallbackShell(B, s) {
  const hw = SHOPS5.w / 2, hd = SHOPS5.d / 2, H = SHOPS5.h;
  const dw = MOD.door2.w / 2, dh = MOD.door2.h;
  const x0 = s.t - hw, x1 = s.t + hw, wt = 0.3;
  const cream = PAL.stoneCream.hex, trim = PAL.stoneCreamL.hex, plinth = PAL.stoneCreamD.hex;

  // tường sau, trái, phải, mặt tiền chừa cửa
  B.box(x0, x1, 0, H, -hd, -hd + wt, cream);
  B.box(x0, x0 + wt, 0, H, -hd + wt, hd - wt, cream);
  B.box(x1 - wt, x1, 0, H, -hd + wt, hd - wt, cream);
  B.box(x0, s.t - dw, 0, H, hd - wt, hd, cream);
  B.box(s.t + dw, x1, 0, H, hd - wt, hd, cream);
  B.box(s.t - dw, s.t + dw, dh, H, hd - wt, hd, cream);

  // chân tường, gờ tầng, gờ mái và trần đóng đỉnh (đủ kích thước 6,8 × 8,5 × 6,8 m)
  B.box(x0 - 0.04, x1 + 0.04, 0, 0.55, -hd - 0.04, -hd + wt + 0.02, plinth);
  B.box(x0 - 0.04, x0 + wt + 0.02, 0, 0.55, -hd - 0.04, hd + 0.04, plinth);
  B.box(x1 - wt - 0.02, x1 + 0.04, 0, 0.55, -hd - 0.04, hd + 0.04, plinth);
  B.box(x0 - 0.04, s.t - dw, 0, 0.55, hd - wt - 0.02, hd + 0.04, plinth);
  B.box(s.t + dw, x1 + 0.04, 0, 0.55, hd - wt - 0.02, hd + 0.04, plinth);

  B.box(x0 - 0.06, x1 + 0.06, 3.25, 3.45, -hd - 0.06, hd + 0.06, trim);
  B.box(x0 - 0.08, x1 + 0.08, H - 0.35, H, -hd - 0.08, hd + 0.08, trim);
  // mái hiên nhỏ che cửa & khoang cửa tối
  B.box(s.t - dw - 0.35, s.t + dw + 0.35, dh + 0.05, dh + 0.25, hd, hd + 0.85, s.accent);
  B.box(s.t - dw, s.t + dw, 0, dh, hd - 0.45, hd - 0.32, '#2a2230');
}

// Va chạm vỏ nhà chừa cửa (đặt vào ctx.colliders ngay lập tức để không xuyên tường, chừa ±1,15 m trước cửa)
function addShopColliders(ctx, s) {
  const put = (u, v, r) => {
    ctx.colliders.push({
      x: s.x + u * SHOPS5.ux + v * SHOPS5.vx,
      z: s.z + u * SHOPS5.uz + v * SHOPS5.vz,
      r,
      h: SHOPS5.h,
    });
  };
  for (const u of [-2.8, -1.7, -0.6, 0.6, 1.7, 2.8]) put(u, -3.65, 0.6);
  for (const v of [-2.5, -1.2, 0, 1.2, 2.5, 3.65]) { put(-2.8, v, 0.6); put(2.8, v, 0.6); }
  for (const u of [-2.8, -1.75, 1.75, 2.8]) put(u, 3.65, 0.6);
  put(0, -0.5, 2.6);
}

// Chuyển đổi hộp va chạm từ 0N.json sang toạ độ thế giới của phòng túi
function parseJsonBoxes(json, R, ox, oz) {
  const raw = json?.boxes || json?.colliders || json?.walls;
  if (!Array.isArray(raw)) return [];
  const sx = json.coords === 'room' ? 0 : ox;
  const sz = json.coords === 'room' ? 0 : oz;
  const out = [];
  for (const b of raw) {
    let x0, z0, x1, z1, top;
    if (Array.isArray(b) && b.length >= 4) {
      if (Array.isArray(json?.colliders) && raw === json.colliders && b.length === 5) {
        const [cx, cz, w, d, ry = 0] = b;
        const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
        const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2;
        x0 = cx - hw; x1 = cx + hw; z0 = cz - hd; z1 = cz + hd; top = 2.2;
      } else {
        [x0, z0, x1, z1, top = 2.5] = b;
      }
    } else if (b && Array.isArray(b.min) && Array.isArray(b.max)) {
      x0 = b.min[0]; z0 = b.min[2]; x1 = b.max[0]; z1 = b.max[2]; top = b.max[1];
    } else if (b && b.x0 != null && b.x1 != null) {
      x0 = b.x0; x1 = b.x1; z0 = b.z0; z1 = b.z1; top = b.top ?? b.y1 ?? b.h ?? 2.5;
    } else if (b && b.x != null && b.w != null) {
      const hw = b.w / 2, hd = (b.d ?? b.w) / 2;
      x0 = b.x - hw; x1 = b.x + hw; z0 = b.z - hd; z1 = b.z + hd; top = b.top ?? b.h ?? 2.5;
    } else continue;
    out.push({
      x0: R.O[0] + sx + Math.min(x0, x1),
      x1: R.O[0] + sx + Math.max(x0, x1),
      z0: R.O[2] + sz + Math.min(z0, z1),
      z1: R.O[2] + sz + Math.max(z0, z1),
      top: R.O[1] + top,
      room: R.id,
    });
  }
  return out;
}

function parseSeller(json, ox, oz) {
  const n = json?.shopkeeper || json?.seller || json?.npc || json?.nguoi_ban;
  if (!n) return null;
  const sx = json.coords === 'room' ? 0 : ox;
  const sz = json.coords === 'room' ? 0 : oz;
  let x, y = 0, z;
  if (Array.isArray(n)) [x, y, z] = n.length >= 3 ? n : [n[0], 0, n[1]];
  else if (Array.isArray(n.pos)) [x, y, z] = n.pos.length >= 3 ? n.pos : [n.pos[0], 0, n.pos[1]];
  else { x = n.x ?? 0; y = n.y ?? 0; z = n.z ?? 0; }
  return {
    x: x + sx, y, z: z + sz,
    ry: n.ry ?? Math.PI,
    name: n.name || n.ten || n.label || 'Chủ tiệm',
    kind: n.kind || 'student-female-a',
    h: n.h || 1.62,
    look: n.look || null,
    lines: Array.isArray(n.lines) && n.lines.length ? n.lines : null,
  };
}

export function createShops5(ctx) {
  const { scene } = ctx;
  const root = new THREE.Group();
  root.name = 'shops5-root';
  scene.add(root);

  // Nhóm xoay theo trục phố PA1-A (157,5°): X cục bộ = t dọc phố, Z cục bộ = v ngang phố (+4,25..+6,85 = vỉa hè)
  const street = new THREE.Group();
  street.name = 'shops5-street';
  street.position.set(0, TOWN_Y, 0);
  street.rotation.y = SHOPS5.ry;
  root.add(street);

  // 1. Lát vỉa hè 2,6 m nối đường vòng R=92 + nền 5 tiệm (1 draw call)
  {
    const SB = new Batch();
    // mặt vỉa hè
    SB.box(SHOPS5.sw0, SHOPS5.t1, -0.15, 0.02, SHOPS5.swV0, SHOPS5.swV1, PAL.stoneWarmL.hex);
    // bó vỉa 2 mép
    SB.box(SHOPS5.sw0, SHOPS5.t1, -0.15, 0.05, SHOPS5.swV1 - 0.16, SHOPS5.swV1, PAL.stoneWarm.hex);
    SB.box(SHOPS5.sw0, SHOPS5.t1, -0.15, 0.04, SHOPS5.swV0, SHOPS5.swV0 + 0.14, PAL.stoneWarm.hex);
    // mạch gạch lát mỗi 3,4 m
    for (let t = 95.5; t < SHOPS5.t1; t += 3.4) {
      SB.box(t - 0.04, t + 0.04, 0.016, 0.024, SHOPS5.swV0 + 0.14, SHOPS5.swV1 - 0.16, PAL.stoneWarmD.hex);
    }
    // nền 5 lô tiệm + bậc cửa
    SB.box(SHOPS5.t0, SHOPS5.t1, -0.15, 0.02, -SHOPS5.d / 2, SHOPS5.d / 2, PAL.stoneWarm.hex);
    for (const s of SHOPS) {
      SB.box(s.t - 1.0, s.t + 1.0, 0.02, 0.04, SHOPS5.d / 2, SHOPS5.d / 2 + 0.6, PAL.stoneCreamL.hex);
      addShopColliders(ctx, s);
    }
    const swMesh = new THREE.Mesh(SB.build(), matV());
    swMesh.name = 'shops5-sidewalk';
    swMesh.castShadow = false;
    swMesh.receiveShadow = true;
    street.add(swMesh);
  }

  // Vòng sáng nhẹ trước 5 cửa (1 InstancedMesh = 1 draw call)
  {
    const ringGeo = new THREE.RingGeometry(0.65, 0.88, 24).rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.8, depthWrite: false });
    const rings = new THREE.InstancedMesh(ringGeo, ringMat, SHOPS.length);
    rings.name = 'shops5-door-rings';
    const o = new THREE.Object3D();
    SHOPS.forEach((s, i) => {
      o.position.set(s.doorX, TOWN_Y + 0.05, s.doorZ);
      o.updateMatrix();
      rings.setMatrixAt(i, o.matrix);
    });
    rings.instanceMatrix.needsUpdate = true;
    rings.computeBoundingSphere();
    root.add(rings);
  }

  // 2. Biển chỉ đường & điểm đến bản đồ
  if (ctx.waymarks) {
    ctx.waymarks.place('shops', 'Phố Cửa Hàng', '🛍️', PLACE_POS[0], PLACE_POS[1]);
    ctx.waymarks.sign(SIGN_POS[0], SIGN_POS[1], ['shops', 'school', 'G', 'H']);
  }
  const MP = ctx.mapPlaces = ctx.mapPlaces || [];
  if (!MP.some(q => q.n === 'Phố Cửa Hàng')) {
    MP.push({ n: 'Phố Cửa Hàng', x: PLACE_POS[0], z: PLACE_POS[1], ic: '🛍️' });
  }

  // 3. Ngoại thất: kiểm manifest (tránh HEAD 404) → có thì loadModel, chưa có → gộp khối tạm 6,8×8,5×6,8 m màu kem + biển tên
  const manifestP = getAssetManifest();
  const hasShopAsset = async (kind, id) => {
    const mf = await manifestP;
    if (mf && Array.isArray(mf[kind])) return mf[kind].includes(id);
    const suf = kind === 'shops' ? '-ngoai.glb' : kind === 'shopIn' ? '-trong.glb' : '.json';
    return fetch(`/assets/models/shops/${id}${suf}`, { method: 'HEAD' }).then(r => r.ok).catch(() => false);
  };
  const extReady = Promise.all(SHOPS.map(async s => {
    const ok = await hasShopAsset('shops', s.id);
    if (ok) {
      const m = await loadModel(`shops/${s.id}-ngoai`);
      if (m) {
        m.position.set(s.x, TOWN_Y, s.z);
        m.rotation.y = s.ry;
        m.name = `shops5-${s.id}-ngoai`;
        m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
        root.add(m);
        return { s, glb: true };
      }
    }
    return { s, glb: false };
  })).then(res => {
    const missing = res.filter(r => !r.glb).map(r => r.s);
    if (!missing.length) return;
    const FB = new Batch(), atlas = makeSignAtlas();
    for (const s of missing) {
      addFallbackShell(FB, s);
      atlas.add(s, 3.6, 0.9, s.t, 4.15, SHOPS5.d / 2 + 0.08);
    }
    const shells = new THREE.Mesh(FB.build(), matV());
    shells.name = 'shops5-temp-shells';
    shells.castShadow = true;
    shells.receiveShadow = true;
    street.add(shells);
    const signs = atlas.mesh();
    if (signs) street.add(signs);
  });

  // 4. Nội thất: đăng ký 5 phòng trong túi (rooms/core.js); nạp sẵn khi lại gần để bước vào không khựng
  const preloaded = new Map();
  const preheat = s => {
    if (preloaded.has(s.id)) return preloaded.get(s.id);
    const p = Promise.all([hasShopAsset('shopIn', s.id), hasShopAsset('shopJson', s.id)]).then(async ([hasGlb, hasJson]) => {
      const [m, json] = await Promise.all([
        hasGlb ? loadModel(`shops/${s.id}-trong`) : null,
        hasJson ? fetch(`/assets/models/shops/${s.id}.json`).then(r => (r.ok ? r.json() : null)).catch(() => null) : null,
      ]);
      if (m && ctx.prewarm) ctx.prewarm(m);
      return { hasGlb, hasJson, json };
    });
    preloaded.set(s.id, p);
    return p;
  };
  extReady.then(() => {
    const iv = setInterval(() => {
      if (!ctx.warmed || (ctx.loading && ctx.loading.veil) || (ctx.player && ctx.player.frozen)) return;
      clearInterval(iv);
      setTimeout(() => SHOPS.slice(0, 2).forEach(s => preheat(s)), 4000);
    }, 1000);
  });
  const roomList = [];
  if (ctx.rooms) {
    for (const s of SHOPS) {
      const st = { token: 0, dyn: null, boxes: [], hots: [], ticks: [], hero: null };
      let handle = null;
      const cleanup = () => {
        st.token++;
        const R = handle && handle.R;
        if (st.dyn) {
          if (st.dyn.parent) st.dyn.parent.remove(st.dyn);
          freeAll(st.dyn);
          st.dyn = null;
        }
        if (st.boxes.length) {
          for (const b of st.boxes) {
            const idx = ctx.boxes.indexOf(b);
            if (idx >= 0) ctx.boxes.splice(idx, 1);
          }
          st.boxes.length = 0;
        }
        if (R && R.S) {
          for (const h of st.hots) { const i = R.S.hots.indexOf(h); if (i >= 0) R.S.hots.splice(i, 1); }
          for (const t of st.ticks) { const i = R.S.ticks.indexOf(t); if (i >= 0) R.S.ticks.splice(i, 1); }
        }
        st.hots.length = 0;
        st.ticks.length = 0;
        st.hero = null;
      };

      handle = ctx.rooms.add({
        id: `shop-${s.id}`,
        name: `${s.loai} ${s.name}`,
        icon: s.icon,
        W: SHOPS5.w,
        D: SHOPS5.d,
        H: 4.2,
        wall: PAL.stoneCream.hex,
        base: PAL.stoneWarm.hex,
        floor: PAL.stoneCreamD.hex,
        void: '#2a2230',
        door: { x: s.doorX, z: s.doorZ, y: TOWN_Y, ry: INWARD },
        noFrame: s.id === '01' || s.id === '02',
        greet: `Chào mừng bạn tới ${s.loai.toLowerCase()} <b>${s.name}</b>!`,
        build(a) {
          const W = SHOPS5.w, D = SHOPS5.d;
          a.wall(0, 0, W, 0, { gaps: [[W / 2 - 0.8, W / 2 + 0.8, 2.6]] });
          a.wall(0, D, W, D);
          a.wall(0, 0, 0, D);
          a.wall(W, 0, W, D);
          a.light(W / 2, 3.6, D / 2, '#fff0d6', 1.4, 14);
          a.text(512, 128, (g, w, h) => panel(g, w, h, {
            bg: '#5a1f14', fg: '#f6d27a', border: s.accent,
            lines: [`${s.icon} ${s.name.toUpperCase()}`], font: 'system-ui', size: 0.44,
          }), 3.6, 0.9, W / 2, 3.25, D - 0.2, Math.PI);
        },
        onEnter() {
          cleanup();
          const myToken = ++st.token;
          const R = handle.R;
          (async () => {
            const { hasGlb, json } = await preheat(s);
            if (myToken !== st.token || !R.S || ctx.rooms.cur !== R) return;
            const model = hasGlb ? await loadModel(`shops/${s.id}-trong`) : null;
            if (myToken !== st.token || !R.S || ctx.rooms.cur !== R) return;
            if (!model && !json) return;

            const dyn = new THREE.Group();
            dyn.name = `shops5-${s.id}-trong`;
            R.S.g.add(dyn);
            st.dyn = dyn;

            let ox = 0, oz = 0;
            if (model) {
              const bb = new THREE.Box3().setFromObject(model);
              let oy = -bb.min.y - 0.115;
              if (Array.isArray(json?.offset)) {
                ox = json.offset[0] || 0; oy = json.offset[1] ?? oy; oz = json.offset[2] || 0;
              } else if (bb.min.x < -0.5 && bb.max.x > 0.5) {
                ox = R.W / 2; oz = R.D / 2;
              }
              model.position.set(ox, oy, oz);
              if (json?.ry != null) model.rotation.y = json.ry;
              model.traverse(o => {
                if (o.isMesh) {
                  o.castShadow = false;
                  o.receiveShadow = true;
                  o.userData.noCamOcc = true;
                  if (/_room\b/i.test(o.name) && ctx.rooms.patchCutaway) {
                    o.material = Array.isArray(o.material)
                      ? o.material.map(m => ctx.rooms.patchCutaway(m.clone()))
                      : ctx.rooms.patchCutaway(o.material.clone());
                  }
                }
              });
              dyn.add(model);
            }

            if (json) {
              for (const b of parseJsonBoxes(json, R, ox, oz)) {
                ctx.boxes.push(b);
                st.boxes.push(b);
              }
              const npc = parseSeller(json, ox, oz);
              if (npc) {
                const nb = {
                  x0: R.O[0] + npc.x - 0.3, x1: R.O[0] + npc.x + 0.3,
                  z0: R.O[2] + npc.z - 0.3, z1: R.O[2] + npc.z + 0.3,
                  top: R.O[1] + npc.y + 1.7, room: R.id,
                };
                ctx.boxes.push(nb);
                st.boxes.push(nb);

                const lines = npc.lines || s.lines;
                let li = 0;
                const hot = {
                  x: npc.x, z: npc.z, y: npc.y, r: 2.4, pri: 9,
                  label: `💬 Nói chuyện với ${npc.name}`,
                  fn: () => { ctx.toast && ctx.toast(`<b>${npc.name}:</b> ${lines[li++ % lines.length]}`, 6500); },
                };
                R.S.hots.push(hot);
                st.hots.push(hot);

                const look = npc.look || { role: 'adult', shirt: s.accent, pants: '#f4efe2' };
                loadHero(npc.kind, npc.h, look).then(H => {
                  if (!H || myToken !== st.token || !R.S || ctx.rooms.cur !== R) return;
                  H.npc = true;
                  H.model.position.set(npc.x, npc.y, npc.z);
                  H.model.rotation.y = npc.ry;
                  dyn.add(H.model);
                  H.anim.play(H.set.idle, 0);
                  st.hero = H;
                  const tk = (dt, lx, lz) => {
                    H.anim.update(dt);
                    if (Math.hypot(lx - npc.x, lz - npc.z) < 6) {
                      const want = Math.atan2(lx - npc.x, lz - npc.z);
                      const a = Math.atan2(Math.sin(want - H.model.rotation.y), Math.cos(want - H.model.rotation.y));
                      H.model.rotation.y += a * Math.min(1, dt * 3);
                    }
                  };
                  R.S.ticks.push(tk);
                  st.ticks.push(tk);
                }).catch(() => {});
              }
            }
          })();
        },
        onExit: cleanup,
        dispose: cleanup,
      });
      roomList.push(handle);
    }
  }

  return { root, shops: SHOPS, rooms: roomList, ready: extReady };
}
