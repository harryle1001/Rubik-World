// academy/alley-merge.js — GỘP MODEL CC0 TĨNH THÀNH ÍT DRAW CALL cho Phố Phép Thuật.
// mergeModels(list, root) — list: Map(tên model → [{ m: Matrix4, c: Color }]) (hoặc { geo: BufferGeometry, col } cho hình phụ trợ).
// Mọi phần dùng chung 1 texture (vd. colormap Kenney Fantasy Town) → 1 lưới; phần không texture → 1 lưới màu đỉnh.
// Màu nhuộm từng bản sao + màu vật liệu gốc → thuộc tính màu đỉnh; toạ độ UV đã nhân sẵn phép biến đổi texture (meshopt).
// opts.shadow(tên) → true: lưới đổ bóng riêng (tường/mái), còn lại không đổ bóng. Trả về mảng Mesh đã thêm vào root.
import * as THREE from 'three';
import { loadModel } from '../models.js';

const hashCv = document.createElement('canvas'); hashCv.width = hashCv.height = 8;
function texKey(map) {                       // nhận dạng ảnh texture bằng 8×8 điểm ảnh (texture trùng nhau giữa các file .glb)
  if (map.userData.mk) return map.userData.mk;
  let k = 'u' + map.uuid;
  try { const g = hashCv.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, 8, 8); g.drawImage(map.image, 0, 0, 8, 8); k = (map.image.width || 0) + ':' + Array.from(g.getImageData(0, 0, 8, 8).data).join(','); } catch (e) {}
  return (map.userData.mk = k);
}

