// ================= EXT (v43): QUÀ TỪ CHỦ GAME =================
// Chủ game tặng tiền / chỉnh level ở trang admin.html. Quà nằm ở grants/<uid>/g/<id>;
// game nhận khi người chơi đang online hoặc lần đăng nhập sau, rồi xóa quà đã nhận.
var GRANT_BUSY = false;
async function grantsPull(){
  if(GRANT_BUSY || !window.HQFB || !PROF || !ACC_NAME || !HQFB.uid()) return; GRANT_BUSY = true;
  try {
    const db = await claude.use('db'); if(!db) return;
    const q = await db.collection(`grants/${HQFB.uid()}/g`).limit(50).get();
    if(!q.docs.length) return;
    let money = 0, level = 0, notes = [];
    for(const d of q.docs){
      const g = d.data() || {};
      if(typeof g.money === 'number' && isFinite(g.money)) money += Math.round(g.money);
      if(typeof g.level === 'number' && g.level >= 1 && g.level <= 99) level = Math.round(g.level);
      if(g.note) notes.push(String(g.note).slice(0, 80));
      try { await db.doc(`grants/${HQFB.uid()}/g/${d.id}`).delete(); } catch(e){}
    }
    if(money) PROF.money = Math.max(0, (PROF.money || 0) + money);
    if(level){ PROF.level = level; PROF.exp = 0; }
    saveProfile(); renderProfHud();
    const parts = []; if(money) parts.push((money > 0 ? '+' : '') + money + '$'); if(level) parts.push('Level ' + level);
    toast('Chủ game gửi bạn: ' + parts.join(' · ') + (notes.length ? ' — ' + notes[notes.length - 1] : ''));
  } catch(e){} finally { GRANT_BUSY = false; }
}
if(window.HQFB){ setInterval(grantsPull, 20000); setTimeout(grantsPull, 6000); }
