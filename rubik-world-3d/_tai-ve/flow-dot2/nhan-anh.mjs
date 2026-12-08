// Máy nhận ảnh từ tab Flow (chỉ 127.0.0.1): POST /?ten=<đường dẫn tương đối> → ghi vào ROOT.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = 'E:/CLAUDE CODE/antigravity-viec/ket-qua';
const PORT = 47613;
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', 'https://flow.google.com');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') { res.end(); return; }
  if (req.url.startsWith('/up')) {   // form multipart (chuyển trang, không vướng quyền mạng nội bộ): lưu nguyên thân vào goi/
    const parts = []; req.on('data', c => parts.push(c));
    req.on('end', () => { const f = `E:/CLAUDE CODE/Rubik-World/_tai-ve/flow-dot2/goi/up-${Date.now()}.raw`; fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, Buffer.concat(parts)); console.log('up', f, Buffer.concat(parts).length);
      res.setHeader('content-type', 'text/html; charset=utf-8'); res.end('<h1>DA NHAN ' + Buffer.concat(parts).length + '</h1><script>setTimeout(()=>window.close(),500)</script>'); });
    return;
  }
  const ten = new URL(req.url, 'http://x').searchParams.get('ten') || '';
  const dich = path.resolve(ROOT, ten);
  if (!ten || !dich.startsWith(path.resolve(ROOT)) || !/\.(webp|png|jpe?g)$/i.test(dich)) { res.statusCode = 400; res.end('ten sai'); return; }
  const parts = [];
  req.on('data', c => parts.push(c));
  req.on('end', () => {
    fs.mkdirSync(path.dirname(dich), { recursive: true });
    fs.writeFileSync(dich, Buffer.concat(parts));
    console.log('ghi', ten, Buffer.concat(parts).length);
    res.end('ok');
  });
}).listen(PORT, '127.0.0.1', () => console.log('nghe', PORT));
