// traverse/course.js — BÃI TẬP GREYBOX (chỉ dựng khi kiểm thử: ?traverse hoặc tools/traverse-test.mjs): khối hộp/rào/tường để thử leo mép,
// nhảy rào, thang… theo đúng quy tắc "greybox trước, làm đẹp sau". Một làn dọc +x, mỗi vật cách nhau 5 m.
import * as THREE from 'three';

export function buildCourse(ctx, X, Z, y0) {
  const g = new THREE.Group(); g.name = 'tr-course'; ctx.scene.add(g);
  const mat = c => new THREE.MeshLambertMaterial({ color: c });
  const box = (x0, x1, z0, z1, h, col, solid = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), mat(col)); m.position.set(X + (x0 + x1) / 2, y0 + h / 2, Z + (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; m.name = 'tr-box'; g.add(m);
    if (solid) ctx.boxes.push({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1, top: y0 + h });
    return m;
  };
  box(3, 5, -1, 1, 0.6, '#9bc49b'); box(8, 10, -1, 1, 1.0, '#8fb7d6'); box(13, 15, -1, 1, 1.6, '#d6b98f'); box(18, 20, -1, 1, 2.2, '#d68f8f');
  box(23.94, 24.06, -1.5, 1.5, 0.9, '#c8a46a', false);   // rào gỗ thấp: chỉ lưới va chạm chung (collide.js) chặn → nhảy qua được
  box(28.85, 29.15, -1.5, 1.5, 1.5, '#a0a0a0', false);   // tường cao 1,5 m: không nhảy qua được
  box(34, 37, -1.5, 1.5, 5, '#b9a0d6');                  // tháp 5 m: lên bằng thang
  return { g, X, Z, y0, tower: { x: X + 34, z: Z, top: y0 + 5 } };
}
