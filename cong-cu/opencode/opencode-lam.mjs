// OPENCODE (DeepSeek, giá rẻ) = tay chân thứ 4 (người dùng 18/12): nhận việc KỸ THUẬT ĐÃ GHI RÕ FILE theo khuôn Claude viết sẵn.
// Nhận: việc trong antigravity-viec/viec có `giao_cho: opencode` + trang_thai: cho + loai thi-cong/kiem-tra/tai-lieu/nghien-cuu.
// KHÔNG nhận: lõi (quy_trinh_loi), đồ hoạ/Flow. Anti và Codex bỏ qua việc có giao_cho (canh-lib.mjs, codex-lam.mjs).
// Giống codex-lam: khoá <việc>.md.lock, cổng chấm (cong-cham) gắn trước khi nhận, có BAO-CAO.md mới → "xong", không → "cho".
// Đợt: tối đa MAX việc cùng lúc, giao theo đợt 10 qua opencode-dot.json {ds:[...]} (không có file = nhận hết việc giao_cho).
// Chạy ngầm mỗi 2 phút (Startup opencode-lam.vbs). Log: scripts/opencode-lam/opencode-lam.log. Tắt tạm: tạo scripts/opencode-lam/.dung
// Không đụng khoá API (opencode đọc config của nó). Hết số dư (402/429) → nghỉ 1 giờ, KHÔNG nạp tiền.
const GOC = process.env.OC_GOC || "E:/CLAUDE CODE"; // gốc dự án; trên VPS đặt OC_GOC trong .env
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
let ganCong = () => false; // cổng chấm (cong-cham.mjs) chỉ có ở SEVERLAB; trên VPS tự bỏ qua
try { ganCong = (await import("file:///" + GOC.replace(/ /g, "%20") + "/antigravity-viec/cong/cong-cham.mjs")).chuanBi; } catch {}

const VIEC = `${GOC}/antigravity-viec`, DIR = path.join(VIEC, "viec");
const TRANG = `${GOC}/scripts/opencode-lam`, ST = path.join(TRANG, "trang.json");
const MODEL_KHOA = "xah/levuphong2909/deepseek-v4.1-flash-1214";
const MAX = 3, MOI = 120e3;
const LOAI_OK = new Set(["thi-cong", "kiem-tra", "tai-lieu", "nghien-cuu", "review-code", "test-web"]);
fs.mkdirSync(TRANG, { recursive: true });
const log = (m) => fs.appendFileSync(path.join(TRANG, "opencode-lam.log"), `${new Date().toLocaleString("vi-VN")} ${m}\n`);
const FM = /^---\r?\n([\s\S]*?)\r?\n---/;
const field = (t, k) => (((t.match(FM) || [])[1] || "").match(new RegExp(`^${k}:[ \\t]*(.*)$`, "m")) || [])[1]?.trim().replace(/^"|"$/g, "") || "";
const setField = (t, k, v) => t.replace(FM, (w, fm) => { const re = new RegExp(`^${k}:[ \\t]*.*$`, "m"); return w.replace(fm, re.test(fm) ? fm.replace(re, `${k}: ${v}`) : `${fm}\n${k}: ${v}`); });
const song = (pid) => { try { return execFileSync("tasklist", ["/FI", `PID eq ${pid}`, "/NH"], { encoding: "utf8", windowsHide: true }).includes(String(pid)); } catch { return false; } };
const doc = (f) => { try { return fs.readFileSync(path.join(DIR, f), "utf8"); } catch { return ""; } };

// opencode-cli nằm trong thư mục có số bản → lấy bản mới nhất
function oc() {
  if (process.env.OC_BIN) return process.env.OC_BIN; // VPS: đường dẫn opencode
  const g = path.join(process.env.APPDATA || "", "rune-opencode.stable", "cli");
  const ds = fs.readdirSync(g).map((d) => path.join(g, d, "opencode-cli.exe")).filter((f) => fs.existsSync(f))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  if (!ds.length) throw new Error("không thấy opencode-cli.exe");
  return ds[0];
}

