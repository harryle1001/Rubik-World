// floating-origin.js — Hệ quy chiếu trôi (Floating Origin) cho thế giới mở rộng (±5000 m+ không rung đỉnh / mất chính xác mediump).
// Nguyên lý:
//  - Toàn bộ logic thế giới (player.pos, terrain.heightAt, colliders, boxes, net, world-map) giữ toạ độ THẾ GIỚI (float64).
//  - scene.position = -ctx.origin, camera.position = world - ctx.origin → mọi ma trận render & shader đều quanh tâm (0,0,0) (≤ 610 m).
//  - Dịch theo bội số 233 m (Fibonacci) mỗi khi người chơi cách tâm render > 610 m (hysteresis lớn, không giật ranh).
//  - Uniform dùng chung ORIGIN_U.uOrigin cho mọi shader cần toạ độ thế giới thực (terrain, weather, ocean-water, arch-tex, dive, ambience).
import * as THREE from 'three';

export const ORIGIN_STEP = 233;   // bước dịch (Fibonacci, m)
export const ORIGIN_LIMIT = 610;  // ngưỡng kích hoạt dịch (Fibonacci, m)

export const ORIGIN = new THREE.Vector3();
export const ORIGIN_U = { uOrigin: { value: ORIGIN } };

const _delta = new THREE.Vector3();

/** Đổi điểm từ toạ độ thế giới → toạ độ render (gần tâm 0). */
export function worldToRender(v, out = new THREE.Vector3()) {
  return out.copy(v).sub(ORIGIN);
}

/** Đổi điểm từ toạ độ render → toạ độ thế giới. */
export function renderToWorld(v, out = new THREE.Vector3()) {
  return out.copy(v).add(ORIGIN);
}

/** Trả vị trí camera theo toạ độ thế giới (không cấp phát nếu truyền out). */
export function camWorld(ctx, out = new THREE.Vector3()) {
  const c = ctx && ctx.camera;
  return c ? out.copy(c.position).add(ORIGIN) : out.set(0, 0, 0);
}

/** Khởi tạo hệ Floating Origin gắn vào ctx (trước khi dựng terrain/player). */
export function createFloatingOrigin(ctx) {
  ORIGIN.set(0, 0, 0);
  const listeners = [];
  const enabled = !(typeof location !== 'undefined' && /[?&]nofo=1\b/.test(location.search));
  ctx.foEnabled = enabled;
  ctx.origin = ORIGIN;
  ctx.originU = ORIGIN_U;
  ctx.worldToRender = worldToRender;
  ctx.renderToWorld = renderToWorld;
  ctx.camWorld = out => camWorld(ctx, out);
  ctx.onOriginShift = fn => {
    if (typeof fn === 'function') listeners.push(fn);
    return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
  };

  /** Kiểm tra khoảng cách tới tâm render; nếu > 610 m thì dịch origin theo bội số 233 m. */
  ctx.updateOrigin = (isTeleport = false) => {
    if (!ctx.foEnabled) return false;
    const p = ctx.player && ctx.player.pos;
    if (!p) return false;
    const dx = p.x - ORIGIN.x, dy = p.y - ORIGIN.y, dz = p.z - ORIGIN.z;
    const farXZ = Math.hypot(dx, dz) > ORIGIN_LIMIT;
    const farY = Math.abs(dy) > ORIGIN_LIMIT;
    if (!farXZ && !farY) return false;

    const nx = farXZ ? Math.round(p.x / ORIGIN_STEP) * ORIGIN_STEP : ORIGIN.x;
    const nz = farXZ ? Math.round(p.z / ORIGIN_STEP) * ORIGIN_STEP : ORIGIN.z;
    const ny = farY ? (Math.abs(p.y) <= ORIGIN_LIMIT ? 0 : Math.round(p.y / ORIGIN_STEP) * ORIGIN_STEP) : ORIGIN.y;
    if (nx === ORIGIN.x && ny === ORIGIN.y && nz === ORIGIN.z) return false;

    _delta.set(nx - ORIGIN.x, ny - ORIGIN.y, nz - ORIGIN.z);
    ORIGIN.set(nx, ny, nz);

    const { scene, camera } = ctx;
    if (scene) {
      scene.position.set(-nx, -ny, -nz);
      scene.updateMatrix();
      scene.matrixWorldNeedsUpdate = true;
      scene.updateMatrixWorld();
    }
    if (camera) camera.position.sub(_delta);

    for (const fn of listeners) {
      try { fn(_delta, ORIGIN, isTeleport); } catch (e) { console.warn('[floating-origin]', e); }
    }
    return true;
  };

  return { origin: ORIGIN, originU: ORIGIN_U, worldToRender, renderToWorld, updateOrigin: ctx.updateOrigin };
}
