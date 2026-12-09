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
