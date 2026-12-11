#!/usr/bin/env node
/**
 * Kiểm tra toàn bộ bản đồ Tiled (.tmj) trong assets/map-v86/:
 * - Đúng định dạng Tiled orthogonal 16×16 px và kích thước lưới theo φ
 * - Đủ 4 lớp: nen (tilelayer), vat (tilelayer), va-cham (objectgroup), diem (objectgroup)
 * - GID hợp lệ và ảnh tileset tồn tại
 * - Mọi phòng đều có ít nhất 1 `cua` và 1 `loi-ra` trong lớp `diem`
 * - BFS 4 hướng từ `cua`: `va-cham` không chặn đường tới bất kỳ điểm nào trong `diem`
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const DEFAULT_DIR = path.join(REPO_ROOT, 'assets', 'map-v86');

const VALID_DIEM = new Set(['cua', 'giuong', 'bep', 'thung', 'cau-do', 'loi-ra']);
const EXPECTED_SIZES = new Map([
  ['choi.tmj', [10, 6]],
  ['nha-go.tmj', [16, 10]],
  ['nha-2-tang-t1.tmj', [26, 16]],
  ['nha-2-tang-t2.tmj', [26, 16]],
  ['hang-tang-1.tmj', [42, 26]],
  ['hang-tang-2.tmj', [42, 26]],
  ['hang-tang-3.tmj', [42, 26]],
  ['hang-tang-4.tmj', [42, 26]],
  ['hang-tang-5.tmj', [42, 26]],
]);

function getProp(obj, key) {
  if (!Array.isArray(obj.properties)) return undefined;
  const hit = obj.properties.find((p) => p && p.name === key);
  return hit ? hit.value : undefined;
}

function getDiemLoai(obj) {
  return obj.type || obj.class || getProp(obj, 'loai') || obj.name;
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function tileCoordsForObject(obj, tw, th, mapW, mapH) {
  const x0 = Math.max(0, Math.floor(obj.x / tw));
  const y0 = Math.max(0, Math.floor(obj.y / th));
  const x1 = Math.min(mapW - 1, Math.floor(Math.max(obj.x, obj.x + (obj.width || 1) - 0.001) / tw));
  const y1 = Math.min(mapH - 1, Math.floor(Math.max(obj.y, obj.y + (obj.height || 1) - 0.001) / th));
  const out = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      out.push([x, y]);
    }
  }
  return out;
}

export function validateMapFile(filePath) {
  const errors = [];
  const baseName = path.basename(filePath);
  const mapDir = path.dirname(filePath);

  let data;
  try {
    data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    return { file: baseName, ok: false, errors: [`Lỗi đọc/parse JSON: ${err.message}`], stats: null };
  }

  if (data.type !== 'map') errors.push(`type phải là "map", nhận "${data.type}"`);
  if (data.orientation !== 'orthogonal') errors.push(`orientation phải là "orthogonal", nhận "${data.orientation}"`);
  if (data.infinite !== false) errors.push(`infinite phải là false`);
  if (data.tilewidth !== 16 || data.tileheight !== 16) {
    errors.push(`ô phải là 16×16 px, nhận ${data.tilewidth}×${data.tileheight}`);
  }

  const W = data.width;
  const H = data.height;
  if (!Number.isInteger(W) || !Number.isInteger(H) || W <= 0 || H <= 0) {
    errors.push(`kích thước lưới không hợp lệ: ${W}×${H}`);
    return { file: baseName, ok: false, errors, stats: null };
  }
  if (EXPECTED_SIZES.has(baseName)) {
    const [ew, eh] = EXPECTED_SIZES.get(baseName);
    if (W !== ew || H !== eh) {
      errors.push(`kích thước lưới φ sai: cần ${ew}×${eh}, nhận ${W}×${H}`);
    }
  }

  // Tileset checks
  const tilesets = Array.isArray(data.tilesets) ? data.tilesets : [];
  if (tilesets.length === 0) {
    errors.push('thiếu tilesets');
  }
  let maxGid = 0;
  for (const ts of tilesets) {
    let tsObj = ts;
    if (ts.source && !ts.tilecount) {
      const tsPath = path.resolve(mapDir, ts.source);
      if (!fs.existsSync(tsPath)) {
        errors.push(`không tìm thấy tileset ngoài: ${ts.source}`);
        continue;
      }
      tsObj = JSON.parse(fs.readFileSync(tsPath, 'utf8'));
    }
    const first = ts.firstgid || 1;
    const count = tsObj.tilecount || 0;
    maxGid = Math.max(maxGid, first + count - 1);
    if (tsObj.image) {
      const imgPath = path.resolve(mapDir, tsObj.image);
      if (!fs.existsSync(imgPath)) {
        errors.push(`thiếu ảnh tileset: ${tsObj.image}`);
      }
    }
  }

  // Layer checks
  const layers = Array.isArray(data.layers) ? data.layers : [];
  const byName = new Map(layers.map((l) => [l.name, l]));
  for (const req of [
    ['nen', 'tilelayer'],
    ['vat', 'tilelayer'],
    ['va-cham', 'objectgroup'],
    ['diem', 'objectgroup'],
  ]) {
    const [name, type] = req;
    const layer = byName.get(name);
    if (!layer) {
      errors.push(`thiếu lớp "${name}"`);
    } else if (layer.type !== type) {
      errors.push(`lớp "${name}" phải có type "${type}", nhận "${layer.type}"`);
    }
  }

  for (const tlName of ['nen', 'vat']) {
    const tl = byName.get(tlName);
    if (!tl || tl.type !== 'tilelayer') continue;
    if (!Array.isArray(tl.data) || tl.data.length !== W * H) {
      errors.push(`lớp "${tlName}" data.length phải bằng ${W * H}, nhận ${tl.data?.length}`);
      continue;
    }
    for (let i = 0; i < tl.data.length; i++) {
      const gid = tl.data[i];
      if (gid < 0 || (maxGid > 0 && gid > maxGid)) {
        errors.push(`lớp "${tlName}" có GID ngoài phạm vi (${gid}) tại ô ${i}`);
        break;
      }
    }
  }

  const vaChamLayer = byName.get('va-cham');
  const diemLayer = byName.get('diem');
  if (!vaChamLayer || !diemLayer || vaChamLayer.type !== 'objectgroup' || diemLayer.type !== 'objectgroup') {
    return { file: baseName, ok: errors.length === 0, errors, stats: null };
  }

  // Build blocked grid (16x16 tiles)
  const blocked = Array.from({ length: H }, () => Array(W).fill(false));
  const collisions = Array.isArray(vaChamLayer.objects) ? vaChamLayer.objects : [];
  for (const obj of collisions) {
    if (obj.visible === false) continue;
    const ow = obj.width || 0;
    const oh = obj.height || 0;
    if (ow <= 0 || oh <= 0) continue;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (rectsOverlap(x * 16, y * 16, 16, 16, obj.x, obj.y, ow, oh)) {
          blocked[y][x] = true;
        }
      }
    }
  }

  // Check diem objects
  const diems = Array.isArray(diemLayer.objects) ? diemLayer.objects : [];
  const cuas = [];
  const loiRas = [];
  for (const obj of diems) {
    const loai = getDiemLoai(obj);
    if (!VALID_DIEM.has(loai)) {
      errors.push(`điểm "${obj.name || obj.id}" có loại không hợp lệ "${loai}"`);
    }
    if (loai === 'cua') cuas.push(obj);
    if (loai === 'loi-ra') loiRas.push(obj);
  }
  if (cuas.length === 0) errors.push('thiếu điểm `cua` trong lớp `diem`');
  if (loiRas.length === 0) errors.push('thiếu điểm `loi-ra` trong lớp `diem`');

  // BFS from all walkable tiles of `cua`
  const dist = Array.from({ length: H }, () => Array(W).fill(-1));
  const queue = [];
  for (const cua of cuas) {
    const cells = tileCoordsForObject(cua, 16, 16, W, H);
    let anyOpen = false;
    for (const [cx, cy] of cells) {
      if (!blocked[cy][cx]) {
        anyOpen = true;
        if (dist[cy][cx] === -1) {
          dist[cy][cx] = 0;
          queue.push([cx, cy]);
        }
      }
    }
    if (!anyOpen) {
      errors.push(`điểm cua "${cua.name || cua.id}" bị va-cham chặn hoàn toàn`);
    }
  }

  const DIRS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  let head = 0;
  while (head < queue.length) {
    const [x, y] = queue[head++];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      if (blocked[ny][nx] || dist[ny][nx] !== -1) continue;
      dist[ny][nx] = dist[y][x] + 1;
      queue.push([nx, ny]);
    }
  }

  const diemDistances = [];
  for (const obj of diems) {
    const loai = getDiemLoai(obj);
    const cells = tileCoordsForObject(obj, 16, 16, W, H);
    const openCells = cells.filter(([x, y]) => !blocked[y][x]);
    if (openCells.length === 0) {
      errors.push(`điểm ${loai} (${obj.name || obj.id}) nằm trọn trong vùng va-cham`);
      continue;
    }
    let minD = Infinity;
    for (const [x, y] of openCells) {
      if (dist[y][x] !== -1 && dist[y][x] < minD) minD = dist[y][x];
    }
    if (minD === Infinity) {
      errors.push(`BFS không đi tới được điểm ${loai} (${obj.name || obj.id}) tại (${obj.x},${obj.y})`);
    } else {
      diemDistances.push(`${obj.name || loai}:${minD}`);
    }
  }

  let walkableCount = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!blocked[y][x]) walkableCount++;
    }
  }

  return {
    file: baseName,
    ok: errors.length === 0,
    errors,
    stats: {
      size: `${W}x${H}`,
      walkable: walkableCount,
      reachable: queue.length,
      diems: diemDistances,
    },
  };
}

function collectMapFiles(args) {
  if (args.length === 0) {
    if (!fs.existsSync(DEFAULT_DIR)) return [];
    return fs
      .readdirSync(DEFAULT_DIR)
      .filter((f) => f.endsWith('.tmj'))
      .sort()
      .map((f) => path.join(DEFAULT_DIR, f));
  }
  const files = [];
  for (const arg of args) {
    const p = path.resolve(process.cwd(), arg);
    const st = fs.statSync(p);
    if (st.isDirectory()) {
      for (const f of fs.readdirSync(p).filter((n) => n.endsWith('.tmj')).sort()) {
        files.push(path.join(p, f));
      }
    } else {
      files.push(p);
    }
  }
  return files;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const files = collectMapFiles(process.argv.slice(2));
  if (files.length === 0) {
    console.error('Không tìm thấy file .tmj nào để kiểm tra.');
    process.exit(1);
  }
  let failCount = 0;
  for (const f of files) {
    const res = validateMapFile(f);
    if (res.ok) {
      console.log(
        `[DAT] ${res.file} (${res.stats.size}) | o di duoc: ${res.stats.reachable}/${res.stats.walkable} | diem(buoc BFS): ${res.stats.diems.join(', ')}`
      );
    } else {
      failCount++;
      console.error(`[LOI] ${res.file}:`);
      for (const e of res.errors) console.error(`  - ${e}`);
    }
  }
  console.log(`\nTong ket: ${files.length - failCount}/${files.length} ban do dat chuan Tiled + BFS.`);
  process.exit(failCount > 0 ? 1 : 0);
}
