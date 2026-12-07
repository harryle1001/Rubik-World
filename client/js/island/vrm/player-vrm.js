// vrm/player-vrm.js — Người chơi dùng nhân vật anime VRM bộ "full" (texture 1024, SpringBone tóc/áo bật); điện thoại: bộ "mobile"
//   (½ tam giác, file nhỏ hơn ~20 %, dùng chung bộ đệm tải với bạn NPC) — nhân vật cao ~¼ màn hình nên không thấy khác.
// Nạp SAU khi màn che vào game đã mở (lazy, không làm chậm lúc vào); máy yếu hoặc chọn "Chibi" → giữ người chibi cũ.
// Đổi nhân vật trong trình tạo (creator.js) → ctx.onAvatar → nạp lại; đổi nhà (lễ chọn nhà) → đổi màu áo tại chỗ.
import { loadVrmHero } from './vrm-hero.js';
import { CFG } from '../config.js';
import { loadAvatar, houseOf, weakDevice } from './avatar.js';

export function createPlayerVrm(ctx) {
  const P = ctx.player; let chibi = null, cur = null, busy = false, want = null, lastHouse = null;
  const st = { loadMs: 0, active: false, weak: weakDevice() };
  async function apply(L) {
    want = L; if (busy) return; busy = true;
    try {
      while (want) {
        const look = want; want = null;
        if (!chibi && P.hero && !P.hero.isVrm) chibi = P.hero;
        if (look.mode === 'chibi' || st.weak) { if (cur && chibi) { P.setHero(chibi); cur.dispose(); cur = null; st.active = false; } continue; }
        const t0 = performance.now();
        const run = () => loadVrmHero({ ...look, house: houseOf(ctx, look), wand: false }, { set: 'mobile', height: look.base === 'hair-m' ? 1.66 : 1.58 });
        const h = await (ctx.heavy ? ctx.heavy(run) : run()).catch(e => { console.warn('VRM người chơi', e); return null; });
        if (!h) continue;
        st.loadMs = Math.round(performance.now() - t0);
        let shPick = null;
        h.model.traverse(o => { if (!o.isMesh) return; if (!shPick && o.castShadow) shPick = o; o.castShadow = o === shPick; if (o.castShadow) o.receiveShadow = true; });
        if (h.setDetail) h.setDetail(false);
        h.model.visible = false; ctx.scene.add(h.model);
        if (ctx.prewarm) await ctx.prewarm(h.model);   // biên dịch shader + tải texture trong scene trước khi hiện
        if (ctx.yieldFrame) await ctx.yieldFrame();
        ctx.scene.remove(h.model); h.model.visible = true;
        const old = cur; P.setHero(h); cur = h; st.active = true; lastHouse = houseOf(ctx, look); if (old) old.dispose();
      }
    } finally { busy = false; }
  }
  ctx.onAvatar = L => apply(L);
  // trả lời câu hỏi (learn.js phát 'learn:answer'): đúng → mắt cười 2,6 s; sai → ngạc nhiên 0,6 s rồi hơi buồn 1,6 s (nhẹ nhàng, không trách)
  let feelT = 0;
  addEventListener('learn:answer', ev => {
    if (!cur) return; clearTimeout(feelT); const ok = ev.detail && ev.detail.ok;
    if (ok) cur.feel('happy', 2.618); else { cur.feel('surprised', 0.618); feelT = setTimeout(() => cur && cur.feel('sad', 1.618), 618); }
  });
  // vào game xong (màn che đã mở hẳn) → nạp nhân vật anime
  const iv = setInterval(() => { if (!ctx.warmed || !P.hero || ctx.loading && ctx.loading.veil) return; clearInterval(iv); setTimeout(() => apply(loadAvatar(ctx)), 600); }, 300);
  // đăng nhập tài khoản khác / lễ chọn nhà xong
  if (ctx.account) ctx.account.onChange(() => {
    const L = loadAvatar(ctx), h = houseOf(ctx, L);
    if (cur && cur.look.base !== L.base) apply(L); else if (cur && h !== lastHouse) { cur.setHouse(h); lastHouse = h; }
  });
  return st;
}