function deViec(p, kq, ten) {
  return `Bạn là OpenCode (tay chân giá rẻ của Claude, làm song song Anti/Codex). Nhận việc trong file "${p}". Đọc kỹ TOÀN BỘ đề rồi làm đúng đề, KHÔNG làm thêm ngoài đề.
- Chỉ làm phần ĐÃ GHI RÕ file/dòng/khuôn trong đề. Gặp chỗ cần quyết định khó hoặc viết lõi engine/Blender/prompt gốc: DỪNG, ghi vào BAO-CAO.md mục "## CẦN CLAUDE", đặt trang_thai: cho.
- Git: tách nhánh/worktree riêng đúng dòng "nhanh:" (từ "nhanh_goc:" nếu có), commit sau mỗi bước, KHÔNG gộp, KHÔNG push, KHÔNG mở PR, KHÔNG đổi nhánh thư mục gốc.
- KHÔNG đọc/in/ghi khoá API, token, .env. KHÔNG đăng nhập, KHÔNG thanh toán. KHÔNG xoá file/nhánh ngoài việc của mình. KHÔNG tắt/làm gián đoạn việc nướng GPU và hàng việc Anti đang chạy.
- Việc GPU (Blender, Chrome/Playwright, ffmpeg) chạy qua: node "${GOC}/scripts/gpu-chay.mjs" --card 1080 --vram <GB> --ten <nhãn> -- <lệnh>. Cấm CPU/SwiftShader; ffmpeg chỉ h264_nvenc/hevc_nvenc. Không mở Google Flow.
- Mọi số mới lấy từ φ = 1.61803. Trả lời và báo cáo tiếng Việt có dấu.
- Tự chạy thử (build, test, cổng), tự chấm theo ${GOC}/antigravity-viec/thang-diem.md; < 9 thì sửa tiếp (tối đa 2 vòng).
- Ghi BAO-CAO.md (≤ 4 KB, mục ## TÓM TẮT, dòng cuối DIEM: X/10) + bằng chứng vào "${kq}".
- Có mục "## CỔNG CHẤM TỰ ĐỘNG" trong file việc: ĐO bằng MỘT lệnh node "${GOC}/antigravity-viec/cong/do-chung.mjs" ${ten} [--lenh "<lệnh test/build>"] [--anh <ảnh|thư mục>]; viết BAO-CAO.md rồi node "${GOC}/antigravity-viec/cong/cong-cham.mjs" --tu-kiem ${ten}; chỉ đặt xong khi in QUA CỔNG. Xong: sửa dòng "trang_thai:" trong file việc thành "xong". Không làm hết: ghi phần đã làm, đặt "trang_thai: cho".`;
}

function nhan(f, s) {
  const p = path.join(DIR, f), ten = f.replace(/\.md$/, ""), lock = p + ".lock"; let fd;
  try { if (fs.existsSync(lock) && Date.now() - fs.statSync(lock).mtimeMs > 5 * 60000) fs.unlinkSync(lock); } catch {}
  try { fd = fs.openSync(lock, "wx"); } catch { return false; }
  try {
    let t = doc(f);
    if (field(t, "trang_thai") !== "cho") return false;
    try { if (ganCong(ten)) t = doc(f); } catch {}
    const duAn = field(t, "du_an") || `${GOC}`;
    const vo = (Number(field(t, "vong_oc")) || 0) + 1; t = setField(t, "vong_oc", vo);
    for (const [k, v] of [["trang_thai", "dang-lam"], ["xuong", "opencode"], ["anti", "opencode"], ["giao_luc", new Date().toISOString()]]) t = setField(t, k, v);
    fs.writeFileSync(p, t);
    const kq = path.join(VIEC, "ket-qua", ten); fs.mkdirSync(kq, { recursive: true });
    const de = path.join(kq, "de-opencode.md"); fs.writeFileSync(de, deViec(p, kq, ten), "utf8");
    const out = fs.openSync(path.join(kq, "opencode-cli.log"), "a");
    const mh = MODEL_KHOA; // KHOÁ model (người dùng 19/12): mọi việc dùng đúng model này, bỏ qua mo_hinh riêng
    const c = spawn(oc(), ["run", "--auto", "--archived", ...(mh ? ["--model", mh] : []), "--title", ten.slice(0, 60), "-f", de,
      "Đọc file đính kèm (đề của OpenCode) rồi làm đúng việc trong đó. Trả lời tiếng Việt."],
      { cwd: fs.existsSync(duAn) ? duAn : `${GOC}`, stdio: ["ignore", out, out], windowsHide: true, detached: true });
    c.unref();
    s.chay[ten] = { pid: c.pid, luc: Date.now(), file: f };
    log(`▶ OpenCode nhận ${ten} (pid ${c.pid})`);
    return true;
  } finally { try { fs.closeSync(fd); fs.unlinkSync(lock); } catch {} }
}

