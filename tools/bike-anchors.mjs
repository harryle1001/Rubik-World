// bike-anchors.mjs — xuất mốc chuẩn 20 xe đạp (hệ xe: mét, Y lên, đầu xe +Z) để dựng vỏ Blender khớp khung xương bikes.js.
// Dùng: node tools/bike-anchors.mjs [thư mục ra = docs/bike-anchors]
//   → anchors.json (mỗi xe: yên, tay nắm, đùi đĩa, tâm + bán kính từng bánh, trục lái, chân chống, khung bao)
//   → NN-ref.obj  (hình xe code hiện tại, chân chống dựng, mỗi phần 1 object: frame/steer/wheelK/crank/stand) — nhập vào Blender làm khuôn tỉ lệ
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { BIKES, makeBike } from '../client/js/island/bikes.js';

const out = process.argv[2] || 'docs/bike-anchors';
mkdirSync(out, { recursive: true });
const r3 = v => [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)];
const all = {};
for (let id = 0; id < BIKES.length; id++) {
  const b = makeBike(id), g = b.group, S = BIKES[id];
  if (b.stand) b.stand.rotation.x = 0;
  g.updateMatrixWorld(true);
  const w = p => r3(p.clone().applyMatrix4(b.ride.hand.matrixWorld));
  const box = new THREE.Box3().setFromObject(g);
  all[String(id).padStart(2, '0')] = {
    ten: S.name, xuat_xu: S.from, tris_code: b.tris,
    yen: r3(new THREE.Vector3(0, b.mode.seat + 0.44, b.mode.seatZ - 0.04)),
    tay_nam: b.ride.hands.map(w),
    dui_dia: r3(b.crank.position),
    banh: b.wheels.map((x, k) => ({ node: 'wheel' + k, tam: r3(x.m.position), r: +x.r.toFixed(4), scale: +x.m.scale.x.toFixed(3) })),
    truc_lai: b.ride.steer ? r3(b.ride.steer.position) : null,
    chan_chong: b.stand ? r3(b.stand.position) : null,
    khung_bao: { min: r3(box.min), max: r3(box.max) },
  };
  // OBJ tham chiếu: mỗi phần một object (bỏ lưới viền)
  const ref = new THREE.Group();
  const take = (name, root, deep) => {
    const grp = new THREE.Group(); grp.name = name;
    const add = o => { if (o.isMesh && !o.userData.outline) { const m = new THREE.Mesh(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material); m.name = name; grp.add(m); } };
    if (deep) root.traverse(o => { if (o === root || !o.userData.outline) add(o); }); else for (const c of root.children) if (c.isMesh && !b.wheels.some(x => x.m === c)) add(c);
    ref.add(grp);
  };
  take('frame', g, false);
  if (b.ride.steer) take('steer', b.ride.steer, true);
  b.wheels.forEach((x, k) => { const grp = new THREE.Group(); grp.name = 'wheel' + k; const m = new THREE.Mesh(x.m.geometry.clone().applyMatrix4(x.m.matrixWorld)); m.name = 'wheel' + k; grp.add(m); ref.add(grp); });
  take('crank', b.crank, true);
  if (b.stand) take('stand', b.stand, true);
  writeFileSync(join(out, `${String(id).padStart(2, '0')}-ref.obj`), new OBJExporter().parse(ref));
}
writeFileSync(join(out, 'anchors.json'), JSON.stringify(all, null, 1));
console.log(`Đã xuất ${Object.keys(all).length} xe → ${out}`);
