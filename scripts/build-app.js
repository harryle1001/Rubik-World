// build-app.js — Đóng gói & tách mã Đảo Rubik 3D bằng esbuild:
//   1) Gói + nén + tách chunk nạp lười vào client/dist/ (dùng chung cho web server/index.js và Capacitor www/)
//   2) Tạo client/dist/ocean.html và danh sách precache client/dist/sw-manifest.js cho sw.js
//   3) Đóng gói thư mục www/ cho Capacitor (iOS/Android) trừ khi truyền --web
// Chạy: node scripts/build-app.js [--web]
//       ISLAND_SERVER=https://ten-server-cua-ban npm run app:build
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), CLIENT = path.join(ROOT, 'client'), DIST = path.join(CLIENT, 'dist'), OUT = path.join(ROOT, 'www');
const SERVER = process.env.ISLAND_SERVER || 'https://truong-rubik.onrender.com';
const WEB_ONLY = process.argv.includes('--web');

function loadEsbuild() {
  try { return require('esbuild'); } catch {}
  const npxRoot = path.join(process.env.LOCALAPPDATA || '', 'npm-cache', '_npx');
  if (fs.existsSync(npxRoot)) {
    for (const d of fs.readdirSync(npxRoot)) {
      const p = path.join(npxRoot, d, 'node_modules', 'esbuild');
      if (fs.existsSync(p)) return require(p);
    }
  }
  const cacheDir = path.join(ROOT, 'node_modules');
  execFileSync('npx', ['--yes', 'esbuild', '--version'], { stdio: 'ignore', shell: true });
  if (fs.existsSync(npxRoot)) {
    for (const d of fs.readdirSync(npxRoot)) {
      const p = path.join(npxRoot, d, 'node_modules', 'esbuild');
      if (fs.existsSync(p)) return require(p);
    }
  }
  throw new Error('Không tìm thấy esbuild (cài npm i -D esbuild)');
}

async function buildBundle() {
  const esbuild = loadEsbuild();
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  const threePlugin = {
    name: 'three-importmap',
    setup(b) {
      b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(ROOT, 'node_modules/three/build/three.module.js') }));
      b.onResolve({ filter: /^three\/addons\// }, args => ({
        path: path.join(ROOT, 'node_modules/three/examples/jsm', args.path.slice('three/addons/'.length)),
      }));
    },
  };

  const res = await esbuild.build({
    entryPoints: [path.join(CLIENT, 'js/ocean.js')],
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    target: ['es2022', 'chrome90', 'safari15'],
    outdir: DIST,
    entryNames: '[name]',
    chunkNames: 'chunk-[hash]',
    metafile: true,
    plugins: [threePlugin],
    logLevel: 'silent',
  });

  // 1) ocean.html bản đã đóng gói + modulepreload các chunk tĩnh của entry để tải song song ngay từ vòng 1
  const entryOut = res.metafile.outputs[Object.keys(res.metafile.outputs).find(k => k.endsWith('/ocean.js') || k.endsWith('\\ocean.js'))];
  const entryImports = (entryOut?.imports || []).filter(i => i.kind === 'import-statement').map(i => '/' + path.relative(CLIENT, i.path).replace(/\\/g, '/'));
  const preloads = ['/dist/ocean.js', ...entryImports].map(u => `<link rel="modulepreload" href="${u}">`).join('\n');
  let html = fs.readFileSync(path.join(CLIENT, 'ocean.html'), 'utf8');
  html = html.replace(/<script type="importmap">[\s\S]*?<\/script>\s*/i, '');
  html = html.replace('<script type="module" src="/js/ocean.js"></script>', `${preloads}\n<script type="module" src="/dist/ocean.js"></script>`);
  fs.writeFileSync(path.join(DIST, 'ocean.html'), html);

  // 2) Danh sách precache cho sw.js (ocean.js + static imports + shell + asset cốt lõi; không kéo 4,2 MB books-text lúc cài SW)
  const distFiles = ['/dist/ocean.js', ...entryImports];
  const hash = crypto.createHash('sha1').update(Object.keys(res.metafile.outputs).sort().join('|') + '|' + fs.statSync(path.join(DIST, 'ocean.js')).size).digest('hex').slice(0, 8);
  const coreAssets = [
    '/', '/ocean.html', '/offline.html', '/manifest.webmanifest',
    '/icons/logo.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png',
    '/lib/three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js',
    '/lib/three/examples/jsm/libs/draco/gltf/draco_decoder.wasm',
    '/assets/models/hero-rogue-rig.glb',
    '/assets/tex/ground-detail.webp',
    '/assets/tex/ground-detail.jpg',
    '/js/island/data/quiz-bank.json',
    ...distFiles,
  ].filter(u => {
    if (u === '/') return true;
    if (u.startsWith('/lib/three/')) return fs.existsSync(path.join(ROOT, 'node_modules/three', u.slice('/lib/three/'.length)));
    return fs.existsSync(path.join(CLIENT, u));
  });
  fs.writeFileSync(
    path.join(DIST, 'sw-manifest.js'),
    `self.__SW_CACHE = 'dao-rubik-${hash}';\nself.__SW_PRECACHE = ${JSON.stringify(coreAssets, null, 2)};\n`
  );

  const outputs = Object.entries(res.metafile.outputs).map(([k, v]) => ({ file: path.basename(k), kb: +(v.bytes / 1024).toFixed(1) }));
  const totalKB = outputs.reduce((s, o) => s + o.kb, 0).toFixed(1);
  console.log(`Đã đóng gói esbuild vào client/dist/ (${outputs.length} file, tổng ${totalKB} KB thô; ocean.js = ${outputs.find(o => o.file === 'ocean.js')?.kb} KB)`);
}

function buildCapacitor() {
  fs.rmSync(OUT, { recursive: true, force: true });
  const copy = (from, to) => fs.cpSync(path.join(ROOT, from), path.join(OUT, to), { recursive: true });
  copy('client', '');
  for (const f of ['school', 'world-2d.html', 'js/island']) fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
  for (const f of ['examples/jsm/libs/draco/gltf'])
    copy(path.join('node_modules/three', f), path.join('lib/three', f));
  copy('node_modules/socket.io/client-dist/socket.io.min.js', 'lib/socket.io.min.js');
  let html = fs.readFileSync(path.join(DIST, 'ocean.html'), 'utf8');
  html = html.replace('<script type="module" src="/dist/ocean.js">', `<script>window.ISLAND_SERVER = ${JSON.stringify(SERVER)};</script>\n<script type="module" src="/dist/ocean.js">`);
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  fs.rmSync(path.join(OUT, 'sw.js'), { force: true });
  console.log('Đã đóng gói vào www/ · server multiplayer:', SERVER);
}

buildBundle().then(() => { if (!WEB_ONLY) buildCapacitor(); }).catch(e => { console.error(e); process.exit(1); });
