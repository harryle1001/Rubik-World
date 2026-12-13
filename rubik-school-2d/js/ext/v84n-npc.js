// v84n · NHÂN VẬT PHỤ nét Flow (đề: Y-TUONG-V84.md mục 7)
// Sheet 4 hướng × 5 ô (24×40, chân hàng 38) đặt tại assets/art-v84/npc/<tên>.png, khai báo trong atlas.json.
// Bọc drawPerson, drawNpc, v81cSprite, v66cSprite: nhân vật có sheet vẽ theo sheet Flow (giữ tên, biểu tượng, hành vi, va chạm);
// chưa có sheet giữ nét cũ. Tắt thử bằng ?nov84n.
const V84N = {
  dir: V90.on ? 'assets/art-v90/npc/' : 'assets/art-v84/npc/',
  on: false,
  ready: false,
  K: 4,
  CW: 24,
  CH: 40,
  COLS: 5,
  ROWS: 4,
  DIRS: ['d', 'u', 'l', 'r'],
  sheets: new Set(),
  img: {},
  cells: new Map(),
  MAXC: 320,
  n: 0,
  why: '',
  kind: ''
};

function v84nHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function v84nList(prefix) {
  const out = [];
  for (const k of V84N.sheets) {
    if (k === prefix || k.startsWith(prefix + '-')) {
      if (prefix === 'hs-nam' || prefix === 'hs-nu') {
        if (k === prefix || /^hs-(nam|nu)-\d+$/.test(k)) out.push(k);
      } else {
        out.push(k);
      }
    }
  }
  return out;
}

function v84nChoose(prefix, seed) {
  const list = v84nList(prefix);
  if (!list.length) return '';
  return list[seed % list.length];
}

// Chọn sheet Flow phù hợp cho nhân vật phụ (trả '' nếu giữ nét cũ)
function v84nPick(a) {
  if (!V84N.on || !V84N.ready || !a || a.lion) return '';
  if (typeof PLAYER !== 'undefined' && (a === PLAYER || a.isPlayer)) return '';
  if (a.style && a.style.outfit) return '';

  const id = String(a.id || '');
  if (id === 'v70s') return ''; // giữ chân dung tuỳ chỉnh trong v70s (Người chơi & Người Thầy Ánh Sáng)
  const name = String(a.name || '');
  const seed = v84nHash(id + '|' + name + '|' + (a.idx || 0));

  // NPC cảnh biển / dã ngoại (drawNpc)
  if (V84N.kind === 'npc' || a.kind) {
    const k = a.kind || '';
    if (k === 'swim' || k === 'surf' || k === 'sun' || k === 'kite') return ''; // giữ đồ bơi / biển nét cũ
    if (k === 'fishing') return v84nChoose('ngu-dan', seed);
    if (k === 'picnic' || k === 'walk' || k === 'bike') return v84nChoose(a.long ? 'hs-nu' : 'hs-nam', seed);
    if (k === 'camp') return v84nChoose(a.long ? 'co' : 'thay', seed);
    return '';
  }

  // Học sinh
  if (a.student) {
    return v84nChoose(a.long || a.skirt ? 'hs-nu' : 'hs-nam', seed);
  }

  // 10 Thầy cô giáo sư (v62k)
  if (id.startsWith('v62k-')) {
    const tid = id.slice(5);
    const def = typeof V62K_T !== 'undefined' && V62K_T.find(t => t.id === tid);
    if (def) return v84nChoose(def.g === 'cô' ? 'co' : 'thay', seed);
    return v84nChoose(a.long || a.skirt ? 'co' : 'thay', seed);
  }

  // Nhân sự cố định (STAFF_DEF)
  if (id === 'ha' || id === 'xuan' || id === 'ngoc' || id === 'lai') return v84nChoose('co', seed);
  if (id === 'nam') return v84nChoose('bao-ve', seed);
  if (id === 'hung') return v84nChoose('ngu-dan', seed);
  if (id === 'mic' || id === 'haquan') return '';

  // Chủ trì trò chơi (V36.hosts) & NPC phụ khác
  if (/^(Cô|Sư cô)(?:\s|$)/.test(name)) return v84nChoose('co', seed);
  if (/^(Thầy|Giáo sư)(?:\s|$)/.test(name)) return v84nChoose('thay', seed);
  if (/^Bạn(?:\s|$)/.test(name)) {
    const fem = /(?:^|\s)(Nhi|Vy|Lan|Mai|Uyên|Bích|Linh|Hoa|Ngọc|Tâm|Thư|Hương|Tuyết)(?:\s|$)/.test(name) || a.long || a.skirt;
    return v84nChoose(fem ? 'hs-nu' : 'hs-nam', seed);
  }
  if (/^Chị(?:\s|$)|Bán\s*hàng/i.test(name)) return v84nChoose('ban-hang', seed) || v84nChoose('co', seed);
  if (/Bảo\s*vệ/i.test(name)) return v84nChoose('bao-ve', seed);
  if (/^(Họa\s*sĩ|Nghệ\s*sĩ)(?:\s|$)/i.test(name)) return v84nChoose('nghe-si', seed);
  if (/^(HLV|Huấn\s*luyện)(?:\s|$)/i.test(name)) return v84nChoose('hlv', seed);
  if (/Bác\s*Năm|Nông\s*dân/i.test(name)) return v84nChoose('nong-dan', seed);
  if (/Chú\s*Hải|Bác\s*Ba|Ngư\s*dân/i.test(name)) return v84nChoose('ngu-dan', seed);
  if (a.host) return v84nChoose(a.long || a.skirt ? 'co' : 'thay', seed);

  return '';
}

