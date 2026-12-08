// npc-memory.js — HỆ THỐNG DANH TIẾNG & QUAN HỆ NPC (4 bậc Fibonacci: Người lạ 0 → Quen 3 → Thân 8 → Tri kỷ 21).
//   • remember(id, me) → nhớ số lần gặp + lời chào theo bậc thân thiết;
//   • addAffinity(id, pts, reason, meta) → cộng điểm từ nói chuyện (+1), đố (+2), chỉ đường (+3), giúp việc (+5);
//   • Đạt Thân (≥ 8): mở câu chuyện / manh mối bí mật (secretOf);
//   • Đạt Tri kỷ (≥ 21): tặng vật phẩm kỷ niệm (claimGift) + giảm 10–15% giá mua tại tiệm tương ứng (shopDiscountFor).
//   • Đồng bộ hai chiều giữa profile.npcRep (account.save()) và localStorage 'island.npcMem'.
const KEY = 'island.npcMem';
const DAY = 864e5;
const TALK_CD = 1618;   // chống bấm đúp mở/đóng < 1,618 s (φ)

export const TIERS = [
  { level: 0, key: 'stranger', name: 'Người lạ', min: 0, icon: '👋', color: '#8a96a3' },
  { level: 1, key: 'acquainted', name: 'Quen', min: 3, icon: '😊', color: '#45a86b' },
  { level: 2, key: 'close', name: 'Thân', min: 8, icon: '💛', color: '#f0a23a' },
  { level: 3, key: 'best', name: 'Tri kỷ', min: 21, icon: '💖', color: '#ff5fa8' },
];