export async function mergeModels(list, root, opts = {}) {
  const names = [...list.keys()], srcs = await Promise.all(names.map(n => (list.get(n).geo ? null : loadModel(n))));
  const groups = new Map();                   // khoá → { mat, parts: [{ geo, mw, items, base, uvm }] }
  const add = (key, mat, part) => { if (!groups.has(key)) groups.set(key, { mat, parts: [] }); groups.get(key).parts.push(part); };
  const out = [], M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3(), uv = new THREE.Vector3(), col = new THREE.Color();
  const CHUNK_V = 700, CHUNK_I = 1800;

  function* buildSteps() {
    for (let i = 0; i < names.length; i++) {
      const name = names[i], L = list.get(name), sh = opts.shadow ? !!opts.shadow(name) : false;
      if (L.geo) { add('flat' + sh, null, { geo: L.geo, mw: new THREE.Matrix4(), items: L.items, base: new THREE.Color(L.col || '#fff'), sh }); continue; }
      const src = srcs[i]; if (!src) continue;
      src.updateMatrixWorld(true);
      if (L.fit) {                              // L.fit = chiều cao mong muốn (m): chuẩn hoá cỡ, đặt đáy model ở gốc, tâm giữa
        const b = new THREE.Box3().setFromObject(src), k = L.fit / Math.max(1e-4, b.max.y - b.min.y), c = b.getCenter(new THREE.Vector3());
        src.position.set(-c.x * k, -b.min.y * k, -c.z * k); src.scale.setScalar(k); src.updateMatrixWorld(true);
        yield;
      }
      src.traverse(o => {
        if (!o.isMesh) return;
        const mat = o.material, map = mat.map;
        let uvm = null; if (map) { map.updateMatrix(); uvm = map.matrix.clone(); }
        add((map ? 'tex' + texKey(map) : 'flat') + sh, map ? mat : null, { name, geo: o.geometry, mw: o.matrixWorld.clone(), items: L, base: mat.color.clone(), uvm, sh });
      });
    }
    for (const [key, G] of groups) {
      yield;
      let nv = 0, ni = 0;
      for (const p of G.parts) { const c = p.geo.attributes.position.count, k = p.geo.index ? p.geo.index.count : c; nv += c * p.items.length; ni += k * p.items.length; }
      if (!nv) continue;
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), clr = new Float32Array(nv * 3), uvs = G.mat ? new Float32Array(nv * 2) : null;
      const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      if (nv > 4000) yield;
      let ov = 0, oi = 0, work = 0;
      for (const p of G.parts) {
        const P = p.geo.attributes.position, VC = p.geo.attributes.color, Nn = p.geo.attributes.normal, U = p.geo.attributes.uv, I = p.geo.index, cnt = P.count;
        // Giải mã thuộc tính nguồn 1 lần cho mỗi model (tránh fromBufferAttribute/convertBufferAttribute lặp theo từng bản sao với model nén meshopt)
        let sp = !P.isInterleavedBufferAttribute && !P.normalized && P.itemSize === 3 ? P.array : null;
        if (!sp) { sp = new Float32Array(cnt * 3); for (let j = 0; j < cnt; j++) { v.fromBufferAttribute(P, j); const j3 = j * 3; sp[j3] = v.x; sp[j3 + 1] = v.y; sp[j3 + 2] = v.z; if (++work >= CHUNK_V) { work = 0; yield; } } }
        let sn = Nn && !Nn.isInterleavedBufferAttribute && !Nn.normalized && Nn.itemSize === 3 ? Nn.array : null;
        if (Nn && !sn) { sn = new Float32Array(cnt * 3); for (let j = 0; j < cnt; j++) { n.fromBufferAttribute(Nn, j); const j3 = j * 3; sn[j3] = n.x; sn[j3 + 1] = n.y; sn[j3 + 2] = n.z; if (++work >= CHUNK_V) { work = 0; yield; } } }
        let sc = VC && !VC.isInterleavedBufferAttribute && !VC.normalized && VC.itemSize === 3 ? VC.array : null;
        if (VC && !sc) { sc = new Float32Array(cnt * 3); for (let j = 0; j < cnt; j++) { const j3 = j * 3; sc[j3] = VC.getX(j); sc[j3 + 1] = VC.getY(j); sc[j3 + 2] = VC.getZ(j); if (++work >= CHUNK_V) { work = 0; yield; } } }
        let su = uvs && U && !U.isInterleavedBufferAttribute && !U.normalized && U.itemSize === 2 ? U.array : null;
        if (uvs && U && !su) { su = new Float32Array(cnt * 2); for (let j = 0; j < cnt; j++) { const j2 = j * 2; su[j2] = U.getX(j); su[j2 + 1] = U.getY(j); if (++work >= CHUNK_V) { work = 0; yield; } } }
        const fastI = I && !I.isInterleavedBufferAttribute ? I.array : null;
        const um = p.uvm ? p.uvm.elements : null;
        for (const it of p.items) {
          M.multiplyMatrices(it.m, p.mw); N.getNormalMatrix(M);
          const me = M.elements, ne = N.elements;
          const m0 = me[0], m1 = me[1], m2 = me[2], m4 = me[4], m5 = me[5], m6 = me[6], m8 = me[8], m9 = me[9], m10 = me[10], m12 = me[12], m13 = me[13], m14 = me[14];
          const n0 = ne[0], n1 = ne[1], n2 = ne[2], n3 = ne[3], n4 = ne[4], n5 = ne[5], n6 = ne[6], n7 = ne[7], n8 = ne[8];
          col.copy(p.base); if (it.c) col.multiply(it.c);
          const cr = col.r, cg = col.g, cb = col.b;
          for (let j = 0; j < cnt; j++) {
            const o3 = (ov + j) * 3, j3 = j * 3, j2 = j * 2;
            const px = sp[j3], py = sp[j3 + 1], pz = sp[j3 + 2];
            pos[o3] = m0 * px + m4 * py + m8 * pz + m12;
            pos[o3 + 1] = m1 * px + m5 * py + m9 * pz + m13;
            pos[o3 + 2] = m2 * px + m6 * py + m10 * pz + m14;
            if (sn) {
              const nx = sn[j3], ny = sn[j3 + 1], nz = sn[j3 + 2];
              const rx = n0 * nx + n3 * ny + n6 * nz, ry = n1 * nx + n4 * ny + n7 * nz, rz = n2 * nx + n5 * ny + n8 * nz;
              const len = Math.hypot(rx, ry, rz) || 1;
              nor[o3] = rx / len; nor[o3 + 1] = ry / len; nor[o3 + 2] = rz / len;
            }
            if (sc) { clr[o3] = cr * sc[j3]; clr[o3 + 1] = cg * sc[j3 + 1]; clr[o3 + 2] = cb * sc[j3 + 2]; }
            else { clr[o3] = cr; clr[o3 + 1] = cg; clr[o3 + 2] = cb; }
            if (su) {
              const u0 = su[j2], u1 = su[j2 + 1], o2 = (ov + j) * 2;
              if (um) { uvs[o2] = um[0] * u0 + um[3] * u1 + um[6]; uvs[o2 + 1] = um[1] * u0 + um[4] * u1 + um[7]; }
              else { uvs[o2] = u0; uvs[o2 + 1] = u1; }
            }
            if (++work >= CHUNK_V) { work = 0; yield; }
          }
          if (I) {
            const icnt = I.count;
            for (let j = 0; j < icnt; j++) {
              idx[oi + j] = (fastI ? fastI[j] : I.getX(j)) + ov;
              if (++work >= CHUNK_I) { work = 0; yield; }
            }
            oi += icnt;
          } else {
            for (let j = 0; j < cnt; j++) {
              idx[oi + j] = ov + j;
              if (++work >= CHUNK_I) { work = 0; yield; }
            }
            oi += cnt;
          }
          ov += cnt;
        }
      }
      yield;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(clr, 3));
      if (uvs) geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
      yield;
      let mat;
      if (G.mat) { mat = G.mat.clone(); mat.color.set(0xffffff); const t = G.mat.map.clone(); t.userData.own = 1; t.offset.set(0, 0); t.repeat.set(1, 1); t.rotation = 0; t.center.set(0, 0); t.updateMatrix(); t.needsUpdate = true; mat.map = t; }
      else mat = opts.flatMat ? opts.flatMat() : new THREE.MeshLambertMaterial();
      mat.vertexColors = true;
      const mesh = new THREE.Mesh(geo, mat); mesh.name = 'alley-merged-' + (G.mat ? 'tex' : 'flat') + (G.parts[0].sh ? '-sh' : ''); mesh.userData.models = [...new Set(G.parts.map(p => p.name))];
      mesh.castShadow = G.parts[0].sh; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      root.add(mesh); out.push(mesh);
    }
  }

  if (opts.slice) { await opts.slice(buildSteps()); return out; }
  const gen = buildSteps(); let t0 = performance.now();
  while (!gen.next().done) {
    if (performance.now() - t0 > 2.5) {
      await (typeof requestAnimationFrame === 'function' ? new Promise(r => requestAnimationFrame(r)) : new Promise(r => setTimeout(r, 0)));
      t0 = performance.now();
    }
  }
  return out;
}