function v84nFacing(a) {
  if (typeof v81cFacing === 'function') return v81cFacing(a);
  return a.dir < 0 ? 'l' : 'r';
}

function v84nPose(a) {
  if (typeof v81cPose === 'function') return v81cPose(a);
  if (a.moving) return 2 + (Math.floor(a.walk || 0) & 3);
  return 0;
}

function v84nCell(sheetId, di, pose, swim) {
  const im = V84N.img[sheetId];
  if (!im) return null;
  const col = pose >= 2 && pose <= 5 ? pose - 1 : 0;
  const breathe = !swim && pose === 1 ? 1 : 0;
  const key = sheetId + '|' + di + '|' + col + '|' + breathe + (swim ? '|s' : '');
  let c = V84N.cells.get(key);
  if (c) return c;

  if (V84N.cells.size >= V84N.MAXC) {
    let k = 0;
    for (const kk of V84N.cells.keys()) {
      V84N.cells.delete(kk);
      if (++k >= 80) break;
    }
  }

  const K = V84N.K, CW = V84N.CW, CH = V84N.CH;
  c = document.createElement('canvas');
  c.width = CW * K;
  c.height = CH * K;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const sx = col * CW, sy = di * CH;
  if (swim) {
    g.drawImage(im, sx, sy, CW, 26, 0, 6 * K, CW * K, 26 * K);
  } else if (breathe) {
    g.drawImage(im, sx, sy + 24, CW, CH - 24, 0, 24 * K, CW * K, (CH - 24) * K);
    g.drawImage(im, sx, sy, CW, 24, 0, K, CW * K, 24 * K);
  } else {
    g.drawImage(im, sx, sy, CW, CH, 0, 0, CW * K, CH * K);
  }
  V84N.cells.set(key, c);
  V84N.n++;
  return c;
}

function v84nSprite(a, swim) {
  const sheetId = v84nPick(a);
  if (!sheetId) return null;
  const d = v84nFacing(a);
  const di = Math.max(0, V84N.DIRS.indexOf(d));
  const pose = swim ? 0 : v84nPose(a);
  const c = v84nCell(sheetId, di, pose, !!swim);
  if (!c) return null;
  if (typeof V81C === 'object' && V81C) {
    V81C.last = a;
    V81C.lastOff = swim ? -6 : (pose === 1 ? 1 : 0);
    V81C.lastDir = V84N.DIRS[di];
  }
  return { c, W: V84N.CW, H: V84N.CH };
}

function v84nBoot() {
  if (typeof location !== 'undefined' && /[?&]nov84n\b/.test(location.search)) {
    V84N.why = 'tắt bằng ?nov84n';
    return;
  }

  // Bọc drawPerson & drawNpc để biết ngữ cảnh vẽ người / NPC
  if (typeof drawPerson === 'function') {
    const dp0 = drawPerson;
    drawPerson = function (a) {
      const prev = V84N.kind;
      V84N.kind = 'person';
      try { return dp0.apply(this, arguments); }
      finally { V84N.kind = prev; }
    };
  }
  if (typeof drawNpc === 'function') {
    const dn0 = drawNpc;
    drawNpc = function (n) {
      const prev = V84N.kind;
      V84N.kind = 'npc';
      try { return dn0.apply(this, arguments); }
      finally { V84N.kind = prev; }
    };
  }

  // Bọc v81cSprite (dùng cho cả v62k thầy cô lẫn v66cSprite khi v81c bật)
  if (typeof v81cSprite === 'function') {
    const sp81 = v81cSprite;
    v81cSprite = function (a, swim) {
      if (V84N.on) {
        try {
          const s = v84nSprite(a, swim);
          if (s) return s;
        } catch (e) { console.warn('v84n', e); }
      }
      return sp81.apply(this, arguments);
    };
  }

  // Bọc v66cSprite dự phòng khi ?nov81c hoặc v81c chưa bật
  if (typeof v66cSprite === 'function') {
    const sp66 = v66cSprite;
    v66cSprite = function (a, swim) {
      if (V84N.on && (typeof V81C !== 'object' || !V81C.on)) {
        try {
          const s = v84nSprite(a, swim);
          if (s) return s;
        } catch (e) { console.warn('v84n66', e); }
      }
      return sp66.apply(this, arguments);
    };
  }

  fetch(V84N.dir + 'atlas.json').then(r => {
    if (!r.ok) throw new Error('atlas ' + r.status);
    return r.json();
  }).then(A => {
    if (!A || !Array.isArray(A.sheets) || !A.sheets.length) return;
    if (A.cw) V84N.CW = A.cw;
    if (A.ch) V84N.CH = A.ch;
    if (A.cols) V84N.COLS = A.cols;
    if (A.rows) V84N.ROWS = A.rows;
    let left = A.sheets.length;
    const done = () => {
      if (--left === 0 && V84N.sheets.size) {
        V84N.ready = true;
        V84N.on = true;
      }
    };
    (fn => { if(document.readyState === 'complete') setTimeout(fn, 1618); else addEventListener('load', () => setTimeout(fn, 1618), { once: true }); })(() => A.sheets.forEach(id => { // tải dần: tờ NPC nạp sau khi trang tải xong
      const im = new Image();
      im.onload = () => {
        V84N.img[id] = im;
        V84N.sheets.add(id);
        done();
      };
      v90Anh(im, 'assets/art-v90/npc/' + id + '.png', 'assets/art-v84/npc/' + id + '.png', done);
    }));
  }).catch(e => {
    V84N.why = 'không tải được atlas: ' + e.message;
  });
}

v84nBoot();
