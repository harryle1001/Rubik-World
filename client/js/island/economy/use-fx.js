// economy/use-fx.js — HIỆU ỨNG 8 VẬT PHẨM DÙNG ĐƯỢC (đợt 3: docs/giam-doc/thiet-ke-cua-hang-dot-3.md §0.8 & §4).
// Mọi hình học dựng 1 lần và cache (userData.shared = true), màu lấy từ PAL, thời gian theo mốc φ, tối đa 3 hiệu ứng cùng loại.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, PHI } from '../sample/palette.js';
import { toon } from '../style.js';
import { C, part, M } from './loot-art.js';
import { ITEM } from './catalog.js';

const PI = Math.PI;
const SEEN_KEY = 'eco.use.seen';
const CD = 1.618;
const MAX_ACTIVE = 3;
const UP = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const sh = (k, f) => C(k).multiplyScalar(f);
const mix = (a, b, t) => C(a).lerp(C(b), t);
const NIGHT = () => mix('ink', 'rubikB', 0.38);
const PURPLE = () => mix('ink', 'flowerPink', 0.38);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function share(g) { g.computeBoundingSphere(); g.userData.shared = true; return g; }
function rod(a, b, r, col, seg = 6, open = false) {
  const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg, 1, open);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1));
  return part(g, col, m);
}
function mergeShared(parts) {
  const g = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  return share(g);
}

// Vật liệu dùng chung (cache trong style.js hoặc đánh dấu shared)
let MATS = null;
function mats() {
  if (MATS) return MATS;
  const glass = new THREE.MeshBasicMaterial({ color: PAL.glass.hex, transparent: true, opacity: 0.38, depthWrite: false });
  glass.userData.shared = true;
  const lanternBody = toon('#' + mix('lampGlow', 'flowerYellow', 0.382).getHexString(), {
    side: THREE.DoubleSide, emissive: '#ffd27a', emissiveIntensity: 1 / PHI ** 4,
  });
  const flame = toon(PAL.lampGlow.hex, { emissive: '#ffd27a', emissiveIntensity: 1 / PHI });
  const leafDouble = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
  MATS = {
    solid: toon('#ffffff', { vertexColors: true }),
    doubleV: leafDouble,
    glass,
    lanternBody,
    flame,
    woodD: toon(PAL.woodD.hex),
    brass: toon(PAL.brass.hex, { emissive: PAL.brass.hex, emissiveIntensity: 1 / PHI ** 4 }),
    rubikR: toon(PAL.rubikR.hex),
    flowerWhite: toon(PAL.flowerWhite.hex, { side: THREE.DoubleSide }),
  };
  return MATS;
}

function disposeGroup(root) {
  if (!root) return;
  root.removeFromParent();
  root.traverse(o => {
    if (o.isMesh && o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
  });
}

// ---------- cache hình học cho từng món (dựng 1 lần, clone Mesh khi dùng) ----------
const CACHE = {};
const BALLOON_COLS = ['rubikR', 'rubikY', 'rubikB'];
function balloonGeo(colKey) {
  const key = 'balloon:' + colKey;
  if (CACHE[key]) return CACHE[key];
  const c = C(colKey);
  const sphere = part(new THREE.SphereGeometry(0.21, 12, 8), c, M(0, 0, 0, 0, 0, 0, 1, 1.18, 1));
  const knot = part(new THREE.ConeGeometry(0.03, 0.05, 6), c, M(0, -0.263, 0));
  const str = rod(V(0, -0.278, 0), V(0, -0.828, 0), 0.004, C('flowerWhite'), 6, true);
  return (CACHE[key] = mergeShared([sphere, knot, str]));
}

function lanternGeos() {
  if (CACHE.lantern) return CACHE.lantern;
  const body = share(new THREE.CylinderGeometry(0.21, 0.13, 0.34, 8, 1, true));
  const ring = share(new THREE.TorusGeometry(0.13, 0.008, 3, 8));
  ring.rotateX(PI / 2);
  ring.translate(0, -0.17, 0);
  const flame = share(new THREE.IcosahedronGeometry(0.034, 0));
  flame.translate(0, -0.14, 0);
  return (CACHE.lantern = { body, ring, flame });
}

function mooncakeGeo() {
  if (CACHE.mooncake) return CACHE.mooncake;
  const body = part(new THREE.CylinderGeometry(0.089, 0.089, 0.055, 13), C('wood'));
  const topC = mix('wood', 'rubikO', 0.382), sideC = sh('wood', 0.85);
  const nrm = body.attributes.normal, col = body.attributes.color;
  for (let i = 0; i < nrm.count; i++) {
    const c = nrm.getY(i) > 0.5 ? topC : sideC;
    col.setXYZ(i, c.r, c.g, c.b);
  }
  const parts = [
    body,
    part(new THREE.TorusGeometry(0.08, 0.008, 3, 13), C('sand'), M(0, 0.0275, 0, PI / 2)),
  ];
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4;
    parts.push(part(new THREE.SphereGeometry(0.013, 5, 3), C('sand'), M(Math.cos(a) * 0.034, 0.029, Math.sin(a) * 0.034, 0, 0, 0, 1, 0.4, 1)));
  }
  return (CACHE.mooncake = mergeShared(parts));
}

