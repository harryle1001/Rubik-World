// Bộ gộp git cho assets/art-v83/atlas.json (nhiều nhánh cùng thêm khu → không xung đột).
// Khoá nào nhánh kia đổi so với gốc thì lấy bản nhánh kia; khoá bắt đầu bằng "_" (_canh, _nen, _nenMua, _nenDem) gộp hợp từng mục.
// Cài (một lần mỗi máy): git config merge.jsonunion.driver "node tools/git/json-union.js %O %A %B"
'use strict';
const fs = require('fs'), [O, A, B] = process.argv.slice(2), rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8') || '{}'); } catch(e){ return null; } };
const o = rd(O) || {}, a = rd(A), b = rd(B); if(!a || !b) process.exit(1);
const eq = (x, y) => JSON.stringify(x) === JSON.stringify(y);
for(const k of Object.keys(b)){
  if(eq(b[k], o[k])) continue;
  if(k[0] === '_' && a[k] && typeof a[k] === 'object' && typeof b[k] === 'object') a[k] = Object.assign({}, a[k], b[k]);
  else a[k] = b[k];
}
fs.writeFileSync(A, JSON.stringify(a));
