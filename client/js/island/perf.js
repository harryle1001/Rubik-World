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
import { PHI, BLOCKS, TOWN_Y, WORLD, SHOPS5, to3, blockOf2D } from './layout.js';
import { C as AC_C, PLAT, CASTLE_L, TOWERS, VALLEY } from './academy/plan.js';
import { FRONT } from './school-front.js';
import { CFG } from './config.js';
import { instancedTwin } from './style.js';
import { canSplit, split, check as splitCheck } from './split.js';
import { shrinkCanvas } from './gltf-tex.js';
import { updateGlass } from './standard.js';

const HIGH = 21, FOG_HIGH = 1 / Math.sqrt(PHI);   // độ cao coi là "trên cao" (m) · hệ số sương khi bay cao (điện thoại)
const FAR_K = 89, FAR_MIN = 34, OUTLINE_D = CFG.isMobile ? 21 : 34, SMALL_R = 1.6;   // ngưỡng Fibonacci; SMALL_R ≈ φ m · điện thoại: viền ẩn từ 21 m (màn 390 px: viền ở 21–34 m < 1 điểm ảnh, mỗi viền 1 lần vẽ)
const NOSHADOW_R = CFG.isMobile ? 1 / PHI : 0.5;                  // vật nhỏ hơn: không đổ bóng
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
  const { scene, camera } = ctx, list = [], ins = [], pts = [];
  // mục giữ theo vật (WeakMap): vật rời cảnh → bỏ khỏi danh sách (không giữ cả khu đã dỡ trong bộ nhớ); gắn lại → lần quét sau đưa vào lại
  const back = new WeakMap(), keep = (arr, e) => { let a = back.get(e.o); if (!a) back.set(e.o, a = []); a.push([arr, e]); arr.push(e); };
  function register(o) {
    const ud = o.userData; if (ud._pf) return; ud._pf = 1;
    if (o.isPoints && o.geometry && o.geometry.attributes.position) { keep(pts, { o, ver: -1, h: false }); return; }
    if (!(o.isMesh)) return;
    const g = o.geometry; if (!g || !g.attributes.position) return;
    if (CFG.isMobile && o.material) for (const m of [].concat(o.material)) if (m.map && m.map.isCanvasTexture) { shrinkCanvas(m.map); const t = m.map; if (ctx.idle) ctx.idle(() => ctx.upload(t)); }   // biển chữ canvas lớn: ½ trên điện thoại (gltf-tex.js)
    if (o.isInstancedMesh && !Array.isArray(o.material)) o.material = instancedTwin(o.material);   // vật liệu dùng chung với Mesh thường → bản riêng (style.js)
    // pass bóng đổ: three dùng 1 vật liệu chiều sâu cho mọi vật → đổi chương trình mỗi lần xen kẽ lưới thường/instanced/có xương; mỗi kiểu 1 bản riêng
    //   (bỏ qua vật liệu cắt alpha / displacement: three cần bản chiều sâu riêng theo từng vật liệu để giữ hình lá, hoa…)
    const mt = o.material;
    if ((o.isInstancedMesh || o.isSkinnedMesh) && !o.customDepthMaterial && mt && !Array.isArray(mt) && !(mt.alphaTest > 0) && !mt.alphaMap && !mt.displacementMap) {
      const k = (o.isSkinnedMesh ? 's' : o.instanceColor ? 'c' : 'i') + (mt.map ? 'm' : '');
      o.customDepthMaterial = DEPTH.get(k) || DEPTH.set(k, new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })).get(k);   // giống vật liệu mặc định của WebGLShadowMap
    }
    if (o.isSkinnedMesh) {
      if (!o.frustumCulled) {   // hình cầu bao theo tư thế hiện tại, nới rộng φ lần (tay chân vung, chạy nhảy); tính 1 lần cho mỗi lưới dùng chung
        try { o.computeBoundingSphere();   // tư thế gốc × φ (vá ở trên; trước: biến đổi xương từng đỉnh ~650 ms CPU 4× khi nạp VRM → khựng)
          o.frustumCulled = true; } catch (e) { return; }
      }
      keep(list, { o, kind: ud.outline ? 'outline' : 'skin' }); return;
    }
    if (ud.outline) { o.frustumCulled = true; keep(list, { o, kind: 'outline' }); return; }
    // viền "vỏ ngược" tự làm ở file khu (zone-school, cổng…: MeshBasic mặt sau, dày cố định 2,2 cm, cùng lưới với vật cha) không gắn cờ outline
    //   → ở xa mỏng dưới 1 điểm ảnh, nhấp nháy "rằn rằn" theo mép mái/tường: coi như viền thường (ẩn > 34 m)
    if (!o.isInstancedMesh && o.parent && o.parent.isMesh && o.geometry === o.parent.geometry && mt && mt.isMeshBasicMaterial && mt.side === THREE.BackSide && !mt.transparent) {
      ud.outline = true; keep(list, { o, kind: 'outline' }); return; }
    // InstancedMesh đang 0 bản sao (đồ tạm ẩn, hiệu ứng chưa chạy…): three vẫn gọi 1 lần vẽ rỗng mỗi khung (+ pass bóng) → ẩn mỗi khung (update)
    const ie = o.isInstancedMesh ? { o, far: false } : null; if (ie) keep(ins, ie);
    if (!o.frustumCulled) {   // vật cố ý luôn vẽ (bầu trời, nước, hiệu ứng) — giữ nguyên; bộ bản sao di chuyển (chim, thuyền, người LOD…): ẩn khi bản sao gần nhất > 89 m
      if (ie && o.count <= 4096) keep(list, Object.assign(ie, { kind: 'iset', ver: -1, n: -1, P: null, r: 0, min: 89 }));
      return;
    }
    if (o.isInstancedMesh) {
      if (ud.itemR === undefined) {   // InstancedMesh phủ rộng không rõ cỡ từng vật → xét bóng đổ (điện thoại) + ẩn cả bộ khi mọi bản sao đều xa
        if (CFG.isMobile && o.castShadow && o.count > 0) { if (!g.boundingSphere) g.computeBoundingSphere(); o.getMatrixAt(0, _m); _sc.setFromMatrixScale(_m); if (g.boundingSphere.radius * Math.max(_sc.x, _sc.y, _sc.z) * o.matrixWorld.getMaxScaleOnAxis() < NOSHADOW_R) o.castShadow = false; }
        if (o.count <= 4096) keep(list, Object.assign(ie, { kind: 'iset', ver: -1, n: -1, P: null, r: 0, min: ud.farMin || FAR_MIN }));   // bộ rải khắp đảo (vòng mốc, pha lê, đèn…): khung hình luôn chạm hình cầu bao lớn → 1 lần vẽ mỗi khung dù bản sao gần nhất ở rất xa
      } else {
        if (ud.itemR < NOSHADOW_R) o.castShadow = false;
        if (ud.itemR < SMALL_R) keep(list, Object.assign(ie, { kind: 'inst', r: ud.itemR }));
      }
    } else {
      if (!g.boundingSphere) g.computeBoundingSphere();
      const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
      if (r < NOSHADOW_R) o.castShadow = false;
      if (r < SMALL_R && !o.isSprite) keep(list, { o, kind: 'small', r });
    }
    if (curIndoor && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) {
      let top = o; while (top.parent && top.parent !== scene) top = top.parent;
      if (!keepTopChild(top, curIndoor)) { setOccHide(o, true); indoorHidden.push(o); }
    }
  }
  // quét: chỉ gom vật CHƯA đăng ký (rẻ); đăng ký (tính hình cầu bao…) tối đa 1,5 ms/khung → không dồn vài chục ms vào 1 khung
  const pending = [];
  // ---- chia khối gộp lớn thành ô (split.js): chạy dần, ≤ 2 ms/khung (lúc màn che vào game: không giới hạn) ----
  const splitQ = []; let job = null, jobO = null, lastDt = 1 / 60;
  function splitStep() {
    const t0 = performance.now(), B = ctx.loading && ctx.loading.veil ? 50 : Math.max(2, lastDt * 100);   // ≤ 1/10 thời gian khung (máy chậm vẫn chia xong trong vài giây)
    while (performance.now() - t0 < B) {
      if (!job) { jobO = splitQ.shift(); if (!jobO) return; if (!jobO.parent || !(jobO.userData._fz || !jobO.matrixAutoUpdate) || !canSplit(jobO)) { jobO.userData._spq = 0; job = null; continue; } job = split(jobO); }
      if (job.next().done) { if (jobO.userData._sp && jobO.userData._sp.g) jobO.userData._sp.g.dispose(); else jobO.userData._spq = 0; job = null; }   // GPU: bỏ bộ đệm của hình học gốc (giữ bản CPU để hoàn lại nếu cần)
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
  let scanId = 0, occList = [], occScLen = -1;
  const occStats = { calls: 0, totalMs: 0, lastMs: 0, get avgMs() { return this.calls ? this.totalMs / this.calls : 0; } };
  const _occTmpB = new THREE.Box3();
  const scan = () => {
    const id = ++scanId, pRoot = ctx.player && ctx.player.root;
    const nextOcc = [];
    scene.traverse(o => { const u = o.userData; u._sc = id; if (!u._pf && !u._pq) { u._pq = 1; pending.push(o); } else if (u._pfOut) { u._pfOut = 0; const a = back.get(o); if (a) for (const [arr, e] of a) if (!arr.includes(e)) arr.push(e); } freezeScan(o);
      if (u._sp) { if (u._sp.g) splitCheck(o); } else if ((u._fz || !o.matrixAutoUpdate) && !o.isCamera && !o.isBone && !u._spq && o.isMesh && !NOSPLIT && canSplit(o)) { u._spq = 1; splitQ.push(o); }
      if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !(u._sp && u._sp.kids)) {
        let top = o, isP = o === pRoot; while (top.parent && top.parent !== scene) { top = top.parent; if (top === pRoot) isP = true; }
        if (!isP && !o.isLight && !(u.keepIndoor)) {
          if ((u._fz || !o.matrixAutoUpdate) && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && !o.userData.aroundPlayer) {
            const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
            if (g.boundingBox && !g.boundingBox.isEmpty()) {
              _occTmpB.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
              const mn = _occTmpB.min, mx = _occTmpB.max;
              u._occBox = { cx: (mn.x + mx.x) * 0.5, cy: (mn.y + mx.y) * 0.5, cz: (mn.z + mx.z) * 0.5, hx: (mx.x - mn.x) * 0.5, hy: (mx.y - mn.y) * 0.5, hz: (mx.z - mn.z) * 0.5 };
            }
          }
          nextOcc.push(o);
        }
      }
    });
    occList = nextOcc; occScLen = scene.children.length;
    for (let i = frozen.length - 1; i >= 0; i--) if (frozen[i].o.userData._sc !== id) unfreeze(i);   // cả nhánh đã gỡ khỏi cảnh: thả ra, không giữ tham chiếu
    for (const o of cand.keys()) if (o.userData._sc !== id) cand.delete(o);
    if (curIndoor) applyIndoor(curIndoor);
  };
  const cam = new THREE.Vector3();
  function syncLayer(o) {
    const ud = o.userData, h = !!(ud._pfH || ud._occH), L = o.layers;
    if (h) { if (L.mask !== 0) { ud._pm = L.mask; L.mask = 0; } }
    else if (L.mask === 0 && ud._pm !== undefined) L.mask = ud._pm;
  }
  function hide(o, h) {
    const b = h ? 1 : 0; if ((o.userData._pfH ? 1 : 0) === b) return;
    o.userData._pfH = b; syncLayer(o);
  }
  function setOccHide(o, h) {
    const b = h ? 1 : 0; if ((o.userData._occH ? 1 : 0) === b) return;
    o.userData._occH = b; syncLayer(o);
  }

  // ---- Portal / Zone Occlusion Culling (nội thất kín + vật cản lớn ngoài trời) ----
  let curIndoor = null, indoorKey = null, indoorScLen = -1, indoorCheckT = 0, indoorHidden = [];
  const _indBox = new THREE.Box3();
  let indBoxKey = null, indBoxValid = false;
  function indoorState() {
    const si = ctx.schoolInterior;
    if (si && si.floor >= 0) { const F = si.floors && si.floors[si.floor]; return { key: 'si:' + si.floor, group: F && F.g, name: 'school-interior-' + si.floor, schoolFloor: si.floor }; }
    const rm = ctx.rooms;
    if (rm && rm.cur && rm.cur.S && rm.cur.S.g) return { key: 'rm:' + rm.cur.id, group: rm.cur.S.g };
    const pk = ctx.pockets;
    if (pk && pk.cur && pk.state) { const s = pk.state.get(pk.cur.id); if (s && s.g) return { key: 'pk:' + pk.cur.id, group: s.g }; }
    const ai = ctx.academy && ctx.academy.interior;
    if (ai && ai.inside) { const g = scene.getObjectByName('academy-interior'); if (g) return { key: 'ac', group: g }; }
    const sr = scene.getObjectByName('shop-room');
    if (sr && sr.visible) return { key: 'sr:' + sr.uuid, group: sr };
    const ci = ctx.indoor;
    if (ci && ci.sealed && ci.group) return { key: 'in:' + (ci.room || ci.name || ci.group.uuid), group: ci.group };
    return null;
  }
  function updateIndBox(ind) {
    if (indBoxKey === ind.key && indBoxValid) return;
    indBoxKey = ind.key; indBoxValid = false;
    if (ind.group) {
      ind.group.updateWorldMatrix(true, true);
      _indBox.setFromObject(ind.group);
      if (!_indBox.isEmpty()) { _indBox.expandByScalar(4); indBoxValid = true; }
    }
  }
  function hasSkinned(c) {
    if (c.isSkinnedMesh) return true;
    const ch = c.children;
    for (let i = 0; i < ch.length; i++) if (hasSkinned(ch[i])) return true;
    return false;
  }
  function keepTopChild(c, ind) {
    if (!c) return false;
    if (c === ind.group || (ind.name && c.name === ind.name)) return true;
    if (ctx.player && c === ctx.player.root) return true;
    if (ctx.intro && ctx.intro.open && c.name === 'intro') return true;
    if (c.isLight || (c.userData && c.userData.keepIndoor)) return true;
    if (indBoxValid && (c.userData.npc || c.userData.vrm || hasSkinned(c)) && _indBox.containsPoint(c.position)) return true;
    return false;
  }
  function clearIndoor() {
    for (const o of indoorHidden) setOccHide(o, false);
    indoorHidden = []; _hasView = false; indBoxKey = null; indBoxValid = false;
  }
  function applyIndoor(ind) {
    updateIndBox(ind);
    const next = [];
    for (const c of scene.children) {
      if (keepTopChild(c, ind)) { c.traverse(o => { if (o.userData._occH) setOccHide(o, false); }); continue; }
      c.traverse(o => {
        if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
        setOccHide(o, true); next.push(o);
      });
    }
    indoorHidden = next; indoorScLen = scene.children.length;
  }

  // ---- Vật cản ngoài trời (núi/đồi địa hình, cao nguyên & thành Học viện, toà nhà kín lớn) ----
  const occluders = []; let occInitTerrain = false, occInitSchool = false;
  function addOcc(kind, x0, y0, z0, x1, y1, z1) {
    if (x1 - x0 < 0.25 || y1 - y0 < 1.5 || z1 - z0 < 1.5) return;
    occluders.push({ kind, x0, y0, z0, x1, y1, z1, box: new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)) });
  }
  function ensureOccluders() {
    if (!occInitTerrain && ctx.terrain) {
      occInitTerrain = true;
      // Học viện Pha Lê: cao nguyên 55 m + 4 dãy bao + 2 dãy ngăn + Đại sảnh + Thư viện + tháp + vách Thung lũng Rồng
      const cx = AC_C[0], cz = AC_C[1], CL = CASTLE_L;
      addOcc('academy', cx - 122, 0, cz - 122, cx + 122, PLAT.y - 2, cz + 54);
      addOcc('academy', cx - 142, 0, cz - 102, cx + 142, PLAT.y - 2, cz + 34);
      const y0 = PLAT.y, y1 = PLAT.y + CL.H - 0.5;
      // 4 dãy bao (chừa khe cổng chính, cổng sau, cầu tây)
      addOcc('academy', cx - 116, y0, cz + 30, cx - 8, y1, cz + 38);
      addOcc('academy', cx + 8, y0, cz + 30, cx + 116, y1, cz + 38);
      addOcc('academy', cx - 116, y0, cz - 106, cx - 6, y1, cz - 98);
      addOcc('academy', cx + 6, y0, cz - 106, cx + 116, y1, cz - 98);
      addOcc('academy', cx + 108, y0, cz - 98, cx + 116, y1, cz + 30);
      addOcc('academy', cx - 116, y0, cz - 98, cx - 108, y1, cz - 60);
      addOcc('academy', cx - 116, y0, cz - 50, cx - 108, y1, cz + 30);
      // 2 dãy ngăn 3 sân (cao 13 m, chừa lối qua giữa)
      addOcc('academy', cx - 40, y0, cz - 98, cx - 32, y0 + 12.5, cz - 6);
      addOcc('academy', cx - 40, y0, cz + 6, cx - 32, y0 + 12.5, cz + 30);
      addOcc('academy', cx + 32, y0, cz - 98, cx + 40, y0 + 12.5, cz - 6);
      addOcc('academy', cx + 32, y0, cz + 6, cx + 40, y0 + 12.5, cz + 30);
      // Đại sảnh & Thư viện & khối tầng nóc & 8 tháp phụ + Tháp Thiên Văn
      const Hh = CL.hall, Lb = CL.library, As = CL.astro;
      addOcc('academy', cx + Hh.v0, y0, cz + Hh.u0, cx + Hh.v1, y1, cz + Hh.u0 + 2);
      addOcc('academy', cx + Hh.v0, y0, cz + Hh.u0, cx + Hh.v0 + 2, y1, cz + Hh.u1);
      addOcc('academy', cx + Hh.v1 - 2, y0, cz + Hh.u0, cx + Hh.v1, y1, cz + Hh.u1);
      addOcc('academy', cx + Lb.v0, y0, cz + Lb.u0, cx + Lb.v1, y1, cz + Lb.u1);
      for (const [u0, u1, v0, v1, top] of CL.masses) addOcc('academy', cx + v0, y0 + 19, cz + u0, cx + v1, y0 + top - 0.5, cz + u1);
      for (const [tu, tv, tr, th] of TOWERS) { const hr = tr * 0.68; addOcc('academy', cx + tv - hr, y0, cz + tu - hr, cx + tv + hr, y0 + th - 0.5, cz + tu + hr); }
      { const hr = As.r2 * 0.68; addOcc('academy', cx + As.v - hr, y0, cz + As.u - hr, cx + As.v + hr, y0 + As.h - 0.5, cz + As.u + hr); }
      // Tường thành mép vách + Thung lũng Rồng
      const Cw = CL.curtain;
      addOcc('academy', cx - Cw.hv, y0 - 2, cz + Cw.u1 - Cw.t, cx - 8, y0 + Cw.h - 0.3, cz + Cw.u1);
      addOcc('academy', cx + 8, y0 - 2, cz + Cw.u1 - Cw.t, cx + Cw.hv, y0 + Cw.h - 0.3, cz + Cw.u1);
      const vx = cx + VALLEY.v, vz = cz + VALLEY.u, vr = VALLEY.r + 3, vm = VALLEY.rim - 3, vy = VALLEY.top - 2;
      addOcc('academy', vx - vm, 0, vz - vm, vx - vr, vy, vz + vm);
      addOcc('academy', vx + vr, 0, vz - vm, vx + vm, vy, vz + vm);
      addOcc('academy', vx - vr, 0, vz - vm, vx + vr, vy, vz - vr);
      // Đồi núi địa hình: phủ toàn bộ WORLD (bao gồm cả khối núi Rừng Thiên Định)
      const H = ctx.terrain.heightAt, S = 16;
      for (let x = WORLD.x0; x < WORLD.x1; x += S) for (let z = WORLD.z0; z < WORLD.z1; z += S) {
        const mh = Math.min(H(x, z), H(x + S, z), H(x, z + S), H(x + S, z + S), H(x + S * 0.5, z + S * 0.5));
        if (mh >= 7.5) addOcc('terrain', x + 1, 0, z + 1, x + S - 1, mh - 0.8, z + S - 1);
      }
    }
    if (!occInitSchool && ctx.school && ctx.school.ready && ctx.school.RS && ctx.school.RS.R) {
      occInitSchool = true;
      for (const [id, r] of Object.entries(ctx.school.RS.R)) {
        if (!r || !r.walls || !r.w || r.y + r.h < -600 || r.y > 1010) continue;
        const hx = r.x + r.w * 0.5, b = blockOf2D(hx);
        if (r.x + r.w > b.x2[1] + 20) continue;
        const [ax, az] = to3(r.x, r.y, hx), [bx, bz] = to3(r.x + r.w, r.y + r.h, hx);
        const side = r.side || 'b';
        const x0 = Math.min(ax, bx) + (side === 'l' ? 2.0 : 0.3), x1 = Math.max(ax, bx) - (side === 'r' ? 2.0 : 0.3);
        const z0 = Math.min(az, bz) + (side === 't' ? 2.0 : 0.3), z1 = Math.max(az, bz) - (side === 'b' ? 2.0 : 0.3);
        if (id === 'office') {
          if (x1 - x0 >= 3.5 && z1 - z0 >= 3.5) addOcc('town', x0, TOWN_Y + 0.1, z0, x1, TOWN_Y + 10.1, z1);
          const fx0 = Math.min(ax, bx) + 0.3, fx1 = Math.max(ax, bx) - 0.3, fz0 = Math.min(az, bz) + 0.3, fz1 = Math.max(az, bz) - 0.3;
          addOcc('town', fx0, TOWN_Y + 3.2, fz0, fx1, TOWN_Y + 10.1, fz1);
        } else if (x1 - x0 >= 3.5 && z1 - z0 >= 3.5) {
          addOcc('town', x0, TOWN_Y + 0.1, z0, x1, TOWN_Y + 3.3, z1);
        }
      }
      // Hai cánh 2 tầng (tường sau + tầng 2 dày 4,2 m, cao 6,8 m) và hai tháp đồng hồ 3 tầng (10,2 m) ở mặt tiền trường
      for (const w of FRONT.wings) {
        addOcc('town', FRONT.xf + FRONT.D - 0.45, TOWN_Y + 0.1, w.z - FRONT.L * 0.48, FRONT.xf + FRONT.D, TOWN_Y + 6.7, w.z + FRONT.L * 0.48);
        addOcc('town', FRONT.xf + 0.3, TOWN_Y + 3.1, w.z - FRONT.L * 0.48, FRONT.xf + FRONT.D - 0.25, TOWN_Y + 6.7, w.z + FRONT.L * 0.48);
        addOcc('town', FRONT.xf + 0.3, TOWN_Y + 0.1, w.tz - FRONT.A * 0.46, FRONT.xf + FRONT.A - 0.3, TOWN_Y + 10.1, w.tz + FRONT.A * 0.46);
      }
      // Dãy Phố 5 Tiệm mới (cao 6,8 m)
      {
        const S5 = SHOPS5, tc = (S5.t0 + S5.t1) * 0.5, cx5 = tc * S5.ux, cz5 = tc * S5.uz;
        const hw = Math.abs(S5.ux) * (S5.t1 - S5.t0) * 0.42 + Math.abs(S5.vx) * S5.d * 0.4;
        const hd = Math.abs(S5.uz) * (S5.t1 - S5.t0) * 0.42 + Math.abs(S5.vz) * S5.d * 0.4;
        addOcc('town', cx5 - hw, TOWN_Y + 0.1, cz5 - hd, cx5 + hw, TOWN_Y + S5.h - 0.2, cz5 + hd);
      }
    }
  }
  const _u0 = new THREE.Vector3(), _u1 = new THREE.Vector3(), _fc = new THREE.Vector3(), _toF = new THREE.Vector3();
  const _ea = new THREE.Vector3(), _eb = new THREE.Vector3(), _fn = new THREE.Vector3(), _fwd = new THREE.Vector3();
  const _qv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const _rays = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const _lastView = new Float64Array(16), _lastProjection = new Float64Array(16); let _hasView = false;
  const _frustum = new THREE.Frustum(), _pm = new THREE.Matrix4();
  const UMBRA_POOL = Array.from({ length: 32 }, () => ({
    V0: new THREE.Vector3(), n0: new THREE.Vector3(), n1: new THREE.Vector3(),
    n2: new THREE.Vector3(), n3: new THREE.Vector3(), n4: new THREE.Vector3(),
    kind: '', full: false,
  }));
  const umbras = [];
  let occOutdoor = [], hadOutdoorOcc = false, occT = 0, occMark = 0, lastAcLoaded = false;
  function makeUmbra(verts, B, dst) {
    let V0 = verts[0], V1 = verts[1], V2 = verts[2], V3 = verts[3];
    _ea.subVectors(V1, V0); _eb.subVectors(V2, V0); _fn.crossVectors(_ea, _eb);
    _u0.subVectors(cam, V0);
    if (_fn.dot(_u0) < 0) { const t = V1; V1 = V3; V3 = t; _fn.negate(); }
    const area = _fn.length(); if (area < 1e-3) return false;
    const invA = 1 / area;
    const n4x = -_fn.x * invA, n4y = -_fn.y * invA, n4z = -_fn.z * invA;
    if (n4x * _u0.x + n4y * _u0.y + n4z * _u0.z > -0.05) return false;   // camera nằm phía sau hoặc sát mặt tường
    const vs = [V0, V1, V2, V3], ns = [dst.n0, dst.n1, dst.n2, dst.n3];
    let anyFwd = false;
    for (let i = 0; i < 4; i++) if (_u1.subVectors(vs[i], cam).dot(_fwd) > 0.1) { anyFwd = true; break; }
    if (!anyFwd) return false;
    for (let i = 0; i < 4; i++) {
      _ea.subVectors(vs[(i + 1) & 3], cam); _eb.subVectors(vs[i], cam);
      ns[i].crossVectors(_ea, _eb);
      const L = ns[i].length(); if (L < 1e-6) return false;
      ns[i].divideScalar(L);
    }
    dst.n4.set(n4x, n4y, n4z);
    let full = true;
    for (let k = 0; k < 4 && full; k++) {
      const rk = _rays[k];
      if (dst.n4.dot(rk) <= 0) { full = false; break; }
      for (let i = 0; i < 4; i++) if (ns[i].dot(rk) < 0) { full = false; break; }
    }
    if (!full) {
      // Điểm gần camera nhất trên hộp bao của mặt chắn (tránh loại nhầm tường dài khi camera đứng lệch đầu tường)
      const cx = Math.max(B.x0, Math.min(B.x1, cam.x)), cy = Math.max(B.y0, Math.min(B.y1, cam.y)), cz = Math.max(B.z0, Math.min(B.z1, cam.z));
      _toF.set(cx - cam.x, cy - cam.y, cz - cam.z);
      let d2 = _toF.lengthSq();
      if (d2 < 1e-4) { _fc.addVectors(V0, V2).multiplyScalar(0.5); _toF.subVectors(_fc, cam); d2 = _toF.lengthSq(); }
      const cos = Math.max(0, dst.n4.dot(_toF) / Math.sqrt(d2));
      if (area * cos / Math.max(1, d2) < 0.25) return false;
    }
    dst.V0.copy(V0); dst.kind = B.kind; dst.full = full;
    return true;
  }
  const _fcPts = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  function pushUmbra(verts, B) {
    if (umbras.length >= UMBRA_POOL.length) return;
    const dst = UMBRA_POOL[umbras.length];
    if (makeUmbra(verts, B, dst)) umbras.push(dst);
  }
  function updateOutdoorOcc(dt) {
    const tOcc0 = performance.now();
    if (!occInitTerrain || !occInitSchool) ensureOccluders();
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    camera.getWorldDirection(_fwd);
    const view = camera.matrixWorld.elements, projection = camera.projectionMatrix.elements;
    let changed = !_hasView;
    for (let i = 0; i < 16 && !changed; i++) changed = view[i] !== _lastView[i] || projection[i] !== _lastProjection[i];
    occT += dt;
    // Camera đổi vị trí, góc (kể cả roll) hoặc góc nhìn: cập nhật ngay để không giữ vật vừa lộ ra ở mép tường.
    if (!changed && occT < 1 / (PHI * PHI * PHI)) return;
    _lastView.set(view); _lastProjection.set(projection); _hasView = true;
    occT = 0;
    for (let k = 0; k < 4; k++) _rays[k].set(_fcPts[k][0], _fcPts[k][1], 1).unproject(camera).sub(cam).normalize();
    _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_pm);
    umbras.length = 0;
    const quad = (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3) => { _qv[0].set(x0, y0, z0); _qv[1].set(x1, y1, z1); _qv[2].set(x2, y2, z2); _qv[3].set(x3, y3, z3); return _qv; };
    for (let i = 0; i < occluders.length; i++) {
      const B = occluders[i];
      if (cam.x > B.x0 + 0.05 && cam.x < B.x1 - 0.05 && cam.y > B.y0 + 0.05 && cam.y < B.y1 - 0.05 && cam.z > B.z0 + 0.05 && cam.z < B.z1 - 0.05) continue;
      const dx = Math.max(B.x0 - cam.x, 0, cam.x - B.x1), dy = Math.max(B.y0 - cam.y, 0, cam.y - B.y1), dz = Math.max(B.z0 - cam.z, 0, cam.z - B.z1);
      if (dx * dx + dy * dy + dz * dz > 144 * 144) continue;
      if (!_frustum.intersectsBox(B.box)) continue;
      if (cam.z < B.z0) pushUmbra(quad(B.x0, B.y0, B.z0, B.x1, B.y0, B.z0, B.x1, B.y1, B.z0, B.x0, B.y1, B.z0), B);
      else if (cam.z > B.z1) pushUmbra(quad(B.x0, B.y0, B.z1, B.x1, B.y0, B.z1, B.x1, B.y1, B.z1, B.x0, B.y1, B.z1), B);
      if (cam.x < B.x0) pushUmbra(quad(B.x0, B.y0, B.z0, B.x0, B.y0, B.z1, B.x0, B.y1, B.z1, B.x0, B.y1, B.z0), B);
      else if (cam.x > B.x1) pushUmbra(quad(B.x1, B.y0, B.z0, B.x1, B.y0, B.z1, B.x1, B.y1, B.z1, B.x1, B.y1, B.z0), B);
      if (cam.y > B.y1) pushUmbra(quad(B.x0, B.y1, B.z0, B.x1, B.y1, B.z0, B.x1, B.y1, B.z1, B.x0, B.y1, B.z1), B);
    }
    const uLen = umbras.length;
    if (!uLen) {
      if (hadOutdoorOcc) { for (let i = 0; i < occOutdoor.length; i++) setOccHide(occOutdoor[i], false); occOutdoor.length = 0; hadOutdoorOcc = false; }
      const dMs = performance.now() - tOcc0; occStats.calls++; occStats.totalMs += dMs; occStats.lastMs = dMs;
      return;
    }
    let fullU = null; for (let i = 0; i < uLen; i++) if (umbras[i].full) { fullU = umbras[i]; break; }
    let visMinY = cam.y, visMaxY = cam.y;
    if (fullU) {
      const denom0 = _u0.subVectors(fullU.V0, cam).dot(fullU.n4);
      for (let k = 0; k < 4; k++) {
        const rk = _rays[k], tk = denom0 / rk.dot(fullU.n4);
        const hy = cam.y + rk.y * tk;
        if (hy < visMinY) visMinY = hy;
        if (hy > visMaxY) visMaxY = hy;
      }
    }
    if (scene.children.length !== occScLen) scan();
    const mark = ++occMark, next = [], skyDome = ctx.sky && ctx.sky.dome, skyFarClouds = ctx.sky && ctx.sky.farClouds, pPos = ctx.player && ctx.player.pos;
    const wl = CFG.island.waterLevel, oceanHidden = !!(fullU && (visMinY > wl + 0.65 || visMaxY < wl - 0.65));
    const fullUDist = fullU ? Math.abs(_u0.subVectors(fullU.V0, cam).dot(fullU.n4)) : 1e9;
    for (let i = 0, L = occList.length; i < L; i++) {
      const o = occList[i];
      if (!o.parent || o.userData._sc !== scanId) continue;
      let vis = o.visible, pr = o.parent;
      while (vis && pr && pr !== scene) { vis = pr.visible; pr = pr.parent; }
      if (!vis) continue;
      let hideIt = false;
      if (o === skyDome) {
        if (fullU) hideIt = true;
      } else if (o === skyFarClouds) {
        if (fullU && fullUDist < 140) hideIt = true;
      } else if (o.name === 'ocean') {
        if (oceanHidden) hideIt = true;
      } else if (!/^(rain|bolt|bow|streak)/i.test(o.name || '') && !o.userData.noOcc) {
        const ob = (o.userData._fz || !o.matrixAutoUpdate) ? o.userData._occBox : null;
        if (ob) {
          _u1.set(ob.cx - cam.x, ob.cy - cam.y, ob.cz - cam.z);
          for (let j = 0; j < uLen; j++) {
            const u = umbras[j];
            const r4 = Math.abs(u.n4.x) * ob.hx + Math.abs(u.n4.y) * ob.hy + Math.abs(u.n4.z) * ob.hz;
            if ((ob.cx - u.V0.x) * u.n4.x + (ob.cy - u.V0.y) * u.n4.y + (ob.cz - u.V0.z) * u.n4.z > r4) {
              if (u.full) { hideIt = true; break; }
              if (u.n0.dot(_u1) > Math.abs(u.n0.x) * ob.hx + Math.abs(u.n0.y) * ob.hy + Math.abs(u.n0.z) * ob.hz + 0.35
                && u.n1.dot(_u1) > Math.abs(u.n1.x) * ob.hx + Math.abs(u.n1.y) * ob.hy + Math.abs(u.n1.z) * ob.hz + 0.35
                && u.n2.dot(_u1) > Math.abs(u.n2.x) * ob.hx + Math.abs(u.n2.y) * ob.hy + Math.abs(u.n2.z) * ob.hz + 0.35
                && u.n3.dot(_u1) > Math.abs(u.n3.x) * ob.hx + Math.abs(u.n3.y) * ob.hy + Math.abs(u.n3.z) * ob.hz + 0.35) { hideIt = true; break; }
            }
          }
          if (!hideIt && !o.frustumCulled && fullU) {
            _s.center.set(ob.cx, ob.cy, ob.cz); _s.radius = Math.hypot(ob.hx, ob.hy, ob.hz);
            const sr = 8 + _s.radius;
            if (_u1.lengthSq() > sr * sr && !_frustum.intersectsSphere(_s)) hideIt = true;
          }
        } else {
        let ok = true, worldReady = false;
        if (o.userData.aroundPlayer && pPos) {
          _s.center.copy(pPos); _s.radius = o.userData.aroundPlayer; worldReady = true;
        } else if (o.isInstancedMesh) {
          if (o.count === 0) ok = false;
          else {
            if (!o.userData._fixedBS) {
              const imVer = o.instanceMatrix ? o.instanceMatrix.version : -1;
              if (!o.boundingSphere || o.userData._occImVer !== imVer || o.userData._occImCnt !== o.count) {
                o.computeBoundingSphere(); o.userData._occImVer = imVer; o.userData._occImCnt = o.count;
              }
            }
            if (o.boundingSphere) _s.copy(o.boundingSphere); else ok = false;
          }
        } else if (o.isSkinnedMesh) {
          if (!o.boundingSphere) o.computeBoundingSphere();
          if (o.boundingSphere) _s.copy(o.boundingSphere); else ok = false;
        } else if (o.geometry) {
          const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
          if (g.boundingSphere) _s.copy(g.boundingSphere); else ok = false;
        } else if (o.isSprite) {
          _s.center.set(0, 0, 0); _s.radius = 1;
        } else ok = false;
        if (ok) {
          if (!worldReady) _s.applyMatrix4(o.matrixWorld);
          const R = _s.radius;
          for (let j = 0; j < uLen; j++) {
            const u = umbras[j];
            if (_u0.subVectors(_s.center, u.V0).dot(u.n4) > R) {
              if (u.full) { hideIt = true; break; }
              const Rm = R + 0.35;
              if (_u1.subVectors(_s.center, cam).dot(u.n0) > Rm && u.n1.dot(_u1) > Rm && u.n2.dot(_u1) > Rm && u.n3.dot(_u1) > Rm) { hideIt = true; break; }
            }
          }
          if (!hideIt && !o.frustumCulled && fullU) {
            const sr = (o.isInstancedMesh && !o.userData._fixedBS ? 20 : 8) + R;
            if (_s.center.distanceToSquared(cam) > sr * sr && !_frustum.intersectsSphere(_s)) hideIt = true;
          }
        }
        }
      }
      if (hideIt) { setOccHide(o, true); o.userData._occMark = mark; next.push(o); }
    }
    for (let i = 0; i < occOutdoor.length; i++) {
      const o = occOutdoor[i];
      if (o.userData._occMark !== mark) setOccHide(o, false);
    }
    occOutdoor = next; hadOutdoorOcc = next.length > 0;
    const dMs = performance.now() - tOcc0; occStats.calls++; occStats.totalMs += dMs; occStats.lastMs = dMs;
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
        e.P[i * 4 + 3] = r; if (r > rm) rm = r; }
      e.ver = im.version; e.n = n; e.r = rm;
    }
    let d = 1e9; for (let i = 0; i < n; i++) { const P = e.P, j = i * 4, dx = P[j] - cam.x, dy = P[j + 1] - cam.y, dz = P[j + 2] - cam.z, q = Math.sqrt(dx * dx + dy * dy + dz * dz) - P[j + 3]; if (q < d) d = q; }
    return Math.max(0, d);
  }
  function near(o) {   // khoảng cách từ camera tới điểm gần nhất của hình cầu bao
    if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); _s.copy(o.boundingSphere); }
    else if (o.isSkinnedMesh && o.boundingSphere) _s.copy(o.boundingSphere);
    else { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); _s.copy(g.boundingSphere); }
    _s.applyMatrix4(o.matrixWorld); return Math.max(0, _s.center.distanceTo(cam) - _s.radius);
  }
  let tScan = 1.5, cur = 0, first = true, tCheck = 0.2, fogK = 1;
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
  function update(dt) {
    snapShadow(); if (ctx.sky) updateGlass(ctx.sky.state.night);   // kính cửa sổ chung ngày → đêm (standard.js)
    thaw();
    if ((tScan += dt) > 3) { tScan = 0; scan(); }
    const t0 = performance.now(), budget = first ? 1e9 : 1.5; if (pending.length) first = false;   // lần quét đầu (đang vào game): đăng ký hết ngay
    while (pending.length && performance.now() - t0 < budget) { const o = pending.pop(); delete o.userData._pq; register(o); }   // ≤ 1,5 ms/khung
    lastDt = dt; if (job || splitQ.length) splitStep();
    camera.getWorldPosition(cam);
    // Portal / Zone Occlusion Culling (nội thất kín → ẩn 100% ngoại cảnh qua layers; ngoài trời → ẩn vùng sau vật cản lớn)
    const acLoaded = !!(ctx.academy && ctx.academy.loaded);
    if (acLoaded !== lastAcLoaded) { lastAcLoaded = acLoaded; scan(); }
    const ind = indoorState(), ik = ind ? ind.key : null;
    if (ind && ik === indoorKey && (indoorCheckT += dt) > 0.25) {
      indoorCheckT = 0; applyIndoor(ind);
    }
    if (ik !== indoorKey || (ind && scene.children.length !== indoorScLen)) {
      indoorCheckT = 0; indoorKey = ik; curIndoor = ind;
      if (hadOutdoorOcc) { for (const o of occOutdoor) setOccHide(o, false); occOutdoor = []; hadOutdoorOcc = false; }
      if (ind) applyIndoor(ind); else clearIndoor();
    }
    if (!ind) updateOutdoorOcc(dt);
    if ((tCheck += dt) >= 0.2) {   // độ cao camera: 0,2 s/lần
      tCheck = 0; const g = ctx.terrain ? Math.max(ctx.terrain.heightAt(cam.x, cam.z), CFG.island.waterLevel) : 0;
      ctx.camAlt = cam.y - g; ctx.high = ctx.camAlt > HIGH && !ctx.underwater;   // terrain.js/vehicles: LOD theo độ cao
    }
    fogByAlt(dt);
    // hạt (Points) đang "cất" dưới đất (mọi điểm y < −50: bụi chân, bọt nước, tia lửa… lúc không dùng) → không vẽ; tính lại khi vị trí đổi
    for (let i = pts.length - 1; i >= 0; i--) { const e = pts[i], o = e.o; if (!o.parent || o.userData._sc !== scanId) { o.userData._pfOut = 1; pts[i] = pts[pts.length - 1]; pts.pop(); continue; }
      const A = o.geometry.attributes.position; if (!A || A.version === e.ver && !e.dirty) continue; e.ver = A.version;
      const W = o.matrixWorld.elements, n = Math.min(A.count, o.geometry.drawRange.count); let low = n > 0;
      for (let j = 0; j < n && low; j++) if (W[1] * A.getX(j) + W[5] * A.getY(j) + W[9] * A.getZ(j) + W[13] > -50) low = false;
      if (low !== e.h) { e.h = low; hide(o, low); } }
    for (let i = ins.length - 1; i >= 0; i--) { const e = ins[i], o = e.o; if (!o.parent || o.userData._sc !== scanId) { o.userData._pfOut = 1; ins[i] = ins[ins.length - 1]; ins.pop(); continue; } const h = e.far || o.count === 0; if (h !== e.h) { e.h = h; hide(o, h); } }
    if (!list.length) return;
    const k = (ctx.underwater ? 0.5 : ctx.high ? 1 / PHI : 1) * (ctx.perfScale || 1);   // dưới nước nhìn gần hơn; bay cao/chất lượng thấp: ẩn sớm hơn
    let n = Math.ceil(list.length * Math.min(1, dt / 0.2));   // phần danh sách tỉ lệ thời gian: mỗi vật ~0,2 s xét 1 lần dù FPS cao/thấp
    while (n-- > 0 && list.length) {
      if (cur >= list.length) cur = 0;
      const i = cur++, e = list[i], o = e.o;
      if (!o.parent || o.userData._sc !== scanId) { hide(o, false); setOccHide(o, false); o.userData._pfOut = 1; list.splice(i, 1); cur--; continue; }   // vật đã bị gỡ khỏi cảnh (cả khi cả nhóm cha bị gỡ: lần quét gần nhất không thấy)
      if (e.kind === 'iset') { if (o.count) e.far = nearInst(e) > Math.max(e.min, FAR_K * e.r) * k; continue; }
      const d = near(o);
      if (e.kind === 'inst') { e.far = d > Math.max(FAR_MIN, FAR_K * e.r) * k; continue; }
      if (e.kind === 'outline') hide(o, d > OUTLINE_D * k);
      else if (e.kind === 'skin') hide(o, d > FAR_K * k);
      else hide(o, d > Math.max(FAR_MIN, FAR_K * e.r) * k);
    }
  }
  return { update, scan, list, frozen, splitQ, occluders, occStats, get occCount() { return curIndoor ? indoorHidden.length : occOutdoor.length; } };
}