function sunflowerGeos() {
  if (CACHE.sunflower) return CACHE.sunflower;
  const stem = rod(V(0, 0, 0), V(0, 0.55, 0), 0.012, C('leafD'), 5, true);
  const leafA = part(new THREE.ConeGeometry(0.03, 0.089, 3), C('leaf'), M(0.045, 0.23, 0, 0, 0, -0.95, 1, 1, 0.25));
  const leafB = part(new THREE.ConeGeometry(0.03, 0.089, 3), C('leaf'), M(-0.045, 0.34, 0, 0, 0, 0.95, 1, 1, 0.25));
  const stalk = mergeShared([stem, leafA, leafB]);

  const disc = part(new THREE.CylinderGeometry(0.089, 0.089, 0.021, 13), C('woodD'), M(0, 0, 0, PI / 2));
  const headParts = [disc];
  const GOLD_A = 137.5 * PI / 180;
  for (let i = 0; i < 13; i++) {
    const r = 0.068 * Math.sqrt((i + 0.5) / 13), th = i * GOLD_A;
    headParts.push(part(new THREE.CircleGeometry(0.009, 3), C('soil'), M(Math.cos(th) * r, Math.sin(th) * r, 0.0115)));
  }
  for (let i = 0; i < 13; i++) {
    const a = i * 2 * PI / 13, pr = 0.089 + 0.034;
    headParts.push(part(new THREE.ConeGeometry(0.021, 0.089, 3), C('flowerYellow'), M(Math.cos(a) * pr, Math.sin(a) * pr, 0, 0, 0, a - PI / 2, 1, 1, 0.25)));
  }
  const head = mergeShared(headParts);
  return (CACHE.sunflower = { stalk, head });
}

function bubbleGeo() {
  if (CACHE.bubble) return CACHE.bubble;
  return (CACHE.bubble = share(new THREE.IcosahedronGeometry(1, 1)));
}

const RAINBOW_COLS = [
  () => C('rubikR'), () => C('rubikO'), () => C('rubikY'),
  () => C('rubikG'), () => C('rubikB'), NIGHT, PURPLE,
];
function rainbowGeos() {
  if (CACHE.rainbow) return CACHE.rainbow;
  return (CACHE.rainbow = RAINBOW_COLS.map((fn, i) =>
    mergeShared([part(new THREE.TorusGeometry(1.618 - i * 0.089, 0.044, 3, 21, PI), fn())])));
}

const CHIME_L = [1, 0.943, 0.894, 0.816, 0.775].map(k => 0.21 * k);
function chimeGeos() {
  if (CACHE.chime) return CACHE.chime;
  const disc = share(new THREE.CylinderGeometry(0.089, 0.089, 0.013, 13));
  const pipes = CHIME_L.map(L => share(new THREE.CylinderGeometry(0.013, 0.013, L, 6)));
  const clapper = share(new THREE.SphereGeometry(0.021, 6, 4));
  const catcher = share(new THREE.CircleGeometry(0.034, 6));
  const cord = share(new THREE.CylinderGeometry(0.002, 0.002, 0.34, 4));
  return (CACHE.chime = { disc, pipes, clapper, catcher, cord });
}

