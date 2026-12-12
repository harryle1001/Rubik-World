// story/quest-manager.js — HỆ QUẢN LÝ NHIỆM VỤ R3 đọc `nhiem-vu.json` (dự phòng 5 nhiệm vụ mẫu khi chưa có file).
// Hỗ trợ: Chính / Phụ / Hằng ngày (tự reset theo ngày), bước thực hiện (talk/collect/quiz/deliver/goto/minigame/cond/cast),
// điều kiện mở khoá (chuong_toi_thieu, truoc_do, khu_mo_khoa), phần thưởng XP/tiền theo bậc ×φ & đồ sưu tầm,
// theo dõi trên HUD + minimap tròn góc phải (+ bản đồ lớn), lưu tự động, cutscene kích hoạt theo vùng.
import * as THREE from 'three';
import { PHI, BLOCKS, EXTRA, SPAWN, PLAZA_C, TEMPLE_C, ACADEMY, LIGHTHOUSE, to3, blocked } from '../layout.js';
import { REGIONS } from '../regions/plan.js';
import { QUAY, CASTLE_L, FOREST, toWorld as acadWorld, toLocal as acadLocal } from '../academy/plan.js';
import { destinyAt, TREE as DESTINY_TREE } from '../destiny-plan.js';
import { VALLEY } from './data.js';
import { ITEM } from '../economy/catalog.js';
import { CFG } from '../config.js';

const SAVE_KEY = 'island.missions.v1';
const GOLD_ANGLE = Math.PI * (3 - Math.sqrt(5));
const DIRS = ['Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc', 'Bắc', 'Đông Bắc'];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dirName = (dx, dz) => DIRS[((Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) % 8) + 8) % 8];
const fibReward = (base, ch) => Math.round(base * Math.pow(PHI, Math.max(0, (ch || 1) - 1)));
const ZONE_RECTS = [...BLOCKS, ...EXTRA];

// 5 nhiệm vụ mẫu dự phòng khi chưa tải được nhiem-vu.json
export const SAMPLE_MISSIONS = {
  phien_ban: '0.1-sample',
  ten_cot_truyen: 'Hành trình Năm Tâm Khối Cầu Vồng (Mẫu)',
  phi: PHI,
  chuong_info: [
    { chuong: 1, ten: 'Bình minh dưới gốc Bồ Đề', tam_khoi: 'tam-khoi-trang', mau: '#f4f6ff', phan: 'mo', thoi_luong_phut: 21, khu_mo_khoa: ['A'], muc_tieu: 'Làm quen Trường Rubik, gặp Coach Ru và nhặt giọt sáng trắng.' },
    { chuong: 2, ten: 'Nhịp cầu Sắc màu', tam_khoi: 'tam-khoi-vang', mau: '#ffd23f', phan: 'mo', thoi_luong_phut: 34, khu_mo_khoa: ['B', 'C', 'D', 'snow'], muc_tieu: 'Khám phá Đồi thông, Thư viện & Khu thể thao.' },
  ],
  npc_chinh: [
    { id: 'coach-ru', ten: 'Coach Ru', khu: 'A', vai_tro: 'Huấn luyện viên Rubik & Dẫn đường' },
    { id: 'ha', ten: 'Cô Hà', khu: 'A', vai_tro: 'Giáo viên Rubik & Toán' },
    { id: 'xuan', ten: 'Cô Xuân', khu: 'A', vai_tro: 'Giáo viên Lắp ráp điện & Khoa học' },
    { id: 'mic', ten: 'Mic', khu: 'A', vai_tro: 'Sao đỏ điểm danh' },
    { id: 'ngoc', ten: 'Cô Ngọc', khu: 'A', vai_tro: 'Ban giám hiệu' },
  ],
  suu_tam: [
    { id: 'tam-khoi-trang', ten: 'Tâm Khối Trắng', nhom: 'tam-khoi', chuong: 1, icon: '⬜' },
    { id: 'tam-khoi-vang', ten: 'Tâm Khối Vàng', nhom: 'tam-khoi', chuong: 2, icon: '🟨' },
  ],
  diem_kham_pha: [
    { id: 'poi-rubik-plaza', ten: 'Tượng đài Bùng binh Rubik', khu: 'A', chuong: 1, icon: '🧊' },
    { id: 'poi-dalat', ten: 'Phố Đà Lạt & Vườn hoa', khu: 'B', chuong: 2, icon: '🌸' },
  ],
  nhiem_vu: [
    { id: 'ch1-c1', chuong: 1, loai: 'chinh', tieu_de: 'Bước chân đầu tiên trên Đảo Rubik', mo_ta: 'Gặp Coach Ru trước Cổng trường và nhặt 3 giọt sáng trắng quanh Bùng binh Rubik.', khu: 'A', npc: 'coach-ru',
      dieu_kien: { chuong_toi_thieu: 1, truoc_do: [], khu_mo_khoa: 'A' },
      buoc: [
        { id: 'b1', kieu: 'talk', mota: 'Trò chuyện cùng Coach Ru trước Cổng Trường Rubik', muc_tieu: 'coach-ru', so_luong: 1, ban_kinh_m: 8 },
        { id: 'b2', kieu: 'collect', mota: 'Nhặt 3 giọt sáng trắng quanh Bùng binh Rubik', muc_tieu: 'giot-sang-trang', so_luong: 3, ban_kinh_m: 21 },
      ],
      thuong: { xp: 21, tien: 13, do: [] } },
    { id: 'ch1-c2', chuong: 1, loai: 'chinh', tieu_de: 'Tiết học hồi sinh', mo_ta: 'Giải 2 câu Toán cùng Cô Hà và mang hộp pin về cho Cô Xuân.', khu: 'A', npc: 'ha',
      dieu_kien: { chuong_toi_thieu: 1, truoc_do: ['ch1-c1'], khu_mo_khoa: 'A' },
      buoc: [
        { id: 'b1', kieu: 'quiz', mota: 'Trả lời đúng 2 câu đố Toán của Cô Hà', muc_tieu: 'toan', so_luong: 2, ban_kinh_m: 8 },
        { id: 'b2', kieu: 'collect', mota: 'Tìm hộp pin quanh sân trường cho Cô Xuân', muc_tieu: 'hop-pin', so_luong: 1, ban_kinh_m: 21 },
        { id: 'b3', kieu: 'deliver', mota: 'Mang hộp pin về cho Cô Xuân', muc_tieu: 'xuan', so_luong: 1, ban_kinh_m: 8 },
      ],
      thuong: { xp: 21, tien: 13, do: ['book'] } },
    { id: 'ch1-c3', chuong: 1, loai: 'chinh', tieu_de: 'Đánh thức Tâm Khối Trắng', mo_ta: 'Tới Tượng đài Rubik ở Công viên trí tuệ và thu hồi Tâm Khối Trắng.', khu: 'A', npc: 'minh',
      dieu_kien: { chuong_toi_thieu: 1, truoc_do: ['ch1-c2'], khu_mo_khoa: 'A' },
      buoc: [
        { id: 'b1', kieu: 'goto', mota: 'Đi tới Tượng đài Rubik ở Công viên trí tuệ', muc_tieu: 'rubikpark', so_luong: 1, ban_kinh_m: 13 },
        { id: 'b2', kieu: 'collect', mota: 'Thu hồi Tâm Khối Trắng trên bệ tượng', muc_tieu: 'tam-khoi-trang', so_luong: 1, ban_kinh_m: 5 },
      ],
      thuong: { xp: 21, tien: 13, do: ['tam-khoi-trang'] } },
    { id: 'ch1-p1', chuong: 1, loai: 'phu', tieu_de: 'Sổ điểm danh của Sao đỏ', mo_ta: 'Giúp Mic mang sổ điểm danh buổi sáng tới Cô Ngọc.', khu: 'A', npc: 'mic',
      dieu_kien: { chuong_toi_thieu: 1, truoc_do: ['ch1-c1'], khu_mo_khoa: 'A' },
      buoc: [
        { id: 'b1', kieu: 'talk', mota: 'Nhận sổ điểm danh từ Mic', muc_tieu: 'mic', so_luong: 1, ban_kinh_m: 8 },
        { id: 'b2', kieu: 'deliver', mota: 'Đưa sổ tới Cô Ngọc', muc_tieu: 'ngoc', so_luong: 1, ban_kinh_m: 8 },
      ],
      thuong: { xp: 13, tien: 8, do: [] } },
    { id: 'hn-01', chuong: 0, loai: 'hang-ngay', tieu_de: 'Tuần tra 3 miền đảo', mo_ta: 'Đi thăm 3 khu bất kỳ trên Đảo Rubik trong ngày.', khu: 'B,C,D,F,G,H,I,K', npc: 'coach-ru',
      dieu_kien: { chuong_toi_thieu: 1, truoc_do: [], lam_moi: 'hang-ngay' },
      buoc: [{ id: 'b1', kieu: 'goto', mota: 'Đặt chân tới đủ 3 khu mục tiêu hôm nay', muc_tieu: 'daily_zones', so_luong: 3, ban_kinh_m: 34 }],
      thuong: { xp: 21, tien: 13, do: [] } },
  ],
};

const LOAI_META = {
  chinh: { label: 'Chính', icon: '⭐', color: '#ffd23f', bg: '#4a3610' },
  phu: { label: 'Phụ', icon: '📌', color: '#4dd0e1', bg: '#103c46' },
  'hang-ngay': { label: 'Hằng ngày', icon: '📅', color: '#6ee787', bg: '#134224' },
};

const COLLECT_STYLE = {
  'giot-sang-trang': { icon: '💧', col: '#e8f4ff' },
  'hop-pin': { icon: '🔋', col: '#ffd23f' },
  'tam-khoi-trang': { icon: '⬜', col: '#ffffff' },
  'qua-bong': { icon: '⚽', col: '#ffffff' },
  'cai-mu': { icon: '🧢', col: '#3aa0ff' },
  'chu-cai-mau': { icon: '🔤', col: '#ffd23f', labels: ['M', 'À', 'U'] },
  'tam-khoi-vang': { icon: '🟨', col: '#ffd23f' },
  flower: { icon: '🌸', col: '#ff85b3' },
  treasure_map: { icon: '🗺️', col: '#f3d08a' },
  litter: { icon: '♻️', col: '#5fe08f' },
  'academy.ingredients': { icon: '🌿', col: '#69f0ae' },
  'vay-rong-do': { icon: '🔴', col: '#ff6b5a' },
  'tam-khoi-do': { icon: '🟥', col: '#ff5a4e' },
  daily_gems: { icon: '💎', col: '#8fe8ff' },
  npc_find: { icon: '🔎', col: '#ffe082' },
};

const SUBJECT_MAP = {
  toan: ['toan'],
  tv: ['tv'],
  bien: ['kh'],
  lsdl: ['lsdl'],
  art: ['tv', 'kh'],
  'tong-hop': ['toan', 'tv', 'kh', 'lsdl', 'ta'],
  daily_quiz: ['toan', 'tv', 'kh', 'lsdl'],
  spaced_review: ['toan', 'tv', 'kh', 'lsdl', 'ta'],
  shop_till: ['toan'],
  snow_spots: ['kh', 'lsdl'],
  coral_spots: ['kh'],
  village_spots: ['lsdl', 'tv'],
  alley_shops: ['ta', 'kh'],
  future_spots: ['kh', 'toan'],
  'temple:den-tri-thuc': ['toan', 'lsdl'],
};

