// events.js — SỰ KIỆN TOÀN TRƯỜNG & SỰ KIỆN ĐỘNG CỤC BỘ HẰNG NGÀY / OFFLINE:
//  1) Cuối tuần từ server (server/online.js):
//     🧰 Thứ Bảy — Săn kho báu (13 rương) · 🧹 Chủ nhật — Giải bay chổi (8 vòng).
//  2) Cục bộ hằng ngày & offline (tự sinh mỗi 8–10 phút, không cần mạng / chạy cả Thứ 2–6):
//     🌠 Mưa sao băng ban đêm (nhặt mảnh sao) · 🐬 Đàn cá heo & cá voi ghé vịnh (sea/wild.js) ·
//     🛒 Xe hàng khuyến mãi ghé Quảng trường (-38% = 1/φ) · 🪁 Cột gió lốc diều lượn (weather.js + glider.js).
// Hiệu năng: tái sử dụng InstancedMesh / Group (0 cấp phát mỗi khung, ẩn khi không chạy), dấu tạm trên world-map.js / minimap.
import * as THREE from 'three';
import { qcard } from './quiz-ui.js';
import { PHI, SPAWN, ISLAND_R, blocked } from './layout.js';
import { pickQuestions } from './quiz-data.js';

const N_RING = 8, RACE_R = 55;
const FIRST_WAIT_MIN = 89, FIRST_WAIT_MAX = 144;   // sự kiện đầu tiên sau 1,5–2,4 phút vào chơi
const CYCLE_MIN = 450, CYCLE_MAX = 560;            // chu kỳ giữa 2 lần bắt đầu 7,5–9,3 phút (bảo đảm ≤ 600s luôn có ≥ 1 sự kiện)
const MIN_GAP_AFTER_STOP = 34;                     // tối thiểu giữa lúc kết thúc sự kiện trước và bắt đầu sự kiện sau
const N_SHARDS = 5, N_UPDRAFTS = 3, RING_PER_UP = 3;
const LOCAL_META = {
  meteor:  { ic: '🌠', title: 'Mưa sao băng rơi mảnh sao', dur: 233 },
  pod:     { ic: '🐬', title: 'Đàn cá heo & cá voi ghé vịnh', dur: 144 },
  cart:    { ic: '🛒', title: 'Xe hàng khuyến mãi Quảng trường', dur: 144 },
  updraft: { ic: '🪁', title: 'Cột gió lốc diều lượn', dur: 144 },
};
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function createEvents(ctx) {
  const { scene, net, terrain } = ctx; const H = (x, z) => terrain.heightAt(x, z);
  let ev = null, chests = [], rings = [], race = null;

  // ---------- hình khối dùng chung cho sự kiện cuối tuần ----------
  const chestM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.8, 0.8), new THREE.MeshStandardMaterial({ color: '#d9a43a', emissive: '#7a4a0a', emissiveIntensity: 0.8 }), 13);
  const beamM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.55, 21, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }), 13);
  chestM.count = beamM.count = 0; chestM.visible = beamM.visible = false; chestM.frustumCulled = beamM.frustumCulled = false; scene.add(chestM, beamM);
  const ringG = new THREE.TorusGeometry(3, 0.21, 8, 34), ringOn = new THREE.MeshBasicMaterial({ color: '#ffd36e' }), ringOff = new THREE.MeshBasicMaterial({ color: '#7fd3ff', transparent: true, opacity: 0.55 }), ringDone = new THREE.MeshBasicMaterial({ color: '#3fb8a8', transparent: true, opacity: 0.3 });
  const broom = new THREE.Group(); { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), new THREE.MeshStandardMaterial({ color: '#8a5a2b' })); st.rotation.z = Math.PI / 2; const br = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.55, 8), new THREE.MeshStandardMaterial({ color: '#d9b45a' })); br.rotation.z = -Math.PI / 2; br.position.x = -0.95; broom.add(st, br); broom.position.set(0, 0.55, 0); broom.rotation.y = Math.PI / 2; }
  const o = new THREE.Object3D();

  // ---------- 🧰 săn kho báu ----------
  function buildChests() {
    chests = []; const R = rng(ev.seed * 13 + 7);
    for (let k = 0; k < 600 && chests.length < ev.n; k++) {
      const a = R() * Math.PI * 2, r = ISLAND_R * (0.08 + R() * 0.62), x = Math.cos(a) * r, z = Math.sin(a) * r, h = H(x, z);
      if (h > 0.6 && !blocked(x, z, 2.5) && chests.every(c => Math.hypot(c.x - x, c.z - z) > 21)) chests.push({ id: chests.length, x, y: h, z, got: ev.claimed.includes(chests.length) });
    }
    drawChests();
  }
  function drawChests() {
    let n = 0; for (const c of chests) if (!c.got) { o.position.set(c.x, c.y + 0.4, c.z); o.rotation.set(0, c.id * 2.4, 0); o.scale.setScalar(1); o.updateMatrix(); chestM.setMatrixAt(n, o.matrix); o.position.y = c.y + 10.5; o.rotation.set(0, 0, 0); o.updateMatrix(); beamM.setMatrixAt(n, o.matrix); n++; }
    chestM.count = beamM.count = n; chestM.visible = beamM.visible = n > 0;
    if (n > 0) chestM.instanceMatrix.needsUpdate = beamM.instanceMatrix.needsUpdate = true;
  }
  let asking = false;
  function ask(c) {   // học lồng vào chơi: đúng 1 câu mới mở được rương
    if (asking) return; asking = true;
    const q = pickQuestions(['toan', 'khoahoc', 'bien'], 1)[0];
    qcard({ ava: '🧰', title: 'Rương sự kiện', chip: `${q.icon || ''} ${q.subject}`, q: q.q, choices: q.choices, a: q.a, explain: q.explain || '', next: false, lock: ctx.player,
      onPick: ok => { dispatchEvent(new CustomEvent('rw-learn', { detail: { s: q.subject, ok } })); ctx.sfx && ctx.sfx(ok ? 'ok' : 'bad'); return ok ? 'Rương mở…' : ''; } })
      .then(r => { asking = false; if (r && r.ok) net.emit('ev', { op: 'claim', id: c.id, x: ctx.player.pos.x, z: ctx.player.pos.z }); });
  }
  // ---------- 🧹 giải bay chổi ----------
  function buildRings() {
    for (const r of rings) scene.remove(r.m); rings = [];
    for (let i = 0; i < N_RING; i++) {
      let a = i / N_RING * Math.PI * 2, R = RACE_R, x, z; for (let k = 0; k < 13; k++) { x = SPAWN[0] + Math.cos(a) * R; z = SPAWN[1] + Math.sin(a) * R; if (!blocked(x, z, 3)) break; R *= k % 2 ? 1 / PHI * 1.4 : PHI * 0.75; }
      const y = Math.max(H(x, z), 0) + 2.6, m = new THREE.Mesh(ringG, ringOff); m.position.set(x, y, z); m.rotation.y = -a; scene.add(m); rings.push({ m, x, y, z });
    }
    paintRings();
  }
  const paintRings = () => rings.forEach((r, i) => { r.m.material = race ? (i === race.next % N_RING ? ringOn : i < race.next ? ringDone : ringOff) : i === 0 ? ringOn : ringOff; });
  function raceHud(t) { let el = document.getElementById('evRace'); if (!t) { el && el.remove(); return; } if (!el) { el = document.createElement('div'); el.id = 'evRace'; el.style.cssText = 'position:fixed;z-index:27;left:50%;transform:translateX(-50%);top:calc(max(13px,env(safe-area-inset-top)) + 55px);padding:5px 21px;border-radius:13px;background:#1b1626cc;color:#ffd36e;font:800 21px system-ui;pointer-events:none'; document.body.appendChild(el); } el.textContent = t; }

  function apply(d) {
    ev = d; for (const r of rings) scene.remove(r.m); rings = []; chestM.count = beamM.count = 0; chestM.visible = beamM.visible = false; chests = [];
    if (race) { ctx.player.root.remove(broom); race = null; raceHud(null); }
    if (!d || !d.kind) return;
    if (d.kind === 'treasure') { buildChests(); ctx.toast(`🧰 <b>Săn kho báu</b> bắt đầu! Tìm ${d.n - d.claimed.length} rương có cột sáng vàng trên đảo.`, 6000); }
    else { buildRings(); ctx.toast('🧹 <b>Giải bay chổi</b> hôm nay! Bay qua vòng vàng gần cổng trường để xuất phát.', 6000); }
  }
  net.onHello(d => apply(d.ev));
  net.on('ev', apply);
  net.on('evClaim', d => { const c = chests.find(c => c.id === d.id); if (c && !c.got) { c.got = true; drawChests(); } if (ev) ev.claimed.push(d.id); const left = chests.filter(c => !c.got).length; ctx.toast(`🧰 <b>${String(d.by).replace(/[<>&]/g, '')}</b> vừa mở 1 rương! Còn ${left} rương.`, 3000); });

  // ========================================================================
  // SỰ KIỆN ĐỘNG CỤC BỘ HẰNG NGÀY & OFFLINE
  // ========================================================================

  // ---------- tài nguyên dùng lại cho 4 sự kiện (ẩn khi rảnh, 0 cấp phát mỗi khung) ----------
  const shardM = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: '#ffe57f', emissive: '#ffaa1d', emissiveIntensity: 0.9, roughness: 0.25 }), N_SHARDS);
  const shardBeam = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.34, 13, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0a6', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), N_SHARDS);
  shardM.count = shardBeam.count = 0; shardM.visible = shardBeam.visible = false; shardM.frustumCulled = shardBeam.frustumCulled = true;
  shardM.name = 'ev-star-shards'; shardBeam.name = 'ev-star-beams'; scene.add(shardM, shardBeam);

  const updraftM = new THREE.InstancedMesh(new THREE.TorusGeometry(2.6, 0.13, 6, 24), new THREE.MeshBasicMaterial({ color: '#9cf5ff', transparent: true, opacity: 0.55, depthWrite: false }), N_UPDRAFTS * RING_PER_UP);
  updraftM.geometry.rotateX(Math.PI / 2);
  updraftM.count = 0; updraftM.visible = false; updraftM.frustumCulled = true; updraftM.name = 'ev-updrafts'; scene.add(updraftM);

  // Xe hàng khuyến mãi ở Quảng trường (1 Group tái sử dụng)
  const CART_POS = [SPAWN[0] - 5, SPAWN[1] - 9];
  const cartGroup = new THREE.Group(); cartGroup.name = 'ev-promo-cart'; cartGroup.visible = false;
  {
    const wood = new THREE.MeshStandardMaterial({ color: '#a86934', roughness: 0.7 });
    const dark = new THREE.MeshStandardMaterial({ color: '#3b2b20', roughness: 0.8 });
    const awA = new THREE.MeshStandardMaterial({ color: '#f08a24', roughness: 0.5 });
    const awB = new THREE.MeshStandardMaterial({ color: '#fff3d6', roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 1.3), wood); body.position.y = 0.75; cartGroup.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 1.42), awB); top.position.y = 1.28; cartGroup.add(top);
    for (const sx of [-0.85, 0.85]) for (const sz of [-0.62, 0.62]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 12), dark); w.rotation.x = Math.PI / 2; w.position.set(sx, 0.28, sz); cartGroup.add(w);
    }
    for (const sx of [-1.0, 1.0]) for (const sz of [-0.55, 0.55]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6), wood); p.position.set(sx, 1.95, sz); cartGroup.add(p);
    }
    for (let i = 0; i < 5; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 1.65), i % 2 ? awB : awA);
      strip.position.set(-0.96 + i * 0.48, 2.65, 0); cartGroup.add(strip);
    }
    const c = document.createElement('canvas'); c.width = 384; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = '#d83a2e'; g.beginPath(); g.roundRect(4, 4, 376, 88, 21); g.fill();
    g.strokeStyle = '#ffd36e'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#fff8e6'; g.font = '900 26px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('🛒 KHUYẾN MÃI -38%', 192, 50);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, toneMapped: false }));
    sp.scale.set(3.2, 0.8, 1); sp.position.set(0, 3.4, 0); cartGroup.add(sp);
    scene.add(cartGroup);
  }

  // ---------- chip HUD gọn + modal xe hàng ----------
  const evCss = document.createElement('style');
  evCss.textContent = `#evLocalChip{position:fixed;z-index:25;left:max(8px,env(safe-area-inset-left));top:calc(max(8px,env(safe-area-inset-top)) + 70px);height:26px;max-width:min(calc(100vw - 89px),320px);display:flex;align-items:center;gap:6px;padding:0 10px;border-radius:13px;background:#1e1a36cc;border:1px solid #ffd36e99;color:#fff7dc;font:700 12px/1 system-ui;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 8px #0004}
#evLocalChip[hidden],body.rs-modal #evLocalChip,body.mg-on #evLocalChip,body.st-cut #evLocalChip,body.hudOpen #evLocalChip,body:has(#o2.on) #evLocalChip{display:none!important}
#evCartModal{position:fixed;inset:0;z-index:45;background:#0d1424b8;display:flex;align-items:center;justify-content:center;padding:13px;font-family:system-ui,sans-serif}
#evCartModal .card{width:min(94vw,430px);max-height:86dvh;overflow:auto;background:#fff7e6;border:3px solid #8a5a2b;border-radius:21px;padding:16px;color:#3d2814;box-shadow:0 8px 24px #0006}
#evCartModal .hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
#evCartModal h3{margin:0;font:900 18px system-ui}#evCartModal .cls{width:44px;height:44px;border-radius:50%;border:2px solid #8a5a2b;background:#ffe8b8;font:900 16px system-ui;cursor:pointer}
#evCartModal .gift{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#e6f9ec;border:2px solid #4fb26d;border-radius:13px;padding:10px 12px;margin-bottom:10px}
#evCartModal .deal{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fff;border:2px solid #e6cfa3;border-radius:13px;padding:10px 12px;margin-bottom:8px}
#evCartModal .deal b{display:block;font-size:14px}#evCartModal .deal small{color:#7a6042;font-size:12px}
#evCartModal .buy{border:0;border-radius:13px;min-height:44px;min-width:44px;padding:8px 13px;background:#f08a24;color:#fff;font:800 13px system-ui;cursor:pointer;white-space:nowrap}
#evCartModal .buy:disabled{background:#c5baa6;cursor:default}`;
  document.head.appendChild(evCss);

  const chip = document.createElement('button'); chip.id = 'evLocalChip'; chip.hidden = true; chip.type = 'button';
  document.body.appendChild(chip);

  // ---------- trạng thái sự kiện động cục bộ ----------
  const localEv = {
    active: false, kind: null, title: '', icon: '', startedAt: 0, startedPlayAt: 0, elapsed: 0, duration: 0,
    x: 0, z: 0, progress: 0, total: 1, claimed: false,
    shards: [], updrafts: [], cartDeals: [], giftClaimed: false,
  };
  let playSec = 0;
  let waitT = FIRST_WAIT_MIN + Math.random() * (FIRST_WAIT_MAX - FIRST_WAIT_MIN);
  let nextTriggerAt = waitT;
  let lastKind = null, history = [], tempThermals = [], cartModal = null, frozenBefore = false, rsModalBefore = false;
  let mapMarker = null, chipT = 0, glideAskAt = 0, meteorShowerT = 0;

  // Lớp vẽ vòng sáng nhấp nháy + đếm ngược sự kiện trên world-map.js / minimap (phối hợp với mapPlaces)
  (ctx.mapLayers = ctx.mapLayers || []).push(({ g, sx, sy, text, free }) => {
    if (!localEv.active) return;
    const V = ctx.mapBounds;
    const lx = V ? Math.max(V.x0 + 13, Math.min(V.x1 - 13, localEv.x)) : localEv.x;
    const lz = V ? Math.max(V.z0 + 13, Math.min(V.z1 - 13, localEv.z)) : localEv.z;
    const X = sx(lx), Y = sy(lz), pulse = 20 + Math.sin(performance.now() * 0.006) * 4;
    g.save();
    g.beginPath(); g.arc(X, Y, pulse, 0, Math.PI * 2); g.strokeStyle = '#ffd36e'; g.lineWidth = 3; g.stroke();
    const leftS = Math.max(0, Math.ceil(localEv.duration - localEv.elapsed));
    free && free(X, Y - 28, 32, 9);
    text(`${localEv.icon} ${leftS}s`, X, Y - 28, 11, '#ffe58f', '#2b1d42');
    g.restore();
  });

  function syncMapMarker() {
    const MP = ctx.mapPlaces = ctx.mapPlaces || [];
    if (mapMarker) {
      const idx = MP.indexOf(mapMarker);
      if (idx >= 0) MP.splice(idx, 1);
      mapMarker = null;
    }
    if (!localEv.active) return;
    mapMarker = { n: `${localEv.icon} Sự kiện: ${localEv.title}`, x: localEv.x, z: localEv.z, ic: localEv.icon, far: 'Ngoài đảo', dynamicEvent: true };
    MP.push(mapMarker);
  }

  chip.onclick = () => {
    if (!localEv.active) return;
    const p = ctx.player.pos, d = Math.round(Math.hypot(localEv.x - p.x, localEv.z - p.z)), left = Math.max(0, Math.ceil(localEv.duration - localEv.elapsed));
    ctx.toast && ctx.toast(`${localEv.icon} <b>${localEv.title}</b> · còn <b>${left} s</b> · cách bạn <b>${d} m</b> (mở Bản đồ 🗺️ để xem ghim).`, 5500);
  };

  function grantReward(coins, xp, pos, juiceKind = 'quest') {
    const acc = ctx.account;
    let gotCoins = 0;
    if (acc && acc.profile) {
      if (coins > 0 && acc.addCoins) { const res = acc.addCoins(coins); gotCoins = typeof res === 'number' ? res : (res ? coins : 0); }
      if (xp > 0 && acc.addExp) acc.addExp(xp);
    }
    const label = [gotCoins > 0 ? `+${gotCoins} 🪙` : '', xp > 0 ? `+${xp} XP` : ''].filter(Boolean).join(' ');
    if (ctx.juice) ctx.juice(juiceKind, { pos, text: label || '✨' });
    else ctx.sfx && ctx.sfx('coin');
    return gotCoins;
  }

  function findLandSpot(cx, cz, rMin, rMax, minGap, existing, landMargin = 1.5) {
    for (let k = 0; k < 80; k++) {
      const a = Math.random() * Math.PI * 2, r = rMin + Math.random() * (rMax - rMin);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (Math.hypot(x, z) > ISLAND_R - 13) continue;
      const h = H(x, z);
      if (h > 0.5 && !blocked(x, z, landMargin) && existing.every(e => Math.hypot(e.x - x, e.z - z) >= minGap)) return { x, y: h, z };
    }
    return null;
  }

  // ---------- 1) Mưa sao băng ban đêm (nhặt mảnh sao) ----------
  function startMeteor() {
    const p = ctx.player.pos, onMainLand = Math.hypot(p.x, p.z) < ISLAND_R - 21 && H(p.x, p.z) > 0.3;
    const cx = onMainLand ? p.x : SPAWN[0], cz = onMainLand ? p.z : SPAWN[1];
    const shards = [];
    for (let i = 0; i < N_SHARDS; i++) {
      const pt = findLandSpot(cx, cz, 21, 76, 13, shards, 1.4) || findLandSpot(SPAWN[0], SPAWN[1], 18, 110, 13, shards, 1.4);
      if (pt) shards.push({ id: i, x: pt.x, y: pt.y, z: pt.z, got: false });
    }
    if (!shards.length) return false;
    localEv.shards = shards; localEv.total = shards.length; localEv.progress = 0;
    localEv.x = shards[0].x; localEv.z = shards[0].z;
    drawShards(0, true);
    meteorShowerT = 13;
    if (ctx.skyshow && ctx.skyshow.spawn) { ctx.skyshow.spawn(true); ctx.skyshow.spawn(false); }
    ctx.toast && ctx.toast(`🌠 <b>Mưa sao băng cục bộ!</b> ${shards.length} <b>Mảnh sao lấp lánh</b> vừa rơi trên đảo — lại gần để nhặt & nhận 🪙/XP!`, 6500);
    return true;
  }
  function drawShards(t, updateBounds = false) {
    let n = 0;
    for (const s of localEv.shards) if (!s.got) {
      o.position.set(s.x, s.y + 0.9 + Math.sin(t * 2.6 + s.id) * 0.21, s.z);
      o.rotation.set(0.3, t * PHI + s.id * 1.1, 0.2); o.scale.setScalar(1); o.updateMatrix();
      shardM.setMatrixAt(n, o.matrix);
      o.position.set(s.x, s.y + 6.5, s.z); o.rotation.set(0, 0, 0); o.updateMatrix();
      shardBeam.setMatrixAt(n, o.matrix); n++;
    }
    shardM.count = shardBeam.count = n;
    shardM.visible = shardBeam.visible = n > 0;
    if (n > 0) {
      shardM.instanceMatrix.needsUpdate = shardBeam.instanceMatrix.needsUpdate = true;
      if (updateBounds) {
        shardM.computeBoundingSphere(); shardBeam.computeBoundingSphere();
        if (shardM.boundingSphere) shardM.boundingSphere.radius += 1;
        if (shardBeam.boundingSphere) shardBeam.boundingSphere.radius += 1;
      }
    }
  }
  function collectShard(s) {
    if (!localEv.active || localEv.kind !== 'meteor' || s.got) return;
    s.got = true; localEv.progress++;
    const pos = new THREE.Vector3(s.x, s.y + 1, s.z);
    grantReward(5, 8, pos, 'pickup');
    drawShards(localEv.elapsed, true);
    const left = localEv.shards.find(q => !q.got);
    if (left) {
      localEv.x = left.x; localEv.z = left.z; syncMapMarker();
      ctx.toast && ctx.toast(`🌠 Nhặt mảnh sao <b>${localEv.progress}/${localEv.total}</b>! (+5 🪙, +8 XP)`, 3500);
    } else {
      grantReward(13, 21, pos, 'quest');
      ctx.toast && ctx.toast(`🏆 Thu thập đủ <b>${localEv.total} Mảnh sao băng</b>! Thưởng thêm +13 🪙 +21 XP.`, 5500);
      stopLocal('completed');
    }
  }

  // ---------- 2) Đàn cá heo & cá voi ghé vịnh ----------
  function startPod() {
    const wild = ctx.sea && ctx.sea.wild;
    const anchor = (wild && wild.bayAnchor) || { x: 269, z: 98 };
    localEv.x = anchor.x; localEv.z = anchor.z; localEv.total = 1; localEv.progress = 0;
    if (wild && wild.startBayVisit) wild.startBayVisit(LOCAL_META.pod.dur);
    ctx.toast && ctx.toast('🐬 <b>Đàn cá heo & cá voi ghé Vịnh Én!</b> Ra cầu tàu Làng chài (xem 🗺️) để ngắm và ghi chép nhận 🪙/XP.', 6500);
    return true;
  }
  function claimPod() {
    if (!localEv.active || localEv.kind !== 'pod' || localEv.claimed) return;
    localEv.claimed = true; localEv.progress = 1;
    grantReward(8, 13, ctx.player.pos, 'quest');
    ctx.toast && ctx.toast('🐬 <b>Ghi chép Đàn cá heo & cá voi!</b> Cá heo dùng sóng âm định vị và rất thích nhảy theo sóng mũi thuyền. <b>+8 🪙 +13 XP</b>!', 6500);
  }

  // ---------- 3) Xe hàng khuyến mãi ghé Quảng trường ----------
  function buildCartDeals() {
    const eco = ctx.eco, items = (eco && eco.ITEMS) || [];
    const pool = items.filter(it => it.price && it.price.gold > 5 && it.id !== 'bike-0' && it.tab !== 'use' && !(eco && eco.owns && eco.owns(it.id)));
    const uses = items.filter(it => it.tab === 'use' && it.price && it.price.gold > 0);
    const deals = [];
    for (let i = 0; i < 2 && pool.length; i++) {
      const idx = Math.floor(Math.random() * pool.length), it = pool.splice(idx, 1)[0];
      deals.push({ it, orig: it.price.gold, sale: Math.max(3, Math.round(it.price.gold / PHI)), bought: false });
    }
    if (uses.length) {
      const it = uses[Math.floor(Math.random() * uses.length)];
      deals.push({ it, orig: it.price.gold, sale: Math.max(2, Math.round(it.price.gold / PHI)), bought: false });
    }
    return deals;
  }
  function startCart() {
    const h = H(CART_POS[0], CART_POS[1]);
    cartGroup.position.set(CART_POS[0], h, CART_POS[1]);
    cartGroup.rotation.y = Math.atan2(SPAWN[0] - CART_POS[0], SPAWN[1] - CART_POS[1]);
    cartGroup.visible = true;
    localEv.x = CART_POS[0]; localEv.z = CART_POS[1];
    localEv.cartDeals = buildCartDeals(); localEv.giftClaimed = false;
    localEv.total = 1; localEv.progress = 0;
    ctx.toast && ctx.toast('🛒 <b>Xe hàng khuyến mãi (-38%)</b> vừa ghé Quảng trường Trường Rubik! Lại gần bấm <b>E</b> để nhận quà & mua đồ giảm giá.', 6500);
    return true;
  }
  function hasOtherModal() {
    return !!(
      (ctx.shop && ctx.shop.isOpen) ||
      (ctx.backpack && ctx.backpack.isOpen) ||
      (ctx.worldMap && ctx.worldMap.open) ||
      document.querySelector('#luScr, #stBook:not([hidden]), #ecoShop, .ecoSheet, #dstWish, #dstBreath, #rwQ, #schoolMenu, #accBox:not([hidden])')
    );
  }
  function closeCartModal() {
    if (!cartModal) return;
    cartModal.remove(); cartModal = null;
    if (!rsModalBefore && !hasOtherModal()) {
      document.body.classList.remove('rs-modal');
      ctx.player.frozen = frozenBefore;
    }
    rsModalBefore = false;
  }
  async function buyCartDeal(d) {
    if (d.bought || d.buying) return;
    const eco = ctx.eco, acc = ctx.account, it = d.it;
    if (!acc || !acc.profile) { ctx.toast && ctx.toast('🛒 Hãy vào chơi (Khách hoặc Tài khoản) để mua hàng nhé!', 3500); return; }
    if (it.tab === 'use') {
      if ((acc.coins | 0) < d.sale || !acc.addCoins(-d.sale)) { ctx.toast && ctx.toast(`🪙 Cần <b>${d.sale}</b> đồng vàng.`, 3000); return; }
      ctx.wear && ctx.wear.addItem && ctx.wear.addItem(it.id, it.pack || 1);
      d.bought = true; ctx.sfx && ctx.sfx('coin');
      ctx.toast && ctx.toast(`🎁 Đã mua giảm giá <b>${it.icon} ${it.name} ×${it.pack || 1}</b> chỉ ${d.sale} 🪙!`, 4000);
      return;
    }
    if ((acc.coins | 0) < d.sale) { ctx.toast && ctx.toast(`🪙 Cần <b>${d.sale}</b> đồng vàng.`, 3000); return; }
    if (eco && eco.buy) {
      d.buying = true;
      try {
        const r = await eco.buy(it.id, 'gold', { promo: 'cart' });
        if (r && r.ok) {
          d.bought = true;
          ctx.juice && ctx.juice('unlock', { text: it.icon });
          ctx.toast && ctx.toast(`🎉 Đã mở khoá <b>${it.icon} ${it.name}</b> giá ưu đãi <b>${d.sale} 🪙</b> (tiết kiệm ${d.orig - d.sale} 🪙)!`, 4500);
        } else {
          ctx.toast && ctx.toast(r && r.error ? r.error : 'Không mua được.', 3500);
        }
      } finally {
        d.buying = false;
      }
      return;
    }
    if (!acc.addCoins(-d.sale)) { ctx.toast && ctx.toast(`🪙 Cần <b>${d.sale}</b> đồng vàng.`, 3000); return; }
    if (!Array.isArray(acc.profile.own)) acc.profile.own = [];
    if (!acc.profile.own.includes(it.id)) acc.profile.own.push(it.id);
    const W = ctx.wear;
    if (W && W.give) {
      const slot = it.tab === 'pet' ? 'pet' : it.kind === 'broom' ? 'broom' : (it.slot === 'cape' || it.slot === 'hat' ? it.slot : null);
      if (slot && (!W.own || !W.own(it.id))) W.give(slot, it.id);
    }
    acc.save(); acc.changed && acc.changed(); eco && eco.render && eco.render();
    d.bought = true; ctx.juice && ctx.juice('unlock', { text: it.icon });
    ctx.toast && ctx.toast(`🎉 Đã mở khoá <b>${it.icon} ${it.name}</b> giá ưu đãi <b>${d.sale} 🪙</b> (tiết kiệm ${d.orig - d.sale} 🪙)!`, 4500);
  }
  function renderCartModal() {
    if (!cartModal) return;
    const coins = ctx.account ? (ctx.account.coins | 0) : 0;
    const card = cartModal.querySelector('.card');
    card.innerHTML = `<div class="hd"><h3>🛒 Xe hàng khuyến mãi (-38%)</h3><button class="cls" data-a="close">✕</button></div>
      <div style="font-size:13px;margin-bottom:10px">Số dư hiện tại: <b>${coins} 🪙</b> · Giá giảm theo tỷ lệ vàng 1/φ!</div>
      <div class="gift"><div><b>🎁 Quà ghé thăm xe hàng</b><br><small>+5 🪙 & +8 XP miễn phí (1 lần/đợt)</small></div>
        <button class="buy" data-a="gift"${localEv.giftClaimed ? ' disabled' : ''}>${localEv.giftClaimed ? '✓ Đã nhận' : 'Nhận ngay'}</button></div>` +
      localEv.cartDeals.map((d, i) => `<div class="deal"><div><b>${d.it.icon} ${esc(d.it.name)}${d.it.tab === 'use' ? ` ×${d.it.pack || 1}` : ''}</b><small><s>${d.orig} 🪙</s> → <b style="display:inline;color:#c95410">${d.sale} 🪙</b></small></div>
        <button class="buy" data-deal="${i}"${d.bought ? ' disabled' : ''}>${d.bought ? '✓ Đã mua' : `Mua ${d.sale} 🪙`}</button></div>`).join('');
  }
  function openCartModal() {
    if (cartModal) return;
    rsModalBefore = document.body.classList.contains('rs-modal');
    frozenBefore = ctx.player.frozen; ctx.player.frozen = true;
    document.body.classList.add('rs-modal');
    cartModal = document.createElement('div'); cartModal.id = 'evCartModal';
    cartModal.innerHTML = '<div class="card"></div>';
    document.body.appendChild(cartModal);
    renderCartModal();
    cartModal.addEventListener('click', async e => {
      if (e.target === cartModal) return closeCartModal();
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'close') return closeCartModal();
      if (b.dataset.a === 'gift' && !localEv.giftClaimed) {
        localEv.giftClaimed = true; localEv.claimed = true; localEv.progress = 1;
        grantReward(5, 8, ctx.player.pos, 'quest');
        ctx.toast && ctx.toast('🎁 Nhận quà ghé thăm xe hàng: <b>+5 🪙 +8 XP</b>!', 4000);
        return renderCartModal();
      }
      if (b.dataset.deal != null) {
        const d = localEv.cartDeals[+b.dataset.deal];
        if (d) { await buyCartDeal(d); renderCartModal(); }
      }
    });
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && cartModal) closeCartModal(); });

  // ---------- 4) Cột gió lốc diều lượn ----------
  function startUpdraft() {
    const p = ctx.player.pos, onLand = Math.hypot(p.x, p.z) < ISLAND_R - 25 && H(p.x, p.z) > 0.3;
    const cx = onLand ? p.x : SPAWN[0], cz = onLand ? p.z : SPAWN[1];
    const list = [];
    for (let i = 0; i < N_UPDRAFTS; i++) {
      const pt = (i === 0 && findLandSpot(cx, cz, 26, 68, 42, list, 3)) || findLandSpot(0, 0, 55, 220, 55, list, 3);
      if (pt) list.push({ id: i, x: pt.x, y: pt.y, z: pt.z, got: false });
    }
    if (!list.length) return false;
    localEv.updrafts = list; localEv.total = list.length; localEv.progress = 0;
    localEv.x = list[0].x; localEv.z = list[0].z;
    tempThermals = list.map(u => ({ x: u.x, z: u.z, y0: u.y, top: u.y + 55, r: 8, pow: 8, kind: 'ridge', _ev: true }));
    if (ctx.glider && Array.isArray(ctx.glider.thermals)) ctx.glider.thermals.push(...tempThermals);
    if (ctx.weather && ctx.weather.setEventWind) ctx.weather.setEventWind(0.786, LOCAL_META.updraft.dur);
    drawUpdrafts(0, true);
    ctx.toast && ctx.toast(`🪁 <b>Cột gió lốc diều lượn!</b> ${list.length} cột gió xoáy đang bốc lên trên đảo — bước vào hoặc bung diều lượn để nhận 🪙/XP!`, 6500);
    return true;
  }
  function drawUpdrafts(t, updateBounds = false) {
    let n = 0;
    for (const u of localEv.updrafts) {
      for (let k = 0; k < RING_PER_UP; k++) {
        const ph = (t * 0.8 + k / RING_PER_UP + u.id * 0.23) % 1;
        o.position.set(u.x, u.y + 0.8 + ph * 21, u.z);
        o.rotation.set(0, t * (u.got ? 1.5 : 3.2) + k, 0);
        const sc = (1 + ph * 0.618) * (u.got ? 0.65 : 1);
        o.scale.set(sc, sc, 1); o.updateMatrix();
        updraftM.setMatrixAt(n++, o.matrix);
      }
    }
    updraftM.count = n; updraftM.visible = n > 0;
    if (n > 0) {
      updraftM.instanceMatrix.needsUpdate = true;
      if (updateBounds) {
        updraftM.computeBoundingSphere();
        if (updraftM.boundingSphere) updraftM.boundingSphere.radius += 2;
      }
    }
  }
  function rideUpdraft(u) {
    if (!localEv.active || localEv.kind !== 'updraft') return;
    const pl = ctx.player;
    if (pl.vehicle || (ctx.dive && ctx.dive.swimming) || (ctx.mg && ctx.mg.active)) return;
    pl.vy = Math.max(pl.vy || 0, 14);
    const now = performance.now();
    if (ctx.glider && !ctx.glider.on && !ctx.noGlide && now - glideAskAt > 600) {
      glideAskAt = now;
      setTimeout(() => {
        if (localEv.active && ctx.glider && !ctx.glider.on && !ctx.noGlide && !pl.vehicle && !(ctx.dive && ctx.dive.swimming) && !(ctx.mg && ctx.mg.active)) {
          ctx.glider.open();
        }
      }, 180);
    }
    if (!u.got) {
      u.got = true; localEv.progress++;
      const pos = new THREE.Vector3(u.x, u.y + 3, u.z);
      grantReward(5, 13, pos, 'quest');
      const left = localEv.updrafts.find(q => !q.got);
      if (left) {
        localEv.x = left.x; localEv.z = left.z; syncMapMarker();
        ctx.toast && ctx.toast(`🪁 Cưỡi cột gió lốc <b>${localEv.progress}/${localEv.total}</b>! +5 🪙 +13 XP`, 4000);
      } else {
        grantReward(8, 13, pos, 'unlock');
        ctx.toast && ctx.toast('🏆 Đã chinh phục tất cả <b>Cột gió lốc</b>! Thưởng thêm +8 🪙 +13 XP.', 5500);
        stopLocal('completed');
      }
    }
  }

  // ---------- điều phối vòng đời sự kiện cục bộ ----------
  function stopLocal(reason) {
    if (!localEv.active) return;
    localEv.active = false;
    shardM.count = shardBeam.count = updraftM.count = 0;
    shardM.visible = shardBeam.visible = updraftM.visible = cartGroup.visible = false;
    if (ctx.glider && Array.isArray(ctx.glider.thermals) && tempThermals.length) {
      for (const th of tempThermals) { const i = ctx.glider.thermals.indexOf(th); if (i >= 0) ctx.glider.thermals.splice(i, 1); }
    }
    tempThermals = [];
    if (ctx.sea && ctx.sea.wild && ctx.sea.wild.stopBayVisit) ctx.sea.wild.stopBayVisit();
    if (ctx.weather && ctx.weather.clearEventWind) ctx.weather.clearEventWind();
    closeCartModal();
    chip.hidden = true;
    syncMapMarker();
    if (reason === 'timeout') ctx.toast && ctx.toast(`${localEv.icon} Sự kiện <b>${localEv.title}</b> đã kết thúc.`, 4000);
    waitT = Math.max(MIN_GAP_AFTER_STOP, nextTriggerAt - playSec);
  }

  function pickLocalKind() {
    const isNight = ctx.sky && ctx.sky.state && ctx.sky.state.night > 0.45;
    const stormy = ctx.weather && (ctx.weather.type === 'storm' || ctx.weather.type === 'blizzard');
    let pool = isNight ? ['meteor', 'meteor', 'pod', 'cart', 'updraft'] : ['pod', 'cart', 'updraft'];
    if (stormy) pool = isNight ? ['meteor', 'cart'] : ['cart'];
    const filtered = pool.filter(k => k !== lastKind);
    const list = filtered.length ? filtered : pool;
    return list[Math.floor(Math.random() * list.length)];
  }

  function triggerLocal(kind) {
    const k = LOCAL_META[kind] ? kind : pickLocalKind();
    if (localEv.active) stopLocal('replaced');
    const meta = LOCAL_META[k];
    Object.assign(localEv, {
      active: true, kind: k, title: meta.title, icon: meta.ic,
      startedAt: Date.now(), startedPlayAt: playSec, elapsed: 0, duration: meta.dur,
      progress: 0, total: 1, claimed: false,
      shards: [], updrafts: [], cartDeals: [], giftClaimed: false,
    });
    const cycleSpan = CYCLE_MIN + Math.random() * (CYCLE_MAX - CYCLE_MIN);
    nextTriggerAt = playSec + cycleSpan;
    let ok = false;
    if (k === 'meteor') ok = startMeteor();
    else if (k === 'pod') ok = startPod();
    else if (k === 'cart') ok = startCart();
    else if (k === 'updraft') ok = startUpdraft();
    if (!ok) { localEv.active = false; waitT = 34; nextTriggerAt = playSec + waitT; return false; }
    lastKind = k;
    history.push({ kind: k, at: Date.now(), playAt: +playSec.toFixed(2), day: new Date().getDay() });
    syncMapMarker();
    chip.textContent = `${localEv.icon} ${localEv.title} · ${Math.ceil(localEv.duration)}s`;
    chip.hidden = false;
    return true;
  }

  // Hỗ trợ kiểm thử tự động qua URL ?localevent=meteor|pod|cart|updraft
  const urlEv = new URLSearchParams(location.search).get('localevent');
  let pendingUrlEv = LOCAL_META[urlEv] ? urlEv : null;
  if (pendingUrlEv) { waitT = 1.5; nextTriggerAt = playSec + waitT; }

  let t = 0;
  function update(dt) {
    t += dt; const p = ctx.player.pos;

    // 1) Cập nhật sự kiện cuối tuần từ server (nếu có)
    if (ev && ev.kind) {
      if (ev.kind === 'treasure') {
        if (chestM.count) { beamM.material.opacity = 0.3 + 0.1 * Math.sin(t * 3); }
        for (const c of chests) if (!c.got && Math.abs(c.x - p.x) < 3 && Math.abs(c.z - p.z) < 3) { ctx.offer('🧰 Mở rương sự kiện', () => ask(c), 6); break; }
      } else if (rings.length) {
        for (const r of rings) r.m.rotation.z += dt * 0.618;
        const i = race ? race.next % N_RING : 0, r = rings[i];
        if (Math.hypot(r.x - p.x, r.z - p.z) < 3.4 && p.y > r.y - 4.2 && p.y < r.y + 2) {
          if (!race) { race = { next: 1, t0: performance.now() }; ctx.player.root.add(broom); ctx.sfx && ctx.sfx('ok'); ctx.toast('🧹 Xuất phát! Bay qua vòng vàng tiếp theo.', 2500); }
          else if (race.next === N_RING) { const ms = Math.round(performance.now() - race.t0); net.emit('ev', { op: 'race', ms }); ctx.toast(`🏁 Về đích: <b>${(ms / 1000).toFixed(1)} giây</b>!`, 5000); ctx.player.root.remove(broom); race = null; raceHud(null); }
          else { race.next++; ctx.sfx && ctx.sfx('coin'); }
          paintRings();
        }
        if (race) { raceHud(`🧹 ${race.next}/${N_RING} · ${((performance.now() - race.t0) / 1000).toFixed(1)} s`); broom.position.y = 0.55 + Math.sin(t * 5) * 0.08; if (performance.now() - race.t0 > 6e5) { ctx.player.root.remove(broom); race = null; raceHud(null); paintRings(); } }
      }
    }

    // 2) Bộ sinh & cập nhật sự kiện động cục bộ (chạy cả ngày thường & offline)
    const busyUi = document.body.classList.contains('st-cut') || document.body.classList.contains('rs-modal') || !!(ctx.mg && ctx.mg.active) || !!(ctx.intro && ctx.intro.open) || !!(ctx.opening && ctx.opening.active);
    const baseReady = !!(ctx.school && ctx.school.ready && (!ctx.loading || !ctx.loading.veil) && ctx.account && ctx.account.profile);
    if (baseReady) playSec += dt;
    if (!localEv.active) {
      if (baseReady) waitT = Math.max(0, waitT - dt);
      if (baseReady && !busyUi && waitT <= 0) { const k = pendingUrlEv; pendingUrlEv = null; triggerLocal(k || undefined); }
      return;
    }

    localEv.elapsed += dt;
    if (localEv.elapsed >= localEv.duration) { stopLocal('timeout'); return; }

    if (localEv.kind === 'meteor') {
      drawShards(localEv.elapsed);
      if ((meteorShowerT -= dt) <= 0) { meteorShowerT = 13; ctx.skyshow && ctx.skyshow.spawn && ctx.skyshow.spawn(false); }
      for (const s of localEv.shards) {
        if (s.got) continue;
        const d = Math.hypot(s.x - p.x, s.z - p.z);
        if (d < 2.4 && Math.abs(s.y - p.y) < 3.5) { collectShard(s); break; }
        if (d < 4.8 && Math.abs(s.y - p.y) < 4) { ctx.offer('🌠 Nhặt mảnh sao', () => collectShard(s), 7); break; }
      }
    } else if (localEv.kind === 'pod') {
      const wild = ctx.sea && ctx.sea.wild;
      const anchor = (wild && wild.bayAnchor) || { x: localEv.x, z: localEv.z };
      const podC = (wild && wild.podCenter) || anchor;
      const d = Math.min(Math.hypot(anchor.x - p.x, anchor.z - p.z), Math.hypot(podC.x - p.x, podC.z - p.z));
      if (!localEv.claimed && d < 26) ctx.offer('🐬 Ngắm & ghi chú đàn cá', claimPod, 7);
    } else if (localEv.kind === 'cart') {
      cartGroup.position.y = H(CART_POS[0], CART_POS[1]) + Math.sin(t * 2) * 0.02;
      if (!cartModal && !(ctx.mg && ctx.mg.active) && Math.hypot(CART_POS[0] - p.x, CART_POS[1] - p.z) < 4.5) {
        ctx.offer('🛒 Xe hàng khuyến mãi (-38%)', openCartModal, 8);
      }
    } else if (localEv.kind === 'updraft') {
      drawUpdrafts(localEv.elapsed);
      const busy = !!(ctx.player.vehicle || (ctx.dive && ctx.dive.swimming) || (ctx.mg && ctx.mg.active));
      const maxH = (ctx.glider && ctx.glider.on) ? 34 : 8;
      if (!busy) for (const u of localEv.updrafts) {
        const d = Math.hypot(u.x - p.x, u.z - p.z);
        if (d < 5.5 && p.y >= u.y - 1 && p.y < u.y + maxH) { rideUpdraft(u); break; }
        if (d < 7.5 && Math.abs(u.y - p.y) < 6) { ctx.offer('🪁 Cưỡi cột gió lốc', () => rideUpdraft(u), 7); break; }
      }
    }

    if ((chipT -= dt) <= 0) {
      chipT = 0.5;
      const d = Math.round(Math.hypot(localEv.x - p.x, localEv.z - p.z));
      const left = Math.max(0, Math.ceil(localEv.duration - localEv.elapsed));
      const prog = localEv.total > 1 ? ` · ${localEv.progress}/${localEv.total}` : (localEv.claimed ? ' · ✓' : '');
      chip.textContent = `${localEv.icon} ${localEv.title}${prog} · ${d}m · ${left}s`;
    }
  }

  return {
    update,
    triggerLocal,
    stopLocal,
    setWait: s => { waitT = Math.max(0, Number(s) || 0); nextTriggerAt = playSec + waitT; },
    get waitLeft() { return Math.max(0, waitT); },
    get playSec() { return playSec; },
    get local() {
      return {
        active: localEv.active, kind: localEv.kind, title: localEv.title, icon: localEv.icon,
        startedAt: localEv.startedAt, startedPlayAt: localEv.startedPlayAt,
        x: localEv.x, z: localEv.z, elapsed: localEv.elapsed, duration: localEv.duration,
        remaining: Math.max(0, localEv.duration - localEv.elapsed),
        progress: localEv.progress, total: localEv.total, claimed: localEv.claimed,
        shards: localEv.shards, updrafts: localEv.updrafts,
        cartDeals: localEv.cartDeals, giftClaimed: localEv.giftClaimed,
      };
    },
    get history() { return history; },
    get state() { return ev; },
    get chests() { return chests; },
  };
}
