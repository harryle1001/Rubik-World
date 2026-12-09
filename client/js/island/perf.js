// perf.js — Quản lý hiệu năng chung (không sửa file của khu khác):
//  · Viền toon (outline) trước đây luôn vẽ (frustumCulled = false) → bật lại cắt theo khung hình; viền ở xa > 34 m
//    mỏng dưới 1 điểm ảnh (dày 2,2 cm) nên ẩn hẳn (cả viền vỏ ngược tự làm của từng khu không gắn cờ: nhận theo lưới trùng vật cha).
//  · Vật nhỏ ở xa: ẩn khi khoảng cách tới camera > max(34, 89·bán kính) (Fibonacci) — vật cỡ 1 m mất ở ~89 m, còn ~13 px.
//    InstancedMesh từ scatterModel mang userData.itemR (bán kính 1 vật) → cả ô 55 m ẩn khi điểm gần nhất của ô đủ xa.
//  · Người/thú có xương (SkinnedMesh, trước luôn vẽ): cắt theo khung hình bằng hình cầu bao nới rộng φ lần.
//  · Vật < 1 m không đổ bóng (bóng đổ của vật nhỏ gần như không thấy, nhưng tốn 1 draw call ở pass bóng);
//    điện thoại: bán kính < 1/φ ≈ 0,62 m (cả InstancedMesh không ghi itemR: lấy cỡ 1 vật từ hình cầu bao lưới × tỉ lệ instance đầu).
//  · Bay/khinh khí cầu cao (camera cách mặt đất/biển > 21 m, Fibonacci): vật nhỏ ẩn sớm hơn 1/φ lần; điện thoại: sương kéo gần
//    dần còn 1/√φ (296 → 233 m; cây xa, công trình xa tự ẩn theo sương) — từ trên cao thấy nhiều cảnh hơn hẳn, xa hơn chỉ là vệt mờ trong sương.
// Ẩn bằng layers (không đụng .visible mà file khác đang điều khiển). Quét cảnh tìm vật mới mỗi 3 s (chỉ gom, rẻ; lần đầu sau 1,5 s đăng ký hết ngay);
// xét khoảng cách XOAY VÒNG: mỗi khung 1 phần danh sách (60 FPS: 1/12) → mỗi vật ~0,2 s xét 1 lần, không dồn cả danh sách vào 1 khung (hết giật định kỳ).
//  · Đóng băng ma trận vật đứng yên: ~3 300 Object3D, mỗi khung three tính lại matrix + matrixWorld cho TẤT CẢ (≈ 6 ms/khung khi CPU
//    chậm 4×). Vật không đổi vị trí/góc/tỉ lệ qua 2 lần quét (≥ 2 s) → matrixAutoUpdate = false; mỗi khung so 10 số với ảnh chụp (mỗi khung 1 nửa danh sách),
//    lệch → bật lại (trễ ≤ 1 khung) (file khác vẫn đặt position/rotation như cũ, không cần biết gì về việc này).
import * as THREE from 'three';
import { PHI } from './layout.js';
import { CFG } from './config.js';
import { instancedTwin } from './style.js';
import { canSplit, split, check as splitCheck } from './split.js';
import { splitCells } from './decor.js';
import { shrinkCanvas } from './gltf-tex.js';
import { updateGlass } from './standard.js';

const HIGH = 21, FOG_HIGH = 1 / Math.sqrt(PHI);   // độ cao coi là "trên cao" (m) · hệ số sương khi bay cao (điện thoại)
const FAR_K = CFG.isMobile ? 32 : 48, FAR_MIN = CFG.isMobile ? 16 : 21, OUTLINE_D = CFG.isMobile ? 6 : 9, SMALL_R = 1.6;
const SKIN_D = CFG.isMobile ? 13 : 16, DETAIL_D = CFG.isMobile ? 10 : 16, DET_TIGHT = CFG.isMobile ? 8 : 12, FAR_SCENE = CFG.isMobile ? 60 : 72;
const NOSHADOW_R = CFG.isMobile ? 1 / PHI : 0.5;                  // vật nhỏ hơn: không đổ bóng
const NOSHADOW_RE = /stall|banner|flag|garland|clutter|decor|lantern|flower|planter|pot|crate|barrel|bottle|table|food|apple|moss|vine|potion|chalkboard|sign|tuft|fern|bush|grass|foliage|track-st|tent|ladder|tractor|dragon|bench|chair|fence|lamp|post|board|rubik|sticker|curb|step|rock|pebble|mushroom|shrub|noel-kit|noel-yard|detail|exedra|torch|wear-|door-leaf/i;
const DETAIL_RE = /(^|-)detail|foliage|tuft|beach_grass|rock_shore|grass-soft|noel-/i;
const KEEP_FAR_RE = /^(sky|ocean|sea|sun|moon|cloud|star|rainbow|horizon|academy-far)|hlod/i;
const ALLEY_OCC_RE = /^(academy-cloister|kit-qn_dragon|court-|acad-castle-detail|acad-castle-plus|academy-pitch|academy-wonders|academy-facade|academy-exterior|academy-classes|academy-pier|academy-wand-shop|academy-spell-props|academy-creatures|academy-interior-doors|academy-pho-life|academy-forest|acad-forest-detail|academy-broom|academy-build|academy-commons|academy-content|academy-grand-hall|academy-houses|academy-life|academy-north|academy-paintings|academy-practice|academy-seats|academy-sky-garden|academy-stairs|academy-tree|academy-trials|academy-guide|academy-interior|academy-atmos|train-|track-st|ferry|village-|acad-village|kit-kk_torch_mounted|kit-ld_statue_horse|kit-plant_hedge)/i;
const SKIN_NOSH_RE = /face|hair|eye|brow|lash|mouth|teeth|tongue|glass|hat|cap|ribbon|scarf|tie|collar|shoe|boot|sock|glove|bag|ear|tail|wing|robe|cape|cloak|cat|owl|wear-|trim/i;
const _m = new THREE.Matrix4(), _sc = new THREE.Vector3();
const _s = new THREE.Sphere(), _v = new THREE.Vector3();
const DEPTH = new Map(), NOSPLIT = /[?&]nosplit/.test(location.search);   // ?nosplit: so sánh khi đo
// SkinnedMesh: three tính hình cầu bao lần đầu vẽ bằng biến đổi xương TỪNG ĐỈNH (VRM ~20k đỉnh: ~100 ms CPU 4×/người → khựng khi khu đông
//   người/thú xuất hiện). Dùng hình cầu của lưới ở tư thế gốc × φ (tay chân vung) — đủ cho cắt khung hình/tia chọn.
THREE.SkinnedMesh.prototype.computeBoundingSphere = function () {
  const g = this.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
  (this.boundingSphere ||= new THREE.Sphere()).copy(g.boundingSphere); this.boundingSphere.radius *= PHI; return this.boundingSphere;
};

