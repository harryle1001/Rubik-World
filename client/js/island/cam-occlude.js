// cam-occlude.js — Dò đoạn điểm nhìn → camera xem có tường/mái/vòm/cây che không (dùng chung: player.js, mg/host.js).
// Nhẹ cho điện thoại:
// - chỉ giữ vật TĨNH, TO (bán kính bao ≥ 1 m) trong 55 m quanh điểm nhìn; dựng lại danh sách khi đi xa ≥ 13 m (Fibonacci);
// - mỗi mesh tĩnh (kể cả khối gộp trường, nhà… hàng chục nghìn tam giác) được lập cây BVH một lần → mỗi tia chỉ thử vài chục tam giác;
//   cây lập trong toạ độ CỤC BỘ của lưới, tia đổi sang toạ độ cục bộ → vật di chuyển (xe, thuyền, cửa…) không phải lập lại cây mỗi khung;
// - mặt đất/nước bỏ qua (camera đã tự nâng trên mặt đất); vật mỏng (người, cột đèn…) bỏ qua → camera không co giật khi đi ngang.
import * as THREE from 'three';

const R = 55, MOVE = 13, MIN_R = 1, LEAF = 8, SKIP_NAME = /ground|ocean|water|sky/i;

const _bv = new THREE.Vector3();
// BVH nhỏ (tam giác toạ độ cục bộ của lưới, chia đôi theo trục dài nhất tại trung bình tâm) — lập 1 lần cho mỗi lưới (đổi geometry → lập lại)
function* buildIndexGen(o, sliced) {
  const g = o.geometry, pos = g.attributes.position, idx = g.index, n = ((idx ? idx.count : pos.count) / 3) | 0;
  const P = new Float32Array(n * 9), Cn = new Float32Array(n * 3), ids = new Uint32Array(n), v = _bv;
  for (let t = 0; t < n; t++) {
    ids[t] = t;
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(pos, idx ? idx.getX(t * 3 + k) : t * 3 + k);
      const b = t * 9 + k * 3; P[b] = v.x; P[b + 1] = v.y; P[b + 2] = v.z; Cn[t * 3] += v.x / 3; Cn[t * 3 + 1] += v.y / 3; Cn[t * 3 + 2] += v.z / 3;
    }
    if (sliced && (t & 1023) === 1023) yield;
  }
  const M = 2 * n + 1, box = new Float32Array(M * 6), L = new Int32Array(M), S0 = new Int32Array(M), N = new Int32Array(M); let nn = 0;
  const stS = new Int32Array(256), stE = new Int32Array(256), stP = new Int32Array(256);
  let sp = 0; stS[0] = 0; stE[0] = n; stP[0] = -1; sp = 1;
  while (sp) {
    sp--; const s = stS[sp], e = stE[sp], p = stP[sp], id = nn++;
    if (p >= 0) L[p] = id;   // con phải của cha p (với p pushed trước con phải, id của con trái là p + 1)
    let a0 = Infinity, a1 = Infinity, a2 = Infinity, b0 = -Infinity, b1 = -Infinity, b2 = -Infinity, c0 = Infinity, c1 = Infinity, c2 = Infinity, d0 = -Infinity, d1 = -Infinity, d2 = -Infinity;
    for (let i = s; i < e; i++) {
      const t = ids[i];
      for (let k = 0; k < 9; k += 3) { const x = P[t * 9 + k], y = P[t * 9 + k + 1], z = P[t * 9 + k + 2]; if (x < a0) a0 = x; if (x > b0) b0 = x; if (y < a1) a1 = y; if (y > b1) b1 = y; if (z < a2) a2 = z; if (z > b2) b2 = z; }
      const x = Cn[t * 3], y = Cn[t * 3 + 1], z = Cn[t * 3 + 2]; if (x < c0) c0 = x; if (x > d0) d0 = x; if (y < c1) c1 = y; if (y > d1) d1 = y; if (z < c2) c2 = z; if (z > d2) d2 = z;
    }
    const q = id * 6; box[q] = a0; box[q + 1] = a1; box[q + 2] = a2; box[q + 3] = b0; box[q + 4] = b1; box[q + 5] = b2;
    if (e - s <= LEAF) { L[id] = -1; S0[id] = s; N[id] = e - s; }
    else {
      const ax = d0 - c0 >= d1 - c1 && d0 - c0 >= d2 - c2 ? 0 : d1 - c1 >= d2 - c2 ? 1 : 2;
      let sum = 0; for (let i = s; i < e; i++) sum += Cn[ids[i] * 3 + ax]; const mid = sum / (e - s);
      let i = s, j = e - 1; while (i <= j) { if (Cn[ids[i] * 3 + ax] < mid) i++; else { const t = ids[i]; ids[i] = ids[j]; ids[j--] = t; } }
      if (i === s || i === e) i = (s + e) >> 1;
      // đẩy con phải trước (liên kết L[id]), rồi con trái (nhảy thẳng vào id + 1 ở lượt sau!)
      stS[sp] = i; stE[sp] = e; stP[sp] = id; sp++;
      stS[sp] = s; stE[sp] = i; stP[sp] = -1; sp++;
    }
    if (sliced && (nn & 255) === 0) yield;
  }
  return { P, ids, box, L, S0, N, stack: new Int32Array(128), g };
}
function buildIndex(o) { const it = buildIndexGen(o, false); for (;;) { const r = it.next(); if (r.done) return r.value; } }

