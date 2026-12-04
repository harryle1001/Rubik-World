// trailer.js — ĐẠO DIỄN TRAILER 34 GIÂY TRONG GAME (?trailer[&vertical=1]):
// Chạy bước thời gian cố định (30 fps) khi Playwright gọi window.__trailerStep(dt) để khung hình mượt tuyệt đối.
// Hỗ trợ riêng 2 tỉ lệ: 16:9 (1920×1080) và 9:16 (1080×1920, ?vertical=1 — căn bố cục dọc, không cắt ngang mất chủ thể).
// Nhịp Fibonacci 34 s:
//   0–3 s   (3 s) : Tiêu đề "ĐẢO RUBIK" trên bầu trời bình minh
//   3–8 s   (5 s) : Nhân vật thiền dưới cây bồ đề → mở mắt → đứng dậy
//   8–13 s  (5 s) : Bay từ cây bồ đề → bùng binh tượng Rubik → Trường Rubik
//   13–21 s (8 s) : 4 kiến trúc nổi bật (Đền Tri Thức, Sân bay + đài kiểm soát, Ga mái kính, Làng nổi) × 2 s
//   21–29 s (8 s) : Cảnh chơi (đạp xe · vào nhà ở · mini game bóng đá · đêm rực đèn) × 2 s
//   29–34 s (5 s) : Toàn cảnh đảo hoàng hôn + dòng kết "Đảo Rubik — Học vui mỗi ngày"
import * as THREE from 'three';
import { PHI, PLAZA_C, GATE3, BODHI, TEMPLE_C, EXTRA, RING_ROAD_R, lotToWorld, HOUSE_LOTS, HOUSE_V1 } from './layout.js';
import { at, S_A, YA, PLAT_H } from './train/route.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const segT = (t, t0, t1) => smooth((t - t0) / (t1 - t0));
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
#trailerUI .title.med{font-size:68px;-webkit-text-stroke:4px #3d2b3f}
#trailerUI .sub{font-family:'Be Vietnam Pro',system-ui,sans-serif;font-weight:900;font-size:42px;line-height:1.28;color:#fffdf6;
  -webkit-text-stroke:3px #3d2b3f;paint-order:stroke fill;
  text-shadow:0 3px 0 #3d2b3f,-2px -2px 0 #3d2b3f,2px -2px 0 #3d2b3f,-2px 2px 0 #3d2b3f,2px 2px 0 #3d2b3f,0 6px 16px rgba(27,22,38,.6)}
#trailerUI .cap{position:absolute;left:68px;right:68px;text-align:center;font-weight:900;font-size:42px;line-height:1.25;color:#fffdf6;opacity:0;
  -webkit-text-stroke:3px #3d2b3f;paint-order:stroke fill;
  text-shadow:0 3px 0 #3d2b3f,-2px -2px 0 #3d2b3f,2px -2px 0 #3d2b3f,-2px 2px 0 #3d2b3f,2px 2px 0 #3d2b3f,0 6px 14px rgba(27,22,38,.65)}
