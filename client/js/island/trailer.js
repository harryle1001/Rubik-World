// trailer.js — ĐẠO DIỄN TRAILER 34 GIÂY V3 (?trailer[&vertical=1]):
// Hỗ trợ quay TỪNG CẢNH RIÊNG ở 60 fps có làm nóng ≥ 60 bước trước khi ghi khung 0:
//   - Đường bay camera dùng Catmull-Rom spline + smootherstep (vận tốc liên tục, quay ≤ 24°/s).
//   - Hoạt ảnh nhân vật Sit_Floor_Idle → Idle dùng crossFadeTo 850 ms + nâng hông smootherstep + giữ khung 450 ms sau khi đứng.
//   - Cảnh đạp xe: camera chạy song song chếch 3/4 phía trước (35° phải-trước, cao 1,38 m), thấy rõ mặt/tay lái/giỏ/chân đạp, cỡ ổn định.
//   - Hậu kỳ điện ảnh: bloom nhẹ, nắng xiên giờ vàng ấm, DOF nhẹ ở cảnh nhân vật, vignette.
//   - Chữ chú thích chỉ hiện SAU khi hình cảnh ổn định 262 ms, mờ ra trước chỗ hòa tan 267 ms.
import * as THREE from 'three';
import { PHI, PLAZA_C, GATE3, BODHI, TEMPLE_C, EXTRA, RING_ROAD_R, lotToWorld, HOUSE_LOTS, HOUSE_V1 } from './layout.js';
import { at, S_A, YA, PLAT_H } from './train/route.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smootherstep = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const fadeWin = (t, t0, t1, fIn = 0.262, fOut = 0.262) => {
  if (t < t0 || t > t1) return 0;
  return Math.min(clamp((t - t0) / fIn), clamp((t1 - t) / fOut));
};

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bungee&family=Be+Vietnam+Pro:wght@700;800;900&display=swap');
body>*:not(canvas):not(#trailerUI){display:none!important;opacity:0!important;visibility:hidden!important}
#trailerUI{position:fixed;inset:0;z-index:90;pointer-events:none;overflow:hidden;font-family:'Be Vietnam Pro',system-ui,sans-serif}
#trailerUI .card{position:absolute;left:68px;right:68px;display:flex;flex-direction:column;align-items:center;text-align:center;opacity:0;will-change:opacity,transform}
#trailerUI .logo-row{display:flex;align-items:center;justify-content:center;gap:22px;margin-bottom:10px}
#trailerUI .rubik-ico{width:84px;height:84px;filter:drop-shadow(0 5px 0 #3d2b3f)}
#trailerUI .title{font-family:'Bungee','Arial Black',system-ui,sans-serif;font-size:110px;line-height:1.05;letter-spacing:.03em;color:#ffe38f;
  -webkit-text-stroke:5px #3d2b3f;paint-order:stroke fill;
  text-shadow:0 5px 0 #3d2b3f,-3px -3px 0 #3d2b3f,3px -3px 0 #3d2b3f,-3px 3px 0 #3d2b3f,3px 3px 0 #3d2b3f,0 12px 26px rgba(27,22,38,.55)}
#trailerUI .sub{font-family:'Be Vietnam Pro',system-ui,sans-serif;font-weight:900;font-size:42px;line-height:1.28;color:#fffdf6;
  -webkit-text-stroke:3px #3d2b3f;paint-order:stroke fill;
  text-shadow:0 3px 0 #3d2b3f,-2px -2px 0 #3d2b3f,2px -2px 0 #3d2b3f,-2px 2px 0 #3d2b3f,2px 2px 0 #3d2b3f,0 6px 16px rgba(27,22,38,.6)}
#trailerUI .cap{position:absolute;left:68px;right:68px;text-align:center;font-weight:900;font-size:42px;line-height:1.25;color:#fffdf6;opacity:0;
  -webkit-text-stroke:3px #3d2b3f;paint-order:stroke fill;
  text-shadow:0 3px 0 #3d2b3f,-2px -2px 0 #3d2b3f,2px -2px 0 #3d2b3f,-2px 2px 0 #3d2b3f,2px 2px 0 #3d2b3f,0 6px 14px rgba(27,22,38,.65)}
#trailerUI .vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 60%,rgba(27,22,38,.22) 100%)}
#trailerUI.vert .card{left:68px;right:68px}
#trailerUI.vert .title{font-size:68px;-webkit-text-stroke:4px #3d2b3f}
#trailerUI.vert .rubik-ico{width:68px;height:68px}
`;

const RUBIK_SVG = `<svg class="rubik-ico" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
  <rect x="4" y="4" width="88" height="88" rx="14" fill="#3d2b3f"/>
  <rect x="10" y="10" width="23" height="23" rx="4" fill="#c4452f"/>
  <rect x="36.5" y="10" width="23" height="23" rx="4" fill="#f2c443"/>
  <rect x="63" y="10" width="23" height="23" rx="4" fill="#2b63d9"/>
  <rect x="10" y="36.5" width="23" height="23" rx="4" fill="#2f9e44"/>
  <rect x="36.5" y="36.5" width="23" height="23" rx="4" fill="#f6f1e6"/>
  <rect x="63" y="36.5" width="23" height="23" rx="4" fill="#e8854a"/>
  <rect x="10" y="63" width="23" height="23" rx="4" fill="#f2c443"/>
  <rect x="36.5" y="63" width="23" height="23" rx="4" fill="#2b63d9"/>
  <rect x="63" y="63" width="23" height="23" rx="4" fill="#c4452f"/>
</svg>`;

// 12 cảnh với phần chồng 8 khung (267 ms @ 30 fps) cho xfade=fade:duration=0.266667 → tổng đúng 34,000 s (1020 khung 30 fps)
export const TRAILER_SCENES = [
  { id: 'sky',     frames30: 94,  warm: 60 }, // 0–3 s (+4f tail)
  { id: 'bodhi',   frames30: 158, warm: 60 }, // 3–8 s (+4f head, +4f tail)
  { id: 'plaza',   frames30: 158, warm: 60 }, // 8–13 s
  { id: 'temple',  frames30: 68,  warm: 65 }, // 13–15 s
  { id: 'airport', frames30: 68,  warm: 65 }, // 15–17 s
  { id: 'station', frames30: 68,  warm: 65 }, // 17–19 s
  { id: 'sea',     frames30: 68,  warm: 65 }, // 19–21 s
  { id: 'home',    frames30: 68,  warm: 60 }, // 21–23 s
  { id: 'bike',    frames30: 68,  warm: 75 }, // 23–25 s (warm 75 bước = 1,25 s để trèo lên xe + đạp ổn định)
  { id: 'mg',      frames30: 68,  warm: 60 }, // 25–27 s
  { id: 'night',   frames30: 68,  warm: 65 }, // 27–29 s
  { id: 'sunset',  frames30: 154, warm: 75 }, // 29–34 s (+4f head)
];

const mkCurve = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal', 0.5);

export function initTrailer(ctx) {
  if (ctx.trailer && ctx.trailer.ready) return ctx.trailer;
  const V = /[?&]vertical=1\b/.test(location.search) || innerHeight > innerWidth;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const ui = document.createElement('div'); ui.id = 'trailerUI'; if (V) ui.className = 'vert';
  ui.innerHTML = `<div class="vig"></div>
    <div class="card" id="trCard"><div class="logo-row">${RUBIK_SVG}<div class="title" id="trTitle">ĐẢO RUBIK</div></div><div class="sub" id="trSub"></div></div>
    <div class="cap" id="trCap"></div>`;
  document.body.appendChild(ui);

  const card = ui.querySelector('#trCard'), ttl = ui.querySelector('#trTitle'), sub = ui.querySelector('#trSub'), cap = ui.querySelector('#trCap');
  const P = ctx.player, cam = ctx.camera;
  const stPt = at(S_A);
  const airR = EXTRA.find(e => e.id === 'K').r;
  const airTower = [airR[0] + 6.3, airR[1] + 8.3];
  const seaR = EXTRA.find(e => e.id === 'E').r;
  const seaC = [(seaR[0] + seaR[2]) / 2, (seaR[1] + seaR[3]) / 2];
  const lot0 = HOUSE_LOTS[0];
  const homeDoor = lotToWorld(lot0, 0, HOUSE_V1 + 0.5);

  const _cp = new THREE.Vector3(), _cl = new THREE.Vector3();
  const setCam = (p, l, fov = V ? 58 : 50) => {
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (cam.far < 520) { cam.far = 520; cam.updateProjectionMatrix(); }
    if (p.isVector3) _cp.copy(p); else _cp.set(...p);
    if (l.isVector3) _cl.copy(l); else _cl.set(...l);
    cam.up.set(0, 1, 0);
    cam.position.copy(_cp);
    cam.lookAt(_cl);
    cam.updateMatrixWorld(true);
  };
  const setPostLook = ({ bloom = 0.24, warm = 0.085, sat = 1.12, con = 1.04, vig = 0.22, dof = 0 } = {}) => {
    const post = ctx.post; if (!post) return;
    if (post.bloom) { post.bloom.enabled = true; post.bloom.strength = bloom; post.bloom.radius = 0.55; post.bloom.threshold = 0.85; }
    if (post.grade) {
      post.grade.uWarm.value = warm;
      post.grade.uSat0.value = sat;
      post.grade.uCon.value = con;
      post.grade.uAmt.value = vig;
      if (post.grade.uDof) post.grade.uDof.value = dof;
    }
  };
  const setHour = h => {
    ctx.sky.state.lock = h; ctx.sky.state.hour = h;
    ctx.sky.update && ctx.sky.update(0.016, cam, P.pos);
    ctx.ambience && ctx.ambience.update && ctx.ambience.update(0.016);
  };
  const setEyes = w => {
    const E = P.hero && P.hero.vrm && P.hero.vrm.expressionManager;
    if (E) { E.setValue('blink', w); E.update(); }
  };
  const computeEastYaw = () => {
    let ry = Math.PI / 2;
    const h = P.hero, H = h && h.vrm && h.vrm.humanoid;
    if (H) {
      P.root.rotation.set(0, ry, 0); P.root.updateMatrixWorld(true);
      const aL = H.getRawBoneNode('leftUpperArm'), aR = H.getRawBoneNode('rightUpperArm');
      if (aL && aR) {
        const va = new THREE.Vector3(), vb = new THREE.Vector3();
        aL.getWorldPosition(va); aR.getWorldPosition(vb);
        va.sub(vb).cross(new THREE.Vector3(0, 1, 0));
        if (va.x < 0) ry += Math.PI;
      }
    }
    return ry;
  };
  const playLoop = (name, fade = 0) => {
    const h = P.hero; if (!h || !h.anim) return null;
    const k = (name === 'floor' && h.anim.actions['Sit_Floor_Idle']) ? 'Sit_Floor_Idle'
      : (h.set[name] && h.anim.actions[h.set[name]] ? h.set[name] : (name === 'floor' && h.anim.actions[h.set.sit] ? h.set.sit : h.set.idle));
    const act = h.anim.actions[k];
    if (!act) return null;
    if (T._anim !== k || T._hero !== h || (fade === 0 && h.anim.current !== act)) {
      const prev = T._hero === h && T._anim ? h.anim.actions[T._anim] : null;
      T._anim = k; T._hero = h;
      if (prev && prev !== act && fade > 0.01) {
        act.reset(); act.setLoop(THREE.LoopRepeat, Infinity); act.clampWhenFinished = false;
        act.enabled = true; act.setEffectiveWeight(1); act.play();
        prev.crossFadeTo(act, fade, false);
      } else {
        const a = h.anim.play(k, 0, false);
        if (a) { a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; }
      }
    }
    return act;
  };

  // đường cong của từng cảnh dựng 1 lần khi vào cảnh (trước đây dựng lại mỗi khung → rác GC); thứ tự gọi mkC trong mỗi nhánh cố định
  let _cc = [], _ci = 0;
  const mkC = pts => { const k = _ci++; return _cc[k] || (_cc[k] = mkCurve(pts)); };
  const _lock0 = ctx.sky.state.lock, _wP = new THREE.Vector3(), _wL = new THREE.Vector3();
  let activeScene = '', localT = 0, _bikeCamPos = null, _bikeCamLook = null, _bodhiCurves = null;

  const ensureBodhiCurves = (BX, BY, BZ) => {
    if (_bodhiCurves) return _bodhiCurves;
    // Bản 16:9: nhân vật ở đường 0,618 ngang, cao ~38% khung (cách ~4,8 m, FOV 48°), gốc + tán bồ đề trọn bên trái 0,382
    const pMed = V
      ? mkCurve([[BX + 3.0, BY + 2.1, BZ + 7.0], [BX + 2.5, BY + 2.3, BZ + 6.6], [BX + 2.0, BY + 2.5, BZ + 6.2]])
      : mkCurve([[BX + 1.85, BY + 1.50, BZ + 4.55], [BX + 1.35, BY + 1.68, BZ + 4.45], [BX + 0.85, BY + 1.85, BZ + 4.35]]);
    const lMed = V
      ? mkCurve([[BODHI.x + 1.5, BY + 2.55, BODHI.z], [BODHI.x + 1.65, BY + 2.65, BODHI.z], [BODHI.x + 1.8, BY + 2.75, BODHI.z]])
      : mkCurve([[BODHI.x + 1.75, BY + 1.55, BODHI.z + 0.15], [BODHI.x + 1.85, BY + 1.70, BODHI.z + 0.15], [BODHI.x + 1.95, BY + 1.85, BODHI.z + 0.15]]);
    const pPan = V
      ? mkCurve([[BX + 2.0, BY + 2.5, BZ + 6.2], [BX - 1.2, BY + 2.9, BZ + 6.0], [BX - 4.2, BY + 3.25, BZ + 5.6]])
      : mkCurve([[BX + 0.85, BY + 1.85, BZ + 4.35], [BX - 1.8, BY + 2.55, BZ + 5.1], [BX - 4.6, BY + 3.15, BZ + 5.2]]);
    const lPan = V
      ? mkCurve([[BODHI.x + 1.8, BY + 2.75, BODHI.z], [BX + 6.0, BY + 3.1, BZ], [PLAZA_C[0] - 4, BY + 3.5, BZ]])
      : mkCurve([[BODHI.x + 1.95, BY + 1.85, BODHI.z + 0.15], [BX + 7.5, BY + 2.7, BZ], [PLAZA_C[0] - 2, BY + 3.45, BZ]]);
    _bodhiCurves = { pMed, lMed, pPan, lPan };
    return _bodhiCurves;
  };

  const cleanupTransient = () => {
    P.input.x = 0; P.input.z = 0; P.input.run = false;
    if (P.animState) P.animState.oneShot = null;
    if (ctx.emotes && ctx.emotes.current && ctx.emotes.stop) ctx.emotes.stop(true);
    if (ctx.pockets && ctx.pockets.cur) ctx.pockets.exit();
    if (ctx.indoorExit) ctx.indoorExit();
    if (ctx.mg && ctx.mg.active) ctx.mg.exit(true);
    if (P.vehicle && ctx.vehicles) ctx.vehicles.dismount && ctx.vehicles.dismount(null, true);
    document.body.classList.remove('st-cut', 'rs-modal');
    setEyes(0);
  };

  const T = ctx.trailer = {
    ready: true,
    scenes: TRAILER_SCENES,
    _sceneMode: true,
    t: 0,
    _anim: null,
    _hero: null,
    _kicked: false,

    reset() {
      this.t = 0; activeScene = ''; localT = 0; this._anim = null; this._hero = null; this._kicked = false;
      _bikeCamPos = null; _bikeCamLook = null; _cc = [];
      cleanupTransient();
      card.style.opacity = 0; cap.style.opacity = 0; setPostLook({ dof: 0 });   // trả chữ + DOF về trạng thái ban đầu
      if (P.hero && P.hero.anim && P.hero.anim.mixer) P.hero.anim.mixer.stopAllAction();
      ctx.freeCam = true; P.frozen = true;
    },

    destroy() {   // gỡ UI + trả trạng thái toàn cục (khoá giờ, DOF, bloom) rồi cho phép initTrailer dựng lại
      this.reset(); ctx.sky.state.lock = _lock0; ui.remove(); st.remove(); ctx.freeCam = false; P.frozen = false;
      this.ready = false; if (ctx.trailer === this) ctx.trailer = null;
    },

    prewarmList() {
      return [
        [BODHI.seat[0], BODHI.seat[1]],
        [PLAZA_C[0], PLAZA_C[1]],
        [TEMPLE_C[0] + 12, TEMPLE_C[1] + 14],
        [airTower[0] + 12, airTower[1] + 12],
        [stPt.x, stPt.z],
        [seaC[0], seaC[1]],
        [homeDoor[0], homeDoor[1]],
      ];
    },

    enterScene(id) {
      cleanupTransient(); _cc = [];
      activeScene = id; localT = 0; this._anim = null; this._hero = null; this._kicked = false;
      _bikeCamPos = null; _bikeCamLook = null;
      const [BX, BZ] = BODHI.seat;
      const yG = ctx.terrain.heightAt(BX, BZ);

      if (id === 'sky') {
        ctx.freeCam = true; P.frozen = true; P.teleport(BX, BZ, yG); setHour(8.6);
        setPostLook({ bloom: 0.24, warm: 0.085, sat: 1.12, con: 1.04, vig: 0.20, dof: 0 });
      } else if (id === 'bodhi') {
        ctx.freeCam = true; P.frozen = true;
        P.teleport(BX, BZ, yG); P.pos.set(BX, yG, BZ);
        const ry = computeEastYaw();
        P.setRot && P.setRot(ry); P.root.rotation.set(0, ry, 0);
        setHour(8.6);
        if (P.hero && P.hero.anim && P.hero.anim.mixer) P.hero.anim.mixer.stopAllAction();
        playLoop('floor', 0); setEyes(1);
        setPostLook({ bloom: 0.22, warm: 0.09, sat: 1.12, con: 1.04, vig: 0.22, dof: 0.40 });
      } else if (id === 'plaza') {
        ctx.freeCam = true; P.frozen = true; setHour(9.0);
        P.teleport(PLAZA_C[0], PLAZA_C[1]); playLoop('idle', 0);
        setPostLook({ bloom: 0.24, warm: 0.085, sat: 1.13, con: 1.04, vig: 0.20, dof: 0 });
      } else if (id === 'temple') {
        const [TX, TZ] = TEMPLE_C;
        ctx.freeCam = true; P.frozen = true; setHour(9.2); P.teleport(TX + 12, TZ + 14);
        setPostLook({ bloom: 0.22, warm: 0.09, sat: 1.12, con: 1.05, vig: 0.22, dof: 0 });
      } else if (id === 'airport') {
        const [AX, AZ] = airTower;
        ctx.freeCam = true; P.frozen = true; setHour(15.8); P.teleport(AX + 12, AZ + 12);
        setPostLook({ bloom: 0.22, warm: 0.095, sat: 1.11, con: 1.04, vig: 0.20, dof: 0 });
      } else if (id === 'station') {
        ctx.freeCam = true; P.frozen = true; setHour(16.2); P.teleport(stPt.x, stPt.z);
        setPostLook({ bloom: 0.24, warm: 0.10, sat: 1.12, con: 1.05, vig: 0.22, dof: 0 });
      } else if (id === 'sea') {
        ctx.freeCam = true; P.frozen = true; setHour(16.5); P.teleport(seaC[0], seaC[1]);
        setPostLook({ bloom: 0.26, warm: 0.10, sat: 1.14, con: 1.04, vig: 0.20, dof: 0 });
      } else if (id === 'home') {
        setHour(10.5); ctx.freeCam = true; P.frozen = true;
        const d = ctx.pockets && ctx.pockets.defs.find(q => q.id === 'home-0');
        if (d) {
          P.teleport(d.door.x, d.door.z + 1.4, 1.2);
          ctx.pockets.enter(d);
          this._homeO = d.origin || [-360, -900];
        }
        playLoop('idle', 0);
        setPostLook({ bloom: 0.22, warm: 0.08, sat: 1.10, con: 1.04, vig: 0.22, dof: 0.35 });
      } else if (id === 'bike') {
        ctx.freeCam = false; P.frozen = false; setHour(16.1);
        // Bắt đầu trên cung đường vòng đầy hoa/cây quanh trường (góc a = 2.38 rad → đạp ngược chiều kim đồng hồ về phía hồ & quảng trường)
        const a0 = 2.38, rx = Math.cos(a0) * RING_ROAD_R, rz = Math.sin(a0) * RING_ROAD_R;
        P.teleport(rx, rz, ctx.terrain.heightAt(rx, rz));
        const fx0 = -Math.sin(a0), fz0 = Math.cos(a0);
        P.setRot && P.setRot(Math.atan2(fx0, fz0));
        if (ctx.vehicles && !P.vehicle) ctx.vehicles.toggleBike(0);
        P.input.x = fx0; P.input.z = fz0; P.input.run = false;
        setPostLook({ bloom: 0.22, warm: 0.10, sat: 1.13, con: 1.05, vig: 0.22, dof: 0.36 });
      } else if (id === 'mg') {
        setHour(16.0);
        const _pm = ctx.premium; ctx.premium = null;
        try {
          if (ctx.mg && ctx.mg.start) {
            ctx.mg.start('football', null, { spot: [-35, 118, 0, ctx.terrain.heightAt(-35, 118)] });
            ctx.mg.skipFly && ctx.mg.skipFly();
          }
        } finally { ctx.premium = _pm; }
        setPostLook({ bloom: 0.20, warm: 0.085, sat: 1.12, con: 1.04, vig: 0.18, dof: 0 });
      } else if (id === 'night') {
        ctx.freeCam = true; P.frozen = true; setHour(22.2); P.teleport(PLAZA_C[0], PLAZA_C[1]);
        setPostLook({ bloom: 0.38, warm: 0.03, sat: 1.12, con: 1.06, vig: 0.26, dof: 0 });
      } else if (id === 'sunset') {
        ctx.freeCam = true; P.frozen = true; setHour(17.5); P.teleport(0, 0);
        setPostLook({ bloom: 0.30, warm: 0.12, sat: 1.14, con: 1.05, vig: 0.24, dof: 0 });
      }
      if (ctx.freeCam) P.root.position.copy(P.pos);   // freeCam bỏ qua player.update: chép vị trí để mô hình không kẹt ở cảnh trước
      // Đặt ngay camera khung 0 TRƯỚC khi vẽ bất kỳ khung nào
      this.tickScene(0);
    },

    setScene(id, lt) {
      if (activeScene !== id) this.enterScene(id);
      localT = lt;
    },

    tickScene(dt) {
      const id = activeScene;
      if (!id) return;
      _ci = 0;
      const meta = TRAILER_SCENES.find(s => s.id === id) || { frames30: 68 };
      const dur = meta.frames30 / 30;
      const t = clamp(localT, 0, dur);
      const u = smootherstep(t / dur);
      const [BX, BZ] = BODHI.seat;
      const BY = (ctx.bodhi ? ctx.bodhi.seat[1] : (ctx.terrain.heightAt(BX, BZ) + 0.3));
      const yG = ctx.terrain.heightAt(BX, BZ);

      // ---------- UI: chữ chỉ hiện SAU khi hình ổn định 262 ms (+ 133 ms nửa hoà tan) ----------
      let cardOp = 0, cardTop = '38.2%', cardTitle = 'ĐẢO RUBIK', cardSub = '', cardY = 0;
      let capText = '', capOp = 0;
      const capIn = 0.40, capOut = dur - 0.15;

      if (id === 'sky') {
        cardOp = fadeWin(t, 0.262, dur - 0.18, 0.382, 0.262);
        cardY = lerp(16, 0, smootherstep((t - 0.262) / 0.618));
        cardSub = 'Thế giới học mà chơi';
      } else if (id === 'bodhi') {
        if (t < 3.65) { capOp = fadeWin(t, capIn, 3.55, 0.262, 0.262); capText = 'Hít thở bình yên dưới gốc bồ đề…'; }
        else { capOp = fadeWin(t, 3.85, capOut, 0.262, 0.262); capText = 'Sẵn sàng cho ngày mới!'; }
      } else if (id === 'plaza') {
        capOp = fadeWin(t, capIn, capOut, 0.262, 0.262); capText = 'Quảng trường Rubik · Trường Rubik rộng mở';
      } else if (id === 'temple') {
        capOp = fadeWin(t, capIn, capOut, 0.262, 0.262); capText = 'Đền Tri Thức cổ kính';
      } else if (id === 'airport') {
        capOp = fadeWin(t, capIn, capOut, 0.262, 0.262); capText = 'Sân bay Cánh Diều & Đài kiểm soát';
      } else if (id === 'station') {
        capOp = fadeWin(t, capIn, capOut, 0.262, 0.262); capText = 'Ga Đảo Rubik mái kính';
      } else if (id === 'sea') {
        capOp = fadeWin(t, capIn, capOut, 0.262, 0.262); capText = 'Làng nổi Vịnh Én';
      } else if (id === 'home') {
        capOp = fadeWin(t, capIn, capOut, 0.262, 0.262); capText = '13 ngôi nhà ấm cúng vào tận bên trong';
      } else if (id === 'bike') {
        capOp = fadeWin(t, capIn, capOut, 0.262, 0.262); capText = 'Đạp xe dạo quanh thị trấn';
      } else if (id === 'mg') {
        capOp = fadeWin(t, capIn, capOut, 0.262, 0.262); capText = 'Vui học qua Mini Game 3D';
      } else if (id === 'night') {
        capOp = fadeWin(t, capIn, capOut, 0.262, 0.262); capText = 'Lung linh ánh đèn đêm hội';
      } else if (id === 'sunset') {
        cardOp = fadeWin(t, 0.55, dur + 1, 0.618, 0.01);
        cardY = lerp(22, 0, smootherstep((t - 0.55) / 0.686));
        cardTitle = 'ĐẢO RUBIK';
        cardSub = 'Học vui mỗi ngày';
      }

      card.style.opacity = cardOp;
      card.style.top = cardTop;
      card.style.transform = `translateY(calc(-50% + ${cardY.toFixed(1)}px))`;
      ttl.textContent = cardTitle;
      sub.textContent = cardSub; sub.style.display = cardSub ? 'block' : 'none';
      cap.textContent = capText;
      cap.style.opacity = capOp;
      cap.style.bottom = V ? '210px' : '84px';

      // ---------- CAMERA & ANIMATION TỪNG CẢNH ----------
      if (id === 'sky') {
        const cp = mkC([[BX - 10, 27, BZ + 24], [BX - 10, 22, BZ + 23], [BX - 9, 17.5, BZ + 21]]);
        const cl = mkC([[PLAZA_C[0] + 18, 22, PLAZA_C[1] - 4], [PLAZA_C[0] + 14, 16, PLAZA_C[1] - 3], [PLAZA_C[0] + 10, 11.5, PLAZA_C[1] - 2]]);
        setCam(cp.getPoint(u), cl.getPoint(u), V ? 60 : 50);
      } else if (id === 'bodhi') {
        const h = P.hero, cv = ensureBodhiCurves(BX, BY, BZ);
        if (P.animState) P.animState.oneShot = null;
        // 0..2.75s ngồi thiền yên (≥2,5 s) · 2.75..3.80s crossFadeTo(Idle, 0.85s) + nâng hông smootherstep · 3.80..4.25s giữ khung đứng +450ms · 4.25..dur lia êm ra Rubik
        const fovB = V ? 60 : 48;
        if (t < 2.75) {
          playLoop('floor', 0); setEyes(1);
          P.root.position.set(BX, BY, BZ);
          const ku = smootherstep(t / 2.75);
          setCam(cv.pMed.getPoint(ku * 0.72), cv.lMed.getPoint(ku * 0.72), fovB);
        } else if (t < 4.25) {
          const rise = smootherstep((t - 2.75) / 1.05);
          setEyes(1 - clamp((t - 2.65) / 0.45));
          playLoop('idle', 0.85);
          P.root.position.set(BX + rise * 0.42, lerp(BY, yG, rise), BZ);
          const ku = 0.72 + 0.28 * smootherstep((t - 2.75) / 1.50);
          setCam(cv.pMed.getPoint(ku), cv.lMed.getPoint(ku), fovB);
        } else {
          setEyes(0); playLoop('idle', 0.85);
          P.root.position.set(BX + 0.42, yG, BZ);
          const kp = smootherstep((t - 4.25) / Math.max(0.01, dur - 4.25));
          setCam(cv.pPan.getPoint(kp), cv.lPan.getPoint(kp), fovB);
        }
        if (h && h.anim && dt > 0) h.anim.update(dt);
      } else if (id === 'plaza') {
        const cp = V
          ? mkC([[BX + 1, 5.2, BZ + 13], [PLAZA_C[0] - 12, 9.2, PLAZA_C[1] + 18], [PLAZA_C[0] - 24, 13.0, PLAZA_C[1] + 22]])
          : mkC([[BX + 3, 5.0, BZ + 12], [PLAZA_C[0] - 11, 8.6, PLAZA_C[1] + 17], [PLAZA_C[0] - 25, 12.0, PLAZA_C[1] + 21]]);
        const cl = V
          ? mkC([[PLAZA_C[0], 3.6, PLAZA_C[1]], [lerp(PLAZA_C[0], GATE3[0], 0.36), 4.4, PLAZA_C[1]], [lerp(PLAZA_C[0], GATE3[0], 0.72), 5.2, PLAZA_C[1]]])
          : mkC([[PLAZA_C[0] - 2, 3.6, PLAZA_C[1]], [lerp(PLAZA_C[0], GATE3[0], 0.48), 4.6, PLAZA_C[1]], [GATE3[0] - 2, 5.4, PLAZA_C[1]]]);
        if (P.hero && P.hero.anim && dt > 0) P.hero.anim.update(dt);   // nhân vật ở quảng trường đứng idle sống động
        setCam(cp.getPoint(u), cl.getPoint(u), V ? 60 : 50);
      } else if (id === 'temple') {
        const [TX, TZ] = TEMPLE_C, ty = ctx.terrain.heightAt(TX, TZ);
        const cp = mkC([[TX + 20, ty + 6.6, TZ + 16], [TX + 17.5, ty + 5.6, TZ + 18.2], [TX + 14.5, ty + 4.7, TZ + 20]]);
        setCam(cp.getPoint(u), [TX, ty + 3.2, TZ], V ? 58 : 48);
      } else if (id === 'airport') {
        const [AX, AZ] = airTower, ay = Math.max(ctx.terrain.heightAt(AX, AZ), 1.2);
        const cp = mkC([[AX - 23, ay + 12.0, AZ + 31], [AX - 18.5, ay + 17.2, AZ + 28.5], [AX - 13.5, ay + 22.0, AZ + 26]]);
        const cl = mkC([[AX + 6, ay + 11.5, AZ - 3], [AX + 6, ay + 13.5, AZ - 3], [AX + 6, ay + 15.2, AZ - 3]]);
        setCam(cp.getPoint(u), cl.getPoint(u), V ? 62 : 52);
      } else if (id === 'station') {
        const sy = YA + PLAT_H, nx = stPt.tz, nz = -stPt.tx;
        const pAt = (lat, s, dy) => [stPt.x - nx * lat + stPt.tx * s, sy + dy, stPt.z - nz * lat + stPt.tz * s];
        const cp = mkC([pAt(9.8, 25.0, 4.9), pAt(11.6, 21.5, 5.6), pAt(13.4, 17.8, 6.2)]);
        setCam(cp.getPoint(u), pAt(-5.5, 4.0, 4.4), V ? 60 : 48);
      } else if (id === 'sea') {
        const cp = mkC([[seaC[0] - 31, 11.0, seaC[1] + 31], [seaC[0] - 24, 9.0, seaC[1] + 26.5], [seaC[0] - 16.5, 7.0, seaC[1] + 22]]);
        setCam(cp.getPoint(u), [seaC[0] + 6, 2.0, seaC[1] - 4], V ? 58 : 50);
      } else if (id === 'home') {
        const o = this._homeO || [-360, -900], py = P.pos.y, h = P.hero;
        P.root.position.set(o[0] - 1.2, py, o[1] - 3.2);
        P.root.rotation.set(0, Math.PI * 0.85, 0);
        playLoop('idle', 0); if (h && h.anim && dt > 0) h.anim.update(dt);
        const cp = mkC([[o[0] + 2.3, py + (V ? 2.45 : 2.32), o[1] - 0.65], [o[0] + 1.2, py + (V ? 2.40 : 2.30), o[1] - 0.68], [o[0] + 0.1, py + (V ? 2.38 : 2.28), o[1] - 0.72]]);
        setCam(cp.getPoint(u), [o[0] - 2.3, py + 1.2, o[1] - 5.4], V ? 62 : 52);
      } else if (id === 'bike') {
        const curR = Math.hypot(P.pos.x, P.pos.z) || RING_ROAD_R;
        const a = Math.atan2(P.pos.z, P.pos.x);
        const rCorr = clamp((curR - RING_ROAD_R) * 0.22, -0.35, 0.35);
        const fx = -Math.sin(a) - rCorr * Math.cos(a);
        const fz = Math.cos(a) - rCorr * Math.sin(a);
        const fl = Math.hypot(fx, fz) || 1;
        // player.js xoay input theo cam.yaw → chiếu hướng thế giới ngược về hệ camera để xe đi đúng hướng mong muốn
        const wx = fx / fl, wz = fz / fl, cy = Math.cos(P.cam.yaw), sy = Math.sin(P.cam.yaw);
        P.input.x = cy * wx - sy * wz; P.input.z = sy * wx + cy * wz; P.input.run = false;
        // Góc máy chạy song song chếch 30–37° phía trước-phải (thấy rõ mặt, tay lái, giỏ, chân đạp, cỡ ổn định 38–62%)
        const rYaw = P.rot ?? Math.atan2(fx, fz);
        const fwdX = Math.sin(rYaw), fwdZ = Math.cos(rYaw);
        const rightX = -fwdZ, rightZ = fwdX;
        const ang = lerp(0.52, 0.64, u);
        // Bản 9:16 lùi xa 6,0 m + tâm nhìn lùi nhẹ để trọn cả áo choàng + bánh sau + giỏ xe (~0,618 chiều ngang, lề ≥68 px hai bên)
        const dist = V ? 6.05 : 4.25;
        const wantP = _wP.set(
          P.pos.x + fwdX * (dist * Math.cos(ang)) + rightX * (dist * Math.sin(ang)),
          P.pos.y + lerp(V ? 1.56 : 1.48, V ? 1.64 : 1.56, u),
          P.pos.z + fwdZ * (dist * Math.cos(ang)) + rightZ * (dist * Math.sin(ang))
        );
        const wantL = _wL.set(
          P.pos.x + fwdX * (V ? -0.08 : 0.28) - rightX * (V ? 0.0 : 0.18),
          P.pos.y + (V ? 1.05 : 1.02),
          P.pos.z + fwdZ * (V ? -0.08 : 0.28) - rightZ * (V ? 0.0 : 0.18)
        );
        if (!_bikeCamPos || dt === 0) { _bikeCamPos = (_bikeCamPos || new THREE.Vector3()).copy(wantP); _bikeCamLook = (_bikeCamLook || new THREE.Vector3()).copy(wantL); }
        else { const sm = 1 - Math.exp(-dt * 12); _bikeCamPos.lerp(wantP, sm); _bikeCamLook.lerp(wantL, sm); }
        setCam(_bikeCamPos, _bikeCamLook, V ? 50 : 44);
      } else if (id === 'mg') {
        if (!this._kicked && t > 0.45) {
          const btn = document.querySelector('#rwQ button[data-ok="1"], #rwQ .ch button');
          if (btn) { btn.click(); this._kicked = true; }
        }
        if (ctx.mg && ctx.mg.api && ctx.mg.api.root) {
          const r = ctx.mg.api.root.position;
          const cp = V
            ? mkC([[r.x + 1.8, r.y + 2.8, r.z + 10.4], [r.x + 1.35, r.y + 3.1, r.z + 9.5], [r.x + 0.9, r.y + 3.4, r.z + 8.6]])
            : mkC([[r.x + 3.3, r.y + 2.8, r.z + 10.4], [r.x + 2.75, r.y + 3.1, r.z + 9.5], [r.x + 2.2, r.y + 3.4, r.z + 8.6]]);
          setCam(cp.getPoint(u), [r.x, r.y + 1.5, r.z - 6.0], V ? 64 : 50);
        }
      } else if (id === 'night') {
        const cp = mkC([[PLAZA_C[0] - 25, 10.2, PLAZA_C[1] + 22], [PLAZA_C[0] - 20.5, 9.5, PLAZA_C[1] + 19], [PLAZA_C[0] - 16.5, 8.8, PLAZA_C[1] + 16]]);
        setCam(cp.getPoint(u), [GATE3[0] - 8, 5.0, GATE3[1]], V ? 60 : 50);
      } else if (id === 'sunset') {
        const cp = mkC([[-118, 44, 140], [-95, 58, 128], [-72, 70, 114]]);
        const cl = mkC([[0, 8, 0], [0, 5, 0], [0, 2, 0]]);
        setCam(cp.getPoint(u), cl.getPoint(u), V ? 62 : 52);
      }
    },
  };
  return T;
}
