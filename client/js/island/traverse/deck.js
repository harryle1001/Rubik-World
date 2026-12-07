// traverse/deck.js — ĐỨNG VỮNG TRÊN VẬT ĐỘNG: phà, ghe đánh cá, thuyền buồm, ca nô của đội tàu (sea/fleet.js).
// Mỗi boong = hình chữ nhật trong hệ toạ độ CỤC BỘ của tàu (đo từ lưới model bằng tia, không nhập tay) → người chơi đứng trên boong
// được giữ toạ độ cục bộ: tàu chạy/quay/nhấp nhô sóng thì người đi theo (late(): sau khi tàu di chuyển trong khung) → không trượt,
// không trễ khung; vẫn tự do đi lại trên boong, mép boong có thành chắn (nhảy lên thì qua được: nhảy xuống biển bơi).
// Mặt đi nối vào chuỗi ctx.groundExtra → rơi/nhảy xuống boong, leo mép boong từ dưới nước (ledge.js) đều chạy sẵn.
import * as THREE from 'three';

const KINDS = { ferry: { sx: 0.92, sz: 0.96 }, ghe: { sx: 0.9, sz: 0.9 }, sailA: { sx: 0.9, sz: 0.9 }, sailB: { sx: 0.9, sz: 0.9 }, speed: { sx: 0.9, sz: 0.9 } };   // phần hộp bao được dò sàn

