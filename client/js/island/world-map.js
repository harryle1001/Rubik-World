// world-map.js — BẢN ĐỒ kiểu bản đồ kho báu (phím M hoặc nút 🗺️).
// Nền vẽ 1 lần từ độ cao địa hình (đảo) + vùng của trường Rubik (thị trấn), rồi mỗi khung hình vẽ thêm:
//   tên địa danh, con vật (🦌🦊…), mọi người (thầy cô, học sinh, khách), vị trí của bạn (mũi tên).
// Bật/tắt từng lớp bằng các nút trên bản đồ; "Gần tôi" chỉ hiện những thứ trong bán kính NEAR mét.
// Kéo để di chuyển, lăn chuột / chụm 2 ngón / nút +− để phóng to. Bấm vào biểu tượng để xem tên (con vật: điều thú vị).
import { TEMPLES } from './temple.js';
import { SPECIES } from './animals.js';
import { FAUNA_INFO } from './fauna.js';
import { REGION_COL, Y_MIN, Y_MAX } from './school-town.js';
import { PAL } from './sample/palette.js';
import { WORLD, BLOCKS, EXTRA, CAMPUS_N, to2, to3, LOTS, LOT_W, LOT_L, RING_ROAD_R, ROAD_W, RADIALS, HOUSE_LOTS, lotToWorld, HOUSE_W, HOUSE_D, HOUSE_V1, flatDist, lagoonDist } from './layout.js';

const B = WORLD; // khung thế giới (m), theo bố cục layout.js
const EXTRA_COL = { F: '#c9c27a', G: '#e9cfa0', H: '#f1dca2', K: '#cfc8b8' };
const PPM = 2, NEAR = 60;                       // ảnh nền: 2 điểm ảnh / mét; "Gần tôi": 60 m
const ANIMAL_ICON = { duck: '🦆', dragonfly: '🪰', firefly: '✨', gull: '🕊️', sparrow: '🐦', butterfly: '🦋', fish: '🐟', 'animal-deer': '🦌', 'animal-fox': '🦊', 'animal-shiba': '🐕', 'animal-cat': '🐈', 'animal-frog': '🐸', 'animal-crab': '🦀' };
const NPC_ICON = { swim: '🏊', surf: '🏄', sun: '😎', bike: '🚲', camp: '⛺', picnic: '🧺', fishing: '🎣', walk: '🚶', kite: '🪁' };
const NPC_NAME = { swim: 'Người tắm biển', surf: 'Bạn lướt sóng', sun: 'Khách du lịch', bike: 'Người đạp xe', camp: 'Bạn cắm trại', picnic: 'Dã ngoại', fishing: 'Bác câu cá', walk: 'Người đi dạo', kite: 'Bạn thả diều' };
const OPT_KEY = 'island.mapOpts';

