// ================= v77n · TẦNG MẠNG GỌN HƠN (ít ghi, không "biến mất" khi mở đấu trường) =================
// 1. Gộp presence: trước đây mở Đấu trường (onlinePresence) ghi đè mất vị trí → bạn bên kia thấy mình biến mất tới 20 giây;
//    đi lại thì ghi đè mất trạng thái "đang tìm trận". Giờ mọi lần gửi đều gộp vào 1 bản đầy đủ.
// 2. Một nguồn gửi vị trí duy nhất, có nhịp: Firestore (bản cũ) 1 lần/giây khi đi, RTDB 3 lần/giây. Đứng yên không gửi lại
//    (máy chủ tự giữ: Firestore có nhịp tim 25 giây, RTDB có onDisconnect).
// 3. Độ trễ phát lại theo đường truyền: RTDB nhanh → 0,7 giây (trước 1,3 giây), Firestore giữ 1,3 giây.
// Tên toàn cục tiền tố v77n / V77N.
const V77N = {pres:{}, wrapped:null, key:'', last:0, sends:0};
function v77nFastMode(){ return !!(ONLINE.room && ONLINE.room.kind === 'rtdb'); }
function v77nWrap(){
  const r = ONLINE.room; if(!r || r === V77N.wrapped || typeof r.presence !== 'function') return;
  const raw = r.presence.bind(r); V77N.wrapped = r; V77N.pres = {};
  r.presence = p => { Object.assign(V77N.pres, p || {}); V77N.sends++; return raw(Object.assign({}, V77N.pres)); };
  if(v77nFastMode() && typeof V76O !== 'undefined') V76O.DELAY = 700;
  try { onlinePresence(); } catch(e){}   // gộp lại trạng thái đấu trường đã gửi trước khi bọc
}
const v77nOldPos = posPresence;
posPresence = function(){
  if(!ONLINE.room || !PLAYER || !PLAYER.visible || !PROF) return;
  v77nWrap();
  const now = Date.now(), gap = v77nFastMode() ? 330 : 1000;
  const lk = JSON.stringify(v76oLook()), mt = PLAYER.mount && !PLAYER.flying ? PLAYER.mount : '';
  const key = `${Math.round(PLAYER.x) >> 2},${Math.round(PLAYER.y) >> 2},${PLAYER.cycling ? 1 : 0},${PLAYER.boat ? 1 : 0},${PLAYER.dir},${mt},${PROF.name},${PROF.level},${lk}`;
  if(key === V77N.key) return;                 // không đổi gì → không ghi (bản cũ ghi lại mỗi 20 giây)
  if(now - V77N.last < gap) return;            // giữ nhịp
  V77N.key = key; V77N.last = now; V76O.lastKey = ''; V76O.lastSend = 0;
  v77nOldPos();
};
function v77nInit(){
  // một bộ đếm duy nhất (thay cho 1 giây của autowalk + 0,5 giây của v76o – hai bộ cùng gọi vẫn qua nhịp ở trên)
  setInterval(() => { try { v77nWrap(); if(PLAYER && (PLAYER.moving || V77N.key === '')) posPresence(); } catch(e){} }, 110);
  // đứng yên sau khi đi: gửi điểm dừng cuối (nếu nhịp chặn mất)
  setInterval(() => { try { if(PLAYER && !PLAYER.moving) posPresence(); } catch(e){} }, 1000);
  if(location.hostname === 'localhost' || location.hostname === '127.0.0.1') window.__v77n = V77N;
}