const REGION_CUTSCENES = {
  A: { title: 'Trường Rubik · Khu A', sub: 'Bình minh dưới gốc Bồ Đề', lines: [['coach-ru', 'Chào mừng em tới Đảo Rubik! Hãy theo dấu nhiệm vụ để khôi phục Năm Tâm Khối Cầu Vồng.']] },
  B: { title: 'Đồi thông & Phố Đà Lạt · Khu B', sub: 'Nhịp cầu Sắc màu', lines: [['bac-nam', 'Gió thông mát rượi quá! Phố Đà Lạt có nhiều hoa và câu chuyện chờ em khám phá.']] },
  C: { title: 'Thư viện Tri Thức & Phố mua sắm · Khu C', sub: 'Kho tàng chữ nghĩa', lines: [['co-thu', 'Thư viện chào đón em! Đọc sách và tính toán khéo léo sẽ mở thêm nhiều bí mật.']] },
  D: { title: 'Khu Thể thao & Rubik Kart · Khu D', sub: 'Năng lượng vận động', lines: [['uyen', 'Đường đua và sân bóng đang sôi động! Hãy thử sức một vòng cùng các bạn nhé.']] },
  E: { title: 'Làng chài Vịnh Én · Khu E', sub: 'Tiếng gọi Đại dương', lines: [['bac-tu', 'Làng nổi trên sóng xanh! Ra khơi cùng ngư dân để tìm kho báu và bảo vệ biển cả.']] },
  K: { title: 'Sân bay Cánh Diều · Khu K', sub: 'Chinh phục bầu trời', lines: [['coach-ru', 'Đường băng hướng ra biển lớn! Máy bay và những vòng mây đang chờ em cất cánh.']] },
  F: { title: 'Công viên Safari & Thung lũng Rồng · Khu F', sub: 'Thiên nhiên kỳ thú', lines: [['coach-ru', 'Thung lũng Rồng ẩn mình giữa đồi cỏ — bay ngang hoặc khám phá động vật hoang dã nào!']] },
  G: { title: 'Học viện Hoa Phượng · Khu G', sub: 'Sân trường rợp sắc đỏ', lines: [['ong-bay', 'Hàng phượng rực rỡ bên vịnh biển — đừng bỏ lỡ bia đá cổ và bầu trời sao đêm.']] },
  H: { title: 'Resort Biển Xanh · Khu H', sub: 'Bờ cát nắng vàng', lines: [['bac-tu', 'Biển xanh lấp lánh quá! Nhớ giữ bãi biển sạch rác để rùa biển bơi về an toàn nhé.']] },
  I: { title: 'Rừng & Đền Tri Thức · Khu I', sub: 'Bí ẩn số φ & Fibonacci', lines: [['ngoc', 'Rừng cổ thụ và Đền Tri Thức giữ quy luật tỉ lệ vàng của cả hòn đảo.']] },
  snow: { title: 'Đỉnh Núi Tuyết & Đài khí tượng', sub: 'Lên cao 100 m giảm 0,6 °C', lines: [['co-thu', 'Tuyết trắng phủ đỉnh núi! Ghé Đài khí tượng để tìm hiểu gió, mây và nhiệt độ.']] },
  village: { title: 'Làng Cổ Việt Nam', sub: 'Cây đa, bến nước, sân đình', lines: [['cu-than', 'Tiếng trống đồng vọng về từ ngàn xưa — nơi lưu giữ cội nguồn văn hoá Việt.']] },
  coral: { title: 'Quần đảo San Hô', sub: 'Thế giới rạn san hô kỳ ảo', lines: [['bac-tu', 'Hãy lặn xuống làn nước trong vắt để gặp cá hề, hải quỳ và rùa biển!']] },
  future: { title: 'Thành phố Tương lai', sub: 'Năng lượng sạch & công nghệ xanh', lines: [['xuan', 'Tuabin gió và pin mặt trời thắp sáng cả thành phố không khói bụi!']] },
  lighthouse: { title: 'Hải đăng Mũi Sóng', sub: 'Ngọn đèn dẫn lối tàu thuyền', lines: [['ong-bay', '144 bậc thang xoắn ốc dẫn lên ngọn đèn biển — nơi gửi tín hiệu Morse qua sóng đêm.']] },
  academy: { title: 'Học viện Pha Lê', sub: 'Lâu đài Tri thức & Phép thuật', lines: [['cu-than', 'Hoo-hoo! Chào mừng tới Học viện Pha Lê — nơi ánh sáng trắng tách thành bảy sắc cầu vồng.']] },
  destiny: { title: 'Rừng Thiên Định', sub: 'Khu rừng bí mật ngoài bản đồ', lines: [['ngoc', 'Em đã tìm thấy lối vào Rừng Thiên Định! Cây ước nguyện đang chờ lời hứa học tập của em.']] },
};