export function createDecks(ctx, T) {
  const pl = ctx.player, decks = T.decks = [];
  const _v = new THREE.Vector3(), _inv = new THREE.Matrix4(), ray = new THREE.Raycaster(), _b = new THREE.Box3();
  let fleet = null, frame = 0, ride = null; const local = new THREE.Vector3();

  // đo boong 1 loại tàu: lưới ô 0,5 m trong hộp bao model (hệ cục bộ tàu); mỗi ô bắn 1 tia thẳng đứng → mặt NGỬA thấp nhất = sàn
  // có khoảng trống ≥ 1,1 m phía trên (lòng phà, sàn cabin, sàn ghe trên lớp ván…); không có → ô chặn (cabin kín, ngoài mạn)
  const CS = 0.6;
  function measure(kind) {
    const parts = fleet.parts[kind]; if (!parts || !parts.length) return null;
    const box = new THREE.Box3(), meshes = [], down = new THREE.Vector3(0, -1, 0), n = new THREE.Vector3();
    for (const p of parts) { const g = p.im.geometry; if (!g.boundingBox) g.computeBoundingBox(); _b.copy(g.boundingBox).applyMatrix4(p.local); box.union(_b);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.matrixAutoUpdate = false; m.matrix.copy(p.local); m.matrixWorld.copy(p.local); meshes.push(m); }
    const K = KINDS[kind], cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, hx = (box.max.x - box.min.x) / 2 * K.sx, hz = (box.max.z - box.min.z) / 2 * K.sz;
    const x0 = cx - hx, z0 = cz - hz, nx = Math.max(1, Math.round(2 * hx / CS)), nz = Math.max(1, Math.round(2 * hz / CS)), grid = new Float32Array(nx * nz).fill(NaN);
    let ok = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      ray.set(_v.set(x0 + (i + 0.5) * CS, box.max.y + 5, z0 + (j + 0.5) * CS), down);
      const hits = ray.intersectObjects(meshes, false); let f = null, k = -1;
      for (let q = hits.length - 1; q >= 0; q--) { const h = hits[q]; if (h.point.y < box.min.y + 0.1) continue;   // từ dưới lên: mặt ngửa đầu tiên có khoảng trống ≥ 1,1 m phía trên
        if (h.face && n.copy(h.face.normal).transformDirection(h.object.matrixWorld).y > 0.7 && (q === 0 || hits[q - 1].point.y >= h.point.y + 1.1)) { f = h.point.y; k = q; break; } }
      if (f == null) continue;   // không có sàn đứng được (cabin kín, ngoài mạn)
      grid[j * nx + i] = f; ok++;
    }
    for (const m of meshes) m.material.dispose();
    return ok ? { x0, x1: x0 + nx * CS, z0, z1: z0 + nz * CS, nx, nz, grid, y: box.min.y } : null;
  }
  const cell = (d, lx, lz) => { const i = Math.floor((lx - d.x0) / CS), j = Math.floor((lz - d.z0) / CS); return i < 0 || j < 0 || i >= d.nx || j >= d.nz ? NaN : d.grid[j * d.nx + i]; };
  function attach() {
    fleet = ctx.sea && ctx.sea.fleet; if (!fleet || !fleet.parts) return false;
    let missing = false;
    for (const kind in KINDS) {
      if (decks.some(d => d.kind === kind)) continue;
      const list = fleet.byKind[kind]; if (!list) continue;
      const m = measure(kind);
      if (!m) { missing = true; continue; }
      for (const v of list) decks.push({ kind, v, ...m, inv: new THREE.Matrix4(), f: -1 });
      if (!(ctx.loading && ctx.loading.veil)) return false; // 1 loại tàu / khung khi đang chơi → tránh khựng 600 ms dồn cả 5 loại vào 1 khung
    }
    return !missing;
  }
  // nghịch đảo ma trận tàu (tính 1 lần/khung/tàu khi cần)
  const invOf = d => { if (d.f !== frame) { d.inv.copy(d.v.mat).invert(); d.f = frame; } return d.inv; };
  const near = (d, x, z) => { const v = d.v; return v.vis !== false && (x - v.x) ** 2 + (z - v.z) ** 2 < ((v.K && v.K.len) || 20) ** 2; };
  // cao độ boong (thế giới) tại (x, z) nếu nằm trên boong d
  function deckY(d, x, z) {
    _v.set(x, d.v.y + 1, z).applyMatrix4(invOf(d)); const h = cell(d, _v.x, _v.z); if (h !== h) return null;
    _v.y = h; return _v.applyMatrix4(d.v.mat).y;
  }
  const prevG = ctx.groundExtra;
  ctx.groundExtra = (x, z, y) => {
    let h = prevG ? prevG(x, z, y) : -99;
    for (const d of decks) { if (!near(d, x, z)) continue; const q = deckY(d, x, z); if (q != null && q > h && (y == null || q <= y + 1.1)) h = q; }
    return h;
  };

  let tries = 0, ready = false, lastH = 0;
  return T.use({
    get ride() { return ride; },
    pre() {
      frame++;
      if (!ready && (++tries % 6) === 1) ready = attach();
    },
    // cuối khung (sau khi người chơi đi): đang đứng trên boong nào → lưu toạ độ cục bộ; giữ trong thành boong
    post() {
      const P = pl.pos; let on = null;
      if (!pl.vehicle && !(T.act && T.act.name !== 'mantle')) for (const d of decks) { if (!near(d, P.x, P.z)) continue; const q = deckY(d, P.x, P.z), same = ride && ride.d === d; if (q != null && P.y - q > (same ? -0.9 : -0.4) && P.y - q < (same ? 1.6 : 0.4)) { on = d; break; } }   // đang đứng trên boong này: bước lên bậc / nhảy tại chỗ vẫn bám (trước: lệch > 0,4 m là rời → phà chạy mất, người rơi xuống biển)
      // thành boong: đang đứng trên boong mà bước ra ô không sàn (ngoài mạn, vào cabin kín) → giữ lại chỗ cũ; nhảy (vy > 0) thì qua được
      if (!on && ride && ride.l && pl.vy <= 0.5 && !T.act) { const d = ride.d; local.copy(P).applyMatrix4(invOf(d)); const h = cell(d, local.x, local.z);
        if (h !== h && Math.abs(local.y - cell(d, ride.l.x, ride.l.z)) < 0.4 && local.distanceToSquared(ride.l) < 4) { _v.copy(ride.l).applyMatrix4(d.v.mat); P.x = _v.x; P.z = _v.z; P.y = _v.y; on = d; } }   // < 2 m: bước ra mép (máy chậm ~5 khung/s chạy được > 1 m/khung; dịch chuyển xa thì thôi)
      if (on !== (ride && ride.d)) { ride = on ? { d: on } : null; if (on) lastH = on.v.h; T.onDeck = on ? on.kind : null; }
      if (ride) { local.copy(P).applyMatrix4(invOf(ride.d)); ride.l = local.clone(); }
    },
    // sau khi tàu di chuyển (ocean.js gọi sau sea.update): đặt lại người theo boong — không trượt, không trễ khung
    late() {
      if (!ride || pl.vehicle) return; const d = ride.d;
      _v.copy(ride.l).applyMatrix4(d.v.mat); const dx = _v.x - pl.pos.x, dz = _v.z - pl.pos.z;
      if (dx * dx + dz * dz > 25) { ride = null; return; }   // tàu nhảy cóc (dịch chuyển/tua) → thôi bám
      const dy = pl.grounded ? _v.y - pl.pos.y : 0; pl.pos.x = _v.x; pl.pos.z = _v.z; pl.pos.y += dy;
      pl.root.position.x += dx; pl.root.position.y += dy; pl.root.position.z += dz;
      let dh = d.v.h - lastH; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); lastH = d.v.h;
      if (Math.abs(dh) > 1e-5) { pl.setRot(pl.rot + dh); pl.cam.yaw += dh; pl.root.rotation.y = pl.rot; }   // tàu quay → người + camera quay theo
    },
  });
}