export const SECRET_LORE = {
  ha: { title: 'Bí kíp xoay nhanh tầng 1', text: 'Cô Hà bật mí: "Sau Tượng đài Rubik phía Bắc có một khối Rubik vàng giấu bí mật — nhìn kỹ chân bệ đá khi nắng xiên nhé!"' },
  xuan: { title: 'Sơ đồ mạch Học viện', text: 'Cô Xuân thì thầm: "Trên tầng 2 Phòng thí nghiệm có mạch nối 3 đèn pha lê, còn dưới sân Học viện có cửa dẫn thẳng vào xưởng chế tạo!"' },
  nam: { title: 'Lối đom đóm Rừng Thiên Định', text: 'Chú Nam kể nhỏ: "Đêm xuống quanh hồ cá Koi hay có đàn đom đóm tụ lại chỉ hướng ra vịnh bắc — lối vào Rừng Thiên Định đấy!"' },
  mic: { title: 'Lối tắt nhà xe đạp', text: 'Mic nháy mắt: "Phía sau nhà xe đạp có lối cỏ rất thoáng dẫn thẳng ra bãi biển, không phải vòng qua quảng trường đâu!"' },
  ngoc: { title: 'Trang sách cổ Thư viện', text: 'Cô Ngọc chia sẻ: "Trong Thư viện Tri Thức có cuốn sách ghi lại truyền thuyết Năm Tâm Khối — đọc kỹ câu chuyện để trả lời đố dễ lắm!"' },
  lai: { title: 'Sổ lưu trữ 21 bí mật', text: 'Cô Lai mở sổ: "Trường mình ghi nhận đúng 21 bí mật quanh đảo, từ Tháp Hà Nội tới Pháo hoa π — mở Sổ bí mật sẽ thấy gợi ý từng vùng."' },
  haquan: { title: 'Góc quay hoàng hôn đẹp nhất', text: 'Hà Quân mách nhỏ: "Đứng trên đồi Đài thiên văn Khu D lúc 17–18 giờ sẽ quay được trọn cảnh Hải đăng Mũi Sóng lên đèn!"' },
  hung: { title: 'Toạ độ rương san hô', text: 'Chú Hưng hạ giọng: "Dưới rạn san hô phía nam Bãi biển có rương kho báu cổ — nhớ trang bị kính lặn và giữ nhịp thở nhé!"' },
  khang: { title: 'Bí quyết sút xoáy', text: 'Khang bật mí: "Đá lệch tâm bóng một chút về mép phải, bóng sẽ vòng qua hàng rào! Sau sân bóng còn có giọt sáng ẩn nữa."' },
  minh: { title: 'Mẹo nhớ công thức 20 bước', text: 'Minh chia sẻ: "Mọi khối Rubik 3×3 đều giải được trong tối đa 20 bước! Quan sát mảnh góc trước giúp giảm nửa thời gian."' },
  quan: { title: 'Trò đùa chữ cái Đà Lạt', text: 'Quân cười: "Nghe nói ở Phố Đà Lạt hay giấu chữ cái phát sáng trên mái hiên — tìm đủ sẽ mở được câu chuyện sắc màu!"' },
  triet: { title: 'Sổ sao đỏ gương mẫu', text: 'Triết nói nhỏ: "Đi đúng giờ tiết học sáng được cộng thêm 1 ⭐ chuyên cần đấy — nhớ để ý đồng hồ giờ học trên HUD nhé!"' },
  thinh: { title: 'Giờ chim hót Đồi Thông', text: 'Thịnh thì thầm: "Sáng sớm 6–8 giờ quanh Đồi Thông và hồ cá có nhiều loài chim quý nhất — mang ống nhòm để ghi vào Sổ thiên nhiên!"' },
  bminh: { title: 'Gấp hạc giấy theo φ', text: 'Bách Minh khoe: "Mình học được cách gấp diều và hạc cân đối theo tỉ lệ 1 : 1,618 nên bay rất êm khi có gió lớn."' },
  uyen: { title: 'Kinh nghiệm dẫn đoàn', text: 'Mỹ Uyên bật mí: "Hoàn thành nhiệm vụ hằng ngày đủ 3 mục sẽ nhận thưởng lớn — đừng quên ghé quầy Cửa hàng lúc đủ Tri kỷ để được giảm giá!"' },
  thien: { title: 'Dấu tích trống đồng', text: 'Anh Thiện kể: "Hoạ tiết Chim Lạc trên áo choàng đặc biệt có đúng 34 lông vũ — một con số Fibonacci gắn với văn hoá Đông Sơn!"' },
  pbach: { title: 'Câu chuyện Dế Mèn ẩn', text: 'Phạm Bách thì thầm: "Trong Hiệu sách Sách & Bút có góc đọc thử — trả lời đúng câu hỏi sau trang trích được tặng thêm sao đấy!"' },
  hbach: { title: 'Chỗ hay rơi đồ nhất', text: 'Hoàng Bách gãi đầu: "Mỗi lần mình làm rơi hộp bút, nó thường lăn ra khoảng đất trống bán kính 8–21 m quanh chỗ mình đứng."' },
  nminh: { title: 'Giờ cá lớn cắn câu', text: 'Nhật Minh mách: "Ở Hồ câu thư giãn và Làng chài Vịnh Én, lúc sáng sớm và chiều tà cá hiếm xuất hiện nhiều hơn hẳn!"' },
  binh: { title: 'Mẹo tính nhẩm ×11 và ×5', text: 'Khải Bình bật mí: "Nhân 5 chỉ cần chia đôi rồi nhân 10! Ví dụ 34 × 5 = 17 × 10 = 170, tính nhanh hơn bấm máy luôn!"' },
  bich: { title: 'Bí mật vườn hoa giấy', text: 'Bích mỉm cười: "Trồng và tưới cây ở sân trường đều đặn vừa giúp đảo xanh hơn, vừa thu hoạch được ⭐ vào sổ học tập đấy."' },
};

