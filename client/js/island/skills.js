// skills.js — CÂY KỸ NĂNG + CẤP PHÉP + MÀN LÊN CẤP (gắn vào 📔 Sổ tay › 🌟 Kỹ năng của story/journal.js).
// - 3 nhánh tốn điểm kỹ năng (✨ Phép thuật · 🪶 Bay lượn · 🌿 Khám phá) + 📚 Học thuật tự lên hạng theo số câu đúng từng môn
//   (Toán / Tiếng Việt / Khoa học / Tiếng Anh: 5 · 13 · 34 · 89 câu) → thưởng thêm XP mỗi câu đúng, mở cấp phép.
// - 🪄 Cấp phép 1 → 3: niệm đủ lần + đủ hạng môn của phép → nâng MIỄN PHÍ (tầm xa hơn, hạt đẹp hơn, hồi nhanh hơn, lợi ích riêng).
// - Không bán kỹ năng bằng 💎/🪙, không lootbox: mọi thứ chỉ kiếm bằng chơi/học.
// - Màn lên cấp: tia sáng xoay, hạt pha lê quanh nhân vật, hợp âm, rung nhẹ; đợi thẻ câu hỏi/hội thoại đóng rồi mới hiện.
// API: ctx.skills = { tier, spellLv, reachMul, cdMul, fxMul, rank, onAnswer, levelUp, award, render, click, badge, ... }
import { BRANCHES, NODE, ACAD, RANK_AT, RANK_N, RANK_XP, rankOf, SPELL_MAX, SPELL_CASTS, SPELL_RANK, SUBJ_OF, LV, SPELL_PERK, TRIALS, MEDAL, MEDAL_N } from './skill-data.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ls = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const REACH = [0, 0.21, 0.34, 0.55], FOCUS = [0, 0.13, 0.21, 0.34], NAT = [8, 13, 21, 34], SEEK = [13, 21, 34, 55];

