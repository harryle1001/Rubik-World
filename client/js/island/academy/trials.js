// academy/trials.js — 🏆 THỬ THÁCH LUYỆN KỸ NĂNG (≤ 2 phút) ở Học viện: Bia Thử Thách cạnh Sân Luyện Đũa (+ mở từ 📔 › 🌟 › 🏆).
//  ⚡ Đố nhanh 90 s: câu Toán/Tiếng Việt/Khoa học/Tiếng Anh xen kẽ (learn.js chọn theo lớp ± tỉ lệ đúng, ghi vào học thích ứng).
//  🎯 Luyện ngắm pha lê 60 s: 8 pha lê mang số bay quanh em; chạm (điện thoại) / bấm (máy tính) vào pha lê ĐÚNG LUẬT — luật đổi theo lớp
//     (lớp 1–2 số chẵn · 3–4 bội của 3 · 5–6 chia hết cho 4 · 7–9 số nguyên tố). 1 InstancedMesh (1 draw call) + 8 nhãn DOM.
//  🔤 Ghép chữ thần chú 75 s: điền chữ còn thiếu (lớp ≤ 3 tiếng Việt dễ · 4–6 Việt + Anh · ≥ 7 tiếng Anh dài).
//  Huy hiệu 🥉🥈🥇 (skills.badge) + XP; vàng → danh hiệu. Không tốn 🪙/💎. Vòng lặp chạy nhờ skills.update → tick (chạy mọi nơi).
import * as THREE from 'three';
import { toon } from '../style.js';
import { TRIALS, MEDAL, MEDAL_N, MEDAL_XP, AIM_RULES, WORDS } from '../skill-data.js';
import { freeAll } from '../free.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pickR = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const VI = 'AĂÂBCDĐEÊGHIKLMNOÔƠPQRSTUƯVXY', EN = 'ABCDEFGHIJKLMNOPRSTUVWY';
const STONE = [-50, -87];   // (u, v) Sân Luyện Đũa, cạnh tảng đá Bay lên (spells.js)

const css = `
#trBox{position:fixed;inset:0;z-index:42;display:flex;align-items:flex-end;justify-content:center;pointer-events:none;font:14px/1.45 system-ui}
#trBox .cd{pointer-events:auto;box-sizing:border-box;width:min(420px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow:auto;margin:0 0 max(8px,env(safe-area-inset-bottom));background:#141022f2;color:#f7ecd0;border:2px solid #ffe3a088;border-radius:21px;padding:13px;box-shadow:0 13px 34px #0008}
#trBox.mid{align-items:center}#trBox h3{margin:0 0 5px;font:900 18px system-ui;color:#ffe3a0}#trBox p{margin:5px 0}
#trBox button{cursor:pointer;font-family:system-ui;-webkit-tap-highlight-color:transparent;touch-action:manipulation;min-height:44px;border-radius:13px;border:2px solid #fff3;background:#2a2340;color:#fff;font-weight:800;font-size:15px}
#trBox .tl{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:8px;margin:5px 0}#trBox .tl i{font-style:normal;font-size:30px}#trBox .tl span{flex:1}#trBox .tl small{display:block;font-weight:600;opacity:.8;font-size:12px}
#trBox .ch{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:8px}#trBox .ch button{padding:5px}#trBox .ch button.ok{background:#2c6455;border-color:#7fffc0}#trBox .ch button.no{background:#7a2e2e}
#trBox .lt{grid-template-columns:repeat(4,1fr)}#trBox .lt button{font-size:22px}
#trBox .wd{font:900 clamp(22px,7vw,30px)/1.3 system-ui;letter-spacing:.12em;text-align:center;margin:8px 0;color:#fff;word-break:break-word}#trBox .wd u{color:#ffd34d;text-decoration:none;border-bottom:3px solid #ffd34d}
#trBox .x{float:right;width:44px;height:44px;border-radius:50%;padding:0;min-height:0}#trBox .go{background:linear-gradient(#ffd34d,#f0a23a);color:#2a1a0a;border:0;padding:0 21px}
#trBox .md{font-size:89px;line-height:1.1;margin:0 0 13px;text-align:center;animation:trPop .618s cubic-bezier(.3,1.6,.5,1) both;filter:drop-shadow(0 0 21px #ffd34d)}@keyframes trPop{from{transform:scale(.2) rotate(-55deg);opacity:0}}
#trTop{position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:43;width:min(420px,calc(100vw - 16px));pointer-events:none;font:800 14px system-ui;color:#fff;text-shadow:0 1px 3px #000}
#trTop .bar{height:10px;border-radius:5px;background:#0008;overflow:hidden;border:1px solid #fff5;margin-top:3px}#trTop .bar i{display:block;height:100%;background:linear-gradient(90deg,#7fd3ff,#ffe3a0);transition:width .2s linear}
#trTop .rl{display:block;margin-top:5px;padding:5px 10px;border-radius:13px;background:#1b1626dd;text-align:center;font-size:15px;color:#ffe3a0}
#trTags{position:fixed;inset:0;z-index:41;pointer-events:none}#trTags button{position:absolute;left:0;top:0;pointer-events:auto;width:47px;height:47px;margin:-23px;border-radius:50%;border:3px solid #ffe3a0;background:#1b162699;color:#fff;font:900 20px system-ui;touch-action:manipulation;-webkit-tap-highlight-color:transparent;will-change:transform}
#trTags button.hit{animation:trHit .382s forwards}#trTags button.bad{background:#7a2e2e;animation:trBad .382s}@keyframes trHit{to{transform:scale(1.6);opacity:0}}@keyframes trBad{25%{margin-left:-35px}75%{margin-left:-19px}}
`;

