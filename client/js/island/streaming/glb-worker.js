// streaming/glb-worker.js — Module Web Worker nạp nền GLB (giải nén Meshopt + tách ảnh ImageBitmap) và KTX2.
// Hỗ trợ huỷ tải giữa chừng (AbortController) khi chunk ra khỏi tầm nhìn.
import { MeshoptDecoder } from '/lib/three/examples/jsm/libs/meshopt_decoder.module.js';

const GLB_MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;
const KTX2_MAGIC = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a];

const inFlight = new Map();
const textDecoder = new TextDecoder();
const textEncoder = new TextEncoder();

const pad4 = n => (n + 3) & ~3;

function hashBytes(u8) {
  let h = 0x811c9dc5 ^ u8.length;
  const st = u8.length > 65536 ? 7 : 1;
  for (let i = 0; i < u8.length; i += st) h = Math.imul(h ^ u8[i], 16777619);
  return (h >>> 0).toString(36) + ':' + u8.length;
}

function parseGLB(buf) {
  const dv = new DataView(buf);
  if (buf.byteLength < 12 || dv.getUint32(0, true) !== GLB_MAGIC) {
    throw new Error('Không phải file GLB hợp lệ');
  }
  const version = dv.getUint32(4, true);
  if (version !== 2) throw new Error('GLB version không hỗ trợ: ' + version);

  let offset = 12;
  let jsonBytes = null;
  let binBytes = null;
  while (offset + 8 <= buf.byteLength) {
    const chunkLen = dv.getUint32(offset, true);
    const chunkType = dv.getUint32(offset + 4, true);
    offset += 8;
    if (offset + chunkLen > buf.byteLength) break;
    if (chunkType === JSON_CHUNK && !jsonBytes) {
      jsonBytes = new Uint8Array(buf, offset, chunkLen);
    } else if (chunkType === BIN_CHUNK && !binBytes) {
      binBytes = new Uint8Array(buf, offset, chunkLen);
    }
    offset += chunkLen;
  }
  if (!jsonBytes) throw new Error('GLB thiếu JSON chunk');
  const json = JSON.parse(textDecoder.decode(jsonBytes));
  return { json, binBytes };
}

async function unpackMeshoptGLB(json, binBytes) {
  const used = json.extensionsUsed || [];
  const hasMeshopt = used.includes('EXT_meshopt_compression') ||
    (json.bufferViews || []).some(bv => bv.extensions && bv.extensions.EXT_meshopt_compression);
  if (!hasMeshopt || !binBytes) return { json, binBytes, meshoptDecoded: false };

  await MeshoptDecoder.ready;
  const bvs = json.bufferViews || [];
  const decodedViews = new Array(bvs.length);
  let totalBin = 0;
  let anyDecoded = false;

  for (let i = 0; i < bvs.length; i++) {
    const bv = bvs[i];
    const ext = bv.extensions && bv.extensions.EXT_meshopt_compression;
    let out;
    if (ext) {
      anyDecoded = true;
      const byteOffset = ext.byteOffset || 0;
      const byteLength = ext.byteLength || 0;
      const count = ext.count;
      const stride = ext.byteStride;
      const src = new Uint8Array(binBytes.buffer, binBytes.byteOffset + byteOffset, byteLength);
      out = new Uint8Array(count * stride);
      MeshoptDecoder.decodeGltfBuffer(out, count, stride, src, ext.mode, ext.filter);
      bv.buffer = 0;
      bv.byteLength = out.byteLength;
      if (ext.byteStride && bv.byteStride === undefined && bv.target === 34962) bv.byteStride = ext.byteStride;
      delete bv.extensions.EXT_meshopt_compression;
      if (Object.keys(bv.extensions).length === 0) delete bv.extensions;
    } else {
      const off = bv.byteOffset || 0;
      out = new Uint8Array(binBytes.buffer, binBytes.byteOffset + off, bv.byteLength);
    }
    decodedViews[i] = out;
    totalBin += pad4(out.byteLength);
  }

  if (!anyDecoded) {
    if (json.extensionsUsed) {
      json.extensionsUsed = json.extensionsUsed.filter(e => e !== 'EXT_meshopt_compression');
      if (!json.extensionsUsed.length) delete json.extensionsUsed;
    }
    return { json, binBytes, meshoptDecoded: false };
  }
  const newBin = new Uint8Array(totalBin);
  let cursor = 0;
  for (let i = 0; i < bvs.length; i++) {
    const viewData = decodedViews[i];
    newBin.set(viewData, cursor);
    bvs[i].byteOffset = cursor;
    cursor += pad4(viewData.byteLength);
  }

  if (json.buffers && json.buffers[0]) json.buffers[0].byteLength = totalBin;
  if (json.extensionsUsed) {
    json.extensionsUsed = json.extensionsUsed.filter(e => e !== 'EXT_meshopt_compression');
    if (!json.extensionsUsed.length) delete json.extensionsUsed;
  }
  if (json.extensionsRequired) {
    json.extensionsRequired = json.extensionsRequired.filter(e => e !== 'EXT_meshopt_compression');
    if (!json.extensionsRequired.length) delete json.extensionsRequired;
  }
  return { json, binBytes: newBin, meshoptDecoded: true };
}