export function createSkills(ctx, { S, save, addXP, prof }) {
  const tier = id => (S().skills || {})[id] | 0;
  const spent = () => Object.values(S().skills || {}).reduce((a, b) => a + (b | 0), 0);
  const points = () => { const p = prof(); return p ? Math.max(0, p.level - 1 - spent()) : 0; };
  const level = () => (prof() || { level: 1 }).level;
  const stats = () => ctx.learn ? ctx.learn.stats() : null;
  const rank = s => { const L = stats(); return L && L[s] ? rankOf(L[s].ok) : 0; };
  // ---------- điều kiện mở node ----------
  function nodeState(N) {
    const t = tier(N.id), max = 3, need = N.lv[t];
    if (t >= max) return { t, ok: false, why: 'Tối đa' };
    if (N.req && !tier(N.req)) return { t, ok: false, why: `Cần ${NODE[N.req].i} ${NODE[N.req].n} trước` };
    if (level() < need) return { t, ok: false, why: `Cần cấp ${need}` };
    if (!points()) return { t, ok: false, why: 'Hết điểm — lên cấp để có thêm' };
    return { t, ok: true };
  }
  function learnNode(id) {
    const N = NODE[id]; if (!N || !nodeState(N).ok) return false;
    const s = S(); s.skills = s.skills || {}; s.skills[id] = tier(id) + 1; save();
    ctx.sfx && ctx.sfx('win'); ctx.vibrate && ctx.vibrate([21, 34, 55]);
    ctx.toast(`${N.i} <b>${N.n}</b> bậc ${tier(id)}: ${N.d(tier(id))}`, 4000);
    sparkle(); return true;
  }

  // ---------- cấp phép ----------
  const spl = () => (S().spl = S().spl || {});
  const casts = () => (S().casts = S().casts || {});
  const spellLv = id => Math.max(1, Math.min(SPELL_MAX, spl()[id] | 0 || 1));
  const subjOf = sp => { const a = (sp && sp.subjects) || ['khoahoc']; return SUBJ_OF[a[0]] || 'kh'; };
  function upState(sp) {
    const L = spellLv(sp.id); if (L >= SPELL_MAX) return { L, ok: false, why: 'Đã tối đa' };
    const need = SPELL_CASTS[L + 1], rk = SPELL_RANK[L + 1], s = subjOf(sp), A = ACAD.find(a => a.s === s) || ACAD[2], c = casts()[sp.id] | 0;
    const miss = []; if (c < need) miss.push(`niệm ${c}/${need} lần`); if (rank(s) < rk) miss.push(`${A.i} ${A.n} hạng ${RANK_N[rk]} (${RANK_AT[rk - 1]} câu đúng)`);
    return { L, ok: !miss.length, why: miss.join(' · '), need, rk, A, c };
  }
  function upgrade(id) {
    const sp = ctx.magic && ctx.magic.getSpell(id); if (!sp || !upState(sp).ok) return false;
    spl()[id] = spellLv(id) + 1; save(); const L = spellLv(id);
    ctx.sfx && ctx.sfx('win'); ctx.vibrate && ctx.vibrate([34, 55, 89]);
    const pk = SPELL_PERK[id]; ctx.toast(`🪄 <b>${sp.icon} ${esc(sp.name)}</b> lên <b>cấp ${L}</b>! Tầm xa +${Math.round((LV.reach(L) - 1) * 100)} %, hạt sáng đẹp hơn${pk ? ' · ' + pk(L) : ''}.`, 5000);
    sparkle(sp.icon); addXP(8, 'nâng cấp phép'); return true;
  }
  const reachMul = id => (1 + REACH[tier('reach')]) * LV.reach(spellLv(id));
  const cdMul = id => (1 - FOCUS[tier('focus')]) * LV.cd(spellLv(id));
  const fxMul = id => LV.fx(spellLv(id));
  let nudged = ls('skills.nudged', {});
  function onCast(sp, api, ok) {
    if (!ok || !sp) return; const c = casts(); c[sp.id] = (c[sp.id] | 0) + 1; save();
    const u = upState(sp); if (u.ok && nudged[sp.id] !== u.L) { nudged[sp.id] = u.L; try { localStorage.setItem('skills.nudged', JSON.stringify(nudged)); } catch (e) {} setTimeout(() => ctx.toast(`🪄 Phép <b>${sp.icon} ${esc(sp.name)}</b> đã sẵn sàng lên <b>cấp ${u.L + 1}</b>! Mở 📔 Sổ tay › 🌟 Kỹ năng › 🪄 Cấp phép.`, 5000), 1800); }
  }

  // ---------- học thuật: thưởng XP theo hạng + báo lên hạng ----------
  let ranks0 = null;
  function onAnswer(d) {
    const it = d && d.item, s = it && it.s; if (!s || !ctx.learn) return 0;
    if (!ranks0) ranks0 = Object.fromEntries(ACAD.map(a => [a.s, rank(a.s)]));
    const r = rank(s), bonus = d.ok ? RANK_XP[r] : 0;
    if (ranks0[s] != null && r > ranks0[s]) {
      const A = ACAD.find(a => a.s === s); ranks0[s] = r;
      if (A) setTimeout(() => { ctx.toast(`🎓 <b>${A.i} ${A.n}</b> lên hạng <b>${RANK_N[r]}</b>! Mỗi câu đúng môn này +${RANK_XP[r]} XP thưởng${r <= 2 ? ' · mở thêm cấp phép' : ''}.`, 5000); sparkle(A.i); ctx.sfx && ctx.sfx('win'); }, 1600);
    } else ranks0[s] = Math.max(ranks0[s] | 0, r);
    return bonus;
  }

  // ---------- khám phá: XP khi gặp sinh vật mới / tìm bí mật / mở rương (đọc số đếm sẵn có, không móc vào từng mô-đun) ----------
  let seen = null, scanT = 3;
  const counts = () => {
    const sea = ls('island.sealife', {}), dex = ls('island.dex', {});
    return { bio: new Set([...Object.keys(sea).filter(k => sea[k]), ...Object.keys(dex).filter(k => dex[k])]).size,
      egg: ctx.eggs ? Object.keys(ctx.eggs.found || {}).length : 0, chest: ctx.treasure ? ctx.treasure.opened | 0 : 0 };
  };
  function scan() {
    if (!ranks0 && ctx.learn) ranks0 = Object.fromEntries(ACAD.map(a => [a.s, rank(a.s)]));
    const c = counts(); if (!seen) { seen = c; return; }
    const nb = c.bio - seen.bio, ns = (c.egg - seen.egg) + (c.chest - seen.chest);
    if (nb > 0) { const x = NAT[tier('natur')] * nb; addXP(x, 'sinh vật mới'); ctx.feel && setTimeout(() => ctx.feel.pop(`🔭 Sinh vật mới +${x} XP`, 'xp'), 600); }
    if (ns > 0) { const x = SEEK[tier('seeker')] * ns; addXP(x, 'khám phá'); ctx.feel && setTimeout(() => ctx.feel.pop(`🔎 Khám phá +${x} XP`, 'xp'), 600); }
    seen = c;
  }

  // ---------- huy hiệu thử thách ----------
  const badges = () => (S().badges = S().badges || {});
  function badge(id, m, score) {
    const B = badges(), o = B[id] || { m: 0, best: 0 }, up = m > o.m; o.m = Math.max(o.m, m); o.best = Math.max(o.best, score); B[id] = o; save();
    return up;
  }

  // ---------- hiệu ứng: hạt pha lê quanh nhân vật (magic.burst, 1 draw call sẵn có) + chữ lấp lánh DOM ----------
  const COLS = ['#ff5a4e', '#ff9f43', '#ffd34d', '#4cd964', '#5ac8fa', '#a78bfa'];
  function sparkle(icon) {
    const m = ctx.magic, p = ctx.player && ctx.player.pos;
    if (m && p) for (let k = 0; k < 8; k++) { const a = k * 2.39996; m.burst(p.clone().setY(p.y + 0.3 + k * 0.21), { x: Math.cos(a), y: 0.618, z: Math.sin(a), clone() { return this; } }, COLS[k % 6], 8, 3.4, 0.4); }
    if (icon && ctx.feel) ctx.feel.pop(icon, 'lv');
  }

  // ---------- MÀN LÊN CẤP ----------
  const css = document.createElement('style'); css.textContent = `
#luScr{position:fixed;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#2a1a5acc,#0b0718ee 70%);font:15px/1.45 system-ui;color:#fff;animation:luIn .382s ease-out;-webkit-tap-highlight-color:transparent}
#luScr .ray{position:absolute;left:50%;top:42%;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;background:repeating-conic-gradient(#ffe3a022 0 6deg,#0000 6deg 15deg);animation:luSpin 21s linear infinite;pointer-events:none;mask:radial-gradient(circle,#000 10%,#0000 55%);-webkit-mask:radial-gradient(circle,#000 10%,#0000 55%)}
#luScr .bx{position:relative;box-sizing:border-box;width:min(377px,calc(100vw - 26px));max-height:calc(100dvh - 26px);overflow:auto;text-align:center;padding:21px 16px 16px}
#luScr .star{font-size:89px;line-height:1;filter:drop-shadow(0 0 21px #ffd34d);animation:luPop .618s cubic-bezier(.3,1.6,.5,1) both}
#luScr h2{margin:8px 0 0;font:900 clamp(34px,10vw,55px)/1 system-ui;letter-spacing:.02em;background:linear-gradient(#fff6c8,#ffb84d);-webkit-background-clip:text;background-clip:text;color:transparent;animation:luPop .618s .146s cubic-bezier(.3,1.6,.5,1) both}
#luScr .sub{margin:8px 0 13px;font-weight:700;color:#ffe3a0;animation:luUp .618s .382s both}
#luScr .nw{display:flex;flex-direction:column;gap:5px;margin:0 0 13px;animation:luUp .618s .5s both}#luScr .nw div{background:#ffffff14;border:1px solid #ffe3a055;border-radius:13px;padding:5px 8px;text-align:left;font-size:13px}
#luScr button{min-height:44px;border:0;border-radius:22px;padding:0 21px;font:800 15px system-ui;cursor:pointer;touch-action:manipulation;margin:3px}#luScr .go{background:linear-gradient(#ffd34d,#f0a23a);color:#2a1a0a;box-shadow:0 0 21px #ffb84d88}#luScr .ok{background:#ffffff22;color:#fff}
#luScr i.sp{position:absolute;font-style:normal;pointer-events:none;animation:luFly 1.618s ease-out forwards}
@keyframes luIn{from{opacity:0}}@keyframes luSpin{to{transform:rotate(1turn)}}@keyframes luPop{from{opacity:0;transform:scale(.3)}}@keyframes luUp{from{opacity:0;transform:translateY(13px)}}
@keyframes luFly{0%{opacity:1;transform:translate(0,0) scale(.5)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.3) rotate(144deg)}}
@media (max-height:500px){#luScr .star{font-size:44px}#luScr h2{font-size:34px;margin:0}#luScr .sub{margin:3px 0 5px}#luScr .bx{padding:5px}#luScr .nw{flex-flow:row wrap;justify-content:center;margin-bottom:5px}#luScr .nw div{padding:3px 8px;font-size:12px}#luScr .nw div:first-child{flex-basis:100%;padding:0}#luScr .nw div:nth-child(n+5){display:none}}
#stBook .bn{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;padding:3px 0 8px}#stBook .bn button{flex:none;min-height:40px;border:2px solid #e2cfa6;border-radius:21px;padding:0 10px;background:#fff;font-weight:800;font-size:13px;color:#5a3a12}#stBook .bn button.on{background:var(--c,#f0a23a);border-color:var(--c,#f0a23a);color:#fff;text-shadow:0 1px 2px #0006}
#stBook .tree{position:relative;padding-left:21px}#stBook .tree:before{content:'';position:absolute;left:21px;top:21px;bottom:21px;width:3px;margin-left:-1px;background:linear-gradient(var(--c,#f0a23a),#e2cfa6);border-radius:2px}
#stBook .nd{position:relative;display:flex;align-items:center;gap:8px;margin:0 0 8px -21px;padding:5px 8px 5px 0;border-radius:13px}
#stBook .nd .ic{position:relative;z-index:1;flex:none;width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:21px;background:#fff;border:3px solid #e2cfa6}
#stBook .nd.has .ic{border-color:var(--c,#f0a23a);box-shadow:0 0 0 3px #fff,0 0 13px var(--c,#f0a23a)}#stBook .nd.max .ic{background:var(--c,#f0a23a)}#stBook .nd.lock{opacity:.55}#stBook .nd.can{background:#fff3d6}
#stBook .nd span{flex:1;min-width:0}#stBook .nd small{display:block;opacity:.8;font-size:12px}#stBook .nd .pip{color:var(--c,#f0a23a);letter-spacing:2px}
#stBook .nd .pri{min-width:44px;padding:0 8px}#stBook .nd.can .pri{animation:skPulse 1.618s ease-in-out infinite}@keyframes skPulse{50%{box-shadow:0 0 0 5px #f0a23a44}}
#stBook .ac{display:grid;grid-template-columns:1fr 1fr;gap:5px}#stBook .ac div{background:#f6ead2;border-radius:13px;padding:8px;font-size:12px}#stBook .ac b{font-size:14px}#stBook .ac .bar{height:8px;border-radius:5px;background:#e2cfa6;overflow:hidden;margin-top:3px}#stBook .ac .bar u{display:block;height:100%}
#stBook .hint{font-size:12px;opacity:.75;margin:5px 0}`;
  document.head.appendChild(css);
  const queue = []; let scr = null, waitT = 0;
  const busy = () => !!document.getElementById('lnCard') || !!document.getElementById('mgCard') || document.body.classList.contains('st-cut') || !!(ctx.intro && ctx.intro.open) || !!document.querySelector('#stBook:not([hidden])') || !!document.querySelector('#brightBox:not([hidden])') || !!document.querySelector('#moreMenu:not([hidden])');
  function levelUp(L0, L1) { queue.push([L0, L1]); }
  function show([L0, L1]) {
    const nodes = BRANCHES.flatMap(B => B.nodes.filter(n => n.lv.some(v => v > L0 && v <= L1)).map(n => `${n.i} <b>${n.n}</b> · ${B.i} ${B.n}`));
    scr = document.createElement('div'); scr.id = 'luScr';
    scr.innerHTML = `<div class="ray"></div><div class="bx"><div class="star">⭐</div><h2>CẤP ${L1}</h2><div class="sub">+${L1 - L0} điểm kỹ năng 🌟 · Tổng: ${points()} điểm</div>
      ${nodes.length ? `<div class="nw"><div style="text-align:center;border:0;background:none">✨ Mở khoá mới:</div>${nodes.slice(0, 5).map(n => `<div>${n}</div>`).join('')}</div>` : ''}
      <button class="go" data-lu="tree">🌟 Mở cây kỹ năng</button><button class="ok" data-lu="x">Tiếp tục ▶</button></div>`;
    for (let k = 0; k < 21; k++) { const i = document.createElement('i'); i.className = 'sp'; i.textContent = ['✦', '✧', '⭐', '💎', '✨'][k % 5]; const a = k * 2.39996, r = 89 + (k % 5) * 34;
      i.style.cssText = `left:50%;top:42%;font-size:${13 + (k % 4) * 8}px;color:${COLS[k % 6]};--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;animation-delay:${(k % 8) * 0.055}s`; scr.appendChild(i); }
    document.body.appendChild(scr); document.body.classList.add('rs-modal');
    scr.onclick = e => { const b = e.target.closest('[data-lu]'); if (!b && e.target.closest('.bx')) return; closeScr(); if (b && b.dataset.lu === 'tree' && ctx.story && ctx.story.journal) ctx.story.journal.open('skill'); };
    if (ctx.note) [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => ctx.note(f, 0.08, 1.3), i * 110)); else ctx.sfx && ctx.sfx('open');
    ctx.vibrate && ctx.vibrate([34, 55, 34, 55, 89]); ctx.player && ctx.player.emote && ctx.player.emote('cheer'); sparkle(); ctx.juice && ctx.juice('levelup');   // + hạt quanh người, rung camera, dừng khung
    waitT = 8.5;
  }
  function closeScr() { if (!scr) return; scr.remove(); scr = null; if (!document.querySelector('#stBook:not([hidden])')) document.body.classList.remove('rs-modal'); }
  addEventListener('keydown', e => { if (scr && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) { e.stopImmediatePropagation(); e.preventDefault(); closeScr(); } }, true);

  // ---------- giao diện trong 📔 Sổ tay › 🌟 Kỹ năng ----------
  let sub = 'magic';
  const SUBS = [...BRANCHES.map(B => [B.id, `${B.i} ${B.n}`, B.col]), ['acad', '📚 Học thuật', '#f0a23a'], ['spell', '🪄 Cấp phép', '#a78bfa'], ['trial', '🏆 Huy hiệu', '#d4a24a']];
  function render() {
    const p = prof(), col = (SUBS.find(x => x[0] === sub) || [])[2];
    let h = `<h4>🌟 Điểm kỹ năng: ${points()} <small>(cấp ${p ? p.level : 1} · mỗi lần lên cấp +1 điểm)</small></h4>
      <div class="bn">${SUBS.map(([k, n, c]) => `<button data-sub="${k}" class="${k === sub ? 'on' : ''}" style="--c:${c}">${n}</button>`).join('')}</div>`;
    const B = BRANCHES.find(b => b.id === sub);
    if (B) h += `<div class="tree" style="--c:${B.col}">${B.nodes.map(N => { const st = nodeState(N), t = st.t;
      return `<div class="nd ${t ? 'has' : ''} ${t >= 3 ? 'max' : ''} ${st.ok ? 'can' : ''} ${!t && !st.ok ? 'lock' : ''}"><div class="ic">${N.i}</div><span><b>${N.n}</b> <span class="pip">${'●'.repeat(t)}${'○'.repeat(3 - t)}</span>
        <small>${t ? 'Hiện tại: ' + esc(N.d(t)) + '<br>' : ''}${t < 3 ? `Bậc ${t + 1}: ${esc(N.d(t + 1))}${st.ok ? '' : ` · 🔒 ${esc(st.why)}`}` : '✅ Đã tối đa!'}</small></span>
        <button class="pri" data-node="${N.id}" ${st.ok ? '' : 'disabled'} aria-label="Học ${N.n}">＋</button></div>`; }).join('')}</div>
      <p class="hint">💡 Điểm kỹ năng có khi lên cấp: trả lời đúng câu hỏi, làm nhiệm vụ, khám phá, thử thách ở Học viện.</p>`;
    if (sub === 'acad') { const L = stats();
      h += `<div class="ac">${ACAD.map(A => { const x = L ? L[A.s] : { ok: 0, n: 0 }, r = rankOf(x.ok), nx = RANK_AT[r];
        return `<div><b>${A.i} ${A.n}</b><br>Hạng <b>${RANK_N[r]}</b> · ${x.ok} câu đúng<div class="bar"><u style="width:${nx ? Math.min(100, x.ok / nx * 100) : 100}%;background:${A.col}"></u></div><small>${nx ? `Còn ${nx - x.ok} câu tới hạng ${RANK_N[r + 1]}` : 'Bậc thầy! 🏆'} · +${RANK_XP[r]} XP/câu</small></div>`; }).join('')}</div>
        <p class="hint">📚 Hạng môn tự lên khi em trả lời đúng (không tốn điểm). Hạng Khoa học / Toán mở cấp cho các phép cùng môn.</p>
        <button class="pri" data-review>📚 Ôn tập 5 câu (+XP)</button>`; }
    if (sub === 'spell') { const M = ctx.magic;
      if (!M || !M.hasWand) h += '<p>🪄 Em chưa có đũa phép. Ghé <b>Tiệm Đũa Pha Lê</b> cạnh bến thuyền hoặc đại sảnh Học viện để nhận đũa.</p>';
      else h += M.list.filter(sp => !['broom', 'build', 'stars'].includes(sp.id)).map(sp => { const u = upState(sp), L = u.L, pk = SPELL_PERK[sp.id];
        return `<div class="nd ${L > 1 ? 'has' : ''} ${L >= SPELL_MAX ? 'max' : ''} ${u.ok ? 'can' : ''}" style="margin-left:0"><div class="ic">${sp.icon}</div><span><b>${esc(sp.name)}</b> <span class="pip">${'★'.repeat(L)}${'☆'.repeat(SPELL_MAX - L)}</span>
          <small>${pk ? esc(pk(L)) : `Tầm ×${LV.reach(L).toFixed(2)}`}${L < SPELL_MAX ? `<br>Cấp ${L + 1}: ${pk ? esc(pk(L + 1)) : 'tầm xa hơn, hạt đẹp hơn'}${u.ok ? '' : ` · 🔒 ${esc(u.why)}`}` : '<br>✅ Cấp tối đa!'}</small></span>
          <button class="pri" data-up="${sp.id}" ${u.ok ? '' : 'disabled'} aria-label="Nâng cấp ${esc(sp.name)}">⬆</button></div>`; }).join('') + '<p class="hint">🪄 Nâng cấp phép miễn phí: niệm phép nhiều lần + học giỏi môn của phép.</p>';
    }
    if (sub === 'trial') { const Bd = badges();
      h += TRIALS.map(T => { const o = Bd[T.id] || { m: 0, best: 0 };
        return `<div class="nd ${o.m ? 'has' : ''} ${o.m >= 3 ? 'max' : ''}" style="margin-left:0;--c:#d4a24a"><div class="ic">${o.m ? MEDAL[o.m] : T.i}</div><span><b>${T.i} ${T.n}</b> · ${T.sec} giây<small>${o.m ? `Huy hiệu ${MEDAL_N[o.m]} · kỷ lục ${o.best}` : 'Chưa có huy hiệu'} · 🥉${T.medal[0]} 🥈${T.medal[1]} 🥇${T.medal[2]}</small></span></div>`; }).join('')
        + `<p class="hint">🏆 Thử thách ở <b>Học viện Pha Lê</b> — Bia Thử Thách cạnh Sân Luyện Đũa (sân phía bắc lâu đài). Độ khó theo lớp của em.</p>${ctx.trials ? '<button class="pri" data-trial>🏆 Chơi thử thách ngay</button>' : ''}`;
    }
    return h;
  }
  function click(b) {
    if (b.dataset.sub) { sub = b.dataset.sub; ctx.sfx && ctx.sfx('ui'); return 'render'; }
    if (b.dataset.node) { learnNode(b.dataset.node); return 'render'; }
    if (b.dataset.up) { upgrade(b.dataset.up); return 'render'; }
    if (b.dataset.trial !== undefined && ctx.trials) return () => ctx.trials.menu();
    return null;
  }

  let lastLv = null, lvT = 0;   // bắt lên cấp từ MỌI nguồn XP (câu hỏi, nhiệm vụ, mini game…): so cấp tài khoản mỗi 0,5 s
  function update(dt) {
    if ((lvT -= dt) <= 0) { lvT = 0.5; const p = prof();
      if (p && lastLv && lastLv.n === ctx.account.name && p.level > lastLv.l) levelUp(lastLv.l, p.level); lastLv = p && { n: ctx.account.name, l: p.level }; }
    if ((scanT -= dt) <= 0) { scanT = 2; scan(); }
    ctx.trials && ctx.trials.tick(dt);   // 🏆 thử thách Học viện (academy/trials.js) chạy ở mọi nơi
    if (scr && (waitT -= dt) <= 0) closeScr();
    if (!scr && queue.length && !busy()) { const a = queue.shift(), b = queue.length ? queue.splice(0).pop() : a; show([a[0], b[1]]); }   // gộp nhiều lần lên cấp liền nhau thành 1 màn
  }
  if (ctx.magic && ctx.magic.onCast) ctx.magic.onCast(onCast);
  const api = { tier, points, spellLv, reachMul, cdMul, fxMul, rank, onAnswer, levelUp, learnNode, upgrade, upState, render, click, update, badge, sparkle, award: (n, why) => addXP(n, why), get sub() { return sub; }, set sub(v) { sub = v; }, get screen() { return scr; } };
  return ctx.skills = api;
}
