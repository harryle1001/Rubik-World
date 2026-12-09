// node tach-goi.mjs <file.raw> <thư mục ra>  — tách thân multipart → gói (u32 dài header + JSON [{name,size}] + dữ liệu) → ảnh.
import fs from 'node:fs';
const [raw, out] = process.argv.slice(2);
const b = fs.readFileSync(raw);
const bd = b.slice(0, b.indexOf('\r\n'));                 // --boundary
const st = b.indexOf('\r\n\r\n') + 4;                      // hết header phần file
const en = b.lastIndexOf(Buffer.concat([Buffer.from('\r\n'), bd]));
const p = b.slice(st, en);
const n = p.readUInt32LE(0), h = JSON.parse(p.slice(4, 4 + n).toString());
let o = 4 + n; fs.mkdirSync(out, { recursive: true });
for (const x of h) {
  const d = p.slice(o, o + x.size); o += x.size;
  const ext = d[0] === 0x89 ? 'png' : d.slice(8, 12).toString() === 'WEBP' ? 'webp' : 'jpg';
  fs.writeFileSync(`${out}/${x.name}.${ext}`, d);
}
console.log(h.length, 'ảnh →', out);