const KIND_LORE = {
  fishing: { title: 'Mẹo câu cá bờ vịnh', text: 'Bác câu cá dặn nhỏ: "Ném phao gần vùng nước gợn sóng và đợi phao chìm hẳn mới giật, dễ gặp cá quý lắm."' },
  swim: { title: 'An toàn sóng biển', text: 'Bạn bơi nhắc: "Bơi giữa hai hàng cờ báo an toàn sẽ gặp dòng nước êm, ít bị sóng đẩy ra xa."' },
  surf: { title: 'Đón con sóng đẹp', text: 'Bạn lướt sóng bật mí: "Chiều gió nam thổi vào vịnh là lúc sóng đều và dài nhất để lướt ván bạc!"' },
  sun: { title: 'Góc chụp ảnh bãi cát', text: 'Du khách chia sẻ: "Đứng ở mũi cát phía đông nhìn về Hải đăng là góc chụp ảnh hoàng hôn đẹp nhất đảo!"' },
  bike: { title: 'Đường đua xe quanh đảo', text: 'Người đạp xe mách: "Đạp theo con đường ven biển phía đông ít dốc, giữ tốc độ ổn định rất đã!"' },
  camp: { title: 'Bầu trời sao đêm cắm trại', text: 'Bạn cắm trại chỉ lên trời: "Sau 20 giờ bật chế độ ngắm sao sẽ thấy rõ chòm Bắc Đẩu và Dải Ngân Hà!"' },
  picnic: { title: 'Bãi cỏ dã ngoại bí mật', text: 'Gia đình dã ngoại bật mí: "Ven bìa rừng Đồi Thông có nhiều hoa dại và nấm rừng quý để bỏ cặp bán lấy vàng!"' },
  walk: { title: 'Con đường rợp bóng cây', text: 'Người đi dạo nói: "Đi bộ chậm qua cầu gỗ quanh hồ sẽ nghe rõ tiếng suối và chim hót theo từng vùng."' },
  kite: { title: 'Luồng gió nâng diều', text: 'Bạn thả diều mách: "Trên triền đồi cao gần bến gió thổi đều từ biển vào — thả diều hay bay dù lượn đều lên cao vút!"' },
};

export const SOUVENIRS = {
  ha: { itemId: 'scroll', title: 'Sổ tay Công thức Rubik', icon: '📜', bonusGold: 5 },
  xuan: { itemId: 'crystal', title: 'Pha lê Mạch Điện Sáng', icon: '🔷', bonusGold: 5 },
  nam: { itemId: 'key-old', title: 'Chìa khoá Đồng Gác Cổng', icon: '🗝️', bonusGold: 5 },
  mic: { itemId: 'book', title: 'Sổ Tay Điểm Danh Kỷ Niệm', icon: '📘', bonusGold: 5 },
  ngoc: { itemId: 'scroll', title: 'Thư Khen Văn Học Vàng', icon: '📜', bonusGold: 5 },
  lai: { itemId: 'map-piece', title: 'Mảnh Bản Đồ Cổ Trường', icon: '🗺️', bonusGold: 5 },
  haquan: { itemId: 'amber', title: 'Hổ Phách Ống Kính', icon: '🟠', bonusGold: 5 },
  hung: { itemId: 'pearl', title: 'Ngọc Trai Vịnh Én', icon: '⚪', bonusGold: 5 },
  khang: { itemId: 'feather', title: 'Lông Chim Đại Bàng Sân Cỏ', icon: '🪶', bonusGold: 5 },
  minh: { itemId: 'crystal', title: 'Tinh Thể Lập Phương', icon: '🔷', bonusGold: 5 },
  quan: { itemId: 'flower', title: 'Hoa Đà Lạt Ép Khô', icon: '🌸', bonusGold: 5 },
  triet: { itemId: 'ruby', title: 'Huy Hiệu Sao Đỏ Hồng Ngọc', icon: '🔴', bonusGold: 5 },
  thinh: { itemId: 'feather', title: 'Lông Vũ Chim Rừng Thông', icon: '🪶', bonusGold: 5 },
  bminh: { itemId: 'conch', title: 'Ốc Xà Cừ Gió Biển', icon: '🐚', bonusGold: 5 },
  uyen: { itemId: 'ruby', title: 'Huy Chương Lớp Trưởng', icon: '🔴', bonusGold: 5 },
  thien: { itemId: 'scroll', title: 'Cuộn Sử Lạc Việt', icon: '📜', bonusGold: 5 },
  pbach: { itemId: 'book', title: 'Tập Truyện Ký Tặng', icon: '📘', bonusGold: 5 },
  hbach: { itemId: 'amber', title: 'Nhựa Thông Hổ Phách', icon: '🟠', bonusGold: 5 },
  nminh: { itemId: 'pearl', title: 'Ngọc Trai Hồ Câu', icon: '⚪', bonusGold: 5 },
  binh: { itemId: 'crystal', title: 'Pha Lê Toán Học', icon: '🔷', bonusGold: 5 },
  bich: { itemId: 'flower', title: 'Bông Hoa Giấy Ép Kỷ Niệm', icon: '🌸', bonusGold: 5 },
};

