// teacher-quiz.js — HỘI THOẠI TRONG THẾ GIỚI 3D: bong bóng thoại nổi trên đầu người (bám vị trí 3D mỗi khung hình), không mở màn hình riêng.
//   • 21 bạn & thầy cô, người dân: bấm E / nút → 2–3 câu theo tính cách (data/talk.js) → 1 câu đố theo môn HOẶC nhiệm vụ nhỏ:
//       tìm đồ (món đồ nổi 3D quanh đó, tới gần là nhặt, mang về), mang thư (đưa cho người khác trong trường), dẫn đường (chọn hướng Bắc/Nam/Đông/Tây).
//   • Chủ trò mini game: intro(key, chỗ cửa, vào) — 2–3 câu + 1 câu hỏi đúng chủ đề rồi mới vào chơi (lessons.js/school-town.js gọi).
//   • Tiết học: lesson({ subj, n, at }) — 3–5 câu liên tiếp ngay trong phòng học 3D (bảng nổi trên bục giảng).
//   Thưởng: ⭐ sao + ghi "📒 Sổ học tập" (ctx.reward / ctx.book; localStorage 'island.inventory'.sao, 'island.book').
//   Ngân hàng câu: data/quiz-bank.json (lớp 1–9 · Toán, Tiếng Việt, Khoa học, LS–ĐL), giải thích ngắn khi sai. Lớp lưu 'island.grade'.
//   Người gần nhất do town-people.js đặt vào ctx.nearNpc (≤ 2,6 m, có id/kind để tra tính cách).
// φ: bong bóng rộng 377 px (Fibonacci), chữ 13/15/21, bo 21, nút cao 44, lề 8/13, đuôi 13; món đồ nổi 0,618 m, xoay 1/φ vòng/s.
import * as THREE from 'three';
import { emote } from './characters.js';
import { to3, TOWN_Y } from './layout.js';
import { qcard, closeQ } from './quiz-ui.js';
import { personaOf, PERSONA, PLACES, GAME_INTRO, schoolSource } from './data/talk.js';
import { bindNpcMemory, npcIdOf, addAffinity, getRelation, listRelations, reputationSummary, secretOf, markClueSeen, claimGift, shopDiscountFor, TIERS } from './npc-memory.js';

const SUBJ = ['toan', 'tv', 'kh', 'lsdl'], GRADE = 'island.grade', SEEN = 'island.tq.seen', INV = 'island.inventory', BOOK = 'island.book', DONE = 'island.talk.done';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const today = () => new Date().toDateString();
const DIR4 = ['Đông', 'Nam', 'Tây', 'Bắc'];   // −z là hướng bắc (như bản đồ & quests.js)
const dir4 = (dx, dz) => DIR4[((Math.round(Math.atan2(dz, dx) / (Math.PI / 2)) % 4) + 4) % 4];
const shuffle = q => { const o = [0, 1, 2, 3].sort(() => Math.random() - 0.5); return { q: q.q, c: o.map(k => q.c[k]), a: o.indexOf(q.a), e: q.e }; };

