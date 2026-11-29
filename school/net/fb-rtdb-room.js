// ================= v77n · ROOM QUA REALTIME DATABASE (RTDB) =================
// Đặt NGAY SAU js/fb-bridge.js trong index.html của bản web: thẻ script src="js/fb-rtdb-room.js" (xem docs/online-notes.md).
// Thay claude.use('room') của fb-bridge (Firestore) bằng RTDB, giữ nguyên giao diện: presence / onPeers / emit / on.
// Nếu RTDB chưa bật hoặc không vào được trong 6 giây → tự dùng lại room Firestore cũ (game không hỏng).
//
// Vì sao: Firestore tính tiền theo lượt đọc/ghi (miễn phí 20k ghi, 50k đọc mỗi ngày) → 1 bạn đi bộ ~180 ghi/phút là hết hạn mức
// sau ~2 giờ. RTDB tính theo dung lượng tải (miễn phí 10 GB/tháng, 100 kết nối cùng lúc) và có onDisconnect: tắt tab là máy chủ tự xoá.
//
// Dữ liệu (thư mục /r1):
//   /r1/pr/{peer}          = {u, p:{…}, t}   phần "chậm" của presence: tên, cấp, diện mạo, trạng thái đấu trường, vị trí thô
//   /r1/pos/{ô}/{peer}     = "x,y,d,cy,bt,t,mt"  phần "nhanh": vị trí. Mỗi ô 1600×1600; chỉ nghe 3×3 ô quanh mình (người ở xa không tốn mạng)
//   /r1/ev/{id}            = {u, p, k, d, t}  sự kiện (mời, nước đi, chat, đổi đồ). Người gửi xoá sau 20 giây.
// peer = uid + '_' + chuỗi ngẫu nhiên  → luật bảo mật kiểm "peer bắt đầu bằng auth.uid".
(() => {
  if (!window.claude || !window.HQFB || !window.HQFB.ready) return;   // không phải bản web (claude.ai) → bỏ qua
  const DB_URL = window.HQ_RTDB_URL || 'https://haquan-rubikschool-2d-default-rtdb.asia-southeast1.firebasedatabase.app';
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js';
  const CELL = 1600, FAST_MS = 200, EV_TTL = 20000, ROOT = 'r1', HB_MS = 60000, STALE_MS = 150000;
  const FAST = ['x', 'y', 'd', 'cy', 'bt', 't', 'mt'];
  const origUse = window.claude.use;
  const loadScript = src => new Promise((ok, bad) => { if (window.firebase && firebase.database) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => bad(new Error('load ' + src)); document.head.appendChild(s); });
  const STAT = window.__hqNet = { mode: 'firestore', writes: 0, bytesUp: 0, fastIn: 0, slowIn: 0, evIn: 0, reconnects: 0, connected: false };
  const cellOf = (x, y) => Math.floor(x / CELL) + '_' + Math.floor(y / CELL);
  const around = c => { const [a, b] = c.split('_').map(Number), r = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) r.push((a + i) + '_' + (b + j)); return r; };
  const enc = p => [Math.round(+p.x), Math.round(+p.y), +p.d < 0 ? -1 : 1, p.cy ? 1 : 0, p.bt ? 1 : 0, Math.round(+p.t || 0), String(p.mt || '').slice(0, 16).replace(/,/g, '')].join(',');
  const dec = s => { const a = String(s).split(','); return { x: +a[0], y: +a[1], d: +a[2], cy: +a[3], bt: +a[4], t: +a[5], mt: a[6] || '' }; };

  async function makeRtdbRoom() {
    await loadScript(SDK);
    const db = firebase.app().database(DB_URL);
    if (window.HQ_RTDB_EMU) { const [h, pt] = String(window.HQ_RTDB_EMU).split(':'); db.useEmulator(h, +pt); }
    let uid = firebase.auth().currentUser && firebase.auth().currentUser.uid; if (!uid) throw new Error('no uid');
    // thử đọc 1 nút nhỏ: RTDB chưa bật / sai địa chỉ → lỗi hoặc treo → quay về Firestore
    try { await Promise.race([db.ref(ROOT + '/ok').once('value'), new Promise((_, bad) => setTimeout(() => bad(new Error('rtdb timeout')), 6000))]); }
    catch (e) { try { db.goOffline(); } catch (e2) {} throw e; }   // thôi thử kết nối lại mãi (đỡ tốn pin, đỡ báo lỗi)
    let off = 0; db.ref('.info/serverTimeOffset').on('value', s => { off = +s.val() || 0; });
    const now = () => Date.now() + off;
    if (!window.HQFB.now) window.HQFB.now = now;   // fb-bridge mới đã có HQFB.now thì giữ bản đó

    let peer = uid + '_' + Math.random().toString(36).slice(2, 8);
    const R = db.ref(ROOT); let prRef = R.child('pr/' + peer);
    const handlers = {}, peerFns = [], peers = new Map();   // peer → {peer, sameTab, kind, presence}; giữ nguyên đối tượng để game đọc vị trí mới mỗi khung hình
    let mySlow = {}, mySlowJ = '', myFast = null, myFastS = '', myCell = null, sentCell = null, fastTimer = 0, lastFast = 0, connected = false;
    const self = { peer, sameTab: true, kind: 'viewer', presence: {} }; peers.set(peer, self);
    const rec = id => { let p = peers.get(id); if (!p) { p = { peer: id, sameTab: false, kind: 'viewer', presence: {}, _slow: null, _fast: null }; peers.set(id, p); } return p; };
    const rebuild = p => { const o = p.presence; for (const k in o) delete o[k]; Object.assign(o, p._slow || {}); if (p._fast) Object.assign(o, p._fast); };
    let pend = 0, leftQ = [];
    const fire = () => { pend = 0; const list = [...peers.values()].filter(p => p.sameTab || p._slow), left = leftQ; leftQ = [];
      peerFns.forEach(f => { try { f({ peers: list, left, joined: [] }); } catch (e) {} }); };
    const soon = () => { if (!pend) pend = setTimeout(fire, 60); };   // gộp nhiều thay đổi liền nhau thành 1 lần báo

    const w = (ref, v, bad) => { STAT.writes++; STAT.bytesUp += v == null ? 8 : JSON.stringify(v).length + 30; return ref.set(v).catch(() => { STAT.denied = (STAT.denied || 0) + 1; if (bad) bad(); }); };
    let slowRetry = 0;
    function writeSlow(force) {
      const j = JSON.stringify(mySlow); if (!force && j === mySlowJ) return; mySlowJ = j;
      // lần ghi đầu có thể tới trước thẻ đăng nhập → bị từ chối: thử lại sau 1,5 giây (không thì bạn bè không thấy mình)
      if (connected) w(prRef, { u: uid, p: mySlow, t: firebase.database.ServerValue.TIMESTAMP }, () => { mySlowJ = ''; if (!slowRetry) slowRetry = setTimeout(() => { slowRetry = 0; writeSlow(); }, 1500); });
    }
    function writeFast(force) {
      fastTimer = 0; if (!connected) return;
      if (!myFast) { if (sentCell) { const r = R.child('pos/' + sentCell + '/' + peer); r.onDisconnect().cancel(); w(r, null); sentCell = null; myFastS = ''; } return; }
      const s = enc(myFast), c = cellOf(myFast.x, myFast.y);
      if (c !== sentCell) {
        if (sentCell) { const o = R.child('pos/' + sentCell + '/' + peer); o.onDisconnect().cancel(); w(o, null); }
        sentCell = c; const n = R.child('pos/' + c + '/' + peer); n.onDisconnect().remove(); myFastS = '';
        // vị trí thô trong phần chậm: người ở xa vẫn thấy trên bản đồ nhỏ / danh sách
        mySlow.x = Math.round(myFast.x); mySlow.y = Math.round(myFast.y); writeSlow();
      }
      if (!force && s === myFastS) return; myFastS = s; lastFast = Date.now();
      w(R.child('pos/' + c + '/' + peer), s, () => { myFastS = ''; sentCell = null; });
    }
    function queueFast() { if (fastTimer) return; const wait = Math.max(0, FAST_MS - (Date.now() - lastFast)); fastTimer = setTimeout(writeFast, wait); }

    // ---- nghe phần chậm (mọi người) ----
    const PR = R.child('pr');
    const onPr = s => { if (s.key === peer) return; const v = s.val(); if (!v || !v.p) return; STAT.slowIn++; const p = rec(s.key); p._t = +v.t || now(); const j = JSON.stringify(v.p); if (j !== p._sj) { p._sj = j; p._slow = v.p; rebuild(p); soon(); } };
    PR.on('child_added', onPr); PR.on('child_changed', onPr);
    PR.on('child_removed', s => { const p = peers.get(s.key); if (!p || p.sameTab) return; peers.delete(s.key); leftQ.push({ peer: s.key }); soon(); });

    // ---- nghe phần nhanh: 3×3 ô quanh mình ----
    const subs = new Map();
    const onPos = s => { if (s.key === peer) return; STAT.fastIn++; const p = rec(s.key); p._fast = dec(s.val()); if (p._slow) Object.assign(p.presence, p._fast); };
    const onPosGone = s => { const p = peers.get(s.key); if (!p || p.sameTab || !p._fast) return; p._fast = null; rebuild(p); };
    function watch(c) {
      if (c === myCell) return; myCell = c; const want = new Set(around(c));
      for (const [k, ref] of subs) if (!want.has(k)) { ref.off(); subs.delete(k); }
      want.forEach(k => { if (subs.has(k)) return; const ref = R.child('pos/' + k); ref.on('child_added', onPos); ref.on('child_changed', onPos); ref.on('child_removed', onPosGone); subs.set(k, ref); });
    }

    // ---- sự kiện ----
    const EV = R.child('ev'); let evQ = null;
    function listenEv() { if (evQ) evQ.off(); evQ = EV.orderByChild('t').startAt(now() - 3000);
      evQ.on('child_added', s => { const v = s.val(); if (!v || !v.k) return; STAT.evIn++; (handlers[v.k] || []).forEach(f => { try { f({ data: v.d === undefined ? null : v.d, peer: v.p, isMe: v.p === peer, sameTab: v.p === peer }); } catch (e) {} }); }); }
    // dọn sự kiện cũ còn sót (máy gửi bị tắt ngang trước khi kịp xoá)
    setTimeout(() => EV.orderByChild('t').endAt(now() - 60000).limitToFirst(25).once('value', s => s.forEach(c => { c.ref.remove().catch(() => {}); })).catch(() => {}), 8000);

    // ---- kết nối / mất mạng / kết nối lại ----
    let everConnected = false;
    db.ref('.info/connected').on('value', s => {
      connected = !!s.val(); STAT.connected = connected;
      if (!connected) return;
      const first = !everConnected; if (everConnected) STAT.reconnects++; everConnected = true;
      // máy chủ đã xoá bản ghi của mình khi mất kết nối → ghi lại hết
      // chờ thẻ đăng nhập gắn vào kết nối (ghi ngay thường bị từ chối) rồi ghi lại hết
      sentCell = null; myFastS = ''; listenEv();
      setTimeout(() => { if (!connected) return; prRef.onDisconnect().remove(); writeSlow(true); writeFast(true); }, first ? 900 : 300);
    });
    // đổi tài khoản (đăng nhập / đăng xuất): xoá bản ghi cũ khi còn quyền, rồi ghi lại bằng uid mới
    async function dropMine() { try { prRef.onDisconnect().cancel(); await prRef.remove(); if (sentCell) { const r = R.child('pos/' + sentCell + '/' + peer); r.onDisconnect().cancel(); await r.remove(); } } catch (e) {} }
    function rekey(nu) { if (!nu || nu === uid) return; uid = nu; const old = peer; peer = uid + '_' + Math.random().toString(36).slice(2, 8);
      peers.delete(old); self.peer = peer; peers.set(peer, self); prRef = R.child('pr/' + peer); sentCell = null; myFastS = '';
      if (connected) { prRef.onDisconnect().remove(); writeSlow(true); writeFast(true); } soon(); }
    ['account', 'logout'].forEach(k => { const f = window.HQFB[k]; if (typeof f !== 'function') return;
      window.HQFB[k] = async (...a) => { await dropMine(); try { return await f(...a); } finally { const u = firebase.auth().currentUser; rekey(u && u.uid); if (u && u.uid === uid && connected) { prRef.onDisconnect().remove(); writeSlow(true); writeFast(true); } } }; });
    firebase.auth().onAuthStateChanged(u => { if (u) rekey(u.uid); });
    // nhịp tim nhẹ 60 giây (chỉ ghi số t): bản ghi nào quá 150 giây không đập = bóng ma (máy bị tắt ngang khi đổi tài khoản…) → ẩn + dọn
    setInterval(() => { if (connected && mySlowJ) { STAT.writes++; STAT.bytesUp += 40; prRef.child('t').set(firebase.database.ServerValue.TIMESTAMP).catch(() => {}); } }, HB_MS);
    setInterval(() => { const lim = now() - STALE_MS; for (const [k, p] of peers) if (!p.sameTab && p._slow && p._t < lim) { peers.delete(k); leftQ.push({ peer: k }); soon(); } }, 15000);
    const sweep = () => PR.orderByChild('t').endAt(now() - 300000).limitToFirst(25).once('value', s => s.forEach(c => { c.ref.remove().catch(() => {}); })).catch(() => {});
    setTimeout(sweep, 9000); setInterval(sweep, 180000 + Math.random() * 60000);
    addEventListener('pagehide', () => { try { prRef.remove(); if (sentCell) R.child('pos/' + sentCell + '/' + peer).remove(); db.goOffline(); } catch (e) {} });

    STAT.mode = 'rtdb'; STAT.peer = peer;
    return {
      kind: 'rtdb', serverNow: now,
      presence: async patch => {
        patch = JSON.parse(JSON.stringify(patch || {}));
        const slow = {}, hasPos = patch.x != null && patch.y != null;
        for (const k in patch) if (!FAST.includes(k)) slow[k] = patch[k];
        if (hasPos && myFast && cellOf(patch.x, patch.y) === sentCell) { slow.x = mySlow.x; slow.y = mySlow.y; }   // vị trí thô giữ nguyên trong ô
        else if (hasPos) { slow.x = Math.round(patch.x); slow.y = Math.round(patch.y); }
        mySlow = slow; myFast = hasPos ? { x: +patch.x, y: +patch.y, d: patch.d, cy: patch.cy, bt: patch.bt, t: patch.t || Date.now(), mt: patch.mt } : null;
        for (const k in self.presence) delete self.presence[k]; Object.assign(self.presence, patch);
        writeSlow(); if (hasPos) { watch(cellOf(patch.x, patch.y)); queueFast(); } else if (sentCell) writeFast();
      },
      onPeers: fn => { peerFns.push(fn); setTimeout(fire, 0); return () => { const i = peerFns.indexOf(fn); if (i >= 0) peerFns.splice(i, 1); }; },
      emit: async (topic, data) => {
        if (!connected) await new Promise(r => setTimeout(r, 1500));
        const ref = EV.push(), v = { u: uid, p: peer, k: String(topic).slice(0, 23), d: data === undefined ? null : JSON.parse(JSON.stringify(data)), t: firebase.database.ServerValue.TIMESTAMP };
        ref.onDisconnect().remove(); STAT.writes++; STAT.bytesUp += JSON.stringify(v).length + 30;
        await ref.set(v); setTimeout(() => { ref.remove().catch(() => {}); ref.onDisconnect().cancel(); }, EV_TTL);
      },
      on: (topic, fn) => { (handlers[topic] = handlers[topic] || []).push(fn); return () => { handlers[topic] = handlers[topic].filter(f => f !== fn); }; },
      join: () => roomP, leave: async () => { try { await prRef.remove(); if (sentCell) await R.child('pos/' + sentCell + '/' + peer).remove(); } catch (e) {} }
    };
  }

  let roomP = null;
  window.claude.use = async name => {
    if (name !== 'room') return origUse(name);
    if (!(await window.HQFB.ready)) return null;
    if (!roomP) roomP = makeRtdbRoom().catch(e => { console.warn('RTDB chưa dùng được, dùng Firestore:', e && (e.code || e.message)); STAT.mode = 'firestore'; return origUse('room'); });
    return roomP;
  };
})();
