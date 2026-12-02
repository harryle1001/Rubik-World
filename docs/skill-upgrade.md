# Nâng cấp kỹ năng + cảm giác chơi (nhánh `claude/up-skill`)

Kiểm thử: `node tools/skill-test.mjs docs/shots/skill --size=port|land|desk [--only=tree,spell,trial]` — ảnh ở `docs/shots/skill/` (đuôi `-port` dọc 390×844, `-land` ngang 844×390, `-desk` 1280×800).

## 1. Cây kỹ năng (📔 Sổ tay › 🌟 Kỹ năng) — `skills.js`, `skill-data.js`
| Nhánh | Kỹ năng (3 bậc, mở theo cấp + kỹ năng cha) |
|---|---|
| ✨ Phép thuật | 🔮 Pha Lê Phép (đúng 1 câu +8/13/21 năng lượng) → 🎯 Tầm Xa (+21/34/55 %) → ⏳ Tĩnh Tâm (hồi phép −13/21/34 %) |
| 🪶 Bay lượn | 🏃 Chân Gió → 🪂 Lướt Gió · 🚲 Tay Lái Gió · 🪁 Cưỡi Gió (Gọi Gió khi lượn diều nâng mạnh ×1,3/1,6/2,1) |
| 🌿 Khám phá | 🐬 Phổi Cá Heo · 🔭 Nhà Tự Nhiên Học (sinh vật mới +8→34 XP) → 🔎 Thợ Săn Bí Mật (bí mật/rương +13→55 XP) |
| 📚 Học thuật | Toán · Tiếng Việt · Khoa học · Tiếng Anh **tự lên hạng** theo số câu đúng 5 · 13 · 34 · 89 (Tập sự → Bậc thầy), mỗi câu đúng thưởng thêm +1/2/3/5 XP, mở cấp phép cùng môn |

- Điểm kỹ năng = mỗi lần lên cấp +1. XP từ: trả lời đúng (+5, ôn câu sai +8, + thưởng hạng môn), nhiệm vụ +13, chương truyện, khám phá, thử thách.
- Giữ nguyên id cũ (`run, glide, lung, mana, ride`) → người chơi cũ không mất điểm đã cộng.
- **Không bán kỹ năng bằng 💎/🪙, không lootbox** — chỉ kiếm bằng chơi/học.

## 2. Phép có cấp 1 → 3 (📔 › 🌟 › 🪄 Cấp phép)
Nâng **miễn phí** khi: niệm đủ 5 / 13 lần **và** hạng môn của phép ≥ Tập sự / Khá. Cấp cao: tầm ×1,24/1,47, hạt ×1,6/2,2 + vòng hoa sáng ở điểm trúng (cấp 3), tia to hơn, hồi phép −13/26 %.

| Phép | Cấp 1 → 3 |
|---|---|
| ☀️ Sáng lên | cầu sáng 21 → 34 → 55 s; **cấp 2+ soi sáng thật** 13/21 m (hang tối, ban đêm) — 1 PointLight tạo 1 lần, tắt bằng cường độ 0 (không biên dịch lại shader) |
| 🪶 Bay lên (nâng vật) | giữ 5,5 → 8 → 13 s, tầm 13 → 16 → 21 m |
| 🌱 Mọc lên | 8 → 13 → 21 bông theo góc vàng |
| 🌬️ Gọi gió | gió ×1 → 1,3 → 1,6; **đang lượn diều → cột gió nâng tạm** (thêm vào `glider.thermals`, 8–13 s) |
| 🧊 Đóng băng nước | cầu 34 → 44 → 55 m, tan sau 34 → 55 → 89 s |
| 🌿 **Mọc cầu (mới)** | mở khi Khoa học hạng Tập sự; cầu dây leo qua sông/hồ 21 → 34 → 55 m, giữ 55 → 89 → 144 s; đồng bộ mạng |

## 3. Thử thách Học viện ≤ 2 phút — `academy/trials.js`
🗿 **Bia Thử Thách** cạnh Sân Luyện Đũa (đứng gần → nút 🏆), hoặc 📔 › 🌟 › 🏆 Huy hiệu → "Chơi thử thách ngay".