export function createWorldMap(ctx) {
  let opts = { places: true, animals: true, people: true, eggs: true, near: false };
  try { Object.assign(opts, JSON.parse(localStorage.getItem(OPT_KEY) || '{}')); } catch (e) {}

  // ---------- Giao diện ----------
  const css = document.createElement('style');
  css.textContent = `#wmap{position:fixed;inset:0;z-index:30;background:#16323a;display:flex;flex-direction:column;touch-action:none;font-family:system-ui,sans-serif}
#wmap canvas{flex:1;width:100%;min-height:0;display:block;cursor:grab}
#wmap .bar{position:absolute;left:0;right:0;top:max(13px,env(safe-area-inset-top));display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:0 62px;pointer-events:none}
@media (max-width:700px){#wmap .bar{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;scrollbar-width:none;right:62px;padding:0 8px 5px 21px;pointer-events:auto}#wmap .bar::-webkit-scrollbar{display:none}#wmap .bar button{flex:none;font-size:13px;padding:6px 10px}}
#wmap .bar button,#wmap .zoom button,#wmap .x{pointer-events:auto;border:2px solid #7a5a2e;background:#fff3d6;color:#5a3d1a;font:800 14px system-ui;border-radius:20px;padding:7px 12px;box-shadow:0 3px 0 #7a5a2e}
#wmap .bar button.off{background:#d9cdb3;color:#8a7a62;box-shadow:none;transform:translateY(3px)}
#wmap .x{position:absolute;right:max(10px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));width:42px;height:42px;padding:0;font-size:18px}
#wmap .zoom{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px}
#wmap .zoom button{width:44px;height:44px;padding:0;font-size:20px}
#wmap .hint{position:absolute;left:34px;bottom:max(34px,calc(env(safe-area-inset-bottom) + 21px));max-width:calc(100% - 130px);background:rgba(58,42,22,.72);color:#fff3d6;font:700 12px/1.35 system-ui;padding:5px 11px;border-radius:13px;pointer-events:none}
@media (max-width:700px){#wmap .hint .pc{display:none}}@media (min-width:701px){#wmap .hint .ph{display:none}}
#wmap .dex{position:absolute;left:50%;top:64px;transform:translateX(-50%);width:min(92vw,460px);max-height:calc(100% - 140px);overflow:auto;background:#fff3d6;border:3px solid #7a5a2e;border-radius:16px;padding:10px 14px;color:#4a3218;font:14px system-ui;box-shadow:0 6px 0 #7a5a2e}#wmap .dex h3{margin:4px 0 8px;font-size:16px}#wmap .dex .it{display:flex;flex-direction:column;gap:2px;padding:7px 0;border-top:1px dashed #c9a86a}#wmap .dex .it.no{opacity:.55}#wmap .dex b{font-size:15px}
#bMap{position:fixed;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));width:42px;padding:0;font-size:20px;z-index:26}
body.rs-modal #bMap{display:none}
#minimapBox{position:fixed;z-index:26;top:max(8px,env(safe-area-inset-top));right:calc(max(12px,env(safe-area-inset-right)) + 68px);display:flex;flex-direction:row-reverse;align-items:flex-start;gap:5px;pointer-events:none}
#minimapBtn{pointer-events:auto;width:89px;height:89px;min-width:44px;min-height:44px;padding:0;margin:0;border:0;border-radius:50%;background:#140f22c8;box-shadow:0 3px 13px #0006;cursor:pointer;overflow:hidden;flex:none}
#minimapCv{display:block;width:100%;height:100%;border-radius:50%}
#minimapToggle{pointer-events:auto;width:30px;height:30px;padding:0;margin:0;border-radius:50%;border:1px solid #ffffff48;background:#140f22b8;color:#fff3d6;font:800 15px/1 system-ui;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 8px #0005;flex:none}
body.minimap-off #minimapToggle{width:34px;height:34px;font-size:17px}
@media (min-width:701px) and (min-height:501px){body.minimap-off #minimapBox{right:calc(max(8px,env(safe-area-inset-right)) + 44px)}}
@media (max-width:700px) and (orientation:portrait){#minimapBox{top:calc(max(8px,env(safe-area-inset-top)) + 42px);right:max(8px,env(safe-area-inset-right));flex-direction:column;align-items:flex-end;gap:4px}#minimapBtn{width:68px;height:68px}#minimapToggle{min-width:44px;min-height:44px;width:44px;height:44px;font-size:18px}}
@media (max-height:500px) and (orientation:landscape){#minimapBox{top:max(4px,env(safe-area-inset-top));right:calc(max(8px,env(safe-area-inset-right)) + 42px);flex-direction:row-reverse;align-items:flex-start;gap:4px}#minimapBtn{width:68px;height:68px}#minimapToggle{min-width:44px;min-height:44px;width:44px;height:44px;font-size:18px}}
@media (pointer:coarse){#minimapToggle{min-width:44px;min-height:44px;width:44px;height:44px;font-size:18px}}
@media (pointer:coarse) and (min-width:701px) and (min-height:501px){#minimapBtn{width:68px;height:68px}}`;
  document.head.appendChild(css);
  const root = document.createElement('div'); root.id = 'wmap'; root.hidden = true;
  root.innerHTML = `<canvas></canvas><div class="bar">
<button data-k="places">📍 Địa danh</button><button data-k="animals">🐾 Con vật</button><button data-k="people">🧑 Mọi người</button><button data-d="1">📗 Sổ sinh vật</button><button data-k="eggs">🔎 Bí mật đã tìm</button><button data-k="near">⭕ Gần tôi</button></div>
<button class="x" title="Đóng (M)">✕</button><div class="zoom"><button data-z="1.4">＋</button><button data-z="0.7">－</button><button data-z="me" title="Về chỗ tôi">🎯</button></div>
<div class="hint"><span class="pc">M: đóng bản đồ · kéo để xem · bấm biểu tượng để xem tên</span><span class="ph">Kéo để xem · chạm biểu tượng để xem tên</span></div>`;
  document.body.appendChild(root);
  const btn = document.createElement('button'); btn.id = 'bMap'; btn.textContent = '🗺️'; btn.title = 'Bản đồ (M)'; document.body.appendChild(btn);
  const cv = root.querySelector('canvas'), g = cv.getContext('2d');
  // Minimap góc màn hình + la bàn mặc định trên HUD (tái sử dụng base + outer)
  const MINI_KEY = 'island.minimap';
  let miniHidden = false; try { miniHidden = localStorage.getItem(MINI_KEY) === '0'; } catch (e) {}
  const miniBox = document.createElement('div'); miniBox.id = 'minimapBox';
  miniBox.innerHTML = '<button id="minimapBtn" type="button" title="Bản đồ nhỏ & la bàn — chạm để mở bản đồ (M)" aria-label="Mở bản đồ"><canvas id="minimapCv"></canvas></button><button id="minimapToggle" type="button" title="Ẩn bản đồ nhỏ" aria-label="Ẩn/hiện bản đồ nhỏ" aria-pressed="true">−</button>';
  document.body.appendChild(miniBox);
  const miniBtn = miniBox.querySelector('#minimapBtn'), miniCv = miniBox.querySelector('#minimapCv'), mg = miniCv.getContext('2d'), miniToggle = miniBox.querySelector('#minimapToggle');
  const syncMiniUI = () => {
    miniBtn.hidden = miniHidden;
    document.body.classList.toggle('minimap-off', miniHidden);
    miniToggle.textContent = miniHidden ? '🧭' : '−';
    miniToggle.title = miniHidden ? 'Hiện bản đồ nhỏ & la bàn' : 'Ẩn bản đồ nhỏ';
    miniToggle.setAttribute('aria-pressed', miniHidden ? 'false' : 'true');
  };
  miniBtn.onclick = () => toggle(true);
  miniToggle.onclick = () => {
    miniHidden = !miniHidden;
    try { localStorage.setItem(MINI_KEY, miniHidden ? '0' : '1'); } catch (e) {}
    syncMiniUI(); ctx.sfx && ctx.sfx('ui'); lastMini.w = 0;
  };
  syncMiniUI();
  const chips = [...root.querySelectorAll('.bar [data-k]')];
  const syncChips = () => chips.forEach(b => b.classList.toggle('off', !opts[b.dataset.k]));
  chips.forEach(b => b.onclick = () => { opts[b.dataset.k] = !opts[b.dataset.k]; if (b.dataset.k === 'near' && opts.near) focusMe(4); try { localStorage.setItem(OPT_KEY, JSON.stringify(opts)); } catch (e) {} syncChips(); tip = null; });
  syncChips();

  // ---------- Ảnh nền (vẽ dần vào canvas tạm qua ctx.idle rồi mới đổi sang base, tránh xoá trắng minimap khi vẽ lại) ----------
  const base = document.createElement('canvas'); let baseTown = false, baseDone = false, baseDirty = false, baseGen = 0, baseSt = null, baseIdleQueued = false;
  const needsBase = () => !baseDone || baseDirty || (!baseTown && !!(ctx.school && ctx.school.RS));
  function startBase() {
    const W = Math.round((B.x1 - B.x0) * PPM), H = Math.round((B.z1 - B.z0) * PPM);
    const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
    const b = tmp.getContext('2d'), img = b.createImageData(W, H), land = new Uint8Array(W * H);
    baseSt = { cv: tmp, W, H, b, img, d: img.data, land, py: 0, RS: ctx.school && ctx.school.RS, rgb: {} };
  }
  function stepBase(rows) {
    if (baseSt && !baseSt.RS && ctx.school && ctx.school.RS) baseSt = null;
    if (!baseSt) startBase();
    const s = baseSt, { W, H, b, img, d, land, RS, rgb } = s;
    const hex = h => rgb[h] || (rgb[h] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
    const end = Math.min(H, s.py + rows);
    for (let py = s.py; py < end; py++) for (let px = 0; px < W; px++) {
      const x = B.x0 + px / PPM, z = B.z0 + py / PPM, i = py * W + px; let c;
      const p2 = RS && to2(x, z), ex = !p2 && EXTRA.find(e => !e.sea && !e.wild && x >= e.r[0] && x <= e.r[2] && z >= e.r[1] && z <= e.r[3]);
      if (p2) { let reg = 'north'; try { reg = RS.regionAt(p2[0], p2[1]); } catch (e) {} c = hex(REGION_COL[reg] || '#d8cdb5'); land[i] = 1; }
      else if (ex) { c = hex(EXTRA_COL[ex.id] || '#e6d6a8'); land[i] = 1; }
      else {
        const h = ctx.destiny && ctx.destiny.mapHide(x, z) ? -6 : ctx.terrain.heightAt(x, z);   // Rừng Thiên Định: chưa tìm ra thì chỉ là biển
        if (h < 0.15) { const t = Math.min(1, Math.max(0, -h / 6)); c = [116 + (52 - 116) * t, 214 + (160 - 214) * t, 205 + (168 - 205) * t]; }
        else if (h < 1.1 && !(flatDist(x, z) < 3 && lagoonDist(x, z) > 4)) { c = [244, 221, 156]; land[i] = 1; }
        else { const t = Math.min(1, (h - 1.1) / 12); c = h > 13 ? [205, 186, 140] : [166 + (96 - 166) * t, 216 + (158 - 216) * t, 115 + (72 - 115) * t]; land[i] = 1; }
      }
      const n = ((px * 7 + py * 13) % 11) / 11 * 6 - 3; // hạt giấy nhẹ
      d[i * 4] = c[0] + n; d[i * 4 + 1] = c[1] + n; d[i * 4 + 2] = c[2] + n; d[i * 4 + 3] = 255;
    }
    s.py = end;
    if (s.py < H) return false;
    // viền bờ biển đậm (giống nét vẽ tay)
    for (let py = 1; py < H - 1; py++) for (let px = 1; px < W - 1; px++) {
      const i = py * W + px; if (!land[i]) continue;
      if (!land[i - 1] || !land[i + 1] || !land[i - W] || !land[i + W]) { d[i * 4] = 150; d[i * 4 + 1] = 110; d[i * 4 + 2] = 60; }
    }
    b.putImageData(img, 0, 0);
    // sóng nước nhỏ
    b.strokeStyle = 'rgba(255,255,255,.55)'; b.lineWidth = 2; b.lineCap = 'round';
    for (let k = 0; k < 260; k++) {
      const px = (k * 97.13) % W, py = (k * 53.77 + (k % 7) * 31) % H, i = Math.floor(py) * W + Math.floor(px);
      if (land[i] || land[Math.min(W * H - 1, i + 14)]) continue;
      b.beginPath(); b.moveTo(px, py); b.quadraticCurveTo(px + 4, py - 4, px + 8, py); b.quadraticCurveTo(px + 12, py + 4, px + 16, py); b.stroke();
    }
    // Học viện vòng cung + Sân danh dự + 2 tholos (GĐ 2, CAMPUS_N)
    {
      const cx0 = -B.x0 * PPM, cz0 = -B.z0 * PPM, { r0, r1, rCourt, zEdge, a0, a1, tholos, tholosR } = CAMPUS_N;
      b.save(); b.beginPath(); b.moveTo(cx0 + zEdge * PPM, cz0 + zEdge * PPM); b.arc(cx0, cz0, rCourt * PPM, -Math.PI * 0.75, -Math.PI * 0.25); b.lineTo(cx0 - zEdge * PPM, cz0 + zEdge * PPM); b.closePath();
      b.fillStyle = PAL.stoneWarmL.hex; b.fill();
      b.fillStyle = PAL.stoneCreamL.hex; b.fillRect((-2.5 - B.x0) * PPM, (-r1 - B.z0) * PPM, 5 * PPM, (r1 + zEdge) * PPM);
      b.beginPath(); b.arc(cx0, cz0, r1 * PPM, a0, a1); b.arc(cx0, cz0, r0 * PPM, a1, a0, true); b.closePath();
      b.fillStyle = PAL.stoneCream.hex; b.fill(); b.lineWidth = 2; b.strokeStyle = PAL.roof.hex; b.stroke();
      const rm = (r0 + r1) / 2;
      for (const deg of tholos) { const a = deg * Math.PI / 180; b.beginPath(); b.arc(cx0 + Math.cos(a) * rm * PPM, cz0 + Math.sin(a) * rm * PPM, tholosR * PPM, 0, Math.PI * 2); b.fillStyle = PAL.roof.hex; b.fill(); b.strokeStyle = PAL.stoneCreamL.hex; b.stroke(); }
      b.restore();
    }
    // đường vòng quanh trường + 8 đường hướng tâm, lô đất có sân vườn
    b.strokeStyle = '#cbb48a'; b.lineWidth = ROAD_W * PPM; b.lineCap = 'round';
    b.beginPath(); b.arc(-B.x0 * PPM, -B.z0 * PPM, RING_ROAD_R * PPM, 0, Math.PI * 2); b.stroke();
    for (const R of RADIALS) { b.beginPath(); b.moveTo((R.c * R.r0 - B.x0) * PPM, (R.s * R.r0 - B.z0) * PPM); b.lineTo((R.c * R.r1 - B.x0) * PPM, (R.s * R.r1 - B.z0) * PPM); b.stroke(); }
    const quad = (L, u0, v0, u1, v1) => { b.beginPath(); for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) { const [x, z] = lotToWorld(L, u, v); b.lineTo((x - B.x0) * PPM, (z - B.z0) * PPM); } b.closePath(); };
    b.lineWidth = 1.5; b.strokeStyle = '#3f7a32';
    for (const L of LOTS) { b.fillStyle = '#9bd67a'; quad(L, -LOT_W / 2, -LOT_L / 2, LOT_W / 2, LOT_L / 2); b.fill(); b.stroke(); }
    b.fillStyle = 'rgba(122,86,52,.85)'; for (const L of HOUSE_LOTS) { quad(L, -HOUSE_W / 2, HOUSE_V1 - HOUSE_D, HOUSE_W / 2, HOUSE_V1); b.fill(); }
    // nhà, tường của thị trấn
    b.fillStyle = 'rgba(122,86,52,.75)';
    for (const r of ctx.boxes || []) b.fillRect((r.x0 - B.x0) * PPM, (r.z0 - B.z0) * PPM, Math.max(1.5, (r.x1 - r.x0) * PPM), Math.max(1.5, (r.z1 - r.z0) * PPM));
    // sàn gỗ, bến nổi (làng nổi trên biển)
    b.fillStyle = '#b07f4e'; b.strokeStyle = '#6b4a2b'; b.lineWidth = 1;
    for (const k of ctx.decks || []) { if (ctx.destiny && ctx.destiny.mapHide(k.x0, k.z0, 1)) continue; const r = [(k.x0 - B.x0) * PPM, (k.z0 - B.z0) * PPM, (k.x1 - k.x0) * PPM, (k.z1 - k.z0) * PPM]; b.fillRect(...r); b.strokeRect(...r); }
    if (base.width !== W || base.height !== H) { base.width = W; base.height = H; }
    base.getContext('2d').drawImage(s.cv, 0, 0);
    baseTown = !!RS; baseDone = true; baseDirty = false; baseGen++; baseSt = null;
    return true;
  }
  function buildBase() { while (!stepBase(9999)) {} }
  function pumpBg() {
    baseIdleQueued = false;
    if (open) return;
    if (needsBase()) {
      stepBase(34);
    } else if (outRow < outer.height) {
      buildOuter(13);
    }
    if ((needsBase() || outRow < outer.height) && ctx.idle) {
      baseIdleQueued = true; ctx.idle(pumpBg);
    }
  }

  // ---------- Nền NGOÀI KHƠI (Học viện, hải đăng, 4 vùng mới, đảo Đồi Thông): vẽ dần từ ĐÚNG độ cao thế giới (terrain.heightAt) ----------
  // → bản đồ khớp thế giới mà không vẽ tay; 0,4 điểm ảnh/m, mỗi khung tối đa 21 hàng (không khựng); bỏ phần đảo chính (đã có `base`).
  const OB = { x0: -1400, x1: 900, z0: -1150, z1: 900 }, OPPM = 0.4, outer = document.createElement('canvas');
  outer.width = Math.round((OB.x1 - OB.x0) * OPPM); outer.height = Math.round((OB.z1 - OB.z0) * OPPM);
  let outRow = 0; const og = outer.getContext('2d'), orow = og.createImageData(outer.width, 1);
  function buildOuter(rows) {
    const Wd = outer.width, d = orow.data;
    for (let n = 0; n < rows && outRow < outer.height; n++, outRow++) {
      const z = OB.z0 + (outRow + 0.5) / OPPM;
      for (let px = 0; px < Wd; px++) {
        const x = OB.x0 + (px + 0.5) / OPPM, o = px * 4;
        if (x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1) { d[o + 3] = 0; continue; }
        const h = ctx.terrain.heightAt(x, z); let c;
        if (h < 0.15) { if (h < -7.5) { d[o + 3] = 0; continue; } const t = Math.min(1, Math.max(0, -h / 6)); c = [116 + (52 - 116) * t, 214 + (160 - 214) * t, 205 + (168 - 205) * t]; }
        else if (h < 1.4) c = [244, 221, 156];
        else if (h > 34) c = [240, 240, 236];
        else { const t = Math.min(1, (h - 1.4) / 21); c = h > 21 ? [205, 186, 140] : [166 + (96 - 166) * t, 216 + (158 - 216) * t, 115 + (72 - 115) * t]; }
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      }
      og.putImageData(orow, 0, outRow);
    }
  }
  ctx.mapBounds = { x0: OB.x0 + 89, x1: OB.x1 - 34, z0: OB.z0 + 89, z1: OB.z1 - 34 };

  // ---------- Địa danh ----------
  function places() {
    const L = [];
    for (const b of BLOCKS) L.push({ n: b.name.toUpperCase(), x: (b.r[0] + b.r[2]) / 2, z: b.r[1] + 6, big: 2 });
    for (const e of EXTRA) L.push({ n: e.name.toUpperCase(), x: (e.r[0] + e.r[2]) / 2, z: (e.r[1] + e.r[3]) / 2, big: 2 });
    for (const t of TEMPLES) L.push({ n: t.name, x: t.x, z: t.z, ic: '⛩️' });
    if (ctx.destiny) L.push(...ctx.destiny.places());
    if (ctx.eggs && ctx.eggs.spots) for (const q of ctx.eggs.spots()) if (!q.hide) L.push({ n: q.n, x: q.x, z: q.z, ic: q.ic, spot: true });
    { const t = ctx.story && ctx.story.state().started && ctx.story.target(); if (t) L.push({ n: '🧩 Nhiệm vụ cốt truyện', x: t[0], z: t[1], ic: '🧩' }); }   // story/: điểm cần tới tiếp theo
    if (ctx.glider) for (const q of ctx.glider.spots()) L.push({ n: q.n, x: q.x, z: q.z, ic: q.ic });   // bệ lượn 🪁 (glider.js)
    // mốc do phần khác đăng ký (ctx.mapPlaces: hải đăng…); mốc ngoài khung bản đồ → ghim ở mép gần nhất kèm ghi chú q.far
    const V = ctx.mapBounds || B;
    for (const q of ctx.mapPlaces || []) { const x = Math.max(V.x0 + 13, Math.min(V.x1 - 13, q.x)), z = Math.max(V.z0 + 13, Math.min(V.z1 - 13, q.z)), out = x !== q.x || z !== q.z; L.push({ n: out && q.far ? `${q.n} (${q.far})` : q.n, x, z, ic: q.ic }); }
    const sc = ctx.school; if (!sc) return L;
    if (sc.gate) L.push({ n: 'Cổng trường', x: sc.gate[0], z: sc.gate[1], ic: '🏫' });
    const RS = sc.RS;
    if (RS && RS.R) for (const k in RS.R) { const r = RS.R[k]; if (!r || !r.name || r.w == null || r.y + r.h / 2 < Y_MIN || r.y + r.h / 2 > Y_MAX) continue; const [cx, cz] = to3(r.x + r.w / 2, r.y + r.h / 2); L.push({ n: r.name, x: cx, z: cz, ext: Math.min(r.w, r.h, 2400) * 0.05 }); }
    for (const q of sc.doors || []) L.push({ n: q.d.n.split('·')[0].trim(), x: q.x, z: q.z, door: true });
    for (const g of ctx.mgSigns || []) L.push({ n: '🎮 ' + g.n, x: g.x, z: g.z, ic: '🎮' });   // mini game 3D (mg/signs.js)
    return L;
  }

  // ---------- Xem / phóng to ----------
  let open = false, cx = 0, cz = 0, zoom = 3, tip = null, frozenBefore = false, placeList = [];
  const W = () => cv.clientWidth, H = () => cv.clientHeight;
  const sx = x => (x - cx) * zoom + W() / 2, sy = z => (z - cz) * zoom + H() / 2;
  const clampView = () => { const V = ctx.mapBounds || B; cx = Math.max(V.x0, Math.min(V.x1, cx)); cz = Math.max(V.z0, Math.min(V.z1, cz)); zoom = Math.max(ctx.mapBounds ? 0.3 : 0.8, Math.min(14, zoom)); };   // ctx.mapBounds: vùng ngoài khơi (regions/index.js)
  const focusMe = z => { const p = ctx.player.pos; cx = p.x; cz = p.z; if (z) zoom = z; clampView(); };
  root.querySelector('.zoom').onclick = e => { const z = e.target.dataset.z; if (!z) return; if (z === 'me') focusMe(); else { zoom *= +z; clampView(); } };
  root.querySelector('.x').onclick = () => toggle(false);
  btn.onclick = () => toggle(true);
  // Phím M mở/đóng bản đồ 3D (pha capture)
  const typing = el => el && (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable);
  const onKey = w => e => {
    if (e.code === 'KeyM') { if (typing(e.target) || typing(w.document.activeElement)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; toggle(); }
    else if (e.code === 'Escape' && open) { e.preventDefault(); e.stopImmediatePropagation(); toggle(false); }
  };
  addEventListener('keydown', onKey(window), true);
  // kéo / chụm 2 ngón / lăn chuột
  const pts = new Map(); let pinch = 0, moved = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; });
  cv.addEventListener('pointermove', e => {
    const o = pts.get(e.pointerId); if (!o) return;
    if (pts.size === 1) { cx -= (e.clientX - o[0]) / zoom; cz -= (e.clientY - o[1]) / zoom; moved += Math.abs(e.clientX - o[0]) + Math.abs(e.clientY - o[1]); }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom *= d / pinch; pinch = d; moved = 99; }
    clampView();
  });
  const up = e => { const was = pts.has(e.pointerId); pts.delete(e.pointerId); pinch = 0; if (was && moved < 6 && e.type === 'pointerup') pick(e.offsetX, e.offsetY); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const k = Math.exp(-e.deltaY * 0.0015), wx = (e.offsetX - W() / 2) / zoom + cx, wz = (e.offsetY - H() / 2) / zoom + cz; zoom *= k; clampView(); cx = wx - (e.offsetX - W() / 2) / zoom; cz = wz - (e.offsetY - H() / 2) / zoom; clampView(); }, { passive: false });

  // ---------- Sổ sinh vật: lại gần (≤ 7 m) hoặc bấm vào con vật → ghi vào sổ (lưu trên máy) ----------
  const DEX_KEY = 'island.dex', ALL = [...SPECIES.map(S => ({ id: S.id, name: S.name, fact: S.fact })), ...Object.values(FAUNA_INFO)];
  let dex = {}; try { dex = JSON.parse(localStorage.getItem(DEX_KEY) || '{}'); } catch (e) {}
  const dexBtn = root.querySelector('[data-d]'), dexBox = document.createElement('div'); dexBox.className = 'dex'; dexBox.hidden = true; root.appendChild(dexBox);
  const dexCount = () => ALL.filter(S => dex[S.id]).length;
  const dexLabel = () => { dexBtn.textContent = `📗 Sổ sinh vật ${dexCount()}/${ALL.length}`; };
  const renderDex = () => { dexBox.innerHTML = `<h3>📗 Sổ sinh vật · ${dexCount()}/${ALL.length} loài</h3>` + [...ALL].sort((a, b) => (dex[b.id] ? 1 : 0) - (dex[a.id] ? 1 : 0)).map(S => dex[S.id]
    ? `<div class="it"><b>${ANIMAL_ICON[S.id] || S.icon || '🐾'} ${S.name}</b><span>${S.fact}</span></div>` : `<div class="it no"><b>❓ ???</b><span>Chưa gặp — đi khám phá đảo để tìm nhé!</span></div>`).join(''); };
  dexBtn.onclick = () => { dexBox.hidden = !dexBox.hidden; if (!dexBox.hidden) renderDex(); };
  ctx.discover = S => { if (!S || !S.id || dex[S.id]) return; dex[S.id] = Date.now(); try { localStorage.setItem(DEX_KEY, JSON.stringify(dex)); } catch (e) {} dexLabel();
    ctx.toast && ctx.toast(`📗 Loài mới trong Sổ sinh vật: <b>${ANIMAL_ICON[S.id] || S.icon || ''} ${S.name}</b> (${dexCount()}/${ALL.length})<br>${S.fact}`, 6000); ctx.sfx && ctx.sfx('ok'); };
  ctx.dexAdd = list => { for (const S of list) if (!ALL.some(a => a.id === S.id)) ALL.push(S); dexLabel(); };   // thẻ thêm (sinh vật Rừng Phép Thuật…)
  dexLabel();
  let dexT = 0;
  function scanDex(dt) { // 2 lần/giây: con vật nào trong 7 m quanh người chơi
    if ((dexT -= dt) > 0 || !ctx.animals) return; dexT = 0.5; const p = ctx.player.pos;
    const amb = ctx.ambience; // cá nhảy & đom đóm do ambience.js vẽ
    if (amb && amb.fish && amb.fish.visible) ctx.discover(FAUNA_INFO.fish);
    if (amb && ctx.sky && ctx.sky.state.night > 0.8) ctx.discover(FAUNA_INFO.firefly);
    for (const A of ctx.animals.list.concat(ctx.animals.flocks || [])) { const q = A.root.position; if (!dex[A.S.id] && Math.abs(q.x - p.x) < 7 && Math.abs(q.z - p.z) < 7 && (A.S.id !== 'firefly' || Math.hypot(q.x - p.x, q.z - p.z) < 40)) ctx.discover(A.S); }
  }

  function toggle(v = !open) {
    if (v && !open && ctx.mapHook && ctx.mapHook()) return;   // nơi khác (vd. nội thất Học viện) tự mở bản đồ riêng
    if (v === open) return; open = v; ctx.mapOpen = v; root.hidden = !v; tip = null;
    document.body.classList.toggle('map-on', v);
    if (v) {
      ctx.sfx && ctx.sfx('ui');
      if (needsBase()) buildBase();
      placeList = places().sort((a, b) => (b.ic ? 1 : 0) - (a.ic ? 1 : 0));   // biểu tượng giữ chỗ trước, chữ to tự né
      focusMe(opts.near ? 4 : zoom); frozenBefore = ctx.player.frozen; ctx.player.frozen = true;
    } else ctx.player.frozen = frozenBefore;
  }

  // ---------- Vẽ mỗi khung hình khi đang mở ----------
  let icons = [];
  function bubble(x, y, emoji, r, ring) {
    g.beginPath(); g.arc(x, y + 2, r, 0, 7); g.fillStyle = 'rgba(0,0,0,.25)'; g.fill();
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = ring || '#7fb8d8'; g.stroke();
    g.font = `${Math.round(r * 1.15)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, x, y + 1);
  }
  function text(t, x, y, size, fill = '#fff', stroke = '#3a2a16') {
    g.font = `900 ${size}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = Math.max(3, size / 4); g.strokeStyle = stroke; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y);
  }
  // ---------- Câu chào riêng khi bước vào từng khu (thay câu "Chào mừng đến Trường Rubik" lặp lại) ----------
  const GREET = {
    A: '🏫 <b>Trường Rubik</b> — chào bạn! Bước vào cửa có chấm cam để chơi mini game học tập.',
    B: '🌲 <b>Đồi thông & Phố Đà Lạt</b> — gió thông reo mát rượi. Gợi ý: trên đồi phía Bắc có cái giếng cổ biết "trả lời".',
    C: '📚 <b>Thư viện & Phố mua sắm</b> — đọc sách, mua đồ. Gợi ý: trên đồi gần Thư viện có trò xếp đĩa mang tên thủ đô.',
    D: '🏅 <b>Thể thao & Rubik Kart</b> — vận động cho khoẻ! Gợi ý: đỉnh đồi phía sau có hòn đá in hình xoắn ốc.',
    E: '🛶 <b>Làng nổi trên biển</b> — nhà sàn trên mặt nước. Nhớ đi trên cầu gỗ cẩn thận nhé!',
    K: '✈️ <b>Sân bay Cánh Diều</b> — bấm Lái máy bay, thử bay xuyên 3 vòng mây trên trời.',
    F: '🦒 <b>Công viên Safari</b> — lại gần con vật để ghi vào 📗 Sổ sinh vật.',
    G: '🌸 <b>Học viện Hoa Phượng</b> — Gợi ý: bên đường vào có tấm bia đá khắc chữ cổ.',
    H: '🏖️ <b>Resort Biển Xanh</b> — tắm biển, lặn ngắm san hô. Kiên nhẫn ngắm biển, biết đâu cá voi nhảy!',
    I: '⛩️ <b>Rừng & Đền Tri Thức</b> — nói khẽ thôi nhé. Gợi ý: trong rừng có cây đa nghìn năm tuổi.',
  };
  const ZONES = [...BLOCKS, ...EXTRA].filter(z => z.r && GREET[z.id]);
  let zoneT = 0;
  function scanZone(dt) { // 2 lần/giây; ra khỏi khu phải cách mép 8 m mới tính là rời (khỏi chào lại khi đi dọc mép)
    if ((zoneT -= dt) > 0) return; zoneT = 0.5; const p = ctx.player.pos, cur = ZONES.find(z => z.id === ctx.zoneId);
    const inZ = (z, m) => p.x >= z.r[0] - m && p.x <= z.r[2] + m && p.z >= z.r[1] - m && p.z <= z.r[3] + m;
    if (cur && inZ(cur, 8)) return; const z = ZONES.find(q => inZ(q, 0)); ctx.zoneId = z ? z.id : null;
    if (!z || !ctx.school || !ctx.school.ready || ctx.zoneGreeted === z.id || p.y > ctx.terrain.heightAt(p.x, p.z) + 21) return;   // đang bay: aircraft.js tự báo tên khu
    ctx.zoneGreeted = z.id; ctx.toast && ctx.toast(GREET[z.id], 5500);
  }
  // ---------- Minimap HUD + la bàn mặc định (0 cấp phát/khung, < 0,3 ms/khung) ----------
  const MINI_POI_MAX = 5;
  const nearPois = Array.from({ length: MINI_POI_MAX }, () => ({ x: 0, z: 0, d: 1e9, col: '#ffb84d' }));
  let nearPoiN = 0, poiT = 0, poiLastX = 1e9, poiLastZ = 1e9;
  let miniW = 89, miniDpr = 1;
  const syncMiniSize = () => {
    const mob = matchMedia('(max-width:700px) and (orientation:portrait),(max-height:500px) and (orientation:landscape),(pointer:coarse)').matches;
    miniW = mob ? 68 : 89;
    miniDpr = Math.min(devicePixelRatio || 1, 2);
    const pw = Math.round(miniW * miniDpr);
    if (miniCv.width !== pw || miniCv.height !== pw) { miniCv.width = pw; miniCv.height = pw; }
    lastMini.w = 0;
  };
  const lastMini = { x: 1e9, z: 1e9, yaw: 1e9, rot: 1e9, tx: 1e9, tz: 1e9, gen: -1, outRow: -1, w: 0, poiH: -1 };
  syncMiniSize();
  addEventListener('resize', syncMiniSize);

  function scanNearPois(px, pz) {
    nearPoiN = 0;
    const wm = ctx.waymarks && ctx.waymarks.places;
    const addPoi = (x, z, col) => {
      if (ctx.destiny && ctx.destiny.mapHide(x, z, 1)) return;
      const dx = x - px, dz = z - pz, d2 = dx * dx + dz * dz;
      if (d2 > 233 * 233 || d2 < 9) return;
      if (nearPoiN < MINI_POI_MAX) {
        const s = nearPois[nearPoiN++]; s.x = x; s.z = z; s.d = d2; s.col = col;
      } else {
        let wi = 0; for (let i = 1; i < MINI_POI_MAX; i++) if (nearPois[i].d > nearPois[wi].d) wi = i;
        if (d2 < nearPois[wi].d) { const s = nearPois[wi]; s.x = x; s.z = z; s.d = d2; s.col = col; }
      }
    };
    if (wm) for (const v of wm.values()) addPoi(v.x, v.z, v.id && v.id.startsWith('reg-') ? '#7ee0ff' : '#ffb84d');
    for (let i = 0; i < TEMPLES.length; i++) addPoi(TEMPLES[i].x, TEMPLES[i].z, '#ff9de2');
  }

  function drawCrop(src, x0, z0, ppm, px, pz, worldR, half, mZoom) {
    const sw = src.width, sh = src.height;
    const cx = (px - x0) * ppm, cz = (pz - z0) * ppm, hr = worldR * ppm;
    const sx0 = Math.max(0, Math.floor(cx - hr)), sz0 = Math.max(0, Math.floor(cz - hr));
    const sx1 = Math.min(sw, Math.ceil(cx + hr)), sz1 = Math.min(sh, Math.ceil(cz + hr));
    const cw = sx1 - sx0, ch = sz1 - sz0;
    if (cw <= 0 || ch <= 0) return;
    const dx = ((x0 + sx0 / ppm) - px) * mZoom, dy = ((z0 + sz0 / ppm) - pz) * mZoom;
    mg.drawImage(src, sx0, sz0, cw, ch, dx, dy, (cw / ppm) * mZoom, (ch / ppm) * mZoom);
  }

  function updateMinimap(dt) {
    const hideMini = !!(open || ctx.photoMode || (ctx.loading && ctx.loading.veil) || (ctx.opening && ctx.opening.active) || (ctx.intro && ctx.intro.open));
    if (miniBox.hidden !== hideMini) miniBox.hidden = hideMini;
    if (hideMini || miniHidden) return;
    const cl = document.body.classList;
    if (cl.contains('rs-modal') || cl.contains('mg-on') || cl.contains('st-cut')) return;
    const p = ctx.player && ctx.player.pos; if (!p) return;
    if (ctx.warmed && ctx.school && ctx.school.ready && !baseIdleQueued && (needsBase() || outRow < outer.height)) {
      baseIdleQueued = true; ctx.idle ? ctx.idle(pumpBg) : pumpBg();
    }
    if ((poiT -= dt) <= 0 || Math.abs(p.x - poiLastX) > 8 || Math.abs(p.z - poiLastZ) > 8) {
      poiT = 0.618; poiLastX = p.x; poiLastZ = p.z; scanNearPois(p.x, p.z);
    }
    const yaw = ctx.player.cam ? ctx.player.cam.yaw : 0, rot = ctx.player.rot || 0;
    const tgt = ctx._navTarget || (ctx.storyNav && ctx.storyNav.tgt) || (ctx.goals && ctx.goals.next && ctx.goals.next.tgt) || null;
    const tx = tgt ? tgt[0] : 1e9, tz = tgt ? tgt[1] : 1e9;
    let poiH = nearPoiN;
    for (let i = 0; i < nearPoiN; i++) poiH = (poiH * 31 + Math.round(nearPois[i].x) + Math.round(nearPois[i].z) * 7) | 0;
    if (lastMini.w === miniW && Math.abs(p.x - lastMini.x) < 0.35 && Math.abs(p.z - lastMini.z) < 0.35 &&
        Math.abs(yaw - lastMini.yaw) < 0.015 && Math.abs(rot - lastMini.rot) < 0.02 &&
        tx === lastMini.tx && tz === lastMini.tz && baseGen === lastMini.gen &&
        poiH === lastMini.poiH &&
        (outRow === lastMini.outRow || (outRow < outer.height && outRow - lastMini.outRow < 52))) return;
    lastMini.x = p.x; lastMini.z = p.z; lastMini.yaw = yaw; lastMini.rot = rot;
    lastMini.tx = tx; lastMini.tz = tz; lastMini.gen = baseGen; lastMini.outRow = outRow; lastMini.w = miniW; lastMini.poiH = poiH;

    const S = miniW, half = S * 0.5, ringW = S > 75 ? 11 : 9, mapR = half - ringW, mZoom = S > 75 ? 0.38 : 0.32;
    const worldR = (mapR / mZoom) * 1.45, cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    mg.setTransform(miniDpr, 0, 0, miniDpr, 0, 0);
    mg.clearRect(0, 0, S, S);

    // vành la bàn nền tối trong suốt (đồng bộ #hudBar)
    mg.beginPath(); mg.arc(half, half, half - 0.8, 0, Math.PI * 2);
    mg.fillStyle = 'rgba(20,15,34,0.82)'; mg.fill();
    mg.lineWidth = 1.4; mg.strokeStyle = 'rgba(255,210,63,0.55)'; mg.stroke();

    // phần bản đồ tròn bên trong xoay theo camera (trên = hướng nhìn)
    mg.save();
    mg.beginPath(); mg.arc(half, half, mapR, 0, Math.PI * 2); mg.clip();
    mg.fillStyle = '#3aa3a9'; mg.fillRect(half - mapR, half - mapR, mapR * 2, mapR * 2);
    mg.translate(half, half);
    mg.rotate(yaw);
    mg.imageSmoothingEnabled = true;
    // Nền base đục hoàn toàn; chỉ cần nền ngoài khi vùng lấy mẫu vượt mép base.
    const baseCovers = baseDone && p.x - worldR >= B.x0 && p.x + worldR <= B.x1 &&
      p.z - worldR >= B.z0 && p.z + worldR <= B.z1;
    if (!baseCovers && outRow > 0) drawCrop(outer, OB.x0, OB.z0, OPPM, p.x, p.z, worldR, half, mZoom);
    if (baseDone) drawCrop(base, B.x0, B.z0, PPM, p.x, p.z, worldR, half, mZoom);
    const maxR2 = (mapR - 2.5) * (mapR - 2.5);
    for (let i = 0; i < nearPoiN; i++) {
      const q = nearPois[i], mx = (q.x - p.x) * mZoom, mz = (q.z - p.z) * mZoom;
      if (mx * mx + mz * mz > maxR2) continue;
      mg.beginPath(); mg.arc(mx, mz, 2.5, 0, Math.PI * 2);
      mg.fillStyle = q.col; mg.fill();
      mg.lineWidth = 1; mg.strokeStyle = '#140f22'; mg.stroke();
    }
    mg.restore();

    // viền trong bản đồ + nón góc nhìn camera phía trên
    mg.beginPath(); mg.arc(half, half, mapR, 0, Math.PI * 2);
    mg.lineWidth = 1.1; mg.strokeStyle = 'rgba(255,243,214,0.5)'; mg.stroke();
    mg.beginPath(); mg.moveTo(half, half);
    mg.arc(half, half, mapR * 0.56, -Math.PI * 0.5 - 0.42, -Math.PI * 0.5 + 0.42);
    mg.closePath(); mg.fillStyle = 'rgba(255,248,224,0.2)'; mg.fill();

    // chấm đích nhiệm vụ / mục tiêu gần nhất (ghim vào mép nếu ở xa)
    if (tx < 1e8 && tz < 1e8) {
      const dx = tx - p.x, dz = tz - p.z;
      let mx = (dx * cosY - dz * sinY) * mZoom, my = (dx * sinY + dz * cosY) * mZoom;
      const md = Math.hypot(mx, my), edgeR = mapR - 2.5;
      if (md > edgeR && md > 0) { mx = mx / md * edgeR; my = my / md * edgeR; }
      const qx = half + mx, qy = half + my;
      mg.beginPath(); mg.arc(qx, qy, S > 75 ? 4.4 : 3.8, 0, Math.PI * 2);
      mg.fillStyle = '#ffd23f'; mg.fill();
      mg.lineWidth = 1.4; mg.strokeStyle = '#3a2200'; mg.stroke();
      mg.beginPath(); mg.arc(qx, qy, 1.3, 0, Math.PI * 2);
      mg.fillStyle = '#fffbe6'; mg.fill();
    }

    // mũi tên người chơi ở tâm
    mg.save(); mg.translate(half, half); mg.rotate(yaw + Math.PI - rot);
    const ar = S > 75 ? 5.5 : 4.5;
    mg.beginPath(); mg.moveTo(0, -ar); mg.lineTo(ar * 0.72, ar * 0.78); mg.lineTo(0, ar * 0.32); mg.lineTo(-ar * 0.72, ar * 0.78); mg.closePath();
    mg.fillStyle = '#ff5a3c'; mg.fill(); mg.lineWidth = 1.4; mg.strokeStyle = '#fff'; mg.stroke();
    mg.restore();

    // vành la bàn B-Đ-N-T quanh minimap
    const ringR = half - ringW * 0.52, fs = S > 75 ? 9 : 8;
    mg.font = `900 ${fs}px system-ui`; mg.textAlign = 'center'; mg.textBaseline = 'middle';
    const nx = half + sinY * ringR, ny = half - cosY * ringR;
    mg.beginPath(); mg.arc(nx, ny, S > 75 ? 5.6 : 4.8, 0, Math.PI * 2);
    mg.fillStyle = '#e04836'; mg.fill();
    mg.fillStyle = '#fff'; mg.fillText('B', nx, ny + 0.5);
    mg.fillStyle = '#f5e4bc';
    mg.fillText('Đ', half + cosY * ringR, half + sinY * ringR + 0.5);
    mg.fillText('N', half - sinY * ringR, half + cosY * ringR + 0.5);
    mg.fillText('T', half - cosY * ringR, half - sinY * ringR + 0.5);
  }

  let lastT = performance.now();
  function update() {
    const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    scanDex(dt); scanZone(dt);
    updateMinimap(dt);
    if (!open) return;
    const dpr = Math.min(devicePixelRatio, 2), w = W(), h = H();
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#3aa3a9'; g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = zoom < PPM * 2;
    if (outRow < outer.height) buildOuter(21);
    g.drawImage(outer, sx(OB.x0), sy(OB.z0), (OB.x1 - OB.x0) * zoom, (OB.z1 - OB.z0) * zoom);
    g.drawImage(base, sx(B.x0), sy(B.z0), (B.x1 - B.x0) * zoom, (B.z1 - B.z0) * zoom);
    const p = ctx.player.pos, inView = (x, z, m = 30) => { const X = sx(x), Y = sy(z); return X > -m && X < w + m && Y > -m && Y < h + m; };
    const near = (x, z) => !opts.near || Math.hypot(x - p.x, z - p.z) < NEAR;
    if (opts.near) { g.beginPath(); g.arc(sx(p.x), sy(p.z), NEAR * zoom, 0, 7); g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = 'rgba(255,243,214,.9)'; g.stroke(); g.setLineDash([]); }
    icons = []; const taken = [];
    for (const el of root.querySelectorAll('.bar button, .x, .zoom, .hint')) { const r = el.getBoundingClientRect(), o = cv.getBoundingClientRect(); if (r.width) taken.push([r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, r.width / 2 + 3, r.height / 2 + 3]); }
    taken.push([58, h - 110, 52, 52]);   // la bàn
    const topSafe = Math.max(30, ...taken.filter(q => q[1] < h / 3).map(q => q[1] + q[3]));
    const free = (x, y, r, rh = r) => { for (const q of taken) if (Math.abs(q[0] - x) < q[2] + r && Math.abs(q[1] - y) < q[3] + rh) return false; taken.push([x, y, r, rh]); return true; }; // chống chồng chữ/biểu tượng
    for (const f of ctx.mapLayers || []) f({ g, sx, sy, zoom, text, bubble, icons, free });   // lớp thêm: vùng ngoài khơi (regions/index.js)
    // địa danh
    if (opts.places) for (const L of placeList) {
      if (!inView(L.x, L.z, 200) || !near(L.x, L.z)) continue; const X = sx(L.x), Y = sy(L.z);
      if (L.big) { const fs = Math.round(Math.max(13, Math.min(26, zoom * 9))); g.font = `900 ${fs}px system-ui`; const hw = g.measureText(L.n).width / 2 + 4, Y0 = Math.max(Y, topSafe + fs);   // tên khu sát mép trên → hạ xuống dưới hàng nút
        for (const k of [0, -1.6, 1.6, -3.2, 3.2, 4.8, 6.4]) { const yy = Y0 + k * fs; if (free(X, yy, hw, fs * 0.7)) { text(L.n, X, yy, fs, '#fff3d6'); break; } } if (L.ic) { bubble(X, Y, L.ic, 15, '#e0a030'); icons.push({ x: X, y: Y, t: L.n }); } continue; }
      if (L.door) { if (zoom < 5) continue; g.beginPath(); g.arc(X, Y, 4, 0, 7); g.fillStyle = '#f0a23a'; g.fill(); if (zoom > 8) { g.font = '900 11px system-ui'; if (free(X, Y - 12, g.measureText(L.n).width / 2 + 3, 8)) text(L.n, X, Y - 12, 11); } icons.push({ x: X, y: Y, t: '🚪 ' + L.n }); continue; }
      if (L.ic) { if (!free(X, Y, 15) && L.spot) continue; bubble(X, Y, L.ic, 14, L.spot ? '#c77dd8' : '#e0a030'); icons.push({ x: X, y: Y, t: L.n }); if (zoom > 1.6) { g.font = '900 13px system-ui'; const hw = g.measureText(L.n).width / 2 + 3; for (const yy of [Y + 24, Y - 24]) if (free(X, yy, hw, 9)) { text(L.n, X, yy, 13); break; } } continue; }
      const ext = (L.ext || 10) * zoom; if (ext < 34) continue;
      const fs = Math.max(11, Math.min(18, ext / 6)), T = L.n.toUpperCase(); g.font = `900 ${fs}px system-ui`; if (free(X, Y, g.measureText(T).width / 2 + 4, fs * 0.7)) text(T, X, Y, fs);
    }
    // con vật
    if (opts.animals && ctx.animals) for (const A of ctx.animals.list.concat(ctx.animals.flocks || [])) {
      const q = A.root.position; if (!inView(q.x, q.z) || !near(q.x, q.z)) continue; const X = sx(q.x), Y = sy(q.z);
      if (!free(X, Y, 12)) continue; bubble(X, Y, ANIMAL_ICON[A.S.id] || '🐾', 13); icons.push({ x: X, y: Y, t: `${ANIMAL_ICON[A.S.id] || ''} ${A.S.name}: ${A.S.fact}` });
    }
    // mọi người (trường Rubik)
    const RS = ctx.school && ctx.school.RS;
    if (opts.people && RS && zoom > 1.5) {
      const list = []; for (const a of RS.agents) if (a.visible && !a.inSub) list.push(a); for (const n of RS.npcs) if (RS.npcShown(n)) list.push(n);
      for (const a of list) {
        const [x, z] = to3(a.x, a.y); if (a.y < Y_MIN || a.y > Y_MAX || !inView(x, z) || !near(x, z)) continue; const X = sx(x), Y = sy(z);
        const teacher = !a.kind && a.student === false, ic = a.kind ? NPC_ICON[a.kind] || '🧍' : teacher ? (a.long ? '👩‍🏫' : '👨‍🏫') : '🧒';
        if (!free(X, Y, 10)) continue; bubble(X, Y, ic, 11, teacher ? '#ffd23f' : a.kind ? '#9ad26e' : '#ff8a8a');
        icons.push({ x: X, y: Y, t: a.kind ? NPC_NAME[a.kind] || 'Người dân' : teacher ? `${a.name} · ${String(a.role || '').split(',')[0]}` : `${a.name} (học sinh)` });
      }
    }
    // bí mật đã tìm: dấu ✔ xanh (khối Rubik, vòng mây… cũng hiện khi đã lấy)
    if (opts.eggs && ctx.eggs && ctx.eggs.spots) for (const q of ctx.eggs.spots()) {
      if (!q.done || !inView(q.x, q.z) || !near(q.x, q.z)) continue; const X = sx(q.x) + (q.hide ? 0 : 12), Y = sy(q.z) - (q.hide ? 0 : 12);
      if (q.hide) { bubble(X, Y, q.ic, 11, '#3bb54a'); icons.push({ x: X, y: Y, t: '✔ ' + q.n }); }
      g.beginPath(); g.arc(X + (q.hide ? 9 : 0), Y - (q.hide ? 9 : 0), 8, 0, 7); g.fillStyle = '#3bb54a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
      g.font = '900 11px system-ui'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✔', X + (q.hide ? 9 : 0), Y - (q.hide ? 9 : 0) + 1);
    }
    // bạn: mũi tên theo hướng đi
    { const X = sx(p.x), Y = sy(p.z), r = ctx.player.rot; g.save(); g.translate(X, Y); g.rotate(Math.PI - r);
      g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 11); g.lineTo(0, 5); g.lineTo(-11, 11); g.closePath(); g.fillStyle = '#ff5a3c'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore(); text('BẠN', X, Y + 22, 12, '#ffe08a'); }
    frame(w, h);
    if (tip) { // ô tên khi bấm vào biểu tượng
      g.font = '700 14px system-ui'; const lines = wrap(tip.t, Math.min(300, w - 40)), bw = Math.max(...lines.map(l => g.measureText(l).width)) + 24, bh = lines.length * 19 + 14;
      const bx = Math.max(10, Math.min(w - bw - 10, tip.x - bw / 2)), by = Math.max(60, tip.y - bh - 22);
      g.fillStyle = '#fff3d6'; g.strokeStyle = '#7a5a2e'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(bx, by, bw, bh, 12); g.fill(); g.stroke();
      g.fillStyle = '#4a3218'; g.textAlign = 'left'; g.textBaseline = 'top'; lines.forEach((l, i) => g.fillText(l, bx + 12, by + 8 + i * 19));
    }
  }
  function wrap(t, maxW) { const out = []; let cur = ''; for (const wd of t.split(' ')) { const s = cur ? cur + ' ' + wd : wd; if (g.measureText(s).width > maxW && cur) { out.push(cur); cur = wd; } else cur = s; } if (cur) out.push(cur); return out; }
  function pick(x, y) { let best = null, bd = 22; for (const q of icons) { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } } tip = best; best && ctx.sfx && ctx.sfx('ui'); }
  // khung giấy viền nét đứt + la bàn
  function frame(w, h) {
    const m = 10; g.lineWidth = 14; g.strokeStyle = '#f3dfa6'; g.strokeRect(m - 3, m - 3, w - 2 * m + 6, h - 2 * m + 6);
    g.lineWidth = 4; g.setLineDash([18, 12]); g.strokeStyle = '#fff8e0'; g.strokeRect(m + 10, m + 10, w - 2 * m - 20, h - 2 * m - 20); g.setLineDash([]);
    const X = 58, Y = h - 110; g.save(); g.translate(X, Y);
    g.fillStyle = 'rgba(255,248,224,.85)'; g.strokeStyle = '#7a5a2e'; g.lineWidth = 2;
    for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -30); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); g.fill(); g.stroke(); }
    g.restore(); text('B', X, Y - 40, 13, '#fff3d6'); text('Đ', X + 40, Y, 12); text('N', X, Y + 40, 12); text('T', X - 40, Y, 12);
  }

  return { update, toggle, get open() { return open; }, get baseReady() { return baseDone && !baseDirty && baseTown; }, redraw() { if (!base.width) baseDone = false; else baseDirty = true; baseSt = null; baseTown = false; lastMini.w = 0; } };
}
