// BOT QUẢN LÝ OpenCode (không tốn token Claude). Chạy theo lịch (\AI24\OpenCode bao cao, 10 phút/lần) và khi hết số dư (opencode-lam gọi --ngay).
// 1) Kiểm việc giao_cho: opencode: xong mà thiếu báo cáo / điểm < 9 → tự giao lại; quá MAX_VONG vòng → "loi", báo Claude. (người dùng 19/12: toàn quyền kiểm + giao lại tới khi đạt)
// 2) Ghi scripts/opencode-lam/TRANG-THAI.md (+ .json). Thay đổi hoặc kẹt/hết số dư → Telegram NGAY.
// 3) Báo sáng 8h VN: hôm qua đã làm / hôm nay sẽ làm. Không nạp tiền, không đọc/in khoá.
const GOC = process.env.OC_GOC || "E:/CLAUDE CODE"; // gốc dự án; trên VPS đặt OC_GOC trong .env
import fs from "node:fs"; import path from "node:path";
import { guiTelegram } from "./telegram.mjs";
const VIEC = `${GOC}/antigravity-viec`, DIR = path.join(VIEC, "viec"), TR = `${GOC}/scripts/opencode-lam`;
const MAX_VONG = 4;
const FM = /^---\r?\n([\s\S]*?)\r?\n---/;
const field = (t, k) => (((t.match(FM) || [])[1] || "").match(new RegExp(`^${k}:[ \\t]*(.*)$`, "m")) || [])[1]?.trim().replace(/^"|"$/g, "") || "";
const setF = (t, k, v) => t.replace(FM, (w, fm) => { const re = new RegExp(`^${k}:[ \\t]*.*$`, "m"); return w.replace(fm, () => (re.test(fm) ? fm.replace(re, () => `${k}: ${v}`) : `${fm}\n${k}: ${v}`)); });
const rd = (f) => { try { return fs.readFileSync(f, "utf8"); } catch { return ""; } };
const vn = (ms) => new Date(ms + 7 * 3600e3).toISOString().replace("T", " ").slice(5, 16);
const dem = (bc) => parseFloat(((bc.match(/DIEM:\s*([\d.,]+)\/10/i) || [])[1] || "0").replace(",", "."));
let s = {}; try { s = JSON.parse(rd(path.join(TR, "trang.json"))); } catch {}
const nghiDen = s.nghiDen > Date.now() ? s.nghiDen : 0;
const ds = fs.readdirSync(DIR).filter((f) => f.endsWith(".md")).filter((f) => field(rd(path.join(DIR, f)), "giao_cho") === "opencode");

// ---- QUẢN LÝ ----
const hanh = [];
for (const f of ds) {
  const pf = path.join(DIR, f), t = rd(pf), ten = f.replace(/\.md$/, ""), tt = field(t, "trang_thai"), vo = Number(field(t, "vong_oc")) || 0;
  const bc = rd(path.join(VIEC, "ket-qua", ten, "BAO-CAO.md")), diem = dem(bc), camClaude = /## CẦN CLAUDE/.test(bc);
  if (tt === "xong" && (!bc || diem < 9) && !camClaude) {
    if (vo >= MAX_VONG) { fs.writeFileSync(pf, setF(setF(t, "trang_thai", "loi"), "ghi_chu", "opencode-qua-4-vong"), "utf8"); hanh.push(`${ten}: quá ${MAX_VONG} vòng, chưa đạt → loi, cần Claude`); }
    else { fs.writeFileSync(pf, setF(setF(t, "trang_thai", "cho"), "ghi_chu", `quan-ly-giao-lai-vong-${vo + 1}`), "utf8"); hanh.push(`${ten}: xong nhưng ${bc ? "điểm " + diem : "thiếu báo cáo"} → giao lại (vòng ${vo + 1}/${MAX_VONG})`); }
  } else if (tt === "cho" && vo >= MAX_VONG) { fs.writeFileSync(pf, setF(setF(t, "trang_thai", "loi"), "ghi_chu", "opencode-qua-4-vong"), "utf8"); hanh.push(`${ten}: ${vo} vòng vẫn chưa xong → loi, cần Claude`); }
}