| Thử thách | Luật | Thích ứng theo lớp | Huy hiệu 🥉🥈🥇 |
|---|---|---|---|
| ⚡ Đố nhanh 90 s | 4 môn xen kẽ | `learn.js` chọn câu theo lớp ± tỉ lệ đúng, ghi vào học ngắt quãng | 5 · 8 · 13 |
| 🎯 Luyện ngắm pha lê 60 s | chạm pha lê mang số đúng luật, sai −1 | lớp 1–2 số chẵn · 3–4 bội của 3 · 5–6 chia hết cho 4 · 7–9 số nguyên tố | 5 · 8 · 13 |
| 🔤 Ghép chữ thần chú 75 s | điền chữ còn thiếu | lớp ≤ 3 tiếng Việt dễ · 4–6 Việt + Anh · ≥ 7 tiếng Anh dài | 3 · 5 · 8 |

XP huy hiệu 3/13/21/34; vàng → danh hiệu "Vô địch …"; vàng cả 3 → **Pháp sư Pha Lê**. Pha lê: 1 InstancedMesh (1 draw call) + 8 nhãn DOM.

## 4. Cảm giác chơi
- **Màn lên cấp**: tia sáng xoay, ngôi sao bật, 21 hạt lấp lánh bay theo góc vàng, hợp âm 5 nốt, rung `[34,55,34,55,89]`, hạt pha lê quanh nhân vật, danh sách kỹ năng vừa mở khoá, nút "🌟 Mở cây kỹ năng". Bắt lên cấp từ **mọi** nguồn XP; đợi thẻ câu hỏi/hội thoại đóng; gộp nhiều cấp liền nhau.
- Học kỹ năng / nâng phép / lên hạng môn: hạt pha lê 6 màu quanh nhân vật, âm thắng, rung, chữ bay (`feel.pop`).
- Chữ `+XP` bay lên (feel.js sẵn có) + `🔭 Sinh vật mới +13 XP`, `+1 ⭐` trong thử thách.
- Giao diện cây: chip nhánh cuộn ngang, nút ＋ ≥ 44 px, node "học được" nhấp nháy, đường nối màu nhánh.

## 5. File
| File | Việc |
|---|---|
| `client/js/island/skill-data.js` (mới) | dữ liệu nhánh, hạng, cấp phép, thử thách |
| `client/js/island/skills.js` (mới) | cây kỹ năng, cấp phép, màn lên cấp, XP khám phá, huy hiệu |
| `client/js/island/academy/trials.js` (mới) | 3 thử thách + Bia Thử Thách |
| `story/journal.js` | tab Kỹ năng dùng skills.js; thưởng XP theo hạng |
| `academy/magic.js` | tầm/hồi phép/hạt theo cây + cấp phép |
| `spellbook.js` | hiệu lực cấp phép, 🌿 Mọc cầu, gió nâng diều |
| `academy/spells.js` | Sáng lên cấp cao: đèn thật |
| `academy/index.js` | gắn Bia Thử Thách (v3) |
| `feel.js` | bỏ chữ "Lên cấp" trùng khi có màn lên cấp |

## 6. Kết quả kiểm thử
| Cỡ | Ảnh | Lỗi console | Ghi chú |
|---|---|---|---|
| Dọc 390×844 | 19/19 | 0 | lên cấp 1→4, học node, hạng KH Khá, nâng 3 phép, đèn thật ban đêm (1 PointLight), cầu dây leo, 3 thử thách có huy hiệu |
| Ngang 844×390 | 19/19 | 0 | sửa: màn lên cấp tràn che nút → gọn 1 hàng chip ở màn thấp |
| Máy tính 1280×800 | 19/19 | 0 | |

Đã sửa trong lúc kiểm thử: chú thích nuốt mã trong `trials.js` (lỗi `on is not defined`), nhãn số che pha lê (dời xuống dưới viên), huy hiệu đè tiêu đề, gói phụ huynh chặn phép khi kiểm thử (công cụ bỏ qua `premium.allow`).

Còn lại: camera không tự lùi xa khi luyện ngắm (vài pha lê ra ngoài khung trên điện thoại dọc — vẫn chạm được các viên còn lại); cầu dây leo dùng chung vật liệu trong suốt của cầu băng (ánh xanh nhẹ).

## 7. Sau khi ghép vào `claude/elegant-archimedes-mdknl3`
Ghép sạch (không xung đột). `node tools/full-playtest.mjs --size=port`: **24/29**.
- Đỏ sẵn từ trước (HANDOFF §4): `academy` (cầu thang tầng 1), `destiny`, `lighthouse`. Ca `class` trước đỏ — nay đạt.
- `avatar`, `plane` đỏ khi chạy cả bộ nhưng **chạy riêng `--only=avatar,plane` đều đạt** → chập chờn (thời gian chờ), không do phần kỹ năng.
