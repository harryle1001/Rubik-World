// goals.js — "MỤC TIÊU TIẾP THEO" LUÔN HIỂN THỊ (docs/gd-audit-loop.md §5.2, skill game-design: systems-balance §1).
// Viên 📜 (hud-bar.js) ưu tiên việc cốt truyện (ctx.storyNav). Khi không có (chưa mở chương, hết 8 chương, đang giữa 2 việc)
// thì lấy gợi ý ở đây, theo thứ tự:
//   1) 📚 Ôn câu đến hạn (lặp lại giãn cách learn.js) — chạm viên là ôn ngay; câu đúng còn nạp năng lượng phép + 🔍 Mắt Tri Thức
//   2) 🧭 Nơi chưa tới gần nhất (danh sách điểm đến chung ctx.waymarks.places) — có mũi tên + khoảng cách như việc cốt truyện
//   3) 📖 Tìm bí mật (mở sổ bí mật)
// Ghi "đã tới" khi đứng trong 34 m của điểm đến (localStorage island.visited) → toast "Đã tới …" (thưởng khám phá, không thưởng tiền).
// φ: quét 1 lần/1,618 s, bán kính tới 34 m, ôn khi ≥ 3 câu đến hạn, bộ ôn 3 câu cần đúng 2.
const KEY = 'island.visited', R = 34, DUE_MIN = 3;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createGoals(ctx) {
  const seen = new Set(load(KEY, []));
  let cur = null, t = 0, asking = false;
  function review() {
    const L = ctx.learn; if (!L || asking) return; const S = L.stats(), subj = Object.keys(S.dueS || {}).sort((a, b) => S.dueS[b] - S.dueS[a]);
    asking = true;
    L.askSet({ s: subj.length ? subj : undefined, rev: true, n: 3, need: 2, title: 'Ôn bài — câu đến hạn', ava: '🦉' })
      .then(r => { asking = false; if (!r.closed) ctx.toast(r.ok ? `🦉 Ôn xong: đúng ${r.n}/3 — trí nhớ dài thêm một bậc!` : `🦉 Đúng ${r.n}/3 — câu sai sẽ quay lại sau ít phút, em sẽ nhớ dần.`, 3400); });
  }
  function pick() {
    const p = ctx.player && ctx.player.pos; if (!p) return null;
    const L = ctx.learn && ctx.learn.stats ? ctx.learn.stats() : null;
    if (L && L.due >= DUE_MIN) return { text: `📚 Ôn ${L.due} câu đến hạn — chạm để ôn`, act: review };
    const P = ctx.waymarks && ctx.waymarks.places;
    if (P) {
      let best = null, bd = 1e9;
      for (const v of P.values()) { if (seen.has(v.id)) continue; const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < bd) { bd = d; best = v; } }
      if (best) return { text: `🧭 Khám phá ${best.ic} ${best.n}`, tgt: [best.x, best.z] };
    }
    const egg = document.getElementById('bEggs');
    return { text: '📖 Tìm bí mật trên đảo', act: egg ? () => egg.click() : null };
  }
  function update(dt) {
    if ((t -= dt) > 0) return; t = 1.618;
    const p = ctx.player && ctx.player.pos, P = ctx.waymarks && ctx.waymarks.places;
    if (p && P && !ctx.player.frozen) for (const v of P.values()) {
      if (seen.has(v.id) || Math.hypot(v.x - p.x, v.z - p.z) > R) continue;
      seen.add(v.id); save(KEY, [...seen]);
      ctx.toast(`🧭 Đã tới <b>${esc(v.ic)} ${esc(v.n)}</b> · ${seen.size}/${P.size} nơi trên đảo`, 3400); ctx.sfx && ctx.sfx('ok');
    }
    cur = pick();
  }
  return ctx.goals = { update, get next() { return cur; }, visited: () => seen.size, review };
}
