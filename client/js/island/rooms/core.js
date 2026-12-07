// rooms/core.js — BỘ MÁY "PHÒNG TRONG TÚI" dùng chung cho nội thất các khu biển – rừng – đền – vùng mới (arch-coast).
// Mỗi nội thất dựng ở một ô riêng ngoài khơi xa (X = 1597 + i·89, Z = 1597, cao 21 m — ngoài tầm cắt 296 m của mọi khu)
// → khi ở trong, thế giới bị camera.far cắt khỏi khung hình: chỉ vẽ đúng phòng đang đứng (nội thất chỉ vẽ khi ở trong).
// - Dựng LẦN ĐẦU khi bước vào (0 chi phí lúc vào game); ra ngoài 34 s thì dỡ hẳn (freeAll) để trả bộ nhớ GPU.
// - Sàn/bậc = ctx.decks (đi được, cầu thang = dãy bậc thấp 0,17 m), tường/đồ to = ctx.boxes (chặn chắc), đồ nhỏ do collide.js tự quét.
// - Tường "cắt" quanh nhân vật (shader bỏ phần tường giữa camera và người) → nhìn vào phòng như nhà búp bê, không cần trần.
// - Đồ CC0 trong kit/ qua placeKit (1 draw call / loại / phòng); khối tự dựng gộp 1 Batch; chữ/hoành phi/tranh: 1 atlas / phòng.
// - Điểm tương tác (hot): ctx.offer khi lại gần (nút E) — đọc biển, hỏi câu (ctx.learn), nói chuyện.
// - ?greybox: chỉ dựng khối cơ bản (kiểm tra tỷ lệ, lối đi, va chạm) — bước "greybox trước, làm đẹp sau".
// API: rooms.add(spec) → { enter(), exit(), get inside }; spec = { id, name, icon, W, D, H, wall, floor, void, door:{x,z,y,ry}, build(api), greet, tick? }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from '../academy/geo.js';
import { toon, gradientMap } from '../style.js';
import { placeKit } from '../kit.js';
import { freeAll } from '../free.js';
import { PHI } from '../layout.js';
import { loadHero } from '../characters.js';

export const GREY = /[?&]greybox\b/.test(typeof location !== 'undefined' ? location.search : '');
const PX = 1597, PZ = 1597, PY = 21, SLOT = 89, KEEP = 34;   // ô cách nhau 89 m (chỉ phòng đang ở mới hiện; thế giới giới hạn ~3 300 m)

// ---------- vật liệu tường cắt (giống school-interior.js, khoá chương trình riêng) ----------
function cutawayMat(U) {
  const m = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uP; uniform vec3 uC; varying vec3 vWP;')
      .replace('void main() {', 'void main() {\n  vec3 sd = uP - uC; float st = clamp(dot(vWP - uC, sd) / dot(sd, sd), 0.0, 1.0);\n  if (st < 0.96 && length(vWP - (uC + sd * st)) < 2.618 && vWP.y > uP.y - 0.9) discard;');
  };
  m.customProgramCacheKey = () => 'rooms-cutaway';
  return m;
}

// ---------- atlas chữ / tranh: mọi bảng của 1 phòng vẽ chung 1 canvas → 1 mesh ----------
function makeAtlas(S = 1024) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  let x = 0, y = 0, row = 0; const geos = [];
  return {
    // w, h: điểm ảnh trên atlas · draw(g, w, h) · mw, mh: kích thước mét · đặt tại (px, py, pz) quay ry (mặt phẳng nhìn về +z cục bộ)
    add(w, h, draw, mw, mh, px, py, pz, ry = 0, rx = 0) {
      if (x + w > S) { x = 0; y += row + 2; row = 0; } if (y + h > S) return;
      g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
      const p = new THREE.PlaneGeometry(mw, mh), uv = p.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / S, 1 - (y + (1 - uv.getY(i)) * h) / S);
      p.rotateX(rx); p.rotateY(ry); p.translate(px, py, pz); geos.push(p); x += w + 2; row = Math.max(row, h);
    },
    mesh() { if (!geos.length) return null; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshToonMaterial({ map: t, gradientMap, transparent: true, alphaTest: 0.05 })); m.name = 'room-text'; return m; },
  };
}
// vẽ bảng chữ: nền + viền + dòng chữ (dùng cho hoành phi, biển tên, chú thích)
export function panel(g, w, h, { bg = '#5a1f14', fg = '#f6d27a', border = '#d9a640', lines = [], font = 'serif', size = 0.42, sub = null } = {}) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = border; g.lineWidth = Math.max(4, h * 0.06); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
  g.lineWidth = Math.max(1, h * 0.015); g.strokeRect(h * 0.11, h * 0.11, w - h * 0.22, h * 0.22 > 0 ? h - h * 0.22 : h);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lines.length + (sub ? 0.6 : 0);
  lines.forEach((t, i) => { g.font = `bold ${Math.round(h * size / Math.max(1, n * 0.8))}px ${font}`; g.fillText(t, w / 2, h * (0.5 + (i - (lines.length - 1) / 2) * 0.8 / Math.max(1, n)) - (sub ? h * 0.08 : 0), w * 0.9); });
  if (sub) { g.font = `${Math.round(h * 0.11)}px system-ui`; g.globalAlpha = 0.85; g.fillText(sub, w / 2, h * 0.84, w * 0.9); g.globalAlpha = 1; }
}

