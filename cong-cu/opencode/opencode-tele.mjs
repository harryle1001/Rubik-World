// Nghe Telegram (cùng bot báo đơn/báo cáo) → giao việc cho OpenCode. Không tốn token Claude. Chỉ nhận từ chat riêng của người dùng
// (viec-nen/telegram-anh.json). Lệnh: /viec <mô tả> · /trangthai · /giup. Không in/ghi khoá. Chạy ngầm (Startup opencode-tele.vbs).
const GOC = process.env.OC_GOC || "E:/CLAUDE CODE"; // gốc dự án; trên VPS đặt OC_GOC trong .env
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const env = (f) => { const o = {}; try { for (const l of fs.readFileSync(f, "utf8").split(/\r?\n/)) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m) o[m[1]] = m[2]; } } catch {} return o; };
const TOK = process.env.TELEGRAM_BOT_TOKEN;
const TR = `${GOC}/scripts/opencode-lam`, LOG = path.join(TR, "tele.log"), OFF = path.join(TR, "tele-offset.txt");
const log = (m) => fs.appendFileSync(LOG, `${new Date().toLocaleString("vi-VN")} ${m}\n`);
if (!TOK) { log("thiếu token Telegram"); process.exit(1); }
const FA = `${GOC}/viec-nen/telegram-anh.json`, MA = path.join(TR, "ma-ket-noi.txt");
let anh; try { anh = JSON.parse(fs.readFileSync(FA, "utf8")).id; } catch {}
// Chưa có chat riêng → chế độ GHÉP: chỉ ai gửi đúng "/ketnoi <mã>" (mã nằm trong ma-ket-noi.txt, Claude đưa cho người dùng) mới thành chủ.
if (!anh && !fs.existsSync(MA)) fs.writeFileSync(MA, Math.random().toString(36).slice(2, 8).toUpperCase());
const api = async (m, b, ms = 40e3) => (await fetch(`https://api.telegram.org/bot${TOK}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(ms) })).json();
const nhan = (t) => api("sendMessage", { chat_id: anh, text: t.slice(0, 3900), disable_web_page_preview: true });
let off = Number(fs.existsSync(OFF) ? fs.readFileSync(OFF, "utf8") : 0) || 0;
function tao(mota) {
  const f = path.join(process.env.OC_TMP || (await import("node:os")).tmpdir(), `tele-${Date.now()}.md`);
  fs.writeFileSync(f, `Việc người dùng giao qua Telegram (${new Date().toLocaleString("vi-VN")}):\n\n${mota}\n\n## Quy tắc\n- Làm theo khuôn mô tả ở trên. Thiếu thông tin (file/dòng) hoặc cần quyết định khó → ghi "## CẦN CLAUDE" trong BAO-CAO.md rồi dừng.\n- Git: worktree riêng nhánh opencode/<việc>, không push.\n`, "utf8");
  const tieu = mota.replace(/\s+/g, " ").slice(0, 60);
  const out = execFileSync(process.execPath, [`${GOC}/antigravity-viec/giao.mjs`, "thi-cong", "Tele: " + tieu, "--du-an", `${GOC}/Rubik-World`, "--noi-dung", f], { encoding: "utf8" });
  const rel = (out.match(/viec\/[^\s]+\.md/) || [])[0]; if (!rel) throw new Error("giao.mjs: " + out.slice(0, 100));
  const p = path.join(`${GOC}/antigravity-viec`, rel);
  let t = fs.readFileSync(p, "utf8");
  t = t.replace(/^trang_thai: cho/m, "trang_thai: cho\ngiao_cho: opencode").replace(/^nhanh: antigravity\//m, "nhanh: opencode/");
  fs.writeFileSync(p, t, "utf8"); return rel.replace(/^viec\//, "");
}
log("opencode-tele bắt đầu");
for (;;) {
  try {
    const u = await api("getUpdates", { offset: off + 1, timeout: 25, allowed_updates: ["message"] }, 40e3);
    for (const x of u.result || []) {
      off = x.update_id; fs.writeFileSync(OFF, String(off));
      const m = x.message; if (!m?.text) continue;
      if (!anh) { const k = m.text.trim().match(/^\/ketnoi\s+(\w+)/); if (m.chat.type === "private" && k && k[1].toUpperCase() === fs.readFileSync(MA, "utf8").trim()) { anh = m.chat.id; fs.writeFileSync(FA, JSON.stringify({ id: anh, ten: m.chat.first_name || "anh" })); fs.unlinkSync(MA); log("đã ghép chat riêng"); await nhan("🐼 Đã kết nối. /viec <mô tả> để giao OpenCode, /trangthai để xem, /giup."); } continue; }
      if (m.chat?.id !== anh) continue; // chỉ người dùng
      const t = m.text.trim();
      try {
        if (/^\/viec(@\w+)?\s+\S/s.test(t)) { const ten = tao(t.replace(/^\/viec(@\w+)?\s+/, "")); log("giao " + ten); await nhan(`🐼 Đã giao OpenCode: ${ten}\nDaemon nhận trong ≤ 2 phút (nếu XAH còn số dư). /trangthai để xem.`); }
        else if (/^\/trangthai/.test(t)) { execFileSync(process.execPath, [`${GOC}/scripts/opencode-bao-cao.mjs`], { windowsHide: true }); await nhan(fs.readFileSync(path.join(TR, "TRANG-THAI.md"), "utf8")); }
        else if (/^\/(giup|help|start)/.test(t)) await nhan("🐼 /viec <mô tả việc, ghi rõ file/dòng> — giao OpenCode\n/trangthai — xem hàng việc OpenCode");
      } catch (e) { log("lỗi " + e.message); await nhan("🔴 Lỗi: " + e.message.slice(0, 200)).catch(() => {}); }
    }
  } catch (e) { log("poll lỗi " + e.message); await new Promise((r) => setTimeout(r, 15e3)); }
}