export function createCamOcclude(ctx) {
  const rc = new THREE.Raycaster(), ray = rc.ray, list = [], at = new THREE.Vector3(1e9, 0, 0), sp = new THREE.Sphere(), dir = new THREE.Vector3(), hits = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), hit = new THREE.Vector3(), idxOf = new WeakMap();
  const lray = new THREE.Ray(), inv = new THREE.Matrix4(), _e = new THREE.Vector3();   // tia trong toạ độ cục bộ của lưới
  let n0 = -1, skipRoot = null;
  // mái có thể mờ dần khi vào nhà (transparent nhưng còn đặc) → vẫn tính; nước/hạt/kính mờ (depthWrite tắt hoặc mờ < 0,6) thì bỏ
  const solid = m => m && m.visible !== false && !(m.transparent && (m.depthWrite === false || m.opacity < 0.6));
  // danh sách mục: { o, x, y, z, r (hình cầu bao thế giới), k: 1 mesh thường · 2 bản sao InstancedMesh (m) }
  const _m = new THREE.Matrix4(), matPools = [[], []]; let poolFlip = 0, genSeq = 0;
  // dựng danh sách: generator (yield từng bước) → lần đầu chạy hết ngay; sau đó chạy dần lúc rảnh (ctx.slice), dùng danh sách cũ trong lúc chờ
  function* rebuildGen(c) {
    const seq = ++genSeq, pool = matPools[poolFlip ^= 1]; let matIdx = 0;
    const getMat = () => { if (matIdx >= pool.length) pool.push(new THREE.Matrix4()); return pool[matIdx++]; };
    at.copy(c); n0 = ctx.scene.children.length; const out = [], cands = [], stack = [ctx.scene];
    const add = (o, k, i, m) => { if (sp.radius >= MIN_R && sp.center.distanceTo(c) < sp.radius + R) out.push({ o, k, i, m, x: sp.center.x, y: sp.center.y, z: sp.center.z, r: sp.radius }); };
    let visN = 0;
    while (stack.length) {
      const o = stack.pop();
      if (!o.visible || o === skipRoot || o.userData.noCamOcc) continue;
      for (let i = o.children.length - 1; i >= 0; i--) stack.push(o.children[i]);
      if (++visN % 250 === 0) { yield; if (seq !== genSeq) return; }
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry || SKIP_NAME.test(o.name)) continue;
      if (Array.isArray(o.material) ? !o.material.every(solid) : !solid(o.material)) continue;
      if (o.isInstancedMesh && o.count > 377) continue;
      cands.push(o);
    }
    let n = 0;
    for (const o of cands) {
      if (++n % 55 === 0) { yield; if (seq !== genSeq) return; }
      if (!o.parent) continue;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) {   // từng cây/đá riêng: lọc bằng hình cầu của chính bản sao
        o.getMatrixAt(i, _m); const m = getMat().multiplyMatrices(o.matrixWorld, _m); sp.copy(o.geometry.boundingSphere).applyMatrix4(m); add(o, 2, i, m);
      } else { sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); add(o, 1); }
    }
    if (seq !== genSeq) return;
    list.length = 0; for (const e of out) list.push(e);
  }
  let busy = null;
  function rebuild(c) {
    if (!list.length || !ctx.slice || at.x > 1e8) { busy = null; const it = rebuildGen(c); while (!it.next().done); return; }   // lần đầu / đổi nhóm bỏ qua: cần ngay
    if (busy) return; const it = busy = rebuildGen(c); ctx.slice(it).finally(() => { if (busy === it) busy = null; });
  }
  // cây BVH cho lưới lớn: cắt lát lúc rảnh (ctx.slice); chưa có thì tạm bỏ qua vật đó vài khung (trước: lập ngay 1 khung → 50–320 ms)
  const indexQ = new Set();
  const indexSoon = o => {
    const g = o.geometry; if (indexQ.has(g)) return; indexQ.add(g);
    if (ctx.slice) {
      let res = null;
      function* run() { res = yield* buildIndexGen(o, true); }
      ctx.slice(run()).then(() => { indexQ.delete(g); if (res && (!idxOf.get(g) || idxOf.get(g).g !== g)) idxOf.set(g, res); }).catch(() => { indexQ.delete(g); });
    } else ctx.idle(() => { indexQ.delete(g); if (!idxOf.get(g) || idxOf.get(g).g !== g) idxOf.set(g, buildIndex(o)); });
  };
  // tia qua BVH: bỏ nhánh có hộp bao không chạm tia hoặc xa hơn điểm chạm tốt nhất
  //   lray.direction = phần tuyến tính của M⁻¹ nhân hướng thế giới (không chuẩn hoá) → tham số t dọc tia cục bộ = khoảng cách thế giới
  function bvhHit(I, far) {
    const ray = lray, { P, ids, box, L, S0, N, stack } = I, ox = ray.origin.x, oy = ray.origin.y, oz = ray.origin.z, ix = 1 / ray.direction.x, iy = 1 / ray.direction.y, iz = 1 / ray.direction.z;
    let best = far, sp = 0; stack[sp++] = 0;
    while (sp) {
      const id = stack[--sp], q = id * 6;
      let t0 = (box[q] - ox) * ix, t1 = (box[q + 3] - ox) * ix; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; }
      let u0 = (box[q + 1] - oy) * iy, u1 = (box[q + 4] - oy) * iy; if (u0 > u1) { const t = u0; u0 = u1; u1 = t; }
      if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1;
      let w0 = (box[q + 2] - oz) * iz, w1 = (box[q + 5] - oz) * iz; if (w0 > w1) { const t = w0; w0 = w1; w1 = t; }
      if (w0 > t0) t0 = w0; if (w1 < t1) t1 = w1;
      if (!(t0 <= t1) || t1 < 0 || t0 > best) continue;
      if (L[id] < 0) {
        for (let i = S0[id], e = i + N[id]; i < e; i++) {
          const b = ids[i] * 9; A.set(P[b], P[b + 1], P[b + 2]); B.set(P[b + 3], P[b + 4], P[b + 5]); C.set(P[b + 6], P[b + 7], P[b + 8]);
          if (ray.intersectTriangle(A, B, C, false, hit)) { const d = hit.sub(ray.origin).dot(ray.direction) / ray.direction.lengthSq(); if (d > rc.near && d < best) best = d; }
        }
      } else if (sp < 126) { stack[sp++] = L[id]; stack[sp++] = id + 1; }
    }
    return best;
  }
  let lastFx = 1e9, lastFy = 0, lastFz = 0, lastTx = 0, lastTy = 0, lastTz = 0, lastBest = 0, lastLen = -1;
  return {
    // khoảng trống từ `from` theo hướng tới `to` (tối đa |to − from|); skip: nhóm không tính (người chơi, khu mini game)
    clear(from, to, skip = null) {
      const d = from.distanceTo(to); if (d < 1e-3) return d;
      if (skip !== skipRoot) { skipRoot = skip; at.x = 1e9; lastFx = 1e9; }
      if (at.distanceToSquared(from) > MOVE * MOVE || ctx.scene.children.length !== n0) rebuild(from);
      if (lastLen === list.length && Math.abs(from.x - lastFx) + Math.abs(from.y - lastFy) + Math.abs(from.z - lastFz) < 0.03 && Math.abs(to.x - lastTx) + Math.abs(to.y - lastTy) + Math.abs(to.z - lastTz) < 0.03) return lastBest;
      dir.subVectors(to, from).divideScalar(d); rc.set(from, dir); rc.near = 0.3;
      let best = d; const ox = from.x, oy = from.y, oz = from.z;
      for (let idx = 0; idx < list.length; idx++) {
        const it = list[idx];
        // đoạn thẳng có chạm hình cầu bao? (chiếu tâm lên tia, kẹp trong [0, best])
        const cx = it.x - ox, cy = it.y - oy, cz = it.z - oz, t = Math.max(0, Math.min(best, cx * dir.x + cy * dir.y + cz * dir.z));
        const ex = cx - dir.x * t, ey = cy - dir.y * t, ez = cz - dir.z * t; if (ex * ex + ey * ey + ez * ez > it.r * it.r) continue;
        const o = it.o; if (!o.visible || !solid(Array.isArray(o.material) ? o.material[0] : o.material)) continue;   // mái đang mờ (người chơi trong nhà)
        const g = o.geometry;
        let I = idxOf.get(g); if (I && I.g !== g) I = null;   // đổi lưới → lập lại cây
        if (!I) { const nt = (g.index ? g.index.count : g.attributes.position.count) / 3; if (ctx.idle && nt > 2048) { indexSoon(o); continue; } idxOf.set(g, I = buildIndex(o)); }   // lưới nhỏ: lập ngay (rẻ)
        inv.copy(it.k === 2 ? it.m : o.matrixWorld).invert(); lray.origin.copy(from).applyMatrix4(inv); lray.direction.copy(_e.copy(from).add(dir)).applyMatrix4(inv).sub(lray.origin);
        best = bvhHit(I, best);
      }
      lastFx = from.x; lastFy = from.y; lastFz = from.z; lastTx = to.x; lastTy = to.y; lastTz = to.z; lastBest = best; lastLen = list.length;
      return best;
    },
    reset() { at.x = 1e9; lastFx = 1e9; },
  };
}