let HALO = null;
function haloTex() { if (HALO) return HALO; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff3c8ff'); gr.addColorStop(0.35, '#ffd98a66'); gr.addColorStop(1, '#ffd98a00'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); HALO = new THREE.CanvasTexture(c); HALO.userData.shared = true; return HALO; }
export function createRooms(ctx) {
  const { scene } = ctx; ctx.boxes = ctx.boxes || []; ctx.decks = ctx.decks || [];
  const U = { uP: { value: new THREE.Vector3(0, -999, 0) }, uC: { value: new THREE.Vector3() } };
  const wallMat = cutawayMat(U), vmat = toon('#ffffff', { vertexColors: true });
  function patchCutaway(m) {
    if (!m || m._cutPatched) return m;
    m._cutPatched = true;
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uP; uniform vec3 uC; varying vec3 vWP;')
        .replace('void main() {', 'void main() {\n  vec3 sd = uP - uC; float st = clamp(dot(vWP - uC, sd) / dot(sd, sd), 0.0, 1.0);\n  if (st < 0.96 && length(vWP - (uC + sd * st)) < 2.618 && vWP.y > uP.y - 0.9) discard;');
    };
    m.customProgramCacheKey = () => (m.type || 'mat') + '-rooms-cutaway';
    m.needsUpdate = true;
    return m;
  }
  const savedVis = new Map();
  function hideWorld(on, keepG) {
    if (on) {
      const pr = ctx.player && ctx.player.root;
      for (const c of scene.children) {
        if (c.isLight || c === keepG || c === pr || (pr && c.children && c.children.includes(pr))) continue;
        if (!savedVis.has(c)) savedVis.set(c, c.visible);
        c.visible = false;
      }
      ctx.shadowHold = true;
    } else {
      for (const [c, v] of savedVis) if (c.parent === scene) c.visible = v;
      savedVis.clear();
      ctx.shadowHold = false;
    }
  }
  const list = []; let cur = null, entry = null, near = null;
  const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300));

  function* makeGen(R) {   // dựng theo từng bước (yield) → ctx.slice chia qua nhiều khung khi dựng sẵn
    const O = R.O, g = new THREE.Group(); g.name = 'room-' + R.id; g.position.set(O[0], O[1], O[2]); g.visible = false; scene.add(g);
    const B = new Batch(), WB = new Batch(), A = makeAtlas(R.atlas || 1024), kits = {}, boxes = [], decks = [], hots = [], ticks = [], dyn = [], lights = [], halos = [];
    const wx = x => O[0] + x, wz = z => O[2] + z;
    const box = (x0, z0, x1, z1, top) => { const b = { x0: wx(Math.min(x0, x1)), x1: wx(Math.max(x0, x1)), z0: wz(Math.min(z0, z1)), z1: wz(Math.max(z0, z1)), top: O[1] + top, room: R.id }; boxes.push(b); ctx.boxes.push(b); return b; };
    const deck = (x0, z0, x1, z1, y) => { const d = { x0: wx(Math.min(x0, x1)), x1: wx(Math.max(x0, x1)), z0: wz(Math.min(z0, z1)), z1: wz(Math.max(z0, z1)), y: O[1] + y, room: R.id }; decks.push(d); ctx.decks.push(d); return d; };
    const solid = (x, z, w, d, h) => box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h);
    const api = {
      R, g, B, WB, A, GREY, PHI,
      box, deck, solid,
      // tường thẳng dọc x hoặc z, chừa khe gaps [[a, b, cao_khe?]] (cửa, cửa sổ sát đất); vẽ vào lớp tường cắt
      wall(x0, z0, x1, z1, { h = R.H, t = 0.3, col = R.wall, base = R.base || '#6b5040', gaps = [], top = null } = {}) {
        const alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0), a0 = alongX ? Math.min(x0, x1) : Math.min(z0, z1), a1 = alongX ? Math.max(x0, x1) : Math.max(z0, z1), c = alongX ? z0 : x0;
        const seg = (s0, s1, y0, y1, colr) => { if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return; if (alongX) WB.box(s0, s1, y0, y1, c - t / 2, c + t / 2, colr); else WB.box(c - t / 2, c + t / 2, y0, y1, s0, s1, colr); };
        let s = a0; const gs = gaps.slice().sort((p, q) => p[0] - q[0]);
        for (const [ga, gb, gh = 2.6] of gs) { seg(s, ga, 0, 0.21, base); seg(s, ga, 0.21, h, col); seg(ga, gb, gh, h, col); if (alongX) box(s, c - t / 2, ga, c + t / 2, h); else box(c - t / 2, s, c + t / 2, ga, h); s = gb; }
        seg(s, a1, 0, 0.21, base); seg(s, a1, 0.21, h, col); if (alongX) box(s, c - t / 2, a1, c + t / 2, h); else box(c - t / 2, s, c + t / 2, a1, h);
        if (top) { if (alongX) WB.box(a0, a1, h - 0.21, h, c - t / 2 - 0.06, c + t / 2 + 0.06, top); else WB.box(c - t / 2 - 0.06, c + t / 2 + 0.06, h - 0.21, h, a0, a1, top); }
      },
      // tường tròn (đa giác n cạnh) tâm (cx, cz) bán kính r; chừa khe cửa quanh góc gap (rad, 0 = hướng −z) rộng gw m; va chạm = chuỗi hộp nhỏ 0,4 m
      ringWall(cx, cz, r, { h = R.H, t = 0.3, col = R.wall, n = 34, gap = 0, gw = 2.0, top = null } = {}) {
        for (let k = 0; k < n; k++) {
          const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, am = (a0 + a1) / 2, d = Math.atan2(Math.sin(am - gap), Math.cos(am - gap));
          if (Math.abs(d) * r < gw / 2 + 0.05) continue;
          const x0 = cx + Math.sin(a0) * r, z0 = cz - Math.cos(a0) * r, x1 = cx + Math.sin(a1) * r, z1 = cz - Math.cos(a1) * r, L = Math.hypot(x1 - x0, z1 - z0) + 0.04;
          WB.add(new THREE.BoxGeometry(L, h, t), col, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
          if (top) WB.add(new THREE.BoxGeometry(L, 0.2, t + 0.12), top, (x0 + x1) / 2, h - 0.1, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0));
          for (let q = 0; q <= 1; q += 0.25) { const x = x0 + (x1 - x0) * q, z = z0 + (z1 - z0) * q; box(x - 0.2, z - 0.2, x + 0.2, z + 0.2, h); }
        }
      },
      // cầu thang thẳng: n bậc từ (x0,z0) đi theo hướng (dx,dz) đơn vị, rộng w, mỗi bậc sâu run cao rise, bắt đầu ở cao y0
      stairs(x0, z0, dx, dz, n, w, { run = 0.3, rise = 0.17, y0 = 0, col = '#8a6a4a', side = null } = {}) {
        const px = -dz, pz = dx;
        for (let i = 0; i < n; i++) {
          const a = i * run, b = a + run, y = y0 + (i + 1) * rise, xs = [x0 + dx * a + px * w / 2, x0 + dx * b - px * w / 2], zs = [z0 + dz * a + pz * w / 2, z0 + dz * b - pz * w / 2];
          B.box(Math.min(...xs), Math.max(...xs), y0, y, Math.min(...zs), Math.max(...zs), i % 2 ? col : shade(col, 0.92)); deck(xs[0], zs[0], xs[1], zs[1], y);
        }
        if (side) for (const s of [-1, 1]) { const ax = x0 + px * s * w / 2, az = z0 + pz * s * w / 2, L = n * run; B.add(new THREE.BoxGeometry(0.08, 0.08, Math.hypot(L, n * rise)).rotateX(-Math.atan2(n * rise, L)), side, ax + dx * L / 2, y0 + n * rise / 2 + 0.95, az + dz * L / 2, Math.atan2(dx, dz)); }
        return y0 + n * rise;
      },
      kit(name, x, z, s = 1, ry = 0, y = 0) { if (GREY) return; (kits[name] = kits[name] || []).push([x, y, z, s, ry]); },
      text(w, h, draw, mw, mh, x, y, z, ry = 0, rx = 0) { if (!GREY) A.add(w, h, draw, mw, mh, x, y, z, ry, rx); },
      hot(x, z, label, fn, { r = 2.2, y = 0, pri = 8 } = {}) { hots.push({ x, z, y, r, label, fn, pri }); },
      tick(fn) { ticks.push(fn); },
      // ánh sáng ấm: đèn thật (≤ 4/phòng, không đổ bóng) + quầng sáng phát quanh đèn lồng/nến (1 Points chung)
      light(x, y, z, col = '#ffd59a', I = 1.1, dist = 12) { if (lights.length < 4) lights.push([x, y, z, col, I, dist]); },
      halo(x, y, z) { halos.push(x, y, z); },
      add(o, { occ = true } = {}) { o.userData.noCamOcc = occ; g.add(o); dyn.push(o); return o; },
      world: (x, y, z) => [wx(x), O[1] + y, wz(z)],
      // người trong phòng: đứng/ngồi tại (x, z), quay mặt ry; lại gần quay nhìn người chơi; E → nói lần lượt các câu trong lines
      npc(kind, h, look, x, z, ry, { name = 'Bác', lines = [], y = 0, anim = 'idle' } = {}) {
        if (GREY) return; const st = { hero: null, i: 0 };
        loadHero(kind, h, look).then(H => { if (!H || !g.parent) return; H.npc = true; H.model.position.set(x, y, z); H.model.rotation.y = ry; g.add(H.model); H.anim.play(H.set[anim] || H.set.idle, 0); st.hero = H; }).catch(() => {});
        ticks.push((dt, lx, lz) => { const H = st.hero; if (!H) return; H.anim.update(dt); const d = Math.hypot(lx - x, lz - z); if (d < 6) { const want = Math.atan2(lx - x, lz - z), a = Math.atan2(Math.sin(want - H.model.rotation.y), Math.cos(want - H.model.rotation.y)); H.model.rotation.y += a * Math.min(1, dt * 3); } });
        if (lines.length) hots.push({ x, z, y, r: 2.4, label: `💬 Nói chuyện với ${name}`, pri: 9, fn: () => { ctx.toast && ctx.toast(`<b>${name}:</b> ${lines[st.i % lines.length]}`, 6500); st.i++; } });
        solid(x, z, 0.6, 0.6, 1.7);
      },
    };
    // sàn + void (che trời/biển) mặc định
    deck(-1, -1, R.W + 1, R.D + 1, 0);
    if (R.floor !== false) B.box(0, R.W, -0.2, 0, 0, R.D, R.floor || '#b98a5a');
    R.build(api); yield;
    // cửa ra: khung cửa + biển "Lối ra" ở giữa tường trước (z = 0)
    const dx = R.exitX ?? R.W / 2;
    if (!R.noFrame) { B.box(dx - 1.1, dx - 0.95, 0, 2.75, -0.22, 0.12, '#5a3a22'); B.box(dx + 0.95, dx + 1.1, 0, 2.75, -0.22, 0.12, '#5a3a22'); B.box(dx - 1.1, dx + 1.1, 2.6, 2.8, -0.22, 0.12, '#5a3a22'); B.box(dx - 0.95, dx + 0.95, 0, 2.6, -0.2, -0.1, '#f6e7b5'); }
    api.text(256, 64, (k, w, h) => panel(k, w, h, { bg: '#1f6b3a', fg: '#fff', border: '#e9f5e9', lines: ['🚪 LỐI RA'], font: 'system-ui', size: 0.62 }), 1.3, 0.33, dx, 3.15, 0.2);
    const vh = R.voidH || R.H + 13, vg = new THREE.Mesh(new THREE.BoxGeometry(R.W + 55, vh, R.D + 55), new THREE.MeshBasicMaterial({ color: R.void || '#2c2633', side: THREE.BackSide, fog: false }));
    vg.position.set(R.W / 2, vh / 2 - 2, R.D / 2); vg.name = 'room-void'; vg.userData.noCamOcc = true; g.add(vg);
    const out = (m, sh, occ) => { if (!m) return; m.castShadow = sh; m.receiveShadow = true; m.userData.noCamOcc = occ; g.add(m); return m; };
    out(new THREE.Mesh(WB.build(), wallMat), true, true).name = 'room-walls'; yield;
    out(new THREE.Mesh(B.build(), vmat), true, true).name = 'room-body'; yield;
    out(A.mesh(), false, true); yield;
    if (!lights.length && !GREY) lights.push([R.W / 2, Math.min(R.H - 1, 4.2), R.D / 2, '#ffe2b8', 0.9, Math.max(R.W, R.D) * 0.9]);   // mặc định: 1 đèn ấm giữa phòng
    for (const [x, y, z, col, I, dist] of lights) { const L = new THREE.PointLight(col, I * 0.6, dist, 1.6); L.position.set(x, y, z); g.add(L); }
    if (halos.length) { const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(halos), 3));
      const pm = new THREE.PointsMaterial({ map: haloTex(), size: 1.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.6 }), pts = new THREE.Points(pg, pm);
      pts.name = 'room-halo'; pts.userData.noCollide = pts.userData.noCamOcc = true; g.add(pts); ticks.push(() => { const S = ctx.sky && ctx.sky.state; pm.opacity = 0.35 + 0.5 * ((S && S.night) || 0); }); }
    const ready = Promise.all(Object.entries(kits).map(([n, l]) => placeKit(g, n, l, { shadow: false }).then(ms => ms.forEach(m => { m.userData.noCamOcc = true; m.receiveShadow = true; })))).catch(e => console.warn('rooms kit', e));
    return { g, boxes, decks, hots, ticks, ready, dyn };
  }
  const make = R => { const it = makeGen(R); let r; while (!(r = it.next()).done); return r.value; };
  function unmake(R) { const S = R.S; if (!S) return; R.S = null; dropS(S); R.dispose && R.dispose(); }
  function dropS(S) {
    for (const b of S.boxes) { const i = ctx.boxes.indexOf(b); if (i >= 0) ctx.boxes.splice(i, 1); }
    for (const d of S.decks) { const i = ctx.decks.indexOf(d); if (i >= 0) ctx.decks.splice(i, 1); }
    scene.remove(S.g); freeAll(S.g);
  }

  function enter(R) {
    if (cur || ctx.player.vehicle) return;
    if (!R.S) { const t0 = performance.now(); R.S = make(R); console.info('[rooms] dựng', R.id, Math.round(performance.now() - t0), 'ms'); }
    R.idle = 0; cur = R; R.S.g.visible = true; entry = R.door;
    hideWorld(true, R.S.g);
    const p = ctx.player, sx = R.spawn ? R.spawn[0] : R.exitX ?? R.W / 2, sz = R.spawn ? R.spawn[1] : 2.2;
    p.teleport(R.O[0] + sx, R.O[2] + sz, R.O[1] + 0.05); p.cam.yaw = Math.PI + (R.yaw0 || 0); p.cam.pitch = Math.max(p.cam.pitch, 0.42); p.snapCamera && p.snapCamera();
    ctx.indoor = { name: R.name, room: R.id };
    ctx.sfx && ctx.sfx('open'); ctx.toast && ctx.toast(`${R.icon} <b>${R.name}</b>${R.greet ? '<br><small>' + R.greet + '</small>' : ''}`, 5200);
    R.onEnter && R.onEnter();
  }
  function exit() {
    const R = cur; if (!R) return; cur = null; R.S.g.visible = false; hideWorld(false); if (ctx.indoor && ctx.indoor.room === R.id) ctx.indoor = null;
    const d = entry || R.door, p = ctx.player, ox = Math.sin(d.ry), oz = Math.cos(d.ry);
    p.teleport(d.x - ox * 2.2, d.z - oz * 2.2, d.y); p.cam.yaw = d.ry + Math.PI; p.snapCamera && p.snapCamera();   // ra trước cửa, quay lưng vào nhà
    R.onExit && R.onExit();
  }
  const inPocket = (R, p) => p.x > R.O[0] - 20 && p.x < R.O[0] + R.W + 20 && p.z > R.O[2] - 20 && p.z < R.O[2] + R.D + 20 && p.y > R.O[1] - 8;

  function update(dt) {
    const p = ctx.player.pos;
    for (const R of list) if (R.S && R !== cur && (R.idle += dt) > KEEP) unmake(R);
    if (cur) {
      const R = cur;
      if (!inPocket(R, p)) { cur = null; R.S.g.visible = false; hideWorld(false); if (ctx.indoor && ctx.indoor.room === R.id) ctx.indoor = null; return; }   // bị dịch chuyển đi nơi khác (bản đồ, nút về trường…)
      U.uP.value.set(p.x, p.y + 1.0, p.z); U.uC.value.copy(ctx.camera.position);
      const lx = p.x - R.O[0], lz = p.z - R.O[2], ly = p.y - R.O[1];
      if (lz < 0.75 && Math.abs(lx - (R.exitX ?? R.W / 2)) < 1.0 && ly < 1) { exit(); return; }
      if (lz < 2.6 && Math.abs(lx - (R.exitX ?? R.W / 2)) < 1.6 && ly < 1) ctx.offer('🚪 Ra ngoài', exit, 6);
      for (const f of R.S.ticks) f(dt, lx, lz, ly);
      for (const h of R.S.hots) if (Math.hypot(lx - h.x, lz - h.z) < h.r && Math.abs(ly - h.y) < 2.2) ctx.offer(h.label, h.fn, h.pri);
      return;
    }
    if (ctx.player.vehicle) return;
    // ngoài trời: lại gần cửa nào thì mời vào; bước hẳn vào ô cửa thì vào luôn
    near = null; let best = 9;
    for (const R of list) {
      const d = R.door; if (!d || (R.active && !R.active())) continue;
      const dx = p.x - d.x, dz = p.z - d.z, d2 = dx * dx + dz * dz;
      if (d2 < 441) { R.idle = 0; if (!R.S && !R._pend) { R._pend = true; const t0 = performance.now(); (ctx.slice ? ctx.slice(makeGen(R)) : new Promise(res => idle(() => res(make(R))))).then(S => { R._pend = false; if (R.S) dropS(S); else { R.S = S; console.info('[rooms] dựng trước', R.id, Math.round(performance.now() - t0), 'ms (chia khung)'); } }); } }   // lại gần cửa < 21 m: dựng sẵn lúc rảnh → bước vào không khựng
      if (d2 > 25 || Math.abs(p.y - d.y) > 2.2) continue;
      const ox = Math.sin(d.ry), oz = Math.cos(d.ry), fwd = dx * ox + dz * oz, side = Math.abs(-dx * oz + dz * ox);   // fwd > 0: đã bước qua ngưỡng
      if (side < 1.4 && fwd > -3.4 && fwd < 1.2) { const s = Math.abs(fwd) + side; if (s < best) { best = s; near = R; R._fwd = fwd; } }
    }
    if (near) { const R = near; if (R.auto !== false && R._fwd > -0.55 && (ctx.player.mag || 0) > 0.3) enter(R); else ctx.offer(`🚪 Vào ${R.name}`, () => enter(R), R.auto === false ? -1 : 7); }   // auto:false (đình/đền mở) — chỉ mời, nhường nút cho việc khác
  }

  return {
    add(spec) {
      const R = spec; for (const [k, v] of Object.entries({ W: 13, D: 8, H: 4.2, wall: '#e9dcc0' })) if (!(k in R)) R[k] = v;   // giữ getter (cửa tính muộn)
      R.slot = list.length; R.O = [PX + R.slot * SLOT, PY, PZ]; R.S = null; R.idle = 0; list.push(R);
      return { enter: () => enter(R), exit, get inside() { return cur === R; }, R };
    },
    update, exit, patchCutaway, get cur() { return cur; }, list, GREY,
    // kiểm thử: ?test → window.__ctx.rooms.go('id') vào thẳng phòng
    go(id) { const R = list.find(q => q.id === id); if (R) { if (cur) exit(); enter(R); } return !!R; },
  };
}

const _c = new THREE.Color();
export function shade(hex, k) { return '#' + _c.set(hex).multiplyScalar(k).getHexString(); }