export const NPC_NAMES = {
  ha: 'Cô Hà', xuan: 'Cô Xuân', nam: 'Chú Nam', mic: 'Mic', ngoc: 'Cô Ngọc', lai: 'Cô Lai', haquan: 'Hà Quân', hung: 'Chú Hưng',
  khang: 'Khang', minh: 'Minh', quan: 'Quân', triet: 'Triết', thinh: 'Thịnh', bminh: 'Bách Minh', uyen: 'Mỹ Uyên', thien: 'Anh Thiện',
  pbach: 'Phạm Bách', hbach: 'Hoàng Bách', nminh: 'Nhật Minh', binh: 'Khải Bình', bich: 'Bích',
};

const SHOP_GROUPS = {
  wear: { label: 'Tiệm Thời Trang', npcs: ['ngoc', 'bich', 'uyen', 'lai'], names: 'Cô Ngọc, Bích, Mỹ Uyên hoặc Cô Lai' },
  use: { label: 'Quầy Vật Phẩm', npcs: ['xuan', 'haquan', 'quan', 'bminh'], names: 'Cô Xuân, Hà Quân, Quân hoặc Bách Minh' },
  ride: { label: 'Xưởng Phương Tiện', npcs: ['ha', 'hung', 'nam', 'khang', 'hbach'], names: 'Cô Hà, Chú Hưng, Chú Nam hoặc Khang' },
  pet: { label: 'Trại Thú Cưng', npcs: ['thinh', 'nminh', 'minh', 'thien', 'pbach', 'binh', 'mic'], names: 'Thịnh, Nhật Minh, Minh hoặc Anh Thiện' },
};

let M = null, dirty = false, saveT = 0, flushT = 0, ctxRef = null, boundAcc = null, lastUser = null, flushHooked = false;
const pick = a => a[(Math.random() * a.length) | 0];
const loadLS = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const writeLS = data => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} };
const displayNameOf = (id, r, obj) => r?.name || (typeof obj === 'object' && obj?.name ? String(obj.name).split('·')[0].trim() : '') || NPC_NAMES[id] || id;

export const npcIdOf = n => {
  if (typeof n === 'string') return n;
  if (!n) return 'unknown';
  return n.id || n.name || (n.kind ? 'kind:' + n.kind : 'unknown');
};

export function tierOf(pts = 0) {
  const p = Math.max(0, pts | 0);
  let cur = TIERS[0];
  for (const t of TIERS) if (p >= t.min) cur = t;
  return cur;
}

function normalizeRec(r) {
  if (!r || typeof r !== 'object') return { n: 0, p: 0, t: 0, tt: 0, g: 0, clue: 0 };
  const n = Math.max(0, r.n | 0);
  const p = r.p == null ? n : Math.max(0, r.p | 0);
  return {
    n,
    p,
    t: Number.isFinite(r.t) ? r.t : 0,
    tt: Number.isFinite(r.tt) ? r.tt : 0,
    g: r.g ? (typeof r.g === 'number' ? r.g : 1) : 0,
    clue: r.clue ? 1 : 0,
    ...(r.name ? { name: r.name } : {}),
    ...(r.role ? { role: r.role } : {}),
    ...(r.kind ? { kind: r.kind } : {}),
  };
}

function mergeMaps(a = {}, b = {}) {
  const out = {};
  for (const src of [a, b]) {
    if (!src || typeof src !== 'object') continue;
    for (const [id, raw] of Object.entries(src)) {
      const r = normalizeRec(raw);
      const cur = out[id];
      if (!cur) { out[id] = r; continue; }
      cur.n = Math.max(cur.n, r.n);
      cur.p = Math.max(cur.p, r.p);
      cur.t = Math.max(cur.t, r.t);
      cur.tt = Math.max(cur.tt, r.tt);
      cur.g = Math.max(cur.g, r.g);
      cur.clue = Math.max(cur.clue, r.clue);
      if (!cur.name && r.name) cur.name = r.name;
      if (!cur.role && r.role) cur.role = r.role;
      if (!cur.kind && r.kind) cur.kind = r.kind;
    }
  }
  return out;
}