function vong() {
  if (fs.existsSync(path.join(TRANG, ".dung"))) return;
  let s = { chay: {}, daLam: {} }; try { s = { ...s, ...JSON.parse(fs.readFileSync(ST, "utf8")) }; } catch {}
  for (const [ten, v] of Object.entries(s.chay)) {
    if (song(v.pid)) continue;
    let t = doc(v.file);
    const lg = (() => { try { return fs.readFileSync(path.join(VIEC, "ket-qua", ten, "opencode-cli.log"), "utf8").slice(-4000); } catch { return ""; } })();
    const het = /insufficient balance|\b402\b|\b429\b|rate limit|quota/i.test(lg);
    if (het) { s.nghiDen = Date.now() + 3600e3; log("⏸ OpenCode hết số dư/lượt → nghỉ 1 giờ (cần người dùng nạp, không tự nạp)"); try { spawn(process.execPath, [`${GOC}/scripts/opencode-bao-cao.mjs`, "--ngay"], { detached: true, stdio: "ignore", windowsHide: true }).unref(); } catch {} }
    if (field(t, "trang_thai") === "dang-lam" && field(t, "xuong") === "opencode") {
      const bc = path.join(VIEC, "ket-qua", ten, "BAO-CAO.md");
      const co = !het && fs.existsSync(bc) && fs.statSync(bc).mtimeMs > (v.luc || 0);
      t = setField(setField(t, "trang_thai", co ? "xong" : "cho"), "xuong", ""); fs.writeFileSync(path.join(DIR, v.file), t);
    }
    log(`■ OpenCode xong ${ten} → ${field(t, "trang_thai")}`);
    s.daLam[ten] = Date.now(); delete s.chay[ten];
  }
  const ranh = MAX - Object.keys(s.chay).length;
  if (ranh > 0 && !(s.nghiDen > Date.now())) {
    let dot = null; try { dot = JSON.parse(fs.readFileSync(path.join(VIEC, "..", "opencode-dot.json"), "utf8")); } catch {}
    const ok = (st) => ["xong", "da-duyet", "da-gop", "da-gui-pr"].includes(st);
    const cho = fs.readdirSync(DIR).filter((f) => f.endsWith(".md")).sort().filter((f) => {
      const t = doc(f);
      if (field(t, "giao_cho") !== "opencode" || field(t, "trang_thai") !== "cho" || !LOAI_OK.has(field(t, "loai")) || field(t, "quy_trinh_loi")) return false;
      if ((Date.parse(field(t, "cho_den")) || 0) > Date.now()) return false;
      if (dot?.ds?.length && !dot.ds.includes(f)) return false;
      if (Date.now() - (s.daLam[f.replace(/\.md$/, "")] || 0) < 3 * 3600e3) return false;
      return field(t, "sau").split(",").map((x) => x.trim()).filter(Boolean).every((x) => ok(field(doc(`${x}.md`), "trang_thai")));
    });
    let con = ranh;
    for (const f of cho) { if (con <= 0) break; if (nhan(f, s)) con--; }
  }
  fs.writeFileSync(ST, JSON.stringify(s, null, 1));
}

if (process.argv.includes("--mot-vong")) { vong(); process.exit(0); }
log("opencode-lam bắt đầu — DeepSeek qua OpenCode, song song Anti/Codex");
vong(); setInterval(() => { try { vong(); } catch (e) { log("LỖI " + e.message); } }, MOI);