export function createPerf(ctx) {
  const { scene, camera } = ctx, list = [], ins = [], pts = [], occList = [], npcAlley = [];
  let inAlleyCam = false, prevAlleyCam = false;
  const lockNoShadow = o => {
    o.castShadow = false; o.userData.noShadow = true; o.userData._origSh = false;
    if (!o.userData._lockSh) { o.userData._lockSh = 1; Object.defineProperty(o, 'castShadow', { configurable: true, get: () => false, set() {} }); }
  };
  // mục giữ theo vật (WeakMap): vật rời cảnh → bỏ khỏi danh sách (không giữ cả khu đã dỡ trong bộ nhớ); gắn lại → lần quét sau đưa vào lại
  const back = new WeakMap(), keep = (arr, e) => { let a = back.get(e.o); if (!a) back.set(e.o, a = []); a.push([arr, e]); arr.push(e); };
  const isWestPt = (x, z) => x < -695.5 && z > -1100 && z < -650;
  function register(o) {
    const ud = o.userData; if (ud._pf) return; ud._pf = 1;
    const names = []; let isPlayer = false;
    for (let cur = o; cur && cur !== scene; cur = cur.parent) {
      if (cur.name) names.push(cur.name);
      if (ctx.player && cur === ctx.player.model) isPlayer = true;
    }
    const fullName = names[0] || '', anyName = names.join(' ');
    const hasName = re => names.some(nm => re.test(nm));
    let occAlley = hasName(ALLEY_OCC_RE);
    const castleMain = /^academy(-castle)?$/i.test(fullName) || (names.length > 1 && /^academy(-castle)?$/i.test(names[names.length - 1]) && !occAlley);
    if (!occAlley && !isPlayer && !castleMain && !hasName(/^(alley|pho2|ocean|sky|sun|moon|cloud|star|horizon|academy-far|ground)/i)) {
      if (o.isSprite) {
        o.getWorldPosition(_v);
        if (isWestPt(_v.x, _v.z)) occAlley = true;
      } else if (o.isMesh && o.geometry) {
        const gg = o.geometry; if (!gg.boundingSphere) gg.computeBoundingSphere();
        _s.copy(gg.boundingSphere).applyMatrix4(o.matrixWorld);
        if (isWestPt(_s.center.x, _s.center.z) && _s.radius < 250) occAlley = true;
      }
    }
    if (o.isSprite) {
      const se = { o, kind: 'sprite', occAlley, global: /player|sky|sun|moon|star|ui/i.test(anyName) };
      keep(list, se);
      if (occAlley) { keep(occList, se); if (inAlleyCam) hide(o, true); }
      return;
    }
    if (o.isPoints && o.geometry && o.geometry.attributes.position) {
      const pe = { o, ver: -1, h: false, occAlley, global: /rain|snow|weather|star/i.test(anyName), cx: 0, cy: 0, cz: 0, cr: -1 };
      keep(pts, pe);
      if (occAlley && inAlleyCam) { pe.h = true; hide(o, true); }
      return;
    }
    if (!(o.isMesh)) return;
    const g = o.geometry; if (!g || !g.attributes.position) return;
    if (ud.shadowOnly) { const shE = { o, kind: 'shonly', occAlley }; keep(list, shE); if (occAlley) { keep(occList, shE); if (inAlleyCam) hide(o, true); } return; }
    if (/detail.*outline|outline.*detail/i.test(anyName)) {
      if (CFG.isMobile) { hide(o, true); return; }
      o.frustumCulled = true; lockNoShadow(o);
      const oe = { o, kind: 'outline', occAlley }; keep(list, oe);
      if (occAlley) { keep(occList, oe); if (inAlleyCam) hide(o, true); }
      return;
    }
    if (CFG.isMobile && o.material) for (const m of [].concat(o.material)) if (m.map && m.map.isCanvasTexture) { shrinkCanvas(m.map); const t = m.map; if (ctx.idle) ctx.idle(() => ctx.upload(t)); }   // biển chữ canvas lớn: ½ trên điện thoại (gltf-tex.js)
    if (o.isInstancedMesh && !Array.isArray(o.material)) o.material = instancedTwin(o.material);   // vật liệu dùng chung với Mesh thường → bản riêng (style.js)
    // pass bóng đổ: three dùng 1 vật liệu chiều sâu cho mọi vật → đổi chương trình mỗi lần xen kẽ lưới thường/instanced/có xương; mỗi kiểu 1 bản riêng
    //   (bỏ qua vật liệu cắt alpha / displacement: three cần bản chiều sâu riêng theo từng vật liệu để giữ hình lá, hoa…)
    const mt = o.material;
    if ((o.isInstancedMesh || o.isSkinnedMesh) && !o.customDepthMaterial && mt && !Array.isArray(mt) && !(mt.alphaTest > 0) && !mt.alphaMap && !mt.displacementMap) {
      const k = (o.isSkinnedMesh ? 's' : o.instanceColor ? 'c' : 'i') + (mt.map ? 'm' : '');
      o.customDepthMaterial = DEPTH.get(k) || DEPTH.set(k, new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })).get(k);   // giống vật liệu mặc định của WebGLShadowMap
    }
    if (castleMain) ud._alleyNoSh = 1;
    if (o.isSkinnedMesh) {
      if (!o.frustumCulled) {   // hình cầu bao theo tư thế hiện tại, nới rộng φ lần (tay chân vung, chạy nhảy); tính 1 lần cho mỗi lưới dùng chung
        try { o.computeBoundingSphere();   // tư thế gốc × φ (vá ở trên; trước: biến đổi xương từng đỉnh ~650 ms CPU 4× khi nạp VRM → khựng)
          o.frustumCulled = true; } catch (e) { return; }
      }
      const isLife = hasName(/^alley-life$/i);
      if (SKIN_NOSH_RE.test(anyName) || (!isPlayer && (CFG.isMobile || isLife || /bodybaked_[1-9]|facebaked/i.test(fullName)))) lockNoShadow(o);
      ud._origSh = o.castShadow; ud._isPl = isPlayer; ud._isLife = isLife;
      const se = { o, kind: ud.outline ? 'outline' : 'skin', occAlley };
      keep(list, se);
      if (!isPlayer) npcAlley.push(se);
      if (occAlley) { keep(occList, se); if (inAlleyCam) hide(o, true); }
      return;
    }
    if (ud.outline) { o.frustumCulled = true; lockNoShadow(o); if (o.parent && o.parent.geometry && o.parent.geometry.boundingSphere && o.parent.geometry.boundingSphere.radius > OUTLINE_D) { hide(o, true); return; } const oe = { o, kind: 'outline', occAlley }; keep(list, oe); if (occAlley) { keep(occList, oe); if (inAlleyCam) hide(o, true); } return; }
    // viền "vỏ ngược" tự làm ở file khu (zone-school, cổng…: MeshBasic mặt sau, dày cố định 2,2 cm, cùng lưới với vật cha) không gắn cờ outline
    //   → ở xa mỏng dưới 1 điểm ảnh, nhấp nháy "rằn rằn" theo mép mái/tường: coi như viền thường (ẩn > 34 m)
    if (o.parent && o.parent.isMesh && o.geometry === o.parent.geometry && mt && mt.isMeshBasicMaterial && mt.side === THREE.BackSide && !mt.transparent) {
      ud.outline = true; o.frustumCulled = true; lockNoShadow(o);
      if ((!g.boundingSphere && g.computeBoundingSphere(), g.boundingSphere.radius > OUTLINE_D)) { hide(o, true); return; }
      const oe = { o, kind: 'outline', occAlley }; keep(list, oe); if (occAlley) { keep(occList, oe); if (inAlleyCam) hide(o, true); } return;
    }
    if (o.isInstancedMesh && mt && mt.isMeshBasicMaterial && mt.side === THREE.BackSide && !mt.transparent) {
      ud.outline = true; o.frustumCulled = true; lockNoShadow(o); if (!g.boundingSphere) g.computeBoundingSphere();
      const oe = { o, kind: 'instOutline', ver: -1, n: -1, P: null, r: 0, occAlley }; keep(list, oe); if (occAlley) { keep(occList, oe); if (inAlleyCam) hide(o, true); } return;
    }
    // InstancedMesh đang 0 bản sao (đồ tạm ẩn, hiệu ứng chưa chạy…): three vẫn gọi 1 lần vẽ rỗng mỗi khung (+ pass bóng) → ẩn mỗi khung (update)
    const ie = o.isInstancedMesh ? { o, far: false } : null; if (ie) keep(ins, ie);
    if (!o.frustumCulled) {   // vật cố ý luôn vẽ (bầu trời, nước, hiệu ứng) — giữ nguyên; bộ bản sao di chuyển (chim, thuyền, người LOD…): ẩn khi bản sao gần nhất > 34/65 m
      if (ie && o.count <= 4096) {
        if (ud.noShadow || hasName(NOSHADOW_RE)) lockNoShadow(o);
        ud._origSh = o.castShadow;
        const ent = Object.assign(ie, { kind: 'iset', ver: -1, n: -1, P: null, r: 0, min: CFG.isMobile ? 28 : 48, occAlley });
        keep(list, ent);
        if (occAlley) { keep(occList, ent); if (inAlleyCam) ie.far = true; }
      } else if (occAlley) {
        const ent = ie ? Object.assign(ie, { kind: 'maxd', maxDist: 1e9, occAlley }) : { o, kind: 'maxd', maxDist: 1e9, occAlley };
        keep(list, ent); keep(occList, ent);
        if (inAlleyCam) { if (ie) ie.far = true; else hide(o, true); }
      }
      return;
    }
    if (ud.noShadow || hasName(NOSHADOW_RE)) lockNoShadow(o);
    if (o.isInstancedMesh) {
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (o.castShadow && o.count > 0) {
        o.getMatrixAt(0, _m); _sc.setFromMatrixScale(_m);
        const ir = ud.itemR !== undefined ? ud.itemR : g.boundingSphere.radius * Math.max(_sc.x, _sc.y, _sc.z) * o.matrixWorld.getMaxScaleOnAxis();
        if (ir < NOSHADOW_R) lockNoShadow(o);
      }
      ud._origSh = o.castShadow;
      if (!o.boundingSphere) o.computeBoundingSphere();
      const bigSpread = !o.boundingSphere || o.boundingSphere.radius > 18;
      if (ud.itemR === undefined || bigSpread || ud.itemR >= SMALL_R) {
        if (o.count <= 4096) {
          const isDet = hasName(DETAIL_RE);
          const minD = ud.maxDist > 0 ? ud.maxDist : isDet ? DETAIL_D : (ud.itemR !== undefined && ud.itemR < SMALL_R) ? FAR_MIN : FAR_SCENE;
          const maxCap = ud.maxDist > 0 ? ud.maxDist : isDet ? DETAIL_D : hasName(KEEP_FAR_RE) ? 1e9 : FAR_SCENE;
          const ent = Object.assign(ie, { kind: 'iset', ver: -1, n: -1, P: null, r: 0, min: minD, max: maxCap, occAlley });
          keep(list, ent);
          if (occAlley) { keep(occList, ent); if (inAlleyCam) ie.far = true; }
        }
        return;
      }
      const ent = Object.assign(ie, { kind: 'inst', r: ud.itemR, occAlley });
      keep(list, ent);
      if (occAlley) { keep(occList, ent); if (inAlleyCam) ie.far = true; }
      return;
    }
    if (!g.boundingSphere) g.computeBoundingSphere();
    const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
    if (r < NOSHADOW_R) lockNoShadow(o);
    if (CFG.isMobile && /^(gate-body|school-front)$/i.test(fullName)) lockNoShadow(o);
    ud._origSh = o.castShadow;
    if (/^wear-/i.test(fullName) || hasName(/^wear-/i)) { lockNoShadow(o); ud.maxDist = Math.min(ud.maxDist || 999, CFG.isMobile ? 10 : 14); }
    if (castleMain && !ud._spCastle && o.parent) {
      const triCnt = (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (triCnt > 8000 && r > 35) {
        if (ctx.zoneBusy) { ud._needCastleSp = 1; }
        else {
          const parts = splitCells(o, 55, 35);
          if (parts.length > 1) {
            const p = o.parent; p.remove(o);
            for (const pt of parts) {
              pt.userData.noSplit = true; pt.userData._spCastle = 1; pt.userData._pf = 1; pt.userData._sc = scanId;
              pt.userData._origSh = o.castShadow; pt.userData._alleyNoSh = 1; pt.matrixAutoUpdate = false;
              if (inAlleyCam && o.castShadow) pt.castShadow = false;
              if (!pt.geometry.boundingSphere) pt.geometry.computeBoundingSphere();
              _s.copy(pt.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
              const occW = _s.center.x < -712 && _s.center.z > -1040 && _s.center.z < -700;
              p.add(pt);
              const ent = { o: pt, kind: 'maxd', maxDist: CFG.isMobile ? 144 : 230, occAlley: occW };
              keep(list, ent);
              if (occW) { keep(occList, ent); if (inAlleyCam) hide(pt, true); }
            }
            return;
          }
        }
      }
    }
    if (ud.maxDist > 0) {
      const ent = { o, kind: 'maxd', maxDist: ud.maxDist, occAlley };
      keep(list, ent);
      if (occAlley) { keep(occList, ent); if (inAlleyCam) hide(o, true); }
    } else if (hasName(DETAIL_RE) && !/hlod|alley/i.test(anyName)) {
      o.castShadow = false; ud._origSh = false;
      const triCnt = (g.index ? g.index.count : g.attributes.position.count) / 3;
      const canDetailSplit = CFG.isMobile ? (!ud._spDetail && triCnt > 4000 && r > 16) : (!ud.noSplit && r > 16);
      const dMax = /foliage|tuft|grass-soft|noel-/i.test(anyName) ? DET_TIGHT : DETAIL_D;
      if (canDetailSplit && o.parent) {
        const parts = splitCells(o, CFG.isMobile ? 24 : 28, 16);
        if (parts.length > 1) {
          const p = o.parent; p.remove(o);
          const partMax = /foliage|tuft|grass-soft|noel-/i.test(anyName) ? DET_TIGHT : DETAIL_D;
          for (const pt of parts) {
            pt.userData.noSplit = true; pt.userData._spDetail = 1; pt.userData._pf = 1; pt.userData._sc = scanId;
            pt.castShadow = false; pt.userData._origSh = false; pt.matrixAutoUpdate = false;
            p.add(pt);
            const ent = { o: pt, kind: 'detail', maxDist: partMax, occAlley };
            keep(list, ent);
            if (occAlley) { keep(occList, ent); if (inAlleyCam) hide(pt, true); }
          }
          return;
        }
      }
      const ent = { o, kind: 'detail', maxDist: dMax, occAlley };
      keep(list, ent);
      if (occAlley) { keep(occList, ent); if (inAlleyCam) hide(o, true); }
    } else if (r < SMALL_R && !o.isSprite) {
      const ent = { o, kind: 'small', r, occAlley };
      keep(list, ent);
      if (occAlley) { keep(occList, ent); if (inAlleyCam) hide(o, true); }
    } else if (!hasName(KEEP_FAR_RE) && r < 240) {
      let occWest = occAlley;
      if (!occWest && !/^(alley|pho2|academy-castle)/i.test(fullName) && !/academy-castle/i.test(anyName)) {
        _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
        if (isWestPt(_s.center.x, _s.center.z)) occWest = true;
      }
      const ent = { o, kind: 'maxd', maxDist: r > 45 ? Math.max(FAR_SCENE, CFG.isMobile ? 115 : 160) : (r < 14 ? Math.min(FAR_SCENE, CFG.isMobile ? 42 : 48) : FAR_SCENE), occAlley: occWest };
      keep(list, ent);
      if (occWest) { keep(occList, ent); if (inAlleyCam) hide(o, true); }
    }
  }
  // quét: chỉ gom vật CHƯA đăng ký (rẻ); đăng ký (tính hình cầu bao…) tối đa 1,5 ms/khung → không dồn vài chục ms vào 1 khung
  const pending = [];
  // ---- chia khối gộp lớn thành ô (split.js): chạy dần, ≤ 2 ms/khung (lúc màn che vào game: không giới hạn) ----
  const splitQ = []; let job = null, jobO = null, lastDt = 1 / 60;
  function splitStep() {
    const t0 = performance.now(), B = ctx.loading && ctx.loading.veil ? 50 : Math.max(2, lastDt * 100);   // ≤ 1/10 thời gian khung (máy chậm vẫn chia xong trong vài giây)
    while (performance.now() - t0 < B) {
      if (!job) { jobO = splitQ.shift(); if (!jobO) return; if (!jobO.parent || !jobO.userData._fz || !canSplit(jobO)) { jobO.userData._spq = 0; job = null; continue; } job = split(jobO); }
      if (job.next().done) {
        if (jobO.userData._sp && jobO.userData._sp.g) {
          const og = jobO.userData._sp.g;
          for (let ci = jobO.children.length - 1; ci >= 0; ci--) {
            const ch = jobO.children[ci];
            if (ch.userData && ch.userData.outline && ch.geometry === og) jobO.remove(ch);
          }
          og.dispose();
        } else jobO.userData._spq = 0;
        job = null;
      }   // GPU: bỏ bộ đệm của hình học gốc (giữ bản CPU để hoàn lại nếu cần)
    }
  }
  // ---- đóng băng ma trận ----
  const frozen = [], cand = new Map();   // cand: vật → ảnh chụp lần quét trước
  const snap = (o, a) => { const p = o.position, q = o.quaternion, s = o.scale; a[0] = p.x; a[1] = p.y; a[2] = p.z; a[3] = q.x; a[4] = q.y; a[5] = q.z; a[6] = q.w; a[7] = s.x; a[8] = s.y; a[9] = s.z; return a; };
  const same = (o, a) => { const p = o.position, q = o.quaternion, s = o.scale; return p.x === a[0] && p.y === a[1] && p.z === a[2] && q.x === a[3] && q.y === a[4] && q.z === a[5] && q.w === a[6] && s.x === a[7] && s.y === a[8] && s.z === a[9]; };
  // bản cho vòng lặp mỗi khung: giữ sẵn Vector3/Quaternion (một kiểu → JIT nội tuyến được, không tra o.position trên hàng chục kiểu Object3D)
  const still = e => { const p = e.v, q = e.q, s = e.s, a = e.a; return p.x === a[0] && p.y === a[1] && p.z === a[2] && q._x === a[3] && q._y === a[4] && q._z === a[5] && q._w === a[6] && s.x === a[7] && s.y === a[8] && s.z === a[9]; };
  function freezeScan(o) {
    const ud = o.userData; if (ud._fz || !o.matrixAutoUpdate || o.isCamera || o.isBone) return;   // xương: hoạt ảnh đổi liên tục
    const a = cand.get(o);
    if (!a) { cand.set(o, snap(o, new Float64Array(10))); return; }
    if (!same(o, a)) { snap(o, a); return; }
    cand.delete(o); o.updateMatrix(); o.matrixAutoUpdate = false; ud._fz = 1; frozen.push({ o, a, p: o.parent, v: o.position, q: o.quaternion, s: o.scale });
  }
  const unfreeze = (i) => { const o = frozen[i].o; o.matrixAutoUpdate = true; o.matrixWorldNeedsUpdate = true; o.userData._fz = 0; frozen[i] = frozen[frozen.length - 1]; frozen.pop(); };
  let half = 0;
  function thaw() {   // vật đã đóng băng bị dời/xoay/đổi cỡ (hoặc gỡ khỏi cảnh) → trả về tự cập nhật; mỗi khung xét 1 nửa (chẵn/lẻ) → trễ ≤ 1 khung lúc vật bắt đầu chuyển động
    half ^= 1;
    for (let i = frozen.length - 1 - half; i >= 0; i -= 2) {
      const e = frozen[i], o = e.o;
      if (o.parent === e.p && still(e)) continue;   // gắn sang cha khác → tính lại
      unfreeze(i);
    }
  }
  let scanId = 0;
  const scan = () => {
    const id = ++scanId; scene.traverse(o => { const u = o.userData; u._sc = id; if (u._needCastleSp && !ctx.zoneBusy && !u._spCastle) { delete u._needCastleSp; delete u._pf; if (!u._pq) { u._pq = 1; pending.push(o); } } else if (!u._pf && !u._pq) { u._pq = 1; pending.push(o); } else if (u._pfOut) { u._pfOut = 0; const a = back.get(o); if (a) for (const [arr, e] of a) if (!arr.includes(e)) arr.push(e); } freezeScan(o);
      if (u._sp) { if (u._sp.g) splitCheck(o); } else if (u._fz && !u._spq && o.isMesh && !NOSPLIT && canSplit(o)) { u._spq = 1; splitQ.push(o); } });
    for (let i = frozen.length - 1; i >= 0; i--) if (frozen[i].o.userData._sc !== id) unfreeze(i);   // cả nhánh đã gỡ khỏi cảnh: thả ra, không giữ tham chiếu
    for (const o of cand.keys()) if (o.userData._sc !== id) cand.delete(o);
  };
  const cam = new THREE.Vector3();
  function hide(o, h) {
    const L = o.layers;
    if (h) { if (L.mask !== 0) { o.userData._pm = L.mask; L.mask = 0; } }
    else if (L.mask === 0 && o.userData._pm !== undefined) L.mask = o.userData._pm;
  }
  // bộ InstancedMesh: khoảng cách tới bản sao gần nhất (tâm bản sao lưu sẵn, tính lại khi instanceMatrix đổi); e.r = bán kính bản sao lớn nhất
  function nearInst(e) {
    const o = e.o, n = o.count, im = o.instanceMatrix;
    if (im.version !== e.ver || n !== e.n) {
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const gs = g.boundingSphere, a = im.array, W = o.matrixWorld.elements, ws = o.matrixWorld.getMaxScaleOnAxis();
      if (!e.P || e.P.length < n * 4) e.P = new Float32Array(Math.max(4, n * 4)); let rm = 0;
      for (let i = 0; i < n; i++) { const b = i * 16, cx = gs.center.x, cy = gs.center.y, cz = gs.center.z;
        const x = a[b] * cx + a[b + 4] * cy + a[b + 8] * cz + a[b + 12], y = a[b + 1] * cx + a[b + 5] * cy + a[b + 9] * cz + a[b + 13], z = a[b + 2] * cx + a[b + 6] * cy + a[b + 10] * cz + a[b + 14];
        e.P[i * 4] = W[0] * x + W[4] * y + W[8] * z + W[12]; e.P[i * 4 + 1] = W[1] * x + W[5] * y + W[9] * z + W[13]; e.P[i * 4 + 2] = W[2] * x + W[6] * y + W[10] * z + W[14];
        const r = gs.radius * ws * Math.sqrt(Math.max(a[b] * a[b] + a[b + 1] * a[b + 1] + a[b + 2] * a[b + 2], a[b + 4] * a[b + 4] + a[b + 5] * a[b + 5] + a[b + 6] * a[b + 6], a[b + 8] * a[b + 8] + a[b + 9] * a[b + 9] + a[b + 10] * a[b + 10]));
        e.P[i * 4 + 3] = r < 1e-4 ? -1 : r; if (r > rm) rm = r; }
      e.ver = im.version; e.n = n; e.r = rm;
    }
    let d = 1e9; for (let i = 0; i < n; i++) { const P = e.P, j = i * 4; if (P[j + 3] < 0) continue; const dx = P[j] - cam.x, dy = P[j + 1] - cam.y, dz = P[j + 2] - cam.z, q = Math.sqrt(dx * dx + dy * dy + dz * dz) - P[j + 3]; if (q < d) d = q; }
    return Math.max(0, d);
  }
  function near(o) {   // khoảng cách từ camera tới điểm gần nhất của hình cầu bao
    if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); _s.copy(o.boundingSphere); }
    else if (o.isSkinnedMesh && o.boundingSphere) _s.copy(o.boundingSphere);
    else { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); _s.copy(g.boundingSphere); }
    _s.applyMatrix4(o.matrixWorld); return Math.max(0, _s.center.distanceTo(cam) - _s.radius);
  }
  let tScan = 1.5, cur = 0, first = true, tCheck = 0.2, fogK = 1, prevSceneLen = -1;
  function fogByAlt(dt) {   // sau weather/dive (ocean.js): weather đặt lại sương mỗi khung → nhân hệ số không bị cộng dồn
    const F = scene.fog; if (!CFG.isMobile || !F || ctx.underwater || document.body.classList.contains('mg-on')) return;
    fogK += ((ctx.high ? FOG_HIGH : 1) - fogK) * Math.min(1, dt * 0.618);   // đổi dần ~1,6 s, không thấy "bật" sương
    if (fogK < 0.999) { F.near *= fogK; F.far *= fogK; }   // mặt cắt xa giữ nguyên: vòm trời (bán kính 400/φ ≈ 247 m) bám người chơi, cắt gần hơn sẽ thủng trời
  }
  // BÓNG KHÔNG "BƠI": khung bóng mặt trời bám người chơi liên tục → mép bóng trượt lệch nửa ô texel mỗi khung, nhấp nháy rằn rằn trên tường/mái/sân.
  //   Chạy sau sky.update: làm tròn tâm khung bóng theo lưới texel trong hệ toạ độ ánh sáng (cùng trục three dùng cho camera bóng).
  const _lz = new THREE.Vector3(), _lx = new THREE.Vector3(), _ly = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function snapShadow() {
    const S = ctx.sky && ctx.sky.sun; if (!S || !S.castShadow) return;
    const sc = S.shadow.camera, tx = (sc.right - sc.left) / S.shadow.mapSize.x, T = S.target.position;
    _lz.subVectors(S.position, T); const dist = _lz.length(); if (!(dist > 0) || !(tx > 0)) return; _lz.divideScalar(dist);
    _lx.crossVectors(UP, _lz); if (_lx.lengthSq() < 1e-6) return; _lx.normalize(); _ly.crossVectors(_lz, _lx);
    const u = T.dot(_lx), v = T.dot(_ly);
    T.addScaledVector(_lx, Math.round(u / tx) * tx - u).addScaledVector(_ly, Math.round(v / tx) * tx - v);
    S.position.copy(T).addScaledVector(_lz, dist);
  }
  // ---- HLOD theo khối (phố, dãy nhà): gần → hiện near, xa > 55 m (mobile) / 89 m (PC) → chuyển sang mesh HLOD gộp ----
  const hlodList = [];
  function applyHLODState(e, st) {
    e.state = st;
    for (const o of e.near) if (o) o.visible = st === 0;
    for (const o of e.far) if (o) o.visible = st === 1;
  }
  const hlodApi = ctx.hlod = {
    list: hlodList,
    add(entry) {
      const e = {
        center: entry.center.clone(),
        radius: entry.radius || 0,
        near: entry.near || [],
        far: entry.far || [],
        distM: entry.distM || 55,
        distPC: entry.distPC || 89,
        maxDist: entry.maxDist || 0,
        state: -1,
      };
      hlodList.push(e);
      return e;
    },
    remove(e) { const i = hlodList.indexOf(e); if (i >= 0) hlodList.splice(i, 1); },
    sync() { for (const e of hlodList) if (e.state >= 0) applyHLODState(e, e.state); },
  };
  function updateHLOD(kScale) {
    for (let i = hlodList.length - 1; i >= 0; i--) {
      const e = hlodList[i];
      const alive = (e.near[0] && e.near[0].parent) || (e.far[0] && e.far[0].parent);
      if (!alive) continue;
      const d = Math.max(0, cam.distanceTo(e.center) - e.radius);
      const thr = (CFG.isMobile ? e.distM : e.distPC) * kScale;
      let next = e.state;
      if (e.maxDist > 0 && d > e.maxDist) next = 2;
      else if (e.state < 0) next = d > thr ? 1 : 0;
      else if (e.state === 0) { if (d > thr + 3) next = 1; }
      else if (e.state === 1) { if (d < thr - 3) next = 0; }
      else if (e.state === 2) { next = d > thr ? 1 : 0; }
      if (next !== e.state) applyHLODState(e, next);
    }
  }
  function update(dt) {
    snapShadow(); if (ctx.sky) updateGlass(ctx.sky.state.night);   // kính cửa sổ chung ngày → đêm (standard.js)
    thaw();
    camera.getWorldPosition(cam);
    inAlleyCam = cam.x > -694.5 && cam.x < -670 && cam.z > -922 && cam.z < -795 && cam.y < 76;
    if (scene.children.length !== prevSceneLen || (inAlleyCam && !prevAlleyCam)) { prevSceneLen = scene.children.length; tScan = 3; }
    if ((tScan += dt) >= (inAlleyCam || ctx.zoneBusy ? 0.5 : 3)) { tScan = 0; scan(); }
    const t0 = performance.now(), budget = (first || (inAlleyCam && pending.length)) ? 1e9 : 1.5; if (pending.length) first = false;   // lần quét đầu (hoặc trong hẻm): đăng ký hết ngay
    while (pending.length && performance.now() - t0 < budget) { const o = pending.pop(); delete o.userData._pq; register(o); }   // ≤ 1,5 ms/khung
    lastDt = dt; if (job || splitQ.length) splitStep();
    if ((tCheck += dt) >= 0.2) {   // độ cao camera: 0,2 s/lần
      tCheck = 0; const g = ctx.terrain ? Math.max(ctx.terrain.heightAt(cam.x, cam.z), CFG.island.waterLevel) : 0;
      ctx.camAlt = cam.y - g; ctx.high = ctx.camAlt > HIGH && !ctx.underwater;   // terrain.js/vehicles: LOD theo độ cao
    }
    fogByAlt(dt);
    // hạt (Points) đang "cất" dưới đất (mọi điểm y < −50: bụi chân, bọt nước, tia lửa… lúc không dùng) hoặc quá xa / trong suốt → không vẽ
    for (let i = pts.length - 1; i >= 0; i--) { const e = pts[i], o = e.o; if (!o.parent || o.userData._sc !== scanId) { o.userData._pfOut = 1; pts[i] = pts[pts.length - 1]; pts.pop(); continue; }
      if (inAlleyCam && e.occAlley) { if (!e.h) { e.h = true; hide(o, true); } continue; }
      if (o.material && o.material.isPointsMaterial && o.material.transparent && o.material.opacity <= 0.005) { if (!e.h) { e.h = true; hide(o, true); } continue; }
      const A = o.geometry.attributes.position; if (A && A.version !== e.ver) { e.ver = A.version;
        const W = o.matrixWorld.elements, n = Math.min(A.count, o.geometry.drawRange.count); let low = n > 0, sx = 0, sy = 0, sz = 0, cnt = 0;
        for (let j = 0; j < n; j++) { const ax = A.getX(j), ay = A.getY(j), az = A.getZ(j), wy = W[1] * ax + W[5] * ay + W[9] * az + W[13];
          if (wy > -50) { low = false; sx += W[0] * ax + W[4] * ay + W[8] * az + W[12]; sy += wy; sz += W[2] * ax + W[6] * ay + W[10] * az + W[14]; cnt++; } }
        e.low = low;
        if (cnt > 0) { const cx = sx / cnt, cy = sy / cnt, cz = sz / cnt; let mr = 0;
          for (let j = 0; j < n; j++) { const ax = A.getX(j), ay = A.getY(j), az = A.getZ(j), wy = W[1] * ax + W[5] * ay + W[9] * az + W[13];
            if (wy > -50) { const dx = W[0] * ax + W[4] * ay + W[8] * az + W[12] - cx, dy = wy - cy, dz = W[2] * ax + W[6] * ay + W[10] * az + W[14] - cz, rr = dx * dx + dy * dy + dz * dz; if (rr > mr) mr = rr; } }
          e.cx = cx; e.cy = cy; e.cz = cz; e.cr = Math.sqrt(mr);
        } else e.cr = -1;
      }
      let h = !!e.low;
      if (!h && !e.global && e.cr >= 0 && e.cr < 160) h = Math.hypot(e.cx - cam.x, e.cy - cam.y, e.cz - cam.z) - e.cr > FAR_SCENE;
      if (h !== e.h) { e.h = h; hide(o, h); } }
    if (inAlleyCam || prevAlleyCam) {
      for (let i = occList.length - 1; i >= 0; i--) {
        const e = occList[i], o = e.o;
        if (!o.parent || o.userData._sc !== scanId) { occList[i] = occList[occList.length - 1]; occList.pop(); continue; }
        if (inAlleyCam) { if (o.isInstancedMesh) e.far = true; else hide(o, true); }
        else if (prevAlleyCam && !o.isInstancedMesh) hide(o, false);
      }
      for (let i = npcAlley.length - 1; i >= 0; i--) {
        const o = npcAlley[i].o;
        if (!o.parent || o.userData._sc !== scanId) { npcAlley[i] = npcAlley[npcAlley.length - 1]; npcAlley.pop(); continue; }
        if (inAlleyCam && o.userData._origSh) o.castShadow = false;
      }
    }
    prevAlleyCam = inAlleyCam;
    for (let i = ins.length - 1; i >= 0; i--) { const e = ins[i], o = e.o; if (!o.parent || o.userData._sc !== scanId) { o.userData._pfOut = 1; ins[i] = ins[ins.length - 1]; ins.pop(); continue; } const h = e.far || o.count === 0; if (h !== e.h) { e.h = h; hide(o, h); } }
    const k = (ctx.underwater ? 0.5 : ctx.high ? 1 / PHI : 1) * (ctx.perfScale || 1);   // dưới nước nhìn gần hơn; bay cao/chất lượng thấp: ẩn sớm hơn
    updateHLOD(k);
    if (!list.length) return;
    const shLim = CFG.isMobile ? 20 : 28, skinShLim = CFG.isMobile ? 6 : 12, npcShLim = CFG.isMobile ? 0 : 6.5;
    let n = Math.ceil(list.length * Math.min(1, dt / 0.2));   // phần danh sách tỉ lệ thời gian: mỗi vật ~0,2 s xét 1 lần dù FPS cao/thấp
    while (n-- > 0 && list.length) {
      if (cur >= list.length) cur = 0;
      const i = cur++, e = list[i], o = e.o;
      if (!o.parent || o.userData._sc !== scanId) { hide(o, false); o.userData._pfOut = 1; list.splice(i, 1); cur--; continue; }   // vật đã bị gỡ khỏi cảnh (cả khi cả nhóm cha bị gỡ: lần quét gần nhất không thấy)
      if (inAlleyCam && e.occAlley) { if (o.isInstancedMesh) e.far = true; else hide(o, true); continue; }
      if (e.kind === 'iset') { if (o.count) { const nd = nearInst(e); const lim = e.max ? Math.min(e.max, Math.max(e.min, FAR_K * e.r)) : Math.max(e.min, FAR_K * e.r); e.far = nd > lim * k; if (o.userData._origSh) o.castShadow = !e.far && nd < shLim && !(inAlleyCam && o.userData._alleyNoSh); } continue; }
      if (e.kind === 'instOutline') { hide(o, o.count === 0 || nearInst(e) > OUTLINE_D * k); continue; }
      const d = e.kind === 'sprite' ? (o.getWorldPosition(_v), _v.distanceTo(cam)) : near(o);
      if (e.kind === 'sprite') { if (!e.global) hide(o, d > (CFG.isMobile ? 16 : 21) * k); continue; }
      if (e.kind === 'shonly') { hide(o, (o.parent && o.parent.layers.mask === 0) || d > (CFG.isMobile ? 20 : 28) * k); continue; }
      if (e.kind === 'inst') { e.far = d > Math.max(FAR_MIN, FAR_K * e.r) * k; if (o.userData._origSh) o.castShadow = !e.far && d < shLim; continue; }
      if (e.kind === 'outline') hide(o, d > OUTLINE_D * k);
      else if (e.kind === 'skin') { const npc = !o.userData._isPl; if (inAlleyCam && npc) { o.getWorldPosition(_v); if (_v.x < -695.5 || d > (o.userData._isLife ? (CFG.isMobile ? 5.5 : 7.5) : (CFG.isMobile ? 7.5 : 9)) * k) { hide(o, true); continue; } } if (o.userData._origSh) o.castShadow = !(inAlleyCam && npc) && d < (npc ? npcShLim : skinShLim); hide(o, d > SKIN_D * k); }
      else if (e.kind === 'detail') { const f = d > (e.maxDist || DETAIL_D) * k; if (o.isInstancedMesh) e.far = f; else hide(o, f); }
      else if (e.kind === 'maxd') { const f = d > e.maxDist * k; if (o.userData._origSh) o.castShadow = !f && d < shLim && !(inAlleyCam && o.userData._alleyNoSh); if (o.isInstancedMesh) e.far = f; else hide(o, f); }
      else { if (o.userData._origSh) o.castShadow = d < shLim && !(inAlleyCam && o.userData._alleyNoSh); hide(o, d > Math.max(FAR_MIN, FAR_K * e.r) * k); }
    }
  }
  return { update, scan, list, frozen, splitQ, hlod: hlodApi };
}