function ensureStore() {
  if (!M) M = mergeMaps(loadLS(), ctxRef?.account?.profile?.npcRep || {});
  return M;
}

function hookFlush() {
  if (flushHooked || typeof addEventListener !== 'function') return;
  flushHooked = true;
  addEventListener('pagehide', () => { if (dirty) persist(true); });
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && dirty) persist(true); });
}

function syncSouvenirsFromMap(prof, map) {
  if (!prof || !map) return;
  prof.souvenirs = prof.souvenirs || {};
  for (const [id, r] of Object.entries(map)) {
    if (r && r.g && !prof.souvenirs[id]) {
      const spec = SOUVENIRS[id] || { itemId: 'conch', title: `Kỷ vật Tri kỷ của ${displayNameOf(id, r)}`, icon: '🎁', bonusGold: 5 };
      prof.souvenirs[id] = { id, npcName: displayNameOf(id, r), itemId: spec.itemId, title: spec.title, icon: spec.icon, at: typeof r.g === 'number' ? r.g : Date.now() };
    }
  }
}

function persist(immediate = false) {
  hookFlush();
  const map = ensureStore();
  const prof = ctxRef?.account?.profile;
  if (prof) {
    prof.npcRep = map;
    syncSouvenirsFromMap(prof, map);
  }
  if (immediate) {
    if (flushT) { clearTimeout(flushT); flushT = 0; }
    dirty = false;
    saveT = Date.now();
    writeLS(map);
    if (prof && ctxRef?.account?.save) ctxRef.account.save();
    return;
  }
  dirty = true;
  const wait = 5000 - (Date.now() - saveT);
  if (wait > 0) {
    if (!flushT) flushT = setTimeout(() => { flushT = 0; if (dirty) persist(true); }, wait);
    return;
  }
  dirty = false;
  saveT = Date.now();
  writeLS(map);
  if (prof && ctxRef?.account?.save) ctxRef.account.save();
}

export function syncNpcProfile(ctx = ctxRef) {
  if (ctx) ctxRef = ctx;
  hookFlush();
  const acc = ctxRef?.account;
  const prof = acc?.profile;
  const curUser = prof ? (acc.guest ? '__guest__' : (acc.name || '__user__')) : null;
  if (!prof) {
    if (lastUser) { M = {}; writeLS(M); dirty = false; }
    lastUser = null;
    return ensureStore();
  }
  const canMergeLocal = !lastUser || lastUser === curUser || lastUser === '__guest__';
  const base = canMergeLocal ? (M || loadLS()) : {};
  M = mergeMaps(base, prof.npcRep || {});
  lastUser = curUser;
  writeLS(M);
  const prevKeys = prof.npcRep ? Object.keys(prof.npcRep).length : -1;
  prof.npcRep = M;
  syncSouvenirsFromMap(prof, M);
  if (prevKeys < 0 && Object.keys(M).length > 0 && acc?.save) acc.save();
  return M;
}

export function bindNpcMemory(ctx) {
  if (!ctx) return null;
  ctxRef = ctx;
  syncNpcProfile(ctx);
  if (ctx.account && boundAcc !== ctx.account) {
    boundAcc = ctx.account;
    ctx.account.onChange(() => syncNpcProfile(ctx));
  }
  const api = {
    TIERS,
    npcIdOf,
    tierOf,
    remember,
    timesMet,
    goal,
    addAffinity,
    getRelation,
    listRelations,
    reputationSummary,
    secretOf,
    markClueSeen,
    claimGift,
    shopDiscountFor,
    sync: () => syncNpcProfile(ctx),
  };
  ctx.npcMemory = ctx.npcRep = api;
  return api;
}