export function createTrials(ctx, magic, { Y, toWorld }) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const grade = () => (ctx.learn && ctx.learn.grade) || 3;
  const sfx = n => ctx.sfx && ctx.sfx(n);
  let box = null, top = null, tags = null, run = null;
  const ui = (html, mid) => { if (!box) { box = document.createElement('div'); box.id = 'trBox'; document.body.appendChild(box); box.onclick = onClick; } box.className = mid ? 'mid' : ''; box.innerHTML = `<div class="cd">${html}</div>`; document.body.classList.add('rs-modal'); return box; };
  function close() {
    if (run) stop();
    if (box) { box.remove(); box = null; } if (!document.querySelector('#stBook:not([hidden])') && !document.getElementById('luScr')) document.body.classList.remove('rs-modal');
    ctx.player.frozen = false;
  }
  function menu() {
    if (run) return; ctx.player.frozen = true; const B = (ctx.story && ctx.story.state().badges) || {};
    ui(`<button class="x" data-x aria-label="Đóng">✕</button><h3>🏆 Bia Thử Thách</h3><p>Mỗi thử thách ≤ 2 phút · độ khó theo <b>lớp ${grade()}</b> của em · huy hiệu 🥉🥈🥇 + XP.</p>
      ${TRIALS.map(T => { const o = B[T.id] || { m: 0, best: 0 }; return `<button class="tl" data-go="${T.id}"><i>${o.m ? MEDAL[o.m] : T.i}</i><span>${T.n} · ${T.sec} s<small>${esc(T.d)}</small><small>${o.m ? `Huy hiệu ${MEDAL_N[o.m]} · kỷ lục ${o.best}` : `🥉 ${T.medal[0]} · 🥈 ${T.medal[1]} · 🥇 ${T.medal[2]}`}</small></span></button>`; }).join('')}`, true);
    sfx('ui');
  }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x !== undefined) return close();
    if (b.dataset.go) return start(b.dataset.go);
    if (b.dataset.menu !== undefined) { close(); return menu(); }
    if (b.dataset.a != null && run && run.answer) run.answer(+b.dataset.a, b);
  }

  // ---------- khung chung: đồng hồ, điểm ----------
  function start(id) {
    const T = TRIALS.find(t => t.id === id); if (!T) return; if (run) stop();
    ctx.player.frozen = true; run = { T, id, t: T.sec, score: 0, miss: 0, answer: null };
    top = document.createElement('div'); top.id = 'trTop'; document.body.appendChild(top);
    ({ quick: startQuick, aim: startAim, word: startWord })[id]();
    sfx('open'); paintTop();
  }
  function paintTop() { if (!top || !run) return; top.innerHTML = `${run.T.i} ${run.T.n} · ⭐ <b>${run.score}</b> · ⏱ ${Math.ceil(run.t)} s<div class="bar"><i style="width:${run.t / run.T.sec * 100}%"></i></div>${run.rule ? `<span class="rl">🎯 Chỉ chạm pha lê mang <b>${run.rule.n}</b></span>` : ''}`; }
  function stop() { if (!run) return; run.end && run.end(); run = null; if (top) { top.remove(); top = null; } if (tags) { tags.remove(); tags = null; } }
  function finish() {
    if (!run) return; const { T, score, id } = run; stop();
    const m = T.medal.filter(n => score >= n).length, sk = ctx.skills, up = sk ? sk.badge(id, m, score) : false, xp = MEDAL_XP[m];
    sk && sk.award(xp, 'thử thách'); ctx.feel && ctx.feel.pop(`+${xp} XP`, 'xp');
    const J = ctx.story && ctx.story.journal, B = (ctx.story && ctx.story.state().badges) || {};
    if (m === 3 && J) J.giveTitle(`Vô địch ${T.n.replace(/ \d+ giây/, '')}`);
    if (J && TRIALS.every(t => (B[t.id] || {}).m === 3)) J.giveTitle('Pháp sư Pha Lê');
    sfx(m ? 'win' : 'ui'); ctx.vibrate && ctx.vibrate(m === 3 ? [34, 55, 34, 55, 89] : [21, 34]); m && sk && sk.sparkle(MEDAL[m]);
    ui(`<div class="md">${m ? MEDAL[m] : '💪'}</div><h3 style="text-align:center">${m ? `Huy hiệu ${MEDAL_N[m]}${up ? ' mới!' : ''}` : 'Cố lên nhé!'}</h3>
      <p style="text-align:center">${T.i} ${T.n}: <b>${score}</b> điểm · kỷ lục ${(B[id] || {}).best || score} · +${xp} XP<br><small>${m < 3 ? `Cần ${T.medal[m]} điểm cho ${MEDAL[m + 1]} ${MEDAL_N[m + 1]}` : 'Xuất sắc! Em đã đạt huy hiệu cao nhất 🌟'}</small></p>
      <div class="ch"><button data-menu>🏆 Thử thách khác</button><button class="go" data-go="${id}">🔁 Chơi lại</button></div><div class="ch" style="grid-template-columns:1fr"><button data-x>Đóng</button></div>`, true);
  }

  // ---------- ⚡ ĐỐ NHANH ----------
  const SUB = ['toan', 'tv', 'kh', 'ta'];
  function startQuick() {
    let k = 0, x = null, lock = false;
    const next = () => {
      if (!run) return; const L = ctx.learn; x = L.pick(SUB[k++ % 4]); const c = x.c.slice(0, 4), ord = shuffle(c.map((_, i) => i)); run.cur = { a: ord.indexOf(0) };
      const S = L.SUBJ[x.s] || { i: '❓', n: '' }; lock = false;
      ui(`<p><small>${S.i} ${S.n} · lớp ${x.g}</small></p><h3 style="color:#fff">${esc(x.q)}</h3><div class="ch">${ord.map((i, j) => `<button data-a="${j}">${esc(c[i])}</button>`).join('')}</div>`);
    };
    run.answer = (j, b) => {
      if (lock || !run) return; lock = true; const ok = j === run.cur.a; ctx.learn.record(x, ok);
      b.classList.add(ok ? 'ok' : 'no'); if (!ok) box.querySelector(`[data-a="${run.cur.a}"]`).classList.add('ok');
      if (ok) { run.score++; sfx('ok'); ctx.feel && ctx.feel.pop('+1 ⭐'); } else { run.miss++; sfx('bad'); ctx.vibrate && ctx.vibrate(34); }
      paintTop(); setTimeout(next, ok ? 382 : 1236);
    };
    run.auto = () => { if (!lock && run.cur) run.answer(run.cur.a, box.querySelector(`[data-a="${run.cur.a}"]`)); };
    (ctx.learn.ready || Promise.resolve()).then(next);
  }

  // ---------- 🔤 GHÉP CHỮ THẦN CHÚ ----------
  function startWord() {
    const g = grade(), pool = g <= 3 ? WORDS.low : g <= 6 ? WORDS.mid : WORDS.high; let order = shuffle(pool.slice()), k = 0, lock = false;
    const next = () => {
      if (!run) return; const [w, hint] = order[k++ % order.length], en = /^[A-Z ]+$/.test(w) && !/[ĂÂĐÊÔƠƯ]/.test(w), al = en ? EN : VI;
      const pos = [...w].map((c, i) => al.includes(c) ? i : -1).filter(i => i >= 0), miss = pickR(pos), ans = w[miss];
      const opts = [ans]; while (opts.length < 4) { const c = al[ri(0, al.length - 1)]; if (!opts.includes(c)) opts.push(c); } shuffle(opts);
      run.cur = { a: opts.indexOf(ans) }; lock = false;
      ui(`<p>🔤 Thần chú bị mất 1 chữ! Gợi ý: <b>${esc(hint)}</b></p><div class="wd">${[...w].map((c, i) => i === miss ? '<u>?</u>' : c === ' ' ? '&nbsp;' : esc(c)).join('')}</div><div class="ch lt">${opts.map((c, j) => `<button data-a="${j}">${esc(c)}</button>`).join('')}</div>`);
      run.word = w;
    };
    run.answer = (j, b) => {
      if (lock || !run) return; lock = true; const ok = j === run.cur.a;
      b.classList.add(ok ? 'ok' : 'no'); box.querySelector('.wd').textContent = run.word;
      if (ok) { run.score++; sfx('ok'); ctx.feel && ctx.feel.pop('✨ ' + run.word); magic && magic.burst(ctx.player.pos.clone().setY(ctx.player.pos.y + 1.8), new THREE.Vector3(0, 1, 0), '#ffd34d', 13, 3, 1); }
      else { run.miss++; sfx('bad'); ctx.vibrate && ctx.vibrate(34); box.querySelector(`[data-a="${run.cur.a}"]`).classList.add('ok'); }
      paintTop(); setTimeout(next, ok ? 618 : 1236);
    };
    run.auto = () => { if (!lock && run.cur) run.answer(run.cur.a, box.querySelector(`[data-a="${run.cur.a}"]`)); };
    next();
  }

  // ---------- 🎯 LUYỆN NGẮM PHA LÊ (nhãn số ngay dưới viên pha lê, không che pha lê) ----------
  const NC = 8, crysG = new THREE.OctahedronGeometry(0.42, 0).scale(1, 1.618, 1);
  let crys = null; const om = new THREE.Object3D(), col = new THREE.Color(), v3 = new THREE.Vector3();
  function startAim() {
    if (box) { box.remove(); box = null; } document.body.classList.add('rs-modal');
    const g = grade(), R = AIM_RULES.find(r => g >= r.g[0] && g <= r.g[1]) || AIM_RULES[0]; run.rule = R;
    if (!crys) { crys = new THREE.InstancedMesh(crysG, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }), NC); crys.frustumCulled = false; }
    ctx.scene.add(crys); crys.visible = true;
    tags = document.createElement('div'); tags.id = 'trTags'; document.body.appendChild(tags);
    const C = []; const P = ctx.player.pos;
    const roll = c => { const want = Math.random() < 0.5; let v; for (let i = 0; i < 34; i++) { v = ri(R.range[0], R.range[1]); if (R.ok(v) === want) break; } c.v = v; c.ok = R.ok(v); c.b.textContent = v; c.b.className = ''; c.life = 4 + Math.random() * 3; c.s = 0; c.a = Math.random() * 6.28; c.r = 3.4 + Math.random() * 2.6; c.h = 1 + Math.random() * 2.2; };
    for (let i = 0; i < NC; i++) { const b = document.createElement('button'); b.dataset.i = i; tags.appendChild(b); const c = { b, i, sp: (i % 2 ? 1 : -1) * (0.236 + Math.random() * 0.236) }; roll(c); c.a = i * 0.785; C.push(c); b.onpointerdown = e => { e.preventDefault(); hit(c); }; }
    const tw = new THREE.Vector3();
    function hit(c) {
      if (!run || c.s < 0.6) return; const p = c.p || P; tw.copy(magic ? magic.tip : P);
      if (magic) { magic.burst(tw, v3.subVectors(p, tw).normalize(), c.ok ? '#7fffc0' : '#ff5a4e', 13, Math.min(13, tw.distanceTo(p) * 1.6), 0.15); if (ctx.spells && ctx.spells.flyText) { /* tia sáng dùng chung của spellbook */ } }
      if (c.ok) { run.score++; sfx('ok'); c.b.classList.add('hit'); magic && setTimeout(() => magic.burst(p, v3.set(0, 1, 0), '#ffd34d', 21, 4, 1), 146); ctx.vibrate && ctx.vibrate(21); setTimeout(() => run && roll(c), 382); }
      else { run.score = Math.max(0, run.score - 1); run.miss++; sfx('bad'); c.b.classList.add('bad'); ctx.vibrate && ctx.vibrate([34, 21, 34]); setTimeout(() => c.b.classList.remove('bad'), 400); }
      paintTop();
    }
    run.C = C; run.auto = () => { const c = C.find(c => c.ok && c.s >= 0.6); if (c) hit(c); };
    run.tick = (dt, t) => {
      const cam = ctx.camera;
      for (const c of C) {
        c.life -= dt; if (c.life <= 0) roll(c); c.s = Math.min(1, c.s + dt * 2.6) * (c.life < 0.382 ? c.life / 0.382 : 1); c.a += c.sp * dt;
        c.p = (c.p || new THREE.Vector3()).set(P.x + Math.cos(c.a) * c.r, P.y + c.h + Math.sin(t * 2 + c.i) * 0.2, P.z + Math.sin(c.a) * c.r);
        om.position.copy(c.p); om.rotation.set(0, t * 1.3 + c.i, 0); om.scale.setScalar(Math.max(0.001, c.s)); om.updateMatrix(); crys.setMatrixAt(c.i, om.matrix);
        crys.setColorAt(c.i, col.setHSL((c.i * 0.618) % 1, 0.75, 0.62));
        v3.copy(c.p); v3.y -= 1.1; v3.project(cam); const on = v3.z < 1 && c.s > 0.05 && !c.b.classList.contains('hit');
        c.b.style.display = on ? '' : 'none'; if (on) c.b.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) scale(${0.62 + c.s * 0.38})`;
      }
      crys.instanceMatrix.needsUpdate = true; if (crys.instanceColor) crys.instanceColor.needsUpdate = true;
    };
    run.end = () => { if (crys) { crys.visible = false; ctx.scene.remove(crys); } };
    // camera lùi ra nhìn toàn vòng pha lê
    if (ctx.player.cam) { run.cam0 = ctx.player.cam.dist; ctx.player.cam.dist = Math.max(ctx.player.cam.dist, 13); ctx.player.cam.pitch = 0.42; const end0 = run.end; run.end = () => { end0(); ctx.player.cam.dist = run.cam0 || 11; }; }
  }

  // vòng lặp (gọi từ skills.update → chạy ở mọi nơi, không chỉ khi đảo Học viện đã tải)
  let paintT = 0;
  function tick(dt) {
    if (!run) return; run.t -= dt; if (run.tick) run.tick(dt, performance.now() / 1000);
    if ((paintT -= dt) <= 0) { paintT = 0.25; paintTop(); }
    if (run.t <= 0) finish();
  }
  addEventListener('keydown', e => {
    if (!box && !run) return;
    if (e.code === 'Escape') { e.stopImmediatePropagation(); close(); return; }
    if (run && run.answer && /^Digit[1-4]$/.test(e.code)) { const j = +e.code.slice(5) - 1, b = box && box.querySelector(`[data-a="${j}"]`); if (b) { e.stopImmediatePropagation(); run.answer(j, b); } }
  }, true);

  // ---------- 🗿 Bia Thử Thách (greybox: trụ đá 6 cạnh + pha lê xoay + bệ tròn) ----------
  let G = null, gem = null, pos = null;
  function build() {
    if (G) return; G = new THREE.Group(); G.name = 'academy-trials'; const [x, z] = toWorld(STONE[0], STONE[1]); pos = new THREE.Vector3(x, Y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.618, 1.9, 0.34, 13).translate(0, 0.17, 0), toon('#8a7f72'));
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 2.6, 6).translate(0, 1.64, 0), toon('#6e6a80'));
    gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0).scale(1, 1.618, 1), new THREE.MeshBasicMaterial({ color: '#ffd34d' })); gem.position.y = 3.6;
    for (const m of [base, pil]) { m.castShadow = true; m.receiveShadow = true; }
    G.add(base, pil, gem); G.position.copy(pos); ctx.scene.add(G);
    const bx = { x0: x - 0.7, x1: x + 0.7, z0: z - 0.7, z1: z + 0.7, top: Y + 3 }; G.userData.box = bx; ctx.boxes && ctx.boxes.push(bx);
  }
  function unbuild() { if (run && run.id === 'aim') close(); if (crys) { freeAll(crys); crys = null; } if (!G) return; const k = ctx.boxes ? ctx.boxes.indexOf(G.userData.box) : -1; if (k >= 0) ctx.boxes.splice(k, 1); ctx.scene.remove(G); freeAll(G); G = gem = null; }
  function update(dt, t) {
    if (!G) return; gem.rotation.y = t * 1.3; gem.position.y = 3.6 + Math.sin(t * 2) * 0.13;
    if (!run && !box && ctx.player.pos.distanceTo(pos) < 3.4) ctx.offer('🏆 Bia Thử Thách', menu, 8);
  }
  const goStone = () => { const [x, z] = toWorld(STONE[0], STONE[1] - 4); ctx.player.teleport(x, z, Y + 0.5); ctx.player.setRot && ctx.player.setRot(0); return [x, z]; };
  ctx.trials = { menu, start, finish, close, tick, goStone, get running() { return run && run.id; }, auto(n = 1) { for (let i = 0; i < n; i++) setTimeout(() => run && run.auto && run.auto(), i * (run && run.id === 'aim' ? 60 : 1500)); } };
  return { build, unbuild, update };
}