// Bảng cố định hạt giống 13 cho bong bóng xà phòng (không gọi Math.random)
const BUBBLE_TABLE = (() => {
  let seed = 13;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 13 }, (_, i) => ({
    r: 0.055 + rnd() * (0.144 - 0.055),
    popAt: 1.618 + rnd() * (4.236 - 1.618),
    phase: rnd() * 2 * PI,
    amp: 0.08 + rnd() * 0.13,
    sx: (rnd() - 0.5) * 0.382,
    sz: (rnd() - 0.5) * 0.382,
    loud: i % 3 === 0,
  }));
})();

export function createUseItems(ctx, magicArg) {
  const getMagic = () => magicArg || ctx.magic;
  const burst = (pos, dir, hex, n, speed, spread) => {
    const m = getMagic();
    if (m && m.burst) m.burst(pos, dir, hex, n, speed, spread);
  };
  const note = (f, vol, dur) => { ctx.note && ctx.note(f, vol, dur); };
  const sfx = kind => { ctx.sfx && ctx.sfx(kind); };
  const emote = name => { ctx.player && ctx.player.emote && ctx.player.emote(name); };

  const seen = (() => {
    try {
      const v = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}');
      return Array.isArray(v) ? Object.fromEntries(v.map(k => [k, 1])) : (v && typeof v === 'object' ? v : {});
    } catch (e) { return {}; }
  })();
  const markSeen = id => {
    if (seen[id]) return false;
    seen[id] = 1;
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) {}
    return true;
  };

  let cd = 0;
  let balloonIdx = 0;
  const props = [];
  const runners = [];
  const active = new Map();

  const playerPose = () => {
    const pl = ctx.player || {};
    const p = pl.pos ? pl.pos.clone() : new THREE.Vector3();
    const rot = pl.rot || 0;
    const fw = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot));
    const hand = p.clone().addScaledVector(fw, 0.21);
    hand.y += 1.11;
    return { p, rot, fw, hand };
  };

  const groundY = (x, z, refY) => {
    const tY = ctx.terrain ? ctx.terrain.heightAt(x, z) : refY;
    const eY = ctx.groundExtra ? ctx.groundExtra(x, z, refY + 2) : -99;
    return Math.max(tY, eY);
  };

  function track(id, handle) {
    let list = active.get(id);
    if (!list) active.set(id, (list = []));
    while (list.length >= MAX_ACTIVE) {
      const old = list.shift();
      old && old.kill();
    }
    list.push(handle);
    return () => {
      const arr = active.get(id);
      if (!arr) return;
      const idx = arr.indexOf(handle);
      if (idx >= 0) arr.splice(idx, 1);
    };
  }

  /** Thả 1 model nhỏ vào cảnh: bay lên `rise` m/s, lắc ngang `sway`, thu nhỏ `out` s cuối, gỡ và dispose non-shared khi hết `life`. */
  function prop(group, { life = 1.618, rise = 0, sway = 0, out = 0, onEnd, onTick } = {}) {
    if (ctx.scene) ctx.scene.add(group);
    const entry = {
      group,
      t: 0,
      life,
      rise,
      sway,
      out,
      baseX: group.position.x,
      baseY: group.position.y,
      baseZ: group.position.z,
      baseScale: group.scale.clone(),
      onEnd,
      onTick,
      onClean: null,
      dead: false,
    };
    props.push(entry);
    const kill = () => {
      if (entry.dead) return;
      entry.dead = true;
      disposeGroup(group);
      entry.onClean && entry.onClean();
    };
    onTick && onTick(0, 0, entry);
    return { entry, kill };
  }

  function addRunner(stepFn, killFn) {
    const r = { t: 0, dead: false, step: stepFn, kill: null, onClean: null };
    r.kill = () => {
      if (r.dead) return;
      r.dead = true;
      killFn && killFn(r);
      r.onClean && r.onClean();
    };
    runners.push(r);
    stepFn(0, 0, r);
    return r;
  }

  function runTimeline(events, finishAt, onKill) {
    let idx = 0;
    return addRunner((t, dt, r) => {
      while (idx < events.length && t >= events[idx][0]) {
        events[idx][1]();
        idx++;
      }
      if (t >= finishAt) r.kill();
    }, onKill);
  }

  const EFFECTS = {
    'use-bong-bay'() {
      const { hand } = playerPose();
      const colKey = BALLOON_COLS[balloonIdx];
      balloonIdx = (balloonIdx + 1) % BALLOON_COLS.length;
      const g = new THREE.Group();
      g.add(new THREE.Mesh(balloonGeo(colKey), mats().solid));
      g.position.set(hand.x, hand.y + 0.828, hand.z);
      sfx('whoosh');
      const h = prop(g, {
        life: 4.236, rise: 1.618, sway: 0.13, out: 0.686,
        onEnd: e => burst(e.group.position, UP, PAL[colKey].hex, 8, 2, 1),
      });
      h.entry.onClean = track('use-bong-bay', h);
    },

    'use-den-troi'() {
      const { p, fw } = playerPose();
      const { body, ring, flame } = lanternGeos();
      const M0 = mats();
      const g = new THREE.Group();
      g.add(
        new THREE.Mesh(body, M0.lanternBody),
        new THREE.Mesh(ring, M0.woodD),
        new THREE.Mesh(flame, M0.flame),
      );
      g.position.set(p.x + fw.x * 0.34, p.y + 1.618, p.z + fw.z * 0.34);
      sfx('burner');
      burst(g.position.clone().add(V(0, -0.17, 0)), UP, PAL.lampGlow.hex, 13, 2, 0.6);
      const h = prop(g, { life: 4.236, rise: 1.0, sway: 0.08, out: 0.686 });
      h.entry.onClean = track('use-den-troi', h);
    },

    'use-phao-giay'() {
      const { fw, hand } = playerPose();
      const d = fw.clone().addScaledVector(UP, 0.618).normalize();
      for (const [k, n] of [['rubikR', 21], ['rubikY', 13], ['rubikB', 8], ['rubikG', 8], ['flowerWhite', 5]]) {
        burst(hand, d, PAL[k].hex, n, 8, 0.382);
      }
      sfx('ok');
      note(523, 0.08, 0.06);
      emote('cheer');
      const r = runTimeline([], 1.11);
      r.onClean = track('use-phao-giay', r);
    },

    'use-banh-trung-thu'() {
      const M0 = mats();
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(mooncakeGeo(), M0.solid);
      mesh.rotation.x = 0.382;
      g.add(mesh);
      const cakePos = new THREE.Vector3();
      const headPos = new THREE.Vector3();
      const place = () => {
        const pl = ctx.player || {};
        const p = pl.pos, rot = pl.rot || 0;
        const px = p ? p.x : 0, py = p ? p.y : 0, pz = p ? p.z : 0;
        cakePos.set(px + Math.sin(rot) * 0.34, py + 1.45, pz + Math.cos(rot) * 0.34);
        g.position.copy(cakePos);
        g.rotation.y = rot;
      };
      place();
      let biteStep = 0;
      const bites = [
        [0.424, 0.618],
        [0.848, 0.382],
        [1.272, 0],
      ];
      let chordIdx = 0;
      let finishBurstDone = false;
      const chord = [
        [1.618, 262],
        [1.618 + 0.162, 330],
        [1.618 + 0.324, 392],
      ];
      const h = prop(g, {
        life: 1.942,
        onTick: t => {
          place();
          while (biteStep < bites.length && t >= bites[biteStep][0]) {
            g.scale.setScalar(bites[biteStep][1]);
            burst(cakePos, UP, PAL.sand.hex, 5, 1.6, 1);
            note(392, 0.05, 0.162);
            biteStep++;
          }
          if (!finishBurstDone && t >= 1.618) {
            finishBurstDone = true;
            mesh.visible = false;
            emote('cheer');
            const p = ctx.player && ctx.player.pos;
            headPos.set(p ? p.x : cakePos.x, (p ? p.y : cakePos.y - 1.45) + 1.6, p ? p.z : cakePos.z);
            burst(headPos, UP, PAL.flowerPink.hex, 13, 2, 1);
          }
          while (chordIdx < chord.length && t >= chord[chordIdx][0]) {
            note(chord[chordIdx][1], 0.07, 0.424);
            chordIdx++;
          }
        },
      });
      h.entry.onClean = track('use-banh-trung-thu', h);
    },

    'use-hat-giong-hoa'() {
      const { p, rot, fw } = playerPose();
      const gx = p.x + fw.x * 0.89, gz = p.z + fw.z * 0.89;
      const { stalk, head } = sunflowerGeos();
      const M0 = mats();
      const g = new THREE.Group();
      const R_TRI = 0.34 / Math.sqrt(3);
      const freqs = [523, 659, 784];
      const sun = new THREE.Vector3(0.4, 0.8, 0.4).normalize();
      const trees = [0, 1, 2].map(i => {
        const a = rot + i * 2 * PI / 3;
        const tx = gx + Math.cos(a) * R_TRI, tz = gz + Math.sin(a) * R_TRI;
        const ty = groundY(tx, tz, p.y);
        const tg = new THREE.Group();
        tg.position.set(tx, ty, tz);
        tg.scale.setScalar(0);
        tg.visible = false;
        const hg = new THREE.Group();
        hg.position.y = 0.55;
        hg.add(new THREE.Mesh(head, M0.doubleV));
        tg.add(new THREE.Mesh(stalk, M0.doubleV), hg);
        g.add(tg);
        return { tg, hg, delay: i * 0.162, sprouted: false, f: freqs[i] };
      });
      const h = prop(g, {
        life: 21 + 0.686,
        onTick: t => {
          const sd = ctx.sky && ctx.sky.state && ctx.sky.state.sunDir;
          if (sd && sd.lengthSq() > 1e-4) sun.copy(sd).normalize();
          const shrink = t > 21 ? Math.max(0, 1 - (t - 21) / 0.686) : 1;
          for (const tr of trees) {
            if (t < tr.delay) continue;
            if (!tr.sprouted) {
              tr.sprouted = true;
              tr.tg.visible = true;
              burst(tr.tg.position, UP, PAL.leaf.hex, 8, 1.6, 1);
              note(tr.f, 0.05, 0.262);
            }
            const u = Math.min(1, (t - tr.delay) / 0.686);
            const sy = Math.min(1, u * 1.382) * shrink;
            const sxz = (u * u) * shrink;
            tr.tg.scale.set(sxz, sy, sxz);
            tr.hg.quaternion.setFromUnitVectors(Z_AXIS, sun);
          }
        },
      });
      h.entry.onClean = track('use-hat-giong-hoa', h);
    },

    'use-xa-phong'() {
      const { fw } = playerPose();
      const weak = (ctx.qualityLevel || 0) >= 2 || ctx.qualityMode === 'fast';
      const count = weak ? 8 : 13;
      const geo = bubbleGeo();
      const mat = mats().glass;
      const g = new THREE.Group();
      if (ctx.scene) ctx.scene.add(g);
      const dirBase = fw.clone().multiplyScalar(0.618).addScaledVector(UP, 0.382);
      const activeBubbles = [];
      let spawned = 0;

      const r = addRunner((t, dt, self) => {
        while (spawned < count && t >= spawned * (1.11 / 13)) {
          const cfg = BUBBLE_TABLE[spawned];
          const { hand } = playerPose();
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.copy(hand);
          mesh.scale.setScalar(0.01);
          g.add(mesh);
          activeBubbles.push({
            mesh,
            cfg,
            born: t,
            base: hand.clone(),
            vel: dirBase.clone().add(V(cfg.sx, 0, cfg.sz)),
          });
          spawned++;
        }
        for (let i = activeBubbles.length - 1; i >= 0; i--) {
          const b = activeBubbles[i];
          const age = t - b.born;
          if (age >= b.cfg.popAt) {
            burst(b.mesh.position, UP, PAL.flowerWhite.hex, 5, 1.6, 1);
            if (b.cfg.loud) note(1568, 0.02, 0.06);
            b.mesh.removeFromParent();
            activeBubbles.splice(i, 1);
            continue;
          }
          const grow = Math.min(1, age / 0.162);
          b.mesh.scale.setScalar(b.cfg.r * grow * (1 + 0.05 * Math.sin(4.236 * age + b.cfg.phase)));
          const wobble = b.cfg.amp * Math.sin(2.618 * age + b.cfg.phase);
          b.mesh.position.copy(b.base).addScaledVector(b.vel, age);
          b.mesh.position.x += wobble;
        }
        if (spawned >= count && !activeBubbles.length) self.kill();
      }, () => {
        activeBubbles.length = 0;
        disposeGroup(g);
      });
      r.onClean = track('use-xa-phong', r);
    },

    'use-but-cau-vong'() {
      const { p, fw } = playerPose();
      const rx = p.x + fw.x * 2.618, rz = p.z + fw.z * 2.618;
      const ry = groundY(rx, rz, p.y);
      const g = new THREE.Group();
      g.position.set(rx, ry, rz);
      if (ctx.camera) {
        const ox = ctx.origin ? ctx.origin.x : 0, oz = ctx.origin ? ctx.origin.z : 0;
        const dx = ctx.camera.position.x + ox - rx, dz = ctx.camera.position.z + oz - rz;
        g.rotation.y = dx * dx + dz * dz > 1e-4 ? Math.atan2(dx, dz) : Math.atan2(-fw.x, -fw.z);
      } else {
        g.rotation.y = Math.atan2(-fw.x, -fw.z);
      }
      const M0 = mats();
      const bands = rainbowGeos().map(geo => {
        const m = new THREE.Mesh(geo, M0.solid);
        m.visible = false;
        g.add(m);
        return m;
      });
      const semis = [0, 2, 4, 7, 9, 12, 14];
      let step = 0;
      const h = prop(g, {
        life: 4.236,
        onTick: t => {
          while (step < 7 && t >= step * 0.162) {
            bands[step].visible = true;
            note(262 * (2 ** (semis[step] / 12)), 0.06, 0.424);
            if (step === 6) burst(V(rx, ry + 1.618, rz), UP, PAL.flowerWhite.hex, 13, 2, 1);
            step++;
          }
          if (t > 2.618) {
            const k = Math.max(0, (4.236 - t) / (4.236 - 2.618));
            g.scale.setScalar(k);
          }
        },
      });
      h.entry.onClean = track('use-but-cau-vong', h);
    },

    'use-chuong-gio'() {
      const { disc, pipes, clapper, catcher, cord } = chimeGeos();
      const M0 = mats();
      const g = new THREE.Group();
      const discM = new THREE.Mesh(disc, M0.woodD);
      g.add(discM);
      const pivots = pipes.map((pg, i) => {
        const a = i * 2 * PI / 5;
        const piv = new THREE.Group();
        piv.position.set(Math.cos(a) * 0.055, -0.006, Math.sin(a) * 0.055);
        const pm = new THREE.Mesh(pg, M0.brass);
        pm.position.y = -0.055 - CHIME_L[i] / 2;
        piv.add(pm);
        g.add(piv);
        return { piv, pm };
      });
      const centerPiv = new THREE.Group();
      const cordM = new THREE.Mesh(cord, M0.woodD);
      cordM.position.y = -0.17;
      const clapM = new THREE.Mesh(clapper, M0.rubikR);
      clapM.position.y = -0.16;
      const catchM = new THREE.Mesh(catcher, M0.flowerWhite);
      catchM.position.y = -0.34;
      centerPiv.add(cordM, clapM, catchM);
      g.add(centerPiv);

      const place = () => {
        const p = ctx.player && ctx.player.pos;
        g.position.set(p ? p.x : 0, (p ? p.y : 0) + 2.1, p ? p.z : 0);
      };
      place();
      const ORDER = [0, 2, 4, 1, 3, 4, 2, 0, 3, 1];
      const FREQS = [523, 587, 659, 784, 880];
      const TIMES = [];
      for (let k = 0, acc = 0; k < 10; k++) {
        TIMES.push(acc);
        acc += k % 2 ? 0.424 : 0.262;
      }
      let ni = 0;
      const wp = new THREE.Vector3();
      const h = prop(g, {
        life: 4.236,
        out: 0.686,
        onTick: t => {
          place();
          for (let i = 0; i < 5; i++) pivots[i].piv.rotation.x = 0.13 * Math.sin(4.236 * t + i * 1.2566);
          centerPiv.rotation.z = 0.13 * Math.sin(3.4 * t);
          catchM.rotation.y = t * 1.618;
          if (ni < 10 && t >= TIMES[ni]) {
            g.updateMatrixWorld(true);
            while (ni < 10 && t >= TIMES[ni]) {
              const pi = ORDER[ni];
              note(FREQS[pi], 0.06, 1.11);
              pivots[pi].pm.getWorldPosition(wp);
              if (ctx.renderToWorld) ctx.renderToWorld(wp, wp);
              burst(wp, UP, PAL.lampGlow.hex, 3, 1, 1);
              ni++;
            }
          }
        },
      });
      h.entry.onClean = track('use-chuong-gio', h);
    },
  };

  function useItem(id) {
    const it = ITEM[id];
    if (!it || it.tab !== 'use') return false;
    if (!ctx.wear || ctx.wear.count(id) <= 0) return false;
    if (cd > 0) {
      ctx.toast && ctx.toast(`⏳ Đợi ${cd.toFixed(1)} giây nhé!`, 1200);
      return false;
    }
    if (id === 'use-hat-giong-hoa') {
      const { p, fw } = playerPose();
      const gx = p.x + fw.x * 0.89, gz = p.z + fw.z * 0.89;
      const gy = ctx.terrain ? ctx.terrain.heightAt(gx, gz) : p.y;
      if (ctx.indoor || ctx.underwater || (ctx.player && ctx.player.vehicle) || gy <= 0.05) {
        ctx.toast && ctx.toast('🌻 Gieo trên đất nhé!', 2500);
        return false;
      }
    }
    const fn = EFFECTS[id];
    if (!fn) return false;
    ctx.wear.addItem(id, -1);
    cd = CD;
    if (markSeen(id)) {
      const descHtml = esc(it.desc).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      ctx.toast && ctx.toast(`${it.icon} <b>${esc(it.name)}</b>: ${descHtml}`, 5000);
    } else {
      ctx.toast && ctx.toast(`${it.icon} ${esc(it.name)}`, 2500);
    }
    fn();
    return true;
  }

  function update(dt) {
    if (!(dt > 0)) return;
    if (cd > 0) cd = Math.max(0, cd - dt);
    for (let i = props.length - 1; i >= 0; i--) {
      const e = props[i];
      if (e.dead) { props.splice(i, 1); continue; }
      e.t += dt;
      const t = e.t;
      if (e.rise) e.group.position.y = e.baseY + e.rise * t;
      if (e.sway) e.group.position.x = e.baseX + e.sway * Math.sin(2.618 * t);
      if (e.onTick) e.onTick(t, dt, e);
      if (e.out > 0 && t > e.life - e.out) {
        e.group.scale.copy(e.baseScale).multiplyScalar(Math.max(0, (e.life - t) / e.out));
      }
      if (t >= e.life) {
        e.dead = true;
        e.onEnd && e.onEnd(e);
        disposeGroup(e.group);
        e.onClean && e.onClean();
        props.splice(i, 1);
      }
    }
    for (let i = runners.length - 1; i >= 0; i--) {
      const r = runners[i];
      if (r.dead) { runners.splice(i, 1); continue; }
      r.t += dt;
      r.step(r.t, dt, r);
      if (r.dead) runners.splice(i, 1);
    }
  }

  ctx.useItem = useItem;
  return { prop, update };
}