const hang = ds.map((f) => {
  const t = rd(path.join(DIR, f)), ten = f.replace(/\.md$/, ""), tt = field(t, "trang_thai");
  const lg = rd(path.join(VIEC, "ket-qua", ten, "opencode-cli.log")).replace(/\x1b\[[0-9;]*m/g, "").slice(-3000);
  const bc = rd(path.join(VIEC, "ket-qua", ten, "BAO-CAO.md"));
  const diem = (bc.match(/DIEM:\s*([\d.,]+)\/10/i) || [])[1] || "";
  const loi = (lg.match(/Error:\s*([^\n]+)/g) || []).pop() || "";
  const het = /Insufficient balance|Add funds|\b402\b/i.test(lg);
  let ky = tt, lydo = "", can = "";
  if (tt === "dang-lam") ky = "đang chạy";
  else if (tt === "xong" || tt === "da-duyet") { ky = "xong"; can = "Claude chấm (cổng đã đo)"; }
  else if (tt === "loi") { ky = "LỖI"; lydo = field(t, "ghi_chu") || "quá số vòng"; can = "Claude xem và xử lý"; }
  else if (tt === "cho") {
    if (het) { ky = "KẸT"; lydo = "XAH hết số dư (Insufficient balance)"; can = "người dùng nạp số dư XAH"; }
    else if (loi) { ky = "KẸT"; lydo = loi.slice(0, 120); can = "Claude xem log"; }
    else if (!bc) ky = "chờ nhận";
    else { ky = "trả về"; lydo = "báo cáo có nhưng chưa đạt"; can = "quản lý tự giao lại"; }
  }
  return { ten, ky, diem, lydo, can };
});
const chay = hang.filter((h) => h.ky === "đang chạy").length, kep = hang.filter((h) => h.ky === "KẸT" || h.ky === "LỖI"), xong = hang.filter((h) => h.ky === "xong").length, cho = hang.filter((h) => /chờ|trả về/.test(h.ky)).length;
const tom = `OpenCode ${vn(Date.now())} (giờ VN): ${hang.length} việc · chạy ${chay} · xong ${xong} · chờ ${cho} · kẹt/lỗi ${kep.length}` + (nghiDen ? ` · daemon nghỉ tới ${vn(nghiDen)} (hết số dư/lượt)` : "");
const can = [...new Set([...kep.map((h) => h.can), ...(nghiDen ? ["người dùng nạp số dư XAH"] : [])])].filter(Boolean);
const md = `# Trạng thái OpenCode\n\n${tom}\n\n## Cần làm\n${can.length ? can.map((c) => `- ${c}`).join("\n") : "- Không có"}\n\n## Từng việc\n${hang.map((h) => `- **${h.ky}** ${h.ten}${h.diem ? ` · ${h.diem}/10` : ""}${h.lydo ? ` — ${h.lydo}` : ""}${h.can ? ` → ${h.can}` : ""}`).join("\n")}\n` + (hanh.length ? `\n## Quản lý vừa làm\n${hanh.map((x) => "- " + x).join("\n")}\n` : "");
fs.writeFileSync(path.join(TR, "TRANG-THAI.md"), md, "utf8");
fs.writeFileSync(path.join(TR, "TRANG-THAI.json"), JSON.stringify({ luc: Date.now(), tom, can, hang, hanh }, null, 1));
const dau = JSON.stringify({ h: hang.map((h) => [h.ten, h.ky]), n: !!nghiDen, a: hanh.length });
if (dau !== rd(path.join(TR, "bao-cuoi.txt"))) {
  try { await guiTelegram(`🐼 ${tom}\n` + (hanh.length ? "Quản lý: " + hanh.join("; ") + "\n" : "") + (can.length ? "Cần làm: " + can.join("; ") : "Không cần làm gì."), { im: !(kep.length || nghiDen) }); fs.writeFileSync(path.join(TR, "bao-cuoi.txt"), dau); } catch (e) { fs.appendFileSync(path.join(TR, "opencode-lam.log"), `bao-cao: Telegram lỗi ${e.message}\n`); }
}

// ---- BÁO SÁNG 8h VN ----
const gio = new Date(Date.now() + 7 * 3600e3), ngay = gio.toISOString().slice(0, 10), FS = path.join(TR, "bao-sang.txt");
if ((gio.getUTCHours() >= 8 && rd(FS) !== ngay) || process.argv.includes("--sang")) {
  const hq = new Date(gio.getTime() - 86400e3).toISOString().slice(0, 10);
  const hqXong = hang.filter((h) => { try { return new Date(fs.statSync(path.join(VIEC, "ket-qua", h.ten, "BAO-CAO.md")).mtimeMs + 7 * 3600e3).toISOString().slice(0, 10) === hq; } catch { return false; } });
  const homNay = hang.filter((h) => /chờ|trả về|KẸT|LỖI|đang/.test(h.ky));
  const rut = (h) => h.ten.slice(16, 60);
  const m = `🐼 BÁO SÁNG ${ngay}\nHôm qua: ${hqXong.length ? hqXong.map((h) => `${rut(h)}${h.diem ? " (" + h.diem + "/10)" : ""}`).join("; ") : "OpenCode chưa nộp báo cáo mới"}.\nHôm nay: ${homNay.length ? homNay.map((h) => `${rut(h)} [${h.ky}]`).join("; ") : "hàng việc trống, chờ Claude/người dùng giao"}.\n${nghiDen ? "🔴 OpenCode đang nghỉ vì hết số dư/lượt, cần nạp XAH." : "OpenCode sẵn sàng."}\nQuản lý tự giao lại việc chưa đạt (tối đa ${MAX_VONG} vòng/việc).`;
  try { await guiTelegram(m); fs.writeFileSync(FS, ngay); fs.writeFileSync(path.join(TR, `bao-sang-${ngay}.md`), m, "utf8"); } catch (e) { fs.appendFileSync(path.join(TR, "opencode-lam.log"), `bao-sang lỗi ${e.message}\n`); }
}
console.log(md);
