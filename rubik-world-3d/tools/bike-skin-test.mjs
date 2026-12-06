// bike-skin-test.mjs — kiểm bộ mặc vỏ (bike-skins.js) không cần trình duyệt: vỏ giả đặt trong HỆ XE phải nằm đúng chỗ sau khi gắn
// vào nhóm code (bánh, lái, đùi đĩa, chân chống dựng), và hình code bị ẩn. Dùng: node tools/bike-skin-test.mjs
import * as THREE from 'three';
import { BIKES, makeBike } from '../client/js/island/bikes.js';
import { __setSkin } from '../client/js/island/bike-skins.js';
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('SAI:', m); } };
for (let id = 0; id < BIKES.length; id++) {
  const ref = makeBike(id); if (ref.stand) ref.stand.rotation.x = 0; ref.group.updateMatrixWorld(true);
  const want = {}, sc = new THREE.Group();
  const mk = (name, p) => { const o = new THREE.Group(); o.name = name; const m = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01).translate(...p)); o.add(m); sc.add(o); want[name] = new THREE.Vector3(...p); };
  mk('frame', [0, 0.7, 0]);
  ref.wheels.forEach((w, k) => mk('wheel' + k, w.m.getWorldPosition(new THREE.Vector3()).toArray()));
  if (ref.ride.steer) mk('steer', ref.ride.hands[0].clone().applyMatrix4(ref.ride.steer.matrixWorld).toArray());
  mk('crank', ref.crank.position.toArray().map((v, i) => v + [0.15, 0, 0.17][i]));
  if (ref.stand) mk('stand', ref.stand.position.toArray().map((v, i) => v + [0.1, -0.2, -0.05][i]));
  __setSkin(id, sc);
  const b = makeBike(id);
  ok(b.skinned, `xe ${id} chưa mặc vỏ`);
  if (b.stand) b.stand.rotation.x = 0;   // dựng chân chống như lúc đỗ
  b.group.updateMatrixWorld(true);
  for (const [name, p] of Object.entries(want)) {
    let part = null; b.group.traverse(o => { if (o.name === 'skin-' + name) part = o; });
    ok(part, `xe ${id} thiếu skin-${name}`); if (!part) continue;
    const c = new THREE.Box3().setFromObject(part.children[0]).getCenter(new THREE.Vector3());
    ok(c.distanceTo(p) < 1e-3, `xe ${id} ${name} lệch ${c.distanceTo(p).toFixed(4)} m`);
  }
  let codeVisible = 0; b.group.traverse(o => { if (o.isMesh && o.visible && !o.userData.outline && !/^skin-/.test(o.parent?.name || '') && o.material?.visible !== false) { let p = o, inSkin = false; while (p) { if (/^skin-/.test(p.name)) inSkin = true; p = p.parent; } if (!inSkin) codeVisible++; } });
  ok(codeVisible === 0, `xe ${id} còn ${codeVisible} lưới code hiện`);
}
console.log(`${n - fail}/${n} đạt`); process.exit(fail ? 1 : 0);
