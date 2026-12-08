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
import { PHI, BLOCKS, TOWN_Y, to3 } from './layout.js';
import { C as AC_C, PLAT, CASTLE_L, VALLEY } from './academy/plan.js';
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
        return;
      }
      if (ud.itemR < NOSHADOW_R) o.castShadow = false;
      if (ud.itemR < SMALL_R) keep(list, Object.assign(ie, { kind: 'inst', r: ud.itemR }));
      return;
    }
    if (!g.boundingSphere) g.computeBoundingSphere();
    const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
    if (r < NOSHADOW_R) o.castShadow = false;
    if (r < SMALL_R && !o.isSprite) keep(list, { o, kind: 'small', r });
  }
  // quét: chỉ gom vật CHƯA đăng ký (rẻ); đăng ký (tính hình cầu bao…) tối đa 1,5 ms/khung → không dồn vài chục ms vào 1 khung
  const pending = [];
  // ---- chia khối gộp lớn thành ô (split.js): chạy dần, ≤ 2 ms/khung (lúc màn che vào game: không giới hạn) ----
  const splitQ = []; let job = null, jobO = null, lastDt = 1 / 60;
  function splitStep() {
    const t0 = performance.now(), B = ctx.loading && ctx.loading.veil ? 50 : Math.max(2, lastDt * 100);   // ≤ 1/10 thời gian khung (máy chậm vẫn chia xong trong vài giây)
    while (performance.now() - t0 < B) {
      if (!job) { jobO = splitQ.shift(); if (!jobO) return; if (!jobO.parent || !jobO.userData._fz || !canSplit(jobO)) { jobO.userData._spq = 0; job = null; continue; } job = split(jobO); }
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
  let scanId = 0;
  const scan = () => {
    const id = ++scanId; scene.traverse(o => { const u = o.userData; u._sc = id; if (!u._pf && !u._pq) { u._pq = 1; pending.push(o); } else if (u._pfOut) { u._pfOut = 0; const a = back.get(o); if (a) for (const [arr, e] of a) if (!arr.includes(e)) arr.push(e); } freezeScan(o);
      if (u._sp) { if (u._sp.g) splitCheck(o); } else if (u._fz && !u._spq && o.isMesh && !NOSPLIT && canSplit(o)) { u._spq = 1; splitQ.push(o); } });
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
  function keepTopChild(c, ind) {
    if (!c) return false;
    if (c === ind.group || (ind.name && c.name === ind.name)) return true;
    if (ctx.player && c === ctx.player.root) return true;
    if (ctx.intro && ctx.intro.open && c.name === 'intro') return true;
    if (c.isLight || (c.userData && c.userData.keepIndoor)) return true;
    if (ind.schoolFloor !== undefined && c.position.x > 660 && c.position.x < 1080 && c.position.z > 670 && c.position.z < 750) return true;
    if (!c.name && c.isGroup && ctx.player && c.position.distanceToSquared(ctx.player.pos) < 64) return true;
    return false;
  }
  function clearIndoor() {
    for (const o of indoorHidden) setOccHide(o, false);
    indoorHidden = []; _lastCam.x = 1e9;
  }
  function applyIndoor(ind) {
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
    if (x1 - x0 < 2 || y1 - y0 < 2 || z1 - z0 < 2) return;
    occluders.push({ kind, x0, y0, z0, x1, y1, z1, cx: (x0 + x1) * 0.5, cy: (y0 + y1) * 0.5, cz: (z0 + z1) * 0.5 });
  }
  function ensureOccluders() {
    if (!occInitTerrain && ctx.terrain) {
      occInitTerrain = true;
      // Học viện Pha Lê: cao nguyên 55 m + tường thành lâu đài + vách Thung lũng Rồng
      const cx = AC_C[0], cz = AC_C[1], CL = CASTLE_L;
      addOcc('academy', cx - 122, 0, cz - 105, cx + 122, PLAT.y - 3, cz + 38);
      const y0 = PLAT.y, y1 = PLAT.y + CL.H - 1;
      addOcc('academy', cx - 115, y0, cz + 30, cx - 8, y1, cz + 38);
      addOcc('academy', cx + 8, y0, cz + 30, cx + 115, y1, cz + 38);
      addOcc('academy', cx - 115, y0, cz - 106, cx - 6, y1, cz - 98);
      addOcc('academy', cx + 6, y0, cz - 106, cx + 115, y1, cz - 98);
      addOcc('academy', cx + 108, y0, cz - 98, cx + 116, y1, cz + 30);
      addOcc('academy', cx - 116, y0, cz - 98, cx - 108, y1, cz - 60);
      addOcc('academy', cx - 116, y0, cz - 50, cx - 108, y1, cz + 30);
      addOcc('academy', cx - 10.5, y0, cz - 89, cx - 9, y1, cz - 55);
      addOcc('academy', cx + 9, y0, cz - 89, cx + 10.5, y1, cz - 55);
      const vx = cx + VALLEY.v, vz = cz + VALLEY.u, vr = VALLEY.r + 3, vm = VALLEY.rim - 3, vy = VALLEY.top - 2;
      addOcc('academy', vx - vm, 0, vz - vm, vx - vr, vy, vz + vm);
      addOcc('academy', vx + vr, 0, vz - vm, vx + vm, vy, vz + vm);
      addOcc('academy', vx - vr, 0, vz - vm, vx + vr, vy, vz - vr);
      // Đồi núi địa hình: lấy mẫu ô 16×16 m bảo toàn (chỉ lấy khối có đáy đỉnh tối thiểu ≥ 7,5 m)
      const H = ctx.terrain.heightAt, S = 16;
      for (let x = -320; x < 320; x += S) for (let z = -320; z < 320; z += S) {
        const mh = Math.min(H(x, z), H(x + S, z), H(x, z + S), H(x + S, z + S), H(x + S * 0.5, z + S * 0.5));
        if (mh >= 7.5) addOcc('terrain', x + 1, 0, z + 1, x + S - 1, mh - 0.8, z + S - 1);
      }
    }
    if (!occInitSchool && ctx.school && ctx.school.ready && ctx.school.RS && ctx.school.RS.R) {
      occInitSchool = true;
      const b0 = BLOCKS[0];
      for (const r of Object.values(ctx.school.RS.R)) {
        if (!r || !r.walls || !r.w || r.x + r.w > b0.x2[1]) continue;
        const hx = r.x + r.w * 0.5, [ax, az] = to3(r.x, r.y, hx), [bx, bz] = to3(r.x + r.w, r.y + r.h, hx);
        const x0 = Math.min(ax, bx) + 1.0, x1 = Math.max(ax, bx) - 1.0, z0 = Math.min(az, bz) + 1.0, z1 = Math.max(az, bz) - 1.0;
        if (x1 - x0 >= 6 && z1 - z0 >= 6) addOcc('town', x0, TOWN_Y + 0.1, z0, x1, TOWN_Y + 3.3, z1);
      }
    }
  }
  const _u0 = new THREE.Vector3(), _u1 = new THREE.Vector3(), _fc = new THREE.Vector3(), _toF = new THREE.Vector3();
  const _ea = new THREE.Vector3(), _eb = new THREE.Vector3(), _fn = new THREE.Vector3(), _fwd = new THREE.Vector3();
  const _qv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const _rays = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const _lastCam = new THREE.Vector3(1e9, 0, 0), _lastFwd = new THREE.Vector3();
  let occOutdoor = [], hadOutdoorOcc = false, occT = 0;
  function makeUmbra(verts, B) {
    let V0 = verts[0], V1 = verts[1], V2 = verts[2], V3 = verts[3];
    _ea.subVectors(V1, V0); _eb.subVectors(V2, V0); _fn.crossVectors(_ea, _eb);
    _u0.subVectors(cam, V0);
    if (_fn.dot(_u0) < 0) { const t = V1; V1 = V3; V3 = t; _fn.negate(); }
    const area = _fn.length(); if (area < 1e-3) return null;
    const n4x = -_fn.x / area, n4y = -_fn.y / area, n4z = -_fn.z / area;
    if (n4x * _u0.x + n4y * _u0.y + n4z * _u0.z > -(camera.near + 0.05)) return null;   // mặt cắt gần chạm mặt tường
    _fc.addVectors(V0, V2).multiplyScalar(0.5);
    _toF.subVectors(_fc, cam); const d2 = _toF.lengthSq(); if (d2 < 1e-4) return null;
    if (area * Math.max(0, (n4x * _toF.x + n4y * _toF.y + n4z * _toF.z) / Math.sqrt(d2)) / d2 < 0.35) return null;   // góc khối nhỏ hơn ~10% khung hình
    const vs = [V0, V1, V2, V3], ns = [];
    for (let i = 0; i < 4; i++) {
      _ea.subVectors(vs[(i + 1) & 3], cam); _eb.subVectors(vs[i], cam);
      const n = new THREE.Vector3().crossVectors(_ea, _eb);
      const L = n.length(); if (L < 1e-6) return null;
      ns.push(n.divideScalar(L));
    }
    const n4 = new THREE.Vector3(n4x, n4y, n4z);
    let full = true;
    for (let k = 0; k < 4 && full; k++) {
      const rk = _rays[k];
      if (n4.dot(rk) <= 0) { full = false; break; }
      for (let i = 0; i < 4; i++) if (ns[i].dot(rk) < 0) { full = false; break; }
    }
    return { V0: V0.clone(), n0: ns[0], n1: ns[1], n2: ns[2], n3: ns[3], n4, kind: B.kind, full };
  }
  const _fcPts = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  function updateOutdoorOcc(dt) {
    ensureOccluders();
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    camera.getWorldDirection(_fwd);
    const dCam = cam.distanceToSquared(_lastCam), dFwd = _fwd.distanceToSquared(_lastFwd);
    occT += dt;
    if (dCam <= 1 && occT < (dCam < 0.04 && dFwd < 1e-4 ? 0.25 : 0.08)) return;
    occT = 0; _lastCam.copy(cam); _lastFwd.copy(_fwd);
    for (let k = 0; k < 4; k++) _rays[k].set(_fcPts[k][0], _fcPts[k][1], 1).unproject(camera).sub(cam).normalize();
    const umbras = [];
    const quad = (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3) => { _qv[0].set(x0, y0, z0); _qv[1].set(x1, y1, z1); _qv[2].set(x2, y2, z2); _qv[3].set(x3, y3, z3); return _qv; };
    for (let i = 0; i < occluders.length; i++) {
      const B = occluders[i];
      if (cam.x > B.x0 - 0.3 && cam.x < B.x1 + 0.3 && cam.y > B.y0 - 0.3 && cam.y < B.y1 + 0.3 && cam.z > B.z0 - 0.3 && cam.z < B.z1 + 0.3) continue;
      const dx = Math.max(B.x0 - cam.x, 0, cam.x - B.x1), dy = Math.max(B.y0 - cam.y, 0, cam.y - B.y1), dz = Math.max(B.z0 - cam.z, 0, cam.z - B.z1);
      if (dx * dx + dy * dy + dz * dz > 144 * 144) continue;
      if (cam.z < B.z0) { const u = makeUmbra(quad(B.x0, B.y0, B.z0, B.x1, B.y0, B.z0, B.x1, B.y1, B.z0, B.x0, B.y1, B.z0), B); if (u) umbras.push(u); }
      else if (cam.z > B.z1) { const u = makeUmbra(quad(B.x0, B.y0, B.z1, B.x1, B.y0, B.z1, B.x1, B.y1, B.z1, B.x0, B.y1, B.z1), B); if (u) umbras.push(u); }
      if (cam.x < B.x0) { const u = makeUmbra(quad(B.x0, B.y0, B.z0, B.x0, B.y0, B.z1, B.x0, B.y1, B.z1, B.x0, B.y1, B.z0), B); if (u) umbras.push(u); }
      else if (cam.x > B.x1) { const u = makeUmbra(quad(B.x1, B.y0, B.z0, B.x1, B.y0, B.z1, B.x1, B.y1, B.z1, B.x1, B.y1, B.z0), B); if (u) umbras.push(u); }
      if (cam.y > B.y1) { const u = makeUmbra(quad(B.x0, B.y1, B.z0, B.x1, B.y1, B.z0, B.x1, B.y1, B.z1, B.x0, B.y1, B.z1), B); if (u) umbras.push(u); }
    }
    if (!umbras.length) {
      if (hadOutdoorOcc) { for (const o of occOutdoor) setOccHide(o, false); occOutdoor = []; hadOutdoorOcc = false; }
      return;
    }
    let fullU = null; for (const u of umbras) if (u.full) { fullU = u; break; }
    const next = [], nextSet = new Set(), pRoot = ctx.player && ctx.player.root;
    const visit = (o, top) => {
      if (!o.visible || o === pRoot || o.isLight) return;
      const isRend = o.isMesh || o.isPoints || o.isLine || o.isSprite;
      const spSplit = o.userData._sp && o.userData._sp.kids;
      if (isRend && !spSplit) {
        let hideIt = false;
        if (!o.frustumCulled) {
          if (fullU) {
            if (!(fullU.kind === 'terrain' && o.name === 'ground') && !(fullU.kind === 'academy' && /^academy/i.test(top.name || ''))) hideIt = true;
          } else if (o.geometry && !/^(ocean|meadow|sky|rain|bolt|bow)/i.test(o.name || '') && o !== (ctx.sky && ctx.sky.dome)) {
            if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
            if (o.geometry.boundingSphere) {
              _s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
              const R = _s.radius;
              for (let i = 0; i < umbras.length; i++) {
                const u = umbras[i];
                if (_u0.subVectors(_s.center, u.V0).dot(u.n4) > R && _u1.subVectors(_s.center, cam).dot(u.n0) > R && u.n1.dot(_u1) > R && u.n2.dot(_u1) > R && u.n3.dot(_u1) > R) { hideIt = true; break; }
              }
            }
          }
        } else {
          let ok = true;
          if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); if (o.boundingSphere) _s.copy(o.boundingSphere); else ok = false; }
          else if (o.isSkinnedMesh && o.boundingSphere) _s.copy(o.boundingSphere);
          else if (o.geometry) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); _s.copy(g.boundingSphere); }
          else if (o.isSprite) { _s.center.set(0, 0, 0); _s.radius = 1; }
          else ok = false;
          if (ok) {
            _s.applyMatrix4(o.matrixWorld);
            const R = _s.radius;
            for (let i = 0; i < umbras.length; i++) {
              const u = umbras[i];
              if (u.full && u.kind === 'terrain' && o.name === 'ground') continue;
              if (_u0.subVectors(_s.center, u.V0).dot(u.n4) > R && _u1.subVectors(_s.center, cam).dot(u.n0) > R && u.n1.dot(_u1) > R && u.n2.dot(_u1) > R && u.n3.dot(_u1) > R) { hideIt = true; break; }
            }
          }
        }
        setOccHide(o, hideIt);
        if (hideIt) { next.push(o); nextSet.add(o); }
      }
      const ch = o.children;
      for (let i = 0; i < ch.length; i++) visit(ch[i], top);
    };
    for (const c of scene.children) visit(c, c);
    for (const o of occOutdoor) if (!nextSet.has(o)) setOccHide(o, false);
    occOutdoor = next; hadOutdoorOcc = next.length > 0;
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
    const ind = indoorState(), ik = ind ? ind.key : null;
    if (ik !== indoorKey || (ind && (scene.children.length !== indoorScLen || (ind.schoolFloor !== undefined && (indoorCheckT += dt) > 0.5)))) {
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
  return { update, scan, list, frozen, splitQ, occluders, get occCount() { return curIndoor ? indoorHidden.length : occOutdoor.length; } };
}
