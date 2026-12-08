// rooms/index.js — NÂNG CẤP KIẾN TRÚC BIỂN – RỪNG – ĐỀN – VÙNG MỚI (arch-coast): nối nội thất "phòng trong túi" (core.js)
// + phần ngoài mới (tải theo khoảng cách) của từng khu vào thế giới. Mỗi khu 1 file: lighthouse · fishing · resort · zen · village · destiny · future · observatory.
// Ngoại thất: dựng khi người chơi (hoặc camera khi bay) cách tâm < load m, dỡ (freeAll) khi > load + 55 m → chỉ khu gần mới tốn draw call.
import * as THREE from 'three';
import { createRooms } from './core.js';
import { freeAll } from '../free.js';

const AREAS = ['lighthouse', 'fishing', 'resort', 'zen', 'village', 'destiny', 'future', 'observatory'];

export function createArch(ctx) {
  const rooms = ctx.rooms = createRooms(ctx), exts = [];
  // phần ngoài: { id, c:[x,z], load, build() → { g, decks?, tick?, dispose? } }
  const ext = spec => { const E = Object.assign({ load: 196, S: null }, spec); exts.push(E); return E; };
  // câu hỏi theo chủ đề: đúng ≥ ⌈3/φ⌉ câu lần đầu → thưởng ⭐ (mỗi điểm 1 lần, lưu máy)
  const done = (() => { try { return JSON.parse(localStorage.getItem('island.rooms') || '{}'); } catch (e) { return {}; } })();
  const quiz = (key, o) => {
    if (!ctx.learn) return; ctx.learn.askSet(Object.assign({ n: 3 }, o)).then(r => {
      if (!r || !r.ok) { ctx.toast && ctx.toast('📚 Chưa đủ câu đúng — đọc lại các bảng trong phòng rồi thử lại nhé!', 4000); return; }
      if (!done[key]) { done[key] = 1; try { localStorage.setItem('island.rooms', JSON.stringify(done)); } catch (e) {} ctx.reward && ctx.reward(2, o.title || 'Trả lời câu hỏi'); ctx.sfx && ctx.sfx('win'); }
      else ctx.toast && ctx.toast(`🎉 Đúng ${r.n}/3 — giỏi lắm!`, 3000);
    });
  };
  const fact = (html, ms = 7000) => { ctx.toast && ctx.toast(html, ms); ctx.sfx && ctx.sfx('ok'); };
  const api = { rooms, ext, quiz, fact };
  // mặt đi của phần ngoài (nền, bậc, sân xoay theo khu): ctx.groundExtra hỏi thêm các khu đang dựng có hàm ground(x, z, y)
  const prevG = ctx.groundExtra;
  ctx.groundExtra = (x, z, y) => { let h = prevG ? prevG(x, z, y) : -99; for (const E of exts) if (E.S && E.S.ground) { const g = E.S.ground(x, z, y); if (g != null && g > h && (y === undefined || y > g - 1.2)) h = g; } return h; };
  const ready = Promise.all(AREAS.map(n => import(`./${n}.js`).then(m => m.default(ctx, api)).catch(e => console.warn('[arch]', n, e))));

  const OFF = /[?&]noarch\b/.test(location.search), _cw = new THREE.Vector3();   // ?noarch: tắt cả gói (chụp ảnh "trước" để so sánh)
  function update(dt) {
    if (OFF) return;
    rooms.update(dt);
    if (rooms.cur) return;   // trong phòng: thế giới bị cắt khỏi khung hình, không cần dựng/dỡ ngoài trời
    const fly = ctx.aircraft && ctx.aircraft.flying, p = fly ? (ctx.renderToWorld ? ctx.renderToWorld(ctx.camera.position, _cw) : ctx.camera.position) : ctx.player.pos;
    for (const E of exts) {
      const d = Math.hypot(p.x - E.c[0], p.z - E.c[1]);
      if (!E.S && d < E.load && (!E.when || E.when())) {
        const t0 = performance.now(); E.S = E.build() || {}; E.S.decks = E.S.decks || [];
        if (E.S.g) { E.S.g.name = E.S.g.name || 'arch-' + E.id; ctx.scene.add(E.S.g); }
        for (const k of E.S.decks) ctx.decks.push(k);
        console.info('[arch] dựng ngoài', E.id, Math.round(performance.now() - t0), 'ms');
      } else if (E.S && (d > E.load + 55 || (E.when && !E.when()))) {
        const S = E.S; E.S = null; for (const k of S.decks) { const i = ctx.decks.indexOf(k); if (i >= 0) ctx.decks.splice(i, 1); }
        if (S.g) { ctx.scene.remove(S.g); freeAll(S.g); } S.dispose && S.dispose();
      }
      if (E.S && E.S.tick) E.S.tick(dt, d);
    }
  }
  return { update, rooms, exts, ready };
}
export { THREE };