export function getRelation(idOrNpc, profile = ctxRef?.account?.profile) {
  const id = npcIdOf(idOrNpc);
  const store = profile?.npcRep ? mergeMaps(ensureStore(), profile.npcRep) : ensureStore();
  const r = normalizeRec(store[id]);
  const tier = tierOf(r.p);
  const next = TIERS[tier.level + 1] || null;
  const span = next ? Math.max(1, next.min - tier.min) : 1;
  const pct = next ? Math.min(100, Math.round(((r.p - tier.min) / span) * 100)) : 100;
  return {
    id,
    name: displayNameOf(id, r, idOrNpc),
    role: r.role || (typeof idOrNpc === 'object' ? idOrNpc?.role : null) || '',
    kind: r.kind || (typeof idOrNpc === 'object' ? idOrNpc?.kind : null) || '',
    n: r.n,
    pts: r.p,
    tier,
    nextTier: next,
    nextMin: next ? next.min : tier.min,
    pct,
    hasClue: tier.level >= 2,
    clueSeen: !!r.clue,
    hasBest: tier.level >= 3,
    giftClaimed: !!r.g,
  };
}

export function listRelations(profile = ctxRef?.account?.profile) {
  const store = profile?.npcRep ? mergeMaps(ensureStore(), profile.npcRep) : ensureStore();
  return Object.keys(store)
    .map(id => getRelation(id, profile))
    .sort((a, b) => b.pts - a.pts || b.n - a.n);
}

export function reputationSummary(profile = ctxRef?.account?.profile) {
  const list = listRelations(profile);
  const counts = [0, 0, 0, 0];
  let totalPts = 0;
  for (const r of list) {
    totalPts += r.pts;
    counts[r.tier.level]++;
  }
  const bestFriends = list.filter(r => r.tier.level >= 3);
  const closeFriends = list.filter(r => r.tier.level >= 2);
  let renownTitle = 'Người mới trên đảo';
  if (bestFriends.length >= 3 || totalPts >= 89) renownTitle = 'Ngôi sao thân thiện';
  else if (bestFriends.length >= 1 || totalPts >= 34) renownTitle = 'Bạn quý Đảo Rubik';
  else if (closeFriends.length >= 2 || totalPts >= 13) renownTitle = 'Người bạn quen thuộc';
  else if (totalPts >= 3) renownTitle = 'Học sinh hoà đồng';
  return { totalPts, metCount: list.length, counts, bestFriends, closeFriends, renownTitle, list };
}

export function secretOf(idOrNpc) {
  const id = npcIdOf(idOrNpc);
  if (SECRET_LORE[id]) return SECRET_LORE[id];
  const kind = (typeof idOrNpc === 'object' && idOrNpc?.kind) || ensureStore()[id]?.kind;
  if (kind && KIND_LORE[kind]) return KIND_LORE[kind];
  const nm = displayNameOf(id, ensureStore()[id], idOrNpc) || 'Người bạn trên đảo';
  return {
    title: `Chuyện riêng của ${String(nm).split('·')[0].trim()}`,
    text: `"Đảo Rubik giấu nhiều bí mật ở các góc ít ai để ý — hãy mang ống nhòm, la bàn và giữ liên lạc với bạn bè quanh trường nhé!"`,
  };
}

export function markClueSeen(idOrNpc) {
  const id = npcIdOf(idOrNpc);
  const map = ensureStore();
  const r = normalizeRec(map[id]);
  if (!r.clue) {
    r.clue = 1;
    map[id] = r;
    persist(true);
  }
}

