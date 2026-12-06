// Nướng ĐỈNH (người dùng 07/12): mọi khu nướng 8192 px × 8192 mẫu trên GPU (qua gpu-chay, 2 card song song),
// rồi thu nhỏ lanczos về 4096 cho game (siêu lấy mẫu → mịn, ít nhiễu, nét hơn; game giữ dung lượng cũ).
// Bản gốc 8192 giữ ở tools/bake/goc-8192/, bản 4096 cũ sao lưu ở tools/bake/ban-4096/.
//   node tools/bake/nuong-dinh.mjs [--khu=a,b] [--mau=8192] [--co=8192]
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const GC = 'E:/CLAUDE CODE/scripts/gpu-chay.mjs';
const opt = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `=${d}`).split('=')[1];
const MAU = opt('mau', '8192'), CO = opt('co', '8192'), RA = 4096;
const BK = path.join(ROOT, 'client/assets/baked'), GOC = path.join(ROOT, 'tools/bake/goc-8192'), CU = path.join(ROOT, 'tools/bake/ban-4096');
fs.mkdirSync(GOC, { recursive: true }); fs.mkdirSync(CU, { recursive: true });
const LOG = path.join(ROOT, 'tools/bake/nuong-dinh.log');
const log = (s) => { const l = `${new Date().toLocaleString('vi')} ${s}`; console.log(l); fs.appendFileSync(LOG, l + '\n'); };
const { ZONES } = await import('file:///' + ROOT.replace(/\\/g, '/') + '/tools/bake/zones.mjs');
const daXong = new Set(fs.readdirSync(GOC).filter(f => f.endsWith('-lm.webp')).map(f => f.slice(0, -8)));
let ds = opt('khu', '') ? opt('khu', '').split(',') : Object.keys(ZONES).filter(z => !daXong.has(z) && fs.existsSync(path.join(ROOT, 'tools/bake/in', z + '.glb')));
// 2 khu vừa sửa UV để cuối (đợi lượt 4096 của chúng xong)
ds = ds.filter(z => !['academy', 'train-track'].includes(z)).concat(ds.filter(z => ['academy', 'train-track'].includes(z)));
log(`BẮT ĐẦU ${ds.length} khu · ${CO}px × ${MAU} mẫu → thu về ${RA}`);

function mot(z) {
  return new Promise(res => {
    for (const f of [`${z}-lm.webp`, `${z}.lm.json`, `${z}.lm.bin`]) { const s = path.join(BK, f), d = path.join(CU, f); if (fs.existsSync(s) && !fs.existsSync(d)) fs.copyFileSync(s, d); }
    const p = spawn(process.execPath, [GC, '--vram', '5', '--ten', `lm-dinh ${z}`, '--', process.execPath, path.join(ROOT, 'tools/bake/run.mjs'), `--zone=${z}`, '--lm', `--mau=${MAU}`, `--co=${CO}`, '--chi-nuong'], { cwd: ROOT });
    let t = ''; for (const s of [p.stdout, p.stderr]) s.on('data', d => { t = (t + d).slice(-2000); });
    p.on('close', c => {
      const dong = (t.split('\n').reverse().find(l => /^[✓✗]/.test(l)) || t.slice(-200)).replace(/\s+/g, ' ');
      if (c !== 0) { // hỏng → trả bản 4096 cũ
        for (const f of [`${z}-lm.webp`, `${z}.lm.json`, `${z}.lm.bin`]) { const s = path.join(CU, f); if (fs.existsSync(s)) fs.copyFileSync(s, path.join(BK, f)); }
        log(`✗ ${z}: ${dong}`); return res();
      }
      try {
        const w = path.join(BK, `${z}-lm.webp`);
        fs.copyFileSync(w, path.join(GOC, `${z}-lm.webp`));
        execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(GOC, `${z}-lm.webp`), '-vf', `scale=${RA}:${RA}:flags=lanczos`, '-c:v', 'libwebp', '-quality', '92', w]);
        const j = JSON.parse(fs.readFileSync(path.join(BK, `${z}.lm.json`), 'utf8')); j.goc = j.size; j.size = RA;
        fs.writeFileSync(path.join(BK, `${z}.lm.json`), JSON.stringify(j));
        log(`✓ ${z}: ${dong}`);
      } catch (e) { log(`✗ thu nhỏ ${z}: ${e.message}`); }
      res();
    });
  });
}
// đẩy tất cả vào hàng gpu-chay cùng lúc — hàng tự chia 2 card theo VRAM/tải
await Promise.all(ds.map((z, i) => new Promise(r => setTimeout(r, i * 1500)).then(() => mot(z))));
log('HẾT');
