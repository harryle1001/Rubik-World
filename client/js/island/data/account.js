// account.js — Tài khoản người chơi của đảo 3D: đăng ký / đăng nhập / khách, "Lưu đăng nhập", đồng vàng & vật phẩm.
// ONLINE (server có /api): tài khoản trên server (mật khẩu băm scrypt ở server, đăng nhập bằng token), tiến độ đồng bộ lên server:
//   hồ sơ (xu, cấp, nhà Tứ Linh, đồ) + mọi khoá localStorage island./academy./mg./rs. (nhân vật, nhiệm vụ, vườn, nhà xây…).
// OFFLINE (app không có mạng / server cũ): như trước, lưu trên máy ở localStorage 'island.accounts'.
// Mật khẩu băm PBKDF2-SHA256 (120 000 vòng) — cùng cách băm với game 2D nên tài khoản cũ chuyển sang vẫn đăng nhập đúng mật khẩu.
// Lần đầu chạy: tự chép tài khoản từ game 2D ('truong-accounts-v1') nếu có (chỉ đọc, không sửa dữ liệu 2D).
const KEY = 'island.accounts', GUEST = 'island.guest', OLD = 'truong-accounts-v1', MIGRATED = 'island.migrated';
const load = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const hex = b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
async function passHash(pass, salt) {
  try {
    if (window.crypto && crypto.subtle) {
      const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
      return 'p2:' + hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' }, k, 256));
    }
  } catch (e) {}
  // trang không an toàn (http qua mạng LAN) không có crypto.subtle → băm dự phòng như 2D
  let h1 = 0x811c9dc5, h2 = 0x1234567; const s = salt + '|' + pass; for (let r = 0; r < 5000; r++) for (let i = 0; i < s.length; i++) { h1 = Math.imul(h1 ^ s.charCodeAt(i), 16777619) >>> 0; h2 = Math.imul(h2 ^ (h1 >>> 7), 2246822519) >>> 0; }
  return 'f1:' + h1.toString(16) + h2.toString(16);
}
const newSalt = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return hex(a); };
// hồ sơ cùng dạng với 2D (level, exp, money = xu, inv = vật phẩm, equip) để chuyển qua lại không mất gì
export const newProfile = (name, look = null) => ({ name, look, level: 1, exp: 0, money: 34, inv: { bike1: Date.now() }, equip: { bike: 'bike1' }, books: {}, fish: {}, stats: { games: 0, catches: 0, read: 0, medals: 0 }, created: Date.now(), cdo: {} });
// ---------- đồng bộ server ----------
const API = (window.ISLAND_SERVER || '') + '/api', TOK = 'island.token', TOKN = 'island.tokenName';
const NOSYNC = /^island\.(accounts|guest|migrated|sound|bright|stats|mapOpts|rememberName|token|tokenName|name|tut|cloud\..*|lockDay|extra)$/;
const SYNC = k => /^(island|academy|mg|rs)\./.test(k) && !NOSYNC.test(k);
const EXTRA_EXACT = new Set(['sea.sail', 'sea.talk', 'skills.nudged', 'build.local', 'build.seen', 'sk.ring.best', 'eco.use.seen', 'lighthouse.v1', 'spells.liftOk', 'spells.voice']);
const EXTRA_PREFIX = /^(village\.(crystals|done|gift|house\.|seed)|sb\.(best|cards|cups|style))/;
const TRACKED = k => SYNC(k) || EXTRA_EXACT.has(k) || EXTRA_PREFIX.test(k);
const EXTRA = k => !SYNC(k) && TRACKED(k);
const AUTOSAVE_MS = 34000, KEEPALIVE_MAX = 60000;
const byteLen = s => { try { return new TextEncoder().encode(s).length; } catch (e) { return String(s || '').length * 2; } };
export const getToken = () => { try { return sessionStorage.getItem(TOK) || localStorage.getItem(TOK) || ''; } catch (e) { return ''; } };
function setToken(t, name, remember) { try { for (const S of [localStorage, sessionStorage]) { S.removeItem(TOK); S.removeItem(TOKN); } if (t) { const S = remember ? localStorage : sessionStorage; S.setItem(TOK, t); S.setItem(TOKN, name); } } catch (e) {} }
const tokenName = () => { try { return sessionStorage.getItem(TOKN) || localStorage.getItem(TOKN) || ''; } catch (e) { return ''; } };
async function call(path, body, method) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(API + path, { method: method || (body ? 'POST' : 'GET'), signal: ctl.signal, cache: 'no-store', headers: Object.assign({ 'Content-Type': 'application/json' }, getToken() ? { Authorization: 'Bearer ' + getToken() } : {}), body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({})); return Object.assign(j, { status: r.status });
  } catch (e) { return { status: 0, error: 'Không kết nối được máy chủ.' }; } finally { clearTimeout(to); }
}
export const api = call;
const snapshot = () => { const ls = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (TRACKED(k)) ls[k] = localStorage.getItem(k); } } catch (e) {} return ls; };
const snapshotCloud = () => {
  const ls = {}, extra = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (SYNC(k)) ls[k] = localStorage.getItem(k);
      else if (TRACKED(k)) extra[k] = localStorage.getItem(k);
    }
    ls['island.extra'] = JSON.stringify(extra);
  } catch (e) {}
  return ls;
};
function restore(ls) {   // tiến độ trên server → máy này; trả về true nếu có thay đổi (cần tải lại trang để các phần đọc lại)
  let changed = false; try {
    const flat = Object.assign({}, ls || {});
    const hasExtra = typeof flat['island.extra'] === 'string' || Object.keys(flat).some(EXTRA);
    if (typeof flat['island.extra'] === 'string') {
      try { const ex = JSON.parse(flat['island.extra']); if (ex && typeof ex === 'object') Object.assign(flat, ex); } catch (e) {}
      delete flat['island.extra'];
    }
    for (const k of Object.keys(snapshot())) {
      if (EXTRA(k) && !hasExtra) continue;   // tiến độ cũ trên server chưa có island.extra → giữ key EXTRA trên máy để gộp lên
      if (!(k in flat)) { localStorage.removeItem(k); changed = true; }
    }
    for (const [k, v] of Object.entries(flat)) if (TRACKED(k) && typeof v === 'string' && localStorage.getItem(k) !== v) { localStorage.setItem(k, v); changed = true; }
  } catch (e) {}
  return changed;
}
function copyGuestProfile(target, g) {
  if (!g) return target;
  target.money = Math.max(target.money | 0, g.money | 0);
  target.gems = Math.max(target.gems | 0, g.gems | 0);
  target.exp = g.exp || 0;
  target.level = g.level || 1;
  target.cap = g.cap || target.cap;
  target.inv = Object.assign({}, target.inv || {}, g.inv || {});
  target.equip = Object.assign({}, target.equip || {}, g.equip || {});
  if (Array.isArray(g.own)) target.own = [...new Set([...(target.own || []), ...g.own])];
  if (g.bag) target.bag = Object.assign({}, g.bag);
  for (const k of ['house', 'story', 'lastPos', 'avatar', 'books', 'fish', 'stats', 'destiny', 'learn', 'cdo', 'introSeen']) {
    if (g[k] != null) target[k] = JSON.parse(JSON.stringify(g[k]));
  }
  return target;
}
// XP cần để lên cấp (gd-loop, skill systems-balance §1): cấp đầu nhanh, giãn theo Fibonacci 21·F(L+3) → 42·… cấp 1→2 = 63 XP (~3 phút chương 1),
// từ cấp 8 cộng đều 987/cấp (không nổ hàm mũ). Trước: 100·L^1,75 (cấp 1→2 = 100 XP ≈ 20 câu đúng).
const FIB = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144];
const needExp = L => L <= 8 ? 21 * FIB[L + 2] : 21 * FIB[10] + 987 * (L - 8);

