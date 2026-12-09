// Kiểm tra matrix của SkinnedMesh trước, trong và sau render xa gốc.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFloatingOrigin } from '../client/js/island/streaming/floating-origin.js';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera();
const mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
mesh.position.set(5500, 0, 0);
scene.add(mesh);
scene.updateMatrixWorld(true);
const original = mesh.matrixWorld.clone();
const inverse = mesh.bindMatrixInverse.clone();
const fo = createFloatingOrigin({ scene, camera });
fo.update(mesh.position);
fo.beginRender();
const product = new THREE.Matrix4().multiplyMatrices(mesh.bindMatrixInverse, mesh.matrixWorld);
assert.ok(product.equals(new THREE.Matrix4()), 'inverse xương phải khớp matrixWorld đã dịch');
assert.notEqual(mesh.matrixWorld.elements[12], original.elements[12]);
fo.endRender();
assert.ok(mesh.matrixWorld.equals(original), 'khôi phục matrixWorld');
assert.ok(mesh.bindMatrixInverse.equals(inverse), 'khôi phục inverse xương');
console.log('PASS: ma trận SkinnedMesh khi dịch gốc và khôi phục');

// Kiểm tra vị trí đỉnh đã skin trong toạ độ thế giới, kể cả khi xương chuyển động.
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute([1, 0, 0], 3));
geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([0, 0, 0, 0], 4));
geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0], 4));
const actor = new THREE.SkinnedMesh(geometry, new THREE.MeshBasicMaterial());
const bone = new THREE.Bone();
actor.add(bone);
actor.position.set(5500, 2, -4180);
scene.add(actor);
scene.updateMatrixWorld(true);
actor.bind(new THREE.Skeleton([bone]));
bone.rotation.y = 1 / 1.61803;
scene.updateMatrixWorld(true);
const vertex = () => actor.applyBoneTransform(0, new THREE.Vector3(1, 0, 0)).applyMatrix4(actor.matrixWorld);
const before = vertex();
fo.update(actor.position);
fo.beginRender();
const during = vertex();
assert.ok(during.distanceTo(before.clone().sub(fo.origin)) < 1e-6, 'đỉnh có xương phải dịch đúng bằng gốc render');
fo.endRender();
assert.ok(vertex().distanceTo(before) < 1e-6, 'đỉnh có xương phải trở về vị trí ban đầu');
console.log('PASS: đỉnh nhân vật có xương đang chuyển động giữ vị trí khi dịch và khôi phục gốc');