export function createTeacherQuiz(ctx) {
  bindNpcMemory(ctx);
  let bank = null; const ready = fetch(new URL('./data/quiz-bank.json', import.meta.url)).then(r => r.json()).then(b => (bank = b)).catch(() => null);
  const css = document.createElement('style'); css.textContent = `
#tQuiz{position:fixed;left:0;top:0;z-index:27;box-sizing:border-box;width:min(377px,calc(100vw - 26px));background:#fffaf0f2;color:#3a2a1a;border-radius:21px;padding:8px 13px 13px;font:14px/1.45 system-ui;text-align:center;box-shadow:0 8px 21px #0005;border:2px solid #f0a23a;will-change:transform}
#tQuiz::after{content:'';position:absolute;left:var(--tail,50%);bottom:-13px;margin-left:-13px;border:13px solid transparent;border-bottom:0;border-top-color:#f0a23a}
#tQuiz.board{background:#24463af2;color:#f4f1e6;border-color:#a8784a}#tQuiz.board::after{border-top-color:#a8784a}#tQuiz.board .who,#tQuiz.board .ex{color:#f4f1e6}
#tQuiz .who{display:flex;align-items:center;gap:5px;text-align:left;font-size:13px}#tQuiz .who b{font-size:14px}#tQuiz .who span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#tQuiz button{cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;font-family:system-ui}
#tQuiz .chip{padding:3px 8px;border-radius:13px;border:0;background:#f3e3c3;font-weight:700;font-size:12px;color:#5a3a12;min-height:30px}
#tQuiz .x{width:30px;height:30px;border-radius:50%;border:0;background:#e8dcc6;font-weight:800;color:#5a4a3a}
#tQuiz .rep{display:flex;align-items:center;gap:6px;margin:6px 0 3px;padding:4px 8px;border-radius:10px;background:#f5ead3;font-size:12px;text-align:left;color:#4a3518;cursor:pointer}
#tQuiz .rep .rt{font-weight:800;white-space:nowrap}#tQuiz .rep .rbar{flex:1;height:6px;border-radius:4px;background:#e2cfa6;overflow:hidden;min-width:42px}
#tQuiz .rep .rbar u{display:block;height:100%;border-radius:4px;transition:width .262s}#tQuiz .rep .rpts{font-weight:700;opacity:.85;white-space:nowrap}
#tQuiz .rep .rbtn{padding:3px 8px;border-radius:10px;border:1px solid #d9b677;background:#fff4dc;font-weight:800;font-size:11px;color:#6e4308;min-height:30px;white-space:nowrap}
#tQuiz .lore{margin:6px 0 3px;padding:6px 10px;border-radius:13px;background:#fff1d0;border:1px solid #e6b86a;text-align:left;font-size:12.5px;line-height:1.4;color:#4a3210}
#tQuiz .lore b{display:block;margin-bottom:2px;color:#7a4400}
@media (max-height:500px){#tQuiz{max-height:calc(100dvh - 89px);overflow-y:auto;padding:6px 10px 10px}#tQuiz::after{display:none}}
#tQuiz h3{font-size:16px;line-height:1.35;margin:5px 0 8px}#tQuiz .say{font-size:15px;font-weight:600;margin:8px 0 5px;min-height:21px}
#tQuiz .dots{font-size:10px;letter-spacing:3px;opacity:.5}
#tQuiz .ch{display:grid;grid-template-columns:1fr 1fr;gap:5px}
#tQuiz .ch button{min-height:44px;padding:5px 8px;border-radius:13px;border:2px solid transparent;background:#f1e6cf;font-weight:700;font-size:14px;line-height:1.25;color:#3a2a1a}
#tQuiz .ch button i{font-style:normal;opacity:.5;margin-right:3px}
#tQuiz .ch button.ok{background:#c9efc9;border-color:#3fa36b}#tQuiz .ch button.bad{background:#ffd0c8;border-color:#d2553f}
#tQuiz .ex{margin:8px 0 0;font-size:13px;line-height:1.45}#tQuiz .row{display:grid;grid-template-columns:1.618fr 1fr;gap:5px;margin-top:8px}
#tQuiz .row.one{grid-template-columns:1fr}
#tQuiz .row button{min-height:44px;border-radius:21px;border:0;font-weight:800;font-size:14px;background:#f0a23a;color:#2a1a0a}#tQuiz .row .bye{background:#e8dcc6;color:#5a4a3a}
#tQuiz .grades{display:grid;grid-template-columns:repeat(9,1fr);gap:3px;margin:5px 0 0}#tQuiz .grades button{min-height:44px;border-radius:8px;border:2px solid #e2cfa6;background:#fff;font-weight:800;font-size:16px;color:#5a3a12;padding:0}
#tQuiz .grades button.on{background:#f0a23a;border-color:#c97c18}
body.rs-modal #tQuiz,body.mg-on #tQuiz{display:none}
#npcRepBox{position:fixed;inset:0;z-index:44;display:flex;align-items:center;justify-content:center;background:#0007;font:14px/1.45 system-ui}
#npcRepBox .card{box-sizing:border-box;width:min(520px,calc(100vw - 20px));max-height:calc(100dvh - 34px);display:flex;flex-direction:column;background:#fff8ec;color:#2e2418;border:3px solid #f0a23a;border-radius:21px;box-shadow:0 13px 34px #0008;overflow:hidden}
#npcRepBox .hd{display:flex;align-items:center;gap:8px;padding:10px 16px;background:#f3e3c3}#npcRepBox .hd h3{margin:0;font:800 16px system-ui;flex:1}
#npcRepBox .hd .bk{height:42px;padding:0 13px;border-radius:21px;border:1.5px solid #d5b47a;background:#fff8ec;color:#5a3a12;font:800 13px system-ui;cursor:pointer;white-space:nowrap}
#npcRepBox .hd .x{width:42px;height:42px;border-radius:50%;border:0;background:#e8dcc6;font:800 16px system-ui;cursor:pointer}
#npcRepBox .bd{overflow:auto;padding:10px 16px 16px}#npcRepBox .sum{background:#fff;border:2px solid #eadbbd;border-radius:13px;padding:10px 13px;margin-bottom:10px;font-size:13px}
#npcRepBox .disc{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}#npcRepBox .disc span{background:#e6f6f1;color:#1d6f55;border:1px solid #8fd1ba;border-radius:10px;padding:3px 8px;font-weight:700;font-size:12px}
#npcRepBox .it{background:#fff;border:1.5px solid #eadbbd;border-radius:13px;padding:10px 13px;margin-bottom:8px}
#npcRepBox .itTop{display:flex;align-items:center;gap:6px}#npcRepBox .itTop b{flex:1}#npcRepBox .itBar{height:6px;border-radius:4px;background:#efe3cc;overflow:hidden;margin:6px 0}#npcRepBox .itBar u{display:block;height:100%;border-radius:4px}
#npcRepBox .itLore{font-size:12.5px;color:#5a4322;background:#fff6dc;border-radius:10px;padding:6px 10px;margin-top:6px}
#npcRepBox .gbtn{margin-top:6px;min-height:34px;padding:4px 10px;border-radius:10px;border:1.5px solid #ff5fa8;background:#fff0f7;color:#a3195b;font:800 12px system-ui;cursor:pointer}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'tQuiz'; el.hidden = true; document.body.appendChild(el);
  let who = null, next = null, showLore = false;   // next: hành động của nút E / Enter ở bước hiện tại
  let asking = false;
  const close = () => { if (asking) { asking = false; closeQ(); } ctx.talkHold = null; if (who && who.onClose) { const f = who.onClose; who.onClose = null; f(); } el.hidden = true; who = null; next = null; showLore = false; };

  // ---------- Quan hệ NPC & Danh tiếng ----------
  function claimSouvenir(id, npcName) {
    const g = claimGift(id, ctx);
    if (g.ok && g.souvenir) {
      ctx.sfx && ctx.sfx('win');
      ctx.juice && ctx.juice('unlock', { text: g.souvenir.icon });
      ctx.toast && ctx.toast(`🎁 <b>Tri kỷ với ${esc(npcName)}!</b> Nhận kỷ vật: ${g.souvenir.icon} <b>${esc(g.souvenir.title)}</b> (+${g.souvenir.bonusGold} 🪙)!`, 5500);
    }
    return g;
  }
  function gainAffinity(idOrNpc, pts, reason, meta) {
    if (!idOrNpc) return null;
    const res = addAffinity(idOrNpc, pts, reason, meta);
    const nm = (meta && meta.name) || (who && who.title) || res.id;
    if (res.leveledUp) {
      ctx.sfx && ctx.sfx('win');
      ctx.toast && ctx.toast(`${res.tier.icon} Quan hệ với <b>${esc(nm)}</b> đạt bậc <b>${res.tier.name}</b> (${res.pts} điểm)!${res.unlockedClue ? '<br>🤫 Đã mở khoá <b>câu chuyện bí mật</b>!' : ''}${res.unlockedBest ? '<br>💖 Mở khoá <b>quà Tri kỷ & giảm giá cửa hàng</b>!' : ''}`, 5000);
    }
    if (res.tier.level >= 3) claimSouvenir(res.id, nm);
    return res;
  }
  let repModal = null, repWasFrozen = false, repFromShop = null;
  function closeRelations(toShop = false) {
    if (!repModal) return;
    const backTab = toShop ? repFromShop : null;
    repModal.remove(); repModal = null; repFromShop = null;
    document.body.classList.remove('rs-modal');
    ctx.player.frozen = repWasFrozen;
    if (backTab && ctx.shop) ctx.shop.open(backTab);
  }
  function renderRelationsBody() {
    if (!repModal) return;
    const prof = ctx.account && ctx.account.profile;
    const sum = reputationSummary(prof);
    const tabs = [['wear', '👕 Đồ mặc'], ['use', '🎁 Vật phẩm'], ['ride', '🚲 Phương tiện'], ['pet', '🐾 Thú cưng']];
    const discs = tabs.map(([t, lb]) => { const d = shopDiscountFor(t, prof); return `<span>${lb}: ${d.pct ? `−${d.pct}%` : '0%'}</span>`; }).join('');
    const listHtml = sum.list.length ? sum.list.map(r => {
      const lore = r.hasClue ? secretOf({ id: r.id, name: r.name, kind: r.kind }) : null;
      const sov = prof?.souvenirs?.[r.id];
      const giftUi = sov
        ? `<div style="margin-top:6px;font-size:12px;color:#8c285e"><b>🎁 Kỷ vật Tri kỷ:</b> ${sov.icon} ${esc(sov.title)}</div>`
        : (r.hasBest ? `<button class="gbtn" data-claim="${esc(r.id)}" data-nm="${esc(r.name)}">🎁 Nhận kỷ vật Tri kỷ</button>` : '');
      return `<div class="it"><div class="itTop"><span>${r.tier.icon}</span><b>${esc(r.name)}</b><span>${esc(r.tier.name)} · ${r.pts}${r.nextTier ? '/' + r.nextMin : '+'} điểm</span></div>
        <div class="itBar"><u style="width:${r.pct}%;background:${r.tier.color}"></u></div>
        ${lore ? `<div class="itLore">🤫 <b>${esc(lore.title)}:</b> ${esc(lore.text)}</div>` : `<small style="opacity:.7">Đạt bậc Thân (8 điểm) để mở manh mối bí mật · Tri kỷ (21 điểm) để nhận quà & giảm giá 10–15%.</small>`}
        ${giftUi}</div>`;
    }).join('') : '<p style="text-align:center;opacity:.75">Hãy lại gần và bấm nói chuyện hoặc giúp đỡ bạn bè, thầy cô quanh đảo để xây dựng danh tiếng!</p>';
    repModal.querySelector('.bd').innerHTML = `<div class="sum"><b>🌟 ${esc(sum.renownTitle)}</b> · Tổng điểm: <b>${sum.totalPts}</b> · Tri kỷ: <b>${sum.bestFriends.length}</b> · Thân: <b>${sum.closeFriends.length}</b>
      <div class="disc">${discs}</div></div>${listHtml}`;
  }
  function openRelations(opts = {}) {
    if (repModal) return closeRelations();
    repFromShop = opts && opts.fromShop ? opts.fromShop : null;
    repWasFrozen = !!ctx.player.frozen;
    ctx.player.frozen = true;
    document.body.classList.add('rs-modal');
    repModal = document.createElement('div');
    repModal.id = 'npcRepBox';
    repModal.innerHTML = `<div class="card"><div class="hd"><h3>🤝 Danh tiếng & Quan hệ NPC</h3>${repFromShop ? '<button class="bk" data-back>🛒 Cửa hàng</button>' : ''}<button class="x" aria-label="Đóng">✕</button></div><div class="bd"></div></div>`;
    renderRelationsBody();
    repModal.onclick = e => {
      if (e.target === repModal || e.target.closest('.x')) return closeRelations(false);
      if (e.target.closest('[data-back]')) return closeRelations(true);
      const cb = e.target.closest('[data-claim]');
      if (cb) { claimSouvenir(cb.dataset.claim, cb.dataset.nm || cb.dataset.claim); renderRelationsBody(); }
    };
    document.body.appendChild(repModal);
    ctx.sfx && ctx.sfx('ui');
  }
  {
    const menu = document.getElementById('moreMenu');
    if (menu && !document.getElementById('bNpcRep')) {
      const b = document.createElement('button');
      b.id = 'bNpcRep';
      b.textContent = '🤝 Danh tiếng & Quan hệ';
      b.onclick = () => { const more = document.getElementById('bMore'); if (more && more.getAttribute('aria-expanded') === 'true') more.click(); openRelations(); };
      menu.appendChild(b);
    }
  }

  // ---------- Thưởng ⭐ + Sổ học tập ----------
  ctx.reward = (n, note) => {
    const v = load(INV, {}); v.sao = v.sao || { icon: '⭐', n: 0 }; v.sao.n += n; save(INV, v);
    if (note) { const b = load(BOOK, []); b.push({ t: Date.now(), note, n }); while (b.length > 89) b.shift(); save(BOOK, b); }
    ctx.questEvent && ctx.questEvent('stars');
  };
  ctx.stars = () => load(INV, {}).sao?.n || 0;
  ctx.book = () => load(BOOK, []);
  const logQ = (subj, ok) => { dispatchEvent(new CustomEvent('rw-learn', { detail: { s: (bank?.subjects?.[subj]?.name || subj), ok } })); const b = load(BOOK, []), d = today(), last = b[b.length - 1]; if (last && last.d === d && last.s === subj) { last.k++; last.ok += ok ? 1 : 0; } else b.push({ t: Date.now(), d, s: subj, k: 1, ok: ok ? 1 : 0, note: (bank?.subjects[subj]?.name || subj) }); while (b.length > 89) b.shift(); save(BOOK, b); };

  addEventListener('keydown', e => {
    if (repModal && e.code === 'Escape') { closeRelations(); return; }
    if (el.hidden || e.repeat) return;
    if (e.code === 'Escape') return close();
    const n = '1234'.indexOf(e.key), k = el.querySelector(`[data-k="${n}"]`); if (n >= 0 && k && !k.disabled) { k.click(); return; }
    const g = '123456789'.indexOf(e.key); if (g >= 0 && el.querySelector('[data-g]')) { el.querySelector(`[data-g="${g + 1}"]`).click(); return; }
    if (e.code === 'Enter' && next) next();
  });

  const subjName = (s, g) => { const S = bank.subjects[s]; return (g <= 3 && S.name13) || (g >= 6 && S.name69) || S.name; };
  let lq = null;   // câu đang hỏi từ ngân hàng chung (learn.js) → ghi kết quả cho học thích ứng
  function pick(g, s) {   // câu chưa hỏi của lớp g môn s; hết thì xoá dấu đã hỏi của nhóm đó
    if (ctx.learn) { lq = ctx.learn.pick(s, { grade: ctx.learn.grade ? 0 : g }); const o = [0, 1, 2, 3].slice(0, lq.c.length).sort(() => Math.random() - 0.5); return { q: lq.q, c: o.map(k => lq.c[k]), a: o.indexOf(0), e: lq.e }; }
    const list = bank.grades[g]?.[s] || [], seen = load(SEEN, {}), key = g + s; let used = seen[key] || [];
    let idx = list.map((_, i) => i).filter(i => !used.includes(i)); if (!idx.length) { used = []; idx = list.map((_, i) => i); }
    const i = idx[(Math.random() * idx.length) | 0]; used.push(i); seen[key] = used; save(SEEN, seen);
    return shuffle(list[i]);
  }
  // ---------- Khung bong bóng ----------
  function repBar() {
    if (!who || !who.repId) return '';
    const r = getRelation(who.repId, ctx.account && ctx.account.profile);
    const ptsLabel = r.nextTier ? `${r.pts}/${r.nextMin}` : `${r.pts} · Tối đa`;
    const giftBtn = r.hasBest && !r.giftClaimed ? `<button class="rbtn" data-gift>🎁 Nhận quà</button>` : '';
    const loreBtn = r.hasClue ? `<button class="rbtn" data-lore>${showLore ? 'Ẩn bí mật' : '🤫 Bí mật'}</button>` : '';
    const loreBox = r.hasClue && showLore ? (() => { const L = secretOf({ id: who.repId, name: who.title, kind: who.kind }); return `<div class="lore"><b>🤫 ${esc(L.title)}</b>${esc(L.text)}</div>`; })() : '';
    return `<div class="rep" title="Chạm để mở Sổ Danh tiếng & Quan hệ"><span class="rt">${r.tier.icon} ${esc(r.tier.name)}</span><div class="rbar"><u style="width:${r.pct}%;background:${r.tier.color}"></u></div><span class="rpts">${ptsLabel}</span>${giftBtn}${loreBtn}</div>${loreBox}`;
  }
  function head(chip) {
    return `<div class="who">${who.ava || '💬'}<span><b>${esc(who.title)}</b>${chip ? ' · ' + chip : ''}</span>${who.grade ? `<button class="chip" data-grade>Lớp ${load(GRADE, 0) || '?'} ✎</button>` : ''}<button class="x" aria-label="Đóng">✕</button></div>${repBar()}`;
  }
  const bindHead = rerender => {
    el.querySelector('.x').onclick = close;
    const c = el.querySelector('[data-grade]'); if (c) c.onclick = () => chooseGrade(who.redo || close);
    const lb = el.querySelector('[data-lore]');
    if (lb) lb.onclick = e => { e.stopPropagation(); showLore = !showLore; if (showLore && who?.repId) markClueSeen(who.repId); ctx.sfx && ctx.sfx('ui'); if (rerender) rerender(); };
    const gb = el.querySelector('[data-gift]');
    if (gb) gb.onclick = e => { e.stopPropagation(); if (who?.repId) claimSouvenir(who.repId, who.title); if (rerender) rerender(); };
    const rb = el.querySelector('.rep');
    if (rb) rb.onclick = e => { if (!e.target.closest('button')) openRelations(); };
  };
  const row = (a, b) => `<div class="row${b ? '' : ' one'}"><button class="go">${a}</button>${b ? `<button class="bye">${b}</button>` : ''}</div>`;
  const bindRow = (fa, fb = close) => { const a = el.querySelector('.go'), b = el.querySelector('.bye'), A = () => who && fa(), B = () => who && fb(); if (a) a.onclick = A; if (b) b.onclick = B; next = A; };
  function chooseGrade(then) {
    const g0 = load(GRADE, 0); next = null;
    el.innerHTML = `${head('')}<h3>🎒 Em học lớp mấy? Đố đúng bài lớp em nhé!</h3><div class="grades">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(g => `<button data-g="${g}" class="${g === g0 ? 'on' : ''}">${g}</button>`).join('')}</div>`;
    bindHead(); el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { save(GRADE, +b.dataset.g); ctx.sfx && ctx.sfx('ui'); then(); });
  }
  // nói lần lượt từng câu; xong → then()
  function sayLines(lines, then, skip) {
    let i = 0;
    const show = () => {
      if (!who) return; if (i >= lines.length) return then();
      el.innerHTML = `${head(who.chip || '')}<p class="say">${esc(lines[i])}</p><div class="dots">${lines.map((_, j) => j === i ? '●' : '○').join('')}</div>${row(i < lines.length - 1 ? 'Tiếp ▶' : (who.lastLabel || 'Tiếp ▶'), skip || '👋 Tạm biệt')}`;
      bindHead(show); bindRow(() => { i++; ctx.sfx && ctx.sfx('ui'); show(); }, skip ? () => then(true) : close);
      if (who.e?.hero && i === 0) emote(who.e.hero, who.e.st, 'cheer');
    };
    show();
  }
  // 1 câu hỏi (đã xáo) → done(ok); nhãn nút tiếp theo do người gọi đặt
  function askQ(q, chip, done, after) {
    next = null; asking = true; el.hidden = true; const w = who;
    qcard({ ava: w.ava || '💬', title: esc(w.title), chip, tone: el.className === 'board' ? 'board' : '', lock: ctx.player,
      head: w.grade ? `<button class="chip" data-grade>Lớp ${load(GRADE, 0) || '?'} ✎</button>` : '', onHead: e => { const c = e.querySelector('[data-grade]'); if (c) c.onclick = () => { closeQ(); asking = false; if (who === w) { el.hidden = false; chooseGrade(w.redo || close); } }; },
      q: esc(q.q), choices: q.c.map(esc), a: q.a, explain: esc(q.e), next: after[0], alt: after[1],
      onPick: ok => {
        const r = done(ok) || {};
        if (ok) { ctx.sfx && ctx.sfx('ok'); ctx.player.emote && ctx.player.emote('cheer'); if (who?.e?.hero) emote(who.e.hero, who.e.st, 'cheer'); }
        else { ctx.sfx && ctx.sfx('bad'); if (who?.e?.hero) emote(who.e.hero, who.e.st, 'no'); }
        return r.prize || '';
      } }).then(r => {
      if (!asking || who !== w) return; asking = false;
      if (!r) return close();   // ✕ / Esc: đóng hẳn, không phạt; lần sau hỏi lại
      el.hidden = false; (r.alt ? (after[3] || close) : after[2])();
    });
  }
  // câu đố theo môn & lớp (vòng lặp "Câu khác"); đúng liền 3 câu → thưởng thêm 1 ⭐
  let streak = 0;
  function quiz(subj) {
    who.grade = true; who.redo = () => quiz(subj);
    const g = load(GRADE, 0); if (!g) return chooseGrade(() => quiz(subj));
    const S = bank.subjects[subj], chip = `${S.icon} ${subjName(subj, g)}`;
    askQ(pick(g, subj), chip, ok => { logQ(subj, ok); if (lq && ctx.learn) { ctx.learn.record(lq, ok); lq = null; } streak = ok ? streak + 1 : 0; if (!ok) return; const bonus = streak % 3 === 0; ctx.reward(bonus ? 2 : 1, bonus ? `Chuỗi ${streak} câu đúng` : undefined); ctx.questEvent && ctx.questEvent('quiz'); const rep = who?.repId ? gainAffinity(who.repId, 2, 'quiz', { name: who.title, role: who.role, kind: who.kind }) : null; const repTxt = rep && rep.delta ? ` · +${rep.delta} ${rep.tier.icon}` : ''; return { prize: (bonus ? `+2 ⭐ 🔥 Chuỗi ${streak} câu đúng liền!` : `+1 ⭐${streak > 1 ? ` · chuỗi ${streak}` : ''}`) + repTxt }; },
      ['❓ Câu khác', '👋 Tạm biệt', () => quiz(subj)]);
  }
  const markDone = id => { const d = load(DONE, {}); if (d.day !== today()) { d.day = today(); d.ids = []; } if (!d.ids.includes(id)) d.ids.push(id); save(DONE, d); };
  const doneToday = id => { const d = load(DONE, {}); return d.day === today() && (d.ids || []).includes(id); };

  // ---------- Nhiệm vụ nhỏ (1 việc một lúc) ----------
  let task = null;   // { type:'find'|'letter', giver, giverName, item, name, to, toName, got, x, z, y, thanks }
  const src = () => schoolSource(ctx);
  const agentById = id => { const RS = src(); return RS && RS.agents && RS.agents.find(a => a.id === id); };
  const posOf = a => { const [x, z] = to3(a.x, a.y); return [x, z]; };
  const groundY = (x, z) => { const g = ctx.groundExtra ? ctx.groundExtra(x, z, 9) : -99; return g > -50 ? g : Math.max(TOWN_Y, ctx.terrain.heightAt(x, z)); };
  const shortName = n => String(n).split('·')[0].trim();
  const nameOfId = id => { const a = agentById(id); return a ? shortName(a.name) : id; };
  function hintTo(x, z, what) { const p = ctx.player.pos, d = Math.hypot(x - p.x, z - p.z); return `${what} ở phía <b>${dir4(x - p.x, z - p.z)}</b>, cách khoảng <b>${Math.max(1, Math.round(d))} m</b>.`; }
  // dấu nổi 3D (1 sprite emoji, 1 draw call): món đồ cần tìm hoặc người cần đưa thư
  const mc = document.createElement('canvas'); mc.width = mc.height = 128;
  const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(mc), transparent: true, depthWrite: false }));
  marker.scale.set(0.618 * 1.618, 0.618 * 1.618, 1); marker.visible = false; marker.renderOrder = 6; ctx.scene.add(marker);
  const setMarker = icon => { const k = mc.getContext('2d'); k.clearRect(0, 0, 128, 128); k.fillStyle = '#fff8e0d0'; k.beginPath(); k.arc(64, 64, 58, 0, 7); k.fill(); k.lineWidth = 6; k.strokeStyle = '#f0a23a'; k.stroke(); k.font = '72px system-ui'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(icon, 64, 70); marker.material.map.needsUpdate = true; };
  function placeItem(cx, cz) {   // chỗ đặt đồ: vòng 8–21 m quanh người giao, đất bằng, không đè nhà
    const GA = 2.39996;
    for (let i = 0; i < 89; i++) {
      const r = 8 + (i % 13), a = i * GA + Math.random(), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (ctx.terrain.heightAt(x, z) < 0.6) continue;
      if ((ctx.boxes || []).some(b => x > b.x0 - 0.6 && x < b.x1 + 0.6 && z > b.z0 - 0.6 && z < b.z1 + 0.6 && b.top > groundY(x, z) + 0.4)) continue;
      if ((ctx.colliders || []).some(c => Math.hypot(c.x - x, c.z - z) < (c.r || 0.5) + 0.8)) continue;
      return [x, z];
    }
    return [cx + 5, cz];
  }
  function startTask(P, n) {
    const d = P.do; task = { type: d.type, giver: n.id, giverName: shortName(n.name), icon: d.item || '✉️', name: d.name, thanks: d.thanks, to: d.to };
    if (d.type === 'find') {
      const m = n.e?.hero?.model, cx = m ? m.position.x : ctx.player.pos.x, cz = m ? m.position.z : ctx.player.pos.z;
      [task.x, task.z] = placeItem(cx, cz); task.y = groundY(task.x, task.z);
      setMarker(task.icon); ctx.toast(`🔎 Tìm <b>${esc(task.name)}</b> ${task.icon} cho ${esc(task.giverName)}!<br>${hintTo(task.x, task.z, 'Món đồ')}`, 4500);
    } else {
      task.toName = nameOfId(d.to); setMarker('✉️');
      const a = agentById(d.to); ctx.toast(`✉️ Mang thư cho <b>${esc(task.toName)}</b>.${a ? '<br>' + hintTo(...posOf(a), esc(task.toName)) : ''}<br><small>Tìm người có dấu ✉️ nổi trên đầu.</small>`, 4500);
    }
    close();
  }
  function finishTask(n) {   // trả đồ / đưa thư xong
    const t = task; task = null; marker.visible = false;
    open(n, t.type === 'letter' ? '✉️ Nhận thư' : '🎁 Nhận lại đồ');
    gainAffinity(t.giver, 5, 'help', { name: t.giverName });
    if (t.type === 'letter' && t.to && t.to !== t.giver) gainAffinity(t.to, 3, 'help', { name: t.toName });
    sayLines([t.thanks || 'Cảm ơn em nhiều nhé!'], () => {
      ctx.reward(2, t.type === 'letter' ? `Mang thư cho ${t.toName}` : `Tìm ${t.name} cho ${t.giverName}`); markDone(t.giver);
      el.innerHTML = `${head('')}<p class="say">🎉 Nhiệm vụ xong! <b>+2 ⭐ · +5 🤝</b> · đã ghi vào 📒 Sổ học tập.</p>${row('👋 Tạm biệt')}`; bindHead(); bindRow(close);
      ctx.sfx && ctx.sfx('win'); ctx.player.emote && ctx.player.emote('cheer');
    });
  }
  // hỏi đường: chọn hướng Bắc/Nam/Đông/Tây tới khu (tính từ vị trí thật của người chơi)
  function guide(place, P, n) {
    const RS = src(), r = RS && RS.R && RS.R[place];
    if (!r || r.x == null) return quiz(P.subj || 'lsdl');
    const [x, z] = to3(r.x + r.w / 2, r.y + r.h / 2), p = ctx.player.pos, d = dir4(x - p.x, z - p.z), nm = PLACES[place] || r.name;
    const q = { q: `${nm} ở hướng nào so với chỗ mình đang đứng?`, c: DIR4.map(s => 'Phía ' + s), a: DIR4.indexOf(d), e: `${nm} ở phía ${d}, cách khoảng ${Math.round(Math.hypot(x - p.x, z - p.z))} m. Trên bản đồ (🗺️ / phím M): trên là Bắc, dưới là Nam, phải là Đông, trái là Tây.` };
    askQ(q, '🧭 Hỏi đường', ok => { logQ('lsdl', ok); if (!ok) return; ctx.reward(1, `Chỉ đường tới ${nm}`); markDone(n.id || n.name); const rep = gainAffinity(npcIdOf(n), 3, 'guide', { name: shortName(n.name), role: n.role, kind: n.kind }); return { prize: `+1 ⭐ · +3 ${rep?.tier?.icon || '🤝'} Cảm ơn nhé!` }; },
      ['❓ Đố thêm', '👋 Tạm biệt', () => quiz('lsdl')]);
  }
  // ---------- Mở bong bóng ----------
  function open(n, chip) {
    const t = n.role === 'teacher', nm = shortName(n.name), title = t && !/^(Cô|Thầy|Chú|Bác|Anh|Chị) /.test(nm) ? (n.female ? 'Cô ' : 'Thầy ') + nm : nm;
    const ava = t ? (n.female ? '👩‍🏫' : '👨‍🏫') : n.role === 'student' ? (n.female ? '👧' : '👦') : (n.female ? '👩' : '👨');
    const repId = npcIdOf(n);
    who = { ...n, title, ava, chip, repId, e: n.e, a: n.e && n.e.a }; ctx.talkHold = n.e || null; el.hidden = false; el.className = ''; ctx.sfx && ctx.sfx('ui'); ctx.player.emote && ctx.player.emote('interact');
  }
  async function talk(n) {
    if (task && task.type === 'find' && task.got && n.id === task.giver) return finishTask(n);
    if (task && task.type === 'letter' && n.id === task.to) return finishTask(n);
    const P = personaOf(n); open(n, P.mood ? `<i>${esc(P.mood)}</i>` : '');
    const rep = gainAffinity(who.repId, 1, 'talk', { name: who.title, role: n.role, kind: n.kind });
    const rel = getRelation(who.repId, ctx.account && ctx.account.profile);
    showLore = !!(rel.hasClue && !rel.clueSeen);
    if (showLore) markClueSeen(who.repId);
    if (rel.hasBest && !rel.giftClaimed) claimSouvenir(who.repId, who.title);
    if (!bank) { el.innerHTML = `${head('')}<p class="say">⏳ …</p>`; await ready; }
    if (!who) return;
    if (!bank) { el.innerHTML = `${head('')}<p class="say">Lát nữa quay lại nói chuyện nhé!</p>`; setTimeout(close, 2618); return; }
    if (task && n.id === task.giver) return sayLines([task.type === 'find' ? `Em tìm thấy ${task.name} chưa?` : `Em đưa thư cho ${task.toName} chưa?`], close);
    const d = P.do || { type: 'quiz', subj: 'toan' }, busy = doneToday(n.id || n.name);
    const isTask = !busy && (d.type === 'find' || d.type === 'letter') && n.id && !task;
    who.lastLabel = isTask ? '🙋 Em giúp!' : d.type === 'guide' && !busy ? '🧭 Chỉ đường' : '❓ Đố em';
    const tierLv = rel.tier.level;
    const greet = tierLv >= 3
      ? `💖 ${who.title} rất quý người bạn Tri kỷ này! ${P.lines[0]}`
      : tierLv === 2
        ? `💛 Chào người bạn thân thiết! ${P.lines[0]}`
        : tierLv === 1
          ? `😊 Gặp lại bạn quen vui quá! ${P.lines[0]}`
          : P.lines[0];
    const lines = busy ? [greet, 'Cảm ơn em lúc nãy nhé! Đố em câu này.'] : [greet, ...P.lines.slice(1)];
    sayLines(lines, () => {
      if (isTask) return startTask(P, n);
      if (d.type === 'guide' && !busy) return guide(d.place, d, n);
      quiz(d.subj || (d.type === 'guide' ? 'lsdl' : 'toan'));
    });
  }
  // ---------- Chủ trò mini game: 2–3 câu + 1 câu hỏi, rồi mới vào chơi ----------
  function intro(key, at, go) {
    const I = GAME_INTRO[key]; if (!I) return go();
    const v = new THREE.Vector3(at.x, (at.y ?? TOWN_Y) + 2.2, at.z);
    who = { name: I.host, title: I.host, ava: '🎮', chip: '', anchor: () => v, home: v, far: 8 }; el.hidden = false; el.className = ''; ctx.sfx && ctx.sfx('ui');
    const enter = () => { if (who) who.onClose = null; close(); go(); };
    who.lastLabel = '❓ Câu hỏi khởi động';
    sayLines(I.lines, skip => {
      if (skip) return enter();
      const dk = 'intro:' + key, first = !doneToday(dk);
      askQ(shuffle(I.q), '🎯 Khởi động', ok => { logQ('Khởi động trò chơi', ok); if (ok && first) { ctx.reward(1, `Khởi động ${key}`); markDone(dk); return { prize: '+1 ⭐' }; } }, ['▶ Vào chơi', '👋 Để sau', enter]);
    }, '▶ Vào chơi luôn');
  }
  // ---------- Tiết học trong phòng 3D: n câu liên tiếp, bảng nổi trên bục giảng ----------
  const TEACHER_ID = { 'Cô Hà': 'ha', 'Cô Ngọc': 'ngoc', 'Cô Xuân': 'xuan' };
  function lesson({ subj, n = 5, at, title, teacher, late, onDone, onClose }) {
    who = { name: teacher, title: `${teacher} · ${title}`, ava: '🧑‍🏫', anchor: () => at, home: at, far: 21, grade: true, onClose }; el.hidden = false; el.className = 'board'; ctx.sfx && ctx.sfx('open');
    let i = 0, good = 0;
    const step = () => {
      who.redo = step; const g = load(GRADE, 0); if (!g) return chooseGrade(step);
      if (!bank) { ready.then(() => who && step()); return; }
      if (i >= n) {   // tổng kết tiết
        const st = good + (late ? 0 : 1); if (st) ctx.reward(st, `Tiết ${bank.subjects[subj].name}: đúng ${good}/${n}${late ? '' : ' · đúng giờ'}`);
        const tid = TEACHER_ID[teacher], rep = tid && good > 0 ? gainAffinity(tid, good >= 3 ? 3 : 2, 'lesson', { name: teacher, role: 'teacher' }) : null;
        el.innerHTML = `${head('')}<h3>🔔 Hết tiết! Em đúng <b>${good}/${n}</b> câu.</h3><p class="say">${good === n ? '🌟 Xuất sắc!' : good >= n / 2 ? '👍 Khá lắm!' : '💪 Cố lên, ôn lại bài nhé!'} +${st} ⭐${late ? '' : ' (có 1 ⭐ vào lớp đúng giờ)'}${rep && rep.delta ? ` · +${rep.delta} ${rep.tier.icon}` : ''}</p>${row('👋 Ra chơi')}`;
        bindHead(); bindRow(close); ctx.sfx && ctx.sfx('win'); onDone && onDone(good); if (who) who.onClose = null; return;
      }
      askQ(pick(g, subj), `${bank.subjects[subj].icon} Câu ${i + 1}/${n}`, ok => { logQ(subj, ok); if (ok) { good++; ctx.questEvent && ctx.questEvent('quiz'); } }, [i + 1 < n ? 'Câu tiếp ▶' : '📊 Xem kết quả', null, () => { i++; step(); }]);
    };
    sayLines([`Cả lớp ngồi ngay ngắn nhé! Tiết ${title} bắt đầu.`, `Hôm nay mình làm ${n} câu — trả lời trên bảng nha.`], step, '▶ Làm bài luôn');
  }
  ctx.teacherQuiz = { talk, intro, lesson, open: () => !el.hidden || asking, close, task: () => task, openRelations, closeRelations };

  // ---------- Bám bong bóng theo đầu NPC / điểm 3D (chiếu toạ độ 3D → màn hình) ----------
  const v = new THREE.Vector3();
  function place() {
    if (who.e && who.a && who.e.a !== who.a) { const mm = who.e.hero.model; who.home = who.home || mm.position.clone(); who.e = null; }   // người đã rời pool: giữ bong bóng tại chỗ cũ
    const m = who.e?.hero?.model, p = ctx.player.pos;
    if (who.anchor) v.copy(who.anchor()); else if (m) v.set(m.position.x, m.position.y + (who.e.a?._look3d?.h || 1.7) + 0.34, m.position.z); else v.set(p.x, p.y + 2.2, p.z);
    const hx = who.home ? who.home.x : m ? m.position.x : p.x, hz = who.home ? who.home.z : m ? m.position.z : p.z;
    if (Math.hypot(hx - p.x, hz - p.z) > (who.far || 6.5)) { ctx.toast && ctx.toast('👋 Tạm biệt! Lại gần và bấm <b>E</b> để nói chuyện tiếp nhé.', 2000); return close(); }
    v.project(ctx.camera);
    const W = innerWidth, H = innerHeight, w = el.offsetWidth, h = el.offsetHeight, ax = (v.x + 1) / 2 * W, ay = v.z > 1 ? 0 : (1 - v.y) / 2 * H;
    const tb = document.getElementById('hudPill') || document.querySelector('.topbtns'), y0 = Math.max(55, tb ? tb.getBoundingClientRect().bottom + 8 : 0);   // điện thoại: hàng nút trên cao hơn
    const x = Math.max(13, Math.min(W - w - 13, ax - w / 2)), top = Math.max(y0, Math.min(H - h - 89, ay - h - 13));   // tránh hàng nút trên và nút dưới (89)
    el.style.transform = `translate(${Math.round(x)}px,${Math.round(top)}px)`;
    el.style.setProperty('--tail', Math.max(21, Math.min(w - 21, ax - x)) + 'px');
  }

  let spin = 0;
  return {
    update(dt = 0.016) {
      // dấu nhiệm vụ: món đồ (xoay, nhấp nhô) hoặc trên đầu người nhận thư
      if (task) {
        spin += dt;
        if (task.type === 'find' && !task.got) {
          marker.position.set(task.x, task.y + 0.9 + Math.sin(spin * 2.618) * 0.13, task.z); marker.visible = true;
          const p = ctx.player.pos; if (Math.hypot(task.x - p.x, task.z - p.z) < 1.618 && Math.abs(task.y - p.y) < 2.6) {
            task.got = true; ctx.sfx && ctx.sfx('ok'); ctx.player.emote && ctx.player.emote('pickup');
            const a = agentById(task.giver); ctx.toast(`${task.icon} Đã nhặt <b>${esc(task.name)}</b>! Mang về cho ${esc(task.giverName)}.${a ? '<br>' + hintTo(...posOf(a), esc(task.giverName)) : ''}`, 4000); setMarker(task.icon);
          }
        } else {
          const a = agentById(task.type === 'find' ? task.giver : task.to);
          if (a && a.visible !== false) { const [x, z] = posOf(a); marker.position.set(x, groundY(x, z) + 2.6 + Math.sin(spin * 2.618) * 0.13, z); marker.visible = true; } else marker.visible = false;
        }
      }
      if (asking) return;
      if (!el.hidden && who) { place(); if (who) ctx.offer(next ? (el.querySelector('.go')?.textContent || '▶ Tiếp') : '👋 Tạm biệt', next || close, 9); return; }   // đang nói: nút E = bước tiếp (không mở nhầm cửa gần đó)
      const n = ctx.nearNpc; if (!n || ctx.player.vehicle || ctx.player.frozen) return;
      const nm = shortName(n.name);
      if (task && ((task.type === 'letter' && n.id === task.to) || (task.type === 'find' && task.got && n.id === task.giver))) return ctx.offer(task.type === 'letter' ? `✉️ Đưa thư cho ${nm}` : `🎁 Trả ${task.name} cho ${nm}`, () => talk(n), 4);
      const lead = n.role === 'teacher' ? `💬 Nói chuyện với ${/^(Cô|Thầy|Chú|Bác) /.test(nm) ? nm : (n.female ? 'cô ' : 'thầy ') + nm}` : `💬 Nói chuyện với ${nm}`;
      ctx.offer(lead, () => talk(n), n.d < 1.618 ? 4 : 1);   // đứng sát (< φ m) → ưu tiên hơn cửa nhà / xe đạp đỗ gần đó
    },
  };
}
export { PERSONA };