function migrate() {
  if (localStorage.getItem(MIGRATED)) return 0;
  const old = load(OLD), cur = load(KEY) || { users: {} }; cur.users = cur.users || {}; let n = 0;
  if (old && old.users) for (const [name, u] of Object.entries(old.users)) if (!cur.users[name] && u && u.salt && u.hash) { cur.users[name] = { salt: u.salt, hash: u.hash, profile: u.profile || null, from2D: true }; n++; }
  if (old && old.remember && cur.users[old.remember] && !cur.remember) cur.remember = old.remember;
  if (old && old.last && !cur.last) cur.last = old.last;
  store(KEY, cur); try { localStorage.setItem(MIGRATED, String(Date.now())); } catch (e) {}
  return n;
}

export function createAccount() {
  let migrated = 0; try { migrated = migrate(); } catch (e) {}
  const all = () => { const a = load(KEY) || {}; a.users = a.users || {}; return a; };
  const subs = new Set();
  const acc = { name: null, guest: false, profile: null, migrated, cloud: false, online: null, user: null };
  acc.ready = call('/health').then(r => (acc.online = r.status === 200 && !!r.ok)).catch(() => (acc.online = false));
  const cacheK = n => 'island.cloud.' + n, pendK = n => cacheK(n) + '.pending';
  const clearPending = n => { try { localStorage.removeItem(pendK(n)); } catch (e) {} };
  // chỉ xoá cờ pending nếu nó không mới hơn lần gửi vừa được server xác nhận (phản hồi cũ không xoá pending mới)
  const clearPendingIf = (n, at) => { const p = load(pendK(n)); if (!p || p <= at) clearPending(n); };
  let pushT = 0, lastAt = 0, dirty = false, cloudDirty = false, lastSnap = null;
  const syncSnap = () => { lastSnap = snapshot(); return lastSnap; };
  const checkSnapDirty = () => {
    const cur = snapshot();
    if (!lastSnap) { lastSnap = cur; return false; }
    const keys = Object.keys(cur);
    if (keys.length !== Object.keys(lastSnap).length || keys.some(k => cur[k] !== lastSnap[k])) {
      lastSnap = cur;
      cloudDirty = true;
      if (!acc.guest) dirty = true;
      return true;
    }
    return false;
  };
  acc.markDirty = (syncCloud = false) => { dirty = true; cloudDirty = true; if (syncCloud && acc.cloud) acc.sync(); };
  const push = (keep, viaHide = false) => {
    if (!acc.cloud || !getToken()) return false;
    clearTimeout(pushT); pushT = 0;
    const name = acc.name, at = lastAt = Date.now();
    const body = { profile: acc.profile, ls: snapshotCloud(), at };
    const payload = JSON.stringify(body);
    store(cacheK(name), acc.profile);
    if (keep) {
      if (byteLen(payload) > KEEPALIVE_MAX) {
        // Vượt giới hạn ~64 KB của keepalive → giữ trên localStorage + đánh dấu pending để đẩy ở lần mở sau
        store(pendK(name), at);
        cloudDirty = true;
        if (viaHide) {
          call('/progress', body, 'PUT').then(r => {
            if (r.status === 401) acc.expired();
            else if (r.status === 200) { clearPendingIf(name, at); store(cacheK(name) + '.at', at); cloudDirty = false; }
          });
        }
        return false;
      }
      // keepalive: giữ pending cho tới khi server xác nhận 200; mất mạng / lỗi HTTP / trang đóng trước khi có phản hồi → lần mở sau resume() đẩy lại
      store(pendK(name), at);
      cloudDirty = false;
      syncSnap();
      try {
        fetch(API + '/progress', { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getToken() }, body: payload })
          .then(r => { if (r.status === 200) { clearPendingIf(name, at); store(cacheK(name) + '.at', at); } else if (r.status === 401) acc.expired(); else cloudDirty = true; })
          .catch(() => { cloudDirty = true; });
      } catch (e) { cloudDirty = true; }
      return true;
    }
    cloudDirty = false;
    syncSnap();
    store(pendK(name), at);
    call('/progress', body, 'PUT').then(r => {
      if (r.status === 401) acc.expired();
      else if (r.status === 200) { clearPendingIf(name, at); store(cacheK(name) + '.at', at); }
      else { cloudDirty = true; }
    });
    return true;
  };
  acc.sync = () => { cloudDirty = true; clearTimeout(pushT); pushT = setTimeout(() => push(false), 8000); };
  acc.api = call;
  // vào bằng tài khoản server: áp tiến độ của server (nếu có) rồi tải lại trang 1 lần để mọi phần đọc dữ liệu mới
  function enterCloud(u, remember, token, noRestore = false) {
    if (token) setToken(token, u.name, remember);
    acc.user = u; acc.cloud = true; const pr = u.progress;
    const prHasExtra = !!(pr && pr.ls && (typeof pr.ls['island.extra'] === 'string' || Object.keys(pr.ls).some(EXTRA)));
    const hadLocalExtra = Object.keys(snapshot()).some(EXTRA);
    let reload = false; if (!noRestore && pr && pr.ls) reload = restore(pr.ls); if (pr) store(cacheK(u.name) + '.at', pr.at);
    if (!noRestore && pr && pr.ls && pr.ls['island.hue']) { try { localStorage.setItem('island.hue', pr.ls['island.hue']); } catch (e) {} }
    const prof = Object.assign(newProfile(u.name), (pr && pr.profile) || load(cacheK(u.name)) || {}, { name: u.name });
    delete prof.storage;
    enter(u.name, prof);
    if (!pr || (!prHasExtra && hadLocalExtra)) push(false);
    if (reload && !sessionStorage.getItem('island.restored')) { try { sessionStorage.setItem('island.restored', '1'); } catch (e) {} setTimeout(() => location.reload(), 900); return 'reload'; }
    return null;
  }
  acc.expired = () => { setToken(null); acc.cloud = false; acc.user = null; acc.name = null; acc.profile = null; dirty = cloudDirty = false; emit(); };
  const emit = () => { for (const f of subs) try { f(acc); } catch (e) {} };
  acc.onChange = f => { subs.add(f); return () => subs.delete(f); };
  acc.changed = () => emit();   // economy/wallet.js: báo các phần HUD vẽ lại sau khi ví/cặp đổi
  const storeLocalWithStorage = (a, u, snap) => {
    u.storage = snap;
    if (store(KEY, a)) return true;
    const compact = Object.assign({}, snap);
    if (compact['island.nature']) {
      try { const nat = JSON.parse(compact['island.nature']); delete nat.photo; compact['island.nature'] = JSON.stringify(nat); } catch (e) { delete compact['island.nature']; }
      u.storage = compact;
      if (store(KEY, a)) return true;
    }
    delete compact['island.nature'];
    u.storage = compact;
    if (store(KEY, a)) return true;
    delete u.storage;
    return store(KEY, a);
  };
  acc.save = (withStorage = false) => {
    if (!acc.profile) return false;
    if (acc.beforeSave) try { acc.beforeSave(false); } catch (e) {}
    dirty = false;
    if (!acc.cloud) cloudDirty = false;
    if (acc.guest) { store(GUEST, acc.profile); return true; }
    if (acc.cloud) { store(cacheK(acc.name), acc.profile); acc.sync(); return true; }
    const a = all();
    if (a.users[acc.name]) {
      if (acc.profile.storage) delete acc.profile.storage;
      a.users[acc.name].profile = acc.profile;
      a.last = acc.name;
      if (withStorage) storeLocalWithStorage(a, a.users[acc.name], snapshot());
      else store(KEY, a);
    }
    return true;
  };
  const enter = (name, profile, guest = false) => {
    if (profile && profile.storage) delete profile.storage;
    acc.name = name; acc.guest = guest; acc.profile = profile;
    acc.save(false); syncSnap(); emit();
  };
  acc.register = async (name, pass, remember = true) => {
    name = String(name || '').trim();
    if (acc.name && !acc.guest && !acc.cloud && acc.name !== name) acc.save(true);
    if (acc.beforeSave) try { acc.beforeSave(false); } catch (e) {}
    if (await acc.ready) {
      const g = acc.guest ? acc.profile : null, prog = { profile: g ? copyGuestProfile(newProfile(name), g) : null, ls: snapshotCloud() };
      const r = await call('/auth/register', { name, pass, progress: prog }); if (r.error || !r.user) return r.error || 'Máy chủ trả lời chậm — thử lại nhé.';
      if (acc.guest) try { localStorage.removeItem(GUEST); } catch (e) {}
      enterCloud(r.user, remember, r.token, true); return null;
    } if (!/^[\p{L}\p{N}_.\- ]{3,20}$/u.test(name)) return 'Tên đăng nhập cần 3–20 ký tự (chữ, số, dấu cách, _ . -).';
    if (String(pass || '').length < 4) return 'Mật khẩu cần ít nhất 4 ký tự.';
    const a = all(); if (a.users[name]) return 'Tên này đã có người dùng trên máy này. Hãy chọn tên khác hoặc đăng nhập.';
    const salt = newSalt(), g = acc.guest ? acc.profile : load(GUEST), prof = newProfile(name);
    if (g && acc.guest) copyGuestProfile(prof, g);   // đang chơi khách → giữ đồng vàng, đồ, cặp, vị trí & các key rời
    a.users[name] = { salt, hash: await passHash(pass, salt), profile: prof, storage: snapshot() }; a.last = name; a.remember = remember ? name : null; store(KEY, a);
    if (acc.guest) try { localStorage.removeItem(GUEST); } catch (e) {}
    enter(name, prof); return null;
  };
  acc.login = async (name, pass, remember = true) => {
    name = String(name || '').trim(); const a = all(), u = a.users[name];
    if (acc.name && !acc.guest && !acc.cloud && acc.name !== name) acc.save(true);
    if (await acc.ready) {
      const r = await call('/auth/login', { name, pass });
      if (r.status === 404 && u && await passHash(String(pass || ''), u.salt) === u.hash) {   // tài khoản cũ chỉ có trên máy này → chuyển lên server, giữ nguyên tiến độ
        if (String(pass).length < 6) return 'Tài khoản cũ cần đổi mật khẩu dài hơn: hãy "Tạo tài khoản" mới với mật khẩu ≥ 6 ký tự.';
        const st = u.storage || (u.profile && u.profile.storage);
        if (st) restore(st);
        const prof = Object.assign(newProfile(name), u.profile || {}); delete prof.storage;
        const g = await call('/auth/register', { name, pass, progress: { profile: prof, ls: snapshotCloud() } }); if (g.error) return g.error;
        enterCloud(g.user, remember, g.token); return null;
      }
      if (r.error) return r.error; return enterCloud(r.user, remember, r.token);
    }
    if (!u) return 'Không tìm thấy tài khoản này. Hãy bấm "Tạo tài khoản".';
    if (await passHash(String(pass || ''), u.salt) !== u.hash) return 'Sai mật khẩu.';
    const prevLast = a.last;
    a.last = name; a.remember = remember ? name : null; store(KEY, a);
    const st = u.storage || (u.profile && u.profile.storage);
    if (st && (prevLast !== name || !Object.keys(snapshot()).length)) restore(st);
    const prof = Object.assign(newProfile(name), u.profile || {}); delete prof.storage;
    enter(name, prof); return null;
  };
  acc.playGuest = () => {
    if (acc.name && !acc.guest && !acc.cloud) acc.save(true);
    return enter('Khách', Object.assign(newProfile('Khách'), load(GUEST) || {}, { name: 'Khách' }), true);
  };
  acc.logout = () => {
    if (acc.cloud) { if (acc.beforeSave) try { acc.beforeSave(false); } catch (e) {} push(true); call('/auth/logout', {}); setToken(null); acc.cloud = false; acc.user = null; acc.name = null; acc.profile = null; dirty = cloudDirty = false; emit(); return; }
    const a = all(); if (a.remember) { a.remember = null; store(KEY, a); }
    acc.save(!acc.guest);
    acc.name = null; acc.guest = false; acc.profile = null; dirty = cloudDirty = false; emit();
  };
  acc.resume = () => {
    const tn = getToken() && tokenName();
    if (tn) {   // đã lưu đăng nhập server: vào ngay bằng bản lưu trên máy, kiểm tra token & lấy tiến độ mới ở nền
      acc.cloud = true; enter(tn, Object.assign(newProfile(tn), load(cacheK(tn)) || {}, { name: tn }));
      const pendAt = load(pendK(tn)) || 0;
      if (pendAt) { lastAt = Math.max(lastAt, pendAt); push(false); }
      call('/me').then(r => {
        if (r.status === 401) { acc.expired(); acc.onExpired && acc.onExpired(); }
        else if (r.user) {
          acc.user = r.user; const pr = r.user.progress;
          const localAt = Math.max(load(cacheK(tn) + '.at') || 0, load(pendK(tn)) || 0, lastAt);
          if (pr && pr.at > localAt) { clearPending(tn); enterCloud(r.user, true); }
          else if (load(pendK(tn))) { push(false); }
          emit();
        }
      });
      return true;
    }
    const a = all(), u = a.remember && a.users[a.remember]; if (!u) return false;
    const st = u.storage || (u.profile && u.profile.storage);
    if (st && (a.last !== a.remember || !Object.keys(snapshot()).length)) restore(st);
    const prof = Object.assign(newProfile(a.remember), u.profile || {}); delete prof.storage;
    enter(a.remember, prof); return true; };   // "Lưu đăng nhập": vào thẳng
  // "Nhớ tên đăng nhập": lưu riêng tên (không lưu mật khẩu) → lần sau ô tên đã điền sẵn
  const NK = 'island.rememberName';
  acc.lastName = () => { try { const v = localStorage.getItem(NK); return v != null ? v : (all().last || ''); } catch (e) { return ''; } };
  acc.rememberName = (name, on) => { try { localStorage.setItem(NK, on ? String(name || '').trim() : ''); } catch (e) {} };
  acc.nameRemembered = () => { try { return localStorage.getItem(NK) !== ''; } catch (e) { return true; } };
  // 🪙 đồng vàng (profile.money — trước đây gọi là "xu") & vật phẩm
  Object.defineProperty(acc, 'coins', { get: () => acc.profile ? acc.profile.money | 0 : 0 });
  acc.addCoins = n => { if (!acc.profile) return false; if (acc.profile.money + n < 0) return false; acc.profile.money += n; acc.save(); emit(); return true; };
  acc.addExp = n => { const p = acc.profile; if (!p) return; p.exp += n; while (p.exp >= needExp(p.level)) { p.exp -= needExp(p.level); p.level++; } acc.save(); emit(); };
  acc.addItem = id => { if (!acc.profile || acc.profile.inv[id]) return; acc.profile.inv[id] = Date.now(); acc.save(); emit(); };   // như 2D: inv[id] = lúc nhận
  acc.hasItem = id => !!(acc.profile && acc.profile.inv[id]);
  acc.needExp = needExp;
  // Nhà Tứ Linh (academy/houses.js): profile.house = { id, at, changes, pts (tuần), week, total, daily }; đổi nhà được 1 lần
  Object.defineProperty(acc, 'house', { get: () => acc.profile && acc.profile.house && acc.profile.house.id || null });
  acc.setHouse = id => {
    const p = acc.profile; if (!p) return false; const h = p.house;
    if (h && h.id) { if (h.id === id || (h.changes | 0) >= 1) return false; h.changes = (h.changes | 0) + 1; h.id = id; h.pts = 0; }
    else p.house = { id, at: Date.now(), changes: 0, pts: 0, week: 0, total: 0, daily: null };
    acc.save(); emit(); return true;
  };
  // Nhân vật anime (vrm/creator.js): profile.avatar = { base, hair, eye, skin, glasses, hat, house, mode:'vrm'|'chibi' }
  Object.defineProperty(acc, 'avatar', { get: () => acc.profile && acc.profile.avatar || null });
  acc.setAvatar = a => { if (!acc.profile) return false; acc.profile.avatar = { ...a, at: Date.now() }; acc.save(); emit(); return true; };
  // Chuẩn hoá helper ctx.storage gom mọi key tiến độ rời (island.eggs, island.dex, island.quests…) + autosave 34 s (chỉ ghi khi dirty) + lưu ngay khi đóng/ẩn tab
  const flush = (keep = true, viaHide = false) => {
    if (!acc.profile) return false;
    if (acc.beforeSave) try { if (acc.beforeSave(false)) { dirty = true; cloudDirty = true; } } catch (e) {}
    checkSnapDirty();
    const needLocalStorage = !acc.guest && !acc.cloud;
    const saved = (dirty || needLocalStorage) ? acc.save(needLocalStorage) : false;
    const pushed = acc.cloud && (cloudDirty || pushT || load(pendK(acc.name))) ? push(keep, viaHide) : false;
    return saved || pushed;
  };
  acc.autosaveTick = () => {
    if (!acc.profile) return false;
    if (acc.beforeSave) try { if (acc.beforeSave(false)) { dirty = true; cloudDirty = true; } } catch (e) {}
    const snapChanged = checkSnapDirty();
    if (!dirty && !(acc.cloud && (cloudDirty || snapChanged))) return false;
    const saved = dirty ? acc.save(false) : false;
    syncSnap();
    const pushed = acc.cloud && cloudDirty ? push(false) : false;
    return saved || pushed;
  };
  acc.storage = {
    get(k, fallback = null) {
      try {
        const raw = localStorage.getItem(k);
        if (raw == null) return fallback;
        try { return JSON.parse(raw); } catch (e) { return raw; }
      } catch (e) { return fallback; }
    },
    set(k, val) {
      try { localStorage.setItem(k, typeof val === 'string' ? val : JSON.stringify(val)); } catch (e) { return false; }
      if (TRACKED(k)) {
        if (lastSnap) { try { lastSnap[k] = localStorage.getItem(k); } catch (e) {} }
        acc.markDirty(true);
      }
      return true;
    },
    remove(k) {
      try { localStorage.removeItem(k); } catch (e) {}
      if (TRACKED(k)) {
        if (lastSnap) delete lastSnap[k];
        acc.markDirty(true);
      }
    },
    has(k) { try { return localStorage.getItem(k) !== null; } catch (e) { return false; } },
    keys: () => Object.keys(snapshot()),
    snapshot,
    snapshotCloud,
    restore,
    flush,
    isDirty: () => { if (!acc.guest) checkSnapDirty(); return dirty || (acc.cloud && cloudDirty); },
    markDirty: (syncCloud = true) => acc.markDirty(syncCloud),
  };
  setInterval(() => acc.autosaveTick(), AUTOSAVE_MS);
  addEventListener('pagehide', () => flush(true, false));
  addEventListener('beforeunload', () => flush(true, false));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true, true); });
  // hằng ngày từ server (sự kiện): thưởng xu + điểm nhà Tứ Linh (cùng cách tính tuần với academy/houses.js)
  acc.addHousePts = n => { const h = acc.profile && acc.profile.house; if (!h || !h.id) return; const w = Math.floor((Date.now() + 4 * 864e5) / (7 * 864e5)); if (h.week !== w) { h.week = w; h.pts = 0; } h.pts = (h.pts | 0) + n; h.total = (h.total | 0) + n; acc.save(); emit(); };
  return acc;
}