#trailerUI .vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 58%,rgba(27,22,38,.28) 100%)}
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
    if (Math.abs(cam.fov - fov) > 0.1) { cam.fov = fov; cam.updateProjectionMatrix(); }
    _cp.set(...p); _cl.set(...l);
    cam.up.set(0, 1, 0);
    cam.position.copy(_cp);
    cam.lookAt(_cl);
    cam.updateMatrixWorld(true);
  };
  const setHour = h => {
    ctx.sky.state.lock = h; ctx.sky.state.hour = h;
    ctx.sky.update && ctx.sky.update(0.016, cam, P.pos);
    ctx.ambience && ctx.ambience.update && ctx.ambience.update(0.016);
  };
  const setHeroAnim = (name, fade = 0.25) => {
    const h = P.hero; if (!h || !h.anim) return;
    const k = h.set[name] || (name === 'floor' && h.set.sit) || h.set.idle;
    const act = h.anim.actions[k];
    if (T._anim !== k || T._hero !== h || h.anim.current !== act) {
      const same = T._hero === h; T._anim = k; T._hero = h;
      const a = h.anim.play(k, same ? fade : 0, false);
      if (a) { a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; }
    }
  };
  const setEyes = w => {
    const E = P.hero && P.hero.vrm && P.hero.vrm.expressionManager;
    if (E) { E.setValue('blink', w); E.update(); }
  };

  let curScene = '';
  const T = ctx.trailer = {
    ready: true,
    t: 0,
    _anim: null,
    _kicked: false,
    reset() {
      this.t = 0; curScene = ''; this._anim = null; this._hero = null; this._kicked = false;
      if (ctx.indoorExit) ctx.indoorExit();
      if (ctx.mg && ctx.mg.active) ctx.mg.exit();
      if (P.vehicle && ctx.vehicles) ctx.vehicles.dismount && ctx.vehicles.dismount(null, true);
      if (P.hero && P.hero.anim && P.hero.anim.mixer) P.hero.anim.mixer.stopAllAction();
      document.body.classList.remove('st-cut', 'rs-modal');
      ctx.freeCam = true; P.frozen = true; P.input.x = 0; P.input.z = 0; P.input.run = false;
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
    tick(dt) {
      const t = this.t;
      const [BX, BZ] = BODHI.seat;
      const BY = (ctx.bodhi ? ctx.bodhi.seat[1] : (ctx.terrain.heightAt(BX, BZ) + 0.3));
      const yG = ctx.terrain.heightAt(BX, BZ);

      // ---------- UI & Typography (tỷ lệ vàng 0.382 / 0.618, lề ≥68, dọc chừa ≥178) ----------
      let cardOp = 0, cardTop = V ? '38.2%' : '38.2%', cardTitle = 'ĐẢO RUBIK', cardSub = '', cardY = 0;
      let capText = '', capOp = 0;
      if (t < 3.0) {
        cardOp = fadeWin(t, 0.2, 2.95, 0.424, 0.262);
        cardY = lerp(18, 0, smooth(t / 0.686));
        cardTop = '38.2%';
        cardSub = 'Thế giới học mà chơi';
      } else if (t < 8.0) {
        capOp = fadeWin(t, 3.3, 7.75, 0.262, 0.262);
        capText = t < 5.6 ? 'Hít thở bình yên dưới gốc bồ đề…' : 'Sẵn sàng cho ngày mới!';
      } else if (t < 13.0) {
        capOp = fadeWin(t, 8.2, 12.75, 0.262, 0.262);
        capText = 'Quảng trường Rubik · Trường Rubik rộng mở';
      } else if (t < 15.0) {
        capOp = fadeWin(t, 13.15, 14.85, 0.262, 0.262); capText = 'Đền Tri Thức cổ kính';
      } else if (t < 17.0) {
        capOp = fadeWin(t, 15.15, 16.85, 0.262, 0.262); capText = 'Sân bay Cánh Diều & Đài kiểm soát';
      } else if (t < 19.0) {
        capOp = fadeWin(t, 17.15, 18.85, 0.262, 0.262); capText = 'Ga Đảo Rubik mái kính';
      } else if (t < 21.0) {
        capOp = fadeWin(t, 19.15, 20.85, 0.262, 0.262); capText = 'Làng nổi Vịnh Én';
      } else if (t < 23.0) {
        capOp = fadeWin(t, 21.15, 22.85, 0.262, 0.262); capText = '13 ngôi nhà ấm cúng vào tận bên trong';
      } else if (t < 25.0) {
        capOp = fadeWin(t, 23.15, 24.85, 0.262, 0.262); capText = 'Đạp xe dạo quanh thị trấn';
      } else if (t < 27.0) {
        capOp = fadeWin(t, 25.15, 26.85, 0.262, 0.262); capText = 'Vui học qua Mini Game 3D';
      } else if (t < 29.0) {
        capOp = fadeWin(t, 27.15, 28.85, 0.262, 0.262); capText = 'Lung linh ánh đèn đêm hội';
      } else {
        cardOp = fadeWin(t, 29.5, 34.2, 0.686, 0.01);
        cardTop = V ? '38.2%' : '38.2%';
        cardY = lerp(24, 0, smooth((t - 29.5) / 0.686));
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

      // ---------- 1. 0–3 s: Mở màn bầu trời sáng đẹp + tiêu đề ----------
      if (t < 3.0) {
        if (curScene !== 'sky') {
          curScene = 'sky'; ctx.freeCam = true; P.frozen = true;
          P.teleport(BX, BZ, yG); setHour(9.4);
        }
        const k = smooth(t / 3.0);
        setCam([BX - 10, lerp(28, 17, k), BZ + 24], [PLAZA_C[0] + 18, lerp(24, 11, k), PLAZA_C[1] - 4], V ? 60 : 50);
      }

      // ---------- 2. 3–8 s: Thiền dưới gốc cây bồ đề → mở mắt → đứng dậy ----------
      else if (t < 8.0) {
        if (curScene !== 'bodhi') {
          curScene = 'bodhi'; ctx.freeCam = true; P.frozen = true;
          P.teleport(BX, BZ, yG); P.pos.set(BX, yG, BZ);
          if (P.animState) P.animState.oneShot = null;
          if (ctx.emotes && ctx.emotes.current && ctx.emotes.stop) ctx.emotes.stop(true);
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
          P.setRot && P.setRot(ry); P.root.rotation.set(0, ry, 0);
          setHour(8.9); this._anim = null;
          if (h && h.anim && h.anim.mixer) h.anim.mixer.stopAllAction();
        }
        const h = P.hero;
        if (P.animState) P.animState.oneShot = null;
        if (t < 5.7) {
          setHeroAnim('floor', 0); setEyes(1);
          P.root.position.set(BX, BY, BZ);
          if (h && h.anim) h.anim.update(dt);
          const k = smooth((t - 3.0) / 2.7);
          if (V) {
            setCam(
              [BX + lerp(3.0, 2.0, k), BY + lerp(2.1, 2.5, k), BZ + lerp(7.0, 6.2, k)],
              [BODHI.x + 1.5, BY + lerp(2.6, 2.8, k), BODHI.z],
              62
            );
          } else {
            setCam(
              [BX + lerp(3.2, 1.4, k), BY + lerp(2.0, 2.35, k), BZ + lerp(6.4, 5.8, k)],
              [BODHI.x + lerp(1.3, 1.8, k), BY + lerp(2.3, 2.55, k), BODHI.z],
              54
            );
          }
        } else {
          const rise = smooth((t - 5.7) / 1.0);
          setEyes(1 - clamp((t - 5.6) / 0.424));
          setHeroAnim('idle', 0.424);
          P.root.position.set(BX + rise * 0.6, lerp(BY, yG, rise), BZ);
          if (h && h.anim) h.anim.update(dt);
          const k = smooth((t - 5.7) / 2.3);
          const px = lerp(BX + (V ? 2.0 : 1.4), BX - (V ? 4.8 : 5.4), k);
          const py = BY + lerp(2.5, 3.3, k);
          const pz = BZ + lerp(V ? 6.2 : 5.8, V ? 5.6 : 5.2, k);
          const lx = lerp(BODHI.x + 1.8, PLAZA_C[0] - 2, k);
          const ly = BY + lerp(2.6, 3.6, k);
          const lz = BZ;
          setCam([px, py, pz], [lx, ly, lz], V ? 62 : 52);
        }
      }

      // ---------- 3. 8–13 s: Lia từ cây bồ đề → Bùng binh Rubik → Trường Rubik ----------
      else if (t < 13.0) {
        if (curScene !== 'plaza') {
          curScene = 'plaza'; ctx.freeCam = true; P.frozen = true; setHour(9.4);
          P.teleport(PLAZA_C[0], PLAZA_C[1]); setHeroAnim('idle', 0);
        }
        const k = smooth((t - 8.0) / 5.0);
        if (V) {
          setCam(
            [lerp(BX - 1, PLAZA_C[0] - 24, k), lerp(4.6, 13.5, k), lerp(BZ + 13, PLAZA_C[1] + 22, k)],
            [lerp(PLAZA_C[0], GATE3[0], k * 0.72), lerp(3.6, 5.2, k), PLAZA_C[1]],
            60
          );
        } else {
          setCam(
            [lerp(BX + 2, PLAZA_C[0] - 25, k), lerp(4.8, 12.2, k), lerp(BZ + 12, PLAZA_C[1] + 22, k)],
            [lerp(PLAZA_C[0] - 2, GATE3[0] - 2, k), lerp(3.6, 5.5, k), PLAZA_C[1]],
            50
          );
        }
      }

      // ---------- 4a. 13–15 s: Đền Tri Thức ----------
      else if (t < 15.0) {
        const [TX, TZ] = TEMPLE_C, ty = ctx.terrain.heightAt(TX, TZ);
        if (curScene !== 'temple') {
          curScene = 'temple'; ctx.freeCam = true; P.frozen = true; setHour(10.5);
          P.teleport(TX + 12, TZ + 14);
        }
        const k = smooth((t - 13.0) / 2.0);
        setCam([TX + lerp(20, 14, k), ty + lerp(6.8, 4.6, k), TZ + lerp(16, 20, k)], [TX, ty + 3.2, TZ], V ? 58 : 48);
      }

      // ---------- 4b. 15–17 s: Sân bay & Đài kiểm soát ----------
      else if (t < 17.0) {
        const [AX, AZ] = airTower, ay = Math.max(ctx.terrain.heightAt(AX, AZ), 1.2);
        if (curScene !== 'airport') {
          curScene = 'airport'; ctx.freeCam = true; P.frozen = true; setHour(14.5);
          P.teleport(AX + 12, AZ + 12);
        }
        const k = smooth((t - 15.0) / 2.0);
        setCam([AX - lerp(24, 13, k), ay + lerp(11.5, 23.0, k), AZ + lerp(32, 26, k)], [AX + 6, ay + lerp(11.5, 15.5, k), AZ - 3], V ? 62 : 52);
      }

      // ---------- 4c. 17–19 s: Ga Đảo Rubik mái kính (góc thoáng phía sân ga + biển, rõ biển chữ & tháp đồng hồ) ----------
      else if (t < 19.0) {
        const sy = YA + PLAT_H;
        if (curScene !== 'station') {
          curScene = 'station'; ctx.freeCam = true; P.frozen = true; setHour(16.0);
          P.teleport(stPt.x, stPt.z);
        }
        const k = smooth((t - 17.0) / 2.0);
        const nx = stPt.tz, nz = -stPt.tx;
        const latCam = lerp(9.5, 13.5, k), sCam = lerp(25.5, 17.5, k);
        const latLook = -5.5, sLook = 4.0;
        setCam(
          [stPt.x - nx * latCam + stPt.tx * sCam, sy + lerp(4.8, 6.4, k), stPt.z - nz * latCam + stPt.tz * sCam],
          [stPt.x - nx * latLook + stPt.tx * sLook, sy + 4.4, stPt.z - nz * latLook + stPt.tz * sLook],
          V ? 60 : 48
        );
      }

      // ---------- 4d. 19–21 s: Làng nổi Vịnh Én ----------
      else if (t < 21.0) {
        if (curScene !== 'sea') {
          curScene = 'sea'; ctx.freeCam = true; P.frozen = true; setHour(16.7);
          P.teleport(seaC[0], seaC[1]);
        }
        const k = smooth((t - 19.0) / 2.0);
        setCam([seaC[0] - lerp(32, 16, k), lerp(11.5, 6.8, k), seaC[1] + lerp(32, 22, k)], [seaC[0] + 6, 2.0, seaC[1] - 4], V ? 58 : 50);
      }

      // ---------- 5a. 21–23 s: Vào nhà ở ấm cúng (nội thất 3D — camera sẵn bên trong, không dính tường ngoài) ----------
      else if (t < 23.0) {
        if (curScene !== 'home') {
          curScene = 'home'; setHour(10.5); ctx.freeCam = true; P.frozen = true;
          const d = ctx.pockets && ctx.pockets.defs.find(q => q.id === 'home-0');
          if (d) {
            P.teleport(d.door.x, d.door.z + 1.4, 1.2);
            ctx.pockets.enter(d);
            this._homeO = d.origin || [-360, -900];
          }
        }
        const o = this._homeO || [-360, -900], py = P.pos.y, h = P.hero;
        P.root.position.set(o[0] - 1.2, py, o[1] - 3.2);
        P.root.rotation.set(0, Math.PI * 0.85, 0);
        setHeroAnim('idle', 0); if (h && h.anim) h.anim.update(dt);
        const k = smooth((t - 21.0) / 2.0);
        setCam([o[0] + lerp(2.4, 0.2, k), py + (V ? 2.5 : 2.35), o[1] - 0.65], [o[0] - 2.3, py + 1.2, o[1] - 5.4], V ? 62 : 52);
      }

      // ---------- 5b. 23–25 s: Cảnh chơi — Đạp xe quanh thị trấn ----------
      else if (t < 25.0) {
        if (curScene !== 'bike') {
          curScene = 'bike';
          if (ctx.pockets && ctx.pockets.cur) ctx.pockets.exit();
          if (ctx.indoorExit) ctx.indoorExit();
          ctx.freeCam = false; P.frozen = false; setHour(10.5);
          const rx = -55, rz = Math.sqrt(RING_ROAD_R * RING_ROAD_R - rx * rx);
          P.teleport(rx, rz, ctx.terrain.heightAt(rx, rz));
          P.setRot && P.setRot(Math.atan2(rz, -rx));
          if (ctx.vehicles && !P.vehicle) ctx.vehicles.toggleBike(0);
          P.input.run = true;
        }
        const a = Math.atan2(P.pos.z, P.pos.x);
        const fx = -Math.sin(a), fz = Math.cos(a);
        P.input.x = fx; P.input.z = fz; P.input.run = true;
        const k = smooth((t - 23.0) / 2.0);
        const dist = lerp(4.6, 5.4, k);
        setCam([P.pos.x + fx * dist - P.pos.x / 92 * 2.8, P.pos.y + 1.95, P.pos.z + fz * dist - P.pos.z / 92 * 2.8], [P.pos.x, P.pos.y + 1.15, P.pos.z], V ? 56 : 48);
      }

      // ---------- 5c. 25–27 s: Mini game Bóng đá 3D ----------
      else if (t < 27.0) {
        if (curScene !== 'mg') {
          curScene = 'mg';
          P.input.x = 0; P.input.z = 0; P.input.run = false;
          if (P.vehicle && ctx.vehicles) ctx.vehicles.dismount && ctx.vehicles.dismount(null, true);
          document.body.classList.remove('st-cut', 'rs-modal');
          setHour(15.6);
          const _pm = ctx.premium; ctx.premium = null;
          if (ctx.mg && ctx.mg.start) {
            ctx.mg.start('football', null, { spot: [-35, 118, 0, ctx.terrain.heightAt(-35, 118)] });
            ctx.mg.skipFly && ctx.mg.skipFly();
          }
          ctx.premium = _pm;
        }
        if (!this._kicked && t > 25.25) {
          const btn = document.querySelector('#rwQ button[data-ok="1"], #rwQ .ch button');
          if (btn) { btn.click(); this._kicked = true; }
        }
        if (ctx.mg && ctx.mg.api && ctx.mg.api.root) {
          if (cam.far < 420) { cam.far = 420; cam.updateProjectionMatrix(); }
          const r = ctx.mg.api.root.position;
          const k = smooth((t - 25.0) / 2.0);
          setCam([r.x + (V ? lerp(1.8, 0.9, k) : lerp(3.4, 2.2, k)), r.y + lerp(2.8, 3.4, k), r.z + lerp(10.5, 8.6, k)], [r.x, r.y + 1.5, r.z - 6.0], V ? 64 : 50);
        }
      }

      // ---------- 5d. 27–29 s: Đêm hội rực đèn tại Quảng trường + Trường ----------
      else if (t < 29.0) {
        if (curScene !== 'night') {
          curScene = 'night';
          if (ctx.mg && ctx.mg.exit) ctx.mg.exit();
          ctx.freeCam = true; P.frozen = true; setHour(22.0);
          P.teleport(PLAZA_C[0] - 8, PLAZA_C[1]);
        }
        const k = smooth((t - 27.0) / 2.0);
        setCam(
          [PLAZA_C[0] - lerp(28, 18, k), lerp(8.5, 11.5, k), PLAZA_C[1] + lerp(24, 18, k)],
          [lerp(PLAZA_C[0], GATE3[0] + 2, 0.52), 4.6, PLAZA_C[1]],
          V ? 60 : 50
        );
      }

      // ---------- 6. 29–34 s: Toàn cảnh đảo hoàng hôn + Dòng kết ----------
      else {
        if (curScene !== 'end') {
          curScene = 'end'; ctx.freeCam = true; P.frozen = true; setHour(17.35);
          P.teleport(0, 0);
        }
        const k = smooth((t - 29.0) / 5.0);
        setCam(
          [lerp(-118, -172, k), lerp(48, 78, k), lerp(124, 178, k)],
          [0, lerp(11, 7, k), 0],
          V ? 58 : 48
        );
      }
    },
  };
  return T;
}
