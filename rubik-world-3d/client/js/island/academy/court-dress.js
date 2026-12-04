// academy/court-dress.js — G7c TRANG TRÍ 3 SÂN LÂU ĐÀI HỌC VIỆN PHA LÊ (Sân Đại Sảnh · Sân Luyện Đũa · Sân Thảo Mộc).
//  · E5: lối đi đá cuội 4,2 m + 3 thảm đá phiến 21 × 34 m + bồn cỏ thấp viền đá 0,34 m (texture ld_paving* CC0, ≤ 2 draw call).
//  · E6: bỏ qua (Sân Đại Sảnh đã có đài phun nhạc nước ở wonders.js: u −13, v 0).
//  · E7: tượng & đài kỷ niệm trên bệ 1,3 × 1,3 × 1,6 dọc lối chính (tránh vườn tượng exterior.js).
//  · E8: đèn lồng cột 3,4 m dọc lối đi + đèn lồng treo dưới hành lang vòm (≤ 89 cái, 2 InstancedMesh: khung + giấy emissive).
//  · E11: 13 vòng rune Rubik 3×3 r 2,6 m trước cổng/cửa/lối qua (1 InstancedMesh, xoay shader uTime, sáng mạnh khi đứng vào).
//  · E13: cây cảnh + chậu đá quanh bồn cỏ (≤ 55 cây, instanced).
// Hiệu năng: chi tiết gần theo từng sân (bật/tắt theo vị trí camera), vật < 2 m không đổ bóng, 0 PointLight.
import * as THREE from 'three';
import { Batch } from './geo.js';
import { placeKit } from '../kit.js';
import { toon } from '../style.js';
import { CFG } from '../config.js';
import { freeAll } from '../free.js';

const PHI = 1.618;
const TILE = 2.6;

// Bảng màu chuẩn (docs/giam-doc/lau-dai-phep-thuat.md mục 1)
const STONE_L = '#d9cfbd', STONE_M = '#cdbfa8', STONE_D = '#a3978a';
const BRASS = '#c9a24a', CRYSTAL = '#8fd3e8', LAMP = '#ffc35a';
const GRASS_A = '#5a9a48', GRASS_B = '#7fbf5e';

// Bồn cỏ thấp ở các góc sân: [u0, u1, v0, v1, court ('main'|'wand'|'herb')]
const LAWNS = [
  // Sân Đại Sảnh (tránh vườn tượng exterior.js |v| ~ 20.5..28.6 và hành lang vòm)
  [14, 22, -18, -10, 'main'],
  [14, 22, 10, 18, 'main'],
  [-84, -66, -24, -15, 'main'],
  [-84, -66, 15, 24, 'main'],
  // Sân Luyện Đũa (tránh tháp -80,-74; sân tròn -8,-74 r21; bia -50,-87; đá -50,-95; cửa nhà long/quy)
  [14, 22, -96, -82, 'wand'],
  [14, 22, -58, -46, 'wand'],
  [-90, -76, -58, -46, 'wand'],
  [-76, -64, -101, -90, 'wand'],
  // Sân Thảo Mộc (tránh Cụ Đa -47,72; thư viện -98..-85,55..89; nhà kính -21..0,68..81; 3 vòm 14,50/71/92; cửa nhà phung/lan)
  [-92, -78, 45, 53, 'herb'],
  [-92, -82, 92, 102, 'herb'],
  [-32, -16, 88, 100, 'herb'],
  [1, 6, 46, 56, 'herb'],
];

// Đường lát lối đi 4,2 m: [u0, u1, v0, v1, kind ('path'|'carpet')]
const PAVING_RECTS = [
  // Sân Đại Sảnh: cổng trước u=30 → cửa đại sảnh u=-55 (bỏ đoạn giữa -34..0 đã có thảm lớn)
  [0, 30, -2.1, 2.1, 'path'],
  [-55, -34, -2.1, 2.1, 'path'],
  // Trục ngang qua 2 lối dãy ngăn (v = -40..40)
  [-2.1, 2.1, -43.5, -10.5, 'path'],
  [-2.1, 2.1, 10.5, 43.5, 'path'],
  // Thảm đá phiến lớn Sân Đại Sảnh (34 × 21 m)
  [-34, 0, -10.5, 10.5, 'carpet'],

  // Sân Luyện Đũa: từ lối qua dãy ngăn tây → sát vòng luyện đũa (-53) → rẽ bắc vào thảm lớn & khu thử thách
  [-2.1, 2.1, -53, -43.5, 'path'],
  [-32, 0, -52.6, -48.4, 'path'],
  [-51.1, -46.9, -91, -78, 'path'],
  [-51.1, -46.9, -57, -43.5, 'path'],
  [-68.5, -64.5, -69.6, -65.4, 'path'],
  // Thảm đá phiến lớn Sân Luyện Đũa (34 × 21 m)
  [-66, -32, -78, -57, 'carpet'],

  // Sân Thảo Mộc: từ lối qua dãy ngăn đông → thảm lớn (-37..-3, 44..65) + nhánh nam qua nhà kính + nhánh bắc tới Thư Viện
  [-2.1, 2.1, 43.5, 44, 'path'],
  [-3, 6.6, 44, 48.2, 'path'],
  [2.4, 6.6, 48.2, 96, 'path'],
  [-63, -37, 53.4, 57.6, 'path'],
  [-79, -63, 70, 74.2, 'path'],
  [-63, -58.8, 57.6, 74.2, 'path'],
  [-24, -19.8, 65, 83, 'path'],
  [-37, -3, 83, 87.2, 'path'],
  // Thảm đá phiến lớn Sân Thảo Mộc (34 × 21 m)
  [-37, -3, 44, 65, 'carpet'],
];