function buildGLB(json, binBytes) {
  const rawJson = textEncoder.encode(JSON.stringify(json));
  const jsonLen = pad4(rawJson.byteLength);
  const binLen = binBytes ? pad4(binBytes.byteLength) : 0;
  const totalLen = 12 + 8 + jsonLen + (binBytes ? 8 + binLen : 0);
  const out = new ArrayBuffer(totalLen);
  const dv = new DataView(out);
  const u8 = new Uint8Array(out);

  dv.setUint32(0, GLB_MAGIC, true);
  dv.setUint32(4, 2, true);
  dv.setUint32(8, totalLen, true);

  dv.setUint32(12, jsonLen, true);
  dv.setUint32(16, JSON_CHUNK, true);
  u8.set(rawJson, 20);
  for (let i = rawJson.byteLength; i < jsonLen; i++) u8[20 + i] = 0x20; // ASCII space padding

  if (binBytes) {
    const binHead = 20 + jsonLen;
    dv.setUint32(binHead, binLen, true);
    dv.setUint32(binHead + 4, BIN_CHUNK, true);
    u8.set(binBytes, binHead + 8);
  }
  return out;
}

async function decodeEmbeddedImages(json, binBytes, maxTexSize) {
  const images = [];
  const transfers = [];
  if (!binBytes || !json.images || !json.textures || typeof createImageBitmap !== 'function') {
    return { images, transfers };
  }
  const seen = new Set();
  for (let ti = 0; ti < json.textures.length; ti++) {
    const td = json.textures[ti];
    if (!td) continue;
    const ex = td.extensions ? Object.keys(td.extensions) : [];
    if (ex.some(k => k !== 'EXT_texture_webp')) continue;
    const si = ex.length ? td.extensions.EXT_texture_webp.source : td.source;
    if (si == null || seen.has(si)) continue;
    const img = json.images[si];
    if (!img || img.bufferView == null) continue;
    if (img.mimeType === 'image/ktx2') continue;
    const bv = json.bufferViews && json.bufferViews[img.bufferView];
    if (!bv) continue;
    seen.add(si);

    const bytes = new Uint8Array(binBytes.buffer, binBytes.byteOffset + (bv.byteOffset || 0), bv.byteLength);
    const hash = hashBytes(bytes);
    try {
      const blob = new Blob([bytes], { type: img.mimeType || 'image/png' });
      let bmp = await createImageBitmap(blob, { imageOrientation: 'none' });
      if (maxTexSize > 0 && Math.max(bmp.width, bmp.height) > maxTexSize && typeof OffscreenCanvas === 'function') {
        const k = maxTexSize / Math.max(bmp.width, bmp.height);
        const w = Math.max(1, Math.round(bmp.width * k));
        const h = Math.max(1, Math.round(bmp.height * k));
        const cv = new OffscreenCanvas(w, h);
        const g = cv.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(bmp, 0, 0, w, h);
        bmp.close();
        bmp = await createImageBitmap(cv);
      }
      images.push({ si, hash, bitmap: bmp });
      transfers.push(bmp);
    } catch {
      // Fallback: let main thread decode if browser worker lacks codec
    }
  }
  return { images, transfers };
}

self.onmessage = async e => {
  const msg = e.data;
  if (!msg) return;
  if (msg.type === 'abort') {
    const ctl = inFlight.get(msg.id);
    if (ctl) {
      ctl.abort();
      inFlight.delete(msg.id);
    }
    return;
  }

  const { id, type, url, maxTexSize = 512 } = msg;
  const ctl = new AbortController();
  inFlight.set(id, ctl);

  try {
    const res = await fetch(url, { signal: ctl.signal, credentials: 'same-origin' });
    if (!res.ok) throw new Error(`HTTP ${res.status} (${url})`);
    const rawBuf = await res.arrayBuffer();
    if (ctl.signal.aborted) throw new DOMException('Aborted', 'AbortError');

    if (type === 'fetch-ktx2') {
      const head = new Uint8Array(rawBuf, 0, Math.min(12, rawBuf.byteLength));
      const valid = head.length === 12 && KTX2_MAGIC.every((b, i) => head[i] === b);
      if (!valid) throw new Error('File không đúng định dạng KTX2');
      inFlight.delete(id);
      self.postMessage({ id, ok: true, type, buffer: rawBuf }, [rawBuf]);
      return;
    }

    const parsed = parseGLB(rawBuf);
    const exts = parsed.json.extensionsUsed || [];
    const hasDraco = exts.includes('KHR_draco_mesh_compression');
    const hasKtx2 = exts.includes('KHR_texture_basisu');
    const unpacked = await unpackMeshoptGLB(parsed.json, parsed.binBytes);
    const { images, transfers } = await decodeEmbeddedImages(unpacked.json, unpacked.binBytes, maxTexSize);
    const finalBuf = unpacked.meshoptDecoded ? buildGLB(unpacked.json, unpacked.binBytes) : rawBuf;

    inFlight.delete(id);
    self.postMessage({
      id,
      ok: true,
      type,
      buffer: finalBuf,
      images,
      meta: {
        draco: hasDraco,
        meshopt: unpacked.meshoptDecoded,
        ktx2: hasKtx2,
        bytes: finalBuf.byteLength,
      },
    }, [finalBuf, ...transfers]);
  } catch (err) {
    inFlight.delete(id);
    self.postMessage({
      id,
      ok: false,
      aborted: err && err.name === 'AbortError',
      error: err ? (err.message || String(err)) : 'Worker load error',
    });
  }
};