export function createQuestManager(ctx) {
  const { scene, camera, player, terrain } = ctx;
  const W = CFG.island.waterLevel;
  const blank = () => ({
    chuong: 1,
    activeId: null,
    completed: [],
    steps: {},
    dailyDate: todayStr(),
    dailyDone: [],
    cutscenes: [],
    suuTam: [],
    discovered: [],
    totals: { xp: 0, tien: 0 },
  });

  // ---------- Lưu tự động (localStorage + profile.missions) ----------
  let S = blank(), lastAccKey = null, dailyResetPending = false;
  function loadState() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
    const prof = ctx.account && ctx.account.profile;
    lastAccKey = ctx.account ? (ctx.account.name || '') : null;
    if (prof && prof.missions && typeof prof.missions === 'object') raw = prof.missions;
    S = Object.assign(blank(), raw || {});
    if (!Array.isArray(S.completed)) S.completed = [];
    if (!Array.isArray(S.dailyDone)) S.dailyDone = [];
    if (!Array.isArray(S.dailyIds)) S.dailyIds = [];
    if (!Array.isArray(S.cutscenes)) S.cutscenes = [];
    if (!Array.isArray(S.suuTam)) S.suuTam = [];
    if (!Array.isArray(S.discovered)) S.discovered = [];
    if (!S.steps || typeof S.steps !== 'object') S.steps = {};
    if (!S.totals || typeof S.totals !== 'object') S.totals = { xp: 0, tien: 0 };
    if (S.dailyDate !== todayStr()) resetDaily(false);
    if (sourceKind === 'json') migrateLegacy((prof && prof.story) || (ctx.story && ctx.story.state && ctx.story.state()));
    if ((S.chuong >= 5 || S.completed.includes('ch4-c2')) && ctx.story && ctx.story.addRainbow) ctx.story.addRainbow();
  }
  function saveState() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
    const prof = ctx.account && ctx.account.profile;
    if (prof) { prof.missions = S; ctx.account.save && ctx.account.save(); }
  }
  function resetDaily(notify = true) {
    S.dailyDate = todayStr();
    const dailySet = new Set((DATA.nhiem_vu || []).filter(q => q.loai === 'hang-ngay').map(q => q.id));
    for (const id of (S.dailyIds || [])) dailySet.add(id);
    for (const k of Object.keys(S.steps)) if (dailySet.has(k) || /^hn-/i.test(k)) delete S.steps[k];
    S.dailyDone = [];
    dailyResetPending = true;
    saveState();
    if (notify) ctx.toast && ctx.toast('📅 Ngày mới! Nhiệm vụ hằng ngày đã được làm mới.', 4000);
  }

  // ---------- Dữ liệu JSON & 5 nhiệm vụ mẫu ----------
  let DATA = structuredClone(SAMPLE_MISSIONS);
  let sourceKind = 'sample';
  let byId = new Map();
  let npcMap = new Map();
  let collectMap = new Map();
  let poiMap = new Map();
  let chMap = new Map();

  function migrateLegacy(oldStory) {
    if (sourceKind !== 'json' || S.migratedStory) return false;
    const prof = ctx.account && ctx.account.profile;
    const old = oldStory || (prof && prof.story);
    if (!old || !(old.ch > 0)) return false;
    S.migratedStory = true;
    if (S.chuong > 1 || S.completed.length > 0) { saveState(); return true; }
    const oldCh = old.ch | 0;
    const mainDoneUpToCh = oldCh >= 8 ? 5 : oldCh >= 5 ? 4 : Math.min(3, oldCh);
    const addDone = id => { if (byId.has(id) && !S.completed.includes(id)) S.completed.push(id); };
    for (const q of DATA.nhiem_vu) if (q.loai === 'chinh' && q.chuong <= mainDoneUpToCh) addDone(q.id);
    if (oldCh === 4) { addDone('ch4-c1'); addDone('ch4-c2'); }
    if (oldCh === 6) addDone('ch5-c1');
    if (oldCh === 7) { addDone('ch5-c1'); addDone('ch5-c2'); }
    const newCh = oldCh >= 5 ? 5 : oldCh === 4 ? 4 : Math.min(5, oldCh + 1);
    S.chuong = Math.max(S.chuong, newCh);
    const tamKhoiOrder = ['tam-khoi-trang', 'tam-khoi-vang', 'tam-khoi-lam', 'tam-khoi-luc', 'tam-khoi-do', 'tam-khoi-cau-vong'];
    const tkCount = oldCh >= 8 ? 6 : oldCh >= 6 ? 5 : oldCh >= 5 ? 4 : Math.min(3, oldCh);
    for (let i = 0; i < tkCount; i++) {
      const tk = tamKhoiOrder[i];
      if (collectMap.has(tk) && !S.suuTam.includes(tk)) S.suuTam.push(tk);
    }
    if ((S.chuong >= 5 || isDone('ch4-c2')) && ctx.story && ctx.story.addRainbow) ctx.story.addRainbow();
    ensureActiveQuest();
    saveState();
    buildStepVisuals();
    renderHud();
    if (modalOpen) renderModal();
    return true;
  }

  function applyData(json, kind = 'json') {
    if (!json || !Array.isArray(json.nhiem_vu) || !json.nhiem_vu.length) return false;
    DATA = json;
    sourceKind = kind;
    byId = new Map(DATA.nhiem_vu.map(q => [q.id, q]));
    npcMap = new Map((DATA.npc_chinh || []).map(n => [n.id, n]));
    collectMap = new Map((DATA.suu_tam || []).map(s => [s.id, s]));
    poiMap = new Map((DATA.diem_kham_pha || []).map(p => [p.id, p]));
    chMap = new Map((DATA.chuong_info || []).map(c => [c.chuong, c]));
    const dailyIds = DATA.nhiem_vu.filter(q => q.loai === 'hang-ngay').map(q => q.id);
    S.dailyIds = [...new Set([...(S.dailyIds || []), ...dailyIds])];
    if (S.dailyDate !== todayStr()) resetDaily(false);
    if (dailyResetPending) {
      for (const id of dailyIds) delete S.steps[id];
      dailyResetPending = false;
      saveState();
    }
    if (kind === 'json') {
      const prof = ctx.account && ctx.account.profile;
      migrateLegacy((prof && prof.story) || (ctx.story && ctx.story.state && ctx.story.state()));
    }
    ensureActiveQuest();
    if ((S.chuong >= 5 || isDone('ch4-c2')) && ctx.story && ctx.story.addRainbow) ctx.story.addRainbow();
    buildStepVisuals();
    renderHud();
    if (modalOpen) renderModal();
    return true;
  }

  // Khởi tạo dữ liệu sau khi toàn bộ DOM + đồ hoạ 3D sẵn sàng (tránh lỗi TDZ khi chạy lần đầu)

  // ---------- Điều kiện mở khoá & trạng thái ----------
  function isDone(id) {
    const q = byId.get(id);
    if (q && q.loai === 'hang-ngay') return S.dailyDone.includes(id);
    return S.completed.includes(id) || S.dailyDone.includes(id);
  }
  function isUnlocked(q) {
    if (!q) return false;
    const dk = q.dieu_kien || {};
    if ((dk.chuong_toi_thieu || 1) > S.chuong) return false;
    for (const req of (dk.truoc_do || [])) if (!isDone(req)) return false;
    if (dk.khu_mo_khoa && !unlockedZones().has(dk.khu_mo_khoa)) return false;
    return true;
  }
  function unlockedZones() {
    const set = new Set(['A']);
    for (const c of (DATA.chuong_info || [])) {
      if (c.chuong <= S.chuong) for (const z of (c.khu_mo_khoa || [])) set.add(z);
    }
    return set;
  }
  function stepState(qid) {
    if (!S.steps[qid]) S.steps[qid] = { idx: 0, prog: 0, got: [], zones: [] };
    const st = S.steps[qid];
    if (!Array.isArray(st.got)) st.got = [];
    if (!Array.isArray(st.zones)) st.zones = [];
    if (st.t0 == null) st.t0 = Date.now();
    if (st.zen0 == null) { try { st.zen0 = +(localStorage.getItem('island.zenQuote') || 0); } catch (e) { st.zen0 = 0; } }
    if (st.breath0 == null) { try { st.breath0 = JSON.parse(localStorage.getItem('island.destiny') || '{}').breath || 0; } catch (e) { st.breath0 = 0; } }
    return st;
  }
  function currentStep(q) {
    if (!q || !q.buoc || !q.buoc.length) return null;
    const st = stepState(q.id);
    return q.buoc[Math.min(st.idx, q.buoc.length - 1)];
  }
  function ensureActiveQuest() {
    if (S.activeId && byId.has(S.activeId) && !isDone(S.activeId) && isUnlocked(byId.get(S.activeId))) return;
    const nextMain = DATA.nhiem_vu.find(q => q.loai === 'chinh' && !isDone(q.id) && isUnlocked(q));
    const nextAny = nextMain || DATA.nhiem_vu.find(q => !isDone(q.id) && isUnlocked(q));
    S.activeId = nextAny ? nextAny.id : null;
  }
  function activeQuest() {
    ensureActiveQuest();
    return S.activeId ? byId.get(S.activeId) || null : null;
  }

  // ---------- Giải toạ độ thế giới (khu, NPC, POI, bí mật) ----------
  const zoneCenter = id => {
    const b = ZONE_RECTS.find(z => z.id === id);
    if (b) return b.c ? [...b.c] : [(b.r[0] + b.r[2]) / 2, (b.r[1] + b.r[3]) / 2];
    const reg = REGIONS.find(r => r.id === id);
    if (reg) return [...reg.c];
    if (id === 'lighthouse') return [...LIGHTHOUSE.c];
    if (id === 'academy' || id === 'astro-top') return [...ACADEMY.c];
    if (id === 'destiny' || id === 'destiny_tree') return [...DESTINY_TREE];
    return null;
  };
  const roomCenter = name => {
    const RS = ctx.school && ctx.school.RS;
    const r = RS && RS.R && RS.R[name];
    if (r) return to3(r.x + r.w / 2, r.y + r.h / 2);
    return null;
  };
  const npcPos = id => {
    const RS = ctx.school && ctx.school.RS;
    const mapId = id === 'uyen' ? 'uyen' : id;
    if (RS && RS.agents) {
      const a = RS.agents.find(x => x.id === mapId || (id === 'uyen' && x.id === 'uyen'));
      if (a) return to3(a.x, a.y);
    }
    const info = npcMap.get(id);
    if (id === 'coach-ru') return [SPAWN[0] + 3, SPAWN[1] - 2];
    if (id === 'rong-may') return [...VALLEY];
    if (id === 'cu-than' || id === 'ba-mu-mau' || id === 'cu-si') return acadWorld(CASTLE_L.hall.u1 + 13, 0);
    if (id === 'ong-bay') return [...LIGHTHOUSE.c];
    if (id === 'co-thu') return zoneCenter('C') || [158, -158];
    if (id === 'bac-nam' || id === 'hoa-si-nam') return zoneCenter('B') || [0, -223];
    if (id === 'bac-tu' || id === 'chu-bay' || id === 'hoa') return zoneCenter('E') || [285, 285];
    if (id === 'cu-rua') return [-99, -238];
    if (id === 'ong-sau') return zoneCenter('C') || [158, -158];
    if (info && info.khu) return zoneCenter(info.khu) || [...SPAWN];
    return [...SPAWN];
  };
  const eggPos = id => {
    const spots = ctx.eggs && ctx.eggs.spots ? ctx.eggs.spots() : [];
    const found = spots.find(s => s.id === id || (s.n && s.n.toLowerCase().includes(id)));
    if (found) return [found.x, found.z];
    const preset = {
      sundial: [-71, 21],
      turtle: [-99, -238],
      but: [-150, -126],
      rings: [0, 223],
      hanoi: [128.6, -105.8],
      fossil: [148, 48],
      stars: [-92.5, 201.5],
      lantern: [0, 50],
    };
    return preset[id] || [...SPAWN];
  };

  function zonePool(q, step) {
    if (!step) return [];
    if (step.muc_tieu === 'waymark_bike') return ['B', 'C', 'D', 'F', 'G', 'H'];
    return (q && q.khu ? q.khu : 'B,C,D,F,G,H,I,K').split(',').map(x => x.trim()).filter(Boolean);
  }

  function resolveStepTarget(q, step) {
    if (!step) return null;
    const mt = step.muc_tieu || '';
    if (step.kieu === 'talk' || step.kieu === 'deliver') {
      if (mt.startsWith('egg:')) return eggPos(mt.slice(4));
      if (mt === 'npc_letter') return npcPos('ngoc');
      return npcPos(mt);
    }
    if (step.kieu === 'goto') {
      if (mt === 'rubikpark') return roomCenter('rubikpark') || [-75, 9];
      if (mt === 'botanic') return roomCenter('botanic') || [205, -12];
      if (mt === 'pstreet') return roomCenter('pstreet') || [190, -40];
      if (mt === 'academy_quay') return acadWorld(QUAY.u0 + 2.5, 10);
      if (mt === 'vinh_en_cages') return zoneCenter('E');
      if (mt === 'daily_zones' || mt === 'waymark_bike') {
        const st = stepState(q.id);
        const pool = zonePool(q, step);
        const nextZ = pool.find(z => !st.zones.includes(z)) || pool[0];
        return zoneCenter(nextZ);
      }
      if (mt.startsWith('egg:')) return eggPos(mt.slice(4));
      return zoneCenter(mt) || zoneCenter(q.khu) || [...SPAWN];
    }
    if (step.kieu === 'collect') {
      if (mt === 'giot-sang-trang') return [...PLAZA_C];
      if (mt === 'hop-pin' || mt === 'qua-bong' || mt === 'cai-mu') return [SPAWN[0] + 18, SPAWN[1] + 10];
      if (mt === 'tam-khoi-trang') return roomCenter('rubikpark') || [-75, 9];
      if (mt === 'tam-khoi-vang') return roomCenter('botanic') || [205, -12];
      if (mt === 'chu-cai-mau') return zoneCenter('B') || [0, -223];
      if (mt === 'vay-rong-do') return [...VALLEY];
      if (mt === 'tam-khoi-do') return zoneCenter('future') || [650, -140];
      if (mt === 'daily_gems') return [SPAWN[0] + 24, SPAWN[1] - 16];
      if (mt === 'npc_find') return [SPAWN[0] - 12, SPAWN[1] + 16];
      if (mt === 'academy.ingredients') return acadWorld((CASTLE_L.green.u0 + CASTLE_L.green.u1) / 2, (CASTLE_L.green.v0 + CASTLE_L.green.v1) / 2);
      return zoneCenter(q.khu) || [...SPAWN];
    }
    if (step.kieu === 'quiz') {
      if (mt === 'temple:den-tri-thuc') return [...TEMPLE_C];
      if (mt === 'snow_spots') return zoneCenter('snow');
      if (mt === 'coral_spots') return zoneCenter('coral');
      if (mt === 'village_spots') return zoneCenter('village');
      if (mt === 'future_spots') return zoneCenter('future');
      if (mt === 'alley_shops') return acadWorld(CASTLE_L.hall.u1 + 13, 0);
      if (mt === 'tong-hop') return acadWorld(CASTLE_L.hall.u1 + 13, 0);
      return npcPos(q.npc) || zoneCenter(q.khu) || [...SPAWN];
    }
    if (step.kieu === 'cast') {
      if (mt === 'rainbow:boss') return acadWorld(CASTLE_L.hall.u1 + 13, 0);
      return acadWorld(FOREST.lake.u, FOREST.lake.v + FOREST.lake.ring + 3);
    }
    if (step.kieu === 'cond') {
      if (mt.startsWith('egg_found:')) return eggPos(mt.slice(10));
      if (mt === 'fly_over_valley') return [...VALLEY];
      if (mt === 'magic.hasWand') return acadWorld((CASTLE_L.hall.u0 + CASTLE_L.hall.u1) / 2, 0);
      if (mt === 'destiny_wish') return zoneCenter('destiny');
      if (mt === 'lighthouse_task:ship,morse' || mt === 'lighthouse_or_future') return [...LIGHTHOUSE.c];
      return zoneCenter(q.khu) || [...SPAWN];
    }
    return zoneCenter(q.khu) || [...SPAWN];
  }

  // ---------- Thưởng ×φ & sưu tầm ----------
  function calcReward(q) {
    const ch = Math.max(1, q.chuong || S.chuong || 1);
    const base = q.thuong || {};
    let xp = base.xp || (q.loai === 'phu' ? fibReward(13, ch) : fibReward(21, ch));
    let tien = base.tien || (q.loai === 'phu' ? fibReward(8, ch) : fibReward(13, ch));
    const scaleDaily = DATA.quy_tac_thiet_ke?.duong_cong_thuong?.hang_ngay_goc?.nhan_theo_chuong_phi !== false;
    if (q.loai === 'hang-ngay' && scaleDaily && ch > 1) {
      xp = Math.round(xp * Math.pow(PHI, ch - 1));
      tien = Math.round(tien * Math.pow(PHI, ch - 1));
    }
    return { xp, tien, do: Array.isArray(base.do) ? base.do : [] };
  }

  function grantItems(list) {
    const acc = ctx.account, prof = acc && acc.profile;
    const notes = [];
    for (const id of list) {
      if (id.startsWith('spell:')) {
        if (ctx.story && ctx.story.addRainbow) ctx.story.addRainbow();
        notes.push('🌈 Phép Cầu Vồng');
        continue;
      }
      const stItem = collectMap.get(id);
      if (stItem) {
        if (!S.suuTam.includes(id)) S.suuTam.push(id);
        notes.push(`${stItem.icon || '✨'} ${stItem.ten}`);
      }
      if (prof) {
        if (ITEM[id]) {
          if (ITEM[id].tab === 'loot' || ITEM[id].tab === 'use') {
            prof.bag = prof.bag || {};
            prof.bag[id] = (prof.bag[id] || 0) + 1;
          } else {
            prof.own = prof.own || [];
            if (!prof.own.includes(id)) prof.own.push(id);
          }
          notes.push(`${ITEM[id].icon} ${ITEM[id].name}`);
        }
        acc.addItem && acc.addItem(id);
      }
    }
    if (acc && acc.changed) acc.changed();
    return notes;
  }

  function completeQuest(q) {
    if (!q || isDone(q.id)) return;
    if (q.loai === 'hang-ngay') {
      if (!S.dailyDone.includes(q.id)) S.dailyDone.push(q.id);
    } else {
      if (!S.completed.includes(q.id)) S.completed.push(q.id);
    }
    const rw = calcReward(q);
    S.totals.xp = (S.totals.xp || 0) + rw.xp;
    S.totals.tien = (S.totals.tien || 0) + rw.tien;
    const itemNotes = grantItems(rw.do);

    // Kiểm tra hoàn thành chương trước khi ghi nhận & gọi account.addExp/addCoins (tránh onChange ghi đè trạng thái)
    if (q.loai === 'chinh') {
      const chQuests = DATA.nhiem_vu.filter(x => x.loai === 'chinh' && x.chuong === q.chuong);
      if (chQuests.length && chQuests.every(x => S.completed.includes(x.id))) {
        const nextCh = Math.min(5, q.chuong + 1);
        if (nextCh > S.chuong) {
          S.chuong = nextCh;
          const ci = chMap.get(nextCh);
          ctx.toast && ctx.toast(`🌟 <b>Mở khoá Chương ${nextCh}: ${esc(ci ? ci.ten : '')}</b>! Khu vực mới đã sẵn sàng.`, 6500);
        }
      }
    }
    ensureActiveQuest();
    saveState();

    const acc = ctx.account;
    if (acc && acc.profile) {
      acc.addExp && acc.addExp(rw.xp);
      acc.addCoins && acc.addCoins(rw.tien);
    }
    if (ctx.eco && ctx.eco.fly) ctx.eco.fly('gold', Math.min(13, rw.tien));
    ctx.sfx && ctx.sfx('win');
    player && player.emote && player.emote('cheer');
    ctx.juice && ctx.juice('unlock', { text: `${LOAI_META[q.loai]?.icon || '✅'} ${q.tieu_de}` });
    const extra = itemNotes.length ? ` · 🎁 ${itemNotes.join(', ')}` : '';
    ctx.toast && ctx.toast(`🎉 Hoàn thành <b>${esc(q.tieu_de)}</b>! +${rw.xp} XP · +${rw.tien} 🪙${extra}`, 6000);
    buildStepVisuals();
    renderHud();
    if (modalOpen) renderModal();
  }

  function advanceStep(q, delta = 1) {
    if (!q || isDone(q.id)) return;
    const st = stepState(q.id);
    const step = currentStep(q);
    if (!step) return completeQuest(q);
    const need = Math.max(1, step.so_luong || 1);
    st.prog = Math.min(need, (st.prog || 0) + delta);
    if (st.prog >= need) {
      st.idx++;
      st.prog = 0;
      st.got = [];
      st.t0 = Date.now();
      try { st.zen0 = +(localStorage.getItem('island.zenQuote') || 0); } catch (e) { st.zen0 = 0; }
      try { st.breath0 = JSON.parse(localStorage.getItem('island.destiny') || '{}').breath || 0; } catch (e) { st.breath0 = 0; }
      ctx.sfx && ctx.sfx('ok');
      if (st.idx >= q.buoc.length) return completeQuest(q);
      const nx = currentStep(q);
      ctx.toast && ctx.toast(`✅ Xong bước! Tiếp: <b>${esc(nx.mota)}</b>`, 4200);
    }
    saveState();
    if (q.id === activeQuest()?.id) buildStepVisuals();
    renderHud();
    if (modalOpen) renderModal();
  }

  // ---------- Đồ 3D: vật nhặt (InstancedMesh), cột sáng, mũi tên dẫn đường ----------
  const gy = (x, z) => { const e = ctx.groundExtra ? ctx.groundExtra(x, z) : -99; return Math.max(terrain.heightAt(x, z), e > -50 ? e : -99); };
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.62); arrowShape.lineTo(0.38, 0); arrowShape.lineTo(0.14, 0); arrowShape.lineTo(0.14, -0.38); arrowShape.lineTo(-0.14, -0.38); arrowShape.lineTo(-0.14, 0); arrowShape.lineTo(-0.38, 0); arrowShape.closePath();
  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, { depth: 0.08, bevelEnabled: false }); arrowGeo.rotateX(-Math.PI / 2);
  const arrow = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: '#ffd23f', fog: false, depthTest: false, transparent: true, opacity: 0.92 }));
  arrow.renderOrder = 9; arrow.visible = false; scene.add(arrow);

  const DOTS = 13, dotGeo = new THREE.SphereGeometry(0.13, 6, 4);
  const dotMat = new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, DOTS); dots.frustumCulled = false; dots.visible = false; scene.add(dots);

  const beamGeo = new THREE.CylinderGeometry(0.34, 0.89, 34, 8, 1, true); beamGeo.translate(0, 17, 0);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe48a', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.visible = false; scene.add(beam);

  const MAXP = 8, pickGeo = new THREE.OctahedronGeometry(0.36, 0); pickGeo.scale(1, PHI, 1);
  const pickMat = new THREE.MeshBasicMaterial({ color: '#fff' });
  const picks = new THREE.InstancedMesh(pickGeo, pickMat, MAXP); picks.frustumCulled = false; scene.add(picks);
  const pbGeo = new THREE.CylinderGeometry(0.06, 0.21, 5, 6, 1, true); pbGeo.translate(0, 2.5, 0);
  const pbeams = new THREE.InstancedMesh(pbGeo, beamMat, MAXP); pbeams.frustumCulled = false; scene.add(pbeams);
  const LBL = Array.from({ length: MAXP }, () => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
    sp.scale.set(1.2, 1.2, 1); sp.visible = false; scene.add(sp); return sp;
  });
  const setLbl = (i, txt) => {
    const sp = LBL[i]; if (!sp) return sp;
    const c = sp.material.map.image, g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128); g.font = 'bold 84px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = '#2a1d3c'; g.strokeText(txt, 64, 70); g.fillStyle = '#ffd23f'; g.fillText(txt, 64, 70);
    sp.material.map.needsUpdate = true; return sp;
  };

  let pickPts = [], pickLabels = [], activeStepKey = '';
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3(), _v = new THREE.Vector3();

  // Mục tiêu niệm phép (3 cây pha lê xám + Bà Mù Màu)
  let castItems = [];
  const castGeo = new THREE.OctahedronGeometry(0.89, 0); castGeo.scale(1, PHI * PHI, 1);
  const castMeshes = Array.from({ length: 3 }, () => {
    const m = new THREE.Mesh(castGeo, new THREE.MeshLambertMaterial({ color: '#8a8a8a', flatShading: true }));
    m.visible = false; scene.add(m); return m;
  });
  const bossGroup = (() => {
    const g = new THREE.Group(), grey = () => new THREE.MeshLambertMaterial({ color: '#9a9a9a', flatShading: true });
    const parts = [[new THREE.CylinderGeometry(0.34, 0.89, 1.6, 8), 0.8], [new THREE.SphereGeometry(0.42, 10, 8), 1.9], [new THREE.ConeGeometry(0.62, 1.0, 8), 2.6], [new THREE.TorusGeometry(0.13, 0.04, 6, 12), 1.95]];
    const ms = parts.map(([geo, y], i) => { const m = new THREE.Mesh(geo, grey()); m.position.y = y; if (i === 3) { m.position.z = 0.4; const m2 = m.clone(); m2.material = m.material; m.position.x = -0.16; m2.position.x = 0.16; g.add(m2); } g.add(m); return m; });
    g.visible = false; scene.add(g);
    return { group: g, colorize() { ms.forEach((m, i) => m.material.color.setHSL(i / 4, 0.8, 0.62)); ctx.sfx && ctx.sfx('win'); }, grey() { ms.forEach(m => m.material.color.set('#9a9a9a')); } };
  })();

  function clearCasts() {
    for (const c of castItems) {
      if (c.m && c.m !== bossGroup.group) c.m.visible = false;
      if (ctx.magic && c.T) ctx.magic.removeTarget(c.T);
    }
    castItems = [];
    bossGroup.group.visible = false;
  }

  function spread(at, n, r) {
    const out = [];
    for (let k = 0; out.length < n && k < 89; k++) {
      const a = k * GOLD_ANGLE, d = Math.max(2.5, r * Math.sqrt((k + 0.5) / Math.max(n, 3)));
      const x = at[0] + Math.cos(a) * d, z = at[1] + Math.sin(a) * d, h = gy(x, z);
      if (h < W + 0.2) continue;
      if (Math.abs(x) < 350 && Math.abs(z) < 350 && blocked(x, z, 1)) continue;
      if (out.some(p => Math.hypot(p[0] - x, p[2] - z) < 3.5)) continue;
      out.push([x, h, z]);
    }
    if (!out.length) out.push([at[0], gy(at[0], at[1]), at[1]]);
    return out;
  }

  function buildStepVisuals() {
    LBL.forEach(sp => { sp.visible = false; });
    pickPts = []; pickLabels = [];
    clearCasts();
    const q = activeQuest(), step = currentStep(q);
    if (!q || !step) { activeStepKey = ''; return; }
    activeStepKey = `${q.id}:${step.id}`;
    const st = stepState(q.id);
    if (step.kieu === 'collect') {
      const need = Math.min(MAXP, Math.max(1, step.so_luong || 1));
      const at = resolveStepTarget(q, step) || [...SPAWN];
      const sty = COLLECT_STYLE[step.muc_tieu] || { icon: '✨', col: '#ffd23f' };
      pickMat.color.set(sty.col);
      pickPts = spread(at, need, Math.min(21, step.ban_kinh_m || 13));
      if (sty.labels) pickLabels = sty.labels.slice(0, need).map((t, i) => setLbl(i, t));
      else pickLabels = pickPts.map((_, i) => setLbl(i, sty.icon));
      if (st.got.length > pickPts.length) st.got = [];
    } else if (step.kieu === 'cast') {
      const at = resolveStepTarget(q, step) || [...SPAWN];
      if (step.muc_tieu === 'rainbow:boss') {
        bossGroup.grey();
        bossGroup.group.position.set(at[0] + 2, gy(at[0] + 2, at[1]), at[1] - 2);
        bossGroup.group.visible = true;
        if (ctx.magic) {
          const T0 = ctx.magic.addTarget({
            spell: 'rainbow',
            pos: bossGroup.group.position.clone().setY(bossGroup.group.position.y + 1.6),
            reach: step.ban_kinh_m || 13,
            done: () => isDone(q.id),
            onCast: mApi => {
              bossGroup.colorize();
              mApi.burst(bossGroup.group.position.clone().setY(bossGroup.group.position.y + 2), new THREE.Vector3(0, 1, 0), '#ff6fae', 55, 5, 1);
              advanceStep(q, 1);
            },
          });
          castItems.push({ m: bossGroup.group, T: T0 });
        }
      } else {
        const need = Math.min(3, Math.max(1, step.so_luong || 3));
        const spots = spread(at, need, step.ban_kinh_m || 13);
        spots.forEach(([x, y, z], idx) => {
          const m = castMeshes[idx]; if (!m) return;
          const lit = idx < (st.prog || 0);
          if (lit) m.material.color.setHSL((idx / 3 + 0.02) % 1, 0.85, 0.6);
          else m.material.color.set('#8a8a8a');
          m.position.set(x, y + 1.6, z);
          m.visible = true;
          const item = { m, lit };
          if (ctx.magic) {
            item.T = ctx.magic.addTarget({
              spell: 'rainbow',
              pos: m.position,
              reach: step.ban_kinh_m || 13,
              done: () => item.lit,
              onCast: mApi => {
                item.lit = true;
                m.material.color.setHSL((idx / 3 + 0.02) % 1, 0.85, 0.6);
                mApi.burst(m.position.clone(), new THREE.Vector3(0, 1, 0), '#' + m.material.color.getHexString(), 34, 4, 1);
                ctx.sfx && ctx.sfx('ok');
                ctx.toast && ctx.toast(`🌈 Cây pha lê có màu trở lại! ${Math.min(need, (st.prog || 0) + 1)}/${need}`, 2500);
                advanceStep(q, 1);
              },
            });
          }
          castItems.push(item);
        });
      }
    }
  }

  // ---------- Cutscene kích hoạt theo vùng ----------
  const bars = document.createElement('div'); bars.id = 'nvBars'; document.body.appendChild(bars);
  let cut = null, cutEl = null;
  function playCutscene(regionId, custom = null) {
    if (cut || document.body.classList.contains('st-cut') || ctx.mgActive || document.body.classList.contains('rs-modal')) return Promise.resolve(false);
    const info = custom || REGION_CUTSCENES[regionId];
    if (!info) return Promise.resolve(false);
    const center = zoneCenter(regionId) || [player.pos.x, player.pos.z];
    const lines = info.lines || [['coach-ru', info.sub || info.title]];
    let idx = 0;
    const wasFrozen = !!(player && player.frozen);
    document.body.classList.add('st-cut', 'nv-cut');
    bars.classList.add('on');
    ctx.freeCam = true;
    if (player) player.frozen = true;
    const p = player.pos;
    cut = { t: 0, T: Math.max(6.8, lines.length * 4.2), target: center, p0: new THREE.Vector3(p.x, p.y, p.z) };
    if (!S.cutscenes.includes(regionId)) { S.cutscenes.push(regionId); saveState(); }

    return new Promise(res => {
      const end = () => {
        if (cutEl) { cutEl.remove(); cutEl = null; }
        removeEventListener('keydown', onKey, true);
        document.body.classList.remove('st-cut', 'nv-cut');
        bars.classList.remove('on');
        ctx.freeCam = false;
        if (player) player.frozen = wasFrozen;
        cut = null;
        res(true);
      };
      const show = () => {
        if (idx >= lines.length) return end();
        const [npcId, txt] = lines[idx];
        const npcInfo = npcMap.get(npcId);
        const name = npcInfo ? npcInfo.ten : 'Người dẫn đường';
        if (!cutEl) { cutEl = document.createElement('div'); cutEl.id = 'nvCutBox'; document.body.appendChild(cutEl); }
        cutEl.innerHTML = `<div class="tag">🎬 ${esc(info.title)} · <small>${esc(info.sub || '')}</small></div>
          <div class="who"><b>${esc(name)}</b></div>
          <p>${esc(txt)}</p>
          <div class="row"><small>${idx + 1}/${lines.length}</small><button data-skip>Bỏ qua ⏭</button><button class="pri" data-next>${idx + 1 < lines.length ? 'Tiếp ▶' : 'Khám phá ✓'}</button></div>`;
        cutEl.onclick = e => {
          if (e.target.closest('[data-skip]')) return end();
          idx++; show();
        };
      };
      const onKey = e => {
        if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); end(); }
        else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); e.stopImmediatePropagation(); idx++; show(); }
      };
      addEventListener('keydown', onKey, true);
      show();
    });
  }

  function stepCutsceneCam(dt) {
    if (!cut) return;
    cut.t += dt;
    const k = Math.min(1, cut.t / cut.T), e = k * k * (3 - 2 * k), p = cut.p0;
    const [tx, tz] = cut.target;
    const a = Math.atan2(tx - p.x, tz - p.z) + Math.PI + e * Math.PI / (PHI * PHI);
    const camPos = new THREE.Vector3(p.x + Math.sin(a) * 16, p.y + 13 + Math.sin(e * Math.PI) * 5, p.z + Math.cos(a) * 16);
    camera.position.lerp(camPos, Math.min(1, dt * 3));
    camera.lookAt(p.x + (tx - p.x) * 0.382, p.y + 1.6, p.z + (tz - p.z) * 0.382);
  }

  // ---------- Giao diện: CSS φ + HUD gọn + Bảng nhiệm vụ + Minimap ----------
  const css = document.createElement('style');
  css.textContent = `
#nvBars::before,#nvBars::after{content:'';position:fixed;left:0;right:0;height:8vh;background:#000;z-index:39;transition:transform .424s ease;pointer-events:none}
#nvBars::before{top:0;transform:translateY(-100%)}#nvBars::after{bottom:0;transform:translateY(100%)}
#nvBars.on::before,#nvBars.on::after{transform:none}
body.nv-cut .btns,body.nv-cut .topbtns,body.nv-cut #joy,body.nv-cut .vbtns,body.nv-cut #bAct,body.nv-cut #bCam{display:none!important}
#nvCutBox{position:fixed;left:50%;bottom:calc(8vh + 16px);transform:translateX(-50%);z-index:42;box-sizing:border-box;width:min(610px,calc(100vw - 26px));background:#fffaf0f5;color:#2e2418;border:2px solid #f0a23a;border-radius:16px;padding:16px;font:16px/1.618 system-ui;box-shadow:0 10px 34px #0007}
#nvCutBox .tag{font-size:12px;font-weight:800;color:#8a5610;text-transform:uppercase;letter-spacing:.04em}#nvCutBox .tag small{text-transform:none;opacity:.8}
#nvCutBox .who{font-size:16px;margin-top:4px;color:#1a140d}#nvCutBox p{margin:6px 0 10px;font-weight:600}
#nvCutBox .row{display:flex;gap:10px;align-items:center}#nvCutBox .row small{flex:1;opacity:.65;font-size:12px}
#nvCutBox button{min-height:44px;min-width:44px;padding:0 16px;border:0;border-radius:21px;font:800 14px system-ui;cursor:pointer;background:#e8dcc6;color:#3a2a1a}
#nvCutBox button.pri{background:#f0a23a;color:#2a1a0a}
#nvHud{background:#1b142ce6;color:#fff;border:1.5px solid #ffd23f99;border-radius:16px;padding:10px;font:13px/1.45 system-ui;box-sizing:border-box}
#hudPanel>#nvHud{position:static!important;width:auto!important;top:auto!important}
#nvHud .hd{display:flex;align-items:center;gap:6px;font-weight:800;margin-bottom:4px}#nvHud .hd span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#nvHud .badge{padding:2px 6px;border-radius:8px;font-size:11px;font-weight:800}
#nvHud .step{color:#ffe9a8;font-weight:700;margin:4px 0}#nvHud .meta{font-size:12px;opacity:.85;display:flex;justify-content:space-between;gap:6px}
#nvHud .bar{height:6px;border-radius:3px;background:#ffffff26;margin:6px 0;overflow:hidden}#nvHud .bar u{display:block;height:100%;background:linear-gradient(90deg,#ffd23f,#4cd964);transition:width .262s}
#nvHud .acts{display:flex;gap:6px;margin-top:6px}#nvHud .acts button{flex:1;min-height:36px;border:0;border-radius:10px;background:#ffffff1a;color:#fff;font:700 12px system-ui;cursor:pointer}
#nvHud .acts button.pri{background:#f0a23a;color:#2a1a0a}
#nvMinimap{position:fixed;left:max(8px,env(safe-area-inset-left));top:calc(max(8px,env(safe-area-inset-top)) + 78px);z-index:25;width:89px;height:89px;border-radius:50%;border:2px solid #ffd23faa;background:#101a2ed9;box-shadow:0 4px 16px #0006;cursor:pointer;overflow:hidden;padding:0;-webkit-tap-highlight-color:transparent;transition:left .262s ease,opacity .262s ease}
#nvMinimap canvas{width:100%;height:100%;display:block}
#nvMinimap .cap{position:absolute;left:50%;bottom:3px;transform:translateX(-50%);font:800 10px/1 system-ui;color:#ffe9a8;text-shadow:0 1px 2px #000;pointer-events:none;white-space:nowrap}
@media(max-width:600px),(max-height:500px){#nvMinimap{width:68px;height:68px}}
body.hudOpen #nvMinimap{left:min(calc(100vw - 98px),252px)}
body.rs-modal #nvMinimap,body.mg-on #nvMinimap,body.st-cut #nvMinimap{display:none!important}
#nvModal{position:fixed;inset:0;z-index:42;display:flex;align-items:center;justify-content:center;background:#0a1020b8;padding:10px;font:14px/1.5 system-ui}
#nvModal[hidden]{display:none}
#nvModal .box{box-sizing:border-box;width:min(820px,calc(100vw - 16px));max-height:calc(100dvh - 20px);display:flex;flex-direction:column;background:#fff8ec;color:#2e2418;border:3px solid #a8784a;border-radius:21px;box-shadow:0 16px 42px #0008;overflow:hidden}
#nvModal header{flex:none;display:flex;align-items:center;gap:10px;padding:10px 16px;background:#f3e3c3;border-bottom:2px solid #e2cfa6}
#nvModal header h3{margin:0;font-size:18px;flex:1}#nvModal .x{width:44px;height:44px;border-radius:50%;border:0;background:#e8dcc6;font:800 18px system-ui;cursor:pointer}
#nvModal nav{flex:none;display:flex;gap:6px;padding:8px 16px;border-bottom:2px solid #e2cfa6;overflow-x:auto;scrollbar-width:none}
#nvModal nav::-webkit-scrollbar{display:none}
#nvModal nav button{flex:none;min-height:44px;padding:0 14px;border:0;border-radius:13px;background:#f3e6cc;color:#5a4630;font:800 13px system-ui;cursor:pointer;white-space:nowrap}
#nvModal nav button.on{background:#f0a23a;color:#2a1a0a}
#nvModal .body{flex:1;display:grid;grid-template-columns:1.618fr 1fr;gap:16px;padding:16px;overflow:hidden;min-height:0}
@media(max-width:700px){#nvModal .body{display:flex;flex-direction:column;overflow-y:auto}#nvModal .list{flex:none;max-height:34vh;overflow-y:auto}#nvModal .det{flex:none;overflow:visible}}
#nvModal .list{overflow-y:auto;padding-right:4px;display:flex;flex-direction:column;gap:10px}
#nvModal .det{overflow-y:auto;background:#f6ead2;border-radius:16px;padding:16px;border:1.5px solid #e2cfa6}
#nvModal .card{padding:10px 12px;border-radius:13px;background:#fff;border:2px solid #eadbbd;cursor:pointer;text-align:left}
#nvModal .card.on{border-color:#f0a23a;background:#fff4dc}#nvModal .card.done{opacity:.72;background:#eef8f1}#nvModal .card.lock{opacity:.55}
#nvModal .card .top{display:flex;align-items:center;gap:6px;font-weight:800;font-size:14px}#nvModal .card .top span{flex:1}
#nvModal .card small{display:block;font-size:12px;color:#6e5b43;margin-top:2px}
#nvModal .pri{min-height:44px;padding:0 16px;border:0;border-radius:21px;background:#f0a23a;color:#2a1a0a;font:800 14px system-ui;cursor:pointer;width:100%;margin-top:10px}
#nvModal .pri:disabled{background:#e2cfa6;color:#8a7a62;cursor:not-allowed}
#nvModal .steps{padding-left:18px;margin:8px 0}#nvModal .steps li{margin:4px 0}#nvModal .steps li.ok{color:#2e8b57;text-decoration:line-through}#nvModal .steps li.cur{font-weight:800;color:#8a4f08}
#nvModal .tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
#nvModal .titem{background:#fff;border-radius:13px;padding:10px;text-align:center;border:2px solid #eadbbd}#nvModal .titem.got{border-color:#4cd964;background:#eefaf0}
#nvModal .titem i{display:block;font-style:normal;font-size:28px}`;
  document.head.appendChild(css);

  // HUD widget inside #hudPanel
  const hudEl = document.createElement('div');
  hudEl.id = 'nvHud';
  document.body.appendChild(hudEl);

  // Corner Minimap
  const miniBtn = document.createElement('button');
  miniBtn.id = 'nvMinimap';
  miniBtn.setAttribute('aria-label', 'Bản đồ nhỏ — bấm để mở bản đồ lớn');
  miniBtn.title = 'Bản đồ thu nhỏ · bấm để mở bản đồ lớn (M)';
  miniBtn.innerHTML = '<canvas width="160" height="160"></canvas><span class="cap">🗺️ M</span>';
  document.body.appendChild(miniBtn);
  const miniCv = miniBtn.querySelector('canvas'), miniG = miniCv.getContext('2d');
  miniBtn.onclick = () => ctx.worldMap && ctx.worldMap.toggle(true);

  // Modal Bảng Nhiệm Vụ
  const modalEl = document.createElement('div');
  modalEl.id = 'nvModal';
  modalEl.hidden = true;
  document.body.appendChild(modalEl);
  let modalOpen = false, modalTab = 'chinh', selectedQid = null;

  function openModal(tab) {
    if (tab) modalTab = tab;
    modalOpen = true;
    modalEl.hidden = false;
    document.body.classList.add('rs-modal');
    if (player) player.frozen = true;
    if (!selectedQid) selectedQid = S.activeId;
    renderModal();
  }
  function closeModal() {
    if (!modalOpen) return;
    modalOpen = false;
    modalEl.hidden = true;
    document.body.classList.remove('rs-modal');
    if (player) player.frozen = false;
  }

  let lastHudHtml = '';
  function renderHud() {
    const q = activeQuest();
    const doneAll = DATA.nhiem_vu.filter(x => isDone(x.id)).length;
    let html = '';
    if (!q) {
      html = `<div class="hd"><span>🏆 Đã hoàn thành nhiệm vụ!</span><span class="badge" style="background:#134224;color:#6ee787">${doneAll}/${DATA.nhiem_vu.length}</span></div>
        <div class="meta"><span>Chương ${S.chuong}/5</span><span>Tâm khối: ${S.suuTam.length}/6</span></div>
        <div class="acts"><button class="pri" data-open="chinh">📜 Bảng nhiệm vụ</button></div>`;
    } else {
      const st = stepState(q.id), step = currentStep(q), m = LOAI_META[q.loai] || LOAI_META.chinh;
      const rw = calcReward(q);
      const tgt = resolveStepTarget(q, step), p = player.pos, d = tgt ? Math.round(Math.hypot(tgt[0] - p.x, tgt[1] - p.z)) : 0;
      const pct = Math.round(((st.idx + (step ? Math.min(1, (st.prog || 0) / Math.max(1, step.so_luong || 1)) : 0)) / Math.max(1, q.buoc.length)) * 100);
      html = `<div class="hd"><span title="${esc(q.tieu_de)}">${m.icon} ${esc(q.tieu_de)}</span><span class="badge" style="background:${m.bg};color:${m.color}">${m.label}</span></div>
        <div class="step">▸ ${esc(step ? step.mota : '')} (${st.prog || 0}/${step ? step.so_luong || 1 : 1})</div>
        <div class="bar"><u style="width:${pct}%"></u></div>
        <div class="meta"><span>📍 Khu ${esc(q.khu)}${d > 4 ? ` · ${d} m` : ''}</span><span>+${rw.xp} XP · +${rw.tien} 🪙</span></div>
        <div class="acts"><button class="pri" data-open="${q.loai}">📜 Tất cả (${doneAll}/${DATA.nhiem_vu.length})</button><button data-cut="${esc(q.khu)}">🎬</button></div>`;
    }
    if (html === lastHudHtml) return;
    lastHudHtml = html;
    hudEl.innerHTML = html;
    hudEl.querySelector('[data-open]')?.addEventListener('click', e => openModal(e.currentTarget.dataset.open));
    hudEl.querySelector('[data-cut]')?.addEventListener('click', e => playCutscene(e.currentTarget.dataset.cut.split(',')[0].trim()));
  }

  function renderModal() {
    if (!modalOpen) return;
    const counts = {
      chinh: DATA.nhiem_vu.filter(x => x.loai === 'chinh'),
      phu: DATA.nhiem_vu.filter(x => x.loai === 'phu'),
      'hang-ngay': DATA.nhiem_vu.filter(x => x.loai === 'hang-ngay'),
    };
    const tabs = [
      ['chinh', `⭐ Chính (${counts.chinh.filter(x => isDone(x.id)).length}/${counts.chinh.length})`],
      ['phu', `📌 Phụ (${counts.phu.filter(x => isDone(x.id)).length}/${counts.phu.length})`],
      ['hang-ngay', `📅 Hằng ngày (${counts['hang-ngay'].filter(x => isDone(x.id)).length}/${counts['hang-ngay'].length})`],
      ['suutam', `🌈 Tâm Khối (${S.suuTam.length}/6)`],
    ];
    let bodyHtml = '';
    if (modalTab === 'suutam') {
      const items = (DATA.suu_tam || []);
      const pois = (DATA.diem_kham_pha || []);
      bodyHtml = `<div style="padding:16px;overflow-y:auto">
        <h4 style="margin:0 0 10px">🌈 Bộ sưu tập Tâm Khối & Hậu truyện</h4>
        <div class="tgrid">${items.map(it => {
          const got = S.suuTam.includes(it.id);
          return `<div class="titem ${got ? 'got' : ''}"><i>${got ? it.icon : '🔒'}</i><b>${esc(it.ten)}</b><small>Chương ${it.chuong}</small></div>`;
        }).join('')}</div>
        <h4 style="margin:16px 0 10px">📍 Điểm khám phá (${S.discovered.length}/${pois.length})</h4>
        <div class="tgrid">${pois.map(p => {
          const ok = S.discovered.includes(p.id);
          return `<div class="titem ${ok ? 'got' : ''}"><i>${p.icon || '📍'}</i><b>${esc(p.ten)}</b><small>Khu ${esc(p.khu)} · Ch.${p.chuong}</small></div>`;
        }).join('')}</div>
      </div>`;
    } else {
      const list = counts[modalTab] || [];
      if (!selectedQid || !list.some(x => x.id === selectedQid)) selectedQid = (list.find(x => x.id === S.activeId) || list[0] || {}).id;
      const sel = byId.get(selectedQid) || list[0];
      const listHtml = list.map(q => {
        const done = isDone(q.id), unl = isUnlocked(q), act = q.id === S.activeId;
        const m = LOAI_META[q.loai] || LOAI_META.chinh;
        return `<button class="card ${act ? 'on' : ''} ${done ? 'done' : !unl ? 'lock' : ''}" data-qid="${esc(q.id)}">
          <div class="top">${done ? '✅' : !unl ? '🔒' : m.icon}<span>${esc(q.tieu_de)}</span>${act ? '<small>Đang theo dõi</small>' : ''}</div>
          <small>Ch.${q.chuong || 'Ngày'} · Khu ${esc(q.khu)} · +${calcReward(q).xp} XP · +${calcReward(q).tien} 🪙</small>
        </button>`;
      }).join('');
      let detHtml = '<p>Chọn một nhiệm vụ để xem chi tiết.</p>';
      if (sel) {
        const done = isDone(sel.id), unl = isUnlocked(sel), st = stepState(sel.id), rw = calcReward(sel);
        const npcInfo = npcMap.get(sel.npc);
        detHtml = `<h4 style="margin:0 0 6px">${esc(sel.tieu_de)}</h4>
          <p style="margin:0 0 8px;font-size:13px">${esc(sel.mo_ta)}</p>
          <div style="font-size:12px;color:#6e5b43">👤 NPC: <b>${esc(npcInfo ? npcInfo.ten : sel.npc)}</b> · 📍 Khu <b>${esc(sel.khu)}</b> · Chương ${sel.chuong || 'Hằng ngày'}</div>
          <div style="font-size:12px;color:#6e5b43;margin-top:4px">🔓 Điều kiện: Chương ≥ ${sel.dieu_kien?.chuong_toi_thieu || 1}${(sel.dieu_kien?.truoc_do || []).length ? ` · Xong ${sel.dieu_kien.truoc_do.join(', ')}` : ''}</div>
          <ol class="steps">${sel.buoc.map((b, i) => {
            const cls = done || i < st.idx ? 'ok' : i === st.idx ? 'cur' : '';
            const cnt = i === st.idx && !done ? ` (${st.prog || 0}/${b.so_luong || 1})` : '';
            return `<li class="${cls}">${esc(b.mota)}${cnt}</li>`;
          }).join('')}</ol>
          <div style="font-size:13px;font-weight:800;color:#8a4f08">🎁 Thưởng: +${rw.xp} XP · +${rw.tien} 🪙${rw.do.length ? ` · ${rw.do.join(', ')}` : ''}</div>
          <button class="pri" data-track="${esc(sel.id)}" ${done || !unl ? 'disabled' : ''}>${done ? '✅ Đã hoàn thành' : !unl ? '🔒 Chưa mở khoá' : sel.id === S.activeId ? '📍 Đang theo dõi' : '📍 Theo dõi nhiệm vụ này'}</button>
          <button class="pri" style="background:#e8dcc6;margin-top:6px" data-cutscene="${esc(sel.khu.split(',')[0].trim())}">🎬 Xem cutscene khu ${esc(sel.khu.split(',')[0].trim())}</button>`;
      }
      bodyHtml = `<div class="body"><div class="list">${listHtml}</div><div class="det">${detHtml}</div></div>`;
    }
    const chInfo = chMap.get(S.chuong);
    modalEl.innerHTML = `<div class="box">
      <header><span>📜</span><h3>Hệ Nhiệm Vụ · Chương ${S.chuong}/5${chInfo ? ` (${esc(chInfo.ten)})` : ''} <small style="font-weight:600;opacity:.7">· ${sourceKind === 'json' ? 'nhiem-vu.json' : 'Mẫu 5 NV'}</small></h3><button class="x" aria-label="Đóng">✕</button></header>
      <nav>${tabs.map(([k, lbl]) => `<button data-tab="${k}" class="${modalTab === k ? 'on' : ''}">${lbl}</button>`).join('')}</nav>
      ${bodyHtml}
    </div>`;
    modalEl.onclick = e => {
      if (e.target === modalEl || e.target.closest('.x')) return closeModal();
      const tb = e.target.closest('[data-tab]'); if (tb) { modalTab = tb.dataset.tab; renderModal(); return; }
      const cd = e.target.closest('[data-qid]'); if (cd) { selectedQid = cd.dataset.qid; renderModal(); return; }
      const tr = e.target.closest('[data-track]'); if (tr && !tr.disabled) {
        S.activeId = tr.dataset.track; saveState(); buildStepVisuals(); renderHud(); renderModal();
        ctx.toast && ctx.toast(`📍 Đang theo dõi: <b>${esc(activeQuest()?.tieu_de || '')}</b>`, 3500);
        return;
      }
      const cs = e.target.closest('[data-cutscene]'); if (cs) { closeModal(); playCutscene(cs.dataset.cutscene); }
    };
  }

  // ---------- Vẽ Minimap góc phải ----------
  let miniT = 0;
  const MINI_DASH = [4, 4];
  function drawMinimap() {
    const g = miniG, Wc = 160, Hc = 160, cx = Wc / 2, cy = Hc / 2, SPAN = 180;
    const p = player.pos, scale = (Wc / 2) / SPAN;
    g.clearRect(0, 0, Wc, Hc);
    g.fillStyle = '#256c8a';
    g.fillRect(0, 0, Wc, Hc);
    // Đảo chính (bán kính 305 m)
    g.beginPath();
    g.arc(cx + (0 - p.x) * scale, cy + (0 - p.z) * scale, 305 * scale, 0, Math.PI * 2);
    g.fillStyle = '#6db35b';
    g.fill();
    // Vùng chính + vùng ngoài khơi
    for (const z of ZONE_RECTS) {
      const r = z.r; if (!r) continue;
      const rx = cx + (r[0] - p.x) * scale, rz = cy + (r[1] - p.z) * scale, rw = (r[2] - r[0]) * scale, rh = (r[3] - r[1]) * scale;
      g.fillStyle = z.sea ? '#3d8ea8' : '#e6d4a2';
      g.fillRect(rx, rz, rw, rh);
    }
    for (const rg of REGIONS) {
      g.beginPath();
      g.arc(cx + (rg.c[0] - p.x) * scale, cy + (rg.c[1] - p.z) * scale, rg.R * scale, 0, Math.PI * 2);
      g.fillStyle = rg.id === 'snow' ? '#e8f1f8' : '#85be6c';
      g.fill();
    }
    // Pin nhiệm vụ đang mở khoá (Chính/Phụ/Hằng ngày)
    const aq = activeQuest(), step = currentStep(aq), activeTgt = resolveStepTarget(aq, step);
    for (const q of DATA.nhiem_vu) {
      if (isDone(q.id) || !isUnlocked(q) || (aq && q.id === aq.id)) continue;
      const pt = zoneCenter(q.khu.split(',')[0].trim()); if (!pt) continue;
      const mx = cx + (pt[0] - p.x) * scale, my = cy + (pt[1] - p.z) * scale;
      if (Math.hypot(mx - cx, my - cy) > Wc / 2 - 8) continue;
      g.beginPath(); g.arc(mx, my, 3.5, 0, Math.PI * 2);
      g.fillStyle = LOAI_META[q.loai]?.color || '#fff'; g.fill();
    }
    // Đường dẫn & đích nhiệm vụ đang theo dõi
    if (activeTgt) {
      const dx = activeTgt[0] - p.x, dz = activeTgt[1] - p.z, dd = Math.hypot(dx, dz);
      const tx = cx + dx * scale, ty = cy + dz * scale;
      g.save();
      g.beginPath(); g.setLineDash(MINI_DASH); g.moveTo(cx, cy); g.lineTo(tx, ty);
      g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.stroke();
      g.restore();
      if (dd * scale <= Wc / 2 - 10) {
        g.beginPath(); g.arc(tx, ty, 6, 0, Math.PI * 2); g.fillStyle = '#ffd23f'; g.fill();
        g.lineWidth = 2; g.strokeStyle = '#2a1d3c'; g.stroke();
      } else {
        const ang = Math.atan2(dz, dx), R0 = Wc / 2 - 11;
        g.beginPath(); g.arc(cx + Math.cos(ang) * R0, cy + Math.sin(ang) * R0, 6, 0, Math.PI * 2);
        g.fillStyle = '#ff5a4e'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
      }
    }
    // Mũi tên người chơi
    g.save();
    g.translate(cx, cy);
    g.rotate(Math.PI - (player.rot || 0));
    g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 7); g.lineTo(0, 3); g.lineTo(-6, 7); g.closePath();
    g.fillStyle = '#ff5a3c'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
    g.restore();
  }

  // ---------- Kiểm tra điều kiện & sự kiện chơi ----------
  const hasEgg = id => !!(ctx.eggs && ctx.eggs.found && ctx.eggs.found[id]);
  const lsJson = (k, d = {}) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };
  const currentRegionId = () => {
    const p = player.pos;
    if (Math.hypot(p.x - LIGHTHOUSE.c[0], p.z - LIGHTHOUSE.c[1]) < 55) return 'lighthouse';
    const [au, av] = acadLocal(p.x, p.z);
    if (Math.hypot(p.x - ACADEMY.c[0], p.z - ACADEMY.c[1]) < 300 || Math.hypot(au - FOREST.u, av - FOREST.v) < FOREST.r + 16) return 'academy';
    if (ctx.destiny && destinyAt(p.x, p.z, 4)) return 'destiny';
    for (const rg of REGIONS) if (Math.hypot(p.x - rg.c[0], p.z - rg.c[1]) < rg.R + 10) return rg.id;
    for (const z of ZONE_RECTS) if (z.r && p.x >= z.r[0] && p.x <= z.r[2] && p.z >= z.r[1] && p.z <= z.r[3]) return z.id;
    return null;
  };

  function bookMatchesSince(pattern, t0) {
    const list = ctx.book ? ctx.book() : lsJson('island.book', []);
    if (!Array.isArray(list)) return 0;
    return list.filter(b => (b.t || 0) >= t0 && pattern.test(b.note || '')).length;
  }

  function evalCond(q, step) {
    const mt = step.muc_tieu || '', st = stepState(q.id), p = player.pos;
    if (mt === 'magic.hasWand') return !!(ctx.magic && ctx.magic.hasWand);
    if (mt === 'treasure_opened>=3') {
      const n = ctx.treasure ? ctx.treasure.opened || 0 : 0;
      st.prog = Math.min(step.so_luong || 3, n);
      return n >= 3;
    }
    if (mt === 'sealife_found>=5') {
      const n = ctx.sealife && ctx.sealife.found ? Object.keys(ctx.sealife.found).length : 0;
      st.prog = Math.min(step.so_luong || 5, n);
      return n >= 5;
    }
    if (mt === 'wildlife_safari>=5') {
      const n = Object.keys(lsJson('island.dex')).length;
      st.prog = Math.min(step.so_luong || 5, n);
      return n >= 5;
    }
    if (mt === 'bio_scan') {
      const landN = Object.keys(lsJson('island.dex')).length;
      const seaN = ctx.sealife && ctx.sealife.found ? Object.keys(ctx.sealife.found).length : Object.keys(lsJson('island.sealife')).length;
      const n = landN + seaN;
      st.prog = Math.min(step.so_luong || 2, n);
      return n >= (step.so_luong || 2);
    }
    if (mt.startsWith('egg_found:')) return hasEgg(mt.slice(10));
    if (mt === 'fly_over_valley') return (!!(ctx.aircraft && ctx.aircraft.flying) || !!(player.vehicle && player.vehicle.fly)) && Math.hypot(p.x - VALLEY[0], p.z - VALLEY[1]) < 89;
    if (mt === 'destiny_wish') return !!lsJson('island.destiny').wish;
    if (mt === 'dragon_egg_hatch') return (lsJson('academy.dragons').babies || []).length > 0;
    if (mt === 'shop_till') {
      const need = step.so_luong || 2;
      const cnt = bookMatchesSince(/Tính tiền đúng/i, st.t0 || 0);
      st.prog = Math.min(need, cnt);
      return cnt >= need;
    }
    if (mt.startsWith('buy:')) {
      const item = mt.slice(4), prof = ctx.account && ctx.account.profile;
      return !!(prof && ((prof.own || []).includes(item) || (prof.bag && (prof.bag[item] | 0) > 0)))
        || !!(ctx.wear && ((ctx.wear.own && ctx.wear.own(item)) || (ctx.wear.count && ctx.wear.count(item) > 0)));
    }
    if (mt.startsWith('ride:')) return !!(player.vehicle);
    if (mt === 'lighthouse_or_future') { const r = currentRegionId(); return r === 'lighthouse' || r === 'future'; }
    if (mt === 'lighthouse_task:ship,morse') {
      const done = lsJson('lighthouse.v1').done || {};
      const cnt = (done.ship ? 1 : 0) + (done.morse ? 1 : 0);
      const need = step.so_luong || 2;
      st.prog = Math.min(need, cnt);
      return cnt >= need;
    }
    if (mt === 'train_order') return !!(ctx.train && ctx.train.ride && ctx.train.ride.state && ctx.train.ride.state.aboard);
    if (mt === 'zen_meditate') {
      const zenNow = +(localStorage.getItem('island.zenQuote') || 0);
      const brNow = lsJson('island.destiny').breath || 0;
      return zenNow > (st.zen0 || 0) || brNow > (st.breath0 || 0);
    }
    if (mt === 'read_or_zen') {
      const zenNow = +(localStorage.getItem('island.zenQuote') || 0);
      const brNow = lsJson('island.destiny').breath || 0;
      return zenNow > (st.zen0 || 0) || brNow > (st.breath0 || 0) || bookMatchesSince(/Đọc thử sách/i, st.t0 || 0) > 0;
    }
    return false;
  }

  // Móc câu trả lời, nguyên liệu rừng & niệm phép
  let inQuestQuiz = false;
  addEventListener('learn:answer', e => {
    if (inQuestQuiz || !e.detail || !e.detail.ok) return;
    const q = activeQuest(), step = currentStep(q);
    if (!q || !step || step.kieu !== 'quiz') return;
    const mt = step.muc_tieu || '';
    if (mt === 'shop_till' || mt === 'temple:den-tri-thuc' || /_spots$/.test(mt)) return;
    const tgt = resolveStepTarget(q, step);
    const d = tgt ? Math.hypot(player.pos.x - tgt[0], player.pos.z - tgt[1]) : Infinity;
    if (d > Math.max(8, step.ban_kinh_m || 8)) return;
    if (mt !== 'daily_quiz' && mt !== 'spaced_review') {
      const subs = SUBJECT_MAP[mt];
      if (subs && e.detail.item && e.detail.item.s && !subs.includes(e.detail.item.s)) return;
    }
    advanceStep(q, 1);
  });
  addEventListener('academy:ingredient', () => {
    const q = activeQuest(), step = currentStep(q);
    if (q && step && step.kieu === 'collect' && step.muc_tieu === 'academy.ingredients') advanceStep(q, 1);
  });

  const matchMiniGame = (want, active) => {
    if (!active) return false;
    if (want === 'any_mg' || want === active) return true;
    if (want === 'kart') return active === 'kart' || active === 'basketball' || active === 'olympics';
    if (want === 'go') return active === 'go' || active === 'caro' || active === 'chess';
    if (want === 'fishing') return active === 'fishing' || active === 'fishing-boat';
    return false;
  };

  // ---------- Vòng lặp cập nhật ----------
  let t = 0, slowT = 0, condT = 0, prevZone = null, prevMg = null, prevBroom = false, lastHudCheck = 0, picksCleared = false;

  function update(dt) {
    t += dt;
    stepCutsceneCam(dt);

    // Kiểm tra đổi ngày cho nhiệm vụ hằng ngày
    if ((slowT -= dt) <= 0) {
      slowT = 0.5;
      if (S.dailyDate !== todayStr()) resetDaily(true);

      // Phát hiện vùng để kích hoạt cutscene tự động (khi không kẹt modal/opening/mg)
      const rid = currentRegionId();
      if (rid && rid !== prevZone) {
        prevZone = rid;
        // Đánh dấu điểm khám phá (diem_kham_pha)
        for (const poi of (DATA.diem_kham_pha || [])) {
          if (poi.khu === rid && !S.discovered.includes(poi.id)) {
            S.discovered.push(poi.id);
            saveState();
            ctx.toast && ctx.toast(`${poi.icon || '📍'} Khám phá mới: <b>${esc(poi.ten)}</b>`, 4000);
          }
        }
      }
      if (rid && !S.cutscenes.includes(rid) && unlockedZones().has(rid) && REGION_CUTSCENES[rid]
        && !(ctx.loading && ctx.loading.veil)
        && !(ctx.intro && ctx.intro.open) && !(ctx.opening && ctx.opening.active)
        && !ctx.mgActive && !modalOpen && !document.body.classList.contains('rs-modal')) {
        playCutscene(rid);
      }
      if (!rid) prevZone = null;

      // Mini game đang chạy / vừa kết thúc
      if (ctx.mgActive && ctx.mgActive !== prevMg) {
        prevMg = ctx.mgActive;
        const q = activeQuest(), step = currentStep(q);
        if (q && step && step.kieu === 'minigame' && matchMiniGame(step.muc_tieu, ctx.mgActive)) {
          advanceStep(q, 1);
        }
      } else if (!ctx.mgActive) prevMg = null;

      // Sân bay chổi (ch5-p4)
      const broomRun = !!(ctx.broomPitch && ctx.broomPitch.running);
      if (prevBroom && !broomRun) {
        const q = activeQuest(), step = currentStep(q);
        if (q && step && step.kieu === 'minigame' && (step.muc_tieu === 'broom_rings' || step.muc_tieu === 'any_mg')) {
          advanceStep(q, step.so_luong || 1);
        }
      }
      prevBroom = broomRun;
    }

    // Gắn #nvHud vào #hudPanel (của hud-bar.js) nếu có và đồng bộ ctx.storyNav cho viên HUD trên cùng
    const panel = document.getElementById('hudPanel');
    if (panel && hudEl.parentNode !== panel) panel.prepend(hudEl);
    ctx.storyNav = api.getNav();

    // Minimap
    if ((miniT -= dt) <= 0) { miniT = 0.1; drawMinimap(); }

    const q = activeQuest(), step = currentStep(q), p = player.pos;
    if (q && step && !cut && !modalOpen) {
      if (activeStepKey !== `${q.id}:${step.id}`) buildStepVisuals();
      const tgt = resolveStepTarget(q, step);

      // Điều hướng 3D + HUD pill
      if (tgt && !player.frozen && !ctx.mgActive) {
        const dx = tgt[0] - p.x, dz = tgt[1] - p.z, d = Math.hypot(dx, dz), ux = dx / (d || 1), uz = dz / (d || 1);
        const show = d > 4;
        arrow.visible = dots.visible = show;
        if (show) {
          arrow.position.set(p.x + ux * 1.6, p.y + 0.35 + Math.sin(t * PHI * 2) * 0.08, p.z + uz * 1.6);
          arrow.rotation.y = Math.atan2(ux, uz);
          const n = Math.min(DOTS, Math.floor((d - 3) / 2.6)), ph = (t * 1.618) % 1;
          for (let i = 0; i < DOTS; i++) {
            if (i >= n) { m4.makeScale(0, 0, 0); dots.setMatrixAt(i, m4); continue; }
            const k = 3 + (i + ph) * 2.6, x = p.x + ux * k, z = p.z + uz * k, y = Math.max(gy(x, z), W) + 0.3;
            const sc = 1 - i / DOTS * 0.618;
            m4.compose(p4.set(x, y, z), q4, s4.set(sc, sc, sc)); dots.setMatrixAt(i, m4);
          }
          dots.instanceMatrix.needsUpdate = true;
        }
        beam.visible = d > 8;
        if (beam.visible) { beam.position.set(tgt[0], gy(tgt[0], tgt[1]), tgt[1]); beam.scale.y = Math.min(1, Math.max(0.1, (d - 13) / 42)); }
      } else arrow.visible = dots.visible = beam.visible = false;

      // Vật nhặt 3D cho bước collect
      const st = stepState(q.id), got = st.got || [];
      if (step.kieu === 'collect') {
        picksCleared = false;
        for (let i = 0; i < MAXP; i++) {
          const live = i < pickPts.length && !got.includes(i);
          if (pickLabels[i]) pickLabels[i].visible = !!live;
          if (!live) { m4.makeScale(0, 0, 0); picks.setMatrixAt(i, m4); pbeams.setMatrixAt(i, m4); continue; }
          const [x, y, z] = pickPts[i], yy = y + 1 + Math.sin(t * 2 + i) * 0.13;
          m4.compose(p4.set(x, yy, z), q4.setFromAxisAngle(_v.set(0, 1, 0), t * 2 * Math.PI / PHI + i), s4.set(1, 1, 1)); picks.setMatrixAt(i, m4);
          m4.compose(p4.set(x, y, z), q4.identity(), s4); pbeams.setMatrixAt(i, m4);
          if (pickLabels[i]) pickLabels[i].position.set(x, yy + 1.1, z);
          if (Math.hypot(p.x - x, p.z - z) < (ctx.sightR ? ctx.sightR(2.2) : 2.2) && Math.abs(p.y - y) < 3.5) {
            got.push(i); st.got = got;
            ctx.sfx && ctx.sfx('ok');
            const sty = COLLECT_STYLE[step.muc_tieu] || { icon: '✨' };
            ctx.toast && ctx.toast(`${sty.icon} Đã nhặt (${got.length}/${step.so_luong || pickPts.length})`, 2200);
            advanceStep(q, 1);
            break;
          }
        }
        picks.instanceMatrix.needsUpdate = pbeams.instanceMatrix.needsUpdate = true;
      } else if (!picksCleared) {
        picksCleared = true;
        for (let i = 0; i < MAXP; i++) { m4.makeScale(0, 0, 0); picks.setMatrixAt(i, m4); pbeams.setMatrixAt(i, m4); if (pickLabels[i]) pickLabels[i].visible = false; }
        picks.instanceMatrix.needsUpdate = pbeams.instanceMatrix.needsUpdate = true;
      }

      // Xử lý theo kiểu bước
      const dTgt = tgt ? Math.hypot(p.x - tgt[0], p.z - tgt[1]) : 999;
      if (step.kieu === 'goto') {
        if (step.muc_tieu === 'daily_zones' || step.muc_tieu === 'waymark_bike') {
          const r = currentRegionId();
          const pool = zonePool(q, step);
          if (r && pool.includes(r) && !st.zones.includes(r)) { st.zones.push(r); advanceStep(q, 1); }
        } else if (dTgt < (step.ban_kinh_m || 13) || (currentRegionId() === step.muc_tieu)) {
          advanceStep(q, 1);
        }
      } else if (step.kieu === 'talk' || step.kieu === 'deliver') {
        const npcInfo = npcMap.get(step.muc_tieu);
        const label = step.kieu === 'deliver' ? `📦 Giao cho ${npcInfo ? npcInfo.ten : step.muc_tieu}` : `💬 Nói chuyện: ${npcInfo ? npcInfo.ten : step.muc_tieu}`;
        if (dTgt < Math.max(8, step.ban_kinh_m || 8)) {
          ctx.offer && ctx.offer(label, async () => {
            if (ctx.story && ctx.story.say) {
              const whoKey = step.muc_tieu === 'coach-ru' ? 'ru' : step.muc_tieu === 'cu-than' ? 'cu' : step.muc_tieu === 'ba-mu-mau' ? 'mu' : step.muc_tieu === 'co-thu' ? 'thu' : 'ru';
              await ctx.story.say([[whoKey, step.mota]], {});
            }
            advanceStep(q, 1);
          }, 10);
        }
      } else if (step.kieu === 'quiz') {
        if (step.muc_tieu === 'temple:den-tri-thuc' && lsJson('island.temples')['den-tri-thuc']) {
          advanceStep(q, step.so_luong || 1);
        } else if (/_spots$/.test(step.muc_tieu)) {
          const regKey = step.muc_tieu.replace('_spots', '');
          const seen = lsJson('rs.regions.seen');
          const n = [0, 1, 2].filter(i => seen[regKey + i]).length;
          const need = step.so_luong || 2;
          if (n > (st.prog || 0)) { st.prog = Math.min(need, n); if (st.prog >= need) advanceStep(q, need); }
        }
        if (step.muc_tieu === 'shop_till' && bookMatchesSince(/Tính tiền đúng/i, st.t0 || 0) >= (step.so_luong || 2)) {
          advanceStep(q, step.so_luong || 2);
        } else if (dTgt < Math.max(8, step.ban_kinh_m || 8)) {
          ctx.offer && ctx.offer(`📚 ${step.mota.slice(0, 34)}`, async () => {
            if (!ctx.learn || typeof ctx.learn.askSet !== 'function') {
              ctx.toast && ctx.toast('Bài học chưa sẵn sàng, hãy thử lại sau.');
              return;
            }
            const s = SUBJECT_MAP[step.muc_tieu] || ['toan', 'tv', 'kh', 'lsdl'];
            const n = step.so_luong || 2;
            const mNeed = step.mota && step.mota.match(/đạt(?:\s+ít\s+nhất)?\s+(\d+)/i);
            const need = step.can_dung ? Math.min(n, step.can_dung) : mNeed ? Math.max(1, Math.min(n, +mNeed[1])) : n;
            inQuestQuiz = true;
            try {
              const r = await ctx.learn.askSet({ s, n, need, title: q.tieu_de, ava: '📚' });
              if (!r.closed && r.ok) advanceStep(q, n);
            } finally { inQuestQuiz = false; }
          }, 10);
        }
      } else if (step.kieu === 'cond') {
        if ((condT -= dt) <= 0) {
          condT = 0.2;
          if (evalCond(q, step)) advanceStep(q, step.so_luong || 1);
        }
      }
    } else {
      arrow.visible = dots.visible = beam.visible = false;
      if (!picksCleared) {
        picksCleared = true;
        for (let i = 0; i < MAXP; i++) { m4.makeScale(0, 0, 0); picks.setMatrixAt(i, m4); pbeams.setMatrixAt(i, m4); if (LBL[i]) LBL[i].visible = false; }
        picks.instanceMatrix.needsUpdate = pbeams.instanceMatrix.needsUpdate = true;
      }
    }

    if ((lastHudCheck -= dt) <= 0) { lastHudCheck = 0.5; renderHud(); }
  }

  // Phím N để mở nhanh Bảng nhiệm vụ
  addEventListener('keydown', e => {
    if (e.repeat || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) return;
    if (e.code === 'KeyN' && !cut && !ctx.mgActive && !(ctx.opening && ctx.opening.active)) { e.preventDefault(); modalOpen ? closeModal() : openModal(); }
    else if (e.code === 'Escape' && modalOpen) { e.preventDefault(); e.stopImmediatePropagation(); closeModal(); }
  }, true);

  if (ctx.account && ctx.account.onChange) {
    ctx.account.onChange(() => {
      const k = ctx.account.name || '';
      if (k === lastAccKey) return;
      loadState(); ensureActiveQuest(); buildStepVisuals(); renderHud();
    });
  }

  loadState();
  applyData(SAMPLE_MISSIONS, 'sample');
  const ready = fetch(new URL('./nhiem-vu.json', import.meta.url), { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
    .then(j => { applyData(j, 'json'); return DATA; })
    .catch(() => DATA);

  const api = (ctx.missions = {
    ready,
    update,
    open: openModal,
    close: closeModal,
    state: () => S,
    data: () => DATA,
    source: () => sourceKind,
    isDone,
    isUnlocked,
    active: activeQuest,
    currentStep: () => currentStep(activeQuest()),
    target: () => { const q = activeQuest(); return resolveStepTarget(q, currentStep(q)); },
    zoneCenter,
    getNav: () => {
      const q = activeQuest(), step = currentStep(q);
      if (!q || !step) return null;
      const st = stepState(q.id), tgt = resolveStepTarget(q, step);
      return { text: `${LOAI_META[q.loai]?.icon || '📜'} ${step.mota} (${st.prog || 0}/${step.so_luong || 1})`, tgt };
    },
    track: id => { const q = byId.get(id); if (!q || !isUnlocked(q) || isDone(id)) return false; S.activeId = id; saveState(); buildStepVisuals(); renderHud(); return true; },
    list: loai => DATA.nhiem_vu.filter(q => (!loai || q.loai === loai)).map(q => ({ ...q, done: isDone(q.id), unlocked: isUnlocked(q), reward: calcReward(q) })),
    calcReward,
    advanceStep: (id, n = 1) => advanceStep(byId.get(id) || activeQuest(), n),
    complete: id => completeQuest(byId.get(id) || activeQuest()),
    playCutscene,
    reload: async urlOrObj => {
      if (typeof urlOrObj === 'string') {
        const j = await fetch(urlOrObj, { cache: 'no-store' }).then(r => r.json());
        return applyData(j, 'json');
      }
      return applyData(urlOrObj, 'json');
    },
    resetDaily: () => resetDaily(true),
    resetAll: () => { S = blank(); saveState(); ensureActiveQuest(); buildStepVisuals(); renderHud(); },
    migrateLegacy,
    currentRegionId,
    evalCond: (id) => { const q = byId.get(id) || activeQuest(); return q ? evalCond(q, currentStep(q) || {}) : false; },
  });
  return api;
}
