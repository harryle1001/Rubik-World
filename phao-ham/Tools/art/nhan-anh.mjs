// Máy chủ nhỏ chỉ nghe 127.0.0.1: nhận ảnh (POST /luu?ten=x.png) từ tab Gemini và lưu vào thư mục gemini/.
// node nhan-anh.mjs   (tự tắt sau 30 phút)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const THU_MUC = path.join(import.meta.dirname, "gemini");
fs.mkdirSync(THU_MUC, { recursive: true });
const cors = {
  "Access-Control-Allow-Origin": "https://gemini.google.com",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Private-Network": "true",
};
http.createServer((req, res) => {
  if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }
  const u = new URL(req.url, "http://x");
  const ten = path.basename(u.searchParams.get("ten") || "anh.png").replace(/[^\w.-]/g, "_");
  if (req.method !== "POST" || u.pathname !== "/luu") { res.writeHead(404, cors); return res.end(); }
  const phan = [];
  req.on("data", (c) => phan.push(c));
  req.on("end", () => {
    const buf = Buffer.concat(phan);
    fs.writeFileSync(path.join(THU_MUC, ten), buf);
    console.log("đã lưu", ten, buf.length, "byte");
    res.writeHead(200, cors); res.end("ok " + buf.length);
  });
}).listen(5719, "127.0.0.1", () => console.log("nghe 127.0.0.1:5719"));
setTimeout(() => process.exit(0), 30 * 60 * 1000);
