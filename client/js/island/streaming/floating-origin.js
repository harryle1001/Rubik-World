// streaming/floating-origin.js — Floating Origin cho thế giới mở > 2 km (giảm sai số Float32 GPU).
// Hệ toạ độ logic (player.pos, terrain.heightAt, collide, physics, net) giữ nguyên Float64 chính xác.
// Khi nhân vật cách gốc render hiện tại > 2000 m (2 km), gốc render dịch theo bội số CELL_SIZE (110 m).
// Trước khi vẽ (post.render), scene.position & camera.position dịch tạm theo -origin rồi khôi phục sau khi vẽ.
import * as THREE from 'three';
import { CELL_SIZE, ORIGIN_HYSTERESIS, ORIGIN_THRESHOLD } from './constants.js';

export function createFloatingOrigin(ctx) {
  const { scene, camera } = ctx;
  const origin = new THREE.Vector3(0, 0, 0);
  const savedCam = new THREE.Vector3();
  const thresholdSq = ORIGIN_THRESHOLD * ORIGIN_THRESHOLD;
  const returnSq = (ORIGIN_THRESHOLD - ORIGIN_HYSTERESIS) ** 2;
  let shiftCount = 0;
  let shiftedNow = false;
  let syncedOrigin = false;
  const listeners = new Set();

  function syncTerrainOrigin() {
    if (ctx.terrain && ctx.terrain.setOrigin) ctx.terrain.setOrigin(origin);
    if (ctx.terrain && ctx.terrain.water && ctx.terrain.water.setOrigin) {
      ctx.terrain.water.setOrigin(origin, ctx.player ? ctx.player.pos : null);
    }
    syncedOrigin = true;
  }

  function snapCoord(v) {
    return Math.round(v / CELL_SIZE) * CELL_SIZE;
  }

  function update(pos) {
    if (!pos) return false;
    const dx = pos.x - origin.x;
    const dz = pos.z - origin.z;
    const dy = pos.y - origin.y;
    const d2 = dx * dx + dz * dz;
    const needXZ = d2 > thresholdSq || ((origin.x !== 0 || origin.z !== 0) && (pos.x * pos.x + pos.z * pos.z) < returnSq);
    const needY = Math.abs(dy) > ORIGIN_THRESHOLD || (origin.y !== 0 && Math.abs(pos.y) < ORIGIN_THRESHOLD - ORIGIN_HYSTERESIS);
    if (!needXZ && !needY) return false;

    const nx = (pos.x * pos.x + pos.z * pos.z) < returnSq ? 0 : snapCoord(pos.x);
    const nz = (pos.x * pos.x + pos.z * pos.z) < returnSq ? 0 : snapCoord(pos.z);
    const ny = Math.abs(pos.y) < ORIGIN_THRESHOLD - ORIGIN_HYSTERESIS ? 0 : snapCoord(pos.y);

    if (nx === origin.x && ny === origin.y && nz === origin.z) return false;

    const deltaX = nx - origin.x;
    const deltaY = ny - origin.y;
    const deltaZ = nz - origin.z;
    origin.set(nx, ny, nz);
    shiftCount++;
    syncTerrainOrigin();

    if (typeof dispatchEvent === 'function') {
      dispatchEvent(new CustomEvent('island:origin-shift', {
        detail: { origin: origin.clone(), delta: { x: deltaX, y: deltaY, z: deltaZ }, shiftCount },
      }));
    }
    for (const fn of listeners) {
      try { fn(origin, deltaX, deltaY, deltaZ); } catch (e) { console.warn('[floating-origin]', e); }
    }
    return true;
  }

  const shiftStack = [];
  const shiftedObjs = [];

  function beginRender() {
    if (!syncedOrigin) syncTerrainOrigin();
    if (origin.x === 0 && origin.y === 0 && origin.z === 0) {
      shiftedNow = false;
      return;
    }
    // Cập nhật ma trận thế giới bình thường 1 lần trước khi dịch chuyển tạm (bỏ qua vật đã đóng băng)
    scene.updateMatrixWorld(false);
    scene.matrixWorldAutoUpdate = false;

    shiftedNow = true;
    ctx._foShift = true;
    savedCam.copy(camera.position);
    camera.position.sub(origin);
    camera.updateMatrixWorld(true);

    const ox = origin.x, oy = origin.y, oz = origin.z;
    scene.position.set(-ox, -oy, -oz);
    scene.matrix.makeTranslation(-ox, -oy, -oz);
    scene.matrixWorld.copy(scene.matrix);
    scene.matrixWorldNeedsUpdate = false;

    // Dịch trực tiếp cột tịnh tiến matrixWorld của các node đang hiển thị — tránh duyệt updateMatrixWorld(true) 2 lần/khung
    shiftedObjs.length = 0;
    shiftStack.length = 0;
    const top = scene.children;
    for (let i = 0; i < top.length; i++) if (top[i].visible) shiftStack.push(top[i]);
    while (shiftStack.length) {
      const o = shiftStack.pop();
      const e = o.matrixWorld.elements;
      e[12] -= ox; e[13] -= oy; e[14] -= oz;
      // SkinnedMesh ở chế độ attached cần inverse tương ứng với matrixWorld
      // đã dịch; renderer không gọi updateMatrixWorld khi auto-update bị tắt.
      if (o.isSkinnedMesh && o.bindMode === THREE.AttachedBindMode) {
        o.bindMatrixInverse.copy(o.matrixWorld).invert();
      }
      shiftedObjs.push(o);
      const ch = o.children;
      for (let i = 0; i < ch.length; i++) if (ch[i].visible) shiftStack.push(ch[i]);
    }

    syncTerrainOrigin();
  }

  function endRender() {
    if (!shiftedNow) return;
    shiftedNow = false;
    ctx._foShift = false;
    camera.position.copy(savedCam);
    camera.updateMatrixWorld(true);

    const ox = origin.x, oy = origin.y, oz = origin.z;
    for (let i = 0; i < shiftedObjs.length; i++) {
      const e = shiftedObjs[i].matrixWorld.elements;
      e[12] += ox; e[13] += oy; e[14] += oz;
      const o = shiftedObjs[i];
      if (o.isSkinnedMesh && o.bindMode === THREE.AttachedBindMode) {
        o.bindMatrixInverse.copy(o.matrixWorld).invert();
      }
    }
    shiftedObjs.length = 0;

    scene.position.set(0, 0, 0);
    scene.matrix.identity();
    scene.matrixWorld.identity();
    scene.matrixWorldNeedsUpdate = false;
    scene.matrixWorldAutoUpdate = true;
  }

  return {
    origin,
    update,
    beginRender,
    endRender,
    onShift: fn => { listeners.add(fn); return () => listeners.delete(fn); },
    isActive: () => origin.x !== 0 || origin.y !== 0 || origin.z !== 0,
    worldToRender: (out, v) => out.copy(v).sub(origin),
    renderToWorld: (out, v) => out.copy(v).add(origin),
    stats: () => ({
      active: origin.x !== 0 || origin.y !== 0 || origin.z !== 0,
      origin: [origin.x, origin.y, origin.z],
      shiftCount,
      threshold: ORIGIN_THRESHOLD,
    }),
  };
}