export function claimGift(idOrNpc, ctx = ctxRef) {
  if (ctx) ctxRef = ctx;
  const id = npcIdOf(idOrNpc);
  const map = ensureStore();
  const r = normalizeRec(map[id]);
  const tier = tierOf(r.p);
  if (tier.level < 3) return { ok: false, reason: 'not-best' };
  if (r.g) return { ok: false, already: true };

  const npcName = displayNameOf(id, r, idOrNpc);
  const spec = SOUVENIRS[id] || {
    itemId: 'conch',
    title: `Kỷ vật Tri kỷ của ${npcName}`,
    icon: '🎁',
    bonusGold: 5,
  };
  r.g = Date.now();
  if (!r.name && NPC_NAMES[id]) r.name = NPC_NAMES[id];
  map[id] = r;

  const prof = ctxRef?.account?.profile;
  if (prof) {
    prof.souvenirs = prof.souvenirs || {};
    prof.souvenirs[id] = { id, npcName, itemId: spec.itemId, title: spec.title, icon: spec.icon, at: r.g };
    if (ctxRef.eco && typeof ctxRef.eco.addLoot === 'function') {
      const added = ctxRef.eco.addLoot(spec.itemId, 1);
      if (!added) {
        prof.bag = prof.bag || {};
        prof.bag[spec.itemId] = (prof.bag[spec.itemId] | 0) + 1;
      }
    } else {
      prof.bag = prof.bag || {};
      prof.bag[spec.itemId] = (prof.bag[spec.itemId] | 0) + 1;
    }
    if (spec.bonusGold && ctxRef.account?.addCoins) ctxRef.account.addCoins(spec.bonusGold);
  }
  persist(true);
  if (ctxRef?.account?.changed) ctxRef.account.changed();
  return { ok: true, souvenir: spec };
}

export function shopDiscountFor(tab, profile = ctxRef?.account?.profile) {
  if (!tab || tab === 'gem') return { pct: 0, reason: '', npcs: [], nextHint: '' };
  const grp = SHOP_GROUPS[tab] || SHOP_GROUPS.wear;
  const sum = reputationSummary(profile);
  const matchedBest = grp.npcs
    .map(id => getRelation(id, profile))
    .filter(r => r.tier.level >= 3);

  let pct = 0;
  let reason = '';
  if (matchedBest.length >= 2) {
    pct = 15;
    reason = `Tri kỷ cùng ${matchedBest.map(r => r.name).slice(0, 2).join(' & ')} tại ${grp.label}`;
  } else if (matchedBest.length === 1) {
    pct = sum.bestFriends.length >= 3 ? 15 : 13;
    reason = `Tri kỷ với ${matchedBest[0].name} tại ${grp.label}`;
  } else if (sum.bestFriends.length >= 3) {
    pct = 15;
    reason = `Danh tiếng Ngôi sao (${sum.bestFriends.length} Tri kỷ toàn đảo)`;
  } else if (sum.bestFriends.length >= 1) {
    pct = 10;
    reason = `Danh tiếng Tri kỷ với ${sum.bestFriends[0].name}`;
  }

  return {
    pct,
    reason,
    npcs: matchedBest,
    bestCount: sum.bestFriends.length,
    totalPts: sum.totalPts,
    nextHint: pct > 0 ? '' : `Đạt Tri kỷ (21 điểm) với ${grp.names} để giảm 13–15% tại ${grp.label}!`,
  };
}

export function addAffinity(idOrNpc, pts = 1, reason = 'talk', meta = {}) {
  const id = npcIdOf(idOrNpc);
  const map = ensureStore();
  const r = normalizeRec(map[id]);
  const now = Date.now();
  if (meta.name && !r.name) r.name = String(meta.name).split('·')[0].trim();
  else if (!r.name && NPC_NAMES[id]) r.name = NPC_NAMES[id];
  if (meta.role && !r.role) r.role = meta.role;
  if (meta.kind && !r.kind) r.kind = meta.kind;

  if (reason === 'talk' && now - r.tt < TALK_CD) {
    map[id] = r;
    persist(false);
    const curTier = tierOf(r.p);
    return { id, prevTier: curTier, tier: curTier, pts: r.p, delta: 0, leveledUp: false };
  }

  const prevTier = tierOf(r.p);
  const delta = Math.max(0, pts | 0);
  r.p += delta;
  if (reason === 'talk' && delta > 0) r.n++;
  else if (r.n === 0) r.n = 1;
  if (reason === 'talk') r.tt = now;
  r.t = now;
  map[id] = r;

  const tier = tierOf(r.p);
  const leveledUp = tier.level > prevTier.level;
  persist(delta > 0 || leveledUp);

  return {
    id,
    prevTier,
    tier,
    pts: r.p,
    delta,
    leveledUp,
    unlockedClue: leveledUp && prevTier.level < 2 && tier.level >= 2,
    unlockedBest: leveledUp && prevTier.level < 3 && tier.level >= 3,
  };
}

