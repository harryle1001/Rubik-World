// c3d-props.js — Nạp 8 vật chính dựng bằng Blender theo concept Flow (Draco GLB trong client/assets/models/c3d/)
// qua GLTFLoader + DRACOLoader (models.js), giữ nguyên va chạm và tối ưu draw call (≤ 8 draw call tổng).
import * as THREE from 'three';
import { loadModel } from './models.js';
import { PLAZA_C, TOWN_Y } from './layout.js';

// 8 vật đặt theo vòng cung mở quanh bãi cỏ phía tây-nam bùng binh Quảng trường (không che cổng, không đè đường)
const SPECS = [
  { id: '01-toa-truong',    dx: -36, dz: -26, rotY: 0.45,  scale: 1.0, shadow: true,  solid: true,  camDist: 18 },
  { id: '02-hai-dang',      dx: -42, dz:  14, rotY: 0.65,  scale: 1.0, shadow: true,  solid: true,  camDist: 16 },
  { id: '03-xe-dap',        dx: -18, dz:  10, rotY: 0.90,  scale: 1.0, shadow: false, solid: false, camDist: 3.2 },
  { id: '04-cong-truong',   dx: -34, dz:  -6, rotY: 1.57,  scale: 1.0, shadow: true,  solid: false, camDist: 11 },
  { id: '05-ghe-cong-vien', dx: -21, dz:   4, rotY: 1.15,  scale: 1.0, shadow: false, solid: true,  camDist: 3.8 },
  { id: '06-cay-dua',       dx: -26, dz:  16, rotY: 0.30,  scale: 1.0, shadow: true,  solid: true,  camDist: 7.5 },
  { id: '07-quay-hang',     dx: -24, dz: -13, rotY: 0.85,  scale: 1.0, shadow: true,  solid: true,  camDist: 5.5 },
  { id: '08-thuyen-buom',   dx: -32, dz:  24, rotY: 0.50,  scale: 1.0, shadow: true,  solid: true,  camDist: 5.8 },
];

export function createC3dProps(ctx, school) {
  const group = new THREE.Group();
  group.name = 'c3d-8vat';
  const items = {};
  let resolveReady;
  const ready = new Promise(r => { resolveReady = r; });
  const api = ctx.c3dProps = { group, items, ready, loaded: 0, total: SPECS.length };

  const iv = setInterval(() => {
    if (!school.ready) return;
    clearInterval(iv);
    ctx.scene.add(group);
    const [px, pz] = PLAZA_C;
    const hAt = (x, z) => (ctx.terrain ? ctx.terrain.heightAt(x, z) : TOWN_Y);
    Promise.all(SPECS.map(async s => {
      const m = await loadModel('c3d/' + s.id);
      if (!m) return;
      const x = px + s.dx, z = pz + s.dz, y = hAt(x, z);
      m.name = 'c3d-' + s.id;
      m.position.set(x, y, z);
      m.rotation.y = s.rotY;
      m.scale.setScalar(s.scale);
      m.traverse(o => {
        if (o.isMesh) {
          o.castShadow = s.shadow;
          o.receiveShadow = true;
        }
      });
      group.add(m);
      m.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(m);
      if (s.solid && ctx.boxes) {
        ctx.boxes.push({ x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z, top: bb.max.y });
      }
      const center = bb.getCenter(new THREE.Vector3());
      const size = bb.getSize(new THREE.Vector3());
      items[s.id] = { obj: m, pos: [x, y, z], center: [center.x, center.y, center.z], size: [size.x, size.y, size.z], camDist: s.camDist };
      api.loaded++;
    })).finally(() => resolveReady(api));
  }, 400);

  return api;
}