export function createCourtDress(ctx, magic, { Y, toWorld, toLocal }) {
  let built = null;
  const hAt = (u, v) => {
    const [x, z] = toWorld(u, v);
    return Math.max(Y, ctx.terrain.heightAt(x, z));
  };

  function buildPavingGeo() {
    const pos = [], nrm = [], uv = [], col = [], idx = [];
    const cPath = new THREE.Color(STONE_M);
    const cCarpet = new THREE.Color('#eae0cf');
    const cCarpetAlt = new THREE.Color(STONE_L);
    const stepU = 2.6, stepV = 2.6;

    const addSubQuad = (u0, u1, v0, v1, lift, isCarpet) => {
      const nu = Math.max(1, Math.round((u1 - u0) / stepU));
      const nv = Math.max(1, Math.round((v1 - v0) / stepV));
      const du = (u1 - u0) / nu, dv = (v1 - v0) / nv;
      for (let iu = 0; iu < nu; iu++) {
        for (let iv = 0; iv < nv; iv++) {
          const ua = u0 + iu * du, ub = ua + du;
          const va = v0 + iv * dv, vb = va + dv;
          const uc = (ua + ub) * 0.5, vc = (va + vb) * 0.5;
          // Chừa lòng bồn đài phun nhạc nước wonders.js tại (-13, 0, r 3,4)
          if (Math.hypot(uc + 13, vc) < 3.1) continue;
          const base = pos.length / 3;
          const c = isCarpet ? ((iu + iv) % 2 ? cCarpet : cCarpetAlt) : cPath;
          const corners = [[ua, va], [ub, va], [ub, vb], [ua, vb]];
          for (const [u, v] of corners) {
            const [x, z] = toWorld(u, v);
            const y = hAt(u, v) + lift;
            pos.push(x, y, z);
            nrm.push(0, 1, 0);
            uv.push(v / TILE, u / TILE);
            col.push(c.r, c.g, c.b);
          }
          idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
        }
      }
    };

    for (const [u0, u1, v0, v1, kind] of PAVING_RECTS) {
      addSubQuad(u0, u1, v0, v1, kind === 'carpet' ? 0.06 : 0.045, kind === 'carpet');
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }

  function buildTrimAndLawns(boxes) {
    const b = new Batch();
    const curb = (u0, u1, v0, v1, w, hTop, col) => {
      const y0 = Math.min(hAt(u0, v0), hAt(u1, v1)) - 0.15;
      const y1 = Math.max(hAt(u0, v0), hAt(u1, v1), hAt((u0 + u1) * 0.5, (v0 + v1) * 0.5)) + hTop;
      const addStrip = (ua, ub, va, vb) => {
        const [xa, za] = toWorld(ua, va), [xb, zb] = toWorld(ub, vb);
        b.box(Math.min(xa, xb), Math.max(xa, xb), y0, y1, Math.min(za, zb), Math.max(za, zb), col);
      };
      addStrip(u0 - w, u0, v0 - w, v1 + w);
      addStrip(u1, u1 + w, v0 - w, v1 + w);
      addStrip(u0, u1, v0 - w, v0);
      addStrip(u0, u1, v1, v1 + w);
      return y1;
    };

    // Viền đá 0,34 m quanh 3 thảm đá phiến lớn 21 × 34 m
    for (const [u0, u1, v0, v1, kind] of PAVING_RECTS) {
      if (kind !== 'carpet') continue;
      curb(u0, u1, v0, v1, 0.34, 0.11, STONE_M);
    }

    // Bồn cỏ thấp viền đá 0,34 m
    for (const [u0, u1, v0, v1] of LAWNS) {
      const yTop = curb(u0, u1, v0, v1, 0.34, 0.28, STONE_M);
      const nu = Math.max(1, Math.round((u1 - u0) / 4));
      const nv = Math.max(1, Math.round((v1 - v0) / 4));
      const du = (u1 - u0) / nu, dv = (v1 - v0) / nv;
      for (let iu = 0; iu < nu; iu++) {
        for (let iv = 0; iv < nv; iv++) {
          const ua = u0 + iu * du, ub = ua + du;
          const va = v0 + iv * dv, vb = va + dv;
          const yh = hAt((ua + ub) * 0.5, (va + vb) * 0.5) + 0.18;
          const [xa, za] = toWorld(ua, va), [xb, zb] = toWorld(ub, vb);
          b.box(Math.min(xa, xb), Math.max(xa, xb), yh - 0.3, yh, Math.min(za, zb), Math.max(za, zb), (iu + iv) % 2 ? GRASS_A : GRASS_B);
        }
      }
      const [xa, za] = toWorld(u0 - 0.34, v0 - 0.34), [xb, zb] = toWorld(u1 + 0.34, v1 + 0.34);
      boxes.push({ x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: Math.min(za, zb), z1: Math.max(za, zb), top: yTop });
    }

    return b.build();
  }

  function build() {
    if (built) return;
    const g = new THREE.Group();
    g.name = 'academy-court-dress';
    ctx.scene.add(g);

    const gShared = new THREE.Group(); gShared.name = 'court-shared';
    const gMain = new THREE.Group(); gMain.name = 'court-main';
    const gWand = new THREE.Group(); gWand.name = 'court-wand';
    const gHerb = new THREE.Group(); gHerb.name = 'court-herb';
    g.add(gShared, gMain, gWand, gHerb);

    const boxes = [], cols = [];

    // E5: lưới đá lát + texture ambientCG PavingStones150
    const loader = new THREE.TextureLoader();
    const tex = loader.load(`/assets/tex/${CFG.isMobile ? 'ld_paving.jpg' : 'ld_paving_1k.jpg'}`);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const nTex = loader.load('/assets/tex/ld_paving_n.jpg');
    nTex.wrapS = nTex.wrapT = THREE.RepeatWrapping;
    nTex.colorSpace = THREE.NoColorSpace;

    const paveMat = toon('#ffffff', {
      vertexColors: true,
      map: tex,
      normalMap: nTex,
      normalScale: new THREE.Vector2(0.65, 0.65),
      unique: true,
    });
    const paveMesh = new THREE.Mesh(buildPavingGeo(), paveMat);
    paveMesh.name = 'court-ground-paving';
    paveMesh.userData.noCollide = true;
    paveMesh.receiveShadow = true;
    paveMesh.castShadow = false;
    paveMesh.matrixAutoUpdate = false;
    gShared.add(paveMesh);

    // E5: viền đá 0,34 m + bồn cỏ thấp
    const trimMesh = new THREE.Mesh(buildTrimAndLawns(boxes), toon('#ffffff', { vertexColors: true }));
    trimMesh.name = 'court-ground-trim';
    trimMesh.receiveShadow = true;
    trimMesh.castShadow = false;
    trimMesh.matrixAutoUpdate = false;
    gShared.add(trimMesh);

    if (boxes.length) (ctx.boxes = ctx.boxes || []).push(...boxes);
    if (cols.length) (ctx.colliders = ctx.colliders || []).push(...cols);

    built = { g, gShared, gMain, gWand, gHerb, boxes, cols };
  }

  function unbuild() {
    if (!built) return;
    ctx.scene.remove(built.g);
    built.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    freeAll(built.g);
    for (const [dst, src] of [[ctx.boxes, built.boxes], [ctx.colliders, built.cols]]) {
      if (!dst || !src) continue;
      for (const item of src) {
        const i = dst.indexOf(item);
        if (i >= 0) dst.splice(i, 1);
      }
    }
    built = null;
  }

  function update(dt, t) {
    if (!built) return;
    const cam = ctx.camera.position;
    const [cu, cv] = toLocal(cam.x, cam.z);
    const du = Math.max(-106 - cu, 0, cu - 38), dv = Math.max(0, Math.abs(cv) - 116.5);
    const near = Math.hypot(du, dv) <= 89 && cam.y < 240;
    built.g.visible = near;
    if (!near) return;

    if (cam.y > Y + 21) {
      built.gMain.visible = built.gWand.visible = built.gHerb.visible = true;
    } else if (Math.abs(cu) < 7 && Math.abs(Math.abs(cv) - 36) < 7) {
      built.gMain.visible = true;
      built.gWand.visible = cv < 0;
      built.gHerb.visible = cv > 0;
    } else {
      built.gMain.visible = Math.abs(cv) <= 36;
      built.gWand.visible = cv < -36;
      built.gHerb.visible = cv > 36;
    }
    void dt; void t;
  }

  return { build, unbuild, update };
}