// lời chào theo ký ức: giữ tương thích town-people.js, nâng cấp 4 bậc Fibonacci (0 / 3 / 8 / 21)
export function remember(id, me = 'bạn') {
  const key = npcIdOf(id);
  const map = ensureStore();
  const r = normalizeRec(map[key]);
  const prevPts = r.p;
  const gap = Date.now() - r.t;
  if (gap > 60e3) {
    r.n++;
    r.p++;
    r.t = Date.now();
    if (!r.name && NPC_NAMES[key]) r.name = NPC_NAMES[key];
    map[key] = r;
    persist(tierOf(r.p).level > tierOf(prevPts).level);
  }
  if (prevPts === 0 && r.n <= 1) return pick(['👋 Chào bạn mới!', '😊 Bạn mới đến à?', '👋 Rất vui gặp bạn!']);
  if (gap > DAY) return pick([`🤗 Lâu rồi không gặp ${me}!`, `😃 ${me} quay lại rồi!`]);
  const tier = tierOf(r.p);
  if (tier.level >= 3) return pick([`💖 Tri kỷ ${me} đây rồi!`, `🌟 Gặp ${me} là vui nhất ngày!`]);
  if (tier.level >= 2) return pick([`💛 Bạn thân ${me} ơi!`, `🤝 ${me} hôm nay khám phá gì thế?`]);
  if (tier.level >= 1) return pick([`😄 Lại là ${me}!`, `✌️ Chào ${me} nhé!`]);
  return pick([`😊 Lại gặp ${me}!`, `👋 Chào ${me}!`]);
}

export const timesMet = id => normalizeRec(ensureStore()[npcIdOf(id)]).n;

// mục tiêu theo vai + tiết (clock.period()) — NPC luôn "đang đi làm gì đó"
const G_STU = { den: '🎒 Mình đang tới lớp', diemdanh: '📋 Sắp điểm danh!', chaoco: '🇻🇳 Đi chào cờ', tiet1: '🧩 Vào tiết Rubik', tiet2: '🔌 Tiết lắp điện', rachoi: '⚽ Ra chơi thôi!', trua: '🍱 Đi ăn trưa',
  clb: '♟️ Mình đi CLB cờ', bien: '🏖️ Ra biển nào!', diemdanhcuoi: '📋 Điểm danh cuối ngày', ve: '🏠 Về nhà đây', dem: '🌙 Mình đi dạo tối', nghi: '🌳 Chủ nhật đi chơi', cnrung: '🌲 Dã ngoại rừng thông', cnbong: '⚽ Chiều nay đá bóng', sukien: '🎉 Đi xem lễ hội' };
const G_TEA = { tiet1: '📚 Lên lớp đây', tiet2: '📚 Dạy tiết 2', trua: '🍵 Nghỉ trưa chút', clb: '♟️ Cô phụ trách CLB', ve: '📝 Chấm bài ở nhà', dem: '📖 Soạn bài tối nay' };
const G_NPC = { fishing: ['🎣 Chờ cá cắn câu', '🐟 Hôm nay cá nhiều!'], swim: ['🏊 Bơi thêm vòng nữa'], surf: ['🌊 Chờ con sóng to'], sun: ['🌞 Phơi nắng tí'], kite: ['🪁 Gió đẹp, thả diều!'],
  bike: ['🚲 Đạp vòng quanh đảo'], camp: ['🔥 Nhóm lửa trại'], picnic: ['🧺 Cả nhà đi dã ngoại'], walk: ['🚶 Đi dạo cho khoẻ', '🌸 Ngắm hoa trong vườn'] };

export function goal(a, role, period) {
  if (a.kind) return pick(G_NPC[a.kind] || ['🙂 Đi dạo']);
  if (role === 'teacher') return G_TEA[period] || '📚 Đi họp tổ';
  if (role === 'student') return G_STU[period] || '🧩 Tập xoay Rubik';
  return '🧹 Đang làm việc';
}
