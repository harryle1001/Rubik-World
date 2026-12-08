// build-app.js — Đóng gói JS (esbuild splitting → client/dist/) & đóng gói Đảo Rubik 3D vào thư mục www/ cho Capacitor (app iOS/Android).
// Chạy: node scripts/build-app.js --dist   (chỉ đóng gói client/dist/)
//       ISLAND_SERVER=https://ten-server-cua-ban npm run app:build   (server dùng cho multiplayer)
// Mọi file (three.js, model, âm thanh) nằm sẵn trong app nên chơi được khi không có mạng.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'www'), DIST = path.join(ROOT, 'client', 'dist');
const SERVER = process.env.ISLAND_SERVER || 'https://truong-rubik.onrender.com';

function buildDist() {
  fs.rmSync(DIST, { recursive: true, force: true });
  const args = [
    'client/js/ocean.js',
    '--bundle', '--splitting', '--format=esm', '--minify',
    '--outdir=client/dist',
    '--external:three', '--external:three/*',
    '--chunk-names=chunks/[name]-[hash]',
  ];
  try {
    const esbuild = require('esbuild');
    esbuild.buildSync({
      entryPoints: [path.join(ROOT, 'client/js/ocean.js')],
      bundle: true, splitting: true, format: 'esm', minify: true,
      outdir: DIST, external: ['three', 'three/*'],
      chunkNames: 'chunks/[name]-[hash]',
    });
  } catch {
    execFileSync('npx', ['--no-install', 'esbuild', ...args], { cwd: ROOT, stdio: 'inherit', shell: true });
  }
  const files = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else files.push(p); } };
  walk(DIST);
  const oceanKB = Math.round(fs.statSync(path.join(DIST, 'ocean.js')).size / 1024);
  console.log(`Đã đóng gói client/dist/ (${files.length} file, ocean.js ${oceanKB} KB raw)`);
}

buildDist();
if (process.argv.includes('--dist')) process.exit(0);

fs.rmSync(OUT, { recursive: true, force: true });
const copy = (from, to) => fs.cpSync(path.join(ROOT, from), path.join(OUT, to), { recursive: true });
copy('client', '');
for (const f of ['school', 'world-2d.html']) fs.rmSync(path.join(OUT, f), { recursive: true, force: true });   // game 2D chỉ lưu trữ trong repo, không vào app
for (const f of ['build/three.module.js', 'examples/jsm/postprocessing', 'examples/jsm/shaders', 'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/loaders/DRACOLoader.js', 'examples/jsm/libs/meshopt_decoder.module.js', 'examples/jsm/libs/draco/gltf', 'examples/jsm/utils/BufferGeometryUtils.js', 'examples/jsm/utils/SkeletonUtils.js', 'examples/jsm/geometries/ConvexGeometry.js'])
  copy(path.join('node_modules/three', f), path.join('lib/three', f));
copy('node_modules/socket.io/client-dist/socket.io.min.js', 'lib/socket.io.min.js');
// trang mở đầu của app = đảo 3D; gắn địa chỉ server multiplayer
let html = fs.readFileSync(path.join(ROOT, 'client/ocean.html'), 'utf8');
html = html.replace('<script type="importmap">', `<script>window.ISLAND_SERVER = ${JSON.stringify(SERVER)};</script>\n<script type="importmap">`);
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.rmSync(path.join(OUT, 'sw.js')); // app đã có sẵn file, không cần service worker
console.log('Đã đóng gói vào www/ · server multiplayer:', SERVER);
