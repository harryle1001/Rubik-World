// gltf-loader.js — Khởi tạo và dùng chung một bộ giải mã Draco, Meshopt, KTX2/Basis cho mọi GLTFLoader.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { texPlugin, ktx2Plugin, setTexRenderer } from './gltf-tex.js';

export const dracoLoader = new DRACOLoader().setDecoderPath('/lib/three/examples/jsm/libs/draco/gltf/');
export const ktx2Loader = new KTX2Loader().setTranscoderPath('/lib/three/examples/jsm/libs/basis/');
let detectedRenderer = null;

export function initGltfLoaders(renderer) {
  if (renderer && detectedRenderer !== renderer) {
    setTexRenderer(renderer);
    ktx2Loader.detectSupport(renderer);
    detectedRenderer = renderer;
  }
  return ktx2Loader;
}

export function createGLTFLoader(extraPlugins = []) {
  const loader = new GLTFLoader()
    .setDRACOLoader(dracoLoader)
    .setMeshoptDecoder(MeshoptDecoder)
    .setKTX2Loader(ktx2Loader);
  for (const plugin of extraPlugins) loader.register(plugin);
  return loader.register(texPlugin).register(ktx2Plugin);
}

export const gltfLoader = createGLTFLoader();
