// Gửi Telegram cho người dùng (cùng bot). Cấu hình qua biến môi trường (xem .env.mau), không có khoá trong mã.
// Chat đích: TELEGRAM_CHAT_ID, hoặc chat riêng đã ghép bằng /ketnoi (file telegram-anh.json trong OC_GOC/viec-nen).
import fs from "node:fs";
const GOC = process.env.OC_GOC || "E:/CLAUDE CODE";
export async function guiTelegram(text, { im = false } = {}) {
  const tok = process.env.TELEGRAM_BOT_TOKEN;
  let anh = null; try { anh = JSON.parse(fs.readFileSync(`${GOC}/viec-nen/telegram-anh.json`, "utf8")); } catch {}
  const chat = anh?.id || process.env.TELEGRAM_CHAT_ID;
  if (!tok || !chat) throw new Error("Thiếu TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID");
  for (let i = 0; i < text.length; i += 3900) {
    const r = await (await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: text.slice(i, i + 3900), disable_notification: im, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(21e3),
    })).json();
    if (!r.ok) throw new Error("Telegram: " + r.description);
  }
  return anh ? `riêng ${anh.ten}` : "nhóm";
}
